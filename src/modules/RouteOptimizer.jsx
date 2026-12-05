import { useEffect, useState } from 'react'
import { campusLocations, campusRoutes } from '../data/campus.js'

function reconstructPath(previous, source, destination) {
  const path = []
  let current = destination

  while (current !== -1) {
    path.push(current)
    if (current === source) return path.reverse()
    current = previous[current]
  }
  return []
}

function runShortestPaths(module, source, algorithm) {
  const locationCount = campusLocations.length
  const routeCount = campusRoutes.length
  const locationBytes = locationCount * Int32Array.BYTES_PER_ELEMENT
  const routeBytes = routeCount * Int32Array.BYTES_PER_ELEMENT
  const from = new Int32Array(campusRoutes.map((route) => route.from))
  const to = new Int32Array(campusRoutes.map((route) => route.to))
  const cost = new Int32Array(campusRoutes.map((route) => route.cost))
  const fromPtr = module._malloc(routeBytes)
  const toPtr = module._malloc(routeBytes)
  const costPtr = module._malloc(routeBytes)
  const distancePtr = module._malloc(locationBytes)
  const previousPtr = module._malloc(locationBytes)

  try {
    if (![fromPtr, toPtr, costPtr, distancePtr, previousPtr].every(Boolean)) {
      throw new Error('Could not allocate WebAssembly memory for the campus graph.')
    }
    module.HEAP32.set(from, fromPtr / 4)
    module.HEAP32.set(to, toPtr / 4)
    module.HEAP32.set(cost, costPtr / 4)
    const status = module._unioptima_shortest_paths(locationCount, routeCount, fromPtr, toPtr, costPtr, source, algorithm, distancePtr, previousPtr)
    if (status === -2) throw new Error('Bellman-Ford found a negative cycle in the route graph.')
    if (status !== 0) throw new Error('The C route algorithm rejected its input.')

    return {
      distances: Array.from(module.HEAP32.slice(distancePtr / 4, distancePtr / 4 + locationCount)),
      previous: Array.from(module.HEAP32.slice(previousPtr / 4, previousPtr / 4 + locationCount)),
    }
  } finally {
    module._free(fromPtr)
    module._free(toPtr)
    module._free(costPtr)
    module._free(distancePtr)
    module._free(previousPtr)
  }
}

function AlgorithmResult({ title, paradigm, complexity, result, destination }) {
  const path = result?.paths[destination] ?? []
  const distance = result?.distances[destination]
  return (
    <article className="route-result-card">
      <div className="route-result-head"><div><span className="eyebrow">{paradigm}</span><h3>{title}</h3></div><span className="route-complexity">{complexity}</span></div>
      {result ? <>
        <div className="route-answer">{path.length ? <><strong>{distance}</strong><span>distance units</span></> : <strong className="unreachable">No route found</strong>}<small>{result.elapsed.toFixed(3)} ms measured</small></div>
        <div className="path-list">{path.map((location, index) => <span key={location}>{campusLocations[location].name}{index < path.length - 1 && <i>→</i>}</span>)}</div>
      </> : <p className="route-result-hint">Run the comparison to see the shortest route.</p>}
    </article>
  )
}

