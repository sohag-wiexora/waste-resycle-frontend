# LOOPWISE — Frontend Page Inventory

> Complete inventory of routes, layouts, guards, data dependencies and states in the
> Next.js 16 App Router frontend. Verified against `src/app` on 2026‑12‑18 and
> re-verified after the 2026‑12‑20 full-spec gap-audit pass.
>
> **Counts:** 34 `page.tsx` routes + 1 `not-found.tsx` + 1 `error.tsx` + 7 `layout.tsx`
> files. All pages are original LOOPWISE UI; every list/statistic shown to a user comes
> from the API (no hardcoded catalogue, prices, areas or statistics).

**Legend:** `Public` = no session required; `Session` = `AuthGuard` at `(app)/layout.tsx`;
role areas are additionally wrapped in `RoleGuard` + `DashboardShell`. Guards are UX only —
the backend enforces authorization on every API call.

---

## 1. Layouts, boundaries & global chrome

| File | Role |
| --- | --- |
| `src/app/layout.tsx` | Root layout: `lang="en"`, metadata (title template `%s · LOOPWISE`, description, OpenGraph/Twitter using `/images/hero-green-waste-truck-v2.jpg`), fonts (DM Sans, Plus Jakarta Sans, IBM Plex Mono), skip link `Skip to main content` → `#main-content`, `Providers` (QueryClient, `AuthProvider`, TooltipProvider, Toaster) |
| `src/app/error.tsx` | Root error boundary (client): branded failure UI with retry (`reset`) and home link |
| `src/app/not-found.tsx` | Branded 404 page with navigation home / dashboard |
| `src/app/(public)/layout.tsx` | `SiteHeader` + `<main id="main-content">` + `SiteFooter` |
| `src/app/(app)/layout.tsx` | `<Suspense>` + `AuthGuard` (session loading, unauthenticated → `/login?next=`, inactive → `/access-denied?reason=inactive`, operator temp password → `/operator/profile?changePassword=1`) |
| `src/app/(app)/dashboard/layout.tsx` | `RoleGuard role="CUSTOMER"` + `DashboardShell role="CUSTOMER"` |
| `src/app/(app)/operator/layout.tsx` | `RoleGuard role="OPERATOR"` + `DashboardShell role="OPERATOR"` |
| `src/app/(app)/admin/layout.tsx` | `RoleGuard role="ADMIN"` + `DashboardShell role="ADMIN"` |
| `src/app/(app)/(shared)/layout.tsx` | `DashboardShell` with the authenticated user's own role (no RoleGuard; any of the three roles) |

**`SiteHeader`** (`components/layout/site-header.tsx`): sticky header (subtle `animate-header-in`), brand, public nav (Home, About, Services, Waste categories), auth-aware actions — Login / Register when signed out; Dashboard button (role home) + avatar profile dropdown (Dashboard, Profile, Notifications, Logout) when signed in; mobile nav in a Radix `Sheet` with an account card and Dashboard / Profile / Logout or Login / Register actions.

**`SiteFooter`** (`components/layout/site-footer.tsx`): client component with brand blurb, quick links, **dynamic active waste-category links** from `GET /api/categories` (linking to `/waste-categories?category=<id>`, with browse fallback), contact **email and phone** (`NEXT_PUBLIC_CONTACT_EMAIL`, `NEXT_PUBLIC_CONTACT_PHONE`), social links with inline SVG brand icons (latest X logo, Facebook, Instagram; `NEXT_PUBLIC_SOCIAL_*` URLs), Privacy Policy, Terms and static copyright (`© LOOPWISE. All rights reserved.` — no prerender-time date under `cacheComponents`).

**`DashboardShell`** (`components/layout/dashboard-shell.tsx`): forest sidebar at `lg+`, mobile `Sheet` navigation, role-specific nav items, shared Assistant and Notifications entries, live unread count from notifications API for the header bell (links to `/notifications`), user avatar/name dropdown with Profile and Sign out (`authApi.signOut` → clear token cache → clear QueryClient → `/login`).

---

## 2. Public routes (`(public)`, no auth)

