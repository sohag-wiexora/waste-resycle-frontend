# LOOPWISE — Frontend

**Waste. Reimagined.** The Next.js 16 frontend for LOOPWISE, a doorstep recyclable-waste
collection and recycling platform connecting households/businesses (customers), field
operators and administrators.

> **Backend authority:** the API lives in a separate Express repository
> (`C:\Projects\waste-resycle-server`, not modified by this project). This frontend
> consumes its contract through a same-origin `/api` proxy; the backend is the sole
> authority on identity, roles, ownership, pricing, fees and status transitions.

---

## Tech stack

- **Next.js 16.5** (App Router, Turbopack build, `cacheComponents` + Partial Prerender, React Compiler) · **React 19** · **TypeScript** (strict)
- **Tailwind CSS v4** + **shadcn/ui** (31 Radix-based primitives) with LOOPWISE brand tokens
- **Better Auth** browser client (`better-auth/react` + JWT plugin, in-memory Bearer token via `GET /api/auth/token`)
- **TanStack Query v5** for server state; **React Hook Form + Zod** for forms and client-side validation
- **Recharts** for backend-driven analytics charts; **sonner** toasts; **lucide-react** icons
- **Vitest 5 + React Testing Library + MSW 3 + axe-core** (jsdom) for automated tests

---

## Features

| Area | Routes |
| --- | --- |
| **Public** | `/`, `/about`, `/services`, `/waste-categories`, `/privacy-policy`, `/terms`, `/login`, `/register`, `/auth/continue`, `/unauthorized`, `/access-denied`, 404 & error boundary |
| **Customer** (`CUSTOMER`) | `/dashboard`, `/dashboard/request-pickup`, `/dashboard/requests`, `/dashboard/requests/[id]`, `/dashboard/payments`, `/dashboard/profile` |
| **Operator** (`OPERATOR`) | `/operator/dashboard`, `/operator/requests`, `/operator/requests/[id]`, `/operator/recycling`, `/operator/profile` |
| **Admin** (`ADMIN`) | `/admin/dashboard`, `/admin/categories`, `/admin/operators`, `/admin/areas`, `/admin/requests`, `/admin/requests/[id]`, `/admin/profile` |
| **Shared (any role)** | `/notifications`, `/assistant`, `/payment/success`, `/payment/failed`, `/payment/cancelled` |

Highlights:

- **No fake data:** categories, areas, prices, fees, statistics, notifications and requests are always rendered from API responses. There are no mock credentials, demo bypasses or hardcoded catalogues.
- **Exact domain model:** three roles only (`ADMIN`, `OPERATOR`, `CUSTOMER`); distinct request, payment, recycling and active status constants; time slots `Morning (08:00 - 12:00)`, `Afternoon (12:00 - 16:00)`, `Evening (16:00 - 20:00)`; money in integer poisha, weights in integer grams — no browser fee arithmetic (the 4-step pickup wizard shows unit prices and estimated weights; the server computes `estimatedFee` on submit and `finalFee` at collection).
- **Public site & chrome:** full-bleed photographic hero (`/images/hero-green-waste-truck-v2.jpg` — a red side-loading waste truck with uniformed worker and wheelie bins on a sunny residential street) with a light forest gradient scrim concentrated on the left text column so the photo stays bright and clear, a compact dark-glass "The LOOPWISE journey" 4-step strip under the CTAs, and "Request Waste Pickup" + "Explore Services"; live categories with "Learn More", Why Choose Us, a 5-step How It Works, Recycling Awareness, live active service areas; header with auth-aware Dashboard button + profile dropdown (Dashboard, Profile, Notifications, Logout) and mobile sheet; footer with contact email **and phone**, social links (latest X logo, Facebook, Instagram), live waste-category links, Privacy Policy, Terms and copyright.
- **Server-verified payments:** `/payment/success|failed|cancelled` re-fetch the request and payment records; success is shown only when the backend reports `PAID`.
- **Operator workflow forms:** schedule, collection (exact grams, optional proof upload) and recycling (recyclable + non-recyclable must equal collected weight; processed records locked).
- **Admin management:** categories (with required image upload), areas, operators (temporary-password onboarding), request actions gated by backend transition rules.
- **Advanced list controls:** server-side search, sorting, status/payment/date-range filters and pagination on customer, operator and admin list pages (operator request list shows address, categories and estimated weight).
- **AI assistant & notifications:** chat with character/context limits and draft rollback; notification inbox with unread counts, filters and role-aware links.
- **Accessible design system:** exact brand tokens, AA-safe secondary text (`--muted-strong`), semantic status tones, focus-visible rings, skip link, landmarks, subtle fade-up/header motion and reduced-motion support.

