#include <stdio.h>

int unioptima_schedule(const int starts[], const int finishes[], int count,
                      int selected[], int room_numbers[], int room_count[]);

int main(void) {
    const int starts[] = {540, 570, 615, 675, 690, 735};
    const int finishes[] = {600, 660, 675, 720, 750, 780};
    const int expected_selected[] = {1, 0, 1, 1, 0, 1};
    const int expected_rooms[] = {0, 1, 0, 0, 1, 0};
    int selected[6];
    int rooms[6];
    int room_count[1];
    int chosen_count;
    int i;

    chosen_count = unioptima_schedule(starts, finishes, 6, selected, rooms, room_count);
    if (chosen_count != 4 || room_count[0] != 2) {
        puts("Scheduler smoke test failed: unexpected totals.");
        return 1;
    }

    for (i = 0; i < 6; i++) {
        if (selected[i] != expected_selected[i] || rooms[i] != expected_rooms[i]) {
            puts("Scheduler smoke test failed: unexpected activity or room result.");
            return 1;
        }
    }

    puts("Scheduler smoke test passed: 4 activities selected, 2 rooms assigned.");
    return 0;
}
