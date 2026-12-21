# School Parent Portal — Design System

## Recommendation

**Product:** SEDNA portal for parents, teachers, and school administration  
**Character:** calm, dependable, structured  
**World:** notebook paper, sky-lit classrooms, and crisp printed school records (`#EDF3F8` cloudy-white canvas, `#FFFFFF` cards, `#102A43` ink, `#0369A1` sky-blue primary, `#EAB308` / `#FEF9C3` school yellow-gold accents, `#C2410C` amber-red for urgent alerts)  
**Brand mark:** official SEDNA crest (`assets/school-crest.png`, copied from `Untitled design (1).png`) used as the portal logo, favicon, logo-only left-panel login emblem, and subtle multiplied canvas watermark (`min(540px, 68vh)`, `opacity: 0.055`, circular radial feather mask)  
**Signature:** concave canvas cutout gliding seamlessly along the desktop sidebar and mobile bottom navbar (with a subtle school-gold active accent) + real-data academic progress charts and `tabular-nums` figures everywhere.

## Palette

| Token | Light | Dark | Use |
|---|---|---|---|
| Primary | `#0369A1` | `#38BDF8` | Main actions, active navigation |
| On primary | `#FFFFFF` | `#082F49` | Primary-action text |
| Secondary | `#38BDF8` | `#0284C7` | Supporting highlights |
| School yellow / gold | `#EAB308` / `#FEF9C3` (`#854D0E` ink) | `#FACC15` / `#3A2F0B` (`#FEF08A` ink) | Brand Polaris star, academic term badge, honors/merit badges, active rail indicator |
| Accent / amber-red | `#C2410C` | `#FDBA74` | Attention and due-soon indicators |
| Background | `#EDF3F8` | `#0C2233` | Page canvas |
| Foreground | `#102A43` | `#F8FAFC` | Main text |
| Surface | `#FFFFFF` | `#111827` | Cards, forms and tables |
| Muted surface | `#E9F1F7` | `#1E293B` | Secondary content |
| Muted text | `#475569` | `#CBD5E1` | Supporting text |
| Border | `#E2E8F0` | `#334155` | Dividers and control outlines |
| Success | `#166534` | `#86EFAC` | Paid/present states, always paired with text |
| Danger | `#B91C1C` | `#FCA5A5` | Absent/error states, always paired with text |
| Focus | `#075985` | `#FBBF24` | Visible keyboard focus |

Use the deep foreground for text on light surfaces and the on-primary token for primary controls. Do not rely on color alone for status, and keep low-contrast borders decorative rather than meaningful. Theme changes must preserve readable text and focus indicators.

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
- Light-only theme (sky blue, cloudy white, school yellow-gold, amber-red); never infer role from shared storage.

## Staff workspace

- Keep Teacher and School Admin workspaces separate: teachers manage only assigned classes, homework, attendance, and marks; admins manage school-wide billing and circulars/events.
- Use subject-tinted class cards with per-class activity summaries and quick actions. Scope teacher forms to assigned classes and linked students to avoid cross-class record mistakes.
- Preserve `#parent` and `#admin` routing; the Teacher workspace uses `#teacher`, with each role kept in the current tab rather than shared storage.

## Implementation constraints

Plain HTML5, CSS3 and ES6 only. No runtime network requests, third-party packages, icon fonts, CDN assets, build step, or remote font. Icons are inline SVG; user-provided strings are escaped before HTML rendering.
