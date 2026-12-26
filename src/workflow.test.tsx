import { cleanup, fireEvent, render, screen, within, waitFor } from '@testing-library/react';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { App } from './App';
import { Scene } from './Preview';
import { components, neutralSeed, seed, templates } from './model';
import { Example, Surface } from './Sample';
import { createProject, useStore, initialize } from './store';
afterEach(cleanup);
beforeAll(initialize);
async function choose(label: string, value: string) {
  const trigger = await screen.findByRole('combobox', { name: label });
  fireEvent.keyDown(trigger, { key: 'ArrowDown', code: 'ArrowDown' });
  fireEvent.click(await screen.findByRole('option', { name: value }));
  await waitFor(() => expect(trigger).toHaveTextContent(value));
}
describe('Studio integration', () => {
  it('navigates the public tour and creates a project with the selected demo settings', async () => {
    history.replaceState(null, '', '/');
    render(<App />);
    const visit = (name: string) =>
      fireEvent.click(
        within(screen.getByRole('navigation', { name: 'Main navigation' })).getByRole('link', {
          name,
        }),
      );
    visit('Platform');
    expect(screen.getByText('Token explorer')).toBeVisible();
    visit('About');
    expect(screen.getByText('What gets saved, where?')).toBeVisible();
    visit('How it works');
    fireEvent.click(screen.getByRole('button', { name: 'Remix' }));
    expect(screen.getByText('Change one role.')).toBeVisible();
    visit('Live preview');
    fireEvent.click(screen.getByRole('button', { name: 'Creative' }));
    fireEvent.click(screen.getByRole('button', { name: 'Playful' }));
    fireEvent.click(screen.getByRole('button', { name: /Mobile · 375px/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Dark' }));
    fireEvent.click(screen.getByRole('button', { name: 'Create from preview' }));
    const dialog = screen.getByRole('dialog');
    expect(within(dialog).getByRole('combobox', { name: 'Starting point' })).toHaveTextContent(
      'Playful',
    );
    fireEvent.click(within(dialog).getByRole('button', { name: 'Create project' }));
    expect(await screen.findByRole('region', { name: 'Creative dark page' })).toBeVisible();
    expect(screen.getByRole('button', { name: 'Mobile' })).toHaveAttribute('aria-pressed', 'true');
  }, 15000);
  it('autosaves a color across navigation, supports undo and redo, then exports it', async () => {
    const id = createProject('Integration', seed());
    history.replaceState(null, '', '/project/' + id + '/color');
    render(<App />);
    const button = (name: string) => screen.getByRole('button', { name });
    const click = (name: string) => fireEvent.click(button(name));
    const field = await screen.findByRole('textbox', { name: /HEX/ });
    fireEvent.change(field, { target: { value: 'invalid' } });
    click('Set color');
    expect(screen.getByText(/valid opaque/)).toBeVisible();
    fireEvent.change(field, { target: { value: '#ef2955' } });
    click('Set color');
    expect(screen.queryByRole('button', { name: 'Apply changes' })).toBeNull();
    await waitFor(() =>
      expect(
        useStore
          .getState()
          .items[id].project.tokens.colors.palette.some((c) => c.value === '#ef2955'),
      ).toBe(true),
    );
    const saveNotice = await screen.findByRole('alert');
    expect(saveNotice).toHaveTextContent('Save failed · Retry');
    fireEvent.click(screen.getByRole('button', { name: 'Dismiss notification' }));
    expect(document.querySelector('.toast')).toBeNull();
    click('Live preview');
    await screen.findByText('Workspace insights');
    click('Mobile');
    await waitFor(() => expect(useStore.getState().items[id].project.page.width).toBe(375));
    fireEvent.keyDown(document.body, { key: 'z', ctrlKey: true });
    expect(button('Redo (Ctrl Shift Z)')).toBeEnabled();
    click('Redo (Ctrl Shift Z)');
    click('Developer export');
    await screen.findByText('ranforma-css.css');
    expect(screen.getByText(/--swatch-c0: #ef2955/)).toBeVisible();
  }, 12000);
  it('keeps color locks through an automatically saved shuffle', async () => {
    const id = createProject('Colors', seed());
    history.replaceState(null, '', '/project/' + id + '/color');
    render(<App />);
    fireEvent.click(await screen.findByRole('button', { name: 'Lock' }));
    fireEvent.click(screen.getByText('Shuffle unlocked'));
    expect(screen.getByLabelText(/HEX/)).toHaveValue('#252525');
    await waitFor(() => expect(useStore.getState().items[id].draft).toBeUndefined());
    expect(screen.getByText('Unlock')).toBeVisible();
  });
  it('creates a project from a preset via the entry dialog', async () => {
    history.replaceState(null, '', '/');
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: /^Playful/ }));
    const dialog = screen.getByRole('dialog');
    fireEvent.change(within(dialog).getByLabelText(/Project name/), {
      target: { value: 'Example' },
    });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Create project' }));
    expect(await screen.findByRole('heading', { name: 'Example' })).toBeVisible();
    expect(screen.getByText('5px grid · 22px radius')).toBeVisible();
  });
  it('orients new visitors with a live preview, complete navigation and all presets', async () => {
    history.replaceState(null, '', '/');
    render(<App />);

    expect(screen.getByRole('navigation', { name: 'Main navigation' })).toBeVisible();
    expect(screen.getByRole('heading', { name: 'From foundations to handoff' })).toBeVisible();
    expect(screen.getByRole('heading', { name: 'Make a system you can use' })).toBeVisible();
    expect(document.querySelectorAll('#presets button.poster')).toHaveLength(5);
    expect(screen.getByText(/Memory only. Download a backup before leaving/)).toBeVisible();
    expect(screen.getByText(/Clearing browser site data can remove local projects/)).toBeVisible();

    await choose('Sample screen', 'Dashboard');
    expect(await screen.findByText('Workspace insights')).toBeVisible();
    fireEvent.click(screen.getByRole('button', { name: 'Dark' }));
    expect(screen.getByRole('button', { name: 'Dark' })).toHaveAttribute('aria-pressed', 'true');
  });
  it('labels the neutral baseline honestly and carries a preview preset into setup', () => {
    history.replaceState(null, '', '/');
    render(<App />);

    fireEvent.click(screen.getByRole('button', { name: 'Create project' }));
    const dialog = screen.getByRole('dialog');
    expect(within(dialog).getByRole('combobox', { name: 'Starting point' })).toHaveTextContent(
      'Neutral',
    );
    expect(within(dialog).getByText(/muted neutral colors/)).toBeVisible();
    fireEvent.click(within(dialog).getByRole('button', { name: 'Close' }));

    fireEvent.click(screen.getByRole('button', { name: /Use this preset/ }));
    expect(screen.getByRole('dialog')).toBeVisible();
    expect(screen.getByRole('combobox', { name: 'Starting point' })).toHaveTextContent('Studio');
  });
  it('keeps the neutral starter distinct from the Minimal preset', () => {
    const neutral = neutralSeed();
    const minimal = seed('Minimal');

    expect(neutral.colors.palette[0].value).not.toBe(minimal.colors.palette[0].value);
    expect(neutral.layout.radius).not.toBe(minimal.layout.radius);
    expect(neutral.motion.duration).not.toBe(minimal.motion.duration);
  });
  it('shows the recent project name and opens the mobile section menu', () => {
    createProject('Visitor project', seed());
    history.replaceState(null, '', '/');
    render(<App />);

    expect(screen.getByRole('button', { name: 'Resume project Visitor project' })).toBeVisible();
    const toggle = screen.getByRole('button', { name: 'Open navigation' });
    fireEvent.click(toggle);
    expect(toggle).toHaveAttribute('aria-expanded', 'true');

    const menu = screen.getByRole('navigation', { name: 'Page sections' });
    fireEvent.click(within(menu).getByRole('button', { name: 'My projects' }));
    expect(screen.getByRole('heading', { name: 'Project library' })).toBeVisible();
    expect(location.pathname).toBe('/projects');
  });
  it.each(templates)('renders %s in both modes', (template) => {
    for (const theme of ['light', 'dark'] as const) {
      const view = render(<Scene t={seed()} theme={theme} template={template} width={375} />);
      expect(view.getAllByText(/Orbit/)[0]).toBeVisible();
      view.unmount();
    }
  });
  it('renders the component catalog and toggles a switch', () => {
    const t = seed();
    render(
      <Surface t={t} theme="dark">
        {components.map((kind) => (
          <Example t={t} theme="dark" key={kind} kind={kind} />
        ))}
      </Surface>,
    );
    const toggle = screen.getByRole('switch');
    fireEvent.click(toggle);
    expect(toggle).toBeChecked();
  });
  it('restores a project through file selection, resolves names and preserves the original', async () => {
    history.replaceState(null, '', '/');
    const id = createProject('Imported', seed());
    render(<App />);
    fireEvent.click(screen.getByText('Browse projects'));
    const field = screen.getByLabelText('Import backup');
    const upload = (text: string) =>
      fireEvent.change(field, { target: { files: [new File([text], 'backup.json')] } });
    upload('{}');
    expect(await screen.findByText(/Invalid backup/)).toBeVisible();
    upload(
      JSON.stringify({ name: 'Imported', tokens: seed('Enterprise'), version: 1, theme: 'dark' }),
    );
    expect(await screen.findByRole('heading', { name: 'Imported (2)' })).toBeVisible();
    expect(useStore.getState().items[id].project.tokens).toEqual(seed());
    expect(await screen.findByRole('button', { name: 'dark' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
  });
  it('exercises DNA, motion, layout, component overrides and the inspector', async () => {
    const id = createProject('Panels', seed());
    history.replaceState(null, '', '/project/' + id + '/dna');
    render(<App />);
    const click = async (name: string) =>
      fireEvent.click(await screen.findByRole('button', { name }));
    await click('Generate color alternative');
    await click('Use generated tokens');
    await click('Motion');
    fireEvent.click(await screen.findByLabelText('Use spring'));
    expect(await screen.findByText(/Stiffness/)).toBeVisible();
    await click('Replay both');
    await click('Layout');
    await choose('Display', 'flex');
    expect(screen.getByLabelText('Wrap items')).toBeChecked();
    await click('Components');
    await choose('Density', 'Compact');
    await click('UX Inspector');
    await waitFor(() => expect(screen.getByText(/Contrast ·/)).toBeVisible());
    await waitFor(() => {
      const session = useStore.getState().items[id];
      expect(session.draft).toBeUndefined();
      expect(session.project.tokens.layout.mode).toBe('flex');
      expect(session.project.tokens.components.Button?.density).toBe('Compact');
    });
    expect(useStore.getState().items[id].project.tokens.components.Button?.density).toBe('Compact');
    expect(useStore.getState().items[id].project.tokens.layout.mode).toBe('flex');
  }, 15000);
  it('duplicates a project and confirms removal of only the copy in memory', async () => {
    const id = createProject('Lifecycle', seed());
    history.replaceState(null, '', '/?projects');
    const view = render(<App />);
    const original = screen
      .getByRole('button', { name: 'Lifecycle' })
      .closest<HTMLDivElement>('.record')!;
    fireEvent.keyDown(
      within(original).getByRole('button', { name: 'More actions for Lifecycle' }),
      {
        key: 'ArrowDown',
        code: 'ArrowDown',
      },
    );
    fireEvent.click(await screen.findByRole('menuitem', { name: 'Duplicate' }));
    await screen.findByRole('heading', { name: 'Overview' });
    view.unmount();
    history.replaceState(null, '', '/?projects');
    render(<App />);
    const copy = () =>
      screen.getByRole('button', { name: 'Lifecycle copy' }).closest<HTMLDivElement>('.record')!;
    fireEvent.keyDown(
      within(copy()).getByRole('button', { name: 'More actions for Lifecycle copy' }),
      { key: 'ArrowDown', code: 'ArrowDown' },
    );
    fireEvent.click(await screen.findByRole('menuitem', { name: 'Delete project' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Cancel' }));
    expect(screen.getByRole('button', { name: 'Lifecycle copy' })).toBeVisible();
    fireEvent.keyDown(
      within(copy()).getByRole('button', { name: 'More actions for Lifecycle copy' }),
      { key: 'ArrowDown', code: 'ArrowDown' },
    );
    fireEvent.click(await screen.findByRole('menuitem', { name: 'Delete project' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Delete project' }));
    await waitFor(() => expect(screen.queryByText('Lifecycle copy')).toBeNull());
    expect(useStore.getState().items[id].project.name).toBe('Lifecycle');
  }, 15000);
  it('carries template selection into the scan target and supports expanded preview', async () => {
    const id = createProject('Preview', seed());
    history.replaceState(null, '', '/project/' + id + '/preview');
    render(<App />);
    await choose('Other screens', 'LMS');
    fireEvent.click(screen.getByText('Mobile'));
    fireEvent.click(screen.getByText('Expand'));
    expect(screen.getByRole('dialog', { name: 'Expanded preview' })).toBeVisible();
    fireEvent.click(screen.getByText('Exit'));
    fireEvent.click(screen.getByText('Inspect'));
    expect(await screen.findByRole('combobox', { name: 'Audit target' })).toHaveTextContent('LMS');
    expect(screen.getByText('Next lesson')).toBeVisible();
  });
  it('allows recovery when the clipboard rejects a copy', async () => {
    vi.stubGlobal('navigator', {
      clipboard: { writeText: vi.fn().mockRejectedValue(new Error()) },
    });
    try {
      const { copy } = await import('./store');
      await copy('test');
      expect(useStore.getState().message).toMatch(/blocked/);
    } finally {
      vi.unstubAllGlobals();
    }
  });
});
