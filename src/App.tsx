import { lazy, Suspense } from 'react';
import ErrorBoundary from './components/ErrorBoundary';
import { useHashRoute } from './routes';
const Postings = lazy(() => import('./pages/Postings'));
const DeadLetters = lazy(() => import('./pages/DeadLetters'));

export default function App() {
  const route = useHashRoute();
  return <div className="shell">
    <aside className="sidebar">
      <a className="brand" href="#/"><span className="mark">≋</span><div>ledger<span> / ops</span><small>OPERATIONS CONSOLE</small></div></a>
      <nav aria-label="Workspace"><span className="nav-label">WORKSPACE</span>
        <a href="#/" aria-current={route === '/' ? 'page' : undefined}>▤ <span>Postings</span></a>
        <a href="#/dead-letters" aria-current={route !== '/' ? 'page' : undefined}>↻ <span>Dead letters</span></a>
      </nav>
      <div className="sidebar-foot"> <span className="dot"/> Operator workspace</div>
    </aside>
    <main className="workspace">
      <header className="topbar"><span>Operations <span className="slash">/</span> {route === '/' ? 'Postings' : 'Dead letters'}</span><span className="environment">LOCAL ENVIRONMENT</span></header>
      <div className="content"><ErrorBoundary key={route} name="Workspace"><Suspense fallback={<p role="status">Loading workspace…</p>}>{route === '/' ? <Postings /> : <DeadLetters />}</Suspense></ErrorBoundary></div>
    </main>
  </div>;
}
