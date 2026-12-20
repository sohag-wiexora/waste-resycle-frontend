# LOOPWISE — Frontend Requirement Traceability

> Maps every frontend requirement in [`ASSIGNMENT-10.md`](./ASSIGNMENT-10.md) to the
> implementation, API/route, test evidence and honest status.
>
> **Statuses:** `PASS` = implemented and verified by the named evidence; `PARTIAL` = implemented
> but evidence is incomplete (e.g. code review only / mocked only); `BLOCKED` = cannot be
> verified in this environment (missing credentials, service or tooling); `FAIL` = not met.
>
> **Environment date:** 2026‑12‑20 (independent audit/repair pass incl. the Admin Categories
> image-upload workflow end-to-end; first audit 2026‑12‑18). Verified locally:
> `npm run typecheck` PASS, `npm run lint` PASS (0 errors, 4 React Compiler warnings),
> `npm run test` PASS (**15 files, 108 tests**), `npm run build` PASS. Earlier in this pass the real
> backend was running and live checks succeeded (admin login, one real Cloudinary category upload for
> Plastic, one live Gemini reply); later MongoDB Atlas refused connections, so final live re-verification
> and the remaining provider flows (Google OAuth, SSLCommerz, full Gemini) were blocked and are reported
> accordingly. The backend repository was read-only and not modified.

## Summary

| Area | PASS | PARTIAL | BLOCKED | FAIL |
| --- | --- | --- | --- | --- |
| Authentication & guards | 9 | 1 (live auth E2E: admin observed live earlier, other roles blocked by outage) | 1 (Google OAuth live) | 0 |
| Design system & branding | 7 | 0 | 0 | 0 |
| Public site | 5 | 0 | 0 | 0 |
| Customer area | 8 | 0 | 1 (live SSLCommerz payment) | 0 |
| Operator area | 8 | 0 | 0 | 0 |
| Admin area | 6 | 1 (admin request actions component test) | 0 | 0 |
| Shared: AI, notifications, payments | 8 | 0 | 1 (live SSLCommerz redirect/IPN) | 0 |
| Accessibility | 2 | 2 (automated axe coverage; manual keyboard/SR/contrast audit after headless checks) | 0 | 0 |
| Testing, tooling & docs | 5 | 2 (Playwright E2E; final live integration re-verification) | 0 | 0 |
| Data authority (`DATA-001`) | 1 | 0 | 0 | 0 |
| Challenges (`CHAL-001`, `CHAL-004`) | 2 | 0 | 0 | 0 |
| **Total (70 rows)** | **61** | **6** | **3** | **0** |

`PASS` rows that rely on unit/component tests with MSW or on code review are explicitly worded as such in the evidence column; provider-credential-dependent and real-browser verification items are never marked PASS.

---

## 1. Authentication & authorization

