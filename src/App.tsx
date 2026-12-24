import { lazy, Suspense, useEffect, Component, type ReactNode } from 'react';
import { BrowserRouter, Route, Routes, Navigate } from 'react-router-dom';
import Home from './Home';
import { initialize, useStore } from './store';
const Workspace = lazy(() => import('./Workspace'));
class LoadBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <section className="panel stack">
        <h2>Workspace unavailable</h2>
        <p>Reload to retry. Only applied changes saved to this browser will reopen.</p>
        <button onClick={() => location.reload()}>Reload</button>
      </section>
    );
  }
}
export function App() {
  const { message, unavailable, ready, items } = useStore();
  useEffect(() => {
    if (!ready) void initialize();
  }, [ready]);
  const unsaved = Object.values(items).some((s) => s.draft || s.status !== 'Saved locally');
  useEffect(() => {
    if (!unsaved) return;
    function warn(e: BeforeUnloadEvent) {
      e.preventDefault();
      e.returnValue = true;
    }
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [unsaved]);
  return (
    <main aria-label="RanForma application">
      {unavailable && (
        <div role="alert">
          Storage unavailable. Work in memory and download a backup before leaving.
        </div>
      )}
      <LoadBoundary>
        <BrowserRouter>
          <Suspense
            fallback={
              <p className="panel" role="status">
                Opening studio…
              </p>
            }
          >
            <Routes>
              <Route path="/" element={<Home key="home" />} />
              <Route path="/projects" element={<Home library key="library" />} />
              <Route
                path="/project/:id/:tab"
                element={ready ? <Workspace /> : <p>Loading project…</p>}
              />
              <Route path="*" element={<Navigate replace to="/" />} />
            </Routes>
          </Suspense>
        </BrowserRouter>
      </LoadBoundary>
      <div role="status" className={message ? 'toast' : ''}>
        {message}
      </div>
    </main>
  );
}
