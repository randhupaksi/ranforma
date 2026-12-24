import { useState } from 'react';
import { categories, formats, generate, type Format, type Category } from './generate';
import { Check, CopyButton, Select, Split, type StudioProps } from './ui';
import { schema } from './model';
import { importColors } from './exchange';
import { download } from './store';
const help = {
  'DTCG 2025.10':
    'JSON subset with grouped sRGB colors and aliases, spacing, radius, type sizes and duration. Component settings are excluded.',
  CSS: 'Load the stylesheet and use var(--primary). Set data-theme on the root.',
  'Tailwind v4':
    'Compile with Tailwind v4. Use bg-primary, font-rf-heading and spacing utilities like p-rf-2 when included.',
  JSON: 'Read tokens as data. Resolve role IDs against the palette. Numeric dimensions use px, timings use ms and line heights are unitless.',
  SCSS: 'Load with @use and reference the selected theme prefix, e.g. tokens.$light-primary.',
  'shadcn/ui':
    'Merge the mapped CSS variables into your theme. Keep existing variables for unmapped roles like charts and sidebar.',
  MUI: 'Use the selected named export with ThemeProvider. Maps palette, base font, h1, spacing and radius when selected.',
  'Chakra UI':
    'Use a named system as the ChakraProvider value (v3). Maps semantic colors as tokens, fonts, spacing and radius.',
};
export default function Export({ t, edit }: StudioProps) {
  const [format, set] = useState<Format>('CSS');
  const [scope, select] = useState<Category[]>([...categories]);
  const [mode, choose] = useState<'Both' | 'light' | 'dark'>('Both');
  const [message, status] = useState('');
  const [incoming, stage] = useState<typeof t.colors>();
  const dtcg = format === 'DTCG 2025.10';
  const content = generate(t, format, scope, mode === 'Both' ? ['light', 'dark'] : [mode]);
  const name =
    'ranforma-' +
    format.toLowerCase().replace(/[^a-z0-9]+/g, '-') +
    '.' +
    (dtcg || format === 'JSON'
      ? 'json'
      : format === 'SCSS'
        ? 'scss'
        : ['MUI', 'Chakra UI'].includes(format)
          ? 'js'
          : 'css');
  const complete = schema.safeParse(t).success;
  const valid =
    scope.length > 0 &&
    (!dtcg || scope.some((x) => x !== 'components')) &&
    (scope.length !== 1 || scope[0] !== 'components' || Object.keys(t.components).length > 0);
  return (
    <Split
      controls={
        <>
          <Select label="Format" value={format} options={formats} set={set} />
          <Select label="Themes" value={mode} options={['Both', 'light', 'dark']} set={choose} />
          <h3>Token groups</h3>
          {categories
            .filter((k) => !dtcg || k !== 'components')
            .map((k) => (
              <Check
                key={k}
                label={
                  k === 'components'
                    ? 'Component overrides (' + Object.keys(t.components).length + ')'
                    : k
                }
                value={scope.includes(k)}
                set={(on) => select(on ? [...scope, k] : scope.filter((v) => v !== k))}
              />
            ))}
          <p>{help[format]}</p>
          {dtcg && (
            <details>
              <summary>Import DTCG colors</summary>
              <p>
                Choose a RanForma DTCG palette with one or both complete themes. A single theme
                fills both. The gradient resets to primary and accent. Other groups are left
                unchanged.
              </p>
              <label>
                Token file
                <input
                  type="file"
                  accept=".json"
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    e.target.value = '';
                    stage(undefined);
                    status('');
                    if (!file) return;
                    try {
                      if (file.size > 512 * 1024) throw Error();
                      stage(importColors(JSON.parse(await file.text()), t.colors));
                    } catch {
                      status(
                        'Unsupported palette. Use grouped sRGB colors, direct aliases and complete role mappings under 512 KiB.',
                      );
                    }
                  }}
                />
              </label>
              {message && <p role="alert">{message}</p>}
              {incoming && (
                <>
                  <div className="row">
                    {incoming.palette.map((c) => (
                      <span
                        key={c.id}
                        className="chip"
                        style={{ background: c.value }}
                        title={c.name}
                      />
                    ))}
                  </div>
                  <button
                    onClick={() => {
                      edit({ colors: incoming });
                      stage(undefined);
                    }}
                  >
                    Replace draft colors ({incoming.palette.length})
                  </button>
                </>
              )}
            </details>
          )}
          <small>
            Exports the current preview, including drafts. For a restorable file, apply changes and
            choose Backup.
          </small>
          <small>
            Component settings are data, not generated widgets. References to omitted groups require
            those tokens in your app. CSS timing is a fallback for spring physics. Framework
            mappings are partial. Check your installed version and use JSON for full settings.
          </small>
        </>
      }
    >
      {!complete ? (
        <p role="alert">Fix the tablet and desktop breakpoints in Layout before exporting.</p>
      ) : valid ? (
        <>
          <div className="row spread">
            <strong>{name}</strong>
            <div className="row">
              <CopyButton value={content} />
              <button className="black" onClick={() => download(name, content)}>
                Download
              </button>
            </div>
          </div>
          <pre tabIndex={0}>{content}</pre>
          {scope.includes('colors') && (
            <details className="panel">
              <summary>Integration example · {format}</summary>
              <pre tabIndex={0}>
                {
                  {
                    CSS: '.action { background: var(--primary); color: var(--on-primary); }',
                    'Tailwind v4': '<button class="bg-primary text-on-primary">Continue</button>',
                    'shadcn/ui':
                      '.action { background: var(--primary); color: var(--primary-foreground); }',
                    SCSS:
                      '@use "./ranforma-scss" as rf;\n.action { background: rf.$' +
                      (mode === 'dark' ? 'dark' : 'light') +
                      '-primary; }',
                    JSON:
                      'const id = tokens.colors.' +
                      (mode === 'dark' ? 'dark' : 'light') +
                      '.primary;\nconst primary = tokens.colors.palette.find(p => p.id === id).value;',
                    MUI:
                      'import { ThemeProvider } from "@mui/material/styles";\nimport { ' +
                      (mode === 'dark' ? 'dark' : 'light') +
                      ' as theme } from "./' +
                      name +
                      '";\n<ThemeProvider theme={theme}><App /></ThemeProvider>',
                    'Chakra UI':
                      'import { ChakraProvider } from "@chakra-ui/react";\nimport { ' +
                      (mode === 'dark' ? 'dark' : 'light') +
                      ' as system } from "./' +
                      name +
                      '";\n<ChakraProvider value={system}><App /></ChakraProvider>',
                    'DTCG 2025.10':
                      '// Resolve the palette path supplied in this alias\nconst path = tokens.' +
                      (mode === 'dark' ? 'dark' : 'light') +
                      '.primary.$value;',
                  }[format]
                }
              </pre>
            </details>
          )}
        </>
      ) : (
        <p>Select at least one group with values.</p>
      )}
    </Split>
  );
}