| Route | Access | Purpose / content | API | States & interactions |
| --- | --- | --- | --- | --- |
| `/` | Public | Home: hero (local imagery) with **Request Waste Pickup** (auth-aware CTA) + **Explore Services** (`/services`), **5-step How It Works**, **live published categories** with “Learn More” links (`FeaturedCategories`), Why Choose Us feature cards, **Recycling Awareness** section (imaging + recyclable/non-recyclable explanation + tips), **live active service areas** (`CoverageAreas`), CTA; subtle fade-up animations | `GET /api/categories`, `GET /api/areas` (via `home-sections.tsx`) | Skeleton/empty/error states for the two dynamic sections; links to `/services`, `/waste-categories`, `/waste-categories?category=<id>`, `/dashboard/request-pickup` or login |
| `/about` | Public | Mission, problem/approach, values, local imagery (`recycling-warehouse.jpg`, `ocean-plastic-pollution.jpg`), CTA | — | Static content |
| `/services` | Public | Service offering, end-to-end journey with real `StatusBadge` status names, **live Admin-created categories** (`ServiceCategories`) with loading/error/empty states and “Learn More” links, what customers/operators can expect, auth-aware Request Pickup CTA | `GET /api/categories` (live section) | Static content + live category loading/error/empty |
| `/waste-categories` | Public | Public catalogue: search (seeded from `?search=`), pagination, active category cards (image, price per kg in BDT, accepted waste examples), detail dialog auto-opened from `?category=` (description, examples, price/kg, Request Pickup CTA); hero Request Pickup CTA | `GET /api/categories`, `GET /api/categories/:id` | Loading skeletons, error + retry, empty (no categories / no search matches), per-card detail query loading/error; `useSearchParams` wrapped in `<Suspense>` |
| `/privacy-policy` | Public | Original LOOPWISE privacy policy covering collected data, images, payments, retention, contact | — | Static content with metadata |
| `/terms` | Public | Original LOOPWISE terms of service | — | Static content with metadata |
| `/login` | Public | Login card: email + password (show/hide toggle), optional Google button only when `NEXT_PUBLIC_GOOGLE_AUTH_ENABLED=true`, link to register | Better Auth `sign-in/email`, `sign-in/social`; `GET /api/auth/me` (`login-form.tsx`) | Client validation; backend error alert; role-based redirect to role home; safe same-role `?next=` handling; pending button state |
| `/register` | Public | Registration: name, email, phone, password, confirm password; **no role selector**; optional Google button | Better Auth `sign-up/email`; `GET /api/auth/me` (`register-form.tsx`) | Client validation, password mismatch, duplicate email message, redirects to `/dashboard` (customer) |
| `/auth/continue` | Public | Post-OAuth landing/continuation: resolves session via `useAuth` and routes to role home, or prompts sign-in | Session (`AuthProvider`), `GET /api/auth/me` | Loading, unauthenticated error/links |
| `/unauthorized` | Public | 401-style help page explaining sign-in is required and linking to `/login?next=` | — | Static system page |
| `/access-denied` | Public | 403-style page; `?reason=inactive` shows deactivated-account message; role mismatch message; links to own dashboard / sign-in | `AuthGuard`/`RoleGuard` redirect here | Static system page |

---

## 3. Shared authenticated routes (`(app)/(shared)`, any of the 3 roles)

| Route | Access | Purpose | API | States & interactions |
| --- | --- | --- | --- | --- |
| `/notifications` | Session (any role) | Inbox: All / Unread scope, notification type filter, pagination (12/page), unread count/badges, per-item "Mark as read", "Mark all as read", "Open request" links mapped per role (`/dashboard/requests/:id`, `/operator/requests/:id`, `/admin/requests/:id`) | `GET /api/notifications`, `PATCH /api/notifications/:id/read`, `PATCH /api/notifications/read-all` | Loading skeleton, error + retry, empty inbox, empty-unread with reset, out-of-range page "This page is now empty" + "Go to first page" |
| `/assistant` | Session (any role) | AI assistant chat: suggested questions, message history, character counter (max 1500), context trimmed to 20 messages / 12,000 chars, model name from response, Clear chat, disclaimer that AI answers are not authoritative | `POST /api/ai/chat` | Sending/typing state, rollback of unanswered message + draft restore on failure, 429/503/504 server messages, over-limit rejected client-side without API call, empty state with suggestions |

