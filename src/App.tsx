import { lazy, Suspense, useEffect, Component, type ReactNode } from 'react';
import { BrowserRouter, Route, Routes, Navigate } from 'react-router-dom';
import Home from './Home';
import { pages, type Page } from './publicPages';
import { dismissNotice, initialize, notify, useStore } from './store';
import { Toast } from './ui';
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
        <p>Reload to retry. Changes saved to this browser will reopen.</p>
        <button onClick={() => location.reload()}>Reload</button>
      </section>
    );
  }
}
export function App() {
  const { message, messageType, unavailable, ready, items } = useStore();
  useEffect(() => {
    if (!ready) void initialize();
  }, [ready]);
  useEffect(() => {
    if (unavailable)
      notify('Browser storage is unavailable. Download a backup before leaving.', 'error');
  }, [unavailable]);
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
              {(Object.keys(pages) as Page[]).map((page) => (
                <Route key={page} path={page} element={<Home key={page} page={page} />} />
              ))}
              <Route path="/projects" element={<Home library key="library" />} />
              <Route
                path="/project/:id/:tab"
                element={ready ? <Workspace /> : <p role="status">Loading project…</p>}
              />
              <Route path="*" element={<Navigate replace to="/" />} />
            </Routes>
          </Suspense>
        </BrowserRouter>
      </LoadBoundary>
      <Toast message={message} type={messageType} dismiss={dismissNotice} />
    </main>
  );
}
