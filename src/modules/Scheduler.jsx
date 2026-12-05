import { useEffect, useState } from 'react'

const initialEvents = [
  { name: 'Coding club meetup', start: '09:00', finish: '10:00' },
  { name: 'Project review', start: '09:30', finish: '11:00' },
  { name: 'Design workshop', start: '10:15', finish: '11:15' },
  { name: 'Robotics briefing', start: '11:15', finish: '12:00' },
  { name: 'Mentor session', start: '11:30', finish: '12:30' },
  { name: 'DAA study group', start: '12:15', finish: '13:00' },
]

function toMinutes(time) {
  const [hours, minutes] = time.split(':').map(Number)
  return hours * 60 + minutes
}

function runInC(module, events) {
  const count = events.length
  const bytes = count * Int32Array.BYTES_PER_ELEMENT
  const starts = new Int32Array(events.map((event) => toMinutes(event.start)))
  const finishes = new Int32Array(events.map((event) => toMinutes(event.finish)))
  const startsPtr = module._malloc(bytes)
  const finishesPtr = module._malloc(bytes)
  const selectedPtr = module._malloc(bytes)
  const roomsPtr = module._malloc(bytes)
  const roomCountPtr = module._malloc(Int32Array.BYTES_PER_ELEMENT)

  try {
    if (![startsPtr, finishesPtr, selectedPtr, roomsPtr, roomCountPtr].every(Boolean)) {
      throw new Error('Could not allocate WebAssembly memory for these events.')
    }

    module.HEAP32.set(starts, startsPtr / 4)
    module.HEAP32.set(finishes, finishesPtr / 4)
    const chosenCount = module._unioptima_schedule(startsPtr, finishesPtr, count, selectedPtr, roomsPtr, roomCountPtr)
    if (chosenCount < 0) throw new Error('The C scheduler rejected the input.')

    return {
      chosenCount,
      roomCount: module.HEAP32[roomCountPtr / 4],
      selected: Array.from(module.HEAP32.slice(selectedPtr / 4, selectedPtr / 4 + count)),
      rooms: Array.from(module.HEAP32.slice(roomsPtr / 4, roomsPtr / 4 + count)),
    }
  } finally {
    module._free(startsPtr)
    module._free(finishesPtr)
    module._free(selectedPtr)
    module._free(roomsPtr)
    module._free(roomCountPtr)
  }
}

function Metric({ label, value, detail }) {
  return <div className="scheduler-metric"><span>{label}</span><strong>{value}</strong><small>{detail}</small></div>
}

export default function Scheduler() {
  const [events, setEvents] = useState(initialEvents)
  const [form, setForm] = useState({ name: '', start: '09:00', finish: '10:00' })
  const [wasm, setWasm] = useState(null)
  const [loadError, setLoadError] = useState('')
  const [result, setResult] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    import(/* @vite-ignore */ `${import.meta.env.BASE_URL}wasm/scheduler.js`)
      .then(({ default: createModule }) => createModule())
      .then((module) => { if (active) setWasm(module) })
      .catch(() => { if (active) setLoadError('The C WebAssembly module is not built yet. Run npm run build:wasm, then restart the dev server.') })
    return () => { active = false }
  }, [])

  function addEvent(event) {
    event.preventDefault()
    if (events.length >= 64) {
      setError('This demonstration supports up to 64 activities.')
      return
    }
    if (!form.name.trim() || toMinutes(form.finish) <= toMinutes(form.start)) return
    setEvents([...events, { ...form, name: form.name.trim() }])
    setForm({ name: '', start: '09:00', finish: '10:00' })
    setResult(null)
    setError('')
  }

  function schedule() {
    setError('')
    setResult(null)
    if (!wasm) return
    const startTime = performance.now()
    try {
      const output = runInC(wasm, events)
      output.elapsed = performance.now() - startTime
      setResult(output)
    } catch (caught) {
      setError(caught.message)
    }
  }

  return (
    <div className="scheduler-layout">
      <section className="scheduler-main panel">
        <div className="scheduler-section-head"><div><span className="eyebrow">EVENT INPUT</span><h2>Campus activities</h2></div><span className="count-pill">{events.length} activities</span></div>
        <form className="event-form" onSubmit={addEvent}>
          <label className="event-name-field">Activity name<input value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} placeholder="e.g. Project presentation" maxLength={48} required /></label>
          <label>Start time<input type="time" value={form.start} onChange={(event) => setForm({ ...form, start: event.target.value })} required /></label>
          <label>Finish time<input type="time" value={form.finish} onChange={(event) => setForm({ ...form, finish: event.target.value })} required /></label>
          <button className="button button-outline" type="submit">＋ Add activity</button>
        </form>
        <div className="table-wrap"><table className="scheduler-table"><thead><tr><th>ACTIVITY</th><th>START</th><th>FINISH</th><th>ROOM</th><th>SELECTION</th></tr></thead><tbody>
          {events.map((event, index) => {
            const chosen = result?.selected[index]
            return <tr key={`${event.name}-${index}`}><td><span className="activity-index">{String(index + 1).padStart(2, '0')}</span>{event.name}</td><td>{event.start}</td><td>{event.finish}</td><td>{result ? `Room ${result.rooms[index] + 1}` : '—'}</td><td>{result ? <span className={`decision ${chosen ? 'included' : 'skipped'}`}>{chosen ? 'Selected' : 'Not selected'}</span> : <span className="pending">Pending</span>}</td></tr>
          })}
        </tbody></table></div>
        <div className="scheduler-actions"><div className="scheduler-note">A compatible activity can start when the previous one finishes.</div><button className="button button-primary" type="button" onClick={schedule} disabled={!wasm}>Run both algorithms <span>→</span></button></div>
        {loadError && <div className="scheduler-error">{loadError}</div>}{error && <div className="scheduler-error">{error}</div>}
      </section>

      <aside className="scheduler-side">
        <section className="panel result-panel"><span className="eyebrow">SCHEDULE RESULT</span><h2>{result ? 'Plan calculated' : 'Ready to optimize'}</h2><p>{result ? 'Results below come from the C implementation compiled to WebAssembly.' : 'Run the algorithms to find compatible activities and assign rooms.'}</p>
          {result ? <div className="metrics-grid"><Metric label="Compatible activities" value={`${result.chosenCount} / ${events.length}`} detail="Activity Selection" /><Metric label="Rooms required" value={result.roomCount} detail="Interval Partitioning" /><Metric label="Measured call time" value={`${result.elapsed.toFixed(3)} ms`} detail="This browser run only" /></div> : <div className="algorithm-tags"><span>Activity Selection</span><span>Interval Partitioning</span></div>}
        </section>
        <section className="panel algorithm-panel"><span className="eyebrow">ALGORITHM NOTES · UNIT III</span><div className="algorithm-note"><span className="note-mark">01</span><div><strong>Activity Selection</strong><p>Sort by finish time, then keep each activity that starts after the last selected one ends.</p><small>Greedy · O(n²) time · O(n) space</small></div></div><div className="algorithm-note"><span className="note-mark">02</span><div><strong>Interval Partitioning</strong><p>Process events by start time and reuse a room once its current event is finished.</p><small>Greedy · O(n²) time · O(n) space</small></div></div></section>
      </aside>
    </div>
  )
}
