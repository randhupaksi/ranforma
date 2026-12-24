import { useState } from 'react';
import { adjust } from './colors';
import { ink, presets, seed, spaces, type Preset, type Theme, type Tokens } from './model';
import { Select, Split, Check, type StudioProps } from './ui';
import { Scene } from './Preview';
import { notify } from './store';
export default function DNA({ t, theme, edit, fork }: StudioProps) {
  const [style, design] = useState<Preset>('Studio');
  const [industry, context] = useState('Creative');
  const [density, pack] = useState('Balanced');
  const [tone, feel] = useState('Calm');
  const [mode, set] = useState(theme);
  const [color, pick] = useState('');
  const [variation, next] = useState(0);
  const [locks, keep] = useState<Partial<Tokens>>({});
  const [groups, include] = useState(['colors', 'typography', 'layout', 'motion']);
  const result = seed(style);
  const unit = density === 'Balanced' ? result.layout.unit : density === 'Compact' ? 3 : 7;
  result.layout = {
    ...result.layout,
    unit,
    spacing: spaces(unit),
    control: unit * 4 + 24,
    gap: unit * 4,
  };
  const base = color || result.colors.palette[0].value;
  const hue =
    ({ Creative: 20, Education: 148, Technology: 245, Publishing: 342 } as Record<string, number>)[
      industry
    ] +
    variation * 43;
  const primary =
    color || (!variation && industry === 'Creative')
      ? base
      : adjust(base, { h: hue, c: 0.17 }).value;
  const palette = result.colors.palette;
  palette[0].value = primary;
  palette[1].value = adjust(primary, { h: hue + 120, c: 0.15, l: 0.59 }).value;
  palette[2].value = adjust(primary, { l: 0.8, c: 0.11 }).value;
  for (const key of ['light', 'dark'] as Theme[]) {
    const refs = result.colors[key];
    refs.onPrimary = ink(key === 'light' ? primary : palette[2].value) === '#ffffff' ? 'c4' : 'c5';
  }
  if (industry === 'Publishing') result.typography.heading = 'Georgia';
  if (industry === 'Education') result.typography.body = 'Verdana';
  if (industry === 'Technology') result.layout.radius = Math.min(8, result.layout.radius);
  result.motion.spring = tone === 'Expressive';
  result.motion.duration += tone === 'Calm' ? 80 : -50;
  if (tone === 'Expressive') result.layout.radius += 4;
  const generated = {
    ...t,
    ...Object.fromEntries(
      Object.entries({ ...result, ...locks }).filter(([key]) => groups.includes(key)),
    ),
  };
  return (
    <Split
      controls={
        <>
          <Select label="Character" options={presets} value={style} set={design} />
          <Select
            label="Industry"
            options={['Creative', 'Education', 'Technology', 'Publishing']}
            value={industry}
            set={context}
          />
          <Select
            label="Density"
            options={['Compact', 'Balanced', 'Spacious']}
            value={density}
            set={pack}
          />
          <Select label="Tone" options={['Calm', 'Expressive']} value={tone} set={feel} />
          <Select
            label="Preview & new project theme"
            options={['light', 'dark']}
            value={mode}
            set={set}
          />
          <label>
            Preferred primary
            <input type="color" value={primary} onChange={(e) => pick(e.target.value)} />
          </label>
          <button disabled={!color} onClick={() => pick('')}>
            Use generated hue
          </button>
          <h3>Keep from this result</h3>
          {(['colors', 'typography', 'layout', 'motion'] as const).map((k) => (
            <Check
              key={k}
              label={k}
              value={!!locks[k]}
              set={(on) => {
                const kept = { ...locks };
                if (on) Object.assign(kept, { [k]: generated[k] });
                else delete kept[k];
                keep(kept);
              }}
            />
          ))}
          <button disabled={!!locks.colors} onClick={() => next(variation + 1)}>
            Generate color alternative
          </button>
        </>
      }
    >
      <div className="panel stack">
        <h2>
          {style} · {industry}
        </h2>
        <p>
          {generated.typography.heading} headings set the character. A {generated.layout.unit}px
          unit keeps the layout {generated.layout.unit <= 3 ? 'compact' : 'open'}.{' '}
          {generated.motion.spring
            ? 'Spring motion gives controls a bounce.'
            : 'Timed transitions soften state changes.'}{' '}
          Locked groups retain their earlier values.
        </p>
        <div className="row">
          {generated.colors.palette.slice(0, 5).map((p) => (
            <span className="chip" key={p.id} style={{ background: p.value }} />
          ))}
        </div>
        <p>
          Replace only selected groups in both themes. Existing component overrides stay. Apply from
          the toolbar to save.
        </p>
        <h3>Include in result</h3>
        <div className="row">
          {['colors', 'typography', 'layout', 'motion'].map((k) => (
            <Check
              key={k}
              label={'Use ' + k}
              value={groups.includes(k)}
              set={(v) => include(v ? [...groups, k] : groups.filter((x) => x !== k))}
            />
          ))}
        </div>
        <div className="row">
          <button
            disabled={!groups.length}
            className="black"
            onClick={() => {
              edit(generated);
              notify('Generated tokens staged for review');
            }}
          >
            Use in draft
          </button>
          <button onClick={() => fork(generated, mode)}>Create new project</button>
        </div>
      </div>
      <Scene t={generated} theme={mode} width={800} template="Dashboard" />
    </Split>
  );
}
