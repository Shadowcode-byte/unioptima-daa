import { useEffect, useState } from 'react'

const MAX_VALUES = 128

function readNumbers(text) {
  const tokens = text.split(',').map((part) => part.trim())
  if (tokens.length < 1 || tokens.length > MAX_VALUES || tokens.some((part) => !/^-?\d+$/.test(part))) {
    throw new Error(`Enter between 1 and ${MAX_VALUES} whole numbers separated by commas.`)
  }
  const values = tokens.map(Number)
  if (values.some((value) => !Number.isSafeInteger(value) || value < -2147483648 || value > 2147483647)) {
    throw new Error('Keep each number within the 32-bit integer range.')
  }
  return values
}

function runSearch(module, values, target, method) {
  const bytes = values.length * Int32Array.BYTES_PER_ELEMENT
  const valuesPtr = module._malloc(bytes)
  try {
    if (!valuesPtr) throw new Error('Could not allocate WebAssembly memory for the search input.')
    module.HEAP32.set(values, valuesPtr / 4)
    return module._unioptima_binary_search(valuesPtr, values.length, target, method)
  } finally {
    module._free(valuesPtr)
  }
}

function runSort(module, values, algorithm) {
  const bytes = values.length * Int32Array.BYTES_PER_ELEMENT
  const inputPtr = module._malloc(bytes)
  const outputPtr = module._malloc(bytes)
  try {
    if (!inputPtr || !outputPtr) throw new Error('Could not allocate WebAssembly memory for sorting.')
    module.HEAP32.set(values, inputPtr / 4)
    const status = module._unioptima_sort(inputPtr, values.length, algorithm, outputPtr)
    if (status !== 0) throw new Error('The C sorting algorithm rejected its input.')
    return Array.from(module.HEAP32.slice(outputPtr / 4, outputPtr / 4 + values.length))
  } finally {
    module._free(inputPtr)
    module._free(outputPtr)
  }
}

function SearchResult({ name, result, complexity }) {
  return <article className="lab-result-card"><div className="lab-card-top"><span className="eyebrow">{name}</span><small>{complexity}</small></div>{result ? <div className="lab-result-value"><strong>{result.index < 0 ? 'Not found' : `Position ${result.index + 1}`}</strong><span>{result.index < 0 ? '' : `index ${result.index}`} · {result.elapsed.toFixed(3)} ms</span></div> : <p>Run the search comparison to see the result.</p>}</article>
}

function SortResult({ name, result, complexity }) {
  return <article className="lab-result-card"><div className="lab-card-top"><span className="eyebrow">{name}</span><small>{complexity}</small></div>{result ? <><div className="lab-sorted-values">{result.values.join(', ')}</div><span className="lab-time">{result.elapsed.toFixed(3)} ms measured</span></> : <p>Run the sort comparison to see the sorted list.</p>}</article>
}