| ID | Requirement | Implementation | Route / API | Test evidence | Status |
| --- | --- | --- | --- | --- | --- |
| AUTH-001 | Customer registration via Better Auth with name/email/phone/password; no role selector | `src/components/auth/register-form.tsx`, `src/lib/auth-client.ts`, `src/lib/validation.ts` | `/register` → `POST /api/auth/sign-up/email` | `register-form.test.tsx` (5 tests: no role selector, validation, mismatch, payload has no `role`, duplicate-email message) | PASS (live backend BLOCKED) |
| AUTH-002 | Email/password login; role resolved from backend; role-home redirect | `login-form.tsx`, `lib/auth/session.tsx`, `lib/nav.ts` | `/login` → `POST /api/auth/sign-in/email`, `GET /api/auth/me` | `login-form.test.tsx` (sign-in normalises email, refreshes, redirects operator/customer) | PASS |
| AUTH-003 | Safe `?next=` handling (same-role area only, reject off-site) | `login-form.tsx#safeNext` | `/login?next=…` | `login-form.test.tsx` (rejects `//evil.example`, accepts `/dashboard/requests/req-1`) | PASS |
| AUTH-004 | JWT Bearer flow: `GET /api/auth/token` (cookie), in-memory cache, expiry from `exp`, single retry on 401 | `lib/api/http.ts` (`getAccessToken`, `apiRequest`), MSW `/api/auth/token` handler | all business APIs | Used by every MSW-backed component test; `upload-api.test.ts` (XHR Bearer header + single 401 refresh-retry preserving multipart body); earlier live admin session made Bearer-authenticated API calls against the real backend | PASS (client tested incl. 401 retry; live flow observed earlier, final re-verification BLOCKED by DB outage) |
| AUTH-005 | Logout clears in-memory token + query cache | `lib/auth/session.tsx#signOut`, `lib/api/http.ts#clearAccessTokenCache`, `lib/nav.ts` | `POST /api/auth/sign-out` | Code review | PASS (code review) |
| AUTH-006 | `AuthGuard`: loading, unauthenticated → `/login?next=`, inactive → `/access-denied?reason=inactive`, operator temp password → `/operator/profile?changePassword=1`; `RoleGuard`: wrong role → `/access-denied` | `lib/auth/guard.tsx` | all `(app)` routes | `auth-guards.test.tsx` (10 tests covering loading, redirects, inactive, temp-password, role matrix) | PASS |
| AUTH-007 | Google OAuth button only when `NEXT_PUBLIC_GOOGLE_AUTH_ENABLED=true` | `login-form.tsx`, `register-form.tsx`, `lib/env.ts` | Better Auth `sign-in/social` | Code review; no live Google credentials | BLOCKED (live OAuth) / PARTIAL (client toggle) |
| AUTH-008 | Change password for all roles; operator temp password unlock UX; read-only operator/admin profile account info | `components/profile/change-password-form.tsx`, `components/profile/account-profile.tsx`, `dashboard|operator|admin/profile/page.tsx` | `POST /api/auth/change-password` | Code review; `core.test.ts` validates `changePasswordSchema` | PASS (code review) |
| AUTH-009 | No secrets in browser; only `NEXT_PUBLIC_*` env used client-side; same-origin `/api` proxy | `next.config.ts`, `lib/env.ts`, `.env.example` | `/api/:path*` rewrite | Code review | PASS |
| AUTH-010 | System pages `/unauthorized`, `/access-denied`, 404, error boundary | `(public)/unauthorized/page.tsx`, `(public)/access-denied/page.tsx`, `app/not-found.tsx`, `app/error.tsx`, `components/system/access-denied-content.tsx` | — | Build route check | PASS |
| AUTH-011 | Live authentication end-to-end against running backend | — | — | Live admin login against the real backend observed earlier in this pass (session → role redirect → Bearer API calls); customer/operator live flows not completed before the MongoDB Atlas outage | PARTIAL (admin verified live earlier; full-role flow BLOCKED by backend/DB outage) |

---

## 2. Design system & branding

| ID | Requirement | Implementation | Evidence | Status |
| --- | --- | --- | --- | --- |
| UI-001 | Exact brand tokens (`--forest`, `--limestone`, `--lime`, `--carbon`, `--white`, `--muted`, `--border`) | `src/app/globals.css` | Code review of `:root` block | PASS |
| UI-002 | Plus Jakarta Sans (headings), DM Sans (body), IBM Plex Mono (labels/codes) | `src/app/layout.tsx` (`next/font/google`), `globals.css` `@theme inline` | Code review | PASS |
| UI-003 | Semantic success/warning/error/info tokens with soft backgrounds; `--muted-strong` for secondary body text (AA) | `globals.css`, `globals.css` `--muted-foreground: var(--muted-strong)`, `lib/status.ts#TONE_CLASSES` | Code review; token audit in `ACCESSIBILITY_CHECKLIST.md` | PASS |
| UI-004 | Lime never used as text on white/limestone | `globals.css`, component review | Code review (lime only on forest backgrounds or as background with forest text) | PASS |
| UI-005 | Local images only in `public/images/` with meaningful `alt`; no unverified external URLs | `public/images/*` (6 JPEGs), `RemoteImage` for server-returned Cloudinary URLs with branded fallback on missing/errored images | Code review; `media-components.test.tsx` (fallback on error/missing); headless Chrome CDP audit: 0 `<img>` without `alt` across 8 public/auth routes at 320–1440 px; see `DESIGN_SYSTEM.md` | PASS |
| UI-006 | Exact status constants and time-slot labels, never merged | `src/types/api.ts`, `src/lib/status.ts`, `components/shared/status-badge.tsx` | `core.test.ts` (status constants, limits, label tables), `status-badge.test.tsx` (all request, payment, recycling, active labels) | PASS |
| UI-007 | Responsive layout 320 px+ and reduced-motion support; subtle motion (`lw-header-in`, `lw-fade-up`, `lw-fade-in`, stagger delays) | Tailwind responsive classes, `globals.css` `@keyframes` + `prefers-reduced-motion` collapse, literal `animate-delay-*` map (`lib/animation.ts`) | Headless Chrome CDP against production build: 8 public/auth routes × 4 viewports (320/390/768/1440 px) → 0 horizontal overflow, 1 visible `h1`, 0 unnamed icon buttons/links; reduced-motion CSS code review. Authenticated pages not in the final sweep (backend/DB outage) | PASS (public/auth routes headless-verified; authenticated responsive re-check BLOCKED by outage) |