---

## Getting started

### Prerequisites

- Node.js 20.9+ (Next.js 16 requirement) and npm
- A running LOOPWISE backend for real data (default `http://localhost:5000`) with MongoDB and any providers you want to exercise (Cloudinary, SSLCommerz, Gemini, Google OAuth)

### Install & run

```powershell
cd C:\Projects\waste-resycle-frontend
npm.cmd install
Copy-Item .env.example .env.local   # adjust if your backend is not on localhost:5000
npm.cmd run dev                     # http://localhost:3000
```

The backend should allow this origin as `FRONTEND_URL=http://localhost:3000` so Better
Auth cookies/CORS and payment callbacks land on this app.

> **Windows PowerShell note:** use `npm.cmd` / `npx.cmd` so PowerShell runs the npm shim
> rather than `npm.ps1`.

### Environment variables

Only `NEXT_PUBLIC_*` values are exposed to the browser. Never place backend secrets
(MongoDB, JWT, Cloudinary, SSLCommerz, Gemini, Google client secret) in frontend env files.

| Variable | Scope | Default | Purpose |
| --- | --- | --- | --- |
| `NEXT_PUBLIC_APP_URL` | Public | `http://localhost:3000` | Public origin used for `metadataBase` and absolute URLs |
| `NEXT_PUBLIC_API_URL` | Public | `/api` | Base path for business API calls (same-origin, proxied) |
| `NEXT_PUBLIC_BETTER_AUTH_URL` | Public | current origin | Base URL for the Better Auth client (keep as the frontend origin) |
| `NEXT_PUBLIC_GOOGLE_AUTH_ENABLED` | Public | `false` | Shows “Continue with Google” only when `true` and backend Google OAuth is configured |
| `NEXT_PUBLIC_CONTACT_EMAIL` | Public | `hello@loopwise.example` | Contact email shown in the footer (override with the real inbox) |
| `NEXT_PUBLIC_CONTACT_PHONE` | Public | `+880 1700-000000` | Contact phone shown in the footer (override with the real support number) |
| `NEXT_PUBLIC_SOCIAL_X_URL` | Public | `https://x.com/loopwise` | Footer X (formerly Twitter) link — rendered with the latest X logo |
| `NEXT_PUBLIC_SOCIAL_FACEBOOK_URL` | Public | `https://www.facebook.com/loopwise` | Footer Facebook link |
| `NEXT_PUBLIC_SOCIAL_INSTAGRAM_URL` | Public | `https://www.instagram.com/loopwise` | Footer Instagram link |
| `BACKEND_ORIGIN` | **Server-side only** | `http://localhost:5000` | Target of the `next.config.ts` rewrite `/api/:path*` → `${BACKEND_ORIGIN}/api/:path*` |

### Scripts

| Script | Description |
| --- | --- |
| `npm run dev` | Start the Next.js dev server |
| `npm run build` | Production build (Turbopack, type-checked) |
| `npm run start` | Serve the production build |
| `npm run lint` | ESLint (Next core-web-vitals + TypeScript + React Compiler rules) |
| `npm run typecheck` | `tsc --noEmit` (includes tests) |
| `npm run test` | Vitest run (15 files, 108 tests) |
| `npm run test:watch` | Vitest watch mode |

---

## Architecture at a glance

```
Browser ──▶ Next.js origin (http://localhost:3000)
              ├─ /api/*  ──rewrite──▶  BACKEND_ORIGIN /api/*   (Express + Better Auth)
              └─ /payment/{success,failed,cancelled}  ◀── 302 redirects from SSLCommerz callbacks
```