export default function RouteOptimizer() {
  const [wasm, setWasm] = useState(null)
  const [loadError, setLoadError] = useState('')
  const [source, setSource] = useState(0)
  const [destination, setDestination] = useState(7)
  const [results, setResults] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    import(/* @vite-ignore */ `${import.meta.env.BASE_URL}wasm/scheduler.js`)
      .then(({ default: createModule }) => createModule())
      .then((module) => { if (active) setWasm(module) })
      .catch(() => { if (active) setLoadError('The C WebAssembly module did not load. Restart the dev server so it can rebuild the module.') })
    return () => { active = false }
  }, [])

  function calculateRoutes() {
    setError('')
    setResults(null)
    if (!wasm) return

    try {
      const run = (algorithm) => {
        const start = performance.now()
        const output = runShortestPaths(wasm, Number(source), algorithm)
        output.elapsed = performance.now() - start
        output.paths = output.previous.map((_, node) => reconstructPath(output.previous, Number(source), node))
        return output
      }
      setResults({ dijkstra: run(1), bellmanFord: run(2) })
    } catch (caught) {
      setError(caught.message)
    }
  }

  const dijkstraPath = results?.dijkstra.paths[Number(destination)] ?? []
  const pathEdge = (route) => dijkstraPath.some((node, index) => index < dijkstraPath.length - 1 && ((dijkstraPath[index] === route.from && dijkstraPath[index + 1] === route.to) || (dijkstraPath[index] === route.to && dijkstraPath[index + 1] === route.from)))

  return (
    <div className="route-workspace">
      <section className="route-controls panel">
        <div><span className="eyebrow">PLAN A CAMPUS WALK</span><h2>Find the shortest route</h2><p>Choose two places. Both algorithms run on the same fictional campus graph.</p></div>
        <label>Start at<select value={source} onChange={(event) => { setSource(event.target.value); setResults(null) }}>{campusLocations.map((location, index) => <option key={location.name} value={index}>{location.name}</option>)}</select></label>
        <span className="route-direction">→</span>
        <label>Destination<select value={destination} onChange={(event) => { setDestination(event.target.value); setResults(null) }}>{campusLocations.map((location, index) => <option key={location.name} value={index}>{location.name}</option>)}</select></label>
        <button className="button button-primary" type="button" onClick={calculateRoutes} disabled={!wasm}>Compare routes <span>→</span></button>
      </section>

      {loadError && <div className="scheduler-error">{loadError}</div>}{error && <div className="scheduler-error">{error}</div>}

      <section className="route-map-panel panel">
        <div className="route-map-heading"><div><span className="eyebrow">FICTIONAL CAMPUS MAP</span><h2>Walking network</h2></div><span className="map-legend"><i /> Shortest path</span></div>
        <div className="route-map-scroll"><svg className="campus-map" viewBox="0 0 680 330" role="img" aria-label="Campus locations connected by walking routes">
          {campusRoutes.map((route) => {
            const start = campusLocations[route.from]
            const end = campusLocations[route.to]
            const active = pathEdge(route)
            const middleX = (start.x + end.x) / 2
            const middleY = (start.y + end.y) / 2
            return <g key={`${route.from}-${route.to}`}><line x1={start.x} y1={start.y} x2={end.x} y2={end.y} className={`map-edge ${active ? 'map-edge-active' : ''}`} /><g className="map-weight" transform={`translate(${middleX},${middleY})`}><rect x="-11" y="-8" width="22" height="16" rx="5" /><text textAnchor="middle" y="3">{route.cost}</text></g></g>
          })}
          {campusLocations.map((location, index) => <g key={location.name} className={`map-location ${index === Number(source) ? 'map-source' : ''} ${index === Number(destination) ? 'map-destination' : ''}`}><circle cx={location.x} cy={location.y} r="13" /><text x={location.x} y={location.y + 29} textAnchor="middle">{location.name}</text></g>)}
        </svg></div>
        <div className="route-map-caption">Each line is a possible campus connection. Numbers show fictional distance units.</div>
      </section>

      <div className="route-results-heading"><div><span className="eyebrow">ALGORITHM COMPARISON</span><h2>Same goal, different methods</h2></div><span>Dijkstra vs Bellman-Ford</span></div>
      <section className="route-results-grid">
        <AlgorithmResult title="Dijkstra" paradigm="UNIT III · GREEDY" complexity="O(V²) time · O(V²) space" result={results?.dijkstra} destination={Number(destination)} />
        <AlgorithmResult title="Bellman-Ford" paradigm="UNIT IV · DYNAMIC PROGRAMMING" complexity="O(VE) time · O(V + E) space" result={results?.bellmanFord} destination={Number(destination)} />
      </section>
      <div className="route-explanation"><strong>How to read the comparison:</strong> both algorithms should find the same shortest path on these nonnegative routes. Dijkstra is usually a good fit for nonnegative costs; Bellman-Ford can also handle negative edges and detect negative cycles.</div>
    </div>
  )
}
