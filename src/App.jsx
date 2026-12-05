import { useState } from 'react'
import Scheduler from './modules/Scheduler.jsx'
import RouteOptimizer from './modules/RouteOptimizer.jsx'
import BudgetOptimizer from './modules/BudgetOptimizer.jsx'
import InfrastructureOptimizer from './modules/InfrastructureOptimizer.jsx'
import AnalysisLab from './modules/AnalysisLab.jsx'

const modules = [
  { id: 'scheduler', label: 'Smart Scheduler', icon: '▦', detail: 'Events & room planning' },
  { id: 'routes', label: 'Route Optimizer', icon: '⌁', detail: 'Shortest campus paths' },
  { id: 'budget', label: 'Budget Optimizer', icon: '◈', detail: 'Projects & resources' },
  { id: 'infrastructure', label: 'Infrastructure', icon: '⌘', detail: 'Campus network design' },
  { id: 'lab', label: 'DAA Analysis Lab', icon: '⌗', detail: 'Compare algorithms' },
]

function Dashboard({ onOpen }) {
  return (
    <>
      <section className="welcome-card">
        <div className="welcome-copy">
          <span className="eyebrow light">SEMESTER III · DESIGN & ANALYSIS OF ALGORITHMS</span>
          <h2>Make better campus decisions.</h2>
          <p>Explore how classic algorithms can solve everyday university planning problems.</p>
          <button className="button button-light" onClick={() => onOpen('scheduler')}>Explore modules <span>↗</span></button>
        </div>
        <div className="welcome-art" aria-hidden="true">
          <div className="orbit orbit-one" /><div className="orbit orbit-two" />
          <div className="node node-a">A</div><div className="node node-b">B</div><div className="node node-c">C</div><div className="node node-d">D</div>
          <div className="route-line line-a" /><div className="route-line line-b" /><div className="route-line line-c" />
          <div className="art-label">CAMPUS<br />NETWORK</div>
        </div>
      </section>

      <div className="section-heading">
        <div><span className="eyebrow">YOUR WORKSPACE</span><h2>Optimization modules</h2></div>
        <span className="sample-tag"><span className="status-dot" /> Prototype · sample campus data</span>
      </div>

      <section className="module-grid">
        {modules.map((module, index) => (
          <button className="module-card" key={module.id} onClick={() => onOpen(module.id)}>
            <div className={`module-icon tone-${index + 1}`}>{module.icon}</div>
            <span className="card-arrow">↗</span>
            <h3>{module.label}</h3><p>{module.detail}</p>
            <div className="module-card-foot"><span>{index === 4 ? 'LEARN & COMPARE' : 'OPTIMIZATION'}</span><span>Open module →</span></div>
          </button>
        ))}
      </section>

      <section className="action-panel">
        <div className="action-title"><span className="sparkle">✳</span><div><span className="eyebrow">ALGORITHMS IN ACTION</span><h3>One toolkit. Several ways to think.</h3></div></div>
        <div className="paradigm-list"><span><i className="paradigm-dot divide" />Divide & Conquer</span><span><i className="paradigm-dot greedy" />Greedy</span><span><i className="paradigm-dot dynamic" />Dynamic Programming</span><span><i className="paradigm-dot search" />Backtracking & Branch and Bound</span></div>
      </section>
    </>
  )
}

function ModulePlaceholder({ module }) {
  return (
    <section className="placeholder-panel">
      <div className="placeholder-icon">{module.icon}</div>
      <span className="eyebrow">MODULE WORKSPACE</span>
      <h2>{module.label}</h2>
      <p>This workspace will demonstrate <strong>{module.detail.toLowerCase()}</strong> with small, fictional campus examples and algorithms implemented in C.</p>
      <div className="coming-note"><span>01</span><div><strong>Module setup</strong><small>Forms, sample input, and algorithm results will be added in its implementation phase.</small></div></div>
    </section>
  )
}

export default function App() {
  const [active, setActive] = useState('home')
  const selected = modules.find((item) => item.id === active)
  const title = selected?.label ?? 'Overview'

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <button className="brand" onClick={() => setActive('home')} aria-label="UniOptima home"><span className="brand-mark">U<span>·</span></span><span className="brand-name">unioptima<small>CAMPUS ALGORITHM LAB</small></span></button>
        <div className="nav-label">WORKSPACE</div>
        <nav>
          <button className={`nav-item ${active === 'home' ? 'active' : ''}`} onClick={() => setActive('home')}><span className="nav-icon">⌂</span><span>Overview</span></button>
          <div className="nav-label nav-label-spaced">MODULES</div>
          {modules.map((module) => <button key={module.id} className={`nav-item ${active === module.id ? 'active' : ''}`} onClick={() => setActive(module.id)}><span className="nav-icon">{module.icon}</span><span>{module.label}</span></button>)}
        </nav>
        <div className="sidebar-bottom"><div className="course-chip"><span className="course-chip-icon">⌘</span><div><strong>DAA · Semester III</strong><small>Learning prototype</small></div></div><span className="sidebar-version">UNIOPTIMA · V1.0</span></div>
      </aside>

      <main className="main-area">
        <header className="topbar"><div className="breadcrumb">UniOptima <span>/</span> <strong>{title}</strong></div><div className="topbar-right"><span className="local-badge"><i /> Local prototype</span><div className="avatar">K</div></div></header>
        <div className="page-content">
          <div className="page-heading"><div><span className="eyebrow">CAMPUS ALGORITHMIC OPTIMIZATION SYSTEM</span><h1>{title === 'Overview' ? 'Good morning, Kamal' : title}<span className="heading-period">{title === 'Overview' ? '.' : ''}</span></h1><p>{title === 'Overview' ? 'A clear view of the algorithms shaping your campus.' : 'A small, explainable demonstration using core DAA concepts.'}</p></div><div className="date-pill"><span>◷</span> Semester III project</div></div>
          {active === 'scheduler' ? <Scheduler /> : active === 'routes' ? <RouteOptimizer /> : active === 'budget' ? <BudgetOptimizer /> : active === 'infrastructure' ? <InfrastructureOptimizer /> : active === 'lab' ? <AnalysisLab /> : selected ? <ModulePlaceholder module={selected} /> : <Dashboard onOpen={setActive} />}
          <footer>UniOptima is a student project prototype. Campus locations and examples are fictional.</footer>
        </div>
      </main>
    </div>
  )
}