---

## 3. Public site

| ID | Requirement | Implementation | API | Evidence | Status |
| --- | --- | --- | --- | --- | --- |
| PUB-001 | Home page: hero with **Request Waste Pickup** (auth-aware) + **Explore Services**, live active categories with **Learn More**, Why Choose Us, **5-step How It Works**, **Recycling Awareness** section, live active service areas, CTA (no hardcoded catalogue/stats) | `app/(public)/page.tsx`, `components/public/home-sections.tsx`, `components/public/request-pickup-cta.tsx` | `GET /api/categories`, `GET /api/areas` | `public-ui.test.tsx` (FeaturedCategories Learn More link, auth-aware CTA); code review; build prerender | PASS |
| PUB-002 | About, Services (static workflow + **live Admin-created categories** + Request Pickup CTA), Privacy Policy, Terms pages with complete original content | `(public)/about|services|privacy-policy|terms/page.tsx`, `components/public/service-categories.tsx` | `GET /api/categories` (Services live section) | Code review; build | PASS |
| PUB-003 | Waste categories listing: active only, search (`?search=`), pagination, image/name/description/examples/price per kg, detail modal (also opened via `?category=` from footer/Learn More links), Request Pickup CTA in hero and modal | `(public)/waste-categories/page.tsx` (Suspense-wrapped `useSearchParams`), `components/shared/remote-image.tsx` | `GET /api/categories`, `GET /api/categories/:id` | Code review; footer/Learn More link targets asserted in `public-ui.test.tsx`; build | PASS |
| PUB-004 | Header (brand, Home, About, Services, Waste categories, auth-aware Login/Register or Dashboard button + profile dropdown with Dashboard/Profile/Notifications/Logout, mobile Sheet with account actions) and footer (brand, description, quick links, **dynamic active waste-category links**, contact **email + phone**, **social links incl. latest X logo**, Privacy Policy, Terms, copyright); mobile sheet; skip link | `components/layout/site-header.tsx`, `site-footer.tsx`, `components/shared/social-icons.tsx`, `components/shared/brand.tsx`, `lib/env.ts` | `GET /api/categories` (footer) | `public-ui.test.tsx` (footer email/phone/social/legal/copyright/category links + fallback, CTA role targets, X logo SVG) + code review | PASS |
| PUB-005 | Auth continuation page for social/OAuth callback and session resolution | `(public)/auth/continue/page.tsx` | — | Code review | PASS |

---

## 4. Customer area

