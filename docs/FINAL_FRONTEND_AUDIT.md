# LOOPWISE — Final Frontend Audit

> **Audit dates:** 2026‑12‑18 (initial final audit) and **2026‑12‑20** (full Assignment‑10 / CAT_0014 specification gap-audit pass).
> **Scope:** `C:\Projects\waste-resycle-frontend` (Next.js 16 App Router frontend).
> The Express backend at `C:\Projects\waste-resycle-server` was read only as the
> contract source and was **not modified**.
> **Statuses used:** `PASS` (implemented and verified by the evidence named), `PARTIAL`
> (implemented, evidence or literal wording incomplete), `BLOCKED` (cannot be verified here —
> missing backend/credentials/tooling), `FAIL` (not met).

---

## 1. Final quality-gate results (executed 2026‑12‑20)

| Gate | Command | Result | Detail |
| --- | --- | --- | --- |
| TypeScript | `npm.cmd run typecheck` | **PASS** | `tsc --noEmit` — 0 errors (includes `src/test`) |
| ESLint | `npm.cmd run lint` | **PASS** | 0 errors, 4 warnings — all `react-hooks/incompatible-library` compiler-skip notices for React Hook Form `watch()` in `admin/areas`, `admin/categories`, `admin/operators` and `dashboard/request-pickup` |
| Unit/component tests | `npm.cmd run test` | **PASS** | **11 test files, 91 tests passed**, 0 failed (Vitest 5 + RTL + MSW 3 + axe-core; ~69 s in the final run). `testTimeout` raised to 30 s and Testing Library `asyncUtilTimeout` to 5 s to remove full-suite CPU-contention flakiness. |
| Production build | `npm.cmd run build` | **PASS** | Next.js 16.5.3 (Turbopack), compiled + TypeScript OK, `Generating static pages (37/37)`. 34 `page.tsx` routes; static `○` for all except the 3 dynamic detail routes (`/dashboard/requests/[id]`, `/operator/requests/[id]`, `/admin/requests/[id]`) which are Partial Prerender `◐` |

No gate was skipped. `Playwright` is not installed, so no browser E2E gate exists.

---

## 2. What was delivered

