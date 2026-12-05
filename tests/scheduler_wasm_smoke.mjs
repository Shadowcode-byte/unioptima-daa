import createModule from '../public/wasm/scheduler.js'

const module = await createModule()
const starts = new Int32Array([540, 570, 615, 675, 690, 735])
const finishes = new Int32Array([600, 660, 675, 720, 750, 780])
const bytes = starts.length * Int32Array.BYTES_PER_ELEMENT
const startsPtr = module._malloc(bytes)
const finishesPtr = module._malloc(bytes)
const selectedPtr = module._malloc(bytes)
const roomsPtr = module._malloc(bytes)
const roomCountPtr = module._malloc(Int32Array.BYTES_PER_ELEMENT)

try {
  if (!module.HEAP32) throw new Error('HEAP32 was not exported from the module.')
  module.HEAP32.set(starts, startsPtr / 4)
  module.HEAP32.set(finishes, finishesPtr / 4)
  const selectedCount = module._unioptima_schedule(startsPtr, finishesPtr, starts.length, selectedPtr, roomsPtr, roomCountPtr)
  const selected = Array.from(module.HEAP32.slice(selectedPtr / 4, selectedPtr / 4 + starts.length))
  const roomCount = module.HEAP32[roomCountPtr / 4]

  if (selectedCount !== 4 || roomCount !== 2 || selected.join(',') !== '1,0,1,1,0,1') {
    throw new Error('Unexpected results from the WebAssembly Scheduler.')
  }

  console.log('WebAssembly bridge smoke test passed: 4 activities selected, 2 rooms assigned.')

  const from = new Int32Array([0, 0, 1, 1, 2, 2, 2, 3, 3, 4, 4, 5, 5, 6])
  const to = new Int32Array([1, 2, 2, 3, 3, 4, 6, 4, 5, 5, 6, 6, 7, 7])
  const cost = new Int32Array([3, 5, 2, 5, 3, 4, 6, 2, 7, 3, 4, 5, 6, 3])
  const edgeBytes = from.length * Int32Array.BYTES_PER_ELEMENT
  const locationBytes = 8 * Int32Array.BYTES_PER_ELEMENT
  const fromPtr = module._malloc(edgeBytes)
  const toPtr = module._malloc(edgeBytes)
  const costPtr = module._malloc(edgeBytes)
  const distancePtr = module._malloc(locationBytes)
  const previousPtr = module._malloc(locationBytes)

  try {
    module.HEAP32.set(from, fromPtr / 4)
    module.HEAP32.set(to, toPtr / 4)
    module.HEAP32.set(cost, costPtr / 4)

    for (const algorithm of [1, 2]) {
      const status = module._unioptima_shortest_paths(8, from.length, fromPtr, toPtr, costPtr, 0, algorithm, distancePtr, previousPtr)
      if (status !== 0 || module.HEAP32[distancePtr / 4 + 7] !== 14) {
        throw new Error(`Shortest-path algorithm ${algorithm} did not find the expected distance.`)
      }
    }

    console.log('Route algorithms smoke test passed: Dijkstra and Bellman-Ford both find 14 units.')
  } finally {
    module._free(fromPtr)
    module._free(toPtr)
    module._free(costPtr)
    module._free(distancePtr)
    module._free(previousPtr)
  }

  const weights = new Int32Array([12, 10, 8, 14, 6, 11, 7, 9])
  const values = new Int32Array([30, 26, 19, 34, 13, 29, 16, 22])
  const projectBytes = weights.length * Int32Array.BYTES_PER_ELEMENT
  const weightsPtr = module._malloc(projectBytes)
  const valuesPtr = module._malloc(projectBytes)
  const selectionPtr = module._malloc(projectBytes)
  const usedPtr = module._malloc(Int32Array.BYTES_PER_ELEMENT)

  try {
    module.HEAP32.set(weights, weightsPtr / 4)
    module.HEAP32.set(values, valuesPtr / 4)

    for (const algorithm of [1, 2, 3, 4]) {
      const benefit = module._unioptima_optimize_budget(weights.length, weightsPtr, valuesPtr, 30, algorithm, selectionPtr, usedPtr)
      const expectedBenefit = algorithm === 1 ? 77500 : 77000
      if (benefit !== expectedBenefit || module.HEAP32[usedPtr / 4] !== 30000) {
        throw new Error(`Knapsack algorithm ${algorithm} returned an unexpected budget result: ${benefit}.`)
      }
    }

    console.log('Budget algorithms smoke test passed: fractional benefit 77.5; all 0/1 methods benefit 77.')
  } finally {
    module._free(weightsPtr)
    module._free(valuesPtr)
    module._free(selectionPtr)
    module._free(usedPtr)
  }

  const networkFrom = new Int32Array([0, 0, 1, 1, 2, 2, 2, 3, 3, 4, 4, 5, 5, 6])
  const networkTo = new Int32Array([1, 2, 2, 3, 3, 4, 6, 4, 5, 5, 6, 6, 7, 7])
  const networkCost = new Int32Array([4, 6, 3, 7, 4, 5, 9, 3, 8, 4, 7, 5, 8, 4])
  const networkBytes = networkFrom.length * Int32Array.BYTES_PER_ELEMENT
  const networkFromPtr = module._malloc(networkBytes)
  const networkToPtr = module._malloc(networkBytes)
  const networkCostPtr = module._malloc(networkBytes)
  const selectedEdgesPtr = module._malloc(networkBytes)
  const totalCostPtr = module._malloc(Int32Array.BYTES_PER_ELEMENT)

  try {
    module.HEAP32.set(networkFrom, networkFromPtr / 4)
    module.HEAP32.set(networkTo, networkToPtr / 4)
    module.HEAP32.set(networkCost, networkCostPtr / 4)

    for (const algorithm of [1, 2]) {
      const status = module._unioptima_minimum_spanning_tree(8, networkFrom.length, networkFromPtr, networkToPtr, networkCostPtr, algorithm, selectedEdgesPtr, totalCostPtr)
      const selectedEdgeCount = module.HEAP32.slice(selectedEdgesPtr / 4, selectedEdgesPtr / 4 + networkFrom.length).filter(Boolean).length
      if (status !== 0 || module.HEAP32[totalCostPtr / 4] !== 27 || selectedEdgeCount !== 7) {
        throw new Error(`Minimum spanning tree algorithm ${algorithm} returned an unexpected network.`)
      }
    }

    console.log('Infrastructure smoke test passed: Prim and Kruskal both select 7 edges at cost 27.')
  } finally {
    module._free(networkFromPtr)
    module._free(networkToPtr)
    module._free(networkCostPtr)
    module._free(selectedEdgesPtr)
    module._free(totalCostPtr)
  }

  const searchValues = new Int32Array([3, 7, 12, 19, 24, 31, 45, 58])
  const searchBytes = searchValues.length * Int32Array.BYTES_PER_ELEMENT
  const searchPtr = module._malloc(searchBytes)
  const inputValues = new Int32Array([31, 12, 45, 7, 24, 19, 3, 58])
  const sortOutputPtr = module._malloc(inputValues.length * Int32Array.BYTES_PER_ELEMENT)

  try {
    module.HEAP32.set(searchValues, searchPtr / 4)
    for (const method of [1, 2]) {
      if (module._unioptima_binary_search(searchPtr, searchValues.length, 24, method) !== 4) {
        throw new Error(`Binary Search method ${method} did not find 24 at index 4.`)
      }
    }

    module.HEAP32.set(inputValues, searchPtr / 4)
    const expectedSorted = '3,7,12,19,24,31,45,58'
    for (const algorithm of [1, 2]) {
      const status = module._unioptima_sort(searchPtr, inputValues.length, algorithm, sortOutputPtr)
      const sorted = Array.from(module.HEAP32.slice(sortOutputPtr / 4, sortOutputPtr / 4 + inputValues.length)).join(',')
      if (status !== 0 || sorted !== expectedSorted) throw new Error(`Sort algorithm ${algorithm} returned an unexpected list.`)
    }

    console.log('Analysis Lab smoke test passed: both searches find index 4; both sorts return the same ordered list.')
  } finally {
    module._free(searchPtr)
    module._free(sortOutputPtr)
  }
} finally {
  module._free(startsPtr)
  module._free(finishesPtr)
  module._free(selectedPtr)
  module._free(roomsPtr)
  module._free(roomCountPtr)
}
