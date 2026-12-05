/* Unit III: Prim's and Kruskal's algorithms for a minimum spanning tree. */

#define MAX_BUILDINGS 16
#define MAX_CONNECTIONS 64
#define INF_COST 1000000000

static int find_root(int parent[], int building) {
    while (parent[building] != building) {
        building = parent[building];
    }
    return building;
}

static int run_prim(int building_count, int connection_count,
                    const int from[], const int to[], const int cost[],
                    int selected[], int *total_cost) {
    int graph[MAX_BUILDINGS][MAX_BUILDINGS];
    int edge_index[MAX_BUILDINGS][MAX_BUILDINGS];
    int key[MAX_BUILDINGS];
    int parent[MAX_BUILDINGS];
    int used[MAX_BUILDINGS] = {0};
    int i;
    int j;

    for (i = 0; i < building_count; i++) {
        key[i] = INF_COST;
        parent[i] = -1;
        for (j = 0; j < building_count; j++) {
            graph[i][j] = (i == j) ? 0 : INF_COST;
            edge_index[i][j] = -1;
        }
    }
    for (i = 0; i < connection_count; i++) {
        if (cost[i] < graph[from[i]][to[i]]) {
            graph[from[i]][to[i]] = cost[i];
            graph[to[i]][from[i]] = cost[i];
            edge_index[from[i]][to[i]] = i;
            edge_index[to[i]][from[i]] = i;
        }
    }

    key[0] = 0;
    for (i = 0; i < building_count; i++) {
        int closest = -1;

        for (j = 0; j < building_count; j++) {
            if (!used[j] && (closest == -1 || key[j] < key[closest])) closest = j;
        }
        if (closest == -1 || key[closest] == INF_COST) return -2;

        used[closest] = 1;
        if (parent[closest] != -1) {
            int edge = edge_index[closest][parent[closest]];
            selected[edge] = 1;
            *total_cost += cost[edge];
        }

        for (j = 0; j < building_count; j++) {
            if (!used[j] && graph[closest][j] < key[j]) {
                key[j] = graph[closest][j];
                parent[j] = closest;
            }
        }
    }

    return 0;
}

static int run_kruskal(int building_count, int connection_count,
                       const int from[], const int to[], const int cost[],
                       int selected[], int *total_cost) {
    int order[MAX_CONNECTIONS];
    int parent[MAX_BUILDINGS];
    int selected_count = 0;
    int i;

    for (i = 0; i < connection_count; i++) {
        int current = i;
        int j = i - 1;
        while (j >= 0 && cost[order[j]] > cost[current]) {
            order[j + 1] = order[j];
            j--;
        }
        order[j + 1] = current;
    }
    for (i = 0; i < building_count; i++) parent[i] = i;

    /* Take the cheapest connection that joins two different components. */
    for (i = 0; i < connection_count && selected_count < building_count - 1; i++) {
        int edge = order[i];
        int root_from = find_root(parent, from[edge]);
        int root_to = find_root(parent, to[edge]);

        if (root_from != root_to) {
            selected[edge] = 1;
            *total_cost += cost[edge];
            parent[root_to] = root_from;
            selected_count++;
        }
    }

    return selected_count == building_count - 1 ? 0 : -2;
}

/* algorithm = 1 for Prim, 2 for Kruskal. Returns -2 when the graph is disconnected. */
int unioptima_minimum_spanning_tree(int building_count, int connection_count,
                                    const int from[], const int to[], const int cost[],
                                    int algorithm, int selected[], int total_cost[]) {
    int i;

    if (building_count < 1 || building_count > MAX_BUILDINGS ||
        connection_count < 0 || connection_count > MAX_CONNECTIONS ||
        (algorithm != 1 && algorithm != 2)) {
        return -1;
    }

    for (i = 0; i < connection_count; i++) {
        if (from[i] < 0 || from[i] >= building_count ||
            to[i] < 0 || to[i] >= building_count ||
            from[i] == to[i] || cost[i] < 0) {
            return -1;
        }
    }
    for (i = 0; i < connection_count; i++) selected[i] = 0;
    total_cost[0] = 0;

    if (algorithm == 1) {
        return run_prim(building_count, connection_count, from, to, cost,
                        selected, &total_cost[0]);
    }
    return run_kruskal(building_count, connection_count, from, to, cost,
                       selected, &total_cost[0]);
}