| Area | Routes / components | Status |
| --- | --- | --- |
| Public site | `/`, `/about`, `/services`, `/waste-categories`, `/privacy-policy`, `/terms`. Home: hero with **Request Waste Pickup** + **Explore Services**, live active categories with **Learn More**, Why Choose Us, **5-step How It Works**, **Recycling Awareness**, live service areas, CTA. Services: static workflow plus **live Admin-created categories** (`ServiceCategories`) and auth-aware Request Pickup CTA. Waste categories: `?category=` opens the detail modal, `?search=` seeds search, Request Pickup CTA in hero and modal | PASS |
| Site chrome | Header: brand, Home/About/Services/Waste categories, auth-aware Login/Register or Dashboard button + profile dropdown (Dashboard, Profile, Notifications, Logout), mobile Sheet with account card. Footer: brand, description, quick links, **dynamic active waste-category links**, contact **email + phone**, **social links (latest X logo inline SVG, Facebook, Instagram)**, Privacy Policy, Terms, static copyright | PASS |
| Authentication | Better Auth browser client only; login/register (customer-only, no role selector), optional Google button gated by `NEXT_PUBLIC_GOOGLE_AUTH_ENABLED`, `/auth/continue`, memory-only JWT from `GET /api/auth/token`, Bearer injection, single retry on 401, logout clears token cache + query cache | PASS (live flow BLOCKED) |
| Guards & roles | Exactly `ADMIN`, `OPERATOR`, `CUSTOMER`; `AuthGuard` (loading, unauthenticated → login with `next`, inactive → `/access-denied?reason=inactive`, operator temp password → `/operator/profile?changePassword=1`); `RoleGuard` per area → `/access-denied`; safe same-role `?next=` only | PASS |
| Customer | `/dashboard` (6 server-backed stat cards: total, pending, scheduled, completed collections, waste collected, amount paid + recent requests + status overview), `/dashboard/request-pickup` (**4-step wizard** with Step‑4 review and no browser fee arithmetic), `/dashboard/requests` (search, status, sort, created-date range, pagination), `/dashboard/requests/[id]`, `/dashboard/payments` (search, status, sort, date range, pagination, detail dialog), `/dashboard/profile` | PASS (live payment BLOCKED) |
| Payment result verification | `/payment/success`, `/payment/failed`, `/payment/cancelled` re-fetch request + payments; only backend-confirmed state shown; pending/failed/cancelled/neutral/error states covered by 8 tests | PASS (tested with MSW; live SSLCommerz BLOCKED) |
| Operator | `/operator/dashboard` (cards + charts), `/operator/requests` (assigned-only list with request number, customer, **pickup address, preferred date/slot, categories, estimated total weight**, status, payment; search/status/sort/date range/pagination), `/operator/requests/[id]` (schedule / collection / recycling / complete), `/operator/recycling` (paid queue, search/sort/pagination), `/operator/profile` | PASS |
| Admin | `/admin/dashboard` (cards + 5 charts + analytics charts), `/admin/categories` (CRUD, required image upload, used-delete disabled, search/status/sort), `/admin/areas` (CRUD, search/status/sort), `/admin/operators` (CRUD, temp password, active filter, search/sort, detail dialog with stats + recent assigned requests), `/admin/requests` (search, status, payment status, sort incl. `status`, date range, pagination), `/admin/requests/[id]`, `/admin/profile` | PASS (request-action component tests outstanding — PARTIAL) |
| Shared | `/notifications` (All/Unread, type filter, mark read / all read, role-specific request links), `/assistant` (1500-char limit, 20-message/12,000-char trim, rollback + draft restore, model label) | PASS |
| System | `/unauthorized`, `/access-denied`, `not-found.tsx`, `error.tsx`; 404 and error boundary in brand layout | PASS |
| Design system | Exact brand tokens (`--forest #163B32`, `--limestone #F2F0E7`, `--lime #C7E36B`, `--carbon #202A26`, `--white #FFFFFF`, `--muted #758078`, `--border #E2E7E1`), `--muted-strong` for secondary text, semantic status colours, Plus Jakarta Sans / DM Sans / IBM Plex Mono, subtle `lw-header-in` / `lw-fade-up` / `lw-fade-in` keyframes with stagger delays, reduced-motion rule, focus utilities | PASS (real-browser visual QA BLOCKED) |
| Testing | 11 files / 91 tests: core helpers & contract constants, login, register, guards, status badge + axe, payment result, operator forms, assistant, notifications, public UI (footer/CTA/sort/date/FeaturedCategories), request-pickup wizard | PASS (coverage gaps listed in §6) |
| Documentation | 12 required `docs/*.md` files + rewritten `README.md` | PASS |

Detailed requirement-by-requirement evidence: [`REQUIREMENT_TRACEABILITY.md`](./REQUIREMENT_TRACEABILITY.md).

---

## 3. Status summary (69 tracked requirements)

| Status | Count | Meaning here |
| --- | --- | --- |
| `PASS` | 58 | Implemented; verified by automated tests (MSW-mocked API) and/or code review + typecheck/build as noted in the traceability evidence column |
| `PARTIAL` | 4 | AUTH-004 (JWT client logic works in tests; live token flow not exercised), UI-007 (responsive classes present; no browser viewport automation), ADM-006 (admin request action rules implemented per status; no dedicated component test yet), A11Y-003 (axe-core only on `StatusBadge`) |
| `BLOCKED` | 7 | AUTH-007 (Google OAuth live), AUTH-011 (live auth E2E), CUS-009 (live SSLCommerz payment), PAY-002 (real gateway redirect/IPN), A11Y-004 (manual browser/keyboard/screen-reader audit), TEST-005 (Playwright not installed), LIVE-001 (live backend integration) |
| `FAIL` | 0 | — |

---

## 4. Findings discovered and fixed during the audits

### 4.1 First audit pass (2026‑12‑18)

1. **Operator request list read data the backend does not return.**
   `GET /api/operator/requests` serializes `RequestBase + customer + assignedOperator`
   (`request.serializer.ts#serializeRequestList`); it does **not** include a `recycling`
   progress summary (only `GET /api/operator/recycling` adds it). The frontend had typed
   `listOperatorRequests` as `Paginated<RequestListRecycling>`. **Fix:** typed as
   `Paginated<RequestListItem>`; recycling progress stays on `/operator/recycling` and the detail page.
2. **Pickup form did not map server field-validation errors.**
   **Fix:** pure helper `mapPickupServerFieldErrors` in `src/lib/validation.ts`, wired into the submit
   `catch` in `src/app/(app)/dashboard/request-pickup/page.tsx` with step jump to the offending step
   and unit test in `src/test/core.test.ts`.
