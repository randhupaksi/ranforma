import { useState, useRef } from 'react';
import {
  ArrowUpRight,
  ArrowRight,
  ChevronDown,
  Layers,
  Activity,
  ShoppingBag,
  Kanban,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import { Example, type SampleProps } from './Sample';
import type { PageSettings } from './model';

type Props = SampleProps & { page: PageSettings };
const landing = {
  Enterprise: {
    tag: 'Operations platform',
    title: 'Every release, in sync.',
    body: 'Plan launches, assign reviews and keep every team working from the same release calendar.',
    cta: 'Explore the platform',
    heading: 'One home for release work',
    features: [
      ['Plan', 'Set a launch date and map milestones across teams.'],
      ['Review', 'Bring feedback and approvals into the same queue.'],
      ['Release', 'Share a changelog with the people who need it.'],
    ],
    detail: 'Inside a launch',
    steps: ['Define the scope', 'Invite reviewers', 'Publish release notes'],
    questions: [
      ['Can I run multiple launches?', 'Each product gets its own calendar and review queue.'],
      ['Who sees the release notes?', 'Choose the audience for each update before publishing.'],
    ],
  },
  Creative: {
    tag: 'Independent design studio',
    title: 'Identity in motion.',
    body: 'A selection of brand worlds, printed matter and digital experiments from our small studio in Bandung.',
    cta: 'View selected work',
    heading: 'Selected projects',
    features: [
      ['Forma / 01', 'A modular identity for a furniture collection.'],
      ['Ripple / 02', 'Packaging for a small-batch print series.'],
      ['Index / 03', 'A digital archive of contemporary type.'],
    ],
    detail: 'Our practice',
    steps: ['Research & interviews', 'Art direction', 'Digital production'],
    questions: [
      ['What do you make?', 'We design identities, publications and digital experiences.'],
      [
        'How do collaborations begin?',
        'Every project starts with a shared brief and a working session.',
      ],
    ],
  },
  Editorial: {
    tag: 'Journal • Volume 08',
    title: 'The shape of everyday things.',
    body: 'Essays on how objects, spaces and letters change the way we live. This issue follows the makers behind familiar forms.',
    cta: 'Read this issue',
    heading: 'In this issue',
    features: [
      ['01   A softer grid', 'Architecture • 8 min read'],
      ['02   The print room', 'Process • 6 min read'],
      ['03   Letters after dark', 'Typography • 12 min read'],
    ],
    detail: 'From the archive',
    steps: ['Vol. 07 / Common ground', 'Vol. 06 / Quiet cities', 'Vol. 05 / In plain sight'],
    questions: [
      ['When is the next issue?', 'A new collection of stories appears each season.'],
      ['Can I read older issues?', 'The archive collects essays from all previous volumes.'],
    ],
  },
};
function Artwork({ style, index = 0 }: { style: string; index?: number }) {
  return (
    <svg
      className="page-art"
      viewBox="0 0 480 340"
      aria-hidden="true"
      preserveAspectRatio="xMidYMid slice"
    >
      <rect width="480" height="340" fill={index === 1 ? 'var(--accent)' : 'var(--primary)'} />
      {style === 'Enterprise' ? (
        <>
          {Array.from({ length: 16 }, (_, i) => (
            <path
              key={i}
              d={'M' + i * 32 + ' 0v340 M0 ' + i * 32 + 'h480'}
              stroke="var(--onPrimary)"
              opacity=".14"
            />
          ))}
          {[0, 1, 2].map((i) => (
            <g key={i} transform={'translate(' + (56 + i * 34) + ' ' + (42 + i * 78) + ')'}>
              <rect width="300" height="66" rx="10" fill="var(--surface)" />
              <circle cx="34" cy="33" r="16" fill={i === 1 ? 'var(--accent)' : 'var(--primary)'} />
              <path d="M27 33l5 5 9-11" fill="none" stroke="var(--surface)" strokeWidth="3" />
              <path d="M65 25h105 M65 41h65" stroke="var(--text)" strokeWidth="6" opacity=".65" />
              <rect x="218" y="23" width="60" height="20" rx="10" fill="var(--border)" />
            </g>
          ))}
        </>
      ) : style === 'Creative' ? (
        <g transform={'translate(240 170) rotate(' + index * 18 + ')'}>
          {Array.from({ length: 18 }, (_, i) => (
            <ellipse
              key={i}
              rx={index === 2 ? 26 : 48}
              ry={index === 1 ? 160 : 125}
              cy="-66"
              transform={'rotate(' + i * 20 + ')'}
              fill={i % 2 ? 'var(--accent)' : 'var(--surface)'}
              stroke="var(--text)"
              strokeWidth="2"
            />
          ))}
          <circle r="62" fill="var(--text)" />
          <circle r="26" fill="var(--surface)" />
        </g>
      ) : (
        <>
          <circle cx="320" cy="118" r="80" fill="var(--surface)" />
          {Array.from({ length: 19 }, (_, i) => (
            <path
              key={i}
              d={
                'M-20 ' +
                (90 + i * 13) +
                ' Q140 ' +
                (20 + i * 15) +
                ' 245 ' +
                (160 + i * 12) +
                ' T520 ' +
                (94 + i * 12) +
                ' V400 H-20Z'
              }
              fill={i % 2 ? 'var(--accent)' : 'var(--text)'}
            />
          ))}
        </>
      )}
    </svg>
  );
}
export function Landing({ page, t, theme }: Props) {
  const style =
    page.variant === 'Creative' || page.variant === 'Editorial' ? page.variant : 'Enterprise';
  const copy = landing[style];
  const root = useRef<HTMLDivElement>(null);
  const [active, pick] = useState(0);
  const [show, set] = useState(false);
  function jump(name: string) {
    const el = root.current?.querySelector<HTMLElement>('[data-block="' + name + '"]');
    el?.focus({ preventScroll: true });
    el?.scrollIntoView?.({ block: 'nearest' });
  }
  const brand = page.brand || 'Orbit';
  const labels = { Highlights: copy.heading, Details: copy.detail, Questions: 'FAQ' };
  const props = { t, theme };
  return (
    <div ref={root} className="web-page" data-style={style}>
      <div className="web-head" data-block="Top" tabIndex={-1}>
        <strong>◒ {brand}</strong>
        <div className="web-links">
          {page.sections.map((s) => (
            <button key={s} onClick={() => jump(s)}>
              {labels[s]}
            </button>
          ))}
        </div>
      </div>
      <div className="web-intro">
        <div>
          <small>{copy.tag}</small>
          <h2 className="display">{page.headline || copy.title}</h2>
          <p>{page.detail || copy.body}</p>
          <Example
            {...props}
            kind="Button"
            label={page.sections.length ? copy.cta : 'About ' + brand}
            onAction={() => (page.sections.length ? jump(page.sections[0]) : set(!show))}
          />
          {!page.sections.length && show && <p>{copy.features[0][1]}</p>}
        </div>
        <Artwork style={style} />
      </div>
      {page.sections.map((section) => (
        <section key={section} className="web-section" data-block={section} tabIndex={-1}>
          <h3>{labels[section]}</h3>
          {section === 'Highlights' ? (
            <div className="web-features">
              {copy.features.map(([title, body], i) => (
                <Example {...props} key={title} kind="Card">
                  {style === 'Creative' ? (
                    <Artwork style={style} index={i} />
                  ) : (
                    <ArrowUpRight aria-hidden="true" />
                  )}
                  <strong>{title}</strong>
                  <p>{body}</p>
                </Example>
              ))}
            </div>
          ) : section === 'Details' ? (
            <div className="web-details">
              <div>
                {copy.steps.map((step, i) => (
                  <button key={step} aria-pressed={active === i} onClick={() => pick(i)}>
                    {step}
                    <ArrowRight />
                  </button>
                ))}
              </div>
              <div key={active} className="web-featured">
                <strong>{copy.features[active][0]}</strong>
                <p>{copy.features[active][1]}</p>
                <Artwork style={style === 'Enterprise' ? 'Creative' : 'Editorial'} index={active} />
              </div>
            </div>
          ) : (
            copy.questions.map(([q, a]) => (
              <details key={q}>
                <summary>
                  {q}
                  <ChevronDown />
                </summary>
                <p>{a}</p>
              </details>
            ))
          )}
        </section>
      ))}
      <div className="web-foot">
        <strong>◒ {brand}</strong>
        <small>{copy.tag}</small>
        <button onClick={() => jump('Top')}>Back to top ↑</button>
      </div>
    </div>
  );
}
const dashboards = {
  Analytics: {
    icon: Activity,
    title: 'Workspace insights',
    label: 'Visits',
    table: 'Traffic by channel',
    names: ['Search', 'Direct', 'Social', 'Newsletter', 'Referral'],
    metrics: ['Visits', 'New members', 'Downloads'],
    values: [12480, 328, 1032],
  },
  Projects: {
    icon: Kanban,
    title: 'Project overview',
    label: 'Tasks completed',
    table: 'Team assignments',
    names: ['Brand refresh', 'Design review', 'New onboarding', 'Illustration', 'Documentation'],
    metrics: ['Completed', 'In progress', 'In review'],
    values: [84, 23, 12],
  },
  Commerce: {
    icon: ShoppingBag,
    title: 'Shop overview',
    label: 'Orders',
    table: 'Product performance',
    names: ['Studio tote', 'Grid notebook', 'Orbit print', 'Desk tray', 'Weekly planner'],
    metrics: ['Orders', 'Customers', 'Returns'],
    values: [1240, 815, 26],
  },
};
export function Dashboard({ page, t, theme }: Props) {
  const style =
    page.variant === 'Projects' || page.variant === 'Commerce' ? page.variant : 'Analytics';
  const data = dashboards[style];
  const [period, set] = useState('This week');
  const [search, filter] = useState('');
  const [selected, select] = useState('');
  const [sort, reverse] = useState(false);
  const [tab, view] = useState('Overview');
  const [tasks, move] = useState([0, 0, 1, 1, 2]);
  const props = { t, theme };
  const current = period === 'This week';
  const lastWeek = data.values.map((v, i) => Math.round(v * [0.82, 0.91, 1.12][i]));
  const values = current ? data.values : lastWeek;
  const comparison = current ? lastWeek : data.values;
  const rows = data.names
    .map((name, i) => ({ name, value: Math.round(values[0] * [0.36, 0.28, 0.17, 0.12, 0.07][i]) }))
    .filter((r) => r.name.toLowerCase().includes(search.toLowerCase()));
  if (sort) rows.reverse();
  const points = current ? [5, 10, 8, 15, 12, 20, 30] : [18, 9, 13, 7, 20, 18, 15];
  const Icon = data.icon;
  return (
    <div className="web-page dash-page" data-style={style}>
      <div className="web-head">
        <strong>◒ {page.brand || 'Orbit'}</strong>
        <div className="web-links">
          {['Overview', data.table].map((v) => (
            <button key={v} aria-pressed={tab === v} onClick={() => view(v)}>
              {v}
            </button>
          ))}
        </div>
        <span className="web-avatar">JR</span>
      </div>
      <div className="dash-title">
        <div>
          <small>{page.detail || style + ' / Weekly summary'}</small>
          <h2>
            <Icon /> {page.headline || data.title}
          </h2>
        </div>
        <label>
          Period{' '}
          <select value={period} onChange={(e) => set(e.target.value)}>
            <option>This week</option>
            <option>Last week</option>
          </select>
        </label>
      </div>
      {tab === 'Overview' &&
        page.sections.map((section) => (
          <div key={section}>
            {section === 'Highlights' ? (
              <div className="web-features dash-metrics">
                {data.metrics.map((name, i) => {
                  const delta = (values[i] / comparison[i] - 1) * 100;
                  const Trend = delta < 0 ? TrendingDown : TrendingUp;
                  return (
                    <Example key={name} {...props} kind="Card">
                      <small>{name}</small>
                      <h3>{values[i].toLocaleString('en-US')}</h3>
                      <div className="row">
                        <small className="metric-change">
                          <Trend aria-hidden="true" />
                          {delta > 0 ? '+' : ''}
                          {delta.toFixed(1)}%
                        </small>
                        <small>vs {current ? 'last week' : 'this week'}</small>
                      </div>
                    </Example>
                  );
                })}
              </div>
            ) : section === 'Details' ? (
              style === 'Projects' ? (
                <div className="web-features">
                  {['Planned', 'In progress', 'Done'].map((column, i) => (
                    <div className="board-column" key={column}>
                      <strong>{column}</strong>
                      {data.names.map(
                        (name, j) =>
                          tasks[j] === i && (
                            <Example key={name} {...props} kind="Card">
                              <strong>{name}</strong>
                              <button
                                onClick={() =>
                                  move(tasks.map((v, k) => (k === j ? (v + 1) % 3 : v)))
                                }
                              >
                                {i === 2 ? 'Reopen' : i === 1 ? 'Complete' : 'Start'} <ArrowRight />
                              </button>
                            </Example>
                          ),
                      )}
                    </div>
                  ))}
                </div>
              ) : style === 'Commerce' ? (
                <div className="shop-board">
                  <Example {...props} kind="Card">
                    <small>Order fulfillment</small>
                    <h3>{current ? 72 : 63}% shipped</h3>
                    {['Shipped', 'Packing', 'Awaiting pickup'].map((name, i) => {
                      const percent = (current ? [72, 20, 8] : [63, 27, 10])[i];
                      return (
                        <label key={name}>
                          {name} · {percent}%<progress value={percent} max="100" />
                        </label>
                      );
                    })}
                  </Example>
                  <Example {...props} kind="Card">
                    <small>Top product</small>
                    <div className="merch">
                      <ShoppingBag />
                      <h3>Studio tote</h3>
                    </div>
                    <strong>{Math.round(values[0] * 0.36)} orders</strong>
                    <Example
                      {...props}
                      kind="Button"
                      label="View orders"
                      onAction={() => {
                        filter('Studio tote');
                        view(data.table);
                      }}
                    />
                  </Example>
                </div>
              ) : (
                <div className="dash-plot">
                  <Example {...props} kind="Card">
                    <strong>{data.label} by day</strong>
                    <div className="weekly">
                      {points.map((n, i) => (
                        <div key={i}>
                          <small>{Math.round((n * values[0]) / 100).toLocaleString('en-US')}</small>
                          <i data-peak={n === Math.max(...points)} style={{ height: n * 4 }} />
                          <small>{['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'][i]}</small>
                        </div>
                      ))}
                    </div>
                  </Example>
                  <Example {...props} kind="Card">
                    <strong>Returning visitors</strong>
                    <div
                      className="ring"
                      style={{
                        background:
                          'conic-gradient(var(--primary) ' +
                          (current ? 72 : 63) +
                          '%,var(--border) 0)',
                      }}
                    >
                      <b>{current ? 72 : 63}%</b>
                    </div>
                    <div className="row spread visitor-key">
                      <small>Returning · {current ? 72 : 63}%</small>
                      <small>New · {current ? 28 : 37}%</small>
                    </div>
                  </Example>
                </div>
              )
            ) : (
              <Example {...props} kind="Card">
                <strong>Weekly notes</strong>
                <p>
                  {style === 'Projects'
                    ? 'Review the board before the next planning session.'
                    : style === 'Commerce'
                      ? 'Studio tote led orders this week.'
                      : data.label + ' peaked on ' + (current ? 'Sunday' : 'Friday') + '.'}
                </p>
                <Example
                  {...props}
                  kind="Button"
                  label={'View ' + data.table.toLowerCase()}
                  onAction={() => view(data.table)}
                />
              </Example>
            )}
          </div>
        ))}
      <div className="dash-table">
        <div className="row spread">
          <h3>{data.table}</h3>
          <input
            aria-label="Filter rows"
            placeholder="Filter rows…"
            value={search}
            onChange={(e) => filter(e.target.value)}
          />
        </div>
        <table>
          <thead>
            <tr>
              <th scope="col">Name</th>
              <th scope="col" aria-sort={sort ? 'ascending' : 'descending'}>
                <button onClick={() => reverse(!sort)}>
                  {data.label} {sort ? '↑' : '↓'}
                </button>
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.name}>
                <td>
                  <button
                    aria-expanded={selected === r.name}
                    onClick={() => select(selected === r.name ? '' : r.name)}
                  >
                    {r.name} <ChevronDown />
                  </button>
                  {selected === r.name && (
                    <p>
                      {Math.round((r.value / values[0]) * 100)}% of {data.label.toLowerCase()} ·{' '}
                      {period}
                    </p>
                  )}
                </td>
                <td>{r.value.toLocaleString('en-US')}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {!rows.length && (
          <p role="status">
            No matches. <button onClick={() => filter('')}>Clear filter</button>
          </p>
        )}
      </div>
      <div className="web-foot">
        <Layers />{' '}
        <small>
          {page.brand || 'Orbit'} / {style}
        </small>
        <small>Sample data · {period}</small>
      </div>
    </div>
  );
}
