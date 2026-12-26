import { useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { updateProject } from './store';
import { seed } from './model';
import { Check, Range, Split, CopyButton, type StudioProps } from './ui';
import { Example, Surface } from './Sample';
export default function Motion({ t, theme, edit, project: p }: StudioProps) {
  const [name, setName] = useState('');
  const m = t.motion;
  const [run, replay] = useState(0);
  const [saved, pin] = useState(seed().motion);
  const reduced = useReducedMotion();
  const update = (patch: Partial<typeof m>) => edit({ motion: { ...m, ...patch } });
  const [a, b, c, d] = m.curve;
  function track(v: typeof m, label: string) {
    const off = v.reduced || reduced;
    return (
      <div className="panel stack">
        <h3>
          {label} · {off ? 'Reduced' : v.spring ? 'Spring' : v.duration + ' ms'}
        </h3>
        <div
          className="stage"
          style={{ display: 'grid', placeItems: 'center', overflow: 'hidden', height: 108 }}
        >
          <motion.div
            key={run + JSON.stringify(v)}
            initial={off ? false : { x: -v.distance, opacity: v.opacity, scale: v.scale }}
            animate={{ x: 0, opacity: 1, scale: 1 }}
            transition={
              off
                ? { duration: 0 }
                : v.spring
                  ? {
                      type: 'spring',
                      stiffness: v.stiffness,
                      damping: v.damping,
                      mass: v.mass,
                      delay: v.delay / 1000,
                    }
                  : { duration: v.duration / 1000, ease: v.curve, delay: v.delay / 1000 }
            }
          >
            <button className="button-primary" onClick={() => replay(run + 1)}>
              Replay
            </button>
          </motion.div>
        </div>
      </div>
    );
  }
  return (
    <Split
      controls={
        <>
          <Check label="Reduced motion" value={m.reduced} set={(reduced) => update({ reduced })} />
          {reduced && <small>System reduced motion is on.</small>}
          <Check label="Use spring" value={m.spring} set={(spring) => update({ spring })} />
          <Range label="Delay (ms)" max={1500} value={m.delay} set={(delay) => update({ delay })} />
          {m.spring ? (
            <>
              {(['stiffness', 'damping', 'mass'] as const).map((k, i) => (
                <Range
                  key={k}
                  label={['Stiffness · speed', 'Damping · less bounce', 'Mass · inertia'][i]}
                  min={[20, 1, 0.2][i]}
                  max={[600, 60, 4][i]}
                  step={i === 2 ? 0.1 : 1}
                  value={m[k]}
                  set={(v) => update({ [k]: v })}
                />
              ))}
            </>
          ) : (
            <>
              <Range
                label="Duration (ms)"
                max={3000}
                value={m.duration}
                set={(duration) => update({ duration })}
              />
              <div className="row">
                {['Linear', 'Ease out', 'Bounce'].map((x, i) => (
                  <button
                    key={x}
                    onClick={() =>
                      update({
                        curve: (
                          [
                            [0, 0, 1, 1],
                            [0.2, 0, 0.2, 1],
                            [0.3, 1.5, 0.5, 1],
                          ] as (typeof m.curve)[]
                        )[i],
                      })
                    }
                  >
                    {x}
                  </button>
                ))}
              </div>
              <svg
                viewBox={[
                  -12,
                  Math.min(0, 100 - b * 100, 100 - d * 100) - 12,
                  124,
                  Math.max(100, 100 - b * 100, 100 - d * 100) -
                    Math.min(0, 100 - b * 100, 100 - d * 100) +
                    24,
                ].join(' ')}
                style={{ height: 206, width: '100%' }}
                aria-label="Easing curve"
              >
                <path stroke="#aaa" fill="none" d="M0 0H100V100H0Z" />
                <path
                  d={`M0 100 L${a * 100} ${100 - b * 100} M100 0 L${c * 100} ${100 - d * 100}`}
                  strokeDasharray="3 3"
                  stroke="var(--ink)"
                />
                <circle cx={a * 100} cy={100 - b * 100} r="3" />
                <circle cx={c * 100} cy={100 - d * 100} r="3" />
                <path
                  stroke="var(--accent)"
                  strokeWidth={2}
                  fill="none"
                  d={`M0 100 C${a * 100} ${100 - b * 100} ${c * 100} ${100 - d * 100} 100 0`}
                />
              </svg>
              {m.curve.map((v, i) => (
                <Range
                  key={i}
                  label={['X1', 'Y1', 'X2', 'Y2'][i]}
                  min={i % 2 ? -1 : 0}
                  max={i % 2 ? 2 : 1}
                  step={0.01}
                  value={v}
                  set={(value) => {
                    const curve: [number, number, number, number] = [...m.curve];
                    curve[i] = value;
                    update({ curve });
                  }}
                />
              ))}
            </>
          )}
          {(['distance', 'opacity', 'scale'] as const).map((k, i) => (
            <Range
              key={k}
              label={k}
              min={[-120, 0, 0.4][i]}
              max={[120, 1, 1.6][i]}
              step={i ? 0.01 : 1}
              value={m[k]}
              set={(v) => update({ [k]: v })}
            />
          ))}
        </>
      }
    >
      <div className="row">
        <button onClick={() => replay(run + 1)}>Replay both</button>
        <button onClick={() => pin(m)}>Pin current</button>
        <button onClick={() => edit({ motion: saved })}>Use pinned</button>
        <button onClick={() => edit({ motion: seed().motion })}>Reset</button>
        <CopyButton value={JSON.stringify(m, null, 2)} />
      </div>
      <details className="panel">
        <summary>Motion presets · {p.motions.length}</summary>
        <div className="row">
          <label>
            Motion name
            <input value={name} maxLength={48} onChange={(e) => setName(e.target.value)} />
          </label>
          <button
            disabled={
              !name.trim() ||
              p.motions.length >= 12 ||
              p.motions.some((x) => x.name === name.trim())
            }
            onClick={() => {
              updateProject(p.id, { motions: [...p.motions, { name: name.trim(), motion: m }] });
              setName('');
            }}
          >
            Add motion preset
          </button>
        </div>
        {p.motions.map((x) => (
          <div className="row" key={x.name}>
            <strong>{x.name}</strong>
            <button onClick={() => pin(x.motion)}>Compare</button>
            <button onClick={() => edit({ motion: x.motion })}>Use motion</button>
            <button
              onClick={() => {
                if (confirm('Remove this motion preset?'))
                  updateProject(p.id, { motions: p.motions.filter((y) => y !== x) });
              }}
            >
              Remove
            </button>
          </div>
        ))}
      </details>
      {track(m, 'Current')}
      {track(saved, 'Pinned')}
      <h3>Micro-interactions</h3>
      <p>
        CSS controls use timing and easing. Spring physics apply to the replay above and are
        preserved in JSON.
      </p>
      <Surface t={t} theme={theme}>
        {(['Button', 'Dropdown', 'Dialog', 'Tabs'] as const).map((kind) => (
          <Example key={kind} t={t} theme={theme} kind={kind} />
        ))}
      </Surface>
    </Split>
  );
}
