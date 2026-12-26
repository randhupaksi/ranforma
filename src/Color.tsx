import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { HexColorPicker } from 'react-colorful';
import { oklch } from 'culori';
import { Lock, Unlock, ArrowLeft, ArrowRight, Trash2 } from 'lucide-react';
import { adjust, convert, formats, harmonies, extract } from './colors';
import {
  schema,
  syncAliases,
  freeColorIds,
  contrast,
  gradient,
  ink,
  presets,
  roles,
  seed,
  semantic,
} from './model';
import { updateProject, favorite, notify, useStore, copy } from './store';
import { Example, Surface } from './Sample';
import { Range, Select, Tabs, CopyButton, Split, type StudioProps } from './ui';
export default function Color({ t, theme, edit, project }: StudioProps) {
  const c = t.colors;
  const { palette } = c;
  const [hue, setHue] = useState(0);
  const [query] = useSearchParams();
  const [id, pick] = useState(query.get('swatch') ?? '');
  const current = palette.find((x) => x.id === id) ?? palette[0];
  const { value } = current;
  const locked = current.locked || !!current.alias;
  const [steps, count] = useState(11);
  const [brand, nameBrand] = useState('');
  const [group, filter] = useState('All groups');
  const groups = Array.from(new Set(palette.map((p) => p.group ?? 'base')));
  const dependents = palette.filter((p) => p.alias === current.id);
  const path = (p: typeof current) => (p.group ?? 'base') + '/' + (p.name ?? p.id);
  const index = palette.indexOf(current);
  const [tab, set] = useState('Scales');
  const [mode, change] = useState<keyof typeof harmonies>('Triadic');
  const [image, load] = useState<string[]>([]);
  const [busy, wait] = useState(false);
  const [error, fail] = useState('');
  const favorites = useStore((s) => s.favorites);
  const { l, h = hue, c: chroma } = oklch(value);
  const update = (patch: Partial<typeof c>) => {
    const next = syncAliases({ ...c, ...patch });
    if (schema.shape.colors.safeParse(next).success) edit({ colors: next });
    else notify('Use a unique group and token name. Aliases must point to a base color.');
  };
  const alter = (patch: Partial<typeof current>) =>
    update({ palette: palette.map((p) => (p === current ? { ...p, ...patch } : p)) });
  const color = (value: string, wide?: typeof current.wide) => {
    if (locked) return notify('Unlock this color first.');
    alter({ value, wide });
  };
  const used = [
    ...Object.values(c.light),
    ...Object.values(c.dark),
    ...c.stops,
    ...palette.map((x) => x.alias),
  ];
  const move = (delta: number) => {
    const list = [...palette];
    list.splice(index, 1);
    list.splice(index + delta, 0, current);
    update({ palette: list });
  };
  function add(values: string[]) {
    if (values.length + palette.length > 64) return notify('Palette limit is 64 colors.');
    const free = freeColorIds(palette);
    update({
      palette: [...palette, ...values.map((value, i) => ({ id: free[i], value, locked: false }))],
    });
    filter('All groups');
    pick(free[0]);
  }
  const scheme = harmonies[mode].map((angle, i) =>
    adjust(value, { h: h + angle, l: mode === 'Monochromatic' && i ? (i === 1 ? 0.35 : 0.8) : l }),
  );
  const scale = Array.from({ length: steps }, (_, i) =>
    adjust(value, { l: 0.97 - (0.85 * i) / (steps - 1) }),
  );
  const colors = semantic(t, theme);
  function chips(items: typeof scheme, labels = false) {
    return (
      <>
        <div className="strip">
          {items.map(({ value: v }, i) => (
            <button key={i} title={v + ' · Add'} onClick={() => add([v])}>
              <span style={{ background: v }} />
              {labels
                ? i === 0
                  ? 50
                  : i === steps - 1
                    ? 950
                    : Math.round((i * 1000) / (steps - 1))
                : v}
            </button>
          ))}
        </div>
        <div className="row">
          <button onClick={() => add(items.map((x) => x.value))}>Add all</button>
          <CopyButton value={items.map((x) => x.value).join(', ')} />
          {items.some((x) => x.clipped) && <small>Out-of-gamut channels clipped to sRGB.</small>}
        </div>
      </>
    );
  }
  function mapping(label: string, ref: string, set: (id: string) => void) {
    return (
      <Select
        label={label}
        value={ref}
        options={palette.map((x) => ({ value: x.id, label: `${path(x)} · ${x.value}` }))}
        set={set}
      />
    );
  }
  return (
    <Split
      controls={
        <>
          <div className="row spread">
            <h2 style={{ overflowWrap: 'anywhere' }}>{current.name ?? current.id}</h2>
            <button disabled={!!current.alias} onClick={() => alter({ locked: !locked })}>
              {locked ? <Lock /> : <Unlock />}
              {locked ? 'Unlock' : 'Lock'}
            </button>
          </div>
          <details key={current.id + path(current)}>
            <summary>Token identity · {current.id}</summary>
            <form
              className="stack"
              onSubmit={(e) => {
                e.preventDefault();
                const f = new FormData(e.currentTarget);
                alter({ name: String(f.get('name')), group: String(f.get('group')) });
                filter('All groups');
              }}
            >
              <label>
                Group
                <input
                  required
                  pattern="[a-z][a-z0-9\-]*"
                  maxLength={40}
                  name="group"
                  defaultValue={current.group ?? 'base'}
                />
              </label>
              <label>
                Token name
                <input
                  required
                  pattern="[a-z][a-z0-9\-]*"
                  maxLength={40}
                  name="name"
                  defaultValue={current.name ?? current.id}
                />
              </label>
              <small>Lowercase letters, digits and hyphens. Start with a letter.</small>
              <button>Save token name</button>
            </form>
            <Select
              label="Alias of"
              value={current.alias ?? ''}
              disabled={current.locked || !!dependents.length}
              options={[
                { value: '', label: 'Independent' },
                ...palette
                  .filter((p) => p !== current && !p.alias)
                  .map((p) => ({ value: p.id, label: path(p) })),
              ]}
              set={(alias) => alter({ alias: alias || undefined })}
            />
          </details>
          {current.alias && (
            <button
              onClick={() => {
                filter('All groups');
                pick(current.alias!);
              }}
            >
              Edit source {current.alias}
            </button>
          )}
          <small>
            Used by ·{' '}
            {[
              ...dependents.map(path),
              ...(['light', 'dark'] as const).flatMap((mode) =>
                roles
                  .filter((r) => [current, ...dependents].some((p) => c[mode][r] === p.id))
                  .map((r) => mode + ' ' + r),
              ),
              ...(c.stops.includes(current.id) ? ['Gradient'] : []),
            ].join(', ') || 'No references'}
          </small>
          {!locked && <HexColorPicker style={{ width: '100%' }} color={value} onChange={color} />}
          <form
            className="stack"
            key={current.id + value}
            onSubmit={(e) => {
              e.preventDefault();
              const input = String(new FormData(e.currentTarget).get('color'));
              const parsed = convert(input);
              if (!parsed) return notify('Use a valid opaque HEX, RGB, HSL or OKLCH color.');
              if (parsed.clipped && /^oklch\(/i.test(input.trim())) {
                const { l, c, h = 0 } = oklch(input);
                if (l >= 0 && l <= 1 && c >= 0 && c <= 0.5)
                  return color(parsed.value, [l, c, ((h % 360) + 360) % 360]);
              }
              if (parsed.clipped) notify('Outside sRGB. Channels clipped.');
              color(parsed.value);
            }}
          >
            <label>
              HEX / RGB / HSL / OKLCH
              <input name="color" maxLength={100} defaultValue={value} disabled={locked} />
            </label>
            <button disabled={locked}>Set color</button>
          </form>
          {current.wide && (
            <small>
              OKLCH retained for preview and CSS. HEX is the sRGB fallback. Editing the fallback
              replaces the wide color.
            </small>
          )}
          {formats(value)
            .map((v, i) => (i === 3 && current.wide ? 'oklch(' + current.wide.join(' ') + ')' : v))
            .map((v) => (
              <button
                key={v}
                onClick={() => copy(v)}
                title="Copy value"
                style={{ fontFamily: 'monospace', fontSize: 12 }}
              >
                {v}
              </button>
            ))}
          <fieldset disabled={locked} className="stack">
            {(['h', 'l', 'c'] as const).map((k, i) => (
              <Range
                key={k}
                label={['Hue', 'Lightness', 'Chroma'][i]}
                value={[h, l, chroma][i]}
                max={[360, 1, 0.42][i]}
                step={i ? 0.001 : 1}
                set={(v) => {
                  if (k === 'h') setHue(v);
                  const next = adjust(value, { h, [k]: v });
                  color(next.value);
                  if (next.clipped) notify('Clipped to sRGB');
                }}
              />
            ))}
          </fieldset>
        </>
      }
    >
      <div className="panel stack">
        <div className="row spread">
          <h2>Palette</h2>
          <div className="row">
            <button onClick={() => add([value])}>+ Color</button>
            <button
              onClick={() =>
                update({
                  palette: palette.map((p) =>
                    p.locked
                      ? p
                      : {
                          ...p,
                          wide: undefined,
                          value: adjust(p.value, {
                            h: Math.random() * 360,
                            c: 0.12,
                            l: 0.38 + Math.random() * 0.43,
                          }).value,
                        },
                  ),
                })
              }
            >
              Shuffle unlocked
            </button>
          </div>
        </div>
        <div className="row">
          <Select
            label="Filter palette"
            options={['All groups', ...groups]}
            value={groups.includes(group) ? group : 'All groups'}
            set={filter}
          />
          {palette
            .filter(
              (p) => !groups.includes(group) || p.group === group || (!p.group && group === 'base'),
            )
            .map((p) => (
              <button
                key={p.id}
                onClick={() => pick(p.id)}
                style={{
                  background: p.value,
                  color: ink(p.value),
                  minHeight: 60,
                  outline: p === current ? '3px solid var(--focus)' : undefined,
                  outlineOffset: 2,
                }}
              >
                {p.locked && <Lock />}
                {p.name ?? p.id}
                {p.alias ? ' ↗' : ''}
              </button>
            ))}
        </div>
        <div className="row">
          <button disabled={!index} aria-label="Move left" onClick={() => move(-1)}>
            <ArrowLeft />
          </button>
          <button
            aria-label="Move right"
            disabled={index === palette.length - 1}
            onClick={() => move(1)}
          >
            <ArrowRight />
          </button>
          <button
            disabled={current.locked || used.includes(current.id) || palette.length <= 2}
            onClick={() => update({ palette: palette.filter((x) => x !== current) })}
          >
            <Trash2 />
            Remove
          </button>
          <CopyButton label="Copy palette" value={palette.map((x) => x.value).join(', ')} />
          <button onClick={() => favorite('Palette ' + new Date().toLocaleString(), c)}>
            Save favorite
          </button>
        </div>
        {used.includes(current.id) && (
          <small>Remap roles, aliases and gradient stops before removal.</small>
        )}
      </div>
      <Tabs value={tab} set={set} options={['Scales', 'Themes', 'Gradient', 'Image', 'Library']} />
      <div className="panel stack">
        {tab === 'Scales' ? (
          <>
            <h3>Lightness scale</h3>
            <Range label="Scale steps" min={3} max={11} value={steps} set={count} />
            {chips(scale, true)}
            <Select
              label="Harmony"
              options={Object.keys(harmonies) as (keyof typeof harmonies)[]}
              value={mode}
              set={change}
            />
            {chips(scheme)}
          </>
        ) : tab === 'Themes' ? (
          <>
            <h3>{theme} theme</h3>
            <details>
              <summary>Brand modes · {project.brands.length}</summary>
              <p>
                Add a named brand with both theme mappings, palette and gradient. Loading stages a
                replacement for review.
              </p>
              <div className="row">
                <label>
                  Brand name
                  <input value={brand} maxLength={48} onChange={(e) => nameBrand(e.target.value)} />
                </label>
                <button
                  disabled={
                    !brand.trim() ||
                    project.brands.length >= 12 ||
                    project.brands.some((b) => b.name === brand.trim())
                  }
                  onClick={() => {
                    updateProject(project.id, {
                      brands: [...project.brands, { name: brand.trim(), colors: c }],
                    });
                    nameBrand('');
                  }}
                >
                  Add brand
                </button>
              </div>
              {project.brands.map((b) => (
                <div className="row" key={b.name}>
                  <button
                    onClick={() => {
                      edit({ colors: b.colors });
                      filter('All groups');
                    }}
                  >
                    Load {b.name}
                  </button>
                  <button
                    onClick={() => {
                      if (confirm('Remove this saved brand?'))
                        updateProject(project.id, {
                          brands: project.brands.filter((x) => x !== b),
                        });
                    }}
                  >
                    Remove brand
                  </button>
                </div>
              ))}
            </details>
            <div className="grid gap-3 sm:grid-cols-2">
              {roles.map((r) => (
                <div key={r}>
                  {mapping(r, c[theme][r], (id) => update({ [theme]: { ...c[theme], [r]: id } }))}
                  <span style={{ display: 'block', height: 10, background: colors[r] }} />
                </div>
              ))}
            </div>
            <p>
              Text on surface {contrast(colors.text, colors.surface).toFixed(2)}∶1 · Button{' '}
              {contrast(colors.primary, colors.onPrimary).toFixed(2)}∶1
            </p>
          </>
        ) : tab === 'Gradient' ? (
          <>
            <div style={{ background: gradient(c), height: 130 }} />
            <Range label="Angle" max={360} value={c.angle} set={(angle) => update({ angle })} />
            {c.stops.map((x, i) => (
              <div key={i} className="row">
                {mapping('Stop ' + (i + 1), x, (id) =>
                  update({ stops: c.stops.map((y, j) => (i === j ? id : y)) }),
                )}
                <button
                  disabled={c.stops.length <= 2}
                  onClick={() => update({ stops: c.stops.filter((_, j) => i !== j) })}
                >
                  Remove
                </button>
              </div>
            ))}
            <button
              disabled={c.stops.length === 10}
              onClick={() => update({ stops: [...c.stops, current.id] })}
            >
              Add selected color
            </button>
            <CopyButton value={gradient(c)} />
          </>
        ) : tab === 'Image' ? (
          <>
            <label>
              Local image · PNG, JPEG or WebP up to 6 MB
              <input
                disabled={busy}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  e.target.value = '';
                  fail('');
                  wait(true);
                  try {
                    load(await extract(file));
                  } catch (e) {
                    fail((e as Error).message);
                  } finally {
                    wait(false);
                  }
                }}
              />
            </label>
            {busy && 'Sampling…'}
            {error && <p role="alert">{error}</p>}
            {image.length > 0 && chips(image.map((value) => ({ value, clipped: false })))}
          </>
        ) : (
          <>
            <h3>Preset colors</h3>
            <p>Choose a swatch to add it to the current palette.</p>
            {presets.map((name) => (
              <div key={name}>
                {name}
                <div className="row">
                  {seed(name)
                    .colors.palette.slice(0, 3)
                    .map((x) => (
                      <button
                        key={x.id}
                        style={{ background: x.value, color: ink(x.value) }}
                        onClick={() => add([x.value])}
                      >
                        {x.value}
                      </button>
                    ))}
                </div>
              </div>
            ))}
            <h3>Favorite palettes</h3>
            <small>
              Loading replaces the draft palette, mappings and gradient, including locks.
            </small>
            {!favorites.length && <p>Save your first palette above.</p>}
            {favorites.map((f) => (
              <div key={f.id} className="row">
                <button onClick={() => edit({ colors: f.colors })}>Load {f.name}</button>
                <button onClick={() => favorite('', f.colors, f.id)}>Forget</button>
              </div>
            ))}
          </>
        )}
      </div>
      <Surface t={t} theme={theme}>
        <div className="row">
          {(['Button', 'Badge', 'Input', 'Switch'] as const).map((kind) => (
            <Example key={kind} t={t} theme={theme} kind={kind} />
          ))}
        </div>
      </Surface>
    </Split>
  );
}
