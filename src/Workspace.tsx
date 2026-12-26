import { lazy, Suspense, useState, useEffect, useId, useRef } from 'react';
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
  ArrowRight,
  CheckCircle2,
  Circle,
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
import { Modal, Tabs, type StudioProps } from './ui';
import { freeColorIds, ink, schema, semantic, roles, changes, type Role } from './model';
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
  const { t, theme, go, edit } = props;
  const [editingRole, setEditingRole] = useState<Role>();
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
  const nextRoute = next?.route ?? findings[0]?.studio ?? 'export';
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
        <div className="overview-checks" aria-label="Review checklist">
          {checks.map((check) => (
            <button
              className="overview-check"
              key={check.route}
              aria-label={`${check.done ? 'Completed' : 'Open'}: ${check.label}`}
              onClick={() => go(check.route)}
            >
              {check.done ? <CheckCircle2 aria-hidden="true" /> : <Circle aria-hidden="true" />}
              <span>{check.label}</span>
              <small>{check.done ? 'Complete' : 'Review'}</small>
            </button>
          ))}
        </div>
        <div className="overview-next">
          <p>{next ? 'Recommended next step' : 'Recommended review'}</p>
          <button className="button-primary" onClick={() => go(nextRoute)}>
            {next?.label ?? findings[0]?.label ?? 'Review export options'} <ArrowRight />
          </button>
        </div>
      </section>
      <div className="panel stack">
        <div className="spread row">
          <div>
            <h2>Color roles</h2>
            <small>
              {roles.length} theme roles · {t.colors.palette.length} palette colors
            </small>
          </div>
          <button onClick={() => go('color')}>
            Open Color Studio <ArrowUpRight />
          </button>
        </div>
        <div className="strip">
          {roles.map((r) => (
            <button
              key={r}
              className="overview-role"
              aria-label={`Edit ${r} role color`}
              onClick={() => setEditingRole(r)}
            >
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
      {editingRole && (
        <QuickColorDialog
          role={editingRole}
          t={t}
          theme={theme}
          edit={edit}
          close={() => setEditingRole(undefined)}
          openStudio={() => {
            const role = editingRole;
            setEditingRole(undefined);
            go('color?swatch=' + t.colors[theme][role]);
          }}
        />
      )}
    </div>
  );
}

function QuickColorDialog({
  role,
  t,
  theme,
  edit,
  close,
  openStudio,
}: {
  role: Role;
  t: StudioProps['t'];
  theme: StudioProps['theme'];
  edit: StudioProps['edit'];
  close: () => void;
  openStudio: () => void;
}) {
  const helpId = useId();
  const current = semantic(t, theme)[role];
  const [value, setValue] = useState(current);
  const valid = /^#[\da-f]{6}$/i.test(value);
  const normalized = value.toLowerCase();
  const match = t.colors.palette.find(
    (color) => !color.alias && color.value.toLowerCase() === normalized,
  );
  const atLimit = !match && t.colors.palette.length >= 64;

  function apply() {
    if (!valid || atLimit || normalized === current.toLowerCase()) return;
    const id = match?.id ?? freeColorIds(t.colors.palette)[0];
    const palette = match
      ? t.colors.palette
      : [...t.colors.palette, { id, value: normalized, locked: false }];
    edit({
      colors: {
        ...t.colors,
        palette,
        [theme]: { ...t.colors[theme], [role]: id },
      },
    });
    close();
  }

  return (
    <Modal title={`${role} color`} close={close} className="quick-color-modal">
      <p>
        This changes the {theme} theme role. Other roles keep their colors. RanForma reuses a
        matching palette color or adds one new color token, then saves automatically.
      </p>
      <div className="quick-color-layout">
        <div
          className="quick-color-preview"
          style={{ background: valid ? value : current, color: ink(valid ? value : current) }}
        >
          <span>Preview</span>
        </div>
        <label>
          Pick a color
          <input
            type="color"
            aria-label={`${role} color picker`}
            value={valid ? value : current}
            onChange={(event) => setValue(event.target.value)}
          />
        </label>
        <label>
          HEX value
          <input
            autoFocus
            aria-describedby={helpId}
            aria-invalid={!valid}
            spellCheck={false}
            maxLength={7}
            value={value}
            onChange={(event) => setValue(event.target.value)}
          />
        </label>
      </div>
      <small id={helpId}>
        Enter a six-digit HEX value. The new color is assigned only to this role in the active
        theme.
      </small>
      {atLimit && (
        <p role="alert">
          The palette already has 64 colors. Open Color Studio to adjust an existing token.
        </p>
      )}
      <div className="row quick-color-actions">
        <button onClick={close}>Cancel</button>
        <button onClick={openStudio}>Open Color Studio</button>
        <button
          className="button-primary"
          disabled={!valid || atLimit || normalized === current.toLowerCase()}
          onClick={apply}
        >
          Use color
        </button>
      </div>
    </Modal>
  );
}

export default function Workspace() {
  const { id = '', tab } = useParams();
  const s = useStore((state) => state.items[id]);
  const [menu, toggle] = useState(false);
  const navigate = useNavigate();
  const menuRef = useRef<HTMLElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const menuToggleRef = useRef<HTMLButtonElement>(null);
  const returnFocusToMenu = useRef(false);
  useEffect(() => {
    if (menu) menuRef.current?.querySelector<HTMLButtonElement>('[aria-current]')?.focus();
    else if (returnFocusToMenu.current) {
      returnFocusToMenu.current = false;
      menuToggleRef.current?.focus();
    } else {
      headingRef.current?.focus({ preventScroll: true });
      document.documentElement.scrollTop = 0;
    }
  }, [menu, tab]);
  const go = (key: string) => {
    returnFocusToMenu.current = false;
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
          if (e.key === 'Escape') {
            e.preventDefault();
            returnFocusToMenu.current = true;
            toggle(false);
          }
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
            ref={menuToggleRef}
            onClick={() => {
              returnFocusToMenu.current = menu;
              toggle(!menu);
            }}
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
              aria-label="Download project backup"
              title="Download project backup"
              disabled={!!draft && !schema.safeParse(draft).success}
              onClick={() => backup(draft ? { ...p, tokens: draft } : p)}
            >
              <Download />
              <span>Backup</span>
            </button>
            <button className="button-primary" onClick={() => go('export')}>
              Export
            </button>
          </div>
        </header>
        {recovery && (
          <section className="panel stack">
            <h2>Recover a draft from this tab?</h2>
            <p>
              Restore these edits and RanForma will save them automatically. Changes in another tab
              may be newer.
            </p>
            <div className="row">
              <button className="button-primary" onClick={() => recover(id, true)}>
                Restore draft
              </button>
              <button onClick={() => recover(id, false)}>Dismiss recovery</button>
            </div>
          </section>
        )}
        {draft && !schema.safeParse(draft).success && (
          <div className="row draft" role="alert">
            <strong>Changes need attention</strong>
            <small>Fix the highlighted values to save automatically.</small>
            <button
              onClick={() => {
                stage(id);
                notify('Unsaved changes discarded.');
              }}
            >
              Discard changes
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
          <Suspense fallback={<p role="status">Loading studio…</p>}>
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
