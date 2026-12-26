import { useState } from 'react';
import { changes, schema, type Tokens } from './model';
import { updateProject, notify } from './store';
import type { StudioProps } from './ui';

export default function History({ project: p, t, edit, go }: StudioProps) {
  const [name, set] = useState('');
  const [selected, pick] = useState(0);
  const version = p.snapshots.find((s) => s.at === selected);
  function capture() {
    if (!schema.safeParse(t).success) return notify('Fix invalid draft values before capturing.');
    const at = Date.now();
    updateProject(p.id, { snapshots: [{ at, name: name.trim(), tokens: t }, ...p.snapshots] });
    set('');
    pick(at);
  }
  const diff = (tokens: Tokens) => changes(tokens, t).join(', ') || 'Identical tokens';
  return (
    <div className="stack">
      <section className="panel stack">
        <h2>Capture this revision</h2>
        <p>
          A snapshot includes the current token changes. Restoring a snapshot saves it
          automatically. Up to 12 named snapshots per project.
        </p>
        <div className="row">
          <label>
            Version name
            <input
              maxLength={48}
              placeholder="Before typography review"
              value={name}
              onChange={(e) => set(e.target.value)}
            />
          </label>
          <button
            className="button-primary"
            disabled={!name.trim() || p.snapshots.length >= 12}
            onClick={capture}
          >
            Capture snapshot
          </button>
        </div>
        <p>Compared to applied · {diff(p.tokens)}</p>
      </section>
      {!p.snapshots.length && <p>No snapshots yet. Capture one before trying a new direction.</p>}
      {p.snapshots.map((v) => (
        <section className="panel stack" key={v.at}>
          <div className="row spread">
            <h3>{v.name}</h3>
            <small>{new Date(v.at).toLocaleString()}</small>
          </div>
          <p>Changed groups · {diff(v.tokens)}</p>
          <div className="row">
            <button
              onClick={() => {
                go('preview?revision=' + v.at);
              }}
            >
              Compare pages
            </button>
            <button onClick={() => pick(v.at)} aria-expanded={selected === v.at}>
              Review version
            </button>
          </div>
          {version === v && (
            <>
              <pre tabIndex={0}>
                {JSON.stringify(
                  Object.fromEntries(
                    changes(v.tokens, t).map((k) => [k, { snapshot: v.tokens[k], current: t[k] }]),
                  ),
                  null,
                  2,
                )}
              </pre>
              <div className="row">
                <button
                  disabled={t !== p.tokens}
                  onClick={() => {
                    edit({ ...v.tokens, recipes: v.tokens.recipes });
                    notify('Snapshot restored and saving automatically.', 'success');
                  }}
                >
                  Restore snapshot
                </button>
                <button onClick={() => pick(0)}>Close review</button>
                <button
                  className="danger"
                  onClick={() => {
                    if (
                      window.confirm(
                        'Remove this snapshot? The current project will stay unchanged.',
                      )
                    )
                      updateProject(p.id, { snapshots: p.snapshots.filter((x) => x.at !== v.at) });
                  }}
                >
                  Remove snapshot
                </button>
              </div>
              {t !== p.tokens && (
                <small>Apply or discard the existing draft before restoring.</small>
              )}
            </>
          )}
        </section>
      ))}
    </div>
  );
}