export default function AnalysisLab() {
  const [wasm, setWasm] = useState(null)
  const [loadError, setLoadError] = useState('')
  const [searchInput, setSearchInput] = useState('3, 7, 12, 19, 24, 31, 45, 58')
  const [searchTarget, setSearchTarget] = useState('24')
  const [sortInput, setSortInput] = useState('31, 12, 45, 7, 24, 19, 3, 58')
  const [searchResults, setSearchResults] = useState(null)
  const [sortResults, setSortResults] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    import(/* @vite-ignore */ `${import.meta.env.BASE_URL}wasm/scheduler.js`)
      .then(({ default: createModule }) => createModule())
      .then((module) => { if (active) setWasm(module) })
      .catch(() => { if (active) setLoadError('The C WebAssembly module did not load. Restart the dev server so it can rebuild the module.') })
    return () => { active = false }
  }, [])

  function compareSearch() {
    setError('')
    setSearchResults(null)
    if (!wasm) return
    try {
      const values = readNumbers(searchInput)
      if (values.some((value, index) => index > 0 && value < values[index - 1])) {
        throw new Error('Binary Search needs a sorted list. Put the numbers in ascending order.')
      }
      if (!/^-?\d+$/.test(searchTarget) || !Number.isSafeInteger(Number(searchTarget)) || Number(searchTarget) < -2147483648 || Number(searchTarget) > 2147483647) {
        throw new Error('Enter a whole-number target within the 32-bit integer range.')
      }
      const target = Number(searchTarget)
      const run = (method) => {
        const start = performance.now()
        const index = runSearch(wasm, values, target, method)
        return { index, elapsed: performance.now() - start }
      }
      setSearchResults({ iterative: run(1), recursive: run(2) })
    } catch (caught) {
      setError(caught.message)
    }
  }

  function compareSort() {
    setError('')
    setSortResults(null)
    if (!wasm) return
    try {
      const values = readNumbers(sortInput)
      const run = (algorithm) => {
        const start = performance.now()
        const sorted = runSort(wasm, values, algorithm)
        return { values: sorted, elapsed: performance.now() - start }
      }
      setSortResults({ merge: run(1), quick: run(2) })
    } catch (caught) {
      setError(caught.message)
    }
  }

  return (
    <div className="analysis-workspace">
      {loadError && <div className="scheduler-error">{loadError}</div>}{error && <div className="scheduler-error">{error}</div>}
      <section className="lab-section panel">
        <div className="lab-section-heading"><div><span className="eyebrow">UNIT II · DIVIDE AND CONQUER</span><h2>Binary Search · iterative vs recursive</h2><p>Give Binary Search an ascending list and a target value.</p></div><span className="lab-paradigm">O(log n) search</span></div>
        <div className="lab-input-row"><label>Sorted numbers<input value={searchInput} onChange={(event) => setSearchInput(event.target.value)} /></label><label>Target<input type="number" value={searchTarget} onChange={(event) => setSearchTarget(event.target.value)} /></label><button className="button button-primary" type="button" onClick={compareSearch} disabled={!wasm}>Compare search <span>→</span></button></div>
        <div className="lab-results-grid"><SearchResult name="Iterative Binary Search" result={searchResults?.iterative} complexity="O(log n) time · O(1) space" /><SearchResult name="Recursive Binary Search" result={searchResults?.recursive} complexity="O(log n) time · O(log n) stack" /></div>
        <div className="lab-insight"><strong>Idea:</strong> inspect the middle item, then discard the half that cannot contain the target. Each step halves the remaining search range.</div>
      </section>

      <section className="lab-section panel">
        <div className="lab-section-heading"><div><span className="eyebrow">UNIT II · DIVIDE AND CONQUER</span><h2>Merge Sort vs Quick Sort</h2><p>Give both algorithms the same unsorted list.</p></div><span className="lab-paradigm">Sorts in C</span></div>
        <div className="lab-input-row"><label>Numbers to sort<input value={sortInput} onChange={(event) => setSortInput(event.target.value)} /></label><button className="button button-primary" type="button" onClick={compareSort} disabled={!wasm}>Compare sorting <span>→</span></button></div>
        <div className="lab-results-grid"><SortResult name="Merge Sort" result={sortResults?.merge} complexity="O(n log n) time · O(n) space" /><SortResult name="Quick Sort" result={sortResults?.quick} complexity="O(n log n) average · O(n²) worst · O(log n) avg stack" /></div>
        <div className="lab-recurrences"><div><strong>Merge Sort recurrence</strong><code>T(n) = 2T(n/2) + O(n)</code></div><div><strong>Quick Sort recurrence</strong><code>Average: T(n) = 2T(n/2) + O(n)</code><code>Worst: T(n) = T(n − 1) + O(n)</code></div></div>
      </section>
      <p className="lab-disclaimer">The lists are small, so measured times can vary between runs. Use the theoretical complexities to compare growth as input size increases.</p>
    </div>
  )
}