3. **Upload response envelope / field names corrected in docs** (`{ upload: UploadedAsset }`;
   request items use `wasteImageUrl` + `imagePublicId`).
4. **Other doc accuracy corrections** (React Query retry defaults, no prerender-time `new Date()`
   under `cacheComponents`, shadcn/ui primitive count 31).

### 4.2 Full-spec gap-audit pass (2026‑12‑20)

Checked every frontend requirement of the full Assignment‑10 / CAT_0014 specification against the code.
Real mismatches found and fixed:

1. **Footer was a static server component with email only.** Now a client component
   (`src/components/layout/site-footer.tsx`) with contact **phone + email** (`NEXT_PUBLIC_CONTACT_EMAIL`,
   `NEXT_PUBLIC_CONTACT_PHONE`), social links using inline SVG brand icons
   (`src/components/shared/social-icons.tsx` — latest X logo, Facebook, Instagram; `NEXT_PUBLIC_SOCIAL_*`
   URLs), **dynamic active waste-category links** from `GET /api/categories` (`?category=<id>` links that
   open the category detail modal), quick links, Privacy Policy, Terms and static copyright.
2. **Header lacked the Dashboard button + profile dropdown.** Rewritten: brand, Home/About/Services/Waste
   categories, auth-aware Login/Register or Dashboard button (role-specific home) + avatar dropdown
   (Dashboard, Profile, Notifications, Logout), plus mobile Sheet with account card and Logout.
3. **Home page was missing spec sections.** Added hero CTAs **Request Waste Pickup** (auth-aware) and
   **Explore Services** (`/services`), **5-step How It Works**, **Recycling Awareness** section with local
   imagery and recyclable/non-recyclable explanation, “Learn More” links on live category cards, live
   coverage areas, CTA, and subtle fade-up animations with stagger delays.
4. **Services page was fully static.** Added live Admin-created categories section
   (`src/components/public/service-categories.tsx`) with loading/error/empty states, “Learn More” links
   and auth-aware Request Pickup CTA in the hero and bottom CTA.
5. **Waste-categories page did not react to query parameters and lacked CTAs.** `?category=` now opens
   the detail modal (from footer links / Learn More cards), `?search=` seeds the search box, the detail
   modal and hero have Request Pickup CTAs; the `useSearchParams` consumer is wrapped in `<Suspense>`
   for Next 16 `cacheComponents`.
6. **Request-pickup form was a single long page, not a 4-step wizard.** Rebuilt as a 4-step wizard:
   1) Waste items, 2) Pickup details, 3) Photos & notes, 4) Review & submit — per-step validation,
   accessible stepper (`aria-current="step"`, completed steps clickable), edit links on review, submit
   payload and server field-error mapping preserved. **No browser fee arithmetic:** a temporary
   `src/lib/fees.ts` client estimator was deleted; Step 4 shows each item's unit price and estimated
   weight plus an explicit “calculated by the server” notice, and `estimatedFee` is displayed only from
   the server response after submit. Covered by `request-pickup-wizard.test.tsx` (3 tests), including an
   assertion that no client-computed fee amount appears.
7. **Operator request list was missing spec columns and sort/date controls.** Added pickup address, categories,
   estimated total weight (and estimated weight per list item from server `items`), sort control
   (`createdAt|updatedAt|preferredDate|estimatedFee|finalFee` — backend whitelist, no `status` sort for
   operators) and `startDate`/`endDate` filters.
8. **List pages lacked sorting / date-range filters (Challenge 1).** Added reusable
   `SortSelect` + `parseSortValue` (`src/components/shared/sort-select.tsx`) and `DateRangeFilter`
   (`src/components/shared/date-range-filter.tsx`) wired to backend-whitelisted sort fields:
   - `/dashboard/requests`: `createdAt|updatedAt|preferredDate|estimatedFee|finalFee` + date range
   - `/dashboard/payments`: `createdAt|updatedAt|paidAt|amount` + date range
   - `/operator/requests`: `createdAt|updatedAt|preferredDate|estimatedFee|finalFee` + date range
   - `/admin/requests`: adds `status` sort + date range (plus `paymentStatus` filter already present)
   - `/admin/categories`: `name|pricePerKg|status|createdAt|updatedAt`
   - `/admin/areas`: `areaName|cityOrDistrict|status|createdAt|updatedAt`
   - `/admin/operators`: `name|email|createdAt|updatedAt`
