import { useState, useRef, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  ArrowUpRight,
  LayoutDashboard,
  Maximize2,
  Minimize2,
  Monitor,
  PanelsTopLeft,
  Scan,
  Smartphone,
  Tablet,
  ScanSearch,
} from 'lucide-react';
import { gradient, type ComponentName, templates, type Template } from './model';
import { Example, Surface, type SampleProps } from './Sample';
import { Check, Range, Select, type StudioProps } from './ui';
import { defaultPage, variantFor, variants, type PageSettings, changes } from './model';
import { Landing, Dashboard } from './FullPages';
import { previewPage, useStore } from './store';
import './pages.css';

const viewports = [
  { name: 'Fit', icon: Scan, width: null },
  { name: 'Mobile', icon: Smartphone, width: 375 },
  { name: 'Tablet', icon: Tablet, width: 768 },
  { name: 'Desktop', icon: Monitor, width: 1280 },
];
export function Scene({
  t,
  theme,
  width,
  template,
  page = defaultPage,
}: { width: number; template: Template; page?: PageSettings } & SampleProps) {
  const [count, add] = useState(0);
  const [sent, submit] = useState(false);
  const [topic, change] = useState(0);
  const props = { t, theme };
  const example = (kind: ComponentName, label?: string, onAction?: () => void) => (
    <Example {...props} kind={kind} label={label} onAction={onAction} />
  );
  if (template === 'Dashboard' || template === 'Landing page') {
    const Page = template === 'Dashboard' ? Dashboard : Landing;
    return (
      <Surface {...props} width={width}>
        <Page {...props} page={{ ...page, variant: variantFor(template, page.variant) }} />
      </Surface>
    );
  }
  const banner = <div className="banner" style={{ background: gradient(t.colors) }} />;
  return (
    <Surface {...props} width={width}>
      <div className="row spread">
        <h3>◒ Orbit</h3>
        {example('Dropdown')}
      </div>
      {template === 'Authentication' ? (
        <>
          <h2>Welcome back</h2>
          <p>Try the sample form using a fictional workspace.</p>
          <form
            className="stack"
            onSubmit={(e) => {
              e.preventDefault();
              submit(true);
            }}
          >
            {example('Input', 'Workspace')}
            {example('Checkbox')}
            {example('Button', 'Continue')}
            {sent && <p role="status">Demo complete. No details submitted.</p>}
          </form>
        </>
      ) : template === 'E-commerce' ? (
        <>
          <h2>Print shop · Bag ({count})</h2>
          <div className="cards">
            {['Solar study', 'Daylight', 'After hours'].map((x, i) => (
              <Example kind="Card" key={x} {...props}>
                <div
                  className="banner"
                  style={{ background: gradient({ ...t.colors, angle: 45 * i }) }}
                />
                <h3>{x}</h3>
                <p>Art print · £{20 + i * 5}</p>
                {example('Button', 'Add to bag', () => add((c) => c + 1))}
              </Example>
            ))}
          </div>
        </>
      ) : (
        <>
          <small>Course · Visual foundations</small>
          <h2>{['Color relationships', 'The type scale', 'Building a grid'][topic]}</h2>
          {banner}
          <p>Lesson {topic + 1} of 3</p>
          <progress max="3" value={topic + 1} />
          {example('Button', topic === 2 ? 'Restart course' : 'Next lesson', () =>
            change((topic + 1) % 3),
          )}
        </>
      )}
    </Surface>
  );
}

