import { create } from 'zustand';
import Dexie, { type Table } from 'dexie';
import {
  projectSchema,
  migrateProject,
  schema,
  type Project,
  type Tokens,
  type Theme,
} from './model';

interface Session {
  project: Project;
  past: Tokens[];
  future: Tokens[];
  draft?: Tokens;
  recovery?: Tokens;
  preview?: Project['page'];
  status: string;
}
type Favorite = { id: string; name: string; colors: Tokens['colors'] };
type State = {
  ready: boolean;
  unavailable: boolean;
  items: Record<string, Session>;
  favorites: Favorite[];
  message: string;
};
export const useStore = create<State>(() => ({
  ready: false,
  unavailable: false,
  items: {},
  favorites: [],
  message: '',
}));
const db = new Dexie('ranforma');
if (import.meta.hot) import.meta.hot.dispose(() => db.close());
db.version(1).stores({ projects: 'id', favorites: 'id' });
const projects: Table<Project, string> = db.table('projects');
const favorites: Table<Favorite, string> = db.table('favorites');
let timer: ReturnType<typeof setTimeout>;
export function notify(message: string) {
  clearTimeout(timer);
  useStore.setState({ message });
  timer = setTimeout(() => useStore.setState({ message: '' }), 4000);
}
const fresh = (project: Project): Session => ({
  project,
  past: [],
  future: [],
  status: 'Saved locally',
});
const revisions = new Map<string, number>();
let started = false;
export async function initialize() {
  if (started) return;
  started = true;
  try {
    const [rows, stars] = await Promise.all([projects.toArray(), favorites.toArray()]);
    const items: State['items'] = {};
    let invalid = 0;
    for (const row of rows) {
      let parsed;
      try {
        parsed = migrateProject(row);
      } catch {
        invalid++;
        continue;
      }
      if (/^[a-f0-9-]{36}$/.test(row.id) && Number.isSafeInteger(row.updated)) {
        items[row.id] = fresh({ ...row, ...parsed });
        revisions.set(row.id, row.updated);
        try {
          const cached = sessionStorage.getItem('rf-draft:' + row.id);
          if (cached) {
            const draft = schema.safeParse(JSON.parse(cached));
            if (draft.success) items[row.id].recovery = draft.data;
          }
        } catch {
          /* session storage is optional */
        }
      } else invalid++;
    }
    useStore.setState({
      items,
      favorites: stars.filter(
        (s) =>
          typeof s.name === 'string' &&
          typeof s.id === 'string' &&
          schema.shape.colors.safeParse(s.colors).success,
      ),
    });
    if (invalid) notify('Some local projects could not be read. Their stored data was preserved.');
  } catch {
    useStore.setState({ unavailable: true });
  } finally {
    useStore.setState({ ready: true });
  }
}
const get = (id: string) => useStore.getState().items[id];
function put(id: string, session: Session) {
  useStore.setState((state) => ({ items: { ...state.items, [id]: session } }));
}
let pending = Promise.resolve();
function save(session: Session) {
  const project = {
    ...session.project,
    updated: Math.max(Date.now(), session.project.updated + 1),
  };
  const { id } = project;
  put(id, { ...session, project, status: 'Saving…' });
  pending = pending.then(async () => {
    let status = 'Saved locally';
    try {
      await db.transaction('rw', projects, async () => {
        const previous = await projects.get(id);
        if (previous?.updated !== revisions.get(id)) {
          status = 'Changed elsewhere · Back up and reload';
          return;
        }
        await projects.put(project);
      });
      if (status === 'Saved locally') revisions.set(id, project.updated);
    } catch {
      status = 'Save failed · Retry';
    }
    if (get(id)?.project === project) {
      put(id, { ...get(id), status });
      if (status === 'Saved locally' && !get(id).draft && !get(id).recovery) cacheDraft(id);
    }
  });
}
export const retry = (id: string) => save(get(id));
export function unique(name: string, id?: string) {
  const names = Object.values(useStore.getState().items)
    .filter((s) => s.project.id !== id)
    .map((s) => s.project.name.toLowerCase());
  const base = name.trim().slice(0, 64) || 'Untitled';
  let result = base;
  for (let i = 2; names.includes(result.toLowerCase()); i++)
    result = base.slice(0, 55) + ' (' + i + ')';
  return result;
}
export function createProject(
  name: string,
  tokens: Tokens,
  theme: Theme = 'light',
  source?: Partial<Project>,
) {
  const id = crypto.randomUUID();
  const project = {
    ...projectSchema.parse({ ...source, name: unique(name), version: 2, tokens, theme }),
    id,
    updated: Date.now(),
  };
  save(fresh(project));
  return id;
}
export function rename(id: string, name: string) {
  const s = get(id);
  save({ ...s, project: { ...s.project, name: unique(name, id) } });
}
export function setTheme(id: string, theme: Theme) {
  const s = get(id);
  save({ ...s, project: { ...s.project, theme } });
}
export function previewPage(id: string, page: Project['page']) {
  const s = get(id);
  put(id, { ...s, preview: page });
}
type Extras = Pick<Project, 'starred' | 'page' | 'snapshots' | 'brands' | 'motions' | 'reports'>;
export function updateProject(id: string, patch: Partial<Extras>) {
  const s = get(id);
  if (!s) return;
  const project = { ...s.project, ...patch };
  if (!projectSchema.safeParse(project).success)
    return notify('Check the project settings and limits.');
  save({ ...s, project });
}
function cacheDraft(id: string, draft?: Tokens) {
  try {
    if (draft) sessionStorage.setItem('rf-draft:' + id, JSON.stringify(draft));
    else sessionStorage.removeItem('rf-draft:' + id);
  } catch {
    if (draft) notify('Draft recovery unavailable. Apply and back up before leaving.');
  }
}
export function recover(id: string, restore: boolean) {
  const s = get(id);
  if (!s.recovery) return;
  if (!restore) cacheDraft(id);
  put(id, { ...s, recovery: undefined, draft: restore ? s.recovery : undefined });
}
export function stage(id: string, patch?: Partial<Tokens>) {
  const s = get(id);
  if (s.recovery) return notify('Restore or dismiss the recovered draft first.');
  const draft = patch ? { ...(s.draft ?? s.project.tokens), ...patch } : undefined;
  put(id, { ...s, draft });
  if (!draft || schema.safeParse(draft).success) cacheDraft(id, draft);
}
export function commit(id: string, action: 'past' | 'future' | 'apply') {
  const s = get(id);
  const tokens = action === 'apply' ? s.draft : s[action].at(-1);
  if (!tokens || !schema.safeParse(tokens).success)
    return notify('Check breakpoints, column placement and color references.');
  const current = s.project.tokens;
  save({
    ...s,
    project: { ...s.project, tokens },
    draft: undefined,
    past: action === 'past' ? s.past.slice(0, -1) : [...s.past.slice(-49), current],
    future:
      action === 'future' ? s.future.slice(0, -1) : action === 'past' ? [...s.future, current] : [],
  });
  notify(
    action === 'apply'
      ? 'Changes applied'
      : action === 'past'
        ? 'Change undone'
        : 'Change restored',
  );
}
export async function removeProject(id: string) {
  await pending;
  try {
    if (!useStore.getState().unavailable)
      await db.transaction('rw', projects, async () => {
        const stored = await projects.get(id);
        if (stored?.updated !== revisions.get(id)) throw Error('Project changed');
        await projects.delete(id);
      });
    revisions.delete(id);
    cacheDraft(id);
    const items = { ...useStore.getState().items };
    delete items[id];
    useStore.setState({ items });
    notify('Project deleted');
  } catch {
    notify('Could not delete this version. Check storage or reload after backing up.');
  }
}
export async function favorite(name: string, colors: Tokens['colors'], remove?: string) {
  const item = { id: crypto.randomUUID(), name, colors };
  try {
    if (remove) await favorites.delete(remove);
    else await favorites.put(item);
    useStore.setState((s) => ({
      favorites: remove ? s.favorites.filter((f) => f.id !== remove) : [item, ...s.favorites],
    }));
    notify(remove ? 'Favorite removed' : 'Palette saved in favorites');
  } catch {
    notify('Storage unavailable. Could not update favorites.');
  }
}
export async function readBackup(file: File) {
  if (file.size > 8 * 1024 * 1024) throw Error('Choose a project backup up to 8 MiB.');
  try {
    return migrateProject(JSON.parse(await file.text()));
  } catch {
    throw Error('Invalid backup. Choose a RanForma v1 or v2 project JSON file.');
  }
}
export function download(name: string, content: string) {
  try {
    const url = URL.createObjectURL(
      new Blob([content], {
        type: name.endsWith('json') ? 'application/json' : 'text/plain;charset=utf-8',
      }),
    );
    const link = document.createElement('a');
    link.download = name;
    link.href = url;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
    notify('Download requested');
  } catch {
    notify('Download unavailable. Try copying the contents.');
  }
}
export const backup = (p: Project) =>
  download('ranforma-' + p.id.slice(0, 8) + '.json', JSON.stringify(projectSchema.parse(p)));
export async function copy(value: string) {
  try {
    await navigator.clipboard.writeText(value);
    notify('Copied to clipboard');
  } catch {
    notify('Copy blocked. Check clipboard permission.');
  }
}