### Payment result routes (`(app)/payment/*`, Session — any authenticated customer)

| Route | Access | Purpose | API | States |
| --- | --- | --- | --- | --- |
| `/payment/success` | Session | Verifies the redirect against the API; shows success **only** if backend reports `paymentStatus === "PAID"` or a `PAID` payment record for the transaction; otherwise "verification still in progress" for `PENDING`; completed variation; neutral "No payment reference found" if no reference | `GET /api/customer/requests/:id`, `GET /api/customer/payments` | Loading verification, verified success, pending/unconfirmed, completed, missing reference, verification error |
| `/payment/failed` | Session | Shows failure result only as reported by server/record; displays gateway `reason` when present; if server actually reports paid, shows verified success instead | same | Loading, failed with/without reason, verified-paid override, missing reference, error |
| `/payment/cancelled` | Session | Shows cancelled result; if server reports `PAID`, shows verified success; otherwise cancelled / pending states | same | Loading, cancelled, pending, verified-paid override, missing reference, error |

---

## 4. Customer area (`(app)/dashboard/*`, `RoleGuard CUSTOMER` + customer `DashboardShell`)

| Route | Purpose | API | States & interactions |
| --- | --- | --- | --- |
| `/dashboard` | Customer dashboard: six live stat cards (total requests, pending requests, scheduled pickups, completed collections, waste collected, amount paid), status overview, recent requests table | `GET /api/customer/dashboard` | Loading, error + retry, empty recent-requests state, links to request pickup / requests / payments; separate request and payment `StatusBadge`s |
| `/dashboard/request-pickup` | New pickup request **4-step wizard**: (1) Waste items — active category rows (up to 20, no duplicates), estimated weight kg → integer grams, optional per-item description, shows category unit prices + server-calculates note; (2) Pickup details — address, active service area, city (auto-filled from area when available), preferred date (not in the past), time slot with exact labels; (3) Photos & notes — optional per-item waste image upload + optional instructions; (4) Review & submit — per-item unit prices/estimated weights + pickup/instructions/photos summary with edit links and explicit “calculated by the server, no fee calculated in your browser” notice (no client fee arithmetic). Accessible stepper (`aria-current="step"`, completed steps clickable), per-step validation | `GET /api/categories`, `GET /api/areas`, `POST /api/uploads` (via `ImageUpload`), `POST /api/customer/requests` | Loading live options, error + retry, "not open yet" notice if no active categories/areas, per-step client validation, server `422` `errors[].path` mapped to form fields (`mapPickupServerFieldErrors`) + jump to offending step, fallback root API error alert, submit pending; redirects to new request detail |
| `/dashboard/requests` | Own requests list: search, status filter, sort (`createdAt|updatedAt|preferredDate|estimatedFee|finalFee`), created-date range filter, pagination; request and payment badges | `GET /api/customer/requests` | Loading, error/retry, empty, out-of-range page |
| `/dashboard/requests/[id]` | Request detail: request number, dates, items (estimated/actual weights, unit price, line fees), pickup details, status timeline, rejection reason, collection notes/proof, recycling records & summary, linked payments; Cancel button only for `REQUESTED|APPROVED|SCHEDULED`; Pay button only when `AWAITING_PAYMENT` and `paymentStatus !== PAID`; starts payment session and navigates to `gatewayPageUrl`; resumes pending gateway on `409 PAYMENT_PENDING` | `GET /api/customer/requests/:id`, `PATCH /api/customer/requests/:id/cancel`, `POST /api/payments/:requestId/session` | Loading, error/retry, 404 not found, cancel confirm dialog + error toast, pay pending state and gateway errors |
| `/dashboard/payments` | Own payments list: search, status filter (`PENDING|PAID|FAILED`), sort (`createdAt|updatedAt|paidAt|amount`), created-date range, pagination; detail dialog fetched on demand showing amount (BDT), transaction ID, method, status, paid time, validation reference, failure reason when present, gateway link | `GET /api/customer/payments`, `GET /api/customer/payments/:id` | Loading, error/retry, empty, out-of-range page, detail dialog loading/error |
| `/dashboard/profile` | Customer profile: edit name, phone, optional profile photo upload; view email/role; change password form | `GET /api/customer/profile`, `PATCH /api/customer/profile`, `POST /api/uploads` (`PROFILE_IMAGE`), `POST /api/auth/change-password` | Loading, error/retry, save success/error, upload errors, password validation/errors, refresh session after password change |