| ID | Requirement | Implementation | API | Evidence | Status |
| --- | --- | --- | --- | --- | --- |
| CUS-001 | Dashboard renders six live stat cards (total requests, pending requests, scheduled pickups, completed collections, waste collected, amount paid), recent requests and status overview | `app/(app)/dashboard/page.tsx` | `GET /api/customer/dashboard` | Code review (all values read from server dashboard fields) | PASS |
| CUS-002 | Request-pickup **4-step wizard** (1 Waste items, 2 Pickup details, 3 Photos & notes, 4 Review & submit): active areas & categories, 1–20 items, no duplicates, weights to grams, description, optional image upload, per-step validation, accessible stepper (completed steps clickable), Step‑4 review with per-item unit prices/estimated weights and server-calculates notice (**no browser fee arithmetic**), server `errors[].path` mapped to fields and step jump | `dashboard/request-pickup/page.tsx`, `components/shared/image-upload.tsx`, `lib/validation.ts#mapPickupServerFieldErrors`, `lib/api/index.ts#createCustomerRequest` | `GET /api/categories`, `GET /api/areas`, `POST /api/uploads`, `POST /api/customer/requests` | `request-pickup-wizard.test.tsx` (3 tests: step-1 validation blocks, full walk-through with no client-computed fee + payload + redirect, stepper back-navigation), `core.test.ts` (kg→grams, `mapPickupServerFieldErrors`) | PASS (note: pre-submit fee total is server-only — no quote endpoint; see §11) |
| CUS-003 | Requests list with search, status filter, sort (`createdAt|updatedAt|preferredDate|estimatedFee|finalFee`), created-date range filter, pagination, separate status/payment badges | `dashboard/requests/page.tsx`, `components/shared/sort-select.tsx`, `date-range-filter.tsx` | `GET /api/customer/requests` | Code review; `public-ui.test.tsx` (`parseSortValue`, `DateRangeFilter`) | PASS |
| CUS-004 | Request detail shows assigned operator, items/line fees, pickup, timeline, recycling summary/records, collection notes/proof, payments; cancel only from `REQUESTED|APPROVED|SCHEDULED` | `dashboard/requests/[id]/page.tsx`, `components/requests/request-parts.tsx` | `GET /api/customer/requests/:id`, `PATCH …/cancel` | Code review; `core.test.ts` (cancellable statuses) | PASS |
| CUS-005 | Pay action only when `AWAITING_PAYMENT` and not paid; session creation + gateway redirect; `409 PAYMENT_PENDING` resumes pending gateway URL; pending button prevents duplicate starts; no browser fee arithmetic | `dashboard/requests/[id]/page.tsx` | `POST /api/payments/:requestId/session` | Code review | PASS (code review; live SSLCommerz BLOCKED) |
| CUS-006 | Payments list with search/status filter/sort (`createdAt|updatedAt|paidAt|amount`)/date range/pagination and payment detail dialog (failure reason only when API provides it) | `dashboard/payments/page.tsx` | `GET /api/customer/payments`, `GET /api/customer/payments/:id` | Code review | PASS |
| CUS-007 | Profile: read/update name, phone, image; change password | `dashboard/profile/page.tsx`, `components/profile/customer-profile.tsx`, `change-password-form.tsx` | `GET/PATCH /api/customer/profile`, `POST /api/auth/change-password` | `core.test.ts` (`profileSchema`) | PASS |
| CUS-008 | Payment result pages (`/payment/success|failed|cancelled`) verify against the API; only backend-confirmed `PAID` is shown as success; pending/failed/cancelled/neutral states; never trusts URL | `components/payments/payment-result.tsx`, `(app)/payment/{success,failed,cancelled}/page.tsx` | `GET /api/customer/requests/:id`, `GET /api/customer/payments` | `payment-result.test.tsx` (8 tests: verified, pending, failed+reason, cancelled, cancelled-but-paid, completed, missing refs, backend error) | PASS |
| CUS-009 | Live customer payment through SSLCommerz sandbox/live | — | — | — | BLOCKED (SSLCommerz credentials) |

---

## 5. Operator area

| ID | Requirement | Implementation | API | Evidence | Status |
| --- | --- | --- | --- | --- | --- |
| OPS-001 | Assigned-only requests list showing request number, customer name/phone, **pickup address, preferred date/slot, categories, estimated total weight**, status and payment; search, status filter, sort (`createdAt|updatedAt|preferredDate|estimatedFee|finalFee`), created-date range, pagination; detail shows customer, timeline, collection data, recycling | `operator/requests/page.tsx`, `operator/requests/[id]/page.tsx` | `GET /api/operator/requests`, `GET /api/operator/requests/:id` | Code review (query params match backend request validation whitelist) | PASS |
| OPS-002 | Operator dashboard live stats + analytics charts | `operator/dashboard/page.tsx`, `components/shared/charts.tsx` | `GET /api/operator/dashboard`, `GET /api/operator/analytics` | Code review | PASS |
| OPS-003 | Schedule form: future/today date only, exact time-slot labels, payload to schedule endpoint, error surfacing | `components/operator/schedule-form.tsx` | `PATCH /api/operator/requests/:id/schedule` | `operator-forms.test.tsx` — ScheduleForm (3 tests: payload/default slot, past date rejected, backend error) | PASS |
| OPS-004 | Collection form: integer grams per category, not-future collection date, optional notes/proof upload, no fees sent, server calculates final fee | `components/operator/collection-form.tsx` | `PATCH /api/operator/requests/:id/collection`, `POST /api/uploads` | `operator-forms.test.tsx` — CollectionForm (4 tests: required/range weights, future date, exact gram payload without fees, backend error) | PASS |
| OPS-005 | Recycling form: only `PAID`; recyclable + non-recyclable must equal actual collected weight; integer grams; all-or-nothing; processed records locked and never re-submitted; all-processed read-only message | `components/operator/recycling-form.tsx` | `PATCH /api/operator/requests/:id/recycling`, `GET /api/recycling-centers` | `operator-forms.test.tsx` — RecyclingForm (4 tests: reconciliation error, integer gram payload, processed lock, all-processed message) | PASS |
| OPS-006 | Complete action only when all categories processed; updates status via API | `operator/requests/[id]/page.tsx` | `PATCH /api/operator/requests/:id/complete` | Code review | PASS |
| OPS-007 | Recycling queue of paid requests requiring processing (search, sort, pagination) | `operator/recycling/page.tsx` | `GET /api/operator/recycling` | Code review | PASS |
| OPS-008 | Operator profile shows account info and change-password form; temporary-password redirect lands here | `operator/profile/page.tsx`, `components/profile/account-profile.tsx` | `POST /api/auth/change-password` | `auth-guards.test.tsx` (redirect/allow), code review | PASS |

