import { useId, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import {
  defaultOptions,
  families,
  levels,
  semantic,
  roles,
  shadow,
  ink,
  type Theme,
  type Tokens,
  type ComponentName,
} from './model';
function displayColors(t: Tokens, theme: Theme) {
  const mapped = semantic(t, theme);
  if (
    typeof CSS !== 'undefined' &&
    CSS.supports?.('color', 'oklch(0 0 0)') &&
    t.colors.palette.some((x) => x.wide)
  ) {
    const lookup = new Map(t.colors.palette.map((p) => [p.id, p]));
    for (const role of roles) {
      const entry = lookup.get(t.colors[theme][role]);
      const wide = entry?.alias ? lookup.get(entry.alias)?.wide : entry?.wide;
      if (wide) mapped[role] = 'oklch(' + wide.join(' ') + ')';
    }
  }
  return mapped;
}
export type SampleProps = { t: Tokens; theme: Theme };
export function Surface({
  t,
  theme,
  width = 1000,
  children,
}: { width?: number; children: ReactNode } & SampleProps) {
  const { layout: l, typography: f, motion: m } = t;
  const colors = displayColors(t, theme);
  const vars: Record<string, string> = {};
  for (const [key, value] of Object.entries(colors)) vars['--' + key] = value;
  for (const level of levels) {
    const style = f.styles[level];
    vars['--' + level] =
      style.weight +
      ' ' +
      +(style.size * (width < l.tablet ? f.mobile : 1)).toFixed(2) +
      'px/' +
      style.height +
      ' ' +
      families(['heading', 'display'].includes(level) ? f.heading : f.body);
    vars['--' + level + '-tracking'] = style.tracking + 'px';
  }
  return (
    <div
      className="sample"
      data-device={width < l.tablet ? 'small' : width < l.desktop ? 'mid' : 'wide'}
      style={
        {
          ...vars,
          '--radius': l.radius + 'px',
          '--page-columns':
            width < l.tablet
              ? Math.min(l.mobileColumns ?? 1, 3)
              : width < l.desktop
                ? Math.min(l.tabletColumns ?? 2, 3)
                : Math.min(l.columns, 3),
          '--line': l.border + 'px',
          '--shadow': shadow(l.elevation),
          '--pad': l.spacing[3] + 'px',
          '--gap': l.spacing[2] + 'px',
          '--control': l.control + 'px',
          '--timing': m.reduced
            ? '0ms'
            : m.duration + 'ms cubic-bezier(' + m.curve.join(',') + ') ' + m.delay + 'ms',
          maxWidth: l.container,
          colorScheme: theme,
        } as CSSProperties
      }
    >
      {children}
    </div>
  );
}
export type DemoState =
  'Default' | 'Hover' | 'Focus' | 'Active' | 'Disabled' | 'Loading' | 'Error' | 'Selected';
export function Example({
  t,
  theme,
  kind,
  state = 'Default',
  label,
  children,
  onAction,
}: {
  kind: ComponentName;
  state?: DemoState;
  label?: string;
  children?: ReactNode;
  onAction?: () => void;
} & SampleProps) {
  const tipId = useId();
  const [selected, select] = useState(state === 'Selected');
  const [open, toggle] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const config = t.components[kind] ?? defaultOptions;
  const colors = displayColors(t, theme);
  const active = selected;
  const disabled = state === 'Disabled' || state === 'Loading';
  const primary = state === 'Error' ? colors.error : colors[config.color];
  const text =
    state !== 'Error' && config.color === 'primary'
      ? colors.onPrimary
      : ink(semantic(t, theme)[state === 'Error' ? 'error' : config.color]);
  const style = {
    '--accent-color': primary,
    '--button-text': text,
    '--type': 'var(--' + config.type + ')',
    '--track': 'var(--' + config.type + '-tracking)',
    '--factor':
      { Small: 0.85, Medium: 1, Large: 1.25 }[config.size] *
      { Compact: 0.8, Regular: 1, Roomy: 1.2 }[config.density],
    '--pad': (config.space ?? t.layout.spacing[3]) + 'px',
    '--radius': (config.radius ?? t.layout.radius) + 'px',
    '--line': (config.border ?? t.layout.border) + 'px',
    '--shadow': shadow(config.elevation ?? t.layout.elevation),
  } as CSSProperties;
  const action = () => {
    select(!selected);
    onAction?.();
  };
  const title = label ?? 'Save changes';
  function render() {
    switch (kind) {
      case 'Button':
        return (
          <button disabled={disabled} aria-pressed={label ? undefined : active} onClick={action}>
            {state === 'Loading' ? 'Saving…' : active && !label ? 'Saved ✓' : title}
          </button>
        );
      case 'Badge':
        return <span className="paint">Published</span>;
      case 'Input':
      case 'Textarea':
        return (
          <label>
            {label ?? 'Project name'}
            {kind === 'Input' ? (
              <input
                disabled={disabled}
                aria-invalid={state === 'Error'}
                defaultValue="Northstar"
              />
            ) : (
              <textarea disabled={disabled} defaultValue="A field guide to visual design." />
            )}
          </label>
        );
      case 'Select':
        return (
          <label>
            Access
            <select disabled={disabled}>
              <option>Can edit</option>
              <option>Can view</option>
            </select>
          </label>
        );
      case 'Checkbox':
      case 'Switch':
        return (
          <label>
            <input
              type="checkbox"
              role={kind === 'Switch' ? 'switch' : undefined}
              checked={active}
              disabled={disabled}
              onChange={action}
            />
            Weekly updates
          </label>
        );
      case 'Radio':
        return (
          <fieldset disabled={disabled}>
            <legend>Access</legend>
            {['Private', 'Public'].map((x, i) => (
              <label key={x}>
                <input
                  type="radio"
                  name={tipId}
                  checked={!!i === active}
                  onChange={() => select(!!i)}
                />
                {x}
              </label>
            ))}
          </fieldset>
        );
      case 'Card':
        return (
          <article>
            {children ?? (
              <>
                <h3>Brand library</h3>
                <p>24 assets saved in this project.</p>
              </>
            )}
          </article>
        );
      case 'Alert':
        return (
          <div className="paint" role="status">
            {state === 'Error' ? 'Check your details.' : 'All changes saved.'}
          </div>
        );
      case 'Tabs':
      case 'Navigation':
        return (
          <div>
            <div className="row">
              {(kind === 'Tabs' ? ['Overview', 'Activity'] : ['Library', 'Updates']).map((v, i) => (
                <button
                  key={v}
                  disabled={disabled}
                  aria-pressed={active === !!i}
                  onClick={() => select(!!i)}
                >
                  {v}
                </button>
              ))}
            </div>
            <p key={String(active)} className="reveal">
              {active ? '3 files added today' : '12 collections in this project'}
            </p>
          </div>
        );
      case 'Table':
        return (
          <table>
            <thead>
              <tr>
                <th>Collection</th>
                <th>Files</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>Identity</td>
                <td>28</td>
              </tr>
              <tr>
                <td>Photography</td>
                <td>54</td>
              </tr>
            </tbody>
          </table>
        );
      case 'Dialog':
        return (
          <>
            <button disabled={disabled} onClick={() => dialog.current?.showModal()}>
              View details
            </button>
            <dialog aria-label="Details" ref={dialog}>
              <h3>Project details</h3>
              <p>Last edited today</p>
              <button onClick={() => dialog.current?.close()}>Close</button>
            </dialog>
          </>
        );
      case 'Tooltip':
        return (
          <div className="tip" data-open={open}>
            <button
              disabled={disabled}
              aria-label="Information"
              aria-describedby={tipId}
              onFocus={() => toggle(true)}
              onBlur={() => toggle(false)}
              onMouseEnter={() => toggle(true)}
              onMouseLeave={() => toggle(false)}
              onClick={() => toggle(true)}
              onKeyDown={(e) => {
                if (e.key === 'Escape') toggle(false);
              }}
            >
              Info
            </button>
            <span id={tipId} role="tooltip" hidden={!open}>
              Visible in this preview
            </span>
          </div>
        );
      case 'Dropdown':
        return (
          <div
            onKeyDown={(e) => {
              if (e.key === 'Escape') {
                toggle(false);
                e.currentTarget.querySelector('button')?.focus();
              }
            }}
          >
            <button disabled={disabled} aria-expanded={open} onClick={() => toggle(!open)}>
              {active ? 'Newest first' : 'Sort by'} ▾
            </button>
            {open && (
              <article>
                {['Newest first', 'Default order'].map((x, i) => (
                  <button
                    key={x}
                    onClick={() => {
                      select(!i);
                      toggle(false);
                    }}
                  >
                    {x}
                  </button>
                ))}
              </article>
            )}
          </div>
        );
    }
  }
  return (
    <div
      className="example"
      style={style}
      data-kind={kind}
      data-custom={!!t.components[kind]}
      data-state={state}
      data-variant={config.variant}
    >
      {render()}
      {state === 'Error' && kind !== 'Alert' && (
        <small role="alert">Something went wrong. Try again.</small>
      )}
    </div>
  );
}