function PageFrame({
  t,
  theme,
  page,
  fit,
  label,
}: { page: PageSettings; fit: boolean; label: string } & SampleProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [available, measure] = useState(page.width);
  useEffect(() => {
    const node = ref.current;
    if (!node || typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(([entry]) => measure(Math.round(entry.contentRect.width)));
    observer.observe(node);
    return () => observer.disconnect();
  }, [page.target, page.variant]);
  const width = fit && available ? Math.min(1920, available) : page.width;
  return (
    <div className="canvas">
      <small>
        {label} · {theme} · {width}px
      </small>
      <div
        className="scroll page-window"
        key={page.target + page.variant}
        ref={ref}
        tabIndex={0}
        role="region"
        aria-label={label + ' ' + theme + ' page'}
      >
        <div style={{ width: fit ? 'min(100%, 1920px)' : width, margin: 'auto' }}>
          <Scene t={t} theme={theme} width={width} template={page.target} page={page} />
        </div>
      </div>
    </div>
  );
}
export function Preview({
  t,
  theme,
  go,
  project: p,
  compact,
}: StudioProps & { compact?: boolean }) {
  const [query, setQuery] = useSearchParams();
  const saved = useStore((s) => s.items[p.id]?.preview) ?? p.page;
  const target = templates.find((x) => x === query.get('target')) ?? saved.target;
  const size = Number(query.get('width'));
  const page = {
    ...saved,
    target,
    variant: variantFor(target, query.get('variant') ?? saved.variant),
    width: Number.isInteger(size) && size >= 160 && size <= 1920 ? size : saved.width,
  };
  const [fit, resize] = useState(!query.has('width') && (saved.fit ?? true));
  const [both, compare] = useState(false);
  const [revision, choose] = useState(query.get('revision') ?? '');
  const [full, expand] = useState(false);
  const [tools, toggleTools] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (full) dialog.current?.showModal();
  }, [full]);
  const Frame = full ? 'dialog' : 'section';
  const brand = p.brands.find((x) => 'brand:' + x.name === revision);
  const before = brand
    ? { ...t, colors: brand.colors }
    : revision === 'Applied'
      ? p.tokens
      : p.snapshots.find((s) => String(s.at) === revision)?.tokens;
  function change(patch: Partial<PageSettings>) {
    const next = { ...page, fit, ...patch };
    previewPage(p.id, next);
    if (query.size) setQuery({}, { replace: true });
  }
  function select(target: Template) {
    change({ target, variant: variantFor(target), headline: '', detail: '' });
  }
  const viewportButtons = viewports.map(({ name, icon: Icon, width }) => (
    <button
      key={name}
      title={compact ? name : undefined}
      aria-pressed={width === null ? fit : !fit && page.width === width}
      onClick={() => {
        resize(width === null);
        change({ fit: width === null, width: width ?? page.width });
      }}
    >
      {compact && <Icon aria-hidden="true" />}
      <span className={compact ? 'sr-only' : undefined}>{name}</span>
    </button>
  ));
  const picker = (
    <div className="row page-picker">
      <div className="row family-tabs" role="group" aria-label="Full pages">
        {(['Dashboard', 'Landing page'] as const).map((x) => (
          <button
            key={x}
            aria-pressed={target === x}
            onClick={() => {
              if (target !== x) select(x);
            }}
          >
            {x === 'Dashboard' ? (
              <LayoutDashboard aria-hidden="true" />
            ) : (
              <PanelsTopLeft aria-hidden="true" />
            )}
            {x}
          </button>
        ))}
      </div>
      {variants[target].length > 1 && (
        <Select
          label="Page variant"
          value={page.variant}
          options={variants[target]}
          set={(variant) => change({ variant, headline: '', detail: '' })}
        />
      )}
      {(!compact || variants[target].length === 1) && (
        <Select
          className="more-screens"
          label="Other screens"
          value={variants[target].length === 1 ? target : ''}
          options={templates.filter((x) => variants[x].length === 1)}
          set={select}
          placeholder="Choose screen"
        />
      )}
    </div>
  );
  const expandButton = (
    <button
      onClick={() => {
        toggleTools(false);
        expand(!full);
      }}
    >
      {full ? <Minimize2 /> : <Maximize2 />}
      {full ? 'Exit' : 'Expand'}
    </button>
  );
  const sectionNames =
    target === 'Dashboard'
      ? [
          'Metrics',
          page.variant === 'Projects'
            ? 'Board'
            : page.variant === 'Commerce'
              ? 'Fulfillment'
              : 'Charts',
          'Notes',
        ]
      : ['Highlights', 'Details', 'Questions'];
  const all = defaultPage.sections;
  return (
    <Frame
      ref={(el: HTMLElement | null) => {
        dialog.current = el instanceof HTMLDialogElement ? el : null;
      }}
      aria-label={full ? 'Expanded preview' : undefined}
      onCancel={() => {
        expand(false);
        toggleTools(false);
      }}
      className={
        compact
          ? 'stack overview-preview' + (full ? ' full' : '')
          : full
            ? 'stack full' + (!tools ? ' focused' : '')
            : 'stack preview-workbench' + (tools ? ' tools-open' : '')
      }
    >
      <div className="row spread preview-header">
        {compact ? <h2>Live preview</h2> : picker}
        <div className="row preview-actions">
          {compact ? (
            <button
              onClick={() => {
                previewPage(p.id, { ...page, fit });
                go('preview');
              }}
            >
              Open studio <ArrowUpRight />
            </button>
          ) : (
            <>
              <button
                className="reset-view"
                onClick={() => {
                  resize(p.page.fit ?? true);
                  compare(false);
                  choose('');
                  change({ ...p.page, fit: p.page.fit ?? true });
                }}
              >
                Reset view
              </button>
              <button
                className="toggle-tools"
                aria-expanded={tools}
                onClick={() => toggleTools(!tools)}
              >
                {tools ? 'Hide tools' : 'View tools'}
              </button>
              {expandButton}
            </>
          )}
          <button
            className="button-primary"
            onClick={() => {
              previewPage(p.id, page);
              go(
                'inspector?' +
                  new URLSearchParams({
                    target,
                    variant: page.variant,
                    width: String(
                      fit
                        ? Math.min(
                            1920,
                            Math.max(
                              160,
                              document.querySelector(full ? 'dialog .page-window' : '.page-window')
                                ?.clientWidth || page.width,
                            ),
                          )
                        : page.width,
                    ),
                  }),
              );
            }}
          >
            {compact && <ScanSearch />} Inspect
          </button>
        </div>
      </div>
      {compact ? (
        <div className="row spread overview-toolbar">
          {picker}
          <div className="row spread overview-viewport">
            <div className="row" role="group" aria-label="Preview width">
              {viewportButtons}
            </div>
            {expandButton}
          </div>
        </div>
      ) : (
        <>
          <div className="row view-bar">
            {viewportButtons}
            <Range
              label={fit ? 'Custom width (px)' : 'Viewport (px)'}
              min={Math.min(320, page.width)}
              max={1920}
              value={page.width}
              set={(width) => {
                resize(false);
                change({ width, fit: false });
              }}
            />
            <Check
              label="Compare light and dark"
              value={both}
              set={(v) => {
                compare(v);
                choose('');
              }}
            />
            <Select
              label="Compare with"
              value={revision}
              options={[
                { value: '', label: 'Off' },
                { value: 'Applied', label: 'Applied' },
                ...p.brands.map((x) => ({
                  value: 'brand:' + x.name,
                  label: 'Brand · ' + x.name,
                })),
                ...p.snapshots.map((s) => ({
                  value: String(s.at),
                  label: 'Version · ' + s.name,
                })),
              ]}
              set={(next) => {
                choose(next);
                compare(false);
              }}
            />
          </div>
          {before && (
            <small>
              Changes from reference · {changes(before, t).join(', ') || 'Identical tokens'}
            </small>
          )}
          {variants[target].length > 1 && (
            <details className="page-options">
              <summary>Edit page content and sections</summary>
              <div className="stack">
                <div className="row">
                  {(['brand', 'headline', 'detail'] as const).map((k, i) => (
                    <label key={k}>
                      {['Brand name', 'Page title', 'Supporting text'][i]}
                      <input
                        placeholder="Use template text"
                        maxLength={[40, 120, 240][i]}
                        value={page[k]}
                        onChange={(e) => change({ [k]: e.target.value })}
                      />
                    </label>
                  ))}
                </div>
                <div className="row">
                  {[...page.sections, ...all.filter((x) => !page.sections.includes(x))].map(
                    (x, i) => (
                      <div key={x} className="row">
                        <Check
                          label={sectionNames[all.indexOf(x)]}
                          value={page.sections.includes(x)}
                          set={(on) =>
                            change({
                              sections: on
                                ? [...page.sections, x]
                                : page.sections.filter((y) => y !== x),
                            })
                          }
                        />
                        {i > 0 && i < page.sections.length && (
                          <button
                            aria-label={'Move ' + sectionNames[all.indexOf(x)] + ' earlier'}
                            onClick={() => {
                              const a = [...page.sections];
                              a.splice(i, 1);
                              a.splice(i - 1, 0, x);
                              change({ sections: a });
                            }}
                          >
                            ↑
                          </button>
                        )}
                      </div>
                    ),
                  )}
                </div>
                <div className="row">
                  <small>
                    Page content, sections, and viewport save automatically. Changing the variant
                    resets the title and supporting text.
                  </small>
                </div>
              </div>
            </details>
          )}
        </>
      )}
      <div className="compare">
        {before && <PageFrame t={before} page={page} theme={theme} fit={fit} label="Reference" />}
        {(both ? (['light', 'dark'] as const) : [theme]).map((mode) => (
          <PageFrame key={mode} t={t} theme={mode} page={page} fit={fit} label={page.variant} />
        ))}
      </div>
    </Frame>
  );
}
