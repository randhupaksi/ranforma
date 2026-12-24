import { z } from 'zod';
import { roles, schema, levels, type Tokens, type Theme } from './model';
const rgb = z.number().min(0).max(1);
const name = z.string().regex(/^[a-z][a-z0-9-]{0,39}$/);
const reference = z.string().regex(/^\{palette\.[a-z][a-z0-9-]{0,39}\.[a-z][a-z0-9-]{0,39}\}$/);
const color = z.object({
  $type: z.literal('color'),
  $value: z.union([
    reference,
    z.object({
      colorSpace: z.literal('srgb'),
      components: z.tuple([rgb, rgb, rgb]),
      alpha: z.literal(1).optional(),
    }),
  ]),
});
const mode = z.partialRecord(
  z.enum(roles),
  z.object({ $type: z.literal('color'), $value: reference }),
);
const documentSchema = z.object({
  palette: z.record(name, z.record(name, color)),
  light: mode.optional(),
  dark: mode.optional(),
});
export function exchange(t: Tokens, scope: string[], themes: Theme[]) {
  const result: Record<string, unknown> = {};
  const palette = t.colors.palette;
  const path = (id: string) => {
    const p = palette.find((x) => x.id === id)!;
    return '{palette.' + (p.group ?? 'base') + '.' + (p.name ?? p.id) + '}';
  };
  if (scope.includes('colors')) {
    const groups = new Map<string, Map<string, unknown>>();
    for (const p of palette) {
      const group = p.group ?? 'base';
      if (!groups.has(group)) groups.set(group, new Map());
      groups.get(group)!.set(p.name ?? p.id, {
        $type: 'color',
        $value: p.alias
          ? path(p.alias)
          : {
              colorSpace: 'srgb',
              components: [1, 3, 5].map((i) => parseInt(p.value.slice(i, i + 2), 16) / 255),
              alpha: 1,
              hex: p.value,
            },
      });
    }
    result.palette = Object.fromEntries(Array.from(groups, ([k, v]) => [k, Object.fromEntries(v)]));
    for (const theme of themes)
      result[theme] = Object.fromEntries(
        roles.map((role) => [role, { $type: 'color', $value: path(t.colors[theme][role]) }]),
      );
  }
  const dimension = (value: number) => ({ $type: 'dimension', $value: { value, unit: 'px' } });
  if (scope.includes('layout')) {
    result.space = Object.fromEntries(
      t.layout.spacing.map((v, i) => ['step' + (i + 1), dimension(v)]),
    );
    result.radius = dimension(t.layout.radius);
  }
  if (scope.includes('typography'))
    result.type = Object.fromEntries(
      levels.map((k) => [k, dimension(t.typography.styles[k].size)]),
    );
  if (scope.includes('motion'))
    result.duration = { $type: 'duration', $value: { value: t.motion.duration, unit: 'ms' } };
  return JSON.stringify(result, null, 2);
}
// This import intentionally accepts only RanForma's grouped, opaque sRGB profile.
export function importColors(data: unknown, base: Tokens['colors']) {
  const doc = documentSchema.parse(data);
  const entries = Object.entries(doc.palette).flatMap(([group, tokens]) =>
    Object.entries(tokens).map(([name, v]) => ({ group, name, raw: v.$value })),
  );
  if (!entries.length || entries.length > 64) throw Error('Invalid palette size');
  const ids = new Map(entries.map((x, i) => ['{palette.' + x.group + '.' + x.name + '}', i]));
  function find(key: string) {
    const index = ids.get(key);
    if (index === undefined) throw Error('Unknown reference');
    return index;
  }
  const palette = entries.map(({ group, name, raw }, i) => {
    const source = typeof raw === 'string' ? entries[find(raw)].raw : raw;
    if (typeof source === 'string') throw Error('Nested or circular alias');
    const value =
      '#' +
      source.components
        .map((v) =>
          Math.round(v * 255)
            .toString(16)
            .padStart(2, '0'),
        )
        .join('');
    return {
      id: 'c' + i,
      group,
      name,
      value,
      locked: false,
      alias: typeof raw === 'string' ? 'c' + find(raw) : undefined,
    };
  });
  if (!doc.light && !doc.dark) throw Error('A theme is required');
  function mapping(theme: Theme) {
    const values = doc[theme] ?? doc.light ?? doc.dark!;
    return Object.fromEntries(roles.map((role) => [role, 'c' + find(values[role]!.$value)]));
  }
  const light = mapping('light');
  return schema.shape.colors.parse({
    ...base,
    palette,
    light,
    dark: mapping('dark'),
    stops: [light.primary, light.accent],
  });
}
