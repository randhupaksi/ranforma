import { describe, expect, it } from 'vitest';
import {
  schema,
  seed,
  backupSchema,
  contrast,
  semantic,
  presets,
  scale,
  defaultOptions,
} from './model';
import { categories, formats, generate } from './generate';
import { inspect } from './inspect';
import { convert, formats as conversions, extract } from './colors';
import { readBackup, createProject, stage, commit, useStore, unique, rename } from './store';
describe('Token integrity', () => {
  it.each(presets)('round trips %s', (name) => {
    const tokens = seed(name);
    const payload = { name, tokens, version: 1, theme: 'dark' };
    expect(backupSchema.parse(JSON.parse(JSON.stringify(payload)))).toEqual(payload);
    expect(semantic(tokens, 'dark').surface).not.toEqual(semantic(tokens, 'light').surface);
  });
  it('rejects malformed or future projects and missing references', async () => {
    const tokens = seed();
    const payload = { name: 'test', tokens, version: 1, theme: 'light' };
    const file = (data: string) => new File([data], 'test.json');
    await expect(readBackup(file(JSON.stringify(payload)))).resolves.toMatchObject({
      ...payload,
      version: 2,
    });
    await expect(readBackup(file('{'))).rejects.toThrow('Invalid backup');
    await expect(readBackup(file('a'.repeat(9 * 1024 * 1024)))).rejects.toThrow('8 MiB');
    expect(backupSchema.safeParse({ ...payload, version: 2 }).success).toBe(false);
    tokens.colors.dark.error = 'c99';
    expect(schema.safeParse(tokens).success).toBe(false);
    expect(inspect(tokens).some((x) => x.priority === 'High')).toBe(true);
  });
  it('checks scale bounds and breakpoint conflicts', () => {
    const tokens = seed();
    tokens.typography.styles = scale(26, 1.6);
    expect(schema.safeParse(tokens).success).toBe(true);
    tokens.layout.desktop = tokens.layout.tablet = 800;
    expect(schema.safeParse(tokens).success).toBe(false);
  });
  it('scopes undo/redo, collisions and new history branches to one project', () => {
    const id = createProject('Orbit', seed());
    const other = createProject('Orbit', seed('Editorial'));
    const session = () => useStore.getState().items[id];
    expect(unique('Orbit')).toBe('Orbit (3)');
    rename(other, 'Alt');
    stage(id, { colors: seed('Studio').colors });
    expect(session().project.tokens).toEqual(seed());
    commit(id, 'apply');
    commit(id, 'past');
    expect(session().project.tokens).toEqual(seed());
    commit(id, 'future');
    expect(session().project.tokens.colors).toEqual(seed('Studio').colors);
    expect(useStore.getState().items[other].project.tokens).toEqual(seed('Editorial'));
    commit(id, 'past');
    stage(id, { layout: seed('Playful').layout });
    commit(id, 'apply');
    expect(session().future).toEqual([]);
  });
});
describe('Colors and inspection', () => {
  it('round trips sRGB, rejects invalid colors and signals gamut clipping', () => {
    for (const value of conversions('#3349cd')) expect(convert(value)?.value).toBe('#3349cd');
    expect(convert('hello')).toBeUndefined();
    expect(convert('oklch(60% 0.5 40)')?.clipped).toBe(true);
    expect(contrast('#000000', '#ffffff')).toBeCloseTo(21);
    expect(contrast('#abcdef', '#abcdef')).toBeCloseTo(1);
  });
  it('rejects unsupported images before decoding', async () => {
    await expect(extract(new File(['x'], 'image.svg', { type: 'image/svg+xml' }))).rejects.toThrow(
      'PNG',
    );
  });
  it('detects duplicates and off-scale values', () => {
    const t = seed();
    t.colors.palette[1].value = t.colors.palette[0].value;
    t.components.Button = { ...defaultOptions, space: 19 };
    expect(inspect(t).map((x) => x.studio)).toEqual(
      expect.arrayContaining(['color', 'components']),
    );
  });
});
describe('Developer delivery', () => {
  it.each(formats)('emits scoped %s without the other theme or category', (format) => {
    const output = generate(seed(), format, ['colors'], ['light']);
    expect(output).toContain('#252525');
    expect(output).not.toContain('dark');
    expect(output).not.toContain('Arial');
    expect(output).not.toContain('undefined');
  });
  it('preserves width and border color, dependencies and complete JSON', () => {
    const t = seed('Studio');
    const css = generate(t, 'CSS', [...categories], ['light', 'dark']);
    expect(css).toContain('--border-width: 1px');
    expect(css).toContain('--border: var(--swatch-c6)');
    expect(css).toContain('--border: var(--swatch-c12)');
    expect(JSON.parse(generate(t, 'JSON', [...categories], ['light', 'dark']))).toEqual(t);
  });
});
