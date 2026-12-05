/* Unit III: Greedy algorithms for selecting activities and assigning rooms. */

#define MAX_ACTIVITIES 64

typedef struct {
    int start;
    int finish;
    int original_index;
} Activity;

static void sort_by_finish(Activity activities[], int count) {
    int i;

    /* Insertion sort keeps the ordering step easy to follow. */
    for (i = 1; i < count; i++) {
        Activity current = activities[i];
        int j = i - 1;

        while (j >= 0 && activities[j].finish > current.finish) {
            activities[j + 1] = activities[j];
            j--;
        }
        activities[j + 1] = current;
    }
}

static void sort_by_start(Activity activities[], int count) {
    int i;

    for (i = 1; i < count; i++) {
        Activity current = activities[i];
        int j = i - 1;

        while (j >= 0 && activities[j].start > current.start) {
            activities[j + 1] = activities[j];
            j--;
        }
        activities[j + 1] = current;
    }
}

/*
 * Returns the number of selected activities, or -1 for invalid input.
 * selected[] is 1 for chosen activities and 0 otherwise.
 * room_numbers[] uses zero-based room IDs; room_count[] receives the total.
 */
int unioptima_schedule(const int starts[], const int finishes[], int count,
                       int selected[], int room_numbers[], int room_count[]) {
    Activity by_finish[MAX_ACTIVITIES];
    Activity by_start[MAX_ACTIVITIES];
    int room_finish[MAX_ACTIVITIES];
    int chosen_count = 0;
    int rooms = 0;
    int last_finish = -1;
    int i;

    if (count < 1 || count > MAX_ACTIVITIES) {
        return -1;
    }

    for (i = 0; i < count; i++) {
        if (starts[i] < 0 || finishes[i] <= starts[i]) {
            return -1;
        }

        by_finish[i].start = starts[i];
        by_finish[i].finish = finishes[i];
        by_finish[i].original_index = i;
        by_start[i] = by_finish[i];
        selected[i] = 0;
        room_numbers[i] = -1;
    }

    /* Activity Selection: always take the compatible activity ending first. */
    sort_by_finish(by_finish, count);
    for (i = 0; i < count; i++) {
        if (chosen_count == 0 || by_finish[i].start >= last_finish) {
            selected[by_finish[i].original_index] = 1;
            last_finish = by_finish[i].finish;
            chosen_count++;
        }
    }

    /* Interval Partitioning: reuse a room once its previous event has ended. */
    sort_by_start(by_start, count);
    for (i = 0; i < count; i++) {
        int room = 0;

        while (room < rooms && room_finish[room] > by_start[i].start) {
            room++;
        }

        if (room == rooms) {
            room_finish[rooms] = by_start[i].finish;
            rooms++;
        } else {
            room_finish[room] = by_start[i].finish;
        }

        room_numbers[by_start[i].original_index] = room;
    }

    room_count[0] = rooms;
    return chosen_count;
}