- **Same-origin proxy** (`next.config.ts`): backend cookies remain first-party. `BACKEND_ORIGIN` never reaches the browser.
- **Authentication flow:** Better Auth handles session cookies and sign-in/up/out/password change. For business APIs, `src/lib/api/http.ts` fetches a short-lived JWT from `GET /api/auth/token` (cookie-authenticated), caches it **in memory** (by `exp`) and sends `Authorization: Bearer <jwt>`; a `401` clears the cache, refreshes the token and retries once.
- **Guards are UX only:** `AuthGuard` + `RoleGuard` (`src/lib/auth/guard.tsx`) handle loading, unauthenticated redirects (`/login?next=…`), inactive accounts, forced operator password change and role-area redirects; the backend independently verifies every request.
- **Data fetching:** TanStack Query hooks inside page components; shared loading/error/empty states (`components/shared/states.tsx`); all HTTP lives in `src/lib/api/`.
- **Types:** `src/types/api.ts` mirrors the backend contract (enums, limits, payloads, analytics).

### Project structure

```
src/
├─ app/
│  ├─ (public)/        public marketing/auth/system routes + SiteHeader/SiteFooter layout
│  ├─ (app)/           AuthGuard layout
│  │  ├─ (shared)/     /notifications, /assistant (DashboardShell with user's role)
│  │  ├─ payment/      /payment/success|failed|cancelled
│  │  ├─ dashboard/    CUSTOMER area (RoleGuard CUSTOMER)
│  │  ├─ operator/     OPERATOR area (RoleGuard OPERATOR)
│  │  └─ admin/        ADMIN area (RoleGuard ADMIN)
│  ├─ globals.css      brand/semantic tokens, Tailwind v4 + shadcn bridge
│  ├─ layout.tsx       fonts, metadata, skip link, providers
│  ├─ error.tsx        global error boundary
│  └─ not-found.tsx    404 page
├─ components/
│  ├─ ui/              31 shadcn/ui primitives
│  ├─ auth/ layout/ operator/ payments/ profile/ public/ requests/ shared/ system/
│  └─ providers.tsx    QueryClient, AuthProvider, TooltipProvider, Toaster
├─ lib/
│  ├─ api/             http.ts (fetch, JWT cache, ApiError) + index.ts (typed endpoints)
│  ├─ auth/            session.tsx (AuthProvider), guard.tsx
│  ├─ auth-client.ts   Better Auth browser client
│  ├─ env.ts format.ts status.ts validation.ts nav.ts utils.ts
├─ types/api.ts
└─ test/               setup, MSW server/handlers, fixtures, utils, 15 test suites
public/images/         8 local image assets (6 in active use; 2 reserved/superseded hero photos)
docs/                  Audit, architecture, API, test and traceability documents
```

See [`docs/FRONTEND_ARCHITECTURE.md`](docs/FRONTEND_ARCHITECTURE.md) and
[`docs/PAGE_INVENTORY.md`](docs/PAGE_INVENTORY.md) for details.

---

## Testing

```powershell
npm.cmd run test
```

- **15 files, 108 tests passing** (Vitest + RTL + MSW + axe-core): core formatting/status/validation/HTTP helpers, login & registration (incl. operator temporary-password and inactive-account UX), session refresh/profile resolution, auth/role guards, status badges (+ axe), payment-result verification, operator schedule/collection/recycling forms, AI assistant (incl. failure rollback and 401 session-expiry handling), notifications, public UI (footer contact/social/category links, auth-aware Request Pickup CTA, sort/date helpers, FeaturedCategories “Learn More”), the 4-step request-pickup wizard (step validation, stepper navigation, server-calculates-no-fee-maths review), media components (`RemoteImage` fallback, `ImageUpload` validation/progress/preview), the upload API client (multipart `file` + `purpose=CATEGORY_IMAGE`, Bearer auth, XHR progress, single 401 retry, backend/network errors), and the Admin Categories edit-dialog image replacement flow (current preview, local validation before upload, paired `imageUrl` + `imagePublicId` PATCH preserving all fields, cache refresh).
- MSW handlers mock the backend at the network boundary and return the real `{ success, data }` / `{ success: false, code, message, errors }` envelopes; unmocked requests fail the test. Mocked tests do not prove live external integrations.
- **Not covered automatically:** real-browser E2E (Playwright is not installed; temporary headless Chrome CDP scripts covered public/auth responsive/overflow/name checks), final live backend/provider flows (backend/MongoDB Atlas outage and missing provider credentials), and manual keyboard/screen-reader/contrast accessibility audits. These are tracked honestly in the audit docs.

