# UniOptima

**Campus Algorithmic Optimization System** is a Semester III DAA project prototype. It uses small, fictional campus examples to show how algorithms from Units II–V can help with scheduling, routes, budgets, and network design. It is an educational demo, not a deployed university system.

## Run it on Windows

The project uses React and Vite for the interface. Its algorithm implementations are in C and are compiled to WebAssembly with Emscripten.

1. Install Node.js and the Emscripten SDK. This project’s Windows scripts expect the SDK at `%USERPROFILE%\emsdk`.
2. Open PowerShell in this project folder and install the JavaScript dependencies:

   ```powershell
   npm install
   ```

3. Start the app:

   ```powershell
   npm run dev
   ```

   This compiles the C algorithms to WebAssembly, then starts Vite. Open the **Local** address Vite prints and leave the terminal open while using the app.

The official Emscripten installation guide is [here](https://emscripten.org/docs/getting_started/downloads.html).

## Modules and algorithms

| Module | Algorithms | Unit and design idea |
|---|---|---|
| Smart Scheduler | Activity Selection; Interval Partitioning | Unit III, Greedy |
| Route Optimizer | Dijkstra; Bellman–Ford | Unit III, Greedy; Unit IV, Dynamic Programming |
| Budget Optimizer | Fractional Knapsack; 0/1 Knapsack with DP, Backtracking, and Branch and Bound | Units III–V |
| Infrastructure Optimizer | Prim; Kruskal | Unit III, Greedy |
| DAA Analysis Lab | Iterative and recursive Binary Search; Merge Sort; Quick Sort | Unit II, Divide and Conquer |

The campus graph, event list, and projects use fictional sample data. Execution times are measurements from a small browser run; they do not prove that an algorithm is universally faster. Use the theoretical complexity shown in each module to reason about larger inputs.

## Complexity quick reference

These are the complexities of the simple implementations in this project. `n` is the number of activities or projects, `C` is the budget capacity, `V` is the number of locations/buildings, and `E` is the number of graph connections.

| Algorithm | Time | Extra space |
|---|---:|---:|
| Activity Selection and Interval Partitioning | O(n²) | O(n) |
| Dijkstra (adjacency matrix) | O(V²) | O(V²) |
| Bellman–Ford | O(VE) | O(V + E) |
| Fractional Knapsack | O(n²) | O(n) |
| 0/1 Knapsack with Dynamic Programming | O(nC) | O(nC) |
| 0/1 Knapsack with Backtracking | O(2ⁿ) worst case | O(n) recursion |
| 0/1 Knapsack with LIFO Branch and Bound | O(2ⁿ) worst case | O(2ⁿ) worst case |
| Prim (adjacency matrix) | O(V²) | O(V²) |
| Kruskal (insertion sort and simple disjoint sets) | O(E² + VE) | O(V + E) |
| Iterative Binary Search | O(log n) | O(1) |
| Recursive Binary Search | O(log n) | O(log n) recursion |
| Merge Sort | O(n log n) | O(n) |
| Quick Sort | O(n log n) average, O(n²) worst | O(log n) average recursion |

Merge Sort follows `T(n) = 2T(n/2) + O(n)`. Quick Sort has the same average recurrence when partitions are balanced, and `T(n) = T(n − 1) + O(n)` in its worst case. The Analysis Lab displays these recurrences beside the output.

## Where to find the code

- `src/algorithms/` — core DAA algorithms in C. Each file stays close to the textbook algorithm and uses small arrays and functions.
- `src/modules/` — React screens, input checks, and result display. These files pass input to C and format the output; the DAA algorithms themselves remain in C.
- `src/data/` — fictional campus locations, routes, and installation costs.
- `public/wasm/` — compiled JavaScript/WebAssembly bridge used by the browser.
- `scripts/build-wasm.cmd` — compiles the C files using Emscripten.
- `tests/scheduler_wasm_smoke.mjs` — checks that the compiled C functions return the expected demonstration results.

## Rebuild and check

Compile the C algorithms and run the WebAssembly smoke checks:

```powershell
npm run test:wasm
```

Create the static production build:

```powershell
npm run build
```

If you change a C algorithm, rebuild `public/wasm/` before committing the change. Vercel builds the static app from those generated files and does not need a C compiler during deployment.

## Deploy to Vercel

After pushing the project to a GitHub repository, import it into Vercel with:

- Framework preset: **Vite**
- Build command: `npm run build`
- Output directory: `dist`

The app is static: it needs no database, login system, backend server, external map service, or API key.

## Learning notes

- **Scheduler:** the selected compatible events are different from room assignments. Activity Selection finds a largest compatible set; Interval Partitioning assigns rooms to all events.
- **Routes:** Dijkstra is used with nonnegative sample costs. Bellman–Ford is also shown on the same graph for comparison.
- **Budget:** Fractional Knapsack may take part of a project. The three 0/1 methods select whole projects only.
- **Infrastructure:** a minimum spanning tree connects every building with the minimum total connection cost.
- **Analysis Lab:** Binary Search needs an ascending list. Merge Sort and Quick Sort receive the same unsorted input.

All included algorithms are within the requested Units I–V boundary; no Unit VI concepts are implemented. Optional demonstrations can be added later without changing the working modules.
