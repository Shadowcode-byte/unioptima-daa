/* Unit III, IV, and V: knapsack approaches used by the Budget Optimizer. */

#define MAX_PROJECTS 10
#define MAX_CAPACITY 500
#define MAX_STACK 2048
#define FRACTION_SCALE 1000

typedef struct {
    int weight;
    int value;
    int original_index;
} Project;

typedef struct {
    int level;
    int weight;
    int value;
    unsigned int chosen_mask;
    double upper_bound;
} SearchNode;

static void sort_by_ratio(Project projects[], int count) {
    int i;

    for (i = 1; i < count; i++) {
        Project current = projects[i];
        int j = i - 1;

        while (j >= 0 && projects[j].value * current.weight < current.value * projects[j].weight) {
            projects[j + 1] = projects[j];
            j--;
        }
        projects[j + 1] = current;
    }
}

static int run_fractional_knapsack(const Project input[], int count, int capacity,
                                   int selection[], int *used_milli) {
    Project projects[MAX_PROJECTS];
    int remaining_milli = capacity * FRACTION_SCALE;
    int benefit_milli = 0;
    int i;

    for (i = 0; i < count; i++) projects[i] = input[i];
    sort_by_ratio(projects, count);

    for (i = 0; i < count && remaining_milli > 0; i++) {
        int fraction = remaining_milli / projects[i].weight;
        if (fraction > FRACTION_SCALE) fraction = FRACTION_SCALE;

        selection[projects[i].original_index] = fraction;
        remaining_milli -= projects[i].weight * fraction;
        *used_milli += projects[i].weight * fraction;
        benefit_milli += projects[i].value * fraction;
    }

    return benefit_milli;
}

static int run_dynamic_programming(const Project projects[], int count, int capacity,
                                   int selection[]) {
    int table[MAX_PROJECTS + 1][MAX_CAPACITY + 1] = {{0}};
    int i;
    int available;
    int best_value;

    for (i = 1; i <= count; i++) {
        for (available = 0; available <= capacity; available++) {
            table[i][available] = table[i - 1][available];
            if (projects[i - 1].weight <= available) {
                int with_project = projects[i - 1].value + table[i - 1][available - projects[i - 1].weight];
                if (with_project > table[i][available]) table[i][available] = with_project;
            }
        }
    }

    best_value = table[count][capacity];
    available = capacity;
    for (i = count; i > 0; i--) {
        if (table[i][available] != table[i - 1][available]) {
            selection[i - 1] = FRACTION_SCALE;
            available -= projects[i - 1].weight;
        }
    }

    return best_value;
}

static void search_backtracking(const Project projects[], int count, int level,
                                int remaining, int value, int current[],
                                int *best_value, int best_selection[]) {
    int i;

    if (level == count) {
        if (value > *best_value) {
            *best_value = value;
            for (i = 0; i < count; i++) best_selection[i] = current[i];
        }
        return;
    }

    /* First leave this project out, then try taking it if it fits. */
    current[level] = 0;
    search_backtracking(projects, count, level + 1, remaining, value,
                        current, best_value, best_selection);

    if (projects[level].weight <= remaining) {
        current[level] = 1;
        search_backtracking(projects, count, level + 1,
                            remaining - projects[level].weight,
                            value + projects[level].value,
                            current, best_value, best_selection);
        current[level] = 0;
    }
}

static double calculate_bound(const Project projects[], int count, int level,
                              int used_weight, int value, int capacity) {
    double bound = value;
    int remaining = capacity - used_weight;
    int i;

    for (i = level; i < count && remaining > 0; i++) {
        if (projects[i].weight <= remaining) {
            remaining -= projects[i].weight;
            bound += projects[i].value;
        } else {
            bound += (double)projects[i].value * remaining / projects[i].weight;
            break;
        }
    }

    return bound;
}

static int run_branch_and_bound(const Project input[], int count, int capacity,
                                int selection[]) {
    Project projects[MAX_PROJECTS];
    SearchNode stack[MAX_STACK];
    int top = 0;
    int best_value = 0;
    unsigned int best_mask = 0;
    int i;

    for (i = 0; i < count; i++) projects[i] = input[i];
    sort_by_ratio(projects, count);

    stack[top].level = 0;
    stack[top].weight = 0;
    stack[top].value = 0;
    stack[top].chosen_mask = 0;
    stack[top].upper_bound = calculate_bound(projects, count, 0, 0, 0, capacity);
    top++;

    /* LIFO branch and bound: explore a choice only while its bound can win. */
    while (top > 0) {
        SearchNode node = stack[--top];
        if (node.upper_bound <= best_value || node.level == count) continue;

        {
            Project project = projects[node.level];
            SearchNode child;

            child.level = node.level + 1;
            child.weight = node.weight + project.weight;
            child.value = node.value + project.value;
            child.chosen_mask = node.chosen_mask | (1u << node.level);
            child.upper_bound = calculate_bound(projects, count, child.level,
                                                child.weight, child.value, capacity);
            if (child.weight <= capacity) {
                if (child.value > best_value) {
                    best_value = child.value;
                    best_mask = child.chosen_mask;
                }
                if (child.upper_bound > best_value && top < MAX_STACK) stack[top++] = child;
            }

            child = node;
            child.level = node.level + 1;
            child.upper_bound = calculate_bound(projects, count, child.level,
                                                child.weight, child.value, capacity);
            if (child.upper_bound > best_value && top < MAX_STACK) stack[top++] = child;
        }
    }

    for (i = 0; i < count; i++) {
        if (best_mask & (1u << i)) selection[projects[i].original_index] = FRACTION_SCALE;
    }
    return best_value;
}

/*
 * algorithm: 1 fractional greedy, 2 dynamic programming,
 * 3 backtracking, 4 LIFO branch and bound.
 * Returns benefit in thousandths, or -1 for invalid input. Selection values
 * are 0..1000 (0..100 percent); used_milli is budget used in thousandths.
 */
int unioptima_optimize_budget(int count, const int weights[], const int values[],
                              int capacity, int algorithm,
                              int selection[], int *used_milli) {
    Project projects[MAX_PROJECTS];
    int i;
    int benefit = 0;

    if (count < 1 || count > MAX_PROJECTS || capacity < 0 || capacity > MAX_CAPACITY ||
        algorithm < 1 || algorithm > 4) {
        return -1;
    }

    for (i = 0; i < count; i++) {
        if (weights[i] < 1 || weights[i] > MAX_CAPACITY || values[i] < 0 || values[i] > 1000) return -1;
        projects[i].weight = weights[i];
        projects[i].value = values[i];
        projects[i].original_index = i;
        selection[i] = 0;
    }
    *used_milli = 0;

    if (algorithm == 1) {
        return run_fractional_knapsack(projects, count, capacity, selection, used_milli);
    }

    if (algorithm == 2) {
        benefit = run_dynamic_programming(projects, count, capacity, selection);
    } else if (algorithm == 3) {
        int current[MAX_PROJECTS] = {0};
        int best[MAX_PROJECTS] = {0};
        search_backtracking(projects, count, 0, capacity, 0,
                            current, &benefit, best);
        for (i = 0; i < count; i++) {
            if (best[i]) selection[i] = FRACTION_SCALE;
        }
    } else {
        benefit = run_branch_and_bound(projects, count, capacity, selection);
    }

    for (i = 0; i < count; i++) {
        if (selection[i] == FRACTION_SCALE) *used_milli += weights[i] * FRACTION_SCALE;
    }
    return benefit * FRACTION_SCALE;
}