9. **Customer dashboard cards did not name every backend metric.** Now six explicit server-backed cards:
   Total requests, Pending requests, Scheduled pickups, Completed collections, Waste collected (paid),
   Amount paid — plus recent requests and status overview.
10. **Motion utilities were missing** (header referenced `animate-header-in`). Added `lw-header-in`,
    `lw-fade-up`, `lw-fade-in` keyframes and `animate-*` / stagger-delay utilities in `globals.css`,
    all collapsed by the existing `prefers-reduced-motion` rule.
11. **Test-suite robustness.** `testTimeout` 30 s and `configure({ asyncUtilTimeout: 5000 })` removed
    intermittent full-suite timeouts caused by CPU contention (previously one assistant test timed out
    at 15 s under full-suite load).
12. **Docs / env template updated** with the new `NEXT_PUBLIC_CONTACT_*` and `NEXT_PUBLIC_SOCIAL_*`
    variables (placeholder defaults must be replaced with real contact details in deployment).

---

## 5. Honest limitations that remain

| Item | Why it is not a full PASS | Recommendation |
| --- | --- | --- |
| Step‑4 “estimated cost” total before submit | The spec wording asks the review step to show estimated cost from current pricing. This frontend deliberately performs **no browser fee arithmetic**, and the backend exposes no pricing-quote/preview endpoint — `estimatedFee` exists only after `POST /api/customer/requests`. Step 4 shows per-item unit prices, estimated weights, and a server-calculates notice instead (`PARTIAL` against literal wording; tracked in traceability under CUS-002). | Ask backend for a quote/preview endpoint (or accept the unit-price + server-notice design, which the team chose). |
| Operator / admin profile image upload & profile edit | Backend exposes only customer profile `GET/PATCH /api/customer/profile`; operator/admin `PATCH` and profile-image upload endpoints do not exist. Operator/admin profile pages show account info + change-password form. | Backend capability gap; no frontend fix possible without modifying backend. |
| Dynamic copyright year | Next 16 `cacheComponents` rejects `new Date()` during prerender of the footer; copyright is static `© LOOPWISE. All rights reserved.` | Static year is acceptable; or inject year from a server component at request time if layout rendering changes. |
| Contact email/phone and social URLs have env defaults | Defaults (`hello@loopwise.example`, `+880 1700-000000`, `x.com/loopwise`, …) are placeholders so the footer never renders empty; production values must be set in `.env.local`. | Configure real values in deployment env. |
| Pre-submit fee, live backend, providers, Playwright, axe coverage, admin action tests | See §3 (`BLOCKED`/`PARTIAL` rows) and §7. | Run the live checklist in §8 when backend/credentials exist. |

---

## 6. Blocked verification (not claimed as passing)

| Item | Why blocked | What is verified instead |
| --- | --- | --- |
| Live backend integration (`LIVE-001`, `AUTH-011`) | No Express/MongoDB process running here and no seeded database; backend `.env`/provider credentials unavailable | Contract mirrored from backend source; every request goes through the typed client; MSW mocks implement the documented envelopes in 11 component test files + pure-helper tests |
| Google OAuth (`AUTH-007`) | No Google client credentials | Button appears only when `NEXT_PUBLIC_GOOGLE_AUTH_ENABLED=true`; `authApi.signInSocial` wired to Better Auth; `/auth/continue` handles post-OAuth session resolution (code review) |
| Cloudinary uploads (categories/profile/waste/proof) | Cloudinary credentials absent | `ImageUpload` validates type/size, posts multipart to `/api/uploads`, stores `{url, publicId}` pairs; category save requires paired url+publicId (code review) |
| SSLCommerz payment (`CUS-009`, `PAY-002`) | Merchant sandbox credentials absent; gateway redirect cannot be exercised | Session creation + `gatewayPageUrl` navigation + `409 PAYMENT_PENDING` resume path implemented; **8 tests** prove result pages only trust server-verified state |
| Gemini assistant live replies | Gemini API key absent | 5 tests cover suggestion send, history, model label, rollback/draft restore, length limit, 20-message/12,000-char trim; backend 429/503/504 messages surfaced via `getErrorMessage` |
| Playwright E2E + real-browser accessibility/responsive checks (`TEST-005`, `A11Y-004`, `UI-007`) | `@playwright/test` not installed; no browser session | Automated axe check on `StatusBadge`; numerical contrast measurements for tokens; RTL + jsdom tests for behaviour; manual checklist in [`ACCESSIBILITY_CHECKLIST.md`](./ACCESSIBILITY_CHECKLIST.md) |

