import { useEffect, useState } from 'react'

const initialProjects = [
  { name: 'Wi-Fi upgrade', cost: 12, benefit: 30 },
  { name: 'Lab equipment', cost: 10, benefit: 26 },
  { name: 'Library refresh', cost: 8, benefit: 19 },
  { name: 'Smart classroom', cost: 14, benefit: 34 },
  { name: 'Sports equipment', cost: 6, benefit: 13 },
  { name: 'Research PCs', cost: 11, benefit: 29 },
  { name: 'Solar charging', cost: 7, benefit: 16 },
  { name: 'Accessibility ramps', cost: 9, benefit: 22 },
]

const algorithms = [
  { id: 1, name: 'Fractional Knapsack', paradigm: 'UNIT III · GREEDY', complexity: 'O(n²) time · O(n) space', explanation: 'Sorts projects by benefit per cost and may take part of the last project.' },
  { id: 2, name: '0/1 Knapsack · DP', paradigm: 'UNIT IV · DYNAMIC PROGRAMMING', complexity: 'O(nC) time · O(nC) space', explanation: 'Builds a table of the best benefit for each project prefix and budget.' },
  { id: 3, name: '0/1 Knapsack · Backtracking', paradigm: 'UNIT V · BACKTRACKING', complexity: 'O(2ⁿ) time · O(n) space', explanation: 'Tries taking or skipping each project, and stops a branch when it exceeds the budget.' },
  { id: 4, name: '0/1 Knapsack · Branch & Bound', paradigm: 'UNIT V · LIFO BRANCH & BOUND', complexity: 'O(2ⁿ) worst · O(2ⁿ) space', explanation: 'Uses a stack and a fractional upper bound to skip choices that cannot beat the best found.' },
]

function runKnapsack(module, projects, budget, algorithm) {
  const count = projects.length
  const bytes = count * Int32Array.BYTES_PER_ELEMENT
  const weights = new Int32Array(projects.map((project) => Number(project.cost)))
  const values = new Int32Array(projects.map((project) => Number(project.benefit)))
  const weightsPtr = module._malloc(bytes)
  const valuesPtr = module._malloc(bytes)
  const selectionPtr = module._malloc(bytes)
  const usedPtr = module._malloc(Int32Array.BYTES_PER_ELEMENT)

  try {
    if (![weightsPtr, valuesPtr, selectionPtr, usedPtr].every(Boolean)) {
      throw new Error('Could not allocate WebAssembly memory for these projects.')
    }
    module.HEAP32.set(weights, weightsPtr / 4)
    module.HEAP32.set(values, valuesPtr / 4)
    const benefitMilli = module._unioptima_optimize_budget(count, weightsPtr, valuesPtr, budget, algorithm, selectionPtr, usedPtr)
    if (benefitMilli < 0) throw new Error('Enter positive whole-number costs and nonnegative whole-number benefits.')

    return {
      benefit: benefitMilli / 1000,
      used: module.HEAP32[usedPtr / 4] / 1000,
      portions: Array.from(module.HEAP32.slice(selectionPtr / 4, selectionPtr / 4 + count), (amount) => amount / 1000),
    }
  } finally {
    module._free(weightsPtr)
    module._free(valuesPtr)
    module._free(selectionPtr)
    module._free(usedPtr)
  }
}

function formatPoints(value) {
  return Number.isInteger(value) ? String(value) : value.toFixed(1)
}

function BudgetResult({ algorithm, result, projects, budget }) {
  const selected = result ? projects.map((project, index) => ({ ...project, portion: result.portions[index] })).filter((project) => project.portion > 0) : []
  const remaining = result ? Math.max(0, budget - result.used) : 0

  return (
    <article className="budget-result-card">
      <div className="budget-result-head"><div><span className="eyebrow">{algorithm.paradigm}</span><h3>{algorithm.name}</h3></div><span className="budget-complexity">{algorithm.complexity}</span></div>
      <p className="budget-explanation">{algorithm.explanation}</p>
      {result ? <>
        <div className="budget-result-metrics"><div><span>Total benefit</span><strong>{formatPoints(result.benefit)} <small>points</small></strong></div><div><span>Budget used</span><strong>{formatPoints(result.used)} <small>/ {budget}</small></strong></div><div><span>Remaining</span><strong>{formatPoints(remaining)}</strong></div><div><span>Measured time</span><strong>{result.elapsed.toFixed(3)} <small>ms</small></strong></div></div>
        <div className="selected-projects"><span className="selected-label">SELECTED PROJECTS</span>{selected.length ? selected.map((project) => <div key={project.name}><span>{project.name}</span><strong>{project.portion < 1 ? `${(project.portion * 100).toFixed(1)}%` : `${project.cost} cost · ${project.benefit} benefit`}</strong></div>) : <p>No project fits this budget.</p>}</div>
      </> : <div className="budget-empty-result">Run the comparison to see this algorithm’s project plan.</div>}
    </article>
  )
}

