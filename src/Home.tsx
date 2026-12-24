import { useState, lazy, Suspense } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  Box,
  Code2,
  Dna,
  FolderOpen,
  Grid2X2,
  HardDrive,
  Menu,
  PanelsTopLeft,
  Palette,
  Plus,
  ScanEye,
  Type,
  Upload,
  Wind,
  X,
  Download,
  Trash2,
  Copy,
  Pencil,
  Monitor,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';

import { Brand } from './Identity';
import {
  variants,
  variantFor,
  defaultPage,
  designs,
  neutralSeed,
  presets,
  seed,
  templates,
  type Preset,
  type Project,
  type Template,
} from './model';
import {
  updateProject,
  backup,
  createProject,
  notify,
  readBackup,
  removeProject,
  rename,
  useStore,
  unique,
} from './store';
import { Modal, Select } from './ui';

const Scene = lazy(async () => ({ default: (await import('./Preview')).Scene }));
const previewTokens = seed('Studio');
const presetDescriptions: Record<Preset, string> = {
  Studio: 'Coral, cobalt and gold',
  Editorial: 'Warm tones with serif-led type',
  Playful: 'Expressive color and rounded shapes',
  Enterprise: 'Structured blue and teal roles',
  Minimal: 'Quiet color and restrained shapes',
};
const navigation = [
  ['capabilities', 'Capabilities'],
  ['workflow', 'How it works'],
  ['presets', 'Presets'],
  ['local-first', 'Local data'],
] as const;
const capabilityGroups = [
  {
    title: 'Build a shared foundation',
    items: [
      [Palette, 'Color Studio', 'Map color roles across light and dark themes.'],
      [Type, 'Typography Studio', 'Shape type pairings and a reusable scale.'],
      [Grid2X2, 'Layout Studio', 'Set spacing, breakpoints, grids and shape.'],
      [Box, 'Component Studio', 'Preview and tune 16 component families.'],
    ],
  },
  {
    title: 'Explore and review',
    items: [
      [
        PanelsTopLeft,
        'Live Preview',
        'Explore full dashboards and landing pages across themes and devices.',
      ],
      [ScanEye, 'UX Inspector', 'Review contrast and automated accessibility findings.'],
      [Dna, 'Design DNA Generator', 'Create rule-based variations and lock token groups.'],
      [Wind, 'Motion Studio', 'Tune timing, easing and spring behavior.'],
    ],
  },
  {
    title: 'Keep and ship',
    items: [
      [Code2, 'Developer Export', 'Copy or download token values in supported formats.'],
      [HardDrive, 'Local Projects', 'Organize projects and import or download backups.'],
    ],
  },
] as const;

