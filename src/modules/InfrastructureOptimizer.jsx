import { useEffect, useState } from 'react'
import { campusLocations } from '../data/campus.js'
import { infrastructureConnections } from '../data/infrastructure.js'

const methods = [
  { id: 1, name: "Prim's Algorithm", approach: 'UNIT III · GREEDY', complexity: 'O(V²) time · O(V²) space', description: 'Grow one connected network by adding the cheapest edge to a new building.' },
  { id: 2, name: "Kruskal's Algorithm", approach: 'UNIT III · GREEDY', complexity: 'O(E² + VE) in this version', description: 'Sort the connections by cost and keep an edge when it joins separate groups.' },
]

function runMst(module, algorithm) {
  const edgeCount = infrastructureConnections.length
  const bytes = edgeCount * Int32Array.BYTES_PER_ELEMENT
  const from = new Int32Array(infrastructureConnections.map((edge) => edge.from))
  const to = new Int32Array(infrastructureConnections.map((edge) => edge.to))
  const cost = new Int32Array(infrastructureConnections.map((edge) => edge.cost))
  const fromPtr = module._malloc(bytes)
  const toPtr = module._malloc(bytes)
  const costPtr = module._malloc(bytes)
  const selectedPtr = module._malloc(bytes)
  const totalPtr = module._malloc(Int32Array.BYTES_PER_ELEMENT)

  try {
    if (![fromPtr, toPtr, costPtr, selectedPtr, totalPtr].every(Boolean)) {
      throw new Error('Could not allocate WebAssembly memory for the campus network.')
    }
    module.HEAP32.set(from, fromPtr / 4)
    module.HEAP32.set(to, toPtr / 4)
    module.HEAP32.set(cost, costPtr / 4)
    const status = module._unioptima_minimum_spanning_tree(campusLocations.length, edgeCount, fromPtr, toPtr, costPtr, algorithm, selectedPtr, totalPtr)
    if (status === -2) throw new Error('These connections do not reach every campus building.')
    if (status !== 0) throw new Error('The C infrastructure algorithm rejected its input.')

    return {
      total: module.HEAP32[totalPtr / 4],
      selected: Array.from(module.HEAP32.slice(selectedPtr / 4, selectedPtr / 4 + edgeCount)),
    }
  } finally {
    module._free(fromPtr)
    module._free(toPtr)
    module._free(costPtr)
    module._free(selectedPtr)
    module._free(totalPtr)
  }
}

function MethodResult({ method, result }) {
  const edges = result ? infrastructureConnections.filter((_, index) => result.selected[index]) : []
  return (
    <article className="mst-result-card">
      <div className="mst-card-heading"><div><span className="eyebrow">{method.approach}</span><h3>{method.name}</h3></div><span className="mst-complexity">{method.complexity}</span></div>
      <p>{method.description}</p>
      {result ? <><div className="mst-total"><span>Minimum total connection cost</span><strong>{result.total} <small>cost units</small></strong><em>{result.elapsed.toFixed(3)} ms measured</em></div><div className="mst-edge-list"><span>SELECTED CONNECTIONS · {edges.length}</span>{edges.map((edge) => <div key={`${edge.from}-${edge.to}`}><span>{campusLocations[edge.from].name} <i>↔</i> {campusLocations[edge.to].name}</span><strong>{edge.cost}</strong></div>)}</div></> : <div className="budget-empty-result">Run both algorithms to see the minimum spanning tree.</div>}
    </article>
  )
}

export default function InfrastructureOptimizer() {
  const [wasm, setWasm] = useState(null)
  const [loadError, setLoadError] = useState('')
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

  function compareTrees() {
    setError('')
    setResults(null)
    if (!wasm) return
    try {
      const run = (algorithm) => {
        const start = performance.now()
        const output = runMst(wasm, algorithm)
        output.elapsed = performance.now() - start
        return output
      }
      setResults({ prim: run(1), kruskal: run(2) })
    } catch (caught) {
      setError(caught.message)
    }
  }

  const highlighted = results?.prim.selected

  return (
    <div className="infrastructure-workspace">
      <section className="infrastructure-intro panel"><div><span className="eyebrow">CAMPUS NETWORK DESIGN</span><h2>Connect every building at minimum cost</h2><p>Prim and Kruskal will each find a minimum spanning tree on the same fictional network.</p></div><button className="button button-primary" type="button" onClick={compareTrees} disabled={!wasm}>Compare Prim & Kruskal <span>→</span></button></section>
      {loadError && <div className="scheduler-error">{loadError}</div>}{error && <div className="scheduler-error">{error}</div>}

      <section className="route-map-panel panel">
        <div className="route-map-heading"><div><span className="eyebrow">FICTIONAL CAMPUS BUILDINGS</span><h2>Possible network connections</h2></div><span className="map-legend"><i /> Minimum spanning tree</span></div>
        <div className="route-map-scroll"><svg className="campus-map" viewBox="0 0 680 330" role="img" aria-label="Campus buildings and possible network connections">
          {infrastructureConnections.map((edge, index) => {
            const start = campusLocations[edge.from]
            const end = campusLocations[edge.to]
            const active = Boolean(highlighted?.[index])
            const middleX = (start.x + end.x) / 2
            const middleY = (start.y + end.y) / 2
            return <g key={`${edge.from}-${edge.to}`}><line x1={start.x} y1={start.y} x2={end.x} y2={end.y} className={`map-edge ${active ? 'mst-edge-active' : ''}`} /><g className="map-weight" transform={`translate(${middleX},${middleY})`}><rect x="-11" y="-8" width="22" height="16" rx="5" /><text textAnchor="middle" y="3">{edge.cost}</text></g></g>
          })}
          {campusLocations.map((location) => <g key={location.name} className={`map-location ${highlighted ? 'mst-location-active' : ''}`}><circle cx={location.x} cy={location.y} r="13" /><text x={location.x} y={location.y + 29} textAnchor="middle">{location.name}</text></g>)}
        </svg></div>
        <div className="route-map-caption">Every line is a possible cable connection. Numbers show fictional installation cost units.</div>
      </section>

      <div className="budget-results-heading"><div><span className="eyebrow">ALGORITHM COMPARISON</span><h2>Two ways to build the same network</h2></div><span>Both results should connect all 8 buildings.</span></div>
      <section className="mst-results-grid">{methods.map((method) => <MethodResult key={method.id} method={method} result={results?.[method.id === 1 ? 'prim' : 'kruskal']} />)}</section>
      <section className="budget-explainer panel"><span className="eyebrow">MINIMUM SPANNING TREE · UNIT III</span><p><strong>Prim</strong> grows one tree from a starting building. <strong>Kruskal</strong> considers connections from cheapest to most expensive and skips any connection that would make a cycle. Each final tree uses 7 connections for 8 buildings.</p></section>
    </div>
  )
}