export default function BudgetOptimizer() {
  const [wasm, setWasm] = useState(null)
  const [loadError, setLoadError] = useState('')
  const [projects, setProjects] = useState(initialProjects)
  const [budget, setBudget] = useState(30)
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

  function updateProject(index, field, value) {
    setProjects(projects.map((project, current) => current === index ? { ...project, [field]: value } : project))
    setResults(null)
  }

  function compareAlgorithms() {
    setError('')
    setResults(null)
    const capacity = Number(budget)
    if (!Number.isInteger(capacity) || capacity < 0 || capacity > 500) {
      setError('Set a whole-number budget between 0 and 500.')
      return
    }
    if (projects.some((project) => !Number.isInteger(Number(project.cost)) || Number(project.cost) < 1 || Number(project.cost) > 500 || !Number.isInteger(Number(project.benefit)) || Number(project.benefit) < 0 || Number(project.benefit) > 1000)) {
      setError('Costs must be whole numbers from 1 to 500; benefits must be whole numbers from 0 to 1,000.')
      return
    }
    if (!wasm) return

    try {
      const comparisons = algorithms.map((algorithm) => {
        const start = performance.now()
        const output = runKnapsack(wasm, projects, capacity, algorithm.id)
        output.elapsed = performance.now() - start
        return [algorithm.id, output]
      })
      setResults(Object.fromEntries(comparisons))
    } catch (caught) {
      setError(caught.message)
    }
  }

  return (
    <div className="budget-workspace">
      <section className="budget-input-panel panel">
        <div className="budget-input-heading"><div><span className="eyebrow">CAMPUS PROJECTS</span><h2>Choose a budget</h2><p>Adjust project costs and benefits to compare four syllabus approaches.</p></div><label>Fixed budget<input type="number" min="0" max="500" step="1" value={budget} onChange={(event) => { setBudget(event.target.value); setResults(null) }} /></label></div>
        <div className="table-wrap"><table className="budget-table"><thead><tr><th>PROJECT</th><th>COST UNITS</th><th>BENEFIT POINTS</th></tr></thead><tbody>{projects.map((project, index) => <tr key={project.name}><td><span className="activity-index">{String(index + 1).padStart(2, '0')}</span>{project.name}</td><td><input aria-label={`${project.name} cost`} type="number" min="1" max="500" step="1" value={project.cost} onChange={(event) => updateProject(index, 'cost', event.target.value)} /></td><td><input aria-label={`${project.name} benefit`} type="number" min="0" max="1000" step="1" value={project.benefit} onChange={(event) => updateProject(index, 'benefit', event.target.value)} /></td></tr>)}</tbody></table></div>
        <div className="budget-input-footer"><span>Costs and benefits are fictional sample data.</span><button className="button button-primary" type="button" onClick={compareAlgorithms} disabled={!wasm}>Compare all four approaches <span>→</span></button></div>
        {loadError && <div className="scheduler-error">{loadError}</div>}{error && <div className="scheduler-error">{error}</div>}
      </section>

      <div className="budget-results-heading"><div><span className="eyebrow">ALGORITHM COMPARISON</span><h2>Compare the plans</h2></div><span>Measured time is specific to this small browser run.</span></div>
      <section className="budget-results-grid">{algorithms.map((algorithm) => <BudgetResult key={algorithm.id} algorithm={algorithm} result={results?.[algorithm.id]} projects={projects} budget={Number(budget)} />)}</section>
      <section className="budget-explainer panel"><span className="eyebrow">HOW TO READ THIS</span><p><strong>Fractional Knapsack</strong> may select part of a project; the three 0/1 methods select whole projects only. For this small data set, compare the plans and measured calls, but use the stated complexities to reason about larger inputs.</p></section>
    </div>
  )
}