> **Honest note:** PASS rows backed by code review or MSW-mocked tests demonstrate the
> frontend behaves as designed against the **documented/source-derived contract**. They do
> not substitute for a smoke test against a running backend with real credentials.

---

## 7. Known gaps & follow-ups

| # | Gap | Severity | Next step |
| --- | --- | --- | --- |
| 1 | Pre-submit estimated-fee total not shown (no browser arithmetic; no backend quote endpoint) | Medium (spec wording) | Decide with backend owner: add quote endpoint, or keep unit-price + server-calculates notice | 
| 2 | Admin request detail action-gating has no dedicated component test (ADM-006 `PARTIAL`) | High | Add RTL/MSW tests: approve only from `REQUESTED` with active operator; reject reason 3–500 and only `REQUESTED|APPROVED`; reassign only `APPROVED|SCHEDULED`; cancel only `REQUESTED|APPROVED|SCHEDULED`; delete disabled per eligibility rules; server conflict messages shown |
| 3 | Live E2E smoke against running backend + credentials | High | Follow checklist in §8 once backend and provider credentials exist |
| 4 | Playwright E2E suite (public → register → login → request → operator flow → admin flow; payment result pages; notifications; assistant) | High | Install `@playwright/test`, add config with `webServer`, auth storage state; mark payment/provider flows as gated tests |
| 5 | List pages, admin CRUD dialogs and dashboards still have no component tests (wizard and public UI now covered) | Medium | Add RTL/MSW tests using fixtures in `src/test/fixtures.ts` (see test plan §7) |
| 6 | Automated axe coverage only on `StatusBadge` | Low | Run `expectNoAxeViolations` on login/register forms, payment result, operator forms, assistant, notifications, footer |
| 7 | `--chart-3` (`#6FA08C`) is 2.96:1 on white (non-text graphics guideline 3:1) | Low | Darken to ≈ `#4F8A75` or restrict to elements with direct labels; charts already include legends/summaries |
| 8 | 4 ESLint React Compiler warnings from RHF `watch()` | Low | Non-blocking; optionally migrate those forms to `useWatch` / `Controller` |
| 9 | Manual browser keyboard/screen-reader/zoom/contrast-pixel audit (`A11Y-004`) | Medium | Execute checklist in `ACCESSIBILITY_CHECKLIST.md` |
| 10 | Typed client helpers exported but not consumed by views: `getHealth`, `getCustomerAnalytics`, `getAdminCategory`, `getAdminArea` | Low | Keep for completeness or wire into views when needed |

---

## 8. Live verification checklist (to run when the backend is available)

```powershell
# 1. Backend (separate repo, do not modify), with MongoDB + seeded admin/categories/areas
cd C:\Projects\waste-resycle-server
npm.cmd run dev          # http://localhost:5000, FRONTEND_URL should be http://localhost:3000

# 2. Frontend
cd C:\Projects\waste-resycle-frontend
Copy-Item .env.example .env.local   # set BACKEND_ORIGIN=http://localhost:5000, NEXT_PUBLIC_APP_URL=http://localhost:3000, real contact/social values
npm.cmd run dev          # http://localhost:3000
```

Smoke checklist:

1. `/api/health` through the Next proxy returns the backend health payload.
2. Register a new account → lands on `/dashboard` with role `CUSTOMER` only; login as seeded admin → `/admin/dashboard`; create an operator → login shows forced redirect to `/operator/profile?changePassword=1`; change password unlocks operator APIs.
3. Header shows Login/Register signed out and Dashboard + profile dropdown (Dashboard/Profile/Notifications/Logout) signed in; footer shows phone/email, social links and live category links that open the category modal on `/waste-categories`.
4. Admin creates/has active categories + areas; home, `/services` and `/waste-categories` show them; price display only from API.
5. Customer walks through the 4-step pickup wizard with an image (Cloudinary needed) → review step shows unit prices/weights and no client fee → submit → appears in `/dashboard/requests` and admin `/admin/requests`; admin approves with operator; operator sees address/categories/estimated weight in `/operator/requests` and schedules; operator records collection; customer pays via SSLCommerz sandbox → returns to `/payment/success` and page verifies `PAID`; admin/customer see pending → paid transitions; operator records recycling (weights equal collected weight) → complete; status reaches `COMPLETED`.
6. Sorting, date-range filters and pagination work on customer/operator/admin list pages and match backend query parameters.
7. Notifications appear for each role with correct request links and unread counts; mark read / all read.
8. Assistant replies with Gemini configured; error states shown when provider key is missing.
9. `GET /api/auth/token` returns a JWT and business calls succeed with `Authorization: Bearer`.

