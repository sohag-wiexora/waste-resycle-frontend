# LOOPWISE — Accessibility Checklist (WCAG 2.2 AA target)

> Records what is implemented in the frontend, what is verified by automated checks, and
> what still requires manual browser / assistive-technology testing.
>
> **Legend:** `PASS` = implemented and verified (test or code-level evidence);
> `PARTIAL` = implemented but only partially verified; `BLOCKED` = cannot be verified in
> this environment; `FAIL` = not met.
>
> **Environment note:** Vitest + jsdom + axe-core can check DOM structure, ARIA wiring and
> accessible names, but jsdom does not apply real CSS layout/colours and no Playwright /
> real-browser session was available. Colour contrast was therefore measured numerically
> from the token hex values (see [`DESIGN_SYSTEM.md`](./DESIGN_SYSTEM.md#1-brand-tokens)),
> and real-browser keyboard/screen-reader/zoom checks remain `BLOCKED`.

---

## 1. Perceivable

| ID | WCAG ref | Check | Implementation | Evidence | Status |
| --- | --- | --- | --- | --- | --- |
| A11Y-P1 | 1.1.1 | Content images have meaningful `alt`; decorative icons hidden | Local images in home/about have descriptive alt; `next/image` alt on hero; `RemoteImage` requires alt; lucide icons set `aria-hidden="true"` next to text labels | Code review | PASS (code-level) |
| A11Y-P2 | 1.3.1 | Semantic landmarks & headings | `header`, `nav`, `main#main-content`, `footer`; one `h1` per page via `PageHeader` or page hero; heading hierarchy in sections | Code review | PASS (code-level) |
| A11Y-P3 | 1.3.2 | Status/meaning not conveyed by colour alone | `StatusBadge` always renders text label (not colour-only); badges include border/surface tone; charts paired with legend/text summaries | `status-badge.test.tsx` (labels for every status) | PASS |
| A11Y-P4 | 1.3.4 | Orientation / text resize | Responsive Tailwind layouts from 320 px; no fixed-height text containers; `-webkit-text-size-adjust: 100%` | CSS/code review; real-browser reflow check not run | PARTIAL |
| A11Y-P5 | 1.4.3 / 1.4.6 | Text contrast ≥ 4.5:1 (normal) | Brand tokens + `--muted-strong` (`#56615A`) for secondary text; `TONE_CLASSES` pairs semantic text on soft backgrounds; lime never text on white/limestone | Measured ratios in `DESIGN_SYSTEM.md` (forest/white 12.31:1, muted-strong/white 6.46:1, lime/white 1.44:1 avoided, semantic pairs 5.59–6.65:1) | PASS (computed; rendered pixel check in browser pending) |
| A11Y-P6 | 1.4.11 | Non-text contrast ≥ 3:1 (UI controls, focus, chart marks) | `--input: #7C8880` on white = 3.69:1; focus ring forest/white = 12.31:1; chart-1..5 mostly ≥ 3:1 except chart-3 `#6FA08C` = 2.96:1 | Measured ratios | PARTIAL (chart-3 marginal — see follow-up) |
| A11Y-P7 | 1.4.12 | Text spacing | No clipped fixed-height text blocks; flowing layout | Not tested with text-spacing bookmarklet | BLOCKED (manual) |
| A11Y-P8 | 1.4.13 | Content on hover/focus (tooltips/popovers) | Radix tooltip/popover primitives (dismissible, hoverable, persistent); tooltips used for supplementary info only | Code review | PASS (code-level) |

## 2. Operable

| ID | WCAG ref | Check | Implementation | Evidence | Status |
| --- | --- | --- | --- | --- | --- |
| A11Y-O1 | 2.1.1 | All functionality keyboard operable | Native buttons/links/inputs; Radix Dialog, AlertDialog, Sheet, DropdownMenu, Select, Tabs provide keyboard handling and focus management | Code review; RTL tests interact via keyboard/click events | PASS (code-level; manual keyboard pass pending) |
| A11Y-O2 | 2.1.2 | No keyboard trap | Radix modal focus scope traps inside and restores focus on close by design; no custom traps | Code review | PASS (code-level) |
| A11Y-O3 | 2.4.1 | Bypass blocks | Skip link `Skip to main content` → `#main-content` as first focusable element in root layout; `<main id="main-content">` in `(public)/layout.tsx` and in `DashboardShell` (`src/components/layout/dashboard-shell.tsx` line 287) so both public and authenticated pages expose the target | Code review | PASS (code-level) |
| A11Y-O4 | 2.4.2 | Page titles | Root metadata title template `%s · LOOPWISE`; public/static pages export `metadata.title`; client pages rely on root default | Code review; build | PASS (code-level) |
| A11Y-O5 | 2.4.3 | Focus order | DOM order matches visual order; dialogs/sheets use Radix portals with focus scope | Code review | PASS (code-level) |
| A11Y-O6 | 2.4.4 | Link purpose | Descriptive link text or `aria-label` (e.g., `Open request LW-…`); icon-only links have labels | Code review | PASS (code-level) |
| A11Y-O7 | 2.4.7 | Focus visible | `.focus-ring` / `.focus-ring-inverse` utilities and Tailwind `focus-visible:ring-*` classes on interactive elements; shadcn primitives include focus-visible rings | Code review | PASS (code-level; visual check in browser pending) |
| A11Y-O8 | 2.5.1 / 2.5.2 | Pointer gestures / pointer cancellation | No path-based or multi-point gestures; actions trigger on click (not press) | Code review | PASS |
| A11Y-O9 | 2.5.8 | Target size ≥ 24 px (AA 2.2) | Buttons/inputs use default `h-9`/`h-10`/`h-11`; icon-only buttons aim for ≥ 36–44 px; some compact table-link targets may be under 24 px height | Not measured in browser | PARTIAL (manual measurement pending) |

## 3. Understandable

| ID | WCAG ref | Check | Implementation | Evidence | Status |
| --- | --- | --- | --- | --- | --- |
| A11Y-U1 | 3.1.1 | Page language | `<html lang="en">` in `src/app/layout.tsx` | Code review | PASS |
| A11Y-U2 | 3.2.2 | Predictable on input | No auto-submit on change; navigation only after explicit submit/link | Code review | PASS |
| A11Y-U3 | 3.3.1 | Errors identified in text | Inline field errors + `role="alert"` summary/toast; backend messages displayed | Form tests assert validation messages; code review | PASS |
| A11Y-U4 | 3.3.2 | Labels / instructions | Every input has `<label>` or `Label` with `htmlFor`; password rules explained; `autoComplete` set on auth/profile/password fields | Form tests use `getByLabelText`; code review | PASS |
| A11Y-U5 | 3.3.3 | Error suggestion | Messages state the rule and fix (e.g., "Enter a weight between 0.001 and 1000 kg (up to 3 decimals)", "Password must be at least 8 characters", "Passwords do not match") | `core.test.ts` schema messages; form tests | PASS |
| A11Y-U6 | 3.3.4 | Error prevention for important actions | Destructive/irreversible actions (cancel request, delete category/area/operator/request, reject with reason, mark complete) use `ConfirmDialog`; status-gated actions hidden/disabled when not allowed | Code review | PASS (code-level) |
| A11Y-U7 | 3.3.7 | Redundant entry (AA 2.2) | Registration/profile/login have separate fields as required; no repeated data entry in multi-step flows | Code review | PASS |

## 4. Robust

| ID | WCAG ref | Check | Implementation | Evidence | Status |
| --- | --- | --- | --- | --- | --- |
| A11Y-R1 | 4.1.2 | Name, role, value for controls | Accessible labels on inputs/buttons/links; `aria-invalid`, `aria-describedby` on field errors; `aria-current="page"` on active dashboard nav; password visibility toggle has accessible name | Form tests query by role/label; code review | PASS (code-level) |
| A11Y-R2 | 4.1.3 | Status messages | `role="status"`/`role="alert"` and `aria-live="polite"` used for loading, errors, payment verification, assistant typing, upload status, unread counts; toasts via sonner | 14 files use live/status/alert roles; code review | PASS (code-level) |
| A11Y-R3 | — | Automated axe checks | `expectNoAxeViolations` (axe-core via Vitest/jsdom, `color-contrast` rule disabled because jsdom cannot compute CSS) | `status-badge.test.tsx` ("has no automated accessibility violations") | PARTIAL (only StatusBadge run through axe so far) |
| A11Y-R4 | 2.3.3 | Animation from interactions | CSS animations/transitions collapsed to 0.01 ms under `prefers-reduced-motion: reduce`; no parallax/auto-playing motion | `globals.css` review | PASS (code-level) |

---

## 5. Manual checks still required (`BLOCKED` in this environment)

These could not be executed because no browser automation or live app session was available:

1. **Keyboard-only pass** on every route: tab order, skip link visibility on focus, dialog/sheet focus trap and Escape, dropdown menu arrow-key navigation, payment result focus announcement.
2. **Screen reader spot-check** (NVDA/VoiceOver): form error announcements, live regions for payment verification and assistant replies, unread/read notification semantics.
3. **Colour contrast in rendered pixels** (including hover/disabled states, placeholder text, focus ring offset on both limestone and forest surfaces) using browser DevTools or axe DevTools.
4. **200% zoom / 320 px reflow / text spacing** checks on dense tables and dialogs.
5. **Target size measurement** (≥ 24×24 CSS px minimum for AA 2.2; ≥ 44×44 comfortable) for compact icon buttons and inline links.
6. **Reduced-motion verification** in a real browser.
7. **Landmarks on loading/denied states:** confirm the skip-link target `#main-content` is present before the dashboard shell renders (guard loader states) and on redirect/error screens.

## 6. Follow-ups / defects recorded

| # | Finding | Severity | Action |
| --- | --- | --- | --- |
| 1 | Chart series `--chart-3` (`#6FA08C`) is 2.96:1 against white, marginally under the 3:1 non-text contrast guideline | Low | Darken to ≈ `#4F8A75` (≈ 3.9:1) or use only with direct value labels; charts already include legends/summaries |
| 2 | Automated axe coverage limited to `StatusBadge` | Low | Extend `expectNoAxeViolations` to login/register forms, payment result, operator forms, assistant and notifications page shells |
| 3 | No real-browser keyboard/contrast/zoom audit | Medium | Run Playwright + axe (or manual audit) once browser tooling is available |
