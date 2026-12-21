# LOOPWISE — Design System

> Implementation reference for the LOOPWISE visual language: exact brand tokens,
> typography, semantic colours, component conventions and accessibility rules.
> Source of truth: `src/app/globals.css`, `src/app/layout.tsx`,
> `src/components/shared/*`, `src/components/ui/*`, `src/lib/status.ts`.
>
> **Status:** `PASS` for token/component implementation (verified by code review and
> `npm run build`); responsive visual QA in a real browser is `PARTIAL`
> (Playwright not installed — see [`FINAL_FRONTEND_AUDIT.md`](./FINAL_FRONTEND_AUDIT.md)).

---

## 1. Brand tokens

Defined in `:root` (`src/app/globals.css`) with the exact required values:

| Token | Hex | Role |
| --- | --- | --- |
| `--forest` | `#163B32` | Primary brand colour: primary buttons, headings accents, sidebar background, focus ring |
| `--limestone` | `#F2F0E7` | Page background (`--background`) |
| `--lime` | `#C7E36B` | Accent on forest surfaces, highlights/chips behind forest text, sidebar ring; **never text on white/limestone** |
| `--carbon` | `#202A26` | Primary body text (`--foreground`) |
| `--white` | `#FFFFFF` | Card/panel surface (`--card`) |
| `--muted` | `#758078` | Decorative/non-essential only (contrast on white 4.11:1, on limestone 3.60:1 — below AA body threshold) |
| `--muted-strong` | `#56615A` | Secondary body text (`--muted-foreground`); 6.46:1 on white and 5.65:1 on limestone (AA) |
| `--border` | `#E2E7E1` | Default borders and dividers |

### Measured contrast ratios (WCAG 2.x formula)

| Foreground / background | Ratio | Requirement | Result |
| --- | --- | --- | --- |
| `--forest` on `--white` | 12.31:1 | AA text | PASS |
| `--forest` on `--limestone` | 10.78:1 | AA text | PASS |
| `--carbon` on `--white` | 14.78:1 | AA text | PASS |
| `--carbon` on `--limestone` | 12.95:1 | AA text | PASS |
| `--muted-strong` on `--white` | 6.46:1 | AA text | PASS |
| `--muted-strong` on `--limestone` | 5.65:1 | AA text | PASS |
| `--muted` on `--white` | 4.11:1 | AA normal text | FAIL → do not use for body text |
| `--muted` on `--limestone` | 3.60:1 | AA normal text | FAIL → do not use for body text |
| `--lime` on `--forest` (and forest on lime) | 8.58:1 | AA text | PASS |
| `--lime` on `--white` | 1.44:1 | AA text | FAIL → never use lime as text |
| `--lime` on `--limestone` | 1.26:1 | AA text | FAIL → never use lime as text |

Token usage rule enforced by convention and `TONE_CLASSES`:
- Text on light surfaces is `text-forest`, `text-carbon`, `text-muted-foreground` (`--muted-strong`), or semantic text colours.
- `text-lime` appears only on `bg-forest` or dark surfaces (e.g., dashboard sidebar active item, dark brand panels).
- Lime surfaces (e.g., highlight badges) use forest text.

---

## 2. Semantic colours

Defined in `:root` and bridged as Tailwind colours
(`success`, `success-soft`, `warning`, `warning-soft`, `error`, `error-soft`, `info`, `info-soft`).

| Token | Hex | Measured on white | Measured on its soft background |
| --- | --- | --- | --- |
| `--success` / `--success-soft` | `#1C6B45` / `#E2F2E8` | 6.48:1 | 5.59:1 |
| `--warning` / `--warning-soft` | `#8A5200` / `#FBF0D9` | 6.39:1 | 5.65:1 |
| `--error` / `--error-soft` | `#A5211A` / `#FBE7E5` | 7.41:1 | 6.24:1 |
| `--info` / `--info-soft` | `#1D5682` / `#E4EFF8` | 7.76:1 | 6.65:1 |

All semantic text pairs pass AA (≥ 4.5:1) on white, limestone, and their soft backgrounds.
`InlineNotice` (`src/components/shared/states.tsx`) uses these pairs for info/success/warning/danger tones.

---

## 3. Typography

Loaded with `next/font/google` in `src/app/layout.tsx` (self-hosted at build, `display: "swap"`),
exposed as CSS variables and mapped in `@theme inline`:

| Role | Family | CSS variable | Tailwind utility |
| --- | --- | --- | --- |
| Headings (`h1`–`h5`, display) | **Plus Jakarta Sans** | `--font-plus-jakarta` → `--font-heading` | `font-heading` (also applied by base layer to `h1`–`h5`) |
| Body text and UI | **DM Sans** | `--font-dm-sans` → `--font-sans` | default `font-sans` on `html` |
| Labels, codes, numbers, eyebrows | **IBM Plex Mono** (400/500/600) | `--font-ibm-plex-mono` → `--font-mono` | `font-mono`, `.eyebrow` |