```powershell
npm.cmd run typecheck
npm.cmd run lint
npm.cmd run test
npm.cmd run build
```

Latest local gate results (2026‑12‑21): typecheck PASS, lint PASS (0 errors, 4 React Compiler warnings from React Hook Form `watch()`), tests PASS 15 files / 108 tests, build PASS (37 pre-rendered entries; 3 dynamic detail routes use Partial Prerender). Headless Chrome CDP hero verification at 1440 / 768 / 390 / 320 px: 0 horizontal overflow, hero image loaded (`hero-green-waste-truck-v2.jpg`), white `h1` readable over the lighter left-side scrim, desktop and mobile screenshots reviewed.

---

## Documentation (`docs/`)

| Document | Contents |
| --- | --- |
| [`ASSIGNMENT-10.md`](docs/ASSIGNMENT-10.md) | Frontend-applicable requirements & rules (Assignment 10) |
| [`API_CONTRACT.md`](docs/API_CONTRACT.md) | Frontend-facing HTTP contract: auth/JWT flow, envelopes, errors, endpoints, key shapes |
| [`DATA_MODEL.md`](docs/DATA_MODEL.md) | Enums, status constants, interfaces, units, validation invariants |
| [`REQUIREMENT_TRACEABILITY.md`](docs/REQUIREMENT_TRACEABILITY.md) | Every requirement → implementation → API → test evidence → status |
| [`INITIAL_FRONTEND_AUDIT.md`](docs/INITIAL_FRONTEND_AUDIT.md) | Starting state, gaps, risks and implementation phases |
| [`FRONTEND_ARCHITECTURE.md`](docs/FRONTEND_ARCHITECTURE.md) | Routing, rendering, auth, data-fetching, API layer, testing architecture |
| [`DESIGN_SYSTEM.md`](docs/DESIGN_SYSTEM.md) | Tokens, measured contrast ratios, typography, components, imagery |
| [`PAGE_INVENTORY.md`](docs/PAGE_INVENTORY.md) | All routes with access, purpose, APIs, states and role matrix |
| [`FRONTEND_API_MAPPING.md`](docs/FRONTEND_API_MAPPING.md) | Client function → endpoint → backend module → UI consumer |
| [`ACCESSIBILITY_CHECKLIST.md`](docs/ACCESSIBILITY_CHECKLIST.md) | WCAG 2.2 AA checklist with evidence and pending manual checks |
| [`FRONTEND_TEST_PLAN.md`](docs/FRONTEND_TEST_PLAN.md) | Tooling, suite inventory, coverage matrix, gaps, conventions |
| [`FINAL_FRONTEND_AUDIT.md`](docs/FINAL_FRONTEND_AUDIT.md) | Earlier gate results, findings fixed, blocked items, live verification checklist |
| [`FRONTEND_AUDIT.md`](docs/FRONTEND_AUDIT.md) | Independent audit incl. Admin Categories image-upload workflow, frontend defects vs backend seeded-data issue, residual limits |
| [`FRONTEND_IMPLEMENTATION_REPORT.md`](docs/FRONTEND_IMPLEMENTATION_REPORT.md) | Implementation/change report for the audit-repair pass (upload progress, auth/session fixes, page wrappers, public polish, tests) |
| [`FRONTEND_TEST_REPORT.md`](docs/FRONTEND_TEST_REPORT.md) | Final gate results, suite inventory, live/headless evidence, blocked checks and re-verification checklist |

---

## Verification status (honest summary)