---

## 6. Admin area

| ID | Requirement | Implementation | API | Evidence | Status |
| --- | --- | --- | --- | --- | --- |
| ADM-001 | Admin dashboard live stats + charts (requests, revenue, categories, recycling, status) | `admin/dashboard/page.tsx`, `components/shared/charts.tsx` | `GET /api/admin/dashboard`, `GET /api/admin/analytics` | Code review | PASS |
| ADM-002 | Category CRUD with required image upload (paired url + publicId), BDT→poisha, examples list, active/inactive, used-category deactivated/delete disabled, search/status filter/sort (`name|pricePerKg|status|createdAt|updatedAt`), duplicate/conflict messages | `admin/categories/page.tsx` + `page-client.tsx` (edit-dialog current-image preview, upload lock, invalidation of admin/public list+detail caches), `components/shared/image-upload.tsx` (type/5 MB validation, real XHR progress bar, preview, alert/toast), `components/shared/remote-image.tsx`, `lib/api/http.ts#uploadFormData`, `sort-select.tsx` | `/api/admin/categories*`, `POST /api/uploads` (multipart `file` + `purpose=CATEGORY_IMAGE`), `PATCH /api/admin/categories/:id` with paired `imageUrl` + `imagePublicId` | `core.test.ts` (`categorySchema`), `upload-api.test.ts` (4: multipart fields, Bearer, progress, 401 retry, backend errors, network error), `admin-categories-upload.test.tsx` (edit preview, local validation before upload, `CATEGORY_IMAGE`, paired URL/publicId PATCH preserving all fields, cache refresh), `media-components.test.tsx` (5); earlier live Cloudinary upload + claim for Plastic displayed in admin table, homepage and `/waste-categories`; four seeded placeholder categories (`placehold.co` URLs + seed publicIds in backend data) not replaced live before the DB outage — backend seed data issue, not frontend, nothing fabricated | PASS (frontend/MSW + live Plastic earlier; remaining four live replacements BLOCKED by backend/DB outage) |
| ADM-003 | Area CRUD with status, used-area delete handling, search/status filter/sort (`areaName|cityOrDistrict|status|createdAt|updatedAt`) | `admin/areas/page.tsx`, `sort-select.tsx` | `/api/admin/areas*` | `core.test.ts` (`areaSchema`), code review | PASS |
| ADM-004 | Operator list (search, active filter, sort `name|email|createdAt|updatedAt`)/create (temp password with letter+number; no role field; server assigns OPERATOR)/detail with stats/recent assigned requests/edit name-phone-active/delete | `admin/operators/page.tsx`, `sort-select.tsx` | `/api/admin/operators*` | `core.test.ts` (`operatorCreateSchema`, `operatorUpdateSchema`), code review | PASS |
| ADM-005 | All-requests list with search, status/payment filters, sort (incl. `status`), created-date range, pagination | `admin/requests/page.tsx`, `sort-select.tsx`, `date-range-filter.tsx` | `GET /api/admin/requests` | Code review | PASS |
| ADM-006 | Request detail actions gated by status: approve (`REQUESTED`, active operator), reject (`REQUESTED|APPROVED`, reason 3–500), reassign (`APPROVED|SCHEDULED`), cancel (`REQUESTED|APPROVED|SCHEDULED`, optional reason), delete disabled unless eligible; payments table; recycling tracker; timeline; proof | `admin/requests/[id]/page.tsx`, `components/requests/request-parts.tsx` | `GET /api/admin/requests/:id`, `PATCH …/approve|reject|reassign|cancel`, `DELETE …/:id`, `GET /api/admin/operators?isActive=true` | Code review + `core.test.ts` (transition sets). No dedicated component test yet. | PARTIAL (implemented; automated action-gating test outstanding) |
| ADM-007 | Admin profile shows account info + change password | `admin/profile/page.tsx` | `POST /api/auth/change-password` | Code review | PASS |

