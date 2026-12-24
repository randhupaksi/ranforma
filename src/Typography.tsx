import { useState, useEffect } from 'react';
import { families, fonts, levels, scale, type Tokens } from './model';
import { Check, Range, Select, Split, type StudioProps } from './ui';
import { Example, Surface } from './Sample';
function available(font: string) {
  const ctx = document.createElement('canvas').getContext('2d');
  if (!ctx) return 'Unknown';
  const measure = (family: string) => {
    ctx.font = '72px ' + family;
    return ctx.measureText('WimQl123@77').width;
  };
  return ['serif', 'monospace', 'sans-serif'].some(
    (base) => measure(base) !== measure('"' + font + '", ' + base),
  )
    ? 'Detected locally'
    : 'Using fallback';
}
export default function Typography({ t, theme, edit }: StudioProps) {
  const f = t.typography;
  const [installed, show] = useState<Record<string, string>>({});
  useEffect(() => {
    let active = true;
    async function probe(font: string) {
      if (typeof FontFace === 'undefined') return [font, available(font)];
      const variants = ['', ' Bold'];
      const results = await Promise.allSettled(
        variants.map((suffix) =>
          new FontFace('RanFormaProbe', 'local("' + font + suffix + '")').load(),
        ),
      );
      const weights = results.flatMap((r, i) =>
        r.status === 'fulfilled' ? [i ? '700' : '400'] : [],
      );
      return [
        font,
        weights.length ? 'Local weights detected · ' + weights.join(', ') : available(font),
      ];
    }
    Promise.all(fonts.map(probe)).then((rows) => {
      if (active) show(Object.fromEntries(rows));
    });
    return () => {
      active = false;
    };
  }, []);
  const [text, write] = useState('An eye for detail');
  const [width, resize] = useState(720);
  const update = (patch: Partial<typeof f>) => edit({ typography: { ...f, ...patch } });
  function regenerate(base: number, ratio: number) {
    const styles = scale(base, ratio);
    for (const key of f.pinned ?? []) styles[key] = f.styles[key];
    update({ base, ratio, styles });
  }
  const [level, pick] = useState<(typeof levels)[number]>('heading');
  const s = f.styles[level];
  const patch = (v: Partial<typeof s>) =>
    update({ styles: { ...f.styles, [level]: { ...s, ...v } } });
  return (
    <Split
      controls={
        <>
          <Select
            label="Heading font"
            value={f.heading}
            options={fonts}
            set={(heading) => update({ heading })}
          />
          <Select
            label="Body font"
            value={f.body}
            options={fonts}
            set={(body) => update({ body })}
          />
          <h3>Generate scale</h3>
          <small>Changing the base or ratio rebuilds unpinned styles.</small>
          <Range
            label="Base (px)"
            min={12}
            max={26}
            value={f.base}
            set={(v) => regenerate(v, f.ratio)}
          />
          <Range
            label="Ratio"
            min={1.05}
            max={1.6}
            step={0.01}
            value={f.ratio}
            set={(v) => regenerate(f.base, v)}
          />
          <Range
            label={'Below ' + t.layout.tablet + 'px · multiplier'}
            min={0.65}
            max={1.2}
            step={0.01}
            value={f.mobile}
            set={(mobile) => update({ mobile })}
          />
          <Select label="Edit role" value={level} options={levels} set={pick} />
          <Check
            label="Pin role during regeneration"
            value={!!f.pinned?.includes(level)}
            set={(on) =>
              update({
                pinned: on
                  ? [...(f.pinned ?? []), level]
                  : (f.pinned ?? []).filter((k) => k !== level),
              })
            }
          />
          <Range
            label="Size (px)"
            min={8}
            max={160}
            value={s.size}
            set={(size) => patch({ size })}
          />
          <Range
            label="Weight"
            min={100}
            max={900}
            step={100}
            value={s.weight}
            set={(weight) => patch({ weight })}
          />
          <Range
            label="Line height"
            min={0.9}
            max={3}
            step={0.05}
            value={s.height}
            set={(height) => patch({ height })}
          />
          <Range
            label="Tracking (px)"
            min={-3}
            max={12}
            step={0.1}
            value={s.tracking}
            set={(tracking) => patch({ tracking })}
          />
        </>
      }
    >
      <div className="panel stack">
        <label>
          Specimen text
          <input value={text} maxLength={200} onChange={(e) => write(e.target.value)} />
        </label>
        <Range label="Viewport (px)" min={320} max={1440} value={width} set={resize} />
        <div className="scroll">
          <div style={{ width }}>
            <Surface t={t} theme={theme} width={width}>
              <h2 className="display">{text}</h2>
              <small>Field notes · Issue 12</small>
              <h3>Finding the right balance</h3>
              <p>
                Before we choose a typeface, we look at where the words will live. A title needs to
                draw you in. A paragraph needs enough space between lines to let your eyes find
                their way back to the left edge.
              </p>
              <Example kind="Input" t={t} theme={theme} />
              <Example kind="Button" t={t} theme={theme} />
            </Surface>
          </div>
        </div>
        {levels.map((key) => (
          <button key={key} aria-pressed={level === key} onClick={() => pick(key)}>
            {key} · {f.styles[key].size}px / {f.styles[key].weight}
          </button>
        ))}
      </div>
      <div className="panel stack">
        <h3>Responsive type scale</h3>
        <small>Role · mobile / desktop</small>
        {levels.map((k) => (
          <div key={k} className="row spread">
            <strong>{k}</strong>
            <span>
              {+(f.styles[k].size * f.mobile).toFixed(2)}px / {f.styles[k].size}px
            </span>
          </div>
        ))}
        <h3>Pairings</h3>
        {(
          [
            ['Georgia', 'Arial'],
            ['Trebuchet MS', 'Verdana'],
            ['Arial', 'Courier New'],
          ] as [Tokens['typography']['heading'], Tokens['typography']['body']][]
        ).map(([heading, body]) => (
          <div key={heading}>
            <h2 style={{ fontFamily: families(heading) }}>{text}</h2>
            <p style={{ fontFamily: families(body) }}>A journal of art, architecture and design.</p>
            <button onClick={() => update({ heading, body })}>
              Use {heading} + {body}
            </button>
          </div>
        ))}
        <h3>Local fonts</h3>
        <small>
          Local face checks use text width as a fallback estimate. Regular (400) and bold (700)
          samples use local faces or browser synthesis. Other weights may map to the nearest face.
        </small>
        {fonts.map((font) => (
          <div key={font}>
            <small>
              {families(font)} · {installed[font] ?? 'Checking…'}
            </small>
            <div style={{ fontFamily: families(font) }}>
              {text} <b>Aa 123</b>
            </div>
          </div>
        ))}
      </div>
    </Split>
  );
}
