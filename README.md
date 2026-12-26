# RanForma

RanForma is a local-first workspace for designing a design system. Colors, typography, layout, components, motion, previews, inspection, and export all use the same token model. The application UI is in English. No account, backend, AI API, API key, or font service is required.

## Getting started

Use Node.js 24.15 or later in the 24 series, along with npm. The supported ranges for the other tools are listed in [package.json](package.json). Run these commands from the project root:

    npm ci
    npm run dev

Open the address printed by Vite. Use the same origin whenever you reopen a project. A different hostname, port, browser profile, or browser means a different storage area. Use localhost or HTTPS for Clipboard and UUID access. For static hosting, route application URLs to index.html so deep links can reload.

## Workflow

1. Choose **Create project**, one of the five preset cards, or **Browse projects**. **Neutral** starts with a soft gray palette and uses different radius and motion values from **Minimal**. Both presets include editable color, typography, layout, and motion tokens. **My projects** at /projects provides search, filters for starred projects and drafts, the latest version, rename, duplicate, confirmed deletion, backup, and import. Projects are stored in this browser, so download a backup before clearing site data.
2. Use **Design DNA** to generate an alternative. Lock any groups you want to keep. **Use generated tokens** updates the selected groups and saves them automatically. Follow the recommendations in Overview to check the active theme and capture a version. **Create new project** makes an independent copy.
3. In **Color**, choose a primitive and change it with the picker or value field. Use **Set color** to enter a value as text. Configure both themes through **Themes**. Add a brand preset from a palette and its theme mappings. Use **Library** to load a favorite. Local images are limited to 6 MiB and sampled to 96 × 96 pixels. Only the selected color is added to the project.
4. Set the scale in **Typography** and **Layout**, then try **Components** and **Motion**. Restore a component override with **Reset to global**. Pin typography roles while changing the scale. Add component recipes with states, set columns at each breakpoint, and compare motion presets. Check the result in **Live preview**.
5. Run **UX Inspector** on the selected template or catalog. Turn off simulations before scanning. Review contrast suggestions, then scan again after making changes. Check keyboard access, focus order, content, and the meaning of status messages manually.
6. Valid tokens save automatically after a short pause. The save status and toast report the result. Invalid values stay unsaved until you fix or discard them. Undo and redo are available in the toolbar or with Ctrl/Cmd + Z and Ctrl/Cmd + Shift + Z outside input fields. History keeps 50 steps for the current session.
7. **Developer export** uses the preview values, including changes that are still saving. Choose categories, a theme, and a format, then **Copy** or **Download**. CSS uses data-theme or the dark class. Color references use stable IDs. JSON preserves the token structure. Framework adapters map a subset of the values; see the [QA notes](QA.md).
8. **Backup** creates a v2 project JSON file containing tokens, theme, starred status, default page, versions, reports, brands, and motion presets. **Import backup** accepts v1 and v2 files up to 8 MiB. Import creates a new ID and keeps the existing project. Favorite palette collections are stored separately. Use **Versions** to keep up to 12 token snapshots, compare groups, and restore a selection automatically.

## Pages and inspection

- Choose Dashboard for Analytics, Projects, or Commerce. Try another period, move a task, or browse orders. Landing page offers Enterprise, Creative, and Editorial variants, with section navigation and an FAQ. Authentication, E-commerce, and LMS are available under Other screens.
- Set the width to Fit or choose 160–1920 px. Change the text and section order. Page settings save automatically as the project default. Changing variants resets the title and description. Example interactions use temporary local data.
- Compare themes, brands, or revisions using the same page. **Expand** gives the page more room. Use **View tools** to adjust the view in a dialog or on a small screen. **Inspect** sends the current selection to Inspector. Each project keeps its eight latest reports, with up to 200 axe findings per report. Snapshots and reports can include draft values when captured.

## Token exchange

Use unique color names and groups within each path. An alias points directly to a base color. Opaque OKLCH values outside sRGB, with lightness from 0 to 1 and chroma up to 0.5, retain their OKLCH values in the preview and in CSS that supports them. Contrast, simulation, gradient, and DTCG calculations use the sRGB fallback.

[src/exchange.ts](src/exchange.ts) exports a subset of the [DTCG 2025.10 format](https://www.designtokens.org/tr/2025.10/format/) for [colors](https://www.designtokens.org/tr/2025.10/color/), font sizes, spacing, radius, and duration. Import accepts a RanForma color profile up to 512 KiB, with a grouped opaque sRGB palette and at least one complete theme mapping. One theme fills both modes. Gradient stops fall back to primary and accent. Review the preview before replacing colors.

## Recovery

Wait for **Saved locally** before closing the tab. Undo and redo are available only during the current session. When you reload a saved project in the same tab, RanForma tries to recover the latest valid draft from sessionStorage. Choose whether to restore or dismiss it before continuing. Clearing site data can remove IndexedDB contents, so keep a separate backup. If saving fails, choose **Retry** or download a backup. If another tab has already written a newer revision, back up this version, reload, and import it as a separate project to compare the two.

## Project structure

- [model.ts](src/model.ts) defines the Zod schema, presets, color IDs, units, and theme relationships. Role names stay fixed so palette reordering does not break references.
- [ui.tsx](src/ui.tsx) provides shared form primitives. Select uses Radix Select with accessible names, an active-option indicator, a portaled menu, keyboard navigation, and Escape to close. Native Select remains in component examples and preview pages so those examples show the controls being designed.
- [store.ts](src/store.ts) handles drafts and per-ID history, the Dexie transaction queue, backup versions, and favorites. [Workspace.tsx](src/Workspace.tsx) manages navigation and loads studios as needed.
- [Sample.tsx](src/Sample.tsx) and [sample.css](src/sample.css) keep token effects inside examples. [FullPages.tsx](src/FullPages.tsx), [Preview.tsx](src/Preview.tsx), and [Inspector.tsx](src/Inspector.tsx) use the same renderer.
- [generate.ts](src/generate.ts) produces text without executing user code. Target frameworks are not application dependencies.

## Verification

    npm run typecheck
    npm run build
    npm run lint
    npm run format:check
    npm test
    npm audit
    npm run preview

See [QA.md](QA.md) for observed results, coverage, trade-offs, and remaining checks.