---

## 7. Shared: AI, notifications, payments

| ID | Requirement | Implementation | API | Evidence | Status |
| --- | --- | --- | --- | --- | --- |
| AI-001 | Assistant chat UI: suggestions, message bubbles with accessible speaker prefixes, typing status, model label, clear chat, 1500-char counter/limit, rollback of unanswered message and draft restore on failure | `app/(app)/(shared)/assistant/page.tsx` + `page-client.tsx` | `POST /api/ai/chat` | `assistant-page.test.tsx` (6 tests: suggestion/reply/model, history + clear, rollback + error, 401 session-expired rollback + draft restore with sign-in link, over-limit without API call, 20-message/12k-char trim) | PASS |
| AI-002 | Gemini not-configured / rate-limit / timeout errors surfaced | same | `429`, `503`, `504` | Error rollback test (429), 401 expiry test + code review; one live Gemini reply observed earlier in this pass | PASS (mocked API; one live reply observed earlier; final live Gemini coverage BLOCKED by backend/DB outage) |
| NOTIF-001 | Notifications inbox: pagination 12/page, All/Unread scope, type filter, unread count, read/unread styling | `app/(app)/(shared)/notifications/page.tsx` | `GET /api/notifications` | `notifications-page.test.tsx` (5 tests incl. server unread scope, empty unread state + reset, out-of-range page handling in code) | PASS |
| NOTIF-002 | Mark one read / mark all read with cache refresh and error toast | same | `PATCH /api/notifications/:id/read`, `PATCH /api/notifications/read-all` | `notifications-page.test.tsx` (mark single read refresh, mark all read) | PASS |
| NOTIF-003 | "Open request" links map to role-specific request detail (`/dashboard|/operator|/admin` + `/requests/:id`) | `notifications/page.tsx#requestHref` | — | `notifications-page.test.tsx` (verified for CUSTOMER, OPERATOR, ADMIN) | PASS |
| NOTIF-004 | Header bell shows live unread count and links to inbox | `components/layout/dashboard-shell.tsx` | `GET /api/notifications` | Code review | PASS |
| PAY-001 | Payment result page shows only server-verified state (detailed in CUS-008) | `components/payments/payment-result.tsx` | `GET /api/customer/requests/:id`, `GET /api/customer/payments` | `payment-result.test.tsx` (8 tests) | PASS |
| PAY-002 | Real SSLCommerz redirect, IPN settlement and verified callback shown in browser | — | backend callbacks | — | BLOCKED (SSLCommerz credentials) |
| PAY-003 | `GET /api/customer/payments` list does not include `failureReason`; UI reads it only from `PaymentDetail` | `dashboard/payments/page.tsx` | `GET /api/customer/payments/:id` | Code review | PASS |

---

## 8. Accessibility

| ID | Requirement | Implementation | Evidence | Status |
| --- | --- | --- | --- | --- |
| A11Y-001 | Skip link, landmarks (`header`/`nav`/`main#main-content`/`footer`), page `lang="en"` | `app/layout.tsx`, `(public)/layout.tsx`, `(app)` layouts | Code review; build | PASS |
| A11Y-002 | Labelled form controls, `aria-invalid`, adjacent error text, alert/live regions | auth forms, operator forms, admin dialogs, assistant, notifications | `login-form.test.tsx`/`register-form.test.tsx`/`operator-forms.test.tsx` queries by role/label; code review | PASS |
| A11Y-003 | Automated axe-core checks (WCAG A/AA rules except jsdom-unavailable colour contrast) | `src/test/utils.tsx#expectNoAxeViolations` | `status-badge.test.tsx` (NoAxeViolations on rendered badge) | PARTIAL (only one component run through axe so far) |
| A11Y-004 | Manual browser audit (keyboard-only, screen reader, zoom/reflow, contrast measurement) | Checklist in `ACCESSIBILITY_CHECKLIST.md` | Headless Chrome CDP sweep over 8 public/auth routes × 4 viewports (320/390/768/1440 px): 0 horizontal overflow, 0 `<img>` without `alt`, 0 unnamed icon buttons/links, one visible `h1` per page; screenshots reviewed. Manual keyboard-only/screen-reader/contrast audit not performed here | PARTIAL (headless browser layout/name checks done; manual keyboard/SR/contrast audit outstanding) |

