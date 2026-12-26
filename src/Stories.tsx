import { useState, type CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ArrowLeft, ArrowUpRight } from 'lucide-react';
import { contrast, designs, ink, presets, variants, type Preset, type Template } from './model';

const chapters = [
  [
    'Choose',
    'Begin with a preset.',
    'Choose Studio when creating a project. Its orange primary color appears on the main action, while the blue accent marks supporting details.',
  ],
  [
    'Remix',
    'Change one role.',
    'In Overview, open primary and enter #2449ca. Choose Use color, then change onPrimary to #ffffff for readable text on blue.',
  ],
  [
    'Preview',
    'Take it down to mobile.',
    'Open Live preview, choose Landing page and set the width to Mobile. Inspect the headline wrap and check that the action still fits.',
  ],
  [
    'Export',
    'Bring the color into CSS.',
    'In Developer export select CSS and include colors. Load the exported stylesheet, then reference its variables in your button rule.',
  ],
];
export function Walkthrough({ start, ready }: { start: () => void; ready: boolean }) {
  const [step, go] = useState(0);
  const [orange, blue] = designs.Studio;
  const color = step ? blue : orange;
  return (
    <>
      <section className="tour">
        <div className="tour-title">
          <span className="eyebrow">How it works / Interactive tour</span>
          <h1 tabIndex={-1}>
            Make it <em>yours.</em>
          </h1>
          <p>Follow a single button from a Studio preset to a working CSS rule.</p>
        </div>
        <div className="film" style={{ '--paint': color } as CSSProperties}>
          <div className="film-art" aria-hidden="true">
            <div className="orbit-print">
              {Array.from({ length: 18 }, (_, i) => (
                <i key={i} style={{ transform: 'rotate(' + i * 10 + 'deg)' }} />
              ))}
            </div>
            {step === 3 ? (
              <pre>
                {'.launch {\n  background: var(--primary);\n  color: var(--on-primary);\n}'}
              </pre>
            ) : (
              <div className={'flyer frame-' + step}>
                <b>◒ Orbit</b>
                <strong>
                  Ready for
                  <br />
                  takeoff.
                </strong>
                <span style={{ color: ink(color) }}>
                  Get started <ArrowUpRight />
                </span>
              </div>
            )}
            {step === 1 && (
              <div className="paint-card">
                <i />
                {blue}
              </div>
            )}
            {step === 2 && <code className="paint-card">375 px</code>}
          </div>
          <div className="film-copy">
            <div aria-live="polite">
              <span className="eyebrow">
                0{step + 1} / 04 · {chapters[step][0]}
              </span>
              <h2>{chapters[step][1]}</h2>
              <p>{chapters[step][2]}</p>
            </div>
            <div className="row">
              <button aria-label="Previous step" disabled={!step} onClick={() => go(step - 1)}>
                <ArrowLeft />
              </button>
              {step < 3 ? (
                <button className="button-primary" onClick={() => go(step + 1)}>
                  {chapters[step + 1][0]} <ArrowRight />
                </button>
              ) : (
                <button className="button-primary" disabled={!ready} onClick={start}>
                  Start with Studio <ArrowRight />
                </button>
              )}
            </div>
          </div>
        </div>
        <div role="group" aria-label="Tour chapters" className="reel">
          {chapters.map(([title], i) => (
            <button key={title} aria-pressed={step === i} onClick={() => go(i)}>
              <small>0{i + 1}</small>
              {title}
            </button>
          ))}
        </div>
      </section>
      <ContrastLab />
      <section className="press">
        <div>
          <p className="eyebrow">Before handoff</p>
          <h2>
            Keep a version.
            <br />
            Then experiment.
          </h2>
        </div>
        <div>
          <p>
            In Versions, capture a snapshot called “Launch blue”. Try another palette, then use
            Compare pages to see both versions in the same layout.
          </p>
          <button disabled={!ready} onClick={start}>
            Try it in Studio <ArrowRight />
          </button>
        </div>
      </section>
      <Questions
        title="When something looks off"
        entries={[
          [
            'Why did only the light theme change?',
            'Roles are assigned per theme. Switch to dark in the workspace and edit its primary role separately.',
          ],
          [
            'Why does my page look different on a phone?',
            'The layout switches at your project breakpoints. Compare Mobile and Tablet in Live preview, then adjust the grid in Layout.',
          ],
          [
            'The scan is clear. Am I done?',
            'Try keyboard navigation and zoom, read the text at smaller widths and check real content. Automated checks cover only part of accessibility.',
          ],
        ]}
      />
    </>
  );
}
function ContrastLab() {
  const [bg, set] = useState<string>(designs.Studio[1]);
  const [light, flip] = useState(true);
  const fg = light ? '#ffffff' : '#19191d';
  const ratio = contrast(bg, fg);
  return (
    <section className="lab">
      <div>
        <span className="eyebrow">Try it here / Contrast</span>
        <h2>Can you read it?</h2>
        <p>
          Change the background and switch the text color. Aim for at least 4.5 to 1 for regular
          text.
        </p>
        <div className="row">
          <label>
            Background
            <input type="color" value={bg} onChange={(e) => set(e.target.value)} />
          </label>
          <button onClick={() => flip(!light)}>Use {light ? 'dark' : 'white'} text</button>
        </div>
      </div>
      <div style={{ background: bg, color: fg }} aria-live="polite">
        <strong>{ratio.toFixed(2)}∶1</strong>
        <span>
          {ratio >= 4.5 ? 'Meets the target' : 'Below the target'} · {bg}
        </span>
      </div>
    </section>
  );
}
function Questions({ title, entries }: { title: string; entries: string[][] }) {
  return (
    <section className="answers">
      <h2>{title}</h2>
      <div>
        {entries.map(([q, a]) => (
          <details key={q}>
            <summary>{q}</summary>
            <p>{a}</p>
          </details>
        ))}
      </div>
    </section>
  );
}
export function People() {
  return (
    <section className="people">
      <p className="eyebrow">Two perspectives / One button</p>
      <h2>What does “primary” mean?</h2>
      <div>
        <article>
          <h3>For the designer</h3>
          <p>
            Give the most important action a recognizable color. Check it against its background in
            both themes.
          </p>
          <span>
            Join the list <ArrowRight />
          </span>
        </article>
        <article>
          <h3>For the developer</h3>
          <p>
            Reference the role in CSS. When its value changes, the same rule picks up the next
            palette.
          </p>
          <code>background: var(--primary);</code>
        </article>
      </div>
    </section>
  );
}
export function DataGuide() {
  return (
    <>
      <section className="ledger">
        <p className="eyebrow">Project ownership</p>
        <h2>What gets saved, where?</h2>
        {[
          ['Autosave', 'In this browser', 'Keeps the current project as you edit.'],
          [
            'Snapshot',
            'Inside the project',
            'Records a named set of tokens to compare or restore.',
          ],
          ['Backup', 'A file you keep', 'Import the file to open a separate, editable project.'],
          ['Export', 'In your codebase', 'Use selected values in an app or design tool.'],
        ].map(([name, where, what], i) => (
          <div key={name}>
            <code>0{i + 1}</code>
            <h3>{name}</h3>
            <strong>{where}</strong>
            <p>{what}</p>
          </div>
        ))}
      </section>
      <section className="press">
        <div>
          <span className="eyebrow">Moving to another device</span>
          <h2>Take your work with you.</h2>
        </div>
        <div>
          <p>
            Open My projects, choose More and download a backup. On the other device, open RanForma
            and choose Import backup. Check the new copy before clearing the original browser.
          </p>
          <Link to="/projects">
            Open My projects <ArrowRight />
          </Link>
        </div>
      </section>
      <Questions
        title="Good to know"
        entries={[
          [
            'Can I explore without creating an account?',
            'Yes. Try the public preview or start a local project directly.',
          ],
          [
            'Does a teammate see my edits?',
            'Projects do not sync between browsers. Share a backup for editing or an export for implementation.',
          ],
          [
            'What happens in a private window?',
            'Your browser may remove local projects when the private session ends. Download a backup before closing it.',
          ],
          [
            'How does Design DNA generate variations?',
            'It applies rules to your design tokens in the browser. Lock groups you want to preserve before generating alternatives.',
          ],
        ]}
      />
    </>
  );
}
export function TypePrint() {
  const [size, scale] = useState(1.25);
  return (
    <section className="typeprint">
      <div>
        <p className="eyebrow">Typography / 16px base</p>
        <h2>Hear the difference in scale.</h2>
        <p>Keep the body size fixed and change the ratio between levels.</p>
        <div className="row">
          {[1.125, 1.25, 1.4].map((x) => (
            <button key={x} aria-pressed={size === x} onClick={() => scale(x)}>
              × {x}
            </button>
          ))}
        </div>
      </div>
      <div>
        {['Forma', 'Type study', 'Body copy'].map((s, i) => {
          const px = 16 * size ** (4 - 2 * i);
          return (
            <div key={s}>
              <span style={{ fontSize: px }}>{s}</span>
              <code>{px.toFixed(1)}px</code>
            </div>
          );
        })}
      </div>
    </section>
  );
}
export function PlatformExtras() {
  const [format, choose] = useState(0);
  const formats = [
    [
      'CSS',
      'Use roles in your stylesheet.',
      '.action {\n  color: var(--on-primary);\n  background: var(--primary);\n}',
    ],
    [
      'SCSS',
      'Reference a theme by name.',
      "@use 'tokens';\n.action {\n  background: tokens.$light-primary;\n}",
    ],
    [
      'JSON',
      'Read a palette value from the exported tokens.',
      'const first = tokens.colors.palette[0];\nconsole.log(first.value);',
    ],
  ];
  return (
    <>
      <TypePrint />
      <section className="press">
        <div>
          <p className="eyebrow">UX Inspector</p>
          <h2>Read the page at 375px.</h2>
        </div>
        <div>
          <p>
            Try a dense dashboard in the mobile preview. Look for clipped labels, crowded actions
            and chart values that depend on color alone. In a project, run a scan and compare the
            report after your next edit.
          </p>
          <Link to="/preview">
            Try a layout <ArrowRight />
          </Link>
        </div>
      </section>
      <section className="outputs">
        <div>
          <span className="eyebrow">Developer export</span>
          <h2>From role to rule.</h2>
          <div className="row">
            {formats.map(([f], i) => (
              <button key={f} aria-pressed={i === format} onClick={() => choose(i)}>
                {f}
              </button>
            ))}
          </div>
          <p>{formats[format][1]}</p>
        </div>
        <pre>{formats[format][2]}</pre>
      </section>
    </>
  );
}
export function Gallery({ show }: { show: (target: Template, variant: string) => void }) {
  return (
    <section className="lookbook">
      <p className="eyebrow">Template collection</p>
      <h2>Six ways to frame a page.</h2>
      {(['Landing page', 'Dashboard'] as const).map((target, i) => (
        <div key={target}>
          <h3>{target}</h3>
          {variants[target].map((v, j) => (
            <button key={v} onClick={() => show(target, v)}>
              <span className={'mini print-' + (i * 3 + j)} aria-hidden="true">
                {i === 0
                  ? ['Aa', '✳', 'R.'][j]
                  : [1, 2, 3, 4, 5].map((k) => (
                      <i key={k} style={{ height: 20 + ((k * (j + 2) * 13) % 70) + '%' }} />
                    ))}
              </span>
              {v}
              <ArrowUpRight />
            </button>
          ))}
        </div>
      ))}
    </section>
  );
}
export function PreviewGuide({ pick }: { pick: (p: Preset) => void }) {
  return (
    <>
      <section className="ribbons">
        <h2>Same page, different voice.</h2>
        <p>Apply a preset to the sample above. Your screen, theme and width stay selected.</p>
        {presets.map((p) => (
          <button key={p} style={{ fontFamily: designs[p][3] }} onClick={() => pick(p)}>
            {p}
            <span>
              {designs[p].slice(0, 3).map((c) => (
                <i key={c} style={{ background: String(c) }} />
              ))}
            </span>
            <ArrowUpRight />
          </button>
        ))}
      </section>
      <Questions
        title="What to look for"
        entries={[
          [
            'Mobile · 375px',
            'Read the title aloud. Do the line breaks make sense? Check whether the main action fits without horizontal scrolling inside the sample.',
          ],
          [
            'Tablet · 768px',
            'Watch where the navigation wraps and which cards stack. Compare the same screen in both themes.',
          ],
          [
            'Desktop · 1280px',
            'Check the distance between a chart and its labels. Look for text that stretches too far across the screen.',
          ],
        ]}
      />
    </>
  );
}
