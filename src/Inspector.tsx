import { useSearchParams } from 'react-router-dom';
import { useRef, useState } from 'react';
import {
  filterDeficiencyDeuter,
  filterDeficiencyProt,
  filterDeficiencyTrit,
  formatHex,
} from 'culori';
import {
  components,
  contrast,
  ink,
  roles,
  semantic,
  type Role,
  templates,
  variants,
  variantFor,
  freeColorIds,
  changes,
  schema,
} from './model';
import { Range, Select, Split, type StudioProps } from './ui';
import { inspect } from './inspect';
import { Scene } from './Preview';
import { Example, Surface } from './Sample';
import { notify, previewPage, useStore, updateProject, download } from './store';
const filters = {
  None: (s: string) => s,
  Protanopia: filterDeficiencyProt(),
  Deuteranopia: filterDeficiencyDeuter(),
  Tritanopia: filterDeficiencyTrit(),
};
export default function Inspector({ t, theme, edit, go, project: p }: StudioProps) {
  const [fg, front] = useState<Role>('text');
  const [bg, back] = useState<Role>('surface');
  const [kind, choose] = useState('Normal text');
  const [filter, view] = useState<keyof typeof filters>('None');
  const [query] = useSearchParams();
  const saved = useStore((s) => s.items[p.id]?.preview) ?? p.page;
  const targets = [...templates, 'Components'] as const;
  const [target, select] = useState<(typeof targets)[number]>(
    targets.find((x) => x === query.get('target')) ?? saved.target,
  );

  const [style, selectStyle] = useState(query.get('variant') ?? saved.variant);
  const [previous, pick] = useState('');
  const past = p.reports.find((r) => String(r.at) === previous);
  const size = Number(query.get('width'));
  const [width, setWidth] = useState(
    Number.isInteger(size) && size >= 160 && size <= 1920 ? size : saved.width,
  );
  const template = target === 'Components' ? saved.target : target;
  const variant = variantFor(template, style);
  const page = {
    ...saved,
    ...(variant === saved.variant ? {} : { headline: '', detail: '' }),
    target: template,
    variant,
    width,
  };
  const context = (page: typeof saved) =>
    JSON.stringify([
      page.target,
      page.variant,
      page.width,
      page.brand,
      page.headline,
      page.detail,
      page.sections,
    ]);
  const catalog = target === 'Components';
  function revisit() {
    previewPage(p.id, page);
    go(
      catalog
        ? 'components'
        : 'preview?' + new URLSearchParams({ target, variant: page.variant, width: String(width) }),
    );
  }
  function reportRows(rows: string[]) {
    return (
      <>
        {rows.map((line, i) => (
          <p key={i} style={{ overflowWrap: 'anywhere' }}>
            {line}
          </p>
        ))}
        {rows.some((line) => /contrast/i.test(line)) && (
          <button onClick={() => go('color?swatch=' + t.colors[theme].text)}>
            Review text and surface colors
          </button>
        )}
      </>
    );
  }
  const findings = inspect(t);
  const [report, show] = useState<{ key: string; rows: string[] }>();
  const [busy, set] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const colors = semantic(t, theme);
  const ratio = contrast(colors[fg], colors[bg]);
  const alternative = ink(colors[bg]);
  const limit = kind === 'Normal text' ? 4.5 : 3;
  const key = JSON.stringify([t, theme, target, filter, page]);
  const simulated = {
    ...t,
    colors: {
      ...t.colors,
      palette: t.colors.palette.map((p) => ({
        ...p,
        wide: filter === 'None' ? p.wide : undefined,
        value: formatHex(filters[filter](p.value)),
      })),
    },
  };
  function fix() {
    const c = t.colors;
    const found = c.palette.find((p) => p.value === alternative);
    if (!found && c.palette.length >= 64) return notify('Free a palette slot first.');
    const id = found?.id ?? freeColorIds(c.palette)[0];
    edit({
      colors: {
        ...c,
        palette: found ? c.palette : [...c.palette, { value: alternative, id, locked: false }],
        [theme]: { ...c[theme], [fg]: id },
      },
    });
  }
  async function audit() {
    set(true);
    try {
      const root = ref.current;
      const axe = (await import('axe-core')).default;
      if (!root || root !== ref.current) return;
      const result = await axe.run(root);
      const rows = [
        ...result.violations.flatMap((v) =>
          v.nodes.map((n) => [v.impact, v.help, n.target.join(' '), n.failureSummary].join(' · ')),
        ),
        ...result.incomplete.map((v) =>
          ['Manual review', v.help, ...(v.nodes ?? []).map((n) => n.target.join(' '))].join(' · '),
        ),
      ];
      show({ key, rows });
      const record = {
        at: Date.now(),
        tokens: t,
        theme,
        page,
        catalog,
        checks: findings,
        rows: rows.slice(0, 200).map((line) => line.slice(0, 1800)),
      };
      const current = useStore.getState().items[p.id]?.project;
      if (current && schema.safeParse(t).success)
        updateProject(p.id, { reports: [record, ...current.reports].slice(0, 8) });
      else notify('Fix draft validation errors to save a report.');
    } catch {
      notify('Audit unavailable. Retry with the preview visible.');
    } finally {
      set(false);
    }
  }
  return (
    <Split
      controls={
        <>
          <h3>Contrast · {theme}</h3>
          <Select label="Foreground" value={fg} options={roles} set={front} />
          <Select label="Background" value={bg} options={roles} set={back} />
          <Select
            label="Usage"
            options={['Normal text', 'Large text', 'Non-text']}
            value={kind}
            set={choose}
          />
          <div
            style={{
              background: colors[bg],
              color: colors[fg],
              padding: 24,
              fontSize: kind === 'Large text' ? 26 : 16,
            }}
          >
            {kind === 'Non-text' ? '■' : 'Sample text'}
          </div>
          <h2>{ratio.toFixed(2)}∶1</h2>
          <strong>
            {ratio >= limit ? 'Pass' : 'Fail'} · AA threshold {limit}∶1
          </strong>
          {ratio < limit &&
            (fg === bg ? (
              <p>Choose different roles to review a fix.</p>
            ) : (
              <>
                <p>Suggested foreground</p>
                <button style={{ background: colors[bg], color: alternative }} onClick={fix}>
                  Stage {alternative} · {contrast(alternative, colors[bg]).toFixed(2)}∶1
                </button>
              </>
            ))}
          {(['text', 'onPrimary', 'error', 'success', 'warning'] as const).map((k) => {
            const other = k === 'onPrimary' ? 'primary' : 'surface';
            const n = contrast(colors[k], colors[other]);
            return (
              <button
                key={k}
                onClick={() => {
                  front(k);
                  back(other);
                  choose('Normal text');
                }}
              >
                {k} / {other} · {n.toFixed(2)} {n < 4.5 ? 'Fail' : 'Pass'}
              </button>
            );
          })}
          <button onClick={() => go('color?swatch=' + t.colors[theme][fg])}>Edit mappings</button>
        </>
      }
    >
      <div className="panel stack">
        <h3>Consistency</h3>
        {findings.length ? (
          findings.map((item) => (
            <button key={item.label} onClick={() => go(item.studio)}>
              {item.priority} · {item.label} → {item.studio}
            </button>
          ))
        ) : (
          <p>
            No duplicate or unused colors, missing references or spacing and radius issues detected.
          </p>
        )}
      </div>
      <div className="panel stack">
        <Select
          label="Audit target"
          value={target}
          options={[...templates, 'Components']}
          set={select}
        />
        {!catalog && variants[template].length > 1 && (
          <Select
            label="Page variant"
            options={variants[template]}
            value={page.variant}
            set={selectStyle}
          />
        )}
        <div className="row">
          <Range
            label="Audit width (px)"
            min={Math.min(320, width)}
            max={1920}
            value={width}
            set={setWidth}
          />
          <button onClick={revisit}>Open example studio</button>
          <small>{catalog ? 'Component catalog' : page.variant + ' · ' + width + 'px'}</small>
        </div>
        <Select
          label="Color vision simulation"
          value={filter}
          options={Object.keys(filters) as (keyof typeof filters)[]}
          set={view}
        />
        <p>
          Contrast ratios and simulations use sRGB fallbacks. Simulation is approximate. Turn it off
          to scan the original colors. Axe checks the rendered example below. Verify keyboard flow,
          labels, content meaning and hidden states manually. Automated results cannot certify
          accessibility.
        </p>
        <button className="button-primary" disabled={busy || filter !== 'None'} onClick={audit}>
          {busy ? 'Checking…' : 'Run accessibility scan'}
        </button>
        {report && (
          <div aria-live="polite">
            {report.key !== key ? (
              'Project or target changed. Scan again.'
            ) : (
              <>
                <h3>Last scan · {report.rows.length} items</h3>
                {reportRows(report.rows)}
              </>
            )}
          </div>
        )}
      </div>
      <details className="panel">
        <summary>Report history ({p.reports.length})</summary>
        <p>
          Last 8 scans, up to 200 findings per report. Includes the scanned token values, even for
          drafts.
        </p>
        <Select
          label="Saved scan"
          value={previous}
          options={[
            { value: '', label: 'Choose report' },
            ...p.reports.map((r) => ({
              value: String(r.at),
              label: `${new Date(r.at).toLocaleString()} · ${r.catalog ? 'Components' : r.page.variant} · ${r.theme} · ${r.page.width}px`,
            })),
          ]}
          set={pick}
        />
        {past && (
          <div className="stack">
            <strong>{past.rows.length} recorded findings</strong>
            <p>Token groups changed since scan · {changes(past.tokens, t).join(', ') || 'None'}</p>
            {report?.key === key && (
              <p>
                {past.catalog === catalog &&
                past.theme === theme &&
                context(past.page) === context(page)
                  ? 'New findings ' +
                    report.rows.filter((x) => !past.rows.includes(x)).length +
                    ' · No longer reported ' +
                    past.rows.filter((x) => !report.rows.includes(x)).length
                  : 'Different scan contexts. Match template, theme and size before comparing.'}
              </p>
            )}
            {past.checks && past.checks.length > 0 && (
              <>
                <h3>Consistency at scan time</h3>
                {past.checks.map((item) => (
                  <button key={item.label} onClick={() => go(item.studio)}>
                    {item.label} → {item.studio}
                  </button>
                ))}
              </>
            )}
            {reportRows(past.rows)}
            <div className="row">
              <button
                onClick={() => download('ranforma-audit.json', JSON.stringify(past, null, 2))}
              >
                Download report
              </button>
              <button
                onClick={() => {
                  previewPage(p.id, past.page);
                  go(
                    past.catalog
                      ? 'components'
                      : 'preview?' +
                          new URLSearchParams({
                            target: past.page.target,
                            width: String(past.page.width),
                            variant: past.page.variant,
                          }),
                  );
                }}
              >
                Open target with current tokens
              </button>
            </div>
          </div>
        )}
      </details>
      <div key={target + page.variant} ref={ref}>
        {target === 'Components' ? (
          <div className="scroll">
            <div style={{ width }}>
              <Surface t={simulated} theme={theme} width={width}>
                {components.map((x) => (
                  <Example key={x} t={simulated} theme={theme} kind={x} />
                ))}
              </Surface>
            </div>
          </div>
        ) : (
          <div className="scroll">
            <div style={{ width }}>
              <Scene page={page} t={simulated} theme={theme} template={target} width={width} />
            </div>
          </div>
        )}
      </div>
    </Split>
  );
}