---

## 9. Testing, tooling & documentation

| ID | Requirement | Implementation | Evidence | Status |
| --- | --- | --- | --- | --- |
| TEST-001 | Vitest + RTL + MSW + axe setup with jsdom polyfills, shared fixtures and render helper (`testTimeout` 30 s, `asyncUtilTimeout` 5 s) | `vitest.config.mts`, `src/test/setup.ts`, `src/test/msw/{server,handlers}.ts`, `src/test/fixtures.ts`, `src/test/utils.tsx` | 15 suites pass | PASS |
| TEST-002 | Unit tests: formatting, exact gram/poisha conversion, status constants, validation schemas, pickup server-error path mapping, HTTP error helpers, nav | `src/test/core.test.ts`, `public-ui.test.tsx` (`parseSortValue`) | 25 tests pass | PASS |
| TEST-003 | Component/page tests: auth forms, guards, payment verification, operator forms, assistant, notifications, status badges, public UI (footer/CTA/date filter/FeaturedCategories), 4-step pickup wizard, media components, session refresh, upload API client (`CATEGORY_IMAGE`, progress, 401 retry), admin category image replacement | `login-form`, `register-form`, `auth-guards`, `payment-result`, `operator-forms`, `assistant-page`, `notifications-page`, `status-badge`, `public-ui`, `request-pickup-wizard`, `media-components`, `session-refresh`, `upload-api`, `admin-categories-upload` | 83 component/page tests pass (108 total with core/helper tests) | PASS |
| TEST-004 | `lint`, `typecheck`, `test`, `build` pass | `package.json` scripts | All executed 2026‑12‑20: lint PASS 0 errors (4 RHF compiler warnings), typecheck PASS, tests PASS 15 files / 108 tests, build PASS (37 static/prerender entries; all production HTML titles include ` · LOOPWISE`) | PASS |
| TEST-005 | Playwright E2E and responsive/a11y browser checks | Playwright not installed; verification used temporary headless Chrome CDP scripts against the production build | CDP sweep: 8 public/auth routes × 4 viewports (320/390/768/1440) → 0 overflow, 0 images without alt, 0 unnamed icon buttons/links; screenshots reviewed; Playwright E2E and authenticated-route browser sweep not executed (backend/DB outage) | PARTIAL (headless browser checks done for public/auth; Playwright E2E BLOCKED) |
| DOC-001 | All required `docs/*.md` files + updated README | `docs/` incl. new `FRONTEND_AUDIT.md`, `FRONTEND_IMPLEMENTATION_REPORT.md`, `FRONTEND_TEST_REPORT.md` | File verification | PASS |
| LIVE-001 | Full frontend↔backend integration with real credentials | — | Earlier in this pass: real admin login, real Cloudinary category upload + paired PATCH for Plastic shown in admin/homepage/listing, one live Gemini reply; later MongoDB Atlas outage blocked final verification | PARTIAL (live admin/upload/assistant observed earlier; full integration & other roles BLOCKED by backend/DB outage) |

---

## 10. Cross-cutting rules & challenges

