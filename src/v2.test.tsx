import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeAll, expect, it, vi } from 'vitest';
import { App } from './App';
import {
  defaultPage,
  migrateProject,
  schema,
  seed,
  semantic,
  syncAliases,
  projectSchema,
} from './model';
import { generate } from './generate';
import { importColors } from './exchange';
import { initialize, createProject, useStore, stage } from './store';
vi.mock('axe-core', () => ({
  default: { run: async () => ({ violations: [], incomplete: [{ help: 'Check contrast' }] }) },
}));
beforeAll(initialize);
afterEach(cleanup);
const project = (id: string) => useStore.getState().items[id].project;
async function choose(label: string, value: string, optionLabel: string | RegExp = value) {
  const trigger = await screen.findByRole('combobox', { name: label });
  fireEvent.keyDown(trigger, { key: 'ArrowDown', code: 'ArrowDown' });
  fireEvent.click(await screen.findByRole('option', { name: optionLabel }));
  await waitFor(() => expect(trigger).toHaveTextContent(optionLabel));
}
function open(route: string) {
  const id = createProject('Test project', seed());
  history.replaceState(null, '', '/project/' + id + '/' + route);
  render(<App />);
  return id;
}
it('preserves legacy input and validates v2 metadata and variant families', () => {
  const legacy = { version: 1, tokens: seed(), name: 'Sample', theme: 'light' };
  const next = migrateProject(legacy);
  expect(legacy).not.toHaveProperty('page');
  expect(next.version).toBe(2);
  expect(next.page).toEqual(defaultPage);
  expect(
    projectSchema.safeParse({ ...next, page: { ...next.page, variant: 'Creative' } }).success,
  ).toBe(false);
  const saved = {
    ...next,
    starred: true,
    snapshots: [{ name: 'Original', at: 100, tokens: seed() }],
  };
  expect(migrateProject(JSON.parse(JSON.stringify(saved)))).toEqual(saved);
});
it('opens the shared selector from the keyboard and closes it with Escape', async () => {
  open('layout');
  const trigger = await screen.findByRole('combobox', { name: 'Display' });
  expect(trigger).toHaveTextContent('grid');
  fireEvent.keyDown(trigger, { key: 'ArrowDown', code: 'ArrowDown' });
  expect(await screen.findByRole('listbox')).toBeVisible();
  expect(screen.getByRole('option', { name: 'flex' })).toBeVisible();
  fireEvent.keyDown(screen.getByRole('listbox'), { key: 'Escape', code: 'Escape' });
  await waitFor(() => expect(screen.queryByRole('listbox')).toBeNull());
  expect(trigger).toHaveTextContent('grid');
});
it('propagates named references, rejects cycles and round-trips grouped DTCG colors', () => {
  const t = seed();
  const src = t.colors.palette[0];
  src.name = 'primary';
  src.group = 'brand';
  t.colors.palette.push({
    id: 'c99',
    name: 'action',
    value: '#000000',
    locked: false,
    alias: src.id,
  });
  t.colors.light.primary = 'c99';
  t.colors = syncAliases(t.colors);
  expect(schema.safeParse(t).success).toBe(true);
  const doc = JSON.parse(generate(t, 'DTCG 2025.10', ['colors'], ['light', 'dark']));
  expect(doc.palette.base.action.$value).toBe('{palette.brand.primary}');
  const restored = { ...t, colors: importColors(doc, t.colors) };
  expect(semantic(restored, 'light')).toEqual(semantic(t, 'light'));
  expect(semantic(restored, 'dark')).toEqual(semantic(t, 'dark'));
  doc.palette.base.action.$value = '{palette.base.action}';
  expect(() => importColors(doc, t.colors)).toThrow();
  t.colors.palette[0].alias = 'c99';
  expect(schema.safeParse(t).success).toBe(false);
});
it('writes sRGB fallback before optional OKLCH and respects output scope', () => {
  const t = seed();
  t.colors.palette[0].wide = [0.68, 0.32, 35];
  const css = generate(t, 'CSS', ['colors'], ['light']);
  expect(css).toContain('oklch(0.68 0.32 35)');
  expect(css.indexOf('--swatch-c0: #')).toBeLessThan(css.indexOf('@supports'));
  expect(generate(t, 'CSS', ['motion'], ['light'])).not.toContain('oklch');
});
it('keeps only valid session drafts and clears discarded work', () => {
  const id = createProject('Draft', seed());
  const key = 'rf-draft:' + id;
  stage(id, { layout: seed('Studio').layout });
  const saved = sessionStorage.getItem(key);
  expect(saved).toBeTruthy();
  stage(id, { layout: { ...seed().layout, tablet: 0 } });
  expect(sessionStorage.getItem(key)).toBe(saved);
  stage(id);
  expect(sessionStorage.getItem(key)).toBeNull();
});
it('switches full pages in overview and keeps the selected viewport in the studio', async () => {
  const id = open('overview');
  await screen.findByText('Workspace insights');
  await choose('Page variant', 'Projects');
  expect(screen.getByText('Project overview')).toBeVisible();
  fireEvent.click(screen.getByRole('button', { name: 'Landing page' }));
  expect(screen.getByText('Every release, in sync.')).toBeVisible();
  fireEvent.click(screen.getByRole('button', { name: 'Expand' }));
  await choose('Page variant', 'Creative');
  fireEvent.click(screen.getByRole('button', { name: 'Mobile' }));
  fireEvent.click(screen.getByRole('button', { name: 'Exit' }));
  expect(screen.getByText('Identity in motion.')).toBeVisible();
  fireEvent.click(screen.getByRole('button', { name: 'Open studio' }));
  await screen.findByText('Reset view');
  expect(screen.getByRole('combobox', { name: 'Page variant' })).toHaveTextContent('Creative');
  expect(screen.getByRole('button', { name: 'Mobile' })).toHaveAttribute('aria-pressed', 'true');
  await waitFor(() =>
    expect(project(id).page).toMatchObject({
      target: 'Landing page',
      variant: 'Creative',
      fit: false,
      width: 375,
    }),
  );
});
it('edits a color role in place and keeps the user on Overview', async () => {
  const id = open('overview');
  await screen.findByText('Workspace insights');
  fireEvent.click(await screen.findByRole('button', { name: 'Edit primary role color' }));
  expect(await screen.findByRole('dialog', { name: 'primary color' })).toBeVisible();
  fireEvent.change(screen.getByRole('textbox', { name: 'HEX value' }), {
    target: { value: '#123456' },
  });
  fireEvent.click(screen.getByRole('button', { name: 'Use color' }));
  await waitFor(() => expect(semantic(project(id).tokens, 'light').primary).toBe('#123456'));
  expect(location.pathname).toBe('/project/' + id + '/overview');
});
it('shows a helpful placeholder for an optional preview screen selector', async () => {
  open('preview');
  await screen.findByText('Workspace insights');
  expect(await screen.findByRole('combobox', { name: 'Other screens' })).toHaveTextContent(
    'Choose screen',
  );
});
it('returns focus to the mobile studio menu after Escape', async () => {
  open('overview');
  const toggle = await screen.findByRole('button', { name: 'Studios' });
  fireEvent.click(toggle);
  expect(toggle).toHaveAttribute('aria-expanded', 'true');
  const menu = screen.getByRole('complementary');
  fireEvent.keyDown(menu, { key: 'Escape', code: 'Escape' });
  await waitFor(() => expect(toggle).toHaveFocus());
  expect(toggle).toHaveAttribute('aria-expanded', 'false');
});
it('supports six full-page variants and carries a custom mobile page to a saved scan', async () => {
  const id = open('preview');
  await screen.findByText('Workspace insights');
  const select = (value: string) => choose('Page variant', value);
  await select('Commerce');
  expect(screen.getByText('Order fulfillment')).toBeVisible();
  fireEvent.click(screen.getByText('View orders'));
  expect(screen.getByLabelText('Filter rows')).toHaveValue('Studio tote');
  await select('Projects');
  expect(screen.getByText('Project overview')).toBeVisible();
  fireEvent.click(screen.getByRole('button', { name: 'Landing page' }));
  expect(screen.getByText('Every release, in sync.')).toBeVisible();
  await select('Editorial');
  expect(screen.getByText('The shape of everyday things.')).toBeVisible();
  await select('Creative');
  expect(screen.getByText('Identity in motion.')).toBeVisible();
  fireEvent.click(screen.getByText('Mobile'));
  fireEvent.click(screen.getByText('Edit page content and sections'));
  fireEvent.change(screen.getByLabelText('Page title'), { target: { value: 'My studio' } });
  await waitFor(() =>
    expect(project(id).page).toMatchObject({
      fit: false,
      variant: 'Creative',
      headline: 'My studio',
      width: 375,
    }),
  );
  fireEvent.click(screen.getByText('Inspect'));
  fireEvent.click(await screen.findByText('Run accessibility scan'));
  await waitFor(() => expect(project(id).reports).toHaveLength(1));
  expect(project(id).reports[0].page).toMatchObject({
    variant: 'Creative',
    width: 375,
    headline: 'My studio',
  });
  expect(project(id).reports[0].rows).toContain('Manual review · Check contrast');
  fireEvent.click(screen.getByText(/Report history/));
  await choose('Saved scan', String(project(id).reports[0].at), /Creative.*light.*375px/);
  expect(screen.getByText(/New findings 0/)).toBeVisible();
  fireEvent.click(screen.getByText('Open target with current tokens'));
  expect(await screen.findByRole('combobox', { name: 'Page variant' })).toHaveTextContent(
    'Creative',
  );
  expect(screen.getByText('My studio')).toBeVisible();
}, 15000);
it('captures a snapshot and opens its preview beside the active tokens', async () => {
  const id = open('history');
  fireEvent.change(await screen.findByLabelText('Version name'), { target: { value: 'Baseline' } });
  fireEvent.click(screen.getByText('Capture snapshot'));
  expect(project(id).snapshots[0].name).toBe('Baseline');
  fireEvent.click(screen.getByText('Compare pages'));
  expect(await screen.findByRole('region', { name: 'Reference light page' })).toBeVisible();
  expect(screen.getAllByText('Workspace insights')).toHaveLength(2);
}, 10000);

