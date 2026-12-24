import { useState } from 'react';
import {
  components,
  defaultOptions,
  roles,
  levels,
  type ComponentName,
  type Options,
} from './model';
import { Range, Select, Split, Tabs, CopyButton, type StudioProps } from './ui';
import { Example, Surface, type DemoState } from './Sample';
export default function Components({ t, theme, edit, go }: StudioProps) {
  const [kind, pick] = useState<ComponentName>('Button');
  const [state, set] = useState<DemoState>('Default');
  const [group, show] = useState('Form');
  const [name, setName] = useState('');
  const recipes = t.recipes ?? [];
  const o = t.components[kind] ?? defaultOptions;
  function update(patch: Partial<Options>) {
    edit({ components: { ...t.components, [kind]: { ...o, ...patch } } });
  }
  const props = { t, theme };
  return (
    <Split
      controls={
        <>
          <Select label="Component" options={components} value={kind} set={pick} />
          <details>
            <summary>Saved recipes · {recipes.filter((x) => x.kind === kind).length}</summary>
            <div className="stack">
              <label>
                Recipe name
                <input maxLength={40} value={name} onChange={(e) => setName(e.target.value)} />
              </label>
              <button
                disabled={
                  !name.trim() ||
                  recipes.length >= 40 ||
                  recipes.some((x) => x.kind === kind && x.name === name.trim())
                }
                onClick={() => {
                  edit({ recipes: [...recipes, { name: name.trim(), kind, state, settings: o }] });
                  setName('');
                }}
              >
                Save recipe
              </button>
              {recipes
                .filter((x) => x.kind === kind)
                .map((x) => (
                  <div className="row" key={x.name}>
                    <button
                      onClick={() => {
                        set(x.state ?? 'Default');
                        edit({ components: { ...t.components, [kind]: x.settings } });
                      }}
                    >
                      Use {x.name}
                    </button>
                    <button onClick={() => edit({ recipes: recipes.filter((y) => y !== x) })}>
                      Remove
                    </button>
                  </div>
                ))}
            </div>
          </details>
          <h3>{t.components[kind] ? 'Custom configuration' : 'Following global tokens'}</h3>
          <Select
            label="Variant"
            options={['Solid', 'Outline', 'Soft']}
            value={o.variant}
            set={(variant) => update({ variant })}
          />
          <Select
            label="Size"
            options={['Small', 'Medium', 'Large']}
            value={o.size}
            set={(size) => update({ size })}
          />
          <Select
            label="Density"
            options={['Compact', 'Regular', 'Roomy']}
            value={o.density}
            set={(density) => update({ density })}
          />
          <Select
            label="Color role"
            options={roles}
            value={o.color}
            set={(color) => update({ color })}
          />
          <Select
            label="Type role"
            options={levels}
            value={o.type}
            set={(type) => update({ type })}
          />
          {(['space', 'radius', 'border', 'elevation'] as const).map((key, i) => (
            <Range
              key={key}
              label={key + (o[key] == null ? ' · global' : ' · custom')}
              value={o[key] ?? (key === 'space' ? t.layout.spacing[3] : t.layout[key])}
              max={[160, 80, 8, 40][i]}
              set={(v) => update({ [key]: v })}
            />
          ))}
          <button
            disabled={!t.components[kind]}
            onClick={() => {
              const next = { ...t.components };
              delete next[kind];
              edit({ components: next });
            }}
          >
            Reset to global
          </button>
        </>
      }
    >
      <Tabs
        options={[
          'Default',
          'Hover',
          'Focus',
          'Active',
          'Disabled',
          'Loading',
          'Error',
          'Selected',
        ]}
        value={state}
        set={set}
      />
      <Surface {...props}>
        <div className="stage">
          <Example {...props} key={kind + state} kind={kind} state={state} />
        </div>
      </Surface>
      <div className="row">
        <CopyButton value={JSON.stringify({ [kind]: o }, null, 2)} label="Copy settings" />
        <button onClick={() => go('inspector?target=Components')}>Inspect components</button>
      </div>
      <details>
        <summary>Compare variants and states</summary>
        <div className="stack">
          {(['Solid', 'Soft', 'Outline'] as const).map((variant) => (
            <div key={variant}>
              <h3>{variant}</h3>
              <Surface {...props}>
                <div className="row">
                  {(['Default', 'Focus', 'Disabled', 'Error'] as const).map((mode) => (
                    <div key={mode}>
                      <small>{mode}</small>
                      <Example
                        kind={kind}
                        state={mode}
                        theme={theme}
                        t={{ ...t, components: { ...t.components, [kind]: { ...o, variant } } }}
                      />
                    </div>
                  ))}
                </div>
              </Surface>
            </div>
          ))}
        </div>
      </details>
      <h2>Composition</h2>
      <Tabs options={['Form', 'Toolbar', 'Card group', 'Navigation']} value={group} set={show} />
      <Surface {...props}>
        <div className="row">
          {(
            {
              Form: ['Input', 'Select', 'Checkbox', 'Button'],
              Toolbar: ['Dropdown', 'Tooltip', 'Button'],
              'Card group': ['Card', 'Card', 'Card'],
              Navigation: ['Navigation', 'Dialog'],
            } as Record<string, ComponentName[]>
          )[group].map((x, i) => (
            <Example key={i + x} {...props} kind={x} />
          ))}
        </div>
      </Surface>
    </Split>
  );
}
