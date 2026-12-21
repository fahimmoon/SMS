# School Parent Portal — Design System

## Recommendation

**Product:** SEDNA portal for parents, teachers, and school administration  
**Character:** institutional, warm, exact  
**World:** cool ledger paper, scholarly navy seal, heritage gold calligraphy, and academic crimson ribbon (`#F5F7FA` cool paper canvas, `#FFFFFF` solid cards, `#0F172A` ink, `#1E3A5F` scholarly navy primary, `#D97706` / `#FEF3C7` heritage gold accents, `#B91C1C` academic crimson alerts)  
**Brand mark:** official SEDNA crest (`assets/school-crest.png`, copied from `Untitled design (1).png`) used framelessly as the portal logo, favicon, logo-only left-panel login emblem on `#162D4C` deep navy, and subtle multiplied canvas watermark (`min(540px, 68vh)`, `opacity: 0.055`, circular radial feather mask)  
**Signature:** concave canvas cutout gliding seamlessly along the desktop sidebar and mobile bottom navbar (with a subtle heritage-gold active accent) + real-data academic progress charts and `tabular-nums` figures everywhere.

## Palette (Light-Only — Scholarly Navy & Heritage Gold)

| Token | Value | Use |
|---|---|---|
| Primary (Scholarly Navy) | `#1E3A5F` (hover `#152C4A`) | Main actions, active navigation, links, focus ring (`11.4:1` on white) |
| On primary | `#FFFFFF` | Primary-action text |
| Primary soft / tint / border | `#E8EEF6` / `#F1F5FA` / `#C5D4E8` | Active rail pill, unread rows, selected cards |
| Secondary | `#3B6EA5` | Supporting chart series fills |
| Heritage gold | `#D97706` / `#FEF3C7` (`#92400E` ink, `#FCD34D` border) | Term pill, honors badges, event calendar header, active rail accent |
| Academic crimson (Accent) | `#B91C1C` (`#FEF2F2` wash) | Unpaid balance indicator and attention cues |
| Background | `#F5F7FA` | Cool paper page canvas |
| Foreground / Secondary / Muted | `#0F172A` / `#334155` / `#475569` | Text hierarchy (`>= 7.5:1` on white) |
| Surface / Muted surface | `#FFFFFF` / `#F1F5F9` | Solid cards, forms, tables, and subtle fills |
| Border | `#E2E8F0` | Quiet hairline dividers and card borders |
| Success | `#166534` (`#DCFCE7` surface) | Paid/present states, always paired with text |
| Danger | `#991B1B` (`#FEE2E2` surface) | Absent/unpaid/error states, always paired with text |
| Login emblem stage | `#162D4C` | Deep institutional navy backdrop for the frameless SEDNA crest |

Use the deep foreground for text on light surfaces and the on-primary token for primary controls. Do not rely on color alone for status, and keep low-contrast borders decorative rather than meaningful.

## Typography

Use the **system UI sans-serif stack** to avoid external font requests and provide immediate offline rendering:

```css
font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
```

| Role | Size | Weight / line-height |
|---|---:|---|
| Display | `2rem` | 500–600 / 1.1 |
| Page title | `1.75rem–2.125rem` | 600 / 1.18 |
| Section title | `1.25rem` | 600 / 1.3 |
| Card title | `1.0625rem` | 600 / 1.3 |
| Body | `1rem` | 400 / 1.55 |
| Supporting | `0.9375rem` | 400–500 / 1.5 |
| Label / metadata | `0.8125rem` | 500–600 / 1.4 |

Sentence case everywhere (no uppercase tracked eyebrows or table headers). Use `tabular-nums` for money, grades, dates, and counts.

## Spacing, shape and depth

- Base spacing unit: `4px`; scale: `4, 8, 12, 16, 20, 24, 32, 40, 48, 64px`.
- Standard card padding: `20px`; compact table cells: `12px 16px`.
- Nested radii: small tag `6px`, control `8px`, card/panel `16px`.
- Card shadow: `0 1px 2px rgba(15, 23, 42, .04)` in light mode; hairline-only in dark mode.
- No hue-to-hue gradients, decorative card blobs, neon rings, or colored glows; chrome stays quiet so real data and the brand mark lead.
- Unified easing curve `cubic-bezier(0.22, 1, 0.36, 1)` (`160ms` feedback, `300ms` nav rail glide); disable nonessential motion under `prefers-reduced-motion`.

## Accessibility and responsive behavior

- Target WCAG AA text contrast (minimum `4.5:1` for normal text) and verify meaningful foreground/background pairs.
- Use semantic headings, landmarks, labels, buttons, tables with header scopes, keyboard-accessible controls, and an accessible live toast region.
- Provide a skip link, visible `3px` focus ring, minimum `44px` interactive targets, and reduced-motion handling.
- Statuses include a word and an inline SVG icon; never use color as the only signal.
- Keep filter and navigation controls wrapping at narrow widths. Breakpoints: `375px`, `768px`, `1024px`, `1440px`.
- At widths up to `375px`, use a single-column KPI layout so figures, labels, and actions remain comfortably readable.
- On narrow screens, tables scroll horizontally within labeled regions; never make the page itself overflow horizontally.
- Light-only theme (Scholarly Navy `#1E3A5F`, Cool Paper `#F5F7FA`, Heritage Gold `#D97706`/`#FEF3C7`, Academic Crimson `#B91C1C`); never infer role from shared storage.

## Staff workspace

- Keep Teacher and School Admin workspaces separate: teachers manage only assigned classes, homework, attendance, and marks; admins manage school-wide billing and circulars/events.
- Use subject-tinted class cards with per-class activity summaries and quick actions. Scope teacher forms to assigned classes and linked students to avoid cross-class record mistakes.
- Preserve `#parent` and `#admin` routing; the Teacher workspace uses `#teacher`, with each role kept in the current tab rather than shared storage.

## Implementation constraints

Plain HTML5, CSS3 and ES6 only. No runtime network requests, third-party packages, icon fonts, CDN assets, build step, or remote font. Icons are inline SVG; user-provided strings are escaped before HTML rendering.