| Item | Status |
| --- | --- |
| TypeScript, ESLint, Vitest (15 files / 108 tests), Next production build | **PASS** |
| Frontend implementation against documented backend contract | **PASS** (tests mock the API; code reviewed against backend source; real XHR progress path covered by mocked XHR tests) |
| Admin Categories image-upload workflow (frontend) | **PASS** — `POST /api/uploads` multipart `file` + `purpose=CATEGORY_IMAGE` with Bearer auth, XHR progress/validation/success/failure UI, paired `imageUrl` + `imagePublicId` PATCH, cache invalidation, `RemoteImage` fallback; one real Cloudinary upload for Plastic verified live earlier |
| Live end-to-end flows with running backend | **PARTIAL** — earlier live admin login, real Plastic Cloudinary upload (displayed in admin/homepage/`/waste-categories`) and one live Gemini reply succeeded; later backend/MongoDB Atlas outage blocked final full-role and 5-category live checks. Latest live `GET /api/categories` check succeeded and confirmed the seeded data below |
| Google OAuth, SSLCommerz payments, full live Gemini coverage | **BLOCKED** on provider credentials (one live Gemini reply observed earlier) |
| Remaining 4 seeded category images (E-Waste, Glass, Metal, Paper) | **BLOCKED by backend seed data, not a frontend defect** — live `GET /api/categories` returns `https://placehold.co/600x400/png?text=<Name>` for these four categories plus seed `imagePublicId` values; only Plastic has a real Cloudinary URL. Frontend renders the backend-returned `imageUrl` and shows `RemoteImage` branded fallback if loading fails. Upload a real image via Admin Categories (`POST /api/uploads` purpose `CATEGORY_IMAGE` → paired `imageUrl` + `imagePublicId` PATCH) for each category; no Cloudinary data is fabricated |
| Headless Chrome CDP responsive/a11y checks (public/auth routes, 320–1440 px) | **PASS** — 8 routes × 4 viewports, 0 horizontal overflow, 0 images without alt, 0 unnamed icon buttons/links, 1 visible `h1` |
| Playwright E2E, authenticated-route browser sweep, manual keyboard/SR/contrast audit | **BLOCKED** (Playwright not installed; backend/DB outage; manual audit outstanding) |
| Admin request-action component tests & broader axe coverage | **PARTIAL** (implemented; tests outstanding — see `FINAL_FRONTEND_AUDIT.md` §6) |

### Running against the live backend

1. Start the Express backend with MongoDB, seeded admin/categories/areas/recycling centers, and `FRONTEND_URL=http://localhost:3000`.
2. Set `.env.local` (`BACKEND_ORIGIN`, optional Google/contact flags) and run `npm.cmd run dev`.
3. Follow the smoke checklist in [`docs/FINAL_FRONTEND_AUDIT.md`](docs/FINAL_FRONTEND_AUDIT.md) §7 (health, register/login → role redirect, operator temp-password flow, category/area CRUD, request → approve → schedule → collection → payment → recycling → complete, notifications, assistant) and the Admin Categories image-upload re-verification checklist in [`docs/FRONTEND_TEST_REPORT.md`](docs/FRONTEND_TEST_REPORT.md) §5.

---

## Notes on the repository

- No commits or push were made in this work.
- The backend repository `C:\Projects\waste-resycle-server` was **not modified**; its docs and source were used read-only as the contract authority. Its database still contains four seeded placeholder category images (`https://placehold.co/600x400/png?text=…` URLs with seed `imagePublicId` values), confirmed by a live `GET /api/categories` response; only Plastic has a real Cloudinary image. The frontend renders backend-returned URLs (the grey "E-Waste / Glass / Metal" cards are those placeholder images, not a frontend rendering bug) and shows a branded `RemoteImage` fallback when a remote image fails to load. Replace them by uploading real images through Admin Categories; the frontend never fabricates Cloudinary URLs/publicIds.
- Hero photo cache note: the current hero asset is `public/images/hero-green-waste-truck-v2.jpg` (referenced by `src/app/(public)/page.tsx` and OpenGraph metadata in `src/app/layout.tsx`). The `-v2` filename is intentional cache-busting because the photo at `public/images/hero-green-waste-truck.jpg` was replaced in place and browsers/Next Image optimizer kept serving the old cached image under the original URL. The original `hero-green-waste-truck.jpg` and `hero-collection-bins.jpg` are reserved/unused assets.
- `next dev` may re-add the `AGENTS.md` Next.js note block and emit upgrade reminders — that is expected harness behavior, not part of the app.