---

## 9. Files changed during the audit passes

### 2026‑12‑18 pass
- `src/lib/api/index.ts` — `listOperatorRequests` returns `Paginated<RequestListItem>`; admin requests list typed `RequestListItem`.
- `src/app/(app)/operator/requests/page.tsx` — removed recycling progress column (not provided by `/api/operator/requests`).
- `src/lib/validation.ts` — added `mapPickupServerFieldErrors`.
- `src/app/(app)/dashboard/request-pickup/page.tsx` — maps server `errors[].path` onto form fields on submit failure.
- `src/test/core.test.ts` — added test for `mapPickupServerFieldErrors`.
- `docs/*.md` — all 12 required documents authored and corrected against backend source.
- `README.md` — replaced create-next-app scaffold with project documentation.

### 2026‑12‑20 full-spec gap-audit pass
- **New components:** `src/components/shared/sort-select.tsx`, `src/components/shared/date-range-filter.tsx`,
  `src/components/shared/social-icons.tsx`, `src/components/public/request-pickup-cta.tsx`,
  `src/components/public/service-categories.tsx`.
- **Rewritten:** `src/components/layout/site-header.tsx` (profile dropdown, mobile account actions),
  `src/components/layout/site-footer.tsx` (phone, social, dynamic category links),
  `src/app/(public)/page.tsx` (5 steps, Recycling Awareness, CTAs, animations),
  `src/app/(public)/waste-categories/page.tsx` (`?category=` / `?search=` via Suspense, CTAs),
  `src/app/(app)/dashboard/request-pickup/page.tsx` (4-step wizard, review, no fee arithmetic).
- **Updated pages:** `src/app/(public)/services/page.tsx` (live categories + CTA),
  `src/components/public/home-sections.tsx` (Learn More links),
  `src/app/(app)/dashboard/page.tsx` (six stat cards),
  `src/app/(app)/dashboard/requests/page.tsx`, `src/app/(app)/dashboard/payments/page.tsx`,
  `src/app/(app)/operator/requests/page.tsx` (columns + sort/date),
  `src/app/(app)/admin/requests/page.tsx`, `src/app/(app)/admin/categories/page.tsx`,
  `src/app/(app)/admin/areas/page.tsx`, `src/app/(app)/admin/operators/page.tsx` (sort/date controls).
- **Lib / config:** `src/lib/nav.ts` (`roleProfilePath`), `src/lib/env.ts` + `.env.example`
  (contact phone/email, social URLs), `src/app/globals.css` (subtle animation keyframes/utilities),
  `vitest.config.mts` (`testTimeout: 30000`), `src/test/setup.ts` (`asyncUtilTimeout: 5000`);
  deleted `src/lib/fees.ts` (client fee estimator — must not be used).
- **Tests added:** `src/test/public-ui.test.tsx` (10 tests), `src/test/request-pickup-wizard.test.tsx` (3 tests) → **11 files, 91 tests**.
- **Docs updated:** `README.md`, `docs/FINAL_FRONTEND_AUDIT.md`, `docs/REQUIREMENT_TRACEABILITY.md`,
  `docs/PAGE_INVENTORY.md`, `docs/FRONTEND_TEST_PLAN.md`, `docs/DESIGN_SYSTEM.md`,
  `docs/FRONTEND_ARCHITECTURE.md`.

---

## 10. Verdict

- **Frontend implementation:** covers the frontend requirements of the Assignment‑10 specification across all
  required routes, roles, states, design tokens, API integration and docs; `typecheck`, `lint`, `test`
  (**91/91**) and `build` (37/37 entries) pass.
- **Contract fidelity:** verified against backend source; data mismatches found in both audit passes were
  fixed (operator list typing, pickup server-error mapping, operator list columns, list sort/date parameters
  matching backend whitelists).
- **Honest partial/blocked items:** pre-submit fee total (no browser arithmetic, no backend quote endpoint),
  operator/admin profile editing (no backend endpoint), live backend, Google OAuth, Cloudinary, SSLCommerz,
  Gemini, Playwright and real-browser accessibility checks — explicitly reported as `PARTIAL`/`BLOCKED`
  and not claimed as passing.