---

## 5. Operator area (`(app)/operator/*`, `RoleGuard OPERATOR` + operator `DashboardShell`)

| Route | Purpose | API | States & interactions |
| --- | --- | --- | --- |
| `/operator/dashboard` | Operator dashboard: assigned/new/scheduled/collected/completed counts, total collected weight, category and status distribution charts | `GET /api/operator/dashboard`, `GET /api/operator/analytics` | Loading, error/retry, zero-data chart empty states |
| `/operator/requests` | Assigned requests list: request number, customer name/phone, pickup address/city, preferred date/time slot, categories + estimated total weight, status, payment; search, status filter, sort (`createdAt|updatedAt|preferredDate|estimatedFee|finalFee`), created-date range, pagination; link to detail; `?status=` URL param support | `GET /api/operator/requests` | Loading, error/retry, empty, out-of-range page |
| `/operator/requests/[id]` | Assigned request detail: customer info, items, pickup, timeline, recycling records/summary, collection proof; **ScheduleForm** for `APPROVED` (date today/future, exact slot labels); **CollectionForm** for `SCHEDULED` (per-category actual weight kg → grams, collection date not future, notes, optional proof upload via `POST /api/uploads`); **RecyclingForm** for `PAID` (per-category recyclable + non-recyclable grams must equal collected weight, optional center/notes, status `PENDING|PROCESSED`, processed records locked, all-processed read-only); **Complete** action only when every category is `PROCESSED` | `GET /api/operator/requests/:id`, `PATCH .../schedule`, `PATCH .../collection`, `PATCH .../recycling`, `PATCH .../complete`, `GET /api/recycling-centers`, `POST /api/uploads` | Loading, error/retry, 404, mutation pending/error toasts, confirm dialogs for complete, refetch after mutation |
| `/operator/recycling` | Recycling tracker: paid requests requiring processing, search/sort/pagination | `GET /api/operator/recycling` | Loading, error/retry, empty, out-of-range |
| `/operator/profile` | Account info (read-only: name, email, phone, role, active status) + change password form; target of temporary-password redirect (`?changePassword=1`) | `POST /api/auth/change-password` | Password change forced/recommended notice, validation (new ≠ current, confirm match), session refresh after change, error messages |

---

## 6. Admin area (`(app)/admin/*`, `RoleGuard ADMIN` + admin `DashboardShell`)