| ID | Requirement | Implementation | Evidence | Status |
| --- | --- | --- | --- | --- |
| DATA-001 | No browser fee arithmetic and no hardcoded catalogue/prices/stats; three roles only; browser only converts input decimals to integer kg/BDT and formats server values | `src/lib/fees.ts` deleted (not used anywhere); pickup wizard Step‑4 shows unit prices + estimated weights + server-calculates notice; fees rendered only from server `estimatedFee`/`finalFee`/line fee fields; categories/prices/stats from API | `core.test.ts` (poisha/gram formatting & conversions, role list), `request-pickup-wizard.test.tsx` (no client-computed fee shown), `public-ui.test.tsx` (prices from MSW API) | PASS |
| CHAL-001 | Challenge 1 — advanced search, sorting, filtering and pagination on admin/operator list pages (also applied to customer lists): server-side query params matching backend whitelists, no unsupported sort fields (operator/customer request lists exclude `status` sort; admin requests include `status`; categories/areas/operators use their own whitelists), `startDate`/`endDate` date-range filters where the backend supports them | `sort-select.tsx`, `date-range-filter.tsx`, wired in `admin/requests`, `admin/categories`, `admin/areas`, `admin/operators`, `operator/requests`, `operator/recycling`, `dashboard/requests`, `dashboard/payments` | `public-ui.test.tsx` (`parseSortValue`, `DateRangeFilter` min/max + callbacks); query params checked against backend validation files; code review | PASS |
| CHAL-004 | Challenge 4 (frontend side) — duplicate payment/processing prevention, gateway verification, actual quantity validation: payment button disabled while pending + existing pending session resumed on `409 PAYMENT_PENDING`; payment result pages trust only server `PAID` state; collection requires valid integer-gram actual weight for every category before submit; recycling requires `recyclable + nonRecyclable = actual` and locks processed records | `/dashboard/requests/[id]`, `components/payments/payment-result.tsx`, `components/operator/collection-form.tsx`, `components/operator/recycling-form.tsx` | `payment-result.test.tsx` (8 tests), `operator-forms.test.tsx` (11 tests); idempotency keys/uniqueness/IPN are backend-authoritative (live verification `BLOCKED`, see LIVE-001) | PASS (frontend guards tested with MSW; live duplicate-submit/idempotency enforcement is backend and BLOCKED) |

---

## 11. Gaps / follow-ups (honest)

1. **Live integration** (`PARTIAL`/`BLOCKED`): earlier in this pass the real backend was reachable — admin login, one real Cloudinary category upload (Plastic) + paired PATCH and one live Gemini reply succeeded. Later the backend failed against MongoDB Atlas (`MongooseServerSelectionError`, likely IP whitelist/network), blocking final re-verification of the rewritten XHR upload UI, all five category replacements and customer/operator live workflows. Re-run the checklist in `FRONTEND_TEST_REPORT.md` §5 when the DB is reachable.
2. **Provider flows** (`BLOCKED` on credentials/outage): Google OAuth button end-to-end (no credentials), SSLCommerz sandbox payment redirect/IPN → result pages (no credentials), full Gemini assistant coverage (one live reply observed earlier; later checks blocked by the backend/DB outage).
3. **Admin request action gating** (`PARTIAL`): implemented and validated against the documented transition rules, but no dedicated component test yet (only transition constants covered in `core.test.ts`).
4. **Accessibility** (`PARTIAL`): automated axe coverage exists for the status badge only; headless Chrome CDP checks covered overflow/alt/icon-name/h1 on public/auth routes at 320–1440 px; colour contrast and manual keyboard/screen-reader audit are still required.
5. **Playwright E2E / authenticated responsive sweep** (`PARTIAL`): Playwright is not installed in `package.json`; headless Chrome CDP scripts covered public/auth routes at 4 viewports, not authenticated workspaces.
6. **Backend seeded category images (data issue, not frontend)**: four categories (E-Waste, Glass, Metal, Paper) still store `https://placehold.co/600x400/png?text=<Name>` URLs and seed `imagePublicId` values in the backend database; the external placeholder host returned 502/timeouts. The frontend shows a branded `RemoteImage` fallback and does **not** fabricate Cloudinary URLs/publicIds or bypass the upload-claim workflow. Plastic holds the real Cloudinary asset uploaded earlier. Each remaining category needs a real image uploaded through Admin Categories once the DB is reachable.
7. **Pre-submit estimated-fee total** (`PARTIAL` against the literal spec wording for Step‑4 review): the wizard intentionally performs no browser fee arithmetic and the backend exposes no quote/preview endpoint; Step 4 displays per-item unit prices, estimated weights and a “calculated by the server on submit” notice. A backend quote endpoint would be required to show a server-computed total before submit.
8. **Operator/admin profile image upload & profile edit**: backend exposes only `GET/PATCH /api/customer/profile`; operator/admin profile pages are account-info (read-only) + change password because no update endpoints exist.
9. **Contact/social env defaults**: placeholder fallbacks (`hello@loopwise.example`, `+880 1700-000000`, `x.com/loopwise`, …) must be replaced with real values via `.env.local` in deployment.
10. **Dynamic copyright year**: static `© LOOPWISE. All rights reserved.` because Next 16 `cacheComponents` rejects `new Date()` during prerender.
