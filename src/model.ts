import { z } from 'zod';
export const roles = [
  'background',
  'surface',
  'text',
  'border',
  'primary',
  'onPrimary',
  'accent',
  'success',
  'warning',
  'error',
] as const;
export const levels = ['display', 'heading', 'body', 'caption', 'label'] as const;
export const fonts = [
  'Arial',
  'Georgia',
  'Verdana',
  'Trebuchet MS',
  'Courier New',
  'Times New Roman',
  'Segoe UI',
  'Tahoma',
] as const;
export const components = [
  'Button',
  'Badge',
  'Input',
  'Textarea',
  'Select',
  'Checkbox',
  'Radio',
  'Switch',
  'Card',
  'Alert',
  'Tabs',
  'Navigation',
  'Table',
  'Dialog',
  'Tooltip',
  'Dropdown',
] as const;
export const presets = ['Studio', 'Editorial', 'Playful', 'Enterprise', 'Minimal'] as const;
export type Preset = (typeof presets)[number];
export type Theme = 'light' | 'dark';
export type Role = (typeof roles)[number];
export type ComponentName = (typeof components)[number];
const num = (min: number, max: number) => z.number().min(min).max(max);
const hex = z.string().regex(/^#[0-9a-f]{6}$/i);
const ref = z.string().regex(/^c[0-9]{1,15}$/);
const tokenName = z
  .string()
  .trim()
  .regex(/^[a-z][a-z0-9-]{0,39}$/);
const palette = z
  .array(
    z.object({
      id: ref,
      value: hex,
      locked: z.boolean(),
      name: tokenName.optional(),
      group: tokenName.optional(),
      alias: ref.optional(),
      wide: z.tuple([num(0, 1), num(0, 0.5), num(0, 360)]).optional(),
    }),
  )
  .min(2)
  .max(64);
const mapping = z.record(z.enum(roles), ref);
const style = z.object({
  size: num(8, 160),
  weight: num(100, 900),
  height: num(0.9, 3),
  tracking: num(-3, 12),
});
const options = z.object({
  variant: z.enum(['Solid', 'Outline', 'Soft']),
  size: z.enum(['Small', 'Medium', 'Large']),
  density: z.enum(['Compact', 'Regular', 'Roomy']),
  color: z.enum(roles),
  type: z.enum(levels),
  radius: num(0, 80).optional(),
  space: num(0, 160).optional(),
  border: num(0, 8).optional(),
  elevation: num(0, 40).optional(),
});
export type Options = z.infer<typeof options>;
export const defaultOptions: Options = {
  variant: 'Solid',
  size: 'Medium',
  density: 'Regular',
  color: 'primary',
  type: 'label',
};
export const schema = z.object({
  colors: z
    .object({
      palette,
      light: mapping,
      dark: mapping,
      angle: num(0, 360),
      stops: z.array(ref).min(2).max(10),
    })
    .refine((c) => {
      const ids = new Set(c.palette.map((x) => x.id));
      return (
        ids.size === c.palette.length &&
        new Set(c.palette.map((p) => (p.group ?? 'base') + '/' + (p.name ?? p.id))).size ===
          c.palette.length &&
        c.palette.every(
          (p) =>
            !p.alias ||
            (!p.wide &&
              c.palette.some(
                (source) => source.id === p.alias && !source.alias && source.value === p.value,
              )),
        ) &&
        [...Object.values(c.light), ...Object.values(c.dark), ...c.stops].every((id) => ids.has(id))
      );
    }),
  typography: z.object({
    heading: z.enum(fonts),
    body: z.enum(fonts),
    base: num(12, 26),
    ratio: num(1.05, 1.6),
    mobile: num(0.65, 1.2),
    pinned: z.array(z.enum(levels)).max(5).optional(),
    styles: z.record(z.enum(levels), style),
  }),
  layout: z
    .object({
      mobileColumns: num(1, 6).int().optional(),
      tabletColumns: num(1, 12).int().optional(),
      unit: num(1, 16),
      spacing: z.array(num(0, 160)).length(6),
      control: num(24, 80),
      radius: num(0, 40),
      border: num(0, 4),
      elevation: num(0, 30),
      columns: num(1, 24).int(),
      gap: num(0, 80),
      margin: num(0, 100),
      container: num(320, 1920),
      tablet: num(400, 1000),
      desktop: num(700, 1800),
      mode: z.enum(['grid', 'flex']),
      align: z.enum(['stretch', 'start', 'center', 'end']),
      justify: z.enum(['start', 'center', 'end', 'space-between', 'space-around']),
      wrap: z.boolean(),
      direction: z.enum(['row', 'column', 'row-reverse']),
      span: num(1, 24).int(),
      start: num(1, 24).int(),
    })
    .refine((l) => l.tablet < l.desktop && l.start + l.span - 1 <= l.columns),
  motion: z.object({
    duration: num(0, 3000),
    delay: num(0, 1500),
    curve: z.tuple([num(0, 1), num(-1, 2), num(0, 1), num(-1, 2)]),
    spring: z.boolean(),
    stiffness: num(20, 600),
    damping: num(1, 60),
    mass: num(0.2, 4),
    distance: num(-120, 120),
    scale: num(0.4, 1.6),
    opacity: num(0, 1),
    reduced: z.boolean(),
  }),
  recipes: z
    .array(
      z.object({
        name: z.string().trim().min(1).max(40),
        kind: z.enum(components),
        settings: options,
        state: z
          .enum(['Default', 'Hover', 'Focus', 'Active', 'Disabled', 'Loading', 'Error', 'Selected'])
          .optional(),
      }),
    )
    .max(40)
    .optional(),
  components: z.partialRecord(z.enum(components), options),
});
export type Tokens = z.infer<typeof schema>;
export const backupSchema = z.object({
  version: z.literal(1),
  name: z.string().trim().min(1).max(64),
  tokens: schema,
  theme: z.enum(['light', 'dark']),
});

export const families = (font: string) =>
  '"' +
  font +
  '", ' +
  (font === 'Courier New'
    ? 'monospace'
    : ['Georgia', 'Times New Roman'].includes(font)
      ? 'serif'
      : 'sans-serif');
export function scale(base: number, ratio: number) {
  return Object.fromEntries(
    levels.map((key, i) => [
      key,
      {
        size: Math.min(160, Math.max(8, Math.round(base * ratio ** [4, 2, 0, -1, -0.5][i]))),
        weight: [700, 700, 400, 400, 700][i],
        height: [1.1, 1.25, 1.6, 1.45, 1.35][i],
        tracking: [-1, -0.4, 0, 0.1, 0.2][i],
      },
    ]),
  ) as Tokens['typography']['styles'];
}
export const designs = {
  Studio: ['#ed5029', '#2449ca', '#ffc447', 'Arial', 'Arial', 8, 4, 8, 220],
  Editorial: ['#8e303d', '#f1cfa2', '#775632', 'Georgia', 'Arial', 2, 6, 2, 370],
  Playful: ['#7141e6', '#ffa1ce', '#d6fb58', 'Trebuchet MS', 'Verdana', 22, 5, 12, 460],
  Enterprise: ['#1946b9', '#07a69c', '#97c9ff', 'Segoe UI', 'Arial', 5, 3, 6, 160],
  Minimal: ['#252525', '#9da3a5', '#dddddd', 'Arial', 'Arial', 0, 4, 0, 120],
} as const;
export const spaces = (unit: number) => [1, 2, 3, 4, 6, 8].map((n) => unit * n);
export function seed(name: Preset = 'Minimal'): Tokens {
  const [primary, accent, extra, heading, body, radius, unit, elevation, duration] = designs[name];
  const values = [
    primary,
    accent,
    extra,
    '#f6f6f5',
    '#ffffff',
    '#19191d',
    '#d8d8dc',
    '#147450',
    '#a35800',
    '#bc2931',
    '#111115',
    '#222328',
    '#47484e',
    '#9cdcbc',
    '#ffbd64',
    '#ff868c',
  ];
  const map = (indices: number[]) =>
    Object.fromEntries(roles.map((r, i) => [r, 'c' + indices[i]])) as Record<Role, string>;
  const ratio = name === 'Editorial' ? 1.4 : 1.25;
  return {
    colors: {
      palette: values.map((value, i) => ({ value, id: 'c' + i, locked: false })),
      light: map([3, 4, 5, 6, 0, name === 'Studio' ? 5 : 4, 1, 7, 8, 9]),
      dark: map([10, 11, 4, 12, 2, 5, 1, 13, 14, 15]),
      angle: 115,
      stops: ['c0', 'c1'],
    },
    typography: { heading, body, base: 16, ratio, mobile: 0.9, styles: scale(16, ratio) },
    layout: {
      unit,
      spacing: spaces(unit),
      control: 40,
      radius,
      border: 1,
      elevation,
      columns: 6,
      gap: 16,
      margin: 24,
      container: 1200,
      tablet: 640,
      desktop: 1024,
      mode: 'grid',
      align: 'stretch',
      justify: 'start',
      wrap: true,
      direction: 'row',
      span: 2,
      start: 1,
    },
    motion: {
      duration,
      delay: 0,
      curve: [0.2, 0, 0.2, 1],
      spring: name === 'Playful',
      stiffness: 180,
      damping: 16,
      mass: 1,
      distance: 36,
      opacity: 0.25,
      scale: 0.85,
      reduced: false,
    },
    components: {},
  };
}
export function neutralSeed(): Tokens {
  const tokens = seed('Minimal');
  const neutralValues: Record<string, string> = {
    c0: '#50514c',
    c1: '#a5a49d',
    c2: '#deddd5',
  };
  return {
    ...tokens,
    colors: {
      ...tokens.colors,
      palette: tokens.colors.palette.map((color) => ({
        ...color,
        value: neutralValues[color.id] ?? color.value,
      })),
    },
    layout: { ...tokens.layout, radius: 8 },
    motion: { ...tokens.motion, duration: 180 },
  };
}
export const lookup = (colors: Tokens['colors'], id: string) =>
  colors.palette.find((p) => p.id === id)!.value;
export const semantic = (t: Tokens, theme: Theme) =>
  Object.fromEntries(roles.map((r) => [r, lookup(t.colors, t.colors[theme][r])])) as Record<
    Role,
    string
  >;
export function gradient(c: Tokens['colors']) {
  return (
    'linear-gradient(' + c.angle + 'deg, ' + c.stops.map((id) => lookup(c, id)).join(', ') + ')'
  );
}
export function contrast(a: string, b: string) {
  function luminance(hex: string) {
    const channels = [1, 3, 5]
      .map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
      .map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
    return channels[0] * 0.2126 + channels[1] * 0.7152 + channels[2] * 0.0722;
  }
  const x = luminance(a),
    y = luminance(b);
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}
export const ink = (color: string) =>
  contrast(color, '#000000') > contrast(color, '#ffffff') ? '#000000' : '#ffffff';
export const shadow = (n: number) =>
  n ? '0 ' + n / 2 + 'px ' + n * 2 + 'px rgb(0 0 0 / 16%)' : 'none';
export const templates = [
  'Dashboard',
  'Landing page',
  'Authentication',
  'E-commerce',
  'LMS',
] as const;
export type Template = (typeof templates)[number];
export const variants = {
  Dashboard: ['Analytics', 'Projects', 'Commerce'],
  'Landing page': ['Enterprise', 'Creative', 'Editorial'],
  Authentication: ['Sign in'],
  'E-commerce': ['Print shop'],
  LMS: ['Course'],
} satisfies Record<Template, string[]>;
export function variantFor(target: Template, requested?: string | null) {
  return variants[target].find((v) => v === requested) ?? variants[target][0];
}
export const previewSchema = z
  .object({
    target: z.enum(templates),
    variant: z.string().max(40),
    width: num(160, 1920).int(),
    fit: z.boolean().optional(),
    brand: z.string().max(40),
    headline: z.string().max(120),
    detail: z.string().max(240),
    sections: z
      .array(z.enum(['Highlights', 'Details', 'Questions']))
      .max(3)
      .refine((v) => new Set(v).size === v.length),
  })
  .refine((p) => variantFor(p.target, p.variant) === p.variant);
export type PageSettings = z.infer<typeof previewSchema>;
export const defaultPage: PageSettings = {
  target: 'Dashboard',
  variant: 'Analytics',
  width: 1024,
  brand: '',
  headline: '',
  detail: '',
  sections: ['Highlights', 'Details', 'Questions'],
};
const label = z.string().trim().min(1).max(48);
const revision = z.object({ name: label, at: z.number().int(), tokens: schema });
const report = z.object({
  at: z.number().int(),
  theme: z.enum(['light', 'dark']),
  page: previewSchema,
  catalog: z.boolean(),
  checks: z
    .array(
      z.object({
        label: z.string().max(1800),
        studio: z.enum(['components', 'layout', 'color']),
        priority: z.string().max(40),
      }),
    )
    .max(128)
    .optional(),
  rows: z.array(z.string().max(1800)).max(200),
  tokens: schema,
});
export const projectSchema = backupSchema.extend({
  version: z.literal(2),
  starred: z.boolean().default(false),
  page: previewSchema.default(defaultPage),
  snapshots: z.array(revision).max(12).default([]),
  reports: z.array(report).max(8).default([]),
  brands: z
    .array(z.object({ name: label, colors: schema.shape.colors }))
    .max(12)
    .default([]),
  motions: z
    .array(z.object({ name: label, motion: schema.shape.motion }))
    .max(12)
    .default([]),
});
export function migrateProject(data: unknown) {
  const parsed = z.discriminatedUnion('version', [backupSchema, projectSchema]).parse(data);
  return projectSchema.parse({ ...parsed, version: 2 });
}
export type Project = z.infer<typeof projectSchema> & { id: string; updated: number };
export function changes(a: Tokens, b: Tokens) {
  return (Object.keys(schema.shape) as (keyof Tokens)[]).filter(
    (k) => JSON.stringify(a[k]) !== JSON.stringify(b[k]),
  );
}
export function freeColorIds(palette: Tokens['colors']['palette']) {
  const reserved = new Set(
    palette.flatMap((p) => [p.id, ...((p.group ?? 'base') === 'base' && p.name ? [p.name] : [])]),
  );
  return Array.from({ length: 128 }, (_, i) => 'c' + i).filter((id) => !reserved.has(id));
}
export function syncAliases(colors: Tokens['colors']) {
  return {
    ...colors,
    palette: colors.palette.map((p) =>
      p.alias ? { ...p, wide: undefined, value: lookup(colors, p.alias) } : p,
    ),
  };
}