- Headings use `tracking-tight` and `text-wrap: balance`; paragraphs use `text-wrap: pretty`.
- `.eyebrow` = `font-mono text-xs font-medium uppercase tracking-[0.18em]` (used for section eyebrows).
- Request numbers, transaction IDs, and money/weight figures are rendered in mono where shown as codes/figures.
- Subset `latin` only; no external font requests at runtime.

---

## 4. Layout, spacing, radius & elevation

- **Radius:** `--radius: 0.75rem` with derived `--radius-sm|md|lg|xl|2xl|3xl|4xl`; cards use `rounded-2xl`, controls use the `Button`/`Input` radii, pills/badges use `rounded-full`.
- **Containers:** `.container-page` (max-w-6xl, `px-4 sm:px-6 lg:px-8`) for reading/marketing content; `.container-wide` (max-w-7xl) for dashboard shells. Dashboard shell uses a fixed sidebar from `lg` upward and a sheet/drawer nav on smaller screens.
- **Surfaces:** limestone page background; white cards with `border-border` and soft shadow (`shadow-xs`/`shadow-sm`); forest hero and forest dashboard sidebar.
- **Motifs:** `.bg-grid-forest` subtle grid overlay on dark forest panels; `.focus-ring` / `.focus-ring-inverse` utilities for visible keyboard focus on light and dark surfaces.
- **Motion:** UI feedback (dialogs, sheets, dropdowns, button pending states) uses Radix/Tailwind transitions and CSS pulse/skeleton animations. Subtle brand motion utilities live in `globals.css`: `animate-header-in` (`lw-header-in`), `animate-fade-up` (`lw-fade-up`), `animate-fade-in` (`lw-fade-in`) and stagger helpers `animate-delay-1`…`animate-delay-5`, used on the site header, home sections, category cards and the public catalogue. `motion` is installed for future use but not currently imported by application components. `@media (prefers-reduced-motion: reduce)` in `globals.css` collapses all animation/transition durations to ~0 and disables smooth scrolling.
- **Scroll margin:** `[id] { scroll-margin-top: 5.5rem }` so anchor targets clear the sticky header.

---

## 5. shadcn/ui + Tailwind v4 setup

- Tailwind v4 with `@import "tailwindcss"`, `@import "tw-animate-css"`, `@import "shadcn/tailwind.css"`, and `@theme inline` token bridge.
- `src/components/ui/` holds 31 shadcn/ui primitives (`accordion`, `alert`, `alert-dialog`, `avatar`, `badge`, `breadcrumb`, `button`, `card`, `checkbox`, `dialog`, `dropdown-menu`, `empty`, `field`, `input`, `input-group`, `label`, `popover`, `progress`, `radio-group`, `scroll-area`, `select`, `separator`, `sheet`, `skeleton`, `sonner`, `spinner`, `switch`, `table`, `tabs`, `textarea`, `tooltip`), all importing `cn` from `"cn"`.
- No dark mode toggle is shipped; `.dark` custom variant is declared for compatibility but the product uses the light limestone theme with forest surfaces.
- Brand tokens drive shadcn tokens: `--primary: var(--forest)`, `--primary-foreground: var(--white)`, `--background: var(--limestone)`, `--foreground: var(--carbon)`, `--card: var(--white)`, `--border: var(--border)`, `--ring: var(--forest)`, `--destructive: var(--error)`.

---

## 6. Status colours and badges (`StatusBadge`)

`src/components/shared/status-badge.tsx` renders `getStatusMeta(kind, status)` from `src/lib/status.ts`:

| `kind` | Values → label |
| --- | --- |
| `request` | `REQUESTED`→Requested, `APPROVED`→Approved, `REJECTED`→Rejected, `SCHEDULED`→Scheduled, `COLLECTED`→Collected, `AWAITING_PAYMENT`→Awaiting payment, `PAID`→Paid, `COMPLETED`→Completed, `CANCELLED`→Cancelled |
| `payment` | `UNPAID`→Unpaid, `PENDING`→Pending, `PAID`→Paid, `FAILED`→Failed (used for request `paymentStatus` and payment records) |
| `recycling` | `PENDING`→Pending, `PROCESSED`→Processed |
| `active` | `ACTIVE`→Active, `INACTIVE`→Inactive |

Tone classes (`TONE_CLASSES`): `neutral` (carbon on `#E9E8DF`), `info`, `success`, `warning`, `danger` (semantic text on matching soft background), `brand` (limestone on forest). Every badge includes its text label and an icon/shape cue; colour never carries meaning alone. `null`/`undefined` status renders `—`.

---

## 7. Charts (Recharts)

Palette (`--chart-1..5`): `#163B32`, `#2F6F5E`, `#6FA08C`, `#A8772A`, `#A8543F`.