it('filters starred projects and drafts without losing the active search', async () => {
  const id = createProject('Novel library sample', seed());
  createProject('Second library sample', seed());
  history.replaceState(null, '', '/projects');
  render(<App />);
  const field = screen.getByLabelText('Search projects');
  fireEvent.change(field, { target: { value: 'novel' } });
  expect(screen.queryByText('Second library sample')).toBeNull();
  fireEvent.click(screen.getByText('Star'));
  expect(project(id).starred).toBe(true);
  await choose('Filter', 'Starred');
  expect(screen.getByText('Novel library sample')).toBeVisible();
  await choose('Filter', 'Drafts');
  expect(screen.queryByText('Novel library sample')).toBeNull();
  expect(field).toHaveValue('novel');
});
it('recalls a named component variant and preview state together', async () => {
  open('components');
  const variant = await screen.findByRole('combobox', { name: 'Variant' });
  await choose('Variant', 'Outline');
  fireEvent.click(screen.getByRole('button', { name: 'Hover' }));
  fireEvent.click(screen.getByText(/Saved recipes/));
  fireEvent.change(screen.getByLabelText('Recipe name'), { target: { value: 'Secondary' } });
  fireEvent.click(screen.getByText('Add recipe'));
  fireEvent.click(screen.getByRole('button', { name: 'Default' }));
  await choose('Variant', 'Soft');
  fireEvent.click(screen.getByText('Use Secondary'));
  expect(variant).toHaveTextContent('Outline');
  expect(screen.getByRole('button', { name: 'Hover' })).toHaveAttribute('aria-pressed', 'true');
}, 10000);
it('retains wide color input until the fallback is replaced', async () => {
  const id = open('color');
  const input = await screen.findByLabelText(/HEX/);
  fireEvent.change(input, { target: { value: 'oklch(68% 0.32 35)' } });
  fireEvent.click(screen.getByText('Set color'));
  const swatch = () => useStore.getState().items[id].draft?.colors.palette[0];
  expect(swatch()?.wide).toEqual([0.68, 0.32, 35]);
  fireEvent.change(screen.getByLabelText(/HEX/), { target: { value: '#acdcaa' } });
  fireEvent.click(screen.getByText('Set color'));
  expect(swatch()?.wide).toBeUndefined();
});

it('exports the configured responsive grid and changes column count at the tablet breakpoint', async () => {
  const writeText = vi.fn().mockResolvedValue(undefined);
  vi.stubGlobal('navigator', { clipboard: { writeText } });
  try {
    const id = open('layout');
    const { tablet } = project(id).tokens.layout;
    fireEvent.change(await screen.findByRole('slider', { name: /Tablet columns/ }), {
      target: { value: '4' },
    });
    const viewport = screen.getByRole('slider', { name: /Viewport/ });
    fireEvent.change(viewport, { target: { value: String(tablet - 1) } });
    expect(screen.getByText('Responsive cards · 1 column')).toBeVisible();
    fireEvent.change(viewport, { target: { value: String(tablet) } });
    expect(screen.getByText('Responsive cards · 4 columns')).toBeVisible();
    fireEvent.click(screen.getByText('Copy responsive CSS'));
    expect(writeText).toHaveBeenCalledWith(
      expect.stringContaining(
        '@media (min-width: ' + tablet + 'px) { .cards { grid-template-columns: repeat(4,',
      ),
    );
  } finally {
    vi.unstubAllGlobals();
  }
});