export default function Home({ library = false }: { library?: boolean }) {
  const navigate = useNavigate();
  const { ready, items, unavailable } = useStore();
  const [mode, show] = useState<'create' | 'projects' | 'rename' | 'delete' | ''>(
    library || location.search === '?projects' ? 'projects' : '',
  );
  const [project, choose] = useState<Project>();
  const [name, setName] = useState('');
  const [preset, setPreset] = useState<Preset | 'Neutral'>('Neutral');
  const [importing, setImporting] = useState(false);
  const [error, fail] = useState('');
  const [menuOpen, setMenuOpen] = useState(false);
  const [template, setTemplate] = useState<Template>('Landing page');
  const [theme, setTheme] = useState<'light' | 'dark'>('light');
  const list = Object.values(items).sort((a, b) => b.project.updated - a.project.updated);
  const [variant, changeVariant] = useState('Enterprise');
  const [fromDemo, setFromDemo] = useState(false);
  const [search, filter] = useState('');
  const [group, groupBy] = useState('All');
  const visible = list.filter(
    (s) =>
      s.project.name.toLowerCase().includes(search.toLowerCase()) &&
      (group === 'All' || (group === 'Starred' ? s.project.starred : s.draft || s.recovery)),
  );
  const latest = list[0]?.project;
  const open = (id: string) => navigate('/project/' + id + '/overview');

  function start(value: Preset | 'Neutral', demo = false) {
    setFromDemo(demo);
    setMenuOpen(false);
    setPreset(value);
    setName(unique(value === 'Neutral' ? 'Untitled' : value));
    fail('');
    show('create');
  }

  async function restore(file: File) {
    if (importing) return;
    setImporting(true);
    fail('');
    try {
      const data = await readBackup(file);
      open(createProject(data.name, data.tokens, data.theme, data));
      notify('Backup restored as a new project');
    } catch (e) {
      fail((e as Error).message);
    } finally {
      setImporting(false);
    }
  }

  function openProjects() {
    setMenuOpen(false);
    navigate('/projects');
  }

  return (
    <div className="home">
      {!ready && (
        <div className="toast" role="status">
          Opening local projects…
        </div>
      )}
      {library ? (
        <header className="top">
          <Brand />
          <button onClick={() => navigate('/')}>Home</button>
        </header>
      ) : (
        <>
          <header
            className="top home-header"
            onKeyDown={(e) => {
              if (e.key === 'Escape') {
                setMenuOpen(false);
                e.currentTarget.querySelector<HTMLButtonElement>('.mobile-menu-toggle')?.focus();
              }
            }}
          >
            <Brand />
            <nav className="home-nav" aria-label="Main navigation">
              {navigation.map(([id, label]) => (
                <a key={id} href={'#' + id}>
                  {label}
                </a>
              ))}
              <button className="plain" disabled={!ready} onClick={openProjects}>
                My projects
              </button>
            </nav>
            <button
              className="black home-header-action"
              disabled={!ready}
              aria-label={latest ? 'Resume project ' + latest.name : 'Create a new project'}
              title={latest ? 'Resume ' + latest.name : 'Create a new project'}
              onClick={() => (latest ? open(latest.id) : start('Neutral'))}
            >
              {latest ? (
                <>
                  <span>Resume</span>
                  <span className="resume-name">{latest.name}</span>
                </>
              ) : (
                <>
                  <Plus />
                  New project
                </>
              )}
              <ArrowUpRight />
            </button>
            <button
              className="plain mobile-menu-toggle"
              aria-label={menuOpen ? 'Close navigation' : 'Open navigation'}
              aria-expanded={menuOpen}
              aria-controls="mobile-home-navigation"
              onClick={() => setMenuOpen((open) => !open)}
            >
              {menuOpen ? <X /> : <Menu />}
              <span>{menuOpen ? 'Close' : 'Explore'}</span>
            </button>
            <nav
              id="mobile-home-navigation"
              className="mobile-home-nav"
              aria-label="Page sections"
              hidden={!menuOpen}
            >
              {navigation.map(([id, label]) => (
                <a key={id} href={'#' + id} onClick={() => setMenuOpen(false)}>
                  {label}
                  <ArrowRight />
                </a>
              ))}
              <button onClick={openProjects}>
                My projects
                <FolderOpen />
              </button>
            </nav>
          </header>

          <section className="hero" aria-labelledby="hero-title">
            <div className="hero-copy">
              <div className="eyebrow">
                <span className="dot" /> Design system engineering platform
              </div>
              <h1 id="hero-title">
                Design systems,
                <br />
                <em>by design.</em>
              </h1>
              <p>
                A connected workspace for UI/UX designers and frontend developers. Shape color,
                type, layout, components and motion, then preview, inspect and export the same token
                system.
              </p>
              <div className="row hero-actions">
                <button className="black" disabled={!ready} onClick={() => start('Neutral')}>
                  <Plus />
                  Create project
                </button>
                <button disabled={!ready} onClick={openProjects}>
                  <FolderOpen />
                  Browse projects
                </button>
              </div>
              <p className="local-note">
                <Monitor aria-hidden="true" />
                <span>
                  {unavailable
                    ? 'Memory only. Download a backup before leaving.'
                    : 'Saved in this browser. No account or backend.'}{' '}
                  <a href="#local-first">See how local storage works</a>.
                </span>
              </p>
            </div>

            <section className="hero-demo" aria-labelledby="demo-title">
              <div className="hero-demo-heading">
                <div>
                  <p className="eyebrow">Working preview</p>
                  <h2 id="demo-title">Studio starter</h2>
                </div>
                <button
                  className="plain demo-use-button"
                  disabled={!ready}
                  onClick={() => start('Studio', true)}
                >
                  Use this preset <ArrowRight />
                </button>
              </div>
              <p className="demo-caption">
                Sample screen rendered with editable Studio tokens. Its content is illustrative.
              </p>
              <div className="demo-controls">
                <Select
                  label="Sample screen"
                  value={template}
                  options={templates}
                  set={setTemplate}
                />
                {variants[template].length > 1 && (
                  <Select
                    label="Variant"
                    options={variants[template]}
                    value={variantFor(template, variant)}
                    set={changeVariant}
                  />
                )}
                <div className="demo-theme" role="group" aria-label="Preview theme">
                  {(['light', 'dark'] as const).map((option) => (
                    <button
                      key={option}
                      aria-pressed={theme === option}
                      onClick={() => setTheme(option)}
                    >
                      {option === 'light' ? 'Light' : 'Dark'}
                    </button>
                  ))}
                </div>
              </div>
              <div className="demo-screen">
                <Suspense fallback={<p role="status">Loading sample…</p>}>
                  <Scene
                    key={template + variant}
                    page={{
                      ...defaultPage,
                      target: template,
                      variant: variantFor(template, variant),
                    }}
                    t={previewTokens}
                    theme={theme}
                    template={template}
                    width={768}
                  />
                </Suspense>
              </div>
            </section>
          </section>

          <section id="capabilities" className="capabilities" aria-labelledby="capabilities-title">
            <div className="section-heading">
              <div>
                <p className="eyebrow">One token system</p>
                <h2 id="capabilities-title">From foundations to handoff</h2>
              </div>
              <p>
                Each studio works with the same project tokens, so a change can be explored in
                context before it is exported.
              </p>
            </div>
            <div className="capability-groups">
              {capabilityGroups.map((group) => (
                <section className="capability-group" key={group.title}>
                  <h3>{group.title}</h3>
                  <ul>
                    {group.items.map(([Icon, title, description]) => (
                      <li key={title}>
                        <Icon aria-hidden="true" />
                        <div>
                          <h4>{title}</h4>
                          <p>{description}</p>
                        </div>
                      </li>
                    ))}
                  </ul>
                </section>
              ))}
            </div>
          </section>

          <section id="workflow" className="workflow" aria-labelledby="workflow-title">
            <div className="section-heading">
              <div>
                <p className="eyebrow">How it works</p>
                <h2 id="workflow-title">Make a system you can use</h2>
              </div>
              <p>
                Move between studios as one project evolves from a starting point to developer
                output.
              </p>
            </div>
            <ol className="workflow-steps">
              <li>
                <span className="step-number">01</span>
                <h3>Choose a starting point</h3>
                <p>Begin with a neutral token baseline or one of five presets.</p>
              </li>
              <li>
                <span className="step-number">02</span>
                <h3>Shape shared tokens</h3>
                <p>Adjust foundations and component options across the studios.</p>
              </li>
              <li>
                <span className="step-number">03</span>
                <h3>Preview and inspect</h3>
                <p>Compare themes and viewport sizes, then review accessibility findings.</p>
              </li>
              <li>
                <span className="step-number">04</span>
                <h3>Apply and export</h3>
                <p>Keep your project locally and export the values you want to use.</p>
              </li>
            </ol>
          </section>

          <section id="presets" className="presets-section" aria-labelledby="presets-title">
            <div className="row spread presets-heading">
              <div>
                <p className="eyebrow">Start your way</p>
                <h2 id="presets-title">Choose a starting point</h2>
              </div>
              <p>Every preset opens in the same editable workspace.</p>
            </div>
            <div className="gallery">
              {presets.map((option, index) => (
                <button
                  key={option}
                  className={'poster art' + index}
                  disabled={!ready}
                  onClick={() => start(option)}
                >
                  <span className="art" aria-hidden="true">
                    <b style={{ fontFamily: designs[option][3] }}>Aa</b>
                    <i />
                    {index === 2 && <strong>✳</strong>}
                  </span>
                  <span className="preset-copy">
                    <span className="row spread preset-name">
                      {option}
                      <span className="swatches" aria-hidden="true">
                        {designs[option].slice(0, 3).map((color) => (
                          <i key={color} style={{ background: String(color) }} />
                        ))}
                      </span>
                    </span>
                    <small>{presetDescriptions[option]}</small>
                  </span>
                </button>
              ))}
            </div>
          </section>

          <section id="local-first" className="local-section" aria-labelledby="local-title">
            <div>
              <p className="eyebrow">Local-first by default</p>
              <h2 id="local-title">Your projects stay in this browser.</h2>
              <p>
                RanForma stores projects in this browser. It does not use an account, backend or AI
                API. Clearing browser site data can remove local projects, so download a backup from
                My projects if you want to keep a separate copy.
              </p>
            </div>
            <div className="local-actions">
              <button disabled={!ready} onClick={openProjects}>
                <FolderOpen />
                My projects
              </button>
              <small>
                Project backups include applied changes. This tab can recover valid token drafts
                after a reload.
              </small>
            </div>
          </section>

          <footer className="home-footer">
            <Brand />
            <nav aria-label="Footer navigation">
              <a href="#capabilities">Capabilities</a>
              <a href="#workflow">How it works</a>
              <a href="#presets">Presets</a>
              <a href="#local-first">Local data</a>
              <button className="plain" disabled={!ready} onClick={openProjects}>
                My projects
              </button>
            </nav>
            <small>Design tokens, in one working place.</small>
          </footer>
        </>
      )}

      {mode && (
        <ProjectContainer
          library={library && mode === 'projects'}
          title={
            {
              create: 'New project',
              projects: 'My projects',
              rename: 'Rename project',
              delete: 'Delete project?',
            }[mode]
          }
          close={() => {
            if (importing) return;
            fail('');
            if (library) show('projects');
            else {
              show('');
              if (location.search === '?projects') navigate('/', { replace: true });
            }
          }}
        >
          {mode === 'projects' ? (
            <>
              <p>
                {unavailable
                  ? 'Storage unavailable. These projects are temporary.'
                  : 'Projects are saved in this browser. Clearing site data can remove them.'}{' '}
                Download a backup here to keep a copy elsewhere. Backups include applied tokens,
                saved settings, snapshots and scan reports.
              </p>
              <div className="row">
                <button disabled={importing} className="black" onClick={() => start('Neutral')}>
                  <Plus />
                  New project
                </button>
                <label className="upload">
                  <Upload />
                  {importing ? 'Reading backup…' : 'Import backup'}
                  <input
                    disabled={importing}
                    type="file"
                    accept=".json"
                    onChange={(event) => {
                      const file = event.target.files?.[0];
                      if (file) void restore(file);
                      event.target.value = '';
                    }}
                  />
                </label>
              </div>
              {library && (
                <div className="row library-tools">
                  <label>
                    Search projects
                    <input
                      type="search"
                      value={search}
                      onChange={(e) => filter(e.target.value)}
                      placeholder="Find by name"
                    />
                  </label>
                  <Select
                    label="Filter"
                    options={['All', 'Starred', 'Drafts']}
                    value={group}
                    set={groupBy}
                  />
                  <small>
                    {visible.length} of {list.length} projects
                  </small>
                </div>
              )}
              {error && <p role="alert">{error}</p>}
              {importing ? (
                <p role="status">Validating structure and token references…</p>
              ) : !list.length ? (
                <p>No local projects yet. Create one or import a RanForma backup.</p>
              ) : !visible.length ? (
                <p>
                  No matching projects.{' '}
                  <button
                    onClick={() => {
                      filter('');
                      groupBy('All');
                    }}
                  >
                    Clear filters
                  </button>
                </p>
              ) : (
                visible.map(({ project: savedProject, draft, recovery, status }) => (
                  <div className="record" key={savedProject.id}>
                    <div className="row">
                      <span className="swatches">
                        {savedProject.tokens.colors.palette.slice(0, 5).map((c) => (
                          <i key={c.id} style={{ background: c.value }} />
                        ))}
                      </span>
                      <small>
                        {savedProject.page.variant} · {savedProject.snapshots.length} versions ·{' '}
                        {savedProject.reports.length} scans{' '}
                        {savedProject.snapshots[0] &&
                          '· Latest version ' + savedProject.snapshots[0].name}
                      </small>
                    </div>
                    <button className="plain title" onClick={() => open(savedProject.id)}>
                      {savedProject.name}
                    </button>
                    <small>
                      {new Date(savedProject.updated).toLocaleString()} ·{' '}
                      {recovery ? 'Draft to recover' : draft ? 'Draft in memory' : status}
                    </small>
                    <div className="row">
                      <button
                        onClick={() => {
                          choose(savedProject);
                          show('rename');
                          setName(savedProject.name);
                        }}
                      >
                        <Pencil aria-hidden="true" />
                        Rename
                      </button>
                      <button
                        onClick={() =>
                          open(
                            createProject(
                              savedProject.name + ' copy',
                              savedProject.tokens,
                              savedProject.theme,
                              { ...savedProject, starred: false },
                            ),
                          )
                        }
                      >
                        <Copy />
                        Duplicate
                      </button>
                      <button
                        aria-pressed={savedProject.starred}
                        onClick={() =>
                          updateProject(savedProject.id, { starred: !savedProject.starred })
                        }
                      >
                        {savedProject.starred ? 'Starred' : 'Star'}
                      </button>
                      <button onClick={() => navigate('/project/' + savedProject.id + '/history')}>
                        Versions
                      </button>
                      <button onClick={() => backup(savedProject)}>
                        <Download />
                        Backup
                      </button>
                      <button
                        aria-label={'Delete ' + savedProject.name}
                        onClick={() => {
                          choose(savedProject);
                          show('delete');
                        }}
                      >
                        <Trash2 />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </>
          ) : mode === 'delete' ? (
            <>
              <p>
                Delete “{project!.name}” and its draft from this browser? This cannot be undone.
              </p>
              <div className="row">
                <button onClick={() => show('projects')}>Cancel</button>
                <button
                  className="danger"
                  onClick={() => {
                    void removeProject(project!.id);
                    show('projects');
                  }}
                >
                  Delete project
                </button>
              </div>
            </>
          ) : (
            <form
              className="stack"
              onSubmit={(event) => {
                event.preventDefault();
                if (!name.trim()) return;
                if (mode === 'rename') {
                  rename(project!.id, name);
                  show('projects');
                } else {
                  const id = createProject(
                    name,
                    preset === 'Neutral' ? neutralSeed() : seed(preset),
                    fromDemo ? theme : 'light',
                    fromDemo
                      ? {
                          page: {
                            ...defaultPage,
                            target: template,
                            variant: variantFor(template, variant),
                          },
                        }
                      : {},
                  );
                  if (fromDemo) navigate('/project/' + id + '/preview');
                  else open(id);
                }
              }}
            >
              <label>
                Project name
                <input
                  maxLength={64}
                  value={name}
                  autoFocus
                  required
                  onFocus={(event) => event.target.select()}
                  onChange={(event) => setName(event.target.value)}
                />
              </label>
              {name.trim() &&
                unique(name, mode === 'rename' ? project?.id : undefined) !== name.trim() && (
                  <small>
                    Will save as {unique(name, mode === 'rename' ? project?.id : undefined)}
                  </small>
                )}
              {mode === 'create' && (
                <>
                  <Select
                    label="Starting point"
                    value={preset}
                    options={['Neutral', ...presets]}
                    set={setPreset}
                  />
                  {preset === 'Neutral' ? (
                    <>
                      <div className="row" aria-hidden="true">
                        {neutralSeed()
                          .colors.palette.slice(0, 5)
                          .map((color) => (
                            <span
                              className="chip"
                              key={color.id}
                              style={{ background: color.value }}
                            />
                          ))}
                      </div>
                      <small>
                        Starts with muted neutral colors, rounded corners and editable type, layout
                        and motion values.
                      </small>
                    </>
                  ) : (
                    <div className="row" aria-label={preset + ' preset colors'}>
                      {seed(preset)
                        .colors.palette.slice(0, 5)
                        .map((color) => (
                          <span
                            className="chip"
                            key={color.id}
                            style={{ background: color.value }}
                            aria-label={color.value}
                          />
                        ))}
                    </div>
                  )}
                  <small>
                    {unavailable
                      ? 'Memory only. Download a backup before leaving.'
                      : 'Projects stay in this browser. Download a backup to keep a separate copy.'}
                  </small>
                </>
              )}
              <button disabled={!name.trim()} className="black">
                {mode === 'create' ? 'Create project' : 'Save name'} <ArrowRight />
              </button>
            </form>
          )}
        </ProjectContainer>
      )}
    </div>
  );
}

function ProjectContainer({
  library,
  ...props
}: React.ComponentProps<typeof Modal> & { library: boolean }) {
  if (library)
    return (
      <section className="library stack">
        <h1>Project library</h1>
        {props.children}
      </section>
    );
  return <Modal {...props} />;
}
