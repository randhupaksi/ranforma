import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { ArrowRight, ArrowUpRight, Menu, X, FolderOpen } from 'lucide-react';
import { Brand } from './Identity';
import { designs, presets, ink, type Preset } from './model';

import { pages, type Page } from './publicPages';
export function Marketing({
  page,
  ready,
  recent,
  start,
  children,
}: {
  page: Page;
  ready: boolean;
  recent?: string;
  start: () => void;
  children: ReactNode;
}) {
  const navigate = useNavigate();
  const { hash, key } = useLocation();
  const startLibrary = () => navigate('/projects');
  const [open, toggle] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const header = useRef<HTMLElement>(null);
  const body = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const original = document.title;
    document.title = pages[page] + ' · RanForma';
    const anchor = document.getElementById(hash.slice(1));
    if (anchor) anchor.scrollIntoView();
    else {
      document.documentElement.scrollTop = 0;
      body.current?.querySelector('h1')?.focus({ preventScroll: true });
    }
    return () => {
      document.title = original;
    };
  }, [page, hash, key]);
  useEffect(() => {
    if (!open) return;
    function outside(e: Event) {
      if (!header.current?.contains(e.target as Node)) toggle(false);
    }
    document.addEventListener('pointerdown', outside);
    document.addEventListener('focusin', outside);
    return () => {
      document.removeEventListener('pointerdown', outside);
      document.removeEventListener('focusin', outside);
    };
  }, [open]);
  const links = Object.entries(pages).map(([path, name]) => (
    <NavLink end key={path} to={path} onClick={() => toggle(false)}>
      {name}
    </NavLink>
  ));
  return (
    <>
      <header
        ref={header}
        className="top home-header"
        onKeyDown={(e) => {
          if (open && e.key === 'Escape') {
            toggle(false);
            trigger.current?.focus();
          }
        }}
      >
        <Brand />
        <nav className="home-nav" aria-label="Main navigation">
          {links}
        </nav>
        <button
          className="plain library-link"
          disabled={!ready}
          onClick={() => {
            toggle(false);
            startLibrary();
          }}
        >
          <FolderOpen /> My projects
        </button>
        <button
          className="button-primary home-header-action"
          disabled={!ready}
          aria-label={recent ? 'Resume project ' + recent : 'Create a new project'}
          title={recent ? 'Resume ' + recent : 'New project'}
          onClick={() => {
            toggle(false);
            start();
          }}
        >
          {recent ? 'Resume' : 'New project'} <ArrowUpRight />
        </button>
        <button
          ref={trigger}
          className="plain mobile-menu-toggle"
          aria-controls="mobile-home-navigation"
          aria-expanded={open}
          aria-label={open ? 'Close navigation' : 'Open navigation'}
          onClick={() => toggle(!open)}
        >
          {open ? <X /> : <Menu />}
        </button>
        <nav
          className="mobile-home-nav"
          id="mobile-home-navigation"
          hidden={!open}
          aria-label="Page sections"
        >
          {links}
          <button disabled={!ready} onClick={startLibrary}>
            My projects <FolderOpen />
          </button>
        </nav>
      </header>
      <div ref={body} className="publication">
        {children}
      </div>
      <footer className="home-footer">
        <Brand />
        <nav aria-label="Footer navigation">
          {links}
          <Link to="/projects">My projects</Link>
        </nav>
        <Link to="/about#local-first">Local data ↗</Link>
      </footer>
    </>
  );
}
export function Specimen({ onPick, ready }: { ready: boolean; onPick: (p: Preset) => void }) {
  const [choice, pick] = useState<Preset>('Studio');
  const [a, b, c, font, , radius, unit] = designs[choice];
  return (
    <figure className="specimen">
      <svg viewBox="0 0 600 440" aria-hidden="true">
        <defs>
          <pattern id="dots" width="16" height="16" patternUnits="userSpaceOnUse">
            <circle cx="1" cy="1" r="1" fill="currentColor" opacity=".23" />
          </pattern>
        </defs>
        <rect width="600" height="440" fill="url(#dots)" />
        <g transform="rotate(-12 300 220)">
          {Array.from({ length: 13 }, (_, i) => (
            <g key={i} transform={'translate(' + (94 + i * 11) + ' ' + (108 - i * 5) + ')'}>
              <rect
                width="280"
                height="286"
                rx={radius * 2}
                fill={i === 12 ? a : i > 6 ? b : c}
                stroke="var(--ink)"
                strokeWidth="1.6"
              />
              {i === 12 && (
                <g fill={ink(a)}>
                  <text x="18" y="37" fontFamily="monospace" fontSize="15">
                    RF / {choice.toUpperCase()}
                  </text>
                  <text
                    x="10"
                    y="210"
                    fontFamily={font}
                    fontWeight="bold"
                    fontSize="205"
                    letterSpacing="-18"
                  >
                    Aa
                  </text>
                  <path d="M20 235H260" stroke={ink(a)} />
                  <text x="20" y="265" fontFamily="monospace" fontSize="15">
                    {a.toUpperCase()} · {unit}px grid
                  </text>
                </g>
              )}
            </g>
          ))}
        </g>
        <g transform="translate(490 316)" fill={c} stroke="var(--ink)" strokeWidth="1.6">
          <polygon
            points={Array.from({ length: 32 }, (_, i) => {
              const r = i % 2 ? 55 : 83;
              return [r * Math.cos((i * Math.PI) / 16), r * Math.sin((i * Math.PI) / 16)].join(',');
            }).join(' ')}
          />
          <circle r="18" fill="var(--paper)" />
        </g>
      </svg>
      <figcaption className="row spread">
        <div className="row" aria-label="Try a preset" role="group">
          {presets.map((p) => (
            <button
              key={p}
              title={p}
              aria-label={'Show ' + p + ' style'}
              aria-pressed={choice === p}
              onClick={() => pick(p)}
            >
              <i style={{ background: designs[p][0] }} />
            </button>
          ))}
        </div>
        <button className="plain" disabled={!ready} onClick={() => onPick(choice)}>
          Use this preset <ArrowRight />
        </button>
      </figcaption>
    </figure>
  );
}
export function TokenStudy() {
  const [style, set] = useState<Preset>('Enterprise');
  const [primary, accent, , font, , radius] = designs[style];
  return (
    <section className="study">
      <div>
        <p className="eyebrow">Token explorer</p>
        <h1 tabIndex={-1}>
          One change.
          <br />
          <em>Every instance.</em>
        </h1>
        <p>
          Choose a preset. Follow its primary color from a named token to the controls that use it.
        </p>
        <div className="row">
          {presets.map((p) => (
            <button key={p} aria-pressed={style === p} onClick={() => set(p)}>
              {p}
            </button>
          ))}
        </div>
      </div>
      <figure>
        <div className="row spread">
          <code>color.primary</code>
          <code>{primary}</code>
        </div>
        <div className="token-rail" style={{ background: primary }} />
        <div className="ticket" style={{ borderRadius: radius, fontFamily: font }}>
          <span className="eyebrow">Example · Release 01</span>
          <strong>Brand guidelines</strong>
          <div className="row spread">
            <span style={{ background: primary, color: ink(primary), borderRadius: radius }}>
              Download PDF
            </span>
            <i style={{ borderColor: primary, borderRightColor: accent }} />
          </div>
        </div>
        <figcaption>
          {font} · {radius}px corner radius
        </figcaption>
      </figure>
    </section>
  );
}
export function About() {
  return (
    <section className="manifesto">
      <div className="imprint">
        <div>
          <p className="eyebrow">About RanForma</p>
          <h1 tabIndex={-1}>
            The design
            <br />
            behind the <em>UI.</em>
          </h1>
        </div>
        <svg viewBox="0 0 40 40" aria-hidden="true">
          {[6, 4, 2, 0].map((n, i) => (
            <path
              key={n}
              transform={'translate(' + n + ' ' + n + ')'}
              fill={['var(--accent)', 'var(--paper)', 'var(--ink)', 'var(--paper)'][i]}
              stroke="var(--ink)"
              strokeWidth=".25"
              fillRule="evenodd"
              d="M1 1h21c15 0 14 20 2 21l9 11H20L10 20v13H1z M10 10h12v4H10z"
            />
          ))}
        </svg>
      </div>
    </section>
  );
}
