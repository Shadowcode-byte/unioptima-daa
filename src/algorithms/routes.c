/* Unit III and IV: Dijkstra and Bellman-Ford shortest paths. */

#define MAX_LOCATIONS 16
#define MAX_ROUTES 64
#define INF_DISTANCE 1000000000

static void run_dijkstra(int location_count, int route_count,
                         const int from[], const int to[], const int cost[],
                         int distance[], int previous[]) {
    int graph[MAX_LOCATIONS][MAX_LOCATIONS];
    int visited[MAX_LOCATIONS] = {0};
    int i;
    int j;

    for (i = 0; i < location_count; i++) {
        for (j = 0; j < location_count; j++) {
            graph[i][j] = (i == j) ? 0 : INF_DISTANCE;
        }
    }
    for (i = 0; i < route_count; i++) {
        graph[from[i]][to[i]] = cost[i];
        graph[to[i]][from[i]] = cost[i];
    }

    /* Repeatedly visit the closest unvisited location. */
    for (i = 0; i < location_count; i++) {
        int closest = -1;

        for (j = 0; j < location_count; j++) {
            if (!visited[j] && (closest == -1 || distance[j] < distance[closest])) {
                closest = j;
            }
        }

        if (closest == -1 || distance[closest] == INF_DISTANCE) {
            break;
        }
        visited[closest] = 1;

        for (j = 0; j < location_count; j++) {
            if (!visited[j] && graph[closest][j] != INF_DISTANCE &&
                distance[closest] + graph[closest][j] < distance[j]) {
                distance[j] = distance[closest] + graph[closest][j];
                previous[j] = closest;
            }
        }
    }
}

static int run_bellman_ford(int location_count, int route_count,
                            const int from[], const int to[], const int cost[],
                            int distance[], int previous[]) {
    int i;
    int j;

    /* Relax every route in both directions V-1 times. */
    for (i = 0; i < location_count - 1; i++) {
        int changed = 0;

        for (j = 0; j < route_count; j++) {
            int a = from[j];
            int b = to[j];

            if (distance[a] != INF_DISTANCE && distance[a] + cost[j] < distance[b]) {
                distance[b] = distance[a] + cost[j];
                previous[b] = a;
                changed = 1;
            }
            if (distance[b] != INF_DISTANCE && distance[b] + cost[j] < distance[a]) {
                distance[a] = distance[b] + cost[j];
                previous[a] = b;
                changed = 1;
            }
        }

        if (!changed) {
            break;
        }
    }

    /* One more pass detects a reachable negative cycle. */
    for (j = 0; j < route_count; j++) {
        int a = from[j];
        int b = to[j];
        if ((distance[a] != INF_DISTANCE && distance[a] + cost[j] < distance[b]) ||
            (distance[b] != INF_DISTANCE && distance[b] + cost[j] < distance[a])) {
            return -2;
        }
    }

    return 0;
}

/*
 * algorithm = 1 runs Dijkstra; algorithm = 2 runs Bellman-Ford.
 * Routes are undirected. Returns 0 on success, -1 for invalid input,
 * -2 when a negative cycle is found.
 */
int unioptima_shortest_paths(int location_count, int route_count,
                             const int from[], const int to[], const int cost[],
                             int source, int algorithm,
                             int distance[], int previous[]) {
    int i;

    if (location_count < 1 || location_count > MAX_LOCATIONS ||
        route_count < 0 || route_count > MAX_ROUTES ||
        source < 0 || source >= location_count ||
        (algorithm != 1 && algorithm != 2)) {
        return -1;
    }

    for (i = 0; i < route_count; i++) {
        if (from[i] < 0 || from[i] >= location_count ||
            to[i] < 0 || to[i] >= location_count || from[i] == to[i]) {
            return -1;
        }
        if (algorithm == 1 && cost[i] < 0) {
            return -1; /* Dijkstra requires nonnegative route costs. */
        }
    }

    for (i = 0; i < location_count; i++) {
        distance[i] = INF_DISTANCE;
        previous[i] = -1;
    }
    distance[source] = 0;

    if (algorithm == 1) {
        run_dijkstra(location_count, route_count, from, to, cost, distance, previous);
        return 0;
    }

    return run_bellman_ford(location_count, route_count, from, to, cost, distance, previous);
}
