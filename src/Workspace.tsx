import { lazy, Suspense, useState, useEffect, useRef } from 'react';
import { Link, useParams, useNavigate, Navigate } from 'react-router-dom';
import {
  History,
  House,
  Palette,
  Type,
  Box,
  PanelsTopLeft,
  ScanEye,
  Dna,
  Wind,
  Code2,
  Undo2,
  Redo2,
  Download,
  Grid2X2,
  Menu,
  ArrowUpRight,
  FolderOpen,
} from 'lucide-react';
import { Brand } from './Identity';
import {
  recover,
  backup,
  commit,
  createProject,
  notify,
  retry,
  setTheme,
  stage,
  useStore,
} from './store';
import { Tabs, type StudioProps } from './ui';
import { schema, semantic, roles, changes } from './model';
import { inspect } from './inspect';
import { Preview } from './Preview';
const studios = [
  ['overview', 'Overview', House, Overview],
  ['history', 'Versions', History, lazy(() => import('./History'))],
  ['dna', 'Design DNA', Dna, lazy(() => import('./DNA'))],
  ['color', 'Color', Palette, lazy(() => import('./Color'))],
  ['type', 'Typography', Type, lazy(() => import('./Typography'))],
  ['layout', 'Layout', Grid2X2, lazy(() => import('./Layout'))],
  ['components', 'Components', Box, lazy(() => import('./Components'))],
  ['motion', 'Motion', Wind, lazy(() => import('./Motion'))],
  ['preview', 'Live preview', PanelsTopLeft, Preview],
  ['inspector', 'UX Inspector', ScanEye, lazy(() => import('./Inspector'))],
  ['export', 'Developer export', Code2, lazy(() => import('./Export'))],
] as const;
function Overview(props: StudioProps) {
  const { t, theme, go } = props;
  const colors = semantic(t, theme);
  const findings = inspect(t);
  const p = props.project;
  const scanned = p.reports.some(
    (report) => report.theme === theme && !changes(report.tokens, t).length,
  );
  const captured = p.snapshots.some((version) => !changes(version.tokens, t).length);
  const checks = [
    { done: scanned, label: 'Scan current theme', route: 'inspector' },
    { done: captured, label: 'Save current version', route: 'history' },
  ];
  const next = checks.find((x) => !x.done);
  return (
    <div className="stack">
      <section className="overview-guide">
        <div>
          <span className="eyebrow">Project guide</span>
          <h2>{p.name}</h2>
          <p>
            {p.snapshots.length} versions · {p.reports.length} scans · {findings.length} consistency
            suggestions
          </p>
        </div>
        <div className="row">
          <progress
            aria-label="Review steps completed"
            max={checks.length}
            value={checks.filter((x) => x.done).length}
          />
          <span>
            {checks.filter((x) => x.done).length} of 2 review steps complete · {theme}
          </span>
        </div>
        <div className="row">
          {[
            ['dna', '01 Explore a style'],
            ['color', '02 Set tokens'],
            ['preview', '03 Test a page'],
            ['inspector', '04 Check access'],
            ['export', '05 Export code'],
          ].map(([route, text]) => (
            <button key={route} onClick={() => go(route)}>
              {text}
            </button>
          ))}
        </div>
        <button
          className="plain"
          onClick={() => go(next?.route ?? findings[0]?.studio ?? 'export')}
        >
          {next?.label ?? findings[0]?.label ?? 'Review export options'} <ArrowUpRight />
        </button>
      </section>
      <div className="panel stack">
        <div className="spread row">
          <h2>{t.colors.palette.length} colors</h2>
          <button onClick={() => go('color')}>
            Edit palette <ArrowUpRight />
          </button>
        </div>
        <div className="strip">
          {roles.map((r) => (
            <button key={r} onClick={() => go('color?swatch=' + t.colors[theme][r])}>
              <span style={{ background: colors[r] }} />
              {r}
            </button>
          ))}
        </div>
        <div className="row">
          {[
            ['type', t.typography.heading + ' / ' + t.typography.body],
            ['layout', t.layout.unit + 'px grid · ' + t.layout.radius + 'px radius'],
            ['motion', t.motion.spring ? 'Spring' : t.motion.duration + 'ms'],
            ['components', Object.keys(t.components).length + ' overrides'],
          ].map(([key, value]) => (
            <button key={key} onClick={() => go(key)}>
              {value}
              <ArrowUpRight />
            </button>
          ))}
        </div>
      </div>
      <Preview {...props} compact />
    </div>
  );
}
export default function Workspace() {
  const { id = '', tab } = useParams();
  const s = useStore((state) => state.items[id]);
  const [menu, toggle] = useState(false);
  const navigate = useNavigate();
  const menuRef = useRef<HTMLElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (menu) menuRef.current?.querySelector<HTMLButtonElement>('[aria-current]')?.focus();
    else {
      headingRef.current?.focus({ preventScroll: true });
      document.documentElement.scrollTop = 0;
    }
  }, [menu, tab]);
  const go = (key: string) => {
    toggle(false);
    navigate('/project/' + id + '/' + key);
  };
  const active = studios.find((x) => x[0] === tab);
  useEffect(() => {
    function shortcuts(e: KeyboardEvent) {
      if (
        !s ||
        s.draft ||
        !(e.ctrlKey || e.metaKey) ||
        e.key.toLowerCase() !== 'z' ||
        (e.target as HTMLElement).closest('input,textarea,select,[contenteditable]')
      )
        return;
      e.preventDefault();
      const key = e.shiftKey ? 'future' : 'past';
      if (s[key].length) commit(id, key);
    }
    window.addEventListener('keydown', shortcuts);
    return () => window.removeEventListener('keydown', shortcuts);
  }, [id, s]);
  if (!s?.project || !active) return <Navigate to="/" replace />;
  const { project: p, draft, past, future, status, recovery } = s;
  const [, title, , Studio] = active;
  return (
    <div className="workspace">
      <aside
        ref={menuRef}
        onKeyDown={(e) => {
          if (e.key === 'Escape') toggle(false);
        }}
        className={menu ? 'shown' : ''}
      >
        <Brand />
        <nav aria-label="Studios">
          {studios.map(([key, name, Icon]) => (
            <div key={key}>
              {Object.entries({
                overview: 'Project',
                dna: 'Foundations',
                components: 'Build',
                preview: 'Validate',
                export: 'Deliver',
              }).map(([id, group]) =>
                key === id ? (
                  <small className="eyebrow" key={id}>
                    {group}
                  </small>
                ) : null,
              )}
              <button
                key={key}
                aria-current={key === tab ? 'page' : undefined}
                onClick={() => go(key)}
              >
                <Icon />
                {name}
              </button>
            </div>
          ))}
        </nav>
        <Link to="/projects" className="row">
          <FolderOpen />
          My projects
        </Link>
      </aside>
      <section className="desk">
        <header className="toolbar row">
          <button
            className="mobile"
            onClick={() => toggle(!menu)}
            aria-expanded={menu}
            aria-label="Studios"
          >
            <Menu />
          </button>
          <strong title={p.name}>{p.name}</strong>
          {status.includes('failed') ? (
            <button className="danger" onClick={() => retry(id)}>
              {status}
            </button>
          ) : (
            <small role="status">{status}</small>
          )}
          <div className="row">
            <button
              title="Undo (Ctrl Z)"
              disabled={!!draft || !past.length}
              onClick={() => commit(id, 'past')}
            >
              <Undo2 />
            </button>
            <button
              title="Redo (Ctrl Shift Z)"
              disabled={!!draft || !future.length}
              onClick={() => commit(id, 'future')}
            >
              <Redo2 />
            </button>
            <button
              aria-label="Backup applied project"
              title="Backup applied project"
              onClick={() => backup(p)}
            >
              <Download />
              <span>Backup</span>
            </button>
            <button className="black" onClick={() => go('export')}>
              Export
            </button>
          </div>
        </header>
        {recovery && (
          <section className="panel stack">
            <h2>Recover a draft from this tab?</h2>
            <p>
              Check the applied version before saving recovered edits. Changes in another tab may be
              newer.
            </p>
            <div className="row">
              <button className="black" onClick={() => recover(id, true)}>
                Restore draft
              </button>
              <button onClick={() => recover(id, false)}>Dismiss recovery</button>
            </div>
          </section>
        )}
        {draft && (
          <div className="row draft">
            <strong>Unsaved draft</strong>
            <small>Across all studios</small>
            <button
              onClick={() => {
                stage(id);
                notify('Draft discarded');
              }}
            >
              Discard
            </button>
            <button className="black" onClick={() => commit(id, 'apply')}>
              Apply changes
            </button>
          </div>
        )}
        <div className="content" inert={!!recovery}>
          <div className="row spread">
            <h1 tabIndex={-1} ref={headingRef}>
              {title}
            </h1>
            <Tabs value={p.theme} options={['light', 'dark']} set={(v) => setTheme(id, v)} />
          </div>
          <Suspense fallback={<p>Loading studio…</p>}>
            <Studio
              project={p}
              key={id + tab}
              t={draft ?? p.tokens}
              theme={p.theme}
              edit={(patch) => stage(id, patch)}
              go={go}
              fork={(tokens, theme) => {
                if (!schema.safeParse(tokens).success)
                  return notify('Invalid tokens. Check your layout settings.');
                navigate(
                  '/project/' + createProject(p.name + ' variant', tokens, theme) + '/overview',
                );
              }}
            />
          </Suspense>
        </div>
      </section>
    </div>
  );
}
