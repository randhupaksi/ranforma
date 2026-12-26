import { useState, useRef, lazy, Suspense } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  Box,
  Code2,
  Dna,
  FolderOpen,
  Grid2X2,
  HardDrive,
  PanelsTopLeft,
  Palette,
  Plus,
  ScanEye,
  Type,
  Upload,
  Wind,
  Download,
  Trash2,
  Copy,
  MoreHorizontal,
  History as HistoryIcon,
  Pencil,
  Monitor,
} from 'lucide-react';
import { DropdownMenu } from 'radix-ui';
import { Marketing, Specimen, TokenStudy, About } from './Marketing';
import {
  Walkthrough,
  People,
  DataGuide,
  PlatformExtras,
  Gallery,
  PreviewGuide,
  TypePrint,
} from './Stories';
import type { Page } from './publicPages';
import { Link, useNavigate } from 'react-router-dom';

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

const presetDescriptions: Record<Preset, string> = {
  Studio: 'Coral, cobalt and gold',
  Editorial: 'Warm tones with serif-led type',
  Playful: 'Expressive color and rounded shapes',
  Enterprise: 'Structured blue and teal roles',
  Minimal: 'Quiet color and restrained shapes',
};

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

export default function Home({ library = false, page = '/' }: { library?: boolean; page?: Page }) {
  const navigate = useNavigate();
  const { ready, items, unavailable } = useStore();
  const [mode, show] = useState<'create' | 'projects' | 'rename' | 'delete' | ''>(
    library || location.search === '?projects' ? 'projects' : '',
  );
  const [project, choose] = useState<Project>();
  const [name, setName] = useState('');
  const [preset, setPreset] = useState<Preset | 'Neutral'>('Neutral');
  const [importing, setImporting] = useState(false);
  const [demoStyle, pickStyle] = useState<Preset>('Studio');
  const demo = useRef<HTMLElement>(null);
  function reveal() {
    demo.current?.focus({ preventScroll: true });
    demo.current?.scrollIntoView({ block: 'start' });
  }
  const [width, setWidth] = useState(768);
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

    setPreset(value);
    setName(unique(value === 'Neutral' ? 'Untitled' : value));
    show('create');
  }

  async function restore(file: File) {
    if (importing) return;
    setImporting(true);
    try {
      const data = await readBackup(file);
      open(createProject(data.name, data.tokens, data.theme, data));
      notify('Backup restored as a new project');
    } catch (e) {
      notify((e as Error).message, 'error');
    } finally {
      setImporting(false);
    }
  }

  function openProjects() {
    navigate('/projects');
  }

  return (
    <div className="home">
      {!ready && (
        <p className="loading-status" role="status">
          Opening local projects…
        </p>
      )}
      {library ? (
        <header className="top">
          <Brand />
          <button onClick={() => navigate('/')}>Home</button>
        </header>
      ) : (
        <Marketing
          page={page}
          ready={ready}
          recent={latest?.name}
          start={() => (latest ? open(latest.id) : start('Neutral'))}
        >
          {page === '/' && (
            <>
              <section className="hero" aria-labelledby="hero-title">
                <div className="hero-copy">
                  <div className="eyebrow">
                    <span className="dot" /> Design system engineering platform
                  </div>
                  <h1 id="hero-title" tabIndex={-1}>
                    Design systems,
                    <br />
                    <em>by design.</em>
                  </h1>
                  <p>
                    Build a design system in your browser. Pick colors and type, see them on a
                    working page, then export the tokens to your codebase.
                  </p>
                  <div className="row hero-actions">
                    <button
                      className="button-primary"
                      disabled={!ready}
                      onClick={() => start('Neutral')}
                    >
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
                      <Link to="/about#local-first">See how local storage works</Link>.
                    </span>
                  </p>
                </div>

                <Specimen ready={ready} onPick={(p) => start(p)} />
              </section>
              <div className="directory">
                <Link to="/platform">
                  <h2>From foundations to handoff</h2>
                  <ArrowUpRight />
                </Link>
                <Link to="/how-it-works">
                  <h2>Make a system you can use</h2>
                  <ArrowUpRight />
                </Link>
              </div>
            </>
          )}
          {page === '/platform' && (
            <>
              <TokenStudy />
              <section
                id="capabilities"
                className="capabilities"
                aria-labelledby="capabilities-title"
              >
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
              <PlatformExtras />
            </>
          )}
          {page === '/how-it-works' && <Walkthrough ready={ready} start={() => start('Studio')} />}
          {page === '/preview' && (
            <div className="stage-title">
              <h1 tabIndex={-1}>
                Live <em>preview</em>
              </h1>
              <p>
                Try a sample page before starting a project. Scroll inside the frame to explore the
                full layout.
              </p>
            </div>
          )}
          {(page === '/' || page === '/preview') && (
            <div className={page === '/' ? 'teaser' : 'theatre'}>
              {page === '/' && (
                <div>
                  <p className="eyebrow">Live preview</p>
                  <h2>Try the system on a page.</h2>
                  <Link to="/preview">
                    Explore screen sizes <ArrowRight />
                  </Link>
                </div>
              )}
              <section ref={demo} tabIndex={-1} className="hero-demo" aria-labelledby="demo-title">
                <div className="hero-demo-heading">
                  <div>
                    <p className="eyebrow">Working preview</p>
                    <h2 id="demo-title">{demoStyle} starter</h2>
                  </div>
                  <button
                    className="plain demo-use-button"
                    disabled={!ready}
                    onClick={() => start(demoStyle, true)}
                  >
                    Create from preview <ArrowRight />
                  </button>
                </div>
                <p className="demo-caption">
                  Sample screen rendered with editable {demoStyle} tokens. Its content is
                  illustrative.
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
                {page === '/preview' && (
                  <div className="row device-picker" role="group" aria-label="Preview width">
                    {[375, 768, 1280].map((w) => (
                      <button key={w} aria-pressed={width === w} onClick={() => setWidth(w)}>
                        {w === 375 ? 'Mobile' : w === 768 ? 'Tablet' : 'Desktop'} · {w}px
                      </button>
                    ))}
                  </div>
                )}
                <div
                  key={template + variant + width}
                  className="demo-screen"
                  role="region"
                  tabIndex={0}
                  aria-label="Interactive sample"
                >
                  <div style={{ width: page === '/preview' ? width : '100%', margin: 'auto' }}>
                    <Suspense fallback={<p role="status">Loading sample…</p>}>
                      <Scene
                        key={template + variant}
                        page={{
                          ...defaultPage,
                          target: template,
                          variant: variantFor(template, variant),
                        }}
                        t={seed(demoStyle)}
                        theme={theme}
                        template={template}
                        width={page === '/preview' ? width : 768}
                      />
                    </Suspense>
                  </div>
                </div>
              </section>
            </div>
          )}
          {page === '/' && (
            <>
              <TypePrint />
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

              <p className="storage-note">
                Clearing browser site data can remove local projects.{' '}
                <Link to="/about#local-first">Learn about backups</Link>
              </p>
            </>
          )}
          {page === '/about' && (
            <>
              <About />
              <People />
              <section id="local-first" className="local-section" aria-labelledby="local-title">
                <div>
                  <p className="eyebrow">Local-first by default</p>
                  <h2 id="local-title">Your projects stay in this browser.</h2>
                  <p>
                    RanForma stores projects in this browser. It does not use an account, backend or
                    AI API. Clearing browser site data can remove local projects, so download a
                    backup from My projects if you want to keep a separate copy.
                  </p>
                </div>
                <div className="local-actions">
                  <button disabled={!ready} onClick={openProjects}>
                    <FolderOpen />
                    My projects
                  </button>
                  <small>
                    Project edits save automatically in this browser. Download a backup for a
                    separate copy.
                  </small>
                </div>
              </section>
            </>
          )}
          {page === '/about' && <DataGuide />}
          {page === '/preview' && (
            <>
              <Gallery
                show={(t, v) => {
                  setTemplate(t);
                  changeVariant(v);
                  reveal();
                }}
              />
              <PreviewGuide
                pick={(p) => {
                  pickStyle(p);
                  reveal();
                }}
              />
            </>
          )}
          {page !== '/' && (
            <div className="next-page">
              <Link
                to={
                  page === '/platform'
                    ? '/how-it-works'
                    : page === '/how-it-works'
                      ? '/preview'
                      : page === '/preview'
                        ? '/about'
                        : '/platform'
                }
              >
                {page === '/platform'
                  ? 'How it works'
                  : page === '/how-it-works'
                    ? 'Try Live preview'
                    : page === '/preview'
                      ? 'About RanForma'
                      : 'Explore the platform'}{' '}
                <ArrowRight />
              </Link>
              <button className="button-primary" disabled={!ready} onClick={() => start('Neutral')}>
                Create project <Plus />
              </button>
            </div>
          )}
        </Marketing>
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
                saved settings, snapshots and scan reports. Importing a backup creates a separate
                project.
              </p>
              <div className="row">
                <button
                  disabled={importing}
                  className="button-primary"
                  onClick={() => start('Neutral')}
                >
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
                        {savedProject.page.target} · {savedProject.page.variant} ·{' '}
                        {savedProject.snapshots.length} versions · {savedProject.reports.length}{' '}
                        scans{' '}
                        {savedProject.snapshots[0] &&
                          '· Latest version ' + savedProject.snapshots[0].name}
                      </small>
                    </div>
                    <h2 className="record-title">
                      <button className="plain title" onClick={() => open(savedProject.id)}>
                        {savedProject.name}
                      </button>
                    </h2>
                    <small>
                      {new Date(savedProject.updated).toLocaleString()} ·{' '}
                      {recovery ? 'Draft to recover' : draft ? 'Saving automatically' : status}
                    </small>
                    <div className="row record-actions">
                      <button
                        aria-pressed={savedProject.starred}
                        aria-label={savedProject.starred ? 'Remove star' : 'Star project'}
                        onClick={() =>
                          updateProject(savedProject.id, { starred: !savedProject.starred })
                        }
                      >
                        {savedProject.starred ? 'Starred' : 'Star'}
                      </button>
                      <DropdownMenu.Root>
                        <DropdownMenu.Trigger asChild>
                          <button aria-label={'More actions for ' + savedProject.name}>
                            <MoreHorizontal aria-hidden="true" />
                            More
                          </button>
                        </DropdownMenu.Trigger>
                        <DropdownMenu.Portal>
                          <DropdownMenu.Content className="menu-content" align="end" sideOffset={6}>
                            <DropdownMenu.Item
                              className="menu-item"
                              onSelect={() => {
                                choose(savedProject);
                                show('rename');
                                setName(savedProject.name);
                              }}
                            >
                              <Pencil aria-hidden="true" /> Rename
                            </DropdownMenu.Item>
                            <DropdownMenu.Item
                              className="menu-item"
                              onSelect={() =>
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
                              <Copy aria-hidden="true" /> Duplicate
                            </DropdownMenu.Item>
                            <DropdownMenu.Item
                              className="menu-item"
                              onSelect={() => navigate('/project/' + savedProject.id + '/history')}
                            >
                              <HistoryIcon aria-hidden="true" /> Versions
                            </DropdownMenu.Item>
                            <DropdownMenu.Item
                              className="menu-item"
                              onSelect={() => backup(savedProject)}
                            >
                              <Download aria-hidden="true" /> Download backup
                            </DropdownMenu.Item>
                            <DropdownMenu.Separator className="menu-separator" />
                            <DropdownMenu.Item
                              className="menu-item menu-item-danger"
                              onSelect={() => {
                                choose(savedProject);
                                show('delete');
                              }}
                            >
                              <Trash2 aria-hidden="true" /> Delete project
                            </DropdownMenu.Item>
                          </DropdownMenu.Content>
                        </DropdownMenu.Portal>
                      </DropdownMenu.Root>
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
                            ...(page === '/preview' ? { width, fit: false } : {}),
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
              <button disabled={!name.trim()} className="button-primary">
                {mode === 'create' ? 'Create project' : 'Rename project'} <ArrowRight />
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
