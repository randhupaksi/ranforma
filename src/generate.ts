import { exchange } from './exchange';
import {
  families,
  gradient,
  levels,
  roles,
  semantic,
  shadow,
  type Theme,
  type Tokens,
} from './model';
export const formats = [
  'CSS',
  'DTCG 2025.10',
  'Tailwind v4',
  'JSON',
  'SCSS',
  'shadcn/ui',
  'MUI',
  'Chakra UI',
] as const;
export type Format = (typeof formats)[number];
export const categories = ['colors', 'typography', 'layout', 'motion', 'components'] as const;
export type Category = (typeof categories)[number];
const stringify = (obj: unknown) => JSON.stringify(obj, null, 2);
const kebab = (key: string) => key.replace(/([a-z])([A-Z])/g, '$1-$2').toLowerCase();
export function generate(t: Tokens, format: Format, scope: Category[], themes: Theme[]) {
  const has = (k: Category) => scope.includes(k);
  const colors = has('colors'),
    type = has('typography'),
    layout = has('layout');
  const f = t.typography,
    l = t.layout,
    m = t.motion,
    c = t.colors;
  const raw: Record<string, unknown> = Object.fromEntries(
    scope.map((key) => [
      key,
      key === 'colors'
        ? {
            palette: c.palette,
            stops: c.stops,
            angle: c.angle,
            ...Object.fromEntries(themes.map((mode) => [mode, c[mode]])),
          }
        : t[key],
    ]),
  );
  if (has('components') && t.recipes) raw.recipes = t.recipes;
  if (format === 'DTCG 2025.10') return exchange(t, scope, themes);
  if (format === 'JSON') return stringify(raw);
  if (format === 'MUI' || format === 'Chakra UI') {
    const mui = format === 'MUI';
    const imports = mui
      ? 'import { createTheme } from "@mui/material/styles"'
      : 'import { createSystem, defaultConfig, defineConfig } from "@chakra-ui/react"';
    const value = (value: string) => ({ value });
    return (
      imports +
      '\n\nexport const tokens = ' +
      stringify(raw) +
      ';\n' +
      themes
        .map((mode) => {
          const s = semantic(t, mode);
          const palette = colors
            ? {
                mode,
                primary: { main: s.primary, contrastText: s.onPrimary },
                background: { default: s.background, paper: s.surface },
                text: { primary: s.text },
                secondary: { main: s.accent },
                divider: s.border,
                error: { main: s.error },
                success: { main: s.success },
                warning: { main: s.warning },
              }
            : undefined;
          const config = mui
            ? {
                palette,
                typography: type
                  ? {
                      fontFamily: families(f.body),
                      fontSize: f.styles.body.size,
                      h1: {
                        fontFamily: families(f.heading),
                        fontSize: f.styles.display.size + 'px',
                      },
                    }
                  : undefined,
                shape: layout ? { borderRadius: l.radius } : undefined,
                spacing: layout ? l.unit : undefined,
              }
            : {
                theme: {
                  tokens: {
                    colors: colors
                      ? Object.fromEntries(roles.map((r) => [r, value(s[r])]))
                      : undefined,
                    fonts: type
                      ? { heading: value(families(f.heading)), body: value(families(f.body)) }
                      : undefined,
                    radii: layout ? { base: value(l.radius + 'px') } : undefined,
                    spacing: layout
                      ? Object.fromEntries(l.spacing.map((x, i) => [i + 1, value(x + 'px')]))
                      : undefined,
                  },
                },
              };
          return (
            'export const ' +
            mode +
            ' = ' +
            (mui
              ? 'createTheme(' + stringify(config) + ')'
              : 'createSystem(defaultConfig, defineConfig(' + stringify(config) + '))') +
            ';'
          );
        })
        .join('\n')
    );
  }
  const scss = format === 'SCSS';
  const tailwind = format === 'Tailwind v4';
  const shad = format === 'shadcn/ui';
  const common: Record<string, string> = {};
  function add(key: string, value: string | number) {
    common[key] = String(value);
  }
  if (colors) {
    for (const p of c.palette) {
      add('swatch-' + p.id, p.alias && !scss ? 'var(--swatch-' + p.alias + ')' : p.value);
      if (p.name || p.group)
        add(
          'rf-' + (p.group ?? 'base') + '_' + (p.name ?? p.id),
          scss ? p.value : 'var(--swatch-' + p.id + ')',
        );
    }
    add('gradient', gradient(c));
  }
  if (type) {
    add('type-base', f.base + 'px');
    add('type-ratio', f.ratio);
    add('font-heading', families(f.heading));
    add('font-body', families(f.body));
    add('mobile-multiplier', f.mobile);
    for (const k of levels) {
      const v = f.styles[k];
      add('text-' + k, v.size + 'px');
      add('weight-' + k, v.weight);
      add('tracking-' + k, v.tracking + 'px');
      add('leading-' + k, v.height);
    }
  }
  if (layout) {
    l.spacing.forEach((v, i) => add('space-' + (i + 1), v + 'px'));
    for (const n of [0.5, 1, 2]) {
      const key = n === 0.5 ? 'sm' : n === 1 ? 'md' : 'lg';
      add('radius-' + key, l.radius * n + 'px');
      add('border-' + key, l.border * n + 'px');
      add('shadow-' + key, shadow(l.elevation * n));
    }
    for (const [k, v] of Object.entries(l))
      if (k !== 'spacing')
        add(
          k === 'border' ? 'border-width' : k,
          String(v) +
            (typeof v === 'number' &&
            !['columns', 'mobileColumns', 'tabletColumns', 'span', 'start'].includes(k)
              ? 'px'
              : ''),
        );
  }
  if (has('motion')) {
    for (const [k, v] of Object.entries(m))
      add(
        'motion-' + k,
        k === 'curve'
          ? 'cubic-bezier(' + m.curve.join(', ') + ')'
          : String(v) + (['duration', 'delay'].includes(k) ? 'ms' : k === 'distance' ? 'px' : ''),
      );
  }
  if (has('components'))
    for (const [name, options] of Object.entries(t.components))
      for (const [k, v] of Object.entries(options))
        add('component-' + kebab(name) + '-' + k, typeof v === 'number' ? v + 'px' : kebab(v));
  const output = themes
    .map((theme, i) => {
      const values = { ...common };
      if (colors) {
        for (const r of roles)
          values[kebab(r)] = scss
            ? '$' + theme + '-swatch-' + c[theme][r]
            : 'var(--swatch-' + c[theme][r] + ')';
        if (shad)
          for (const [to, from] of Object.entries({
            foreground: 'text',
            card: 'surface',
            'card-foreground': 'text',
            'primary-foreground': 'on-primary',
            destructive: 'error',
            input: 'border',
            ring: 'primary',
            popover: 'surface',
            'popover-foreground': 'text',
          }))
            values[to] = 'var(--' + from + ')';
      }
      const lines = Object.entries(values)
        .map(([k, v]) => (scss ? '$' + theme + '-' : '  --') + k + ': ' + v + ';')
        .join('\n');
      if (scss) return '// ' + theme + '\n' + lines;
      const selector =
        (i === 0 ? ':root, ' : '') +
        (theme === 'dark' ? '.dark, ' : '') +
        '[data-theme="' +
        theme +
        '"]';
      const wide = colors
        ? c.palette
            .filter((p) => p.wide)
            .map((p) => '  --swatch-' + p.id + ': oklch(' + p.wide!.join(' ') + ');')
            .join('\n')
        : '';
      return (
        selector +
        ' {\n' +
        lines +
        '\n}' +
        (wide ? '\n@supports (color: oklch(0 0 0)) {\n' + selector + ' {\n' + wide + '\n}\n}' : '')
      );
    })
    .join('\n\n');
  if (!tailwind) return output;
  const aliases: Record<string, string> = {};
  if (colors) for (const k of roles) aliases['color-' + kebab(k)] = 'var(--' + kebab(k) + ')';
  if (layout) {
    aliases['breakpoint-tablet'] = l.tablet + 'px';
    aliases['breakpoint-desktop'] = l.desktop + 'px';
    l.spacing.forEach((v, i) => (aliases['spacing-rf-' + (i + 1)] = v + 'px'));
    for (const k of ['sm', 'md', 'lg']) aliases['radius-rf-' + k] = common['radius-' + k];
  }
  if (type) {
    aliases['font-rf-heading'] = families(f.heading);
    aliases['font-rf-body'] = families(f.body);
    for (const k of levels) aliases['text-rf-' + k] = common['text-' + k];
  }
  return (
    '@import "tailwindcss";\n\n' +
    output +
    '\n\n@theme inline {\n' +
    Object.entries(aliases)
      .map(([k, v]) => '  --' + k + ': ' + v + ';')
      .join('\n') +
    '\n}'
  );
}
