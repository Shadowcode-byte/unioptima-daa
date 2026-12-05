/* Unit II: Binary Search, Merge Sort, and Quick Sort demonstrations. */

#define MAX_VALUES 128

static int binary_search_recursive(const int values[], int low, int high, int key) {
    if (low > high) return -1;

    {
        int middle = low + (high - low) / 2;
        if (values[middle] == key) return middle;
        if (values[middle] < key) return binary_search_recursive(values, middle + 1, high, key);
        return binary_search_recursive(values, low, middle - 1, key);
    }
}

/* method = 1 iterative; method = 2 recursive. Returns -2 if input is unsorted. */
int unioptima_binary_search(const int values[], int count, int key, int method) {
    int i;

    if (count < 1 || count > MAX_VALUES || (method != 1 && method != 2)) return -2;
    for (i = 1; i < count; i++) {
        if (values[i] < values[i - 1]) return -2;
    }

    if (method == 2) return binary_search_recursive(values, 0, count - 1, key);

    {
        int low = 0;
        int high = count - 1;
        while (low <= high) {
            int middle = low + (high - low) / 2;
            if (values[middle] == key) return middle;
            if (values[middle] < key) low = middle + 1;
            else high = middle - 1;
        }
    }

    return -1;
}

static void merge(int values[], int temporary[], int low, int middle, int high) {
    int left = low;
    int right = middle + 1;
    int next = low;
    int i;

    while (left <= middle && right <= high) {
        if (values[left] <= values[right]) temporary[next++] = values[left++];
        else temporary[next++] = values[right++];
    }
    while (left <= middle) temporary[next++] = values[left++];
    while (right <= high) temporary[next++] = values[right++];
    for (i = low; i <= high; i++) values[i] = temporary[i];
}

static void merge_sort(int values[], int temporary[], int low, int high) {
    if (low >= high) return;

    {
        int middle = low + (high - low) / 2;
        merge_sort(values, temporary, low, middle);
        merge_sort(values, temporary, middle + 1, high);
        merge(values, temporary, low, middle, high);
    }
}

static int partition(int values[], int low, int high) {
    int pivot = values[high];
    int boundary = low - 1;
    int i;

    for (i = low; i < high; i++) {
        if (values[i] <= pivot) {
            int temporary;
            boundary++;
            temporary = values[boundary];
            values[boundary] = values[i];
            values[i] = temporary;
        }
    }

    {
        int temporary = values[boundary + 1];
        values[boundary + 1] = values[high];
        values[high] = temporary;
    }
    return boundary + 1;
}

static void quick_sort(int values[], int low, int high) {
    if (low >= high) return;

    {
        int pivot = partition(values, low, high);
        quick_sort(values, low, pivot - 1);
        quick_sort(values, pivot + 1, high);
    }
}

/* algorithm = 1 Merge Sort; algorithm = 2 Quick Sort. */
int unioptima_sort(const int input[], int count, int algorithm, int output[]) {
    int temporary[MAX_VALUES];
    int i;

    if (count < 1 || count > MAX_VALUES || (algorithm != 1 && algorithm != 2)) return -1;
    for (i = 0; i < count; i++) output[i] = input[i];

    if (algorithm == 1) merge_sort(output, temporary, 0, count - 1);
    else quick_sort(output, 0, count - 1);
    return 0;
}
