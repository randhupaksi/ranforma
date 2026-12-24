import { useState, type CSSProperties } from 'react';
import { spaces, shadow } from './model';
import { Range, Select, Check, Split, CopyButton, type StudioProps } from './ui';
import { Example, Surface } from './Sample';
export default function Layout({ t, theme, edit }: StudioProps) {
  const l = t.layout;
  const [width, resize] = useState(700);
  const update = (patch: Partial<typeof l>) => edit({ layout: { ...l, ...patch } });
  const grid = l.mode === 'grid';
  const style: CSSProperties = {
    display: l.mode,
    gridTemplateColumns: grid ? 'repeat(' + l.columns + ', minmax(0, 1fr))' : undefined,
    flexDirection: grid ? undefined : l.direction,
    flexWrap: grid ? undefined : l.wrap ? 'wrap' : 'nowrap',
    alignItems: l.align,
    justifyContent: l.justify,
    gap: l.gap + 'px',
    margin: l.margin + 'px',
    padding: l.spacing[2] + 'px',
    minHeight: '180px',
  };
  const cardColumns =
    width < l.tablet
      ? (l.mobileColumns ?? 1)
      : width < l.desktop
        ? (l.tabletColumns ?? 2)
        : l.columns;
  const cardCSS = `.cards { display: grid; gap: ${l.gap}px; grid-template-columns: repeat(${l.mobileColumns ?? 1}, minmax(0, 1fr)); }
@media (min-width: ${l.tablet}px) { .cards { grid-template-columns: repeat(${l.tabletColumns ?? 2}, minmax(0, 1fr)); } }
@media (min-width: ${l.desktop}px) { .cards { grid-template-columns: repeat(${l.columns}, minmax(0, 1fr)); } }`;
  const css =
    '.layout {\n' +
    Object.entries(style)
      .filter(([, v]) => v !== undefined)
      .map(([k, v]) => '  ' + k.replace(/[A-Z]/g, (m) => '-' + m.toLowerCase()) + ': ' + v + ';')
      .join('\n') +
    '\n}' +
    (grid
      ? '\n.layout > :first-child { grid-column: ' + l.start + ' / span ' + l.span + '; }'
      : '');
  return (
    <Split
      controls={
        <>
          <h3>Responsive cards</h3>
          <small>
            Preferred card columns in full-page previews. Narrow containers limit the count to keep
            text readable.
          </small>
          <Range
            label="Mobile columns"
            min={1}
            max={6}
            value={l.mobileColumns ?? 1}
            set={(mobileColumns) => update({ mobileColumns })}
          />
          <Range
            label="Tablet columns"
            min={1}
            max={12}
            value={l.tabletColumns ?? 2}
            set={(tabletColumns) => update({ tabletColumns })}
          />
          <h3>Layout playground</h3>
          <Select
            label="Display"
            options={['grid', 'flex']}
            value={l.mode}
            set={(mode) => update({ mode })}
          />
          {grid ? (
            <>
              <Range
                label="Columns"
                min={1}
                max={24}
                value={l.columns}
                set={(columns) => update({ columns, start: 1, span: Math.min(l.span, columns) })}
              />
              <Range
                label="First item starts at"
                min={1}
                max={l.columns - l.span + 1}
                value={l.start}
                set={(start) => update({ start })}
              />
              <Range
                label="Column span"
                min={1}
                max={l.columns - l.start + 1}
                value={l.span}
                set={(span) => update({ span })}
              />
            </>
          ) : (
            <>
              <Select
                label="Direction"
                options={['row', 'column', 'row-reverse']}
                value={l.direction}
                set={(direction) => update({ direction })}
              />
              <Check label="Wrap items" value={l.wrap} set={(wrap) => update({ wrap })} />
            </>
          )}
          <Select
            label="Alignment"
            options={['start', 'center', 'end', 'stretch']}
            value={l.align}
            set={(align) => update({ align })}
          />
          <Select
            label="Distribution"
            options={['start', 'center', 'end', 'space-between', 'space-around']}
            value={l.justify}
            set={(justify) => update({ justify })}
          />
          {(
            [
              'gap',
              'margin',
              'container',
              'tablet',
              'desktop',
              'control',
              'radius',
              'border',
              'elevation',
            ] as const
          ).map((key, i) => (
            <Range
              key={key}
              label={key + ' (px)'}
              value={l[key]}
              min={[0, 0, 320, 400, 700, 24, 0, 0, 0][i]}
              max={[80, 100, 1920, 1000, 1800, 80, 40, 4, 30][i]}
              set={(v) => update({ [key]: v })}
            />
          ))}
          {l.tablet >= l.desktop && <p role="alert">Desktop must be wider than tablet.</p>}
        </>
      }
    >
      <div className="panel stack">
        <Range label="Viewport (px)" min={320} max={1920} value={width} set={resize} />
        <small>
          {width < l.tablet ? 'Mobile' : width < l.desktop ? 'Tablet' : 'Desktop'} · Outer margin,
          inner padding and item gaps
        </small>
        <div className="scroll">
          <div style={{ width }}>
            <Surface t={t} theme={theme} width={width}>
              <div style={{ ...style, background: 'var(--border)' }}>
                {Array.from({ length: 8 }, (_, i) => (
                  <div
                    key={i}
                    style={{
                      background: 'var(--primary)',
                      color: 'var(--onPrimary)',
                      gridColumn: grid && !i ? l.start + ' / span ' + l.span : undefined,
                      minWidth: grid ? 0 : 92,
                      paddingBlock: i % 2 ? 16 : 6,
                      textAlign: 'center',
                    }}
                  >
                    {i + 1}
                  </div>
                ))}
              </div>
            </Surface>
          </div>
        </div>
        <CopyButton label="Copy layout CSS" value={css} />
        <h3>
          Responsive cards · {cardColumns} {cardColumns === 1 ? 'column' : 'columns'}
        </h3>
        <small>
          Try the viewport slider above. This grid shows every column, including narrow tracks.
        </small>
        <div className="scroll">
          <div
            style={{
              width,
              display: 'grid',
              gap: l.gap,
              gridTemplateColumns: 'repeat(' + cardColumns + ', minmax(0, 1fr))',
            }}
          >
            {Array.from({ length: Math.max(cardColumns, 4) }, (_, i) => (
              <div
                key={i}
                style={{
                  background: 'var(--ink)',
                  color: 'var(--paper)',
                  borderRadius: l.radius,
                  paddingBlock: 12,
                  textAlign: 'center',
                  overflow: 'hidden',
                }}
              >
                {i + 1}
              </div>
            ))}
          </div>
        </div>
        <CopyButton label="Copy responsive CSS" value={cardCSS} />
      </div>
      <div className="panel stack">
        <h3>Spacing scale</h3>
        <Range
          label="Regenerate from unit"
          min={1}
          max={16}
          value={l.unit}
          set={(unit) => update({ unit, spacing: spaces(unit) })}
        />
        {l.spacing.map((v, i) => (
          <div key={i}>
            <Range
              label={'Space ' + (i + 1) + ' (px)'}
              max={160}
              value={v}
              set={(value) => update({ spacing: l.spacing.map((x, j) => (i === j ? value : x)) })}
            />
            <div style={{ background: 'var(--ink)', width: v, height: 5 }} />
          </div>
        ))}
      </div>
      <Surface t={t} theme={theme} width={width}>
        <div className="row">
          {[0.5, 1, 2].map((n) => (
            <div
              key={n}
              style={{
                padding: 15,
                background: 'var(--surface)',
                border: l.border * n + 'px solid var(--border)',
                borderRadius: l.radius * n,
                boxShadow: shadow(l.elevation * n),
              }}
            >
              {n}× shape
            </div>
          ))}
        </div>
        <Example kind="Card" t={t} theme={theme} />
        <div className="row">
          {(['Input', 'Button', 'Dialog'] as const).map((kind) => (
            <Example key={kind} kind={kind} t={t} theme={theme} />
          ))}
        </div>
      </Surface>
    </Split>
  );
}