| Series | On white | Notes |
| --- | --- | --- |
| chart-1 `#163B32` | 12.31:1 | PASS |
| chart-2 `#2F6F5E` | 5.91:1 | PASS |
| chart-3 `#6FA08C` | 2.96:1 | Marginal: slightly below the 3:1 non-text guideline for thin marks on white |
| chart-4 `#A8772A` | 3.93:1 | PASS |
| chart-5 `#A8543F` | 5.24:1 | PASS |

- All charts render inside `ChartFrame`/`ChartEmpty` (`src/components/shared/charts.tsx`): empty datasets show an explicit empty message, never synthetic data.
- Every chart is paired with a legend and a textual summary/table so values are not conveyed by colour alone.
- **Known review item:** chart-3 (`#6FA08C`) is below 3:1 against white for non-text graphics; darken toward `#4F8A75` if the strict 3:1 graphical threshold is required.

---

## 8. Shared component catalogue

| Component | File | Notes |
| --- | --- | --- |
| `BrandLogo` / `BrandWordmark` | `components/shared/brand.tsx` | Logo mark + wordmark; lime mark on forest |
| `StatusBadge` | `components/shared/status-badge.tsx` | Kind-scoped labels, axe-tested |
| `LoadingBlock`, `CardGridSkeleton`, `ErrorState`, `EmptyState`, `InlineNotice` | `components/shared/states.tsx` | Loading/error-with-retry/empty/notice states |
| `Pagination` | `components/shared/pagination.tsx` | Server-driven page controls, disabled edges, page X of Y |
| `PageHeader` | `components/shared/page-header.tsx` | Eyebrow, heading, description, actions |
| `ConfirmDialog` | `components/shared/confirm-dialog.tsx` | Accessible Radix alert dialog for destructive actions |
| `ImageUpload` | `components/shared/image-upload.tsx` | JPEG/PNG/WebP ≤5 MB, `POST /api/uploads`, returns `{url, publicId}`, preview/remove/errors |
| `RemoteImage` | `components/shared/remote-image.tsx` | Renders backend-hosted images with fallback when missing/broken |
| `RequestDetailSections` helpers (`request-parts.tsx`) | `components/requests/request-parts.tsx` | Items, pickup, timeline, recycling tracker, payments table, collection proof |
| `PaymentResultView` | `components/payments/payment-result.tsx` | Server-verified payment outcome UI |
| Charts | `components/shared/charts.tsx` | Recharts wrappers for admin/operator dashboards |
| Profile forms | `components/profile/*` | `AccountProfile`, `CustomerProfileForm`, `ChangePasswordForm` |
| Operator forms | `components/operator/*` | `ScheduleForm`, `CollectionForm`, `RecyclingForm` |

---

## 9. Imagery

All static imagery lives in `public/images/`; there are no unverified remote image URLs. Backend-returned Cloudinary URLs are rendered through `RemoteImage` with alt text and error fallback.

| File | Subject | Rendered by |
| --- | --- | --- |
| `hero-green-waste-truck-v2.jpg` | Red side-loading waste collection truck with uniformed worker and wheelie bins on a sunny residential street | Home hero full-bleed background (`page.tsx`, `loading="eager"` + forest gradient overlay, journey card) and OpenGraph image (`app/layout.tsx` metadata) |
| `hero-green-waste-truck.jpg` | Previous hero asset (superseded, kept as source) | Unused reserved local asset |
| `hero-collection-bins.jpg` | Row of colour-coded wheelie bins | Reserved local editorial asset |
| `sorted-waste-bins.jpg` | Sorted waste in bins | Home process/feature cards and Recycling Awareness section |
| `seedling-in-hands.jpg` | Hands holding a seedling | Home recycling outcome and Recycling Awareness cards |
| `recycling-symbol-bin.jpg` | Recycling-symbol collection bin | Home category/feature card |
| `recycling-warehouse.jpg` | Recycling sorting warehouse interior | About page story section |
| `ocean-plastic-pollution.jpg` | Plastic waste pollution context image | About page problem context |

Decorative images that repeat adjacent text use empty alt/`aria-hidden`; content images carry meaningful alt text at the usage site.

---

## 10. Iconography & feedback

- **Icons:** `lucide-react`, always `aria-hidden="true"` when decorative next to a text label; icon-only buttons carry an `aria-label`.
- **Toasts:** `sonner` (`<Toaster />` in `Providers`) for mutation success/failure feedback; form errors are shown inline and in `role="alert"` regions as well.
- **Loading:** `Skeleton`/`LoadingBlock`/`FullPageLoader`; buttons show disabled + pending text during mutations.
- **Forms:** labels above inputs, required marked and exposed to assistive tech, errors described programmatically (`aria-describedby`/`aria-invalid`), password fields include a visibility toggle button with accessible name.