| Route | Purpose | API | States & interactions |
| --- | --- | --- | --- |
| `/admin/dashboard` | Admin overview: users, operators, requests, pending/scheduled/completed, collected/recycled weights, verified revenue; monthly requests/revenue, category distribution, recycled vs non-recycled, status distribution, recycling center performance charts | `GET /api/admin/dashboard`, `GET /api/admin/analytics` | Loading, error/retry, empty-component states for charts with no data |
| `/admin/categories` | Category management: search/status filter/sort (`name|pricePerKg|status|createdAt|updatedAt`)/pagination list; create/edit dialog (name, description, price/kg BDT → poisha, accepted examples list, status ACTIVE/INACTIVE, required image upload with paired `imageUrl` + `imagePublicId`); delete disabled for used categories; server `409` messages surfaced | `GET /api/admin/categories`, `POST /api/admin/categories`, `PATCH /api/admin/categories/:id`, `DELETE /api/admin/categories/:id`, `POST /api/uploads` (`CATEGORY_IMAGE`) | Loading, error/retry, empty, dialog validation, pending states, confirm delete, conflict (in use) error message shown from server |
| `/admin/areas` | Service area management: list/search/status filter/sort (`areaName|cityOrDistrict|status|createdAt|updatedAt`)/pagination; create/edit dialog (area name, city/district, description, status); delete disabled for used areas | `GET /api/admin/areas`, `POST /api/admin/areas`, `PATCH /api/admin/areas/:id`, `DELETE /api/admin/areas/:id` | Same pattern as categories |
| `/admin/operators` | Operator management: list/search/active filter/sort (`name|email|createdAt|updatedAt`)/pagination; create dialog (name, email, phone, temporary password with letter+number requirement; no role field); detail view with statistics and recent assigned requests; edit name/phone/isActive; delete only unused operators | `GET /api/admin/operators`, `POST /api/admin/operators`, `GET /api/admin/operators/:id`, `PATCH /api/admin/operators/:id`, `DELETE /api/admin/operators/:id` | Loading/error/empty, create/edit validation + server errors, detail loading/error, confirm delete with server conflict message |
| `/admin/requests` | All requests list: search, status filter, payment status filter, sort (incl. `status`, fees, dates), created-date range filter, pagination; badges; `?status=` URL param support; link to detail | `GET /api/admin/requests` | Loading, error/retry, empty, out-of-range |
| `/admin/requests/[id]` | Request management detail: request/customer/operator info, timeline, items, pickup, collection proof/notes, payments table, recycling tracker; actions gated by status — Approve (only `REQUESTED`, operator picker from active operators), Reject (`REQUESTED|APPROVED`, reason 3–500 chars), Reassign (`APPROVED|SCHEDULED`, active operator), Cancel (`REQUESTED|APPROVED|SCHEDULED`, optional reason 3–500), Delete disabled when collection date/actual weights/payments/recycling exist or status is `AWAITING_PAYMENT|PAID|COMPLETED`; server remains authoritative | `GET /api/admin/requests/:id`, `PATCH .../approve`, `PATCH .../reject`, `PATCH .../reassign`, `PATCH .../cancel`, `DELETE /api/admin/requests/:id`, `GET /api/admin/operators?isActive=true` | Loading, error/retry, 404, dialog validation, server conflict errors, pending states, refetch/invalidate after actions |
| `/admin/profile` | Account info (read-only) + change password form | `POST /api/auth/change-password` | Validation, errors, session refresh |

---

## 7. Route-to-role access matrix (UI guards + backend)

| Route prefix | CUSTOMER | OPERATOR | ADMIN | Backend authority |
| --- | --- | --- | --- | --- |
| `/`, `/about`, `/services`, `/waste-categories`, `/privacy-policy`, `/terms`, `/login`, `/register`, `/auth/continue`, `/unauthorized`, `/access-denied` | Yes | Yes | Yes | Public / Better Auth |
| `/dashboard/*` | Yes | Redirect `/access-denied` | Redirect `/access-denied` | `CUSTOMER` role routes |
| `/operator/*` | Redirect `/access-denied` | Yes (temp password → profile) | Redirect `/access-denied` | `OPERATOR` role routes |
| `/admin/*` | Redirect `/access-denied` | Redirect `/access-denied` | Yes | `ADMIN` role routes |
| `/notifications`, `/assistant`, `/payment/*` | Yes | Yes | Yes | Any active authenticated role (customer payment APIs require `CUSTOMER`) |

---

## 8. Route files not counted as pages

- `src/app/(app)/(shared)/assistant|notifications`, `dashboard/*`, `operator/*`, `admin/*`, `payment/*` are all under `(app)` so they share the `AuthGuard` and role layouts above.
- `/payment/*` pages each wrap `PaymentResultPage` in `<Suspense>`; `/admin/requests`, `/operator/requests` and `/waste-categories` wrap `useSearchParams` consumers in `<Suspense>`; `/login` and `/access-denied` wrap search-param consumers in `<Suspense>`. This satisfies Next.js 16's prerender rules under `cacheComponents`.
