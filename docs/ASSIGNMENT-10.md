# LOOPWISE — Frontend Assignment 10 Requirements

> Source of truth for the **frontend** deliverables. This mirrors the frontend-applicable
> requirements of the LOOPWISE Assignment 10 master specification. The full-stack
> backend master prompt lives in the backend repository at
> `C:\Projects\waste-resycle-server\docs\ASSIGNMENT-10.md` (not modified by this project).
> Every requirement here is traced to implementation and test evidence in
> [`REQUIREMENT_TRACEABILITY.md`](./REQUIREMENT_TRACEABILITY.md).

**Product:** LOOPWISE — Smart Waste Collection & Recycling Platform
**Tagline:** Waste. Reimagined.
**Stack:** Next.js 16 (App Router) · TypeScript · Tailwind CSS v4 · shadcn/ui · Better Auth client · TanStack Query · React Hook Form + Zod · Recharts · Vitest + Testing Library + MSW + axe-core

---

## 1. Non-negotiable rules

1. Exactly three roles exist in the UI: `ADMIN`, `OPERATOR`, `CUSTOMER`. Never introduce a fourth role or a role selector on public registration.
2. No fake login, no mock credentials, no hardcoded role in `localStorage`/cookies used as authority, no "demo mode" bypass.
3. No fake payments. Payment status is only ever what the backend reports; a success/failure/cancel URL is a hint that must be verified against the API.
4. No hardcoded categories, prices, areas, statistics, requests or notifications in production UI. Every number and list comes from the API.
5. No browser fee arithmetic. Money is integer poisha and weights are integer grams; the server computes `estimatedFee`, `finalFee` and line fees (`estimatedLineFee`, `actualLineFee`). The browser may only convert user decimal input (kg / BDT) to exact integers for submission and format server values for display.
6. Status constants are never merged or renamed:
   - Request: `REQUESTED`, `APPROVED`, `REJECTED`, `SCHEDULED`, `COLLECTED`, `AWAITING_PAYMENT`, `PAID`, `COMPLETED`, `CANCELLED`
   - Payment (on request): `UNPAID`, `PENDING`, `PAID`, `FAILED`
   - Payment record: `PENDING`, `PAID`, `FAILED`
   - Recycling processing: `PENDING`, `PROCESSED`
   - Active state: `ACTIVE`, `INACTIVE`
   - Time slots: `MORNING`, `AFTERNOON`, `EVENING` with exact labels `Morning (08:00 - 12:00)`, `Afternoon (12:00 - 16:00)`, `Evening (16:00 - 20:00)`
7. Client guards (`AuthGuard`, `RoleGuard`, conditional UI) are UX only. The Express backend is the sole authority on identity, role, ownership, pricing and status; every API request carries the short-lived JWT verified server-side.
8. Never expose Gemini, Cloudinary, SSLCommerz, database or JWT secrets to the browser. Only `NEXT_PUBLIC_*` values reach the client.
9. Do not modify the backend repository. The backend contract is consumed as-is from `C:\Projects\waste-resycle-server`.
10. Do not claim a feature is verified end-to-end when it depends on backend credentials/services that were not available. Use the honest statuses `PASS`, `PARTIAL`, `BLOCKED`, `FAIL` in every audit/traceability doc.

---

## 2. Design system requirements

- Exact brand tokens:
  - `--forest: #163B32`
  - `--limestone: #F2F0E7`
  - `--lime: #C7E36B`
  - `--carbon: #202A26`
  - `--white: #FFFFFF`
  - `--muted: #758078`
  - `--border: #E2E7E1`
- Semantic tokens for success / warning / error / info with soft backgrounds (text pairs meet WCAG AA on their soft backgrounds and on white/limestone).
- `--muted-strong` for secondary body text so it passes WCAG AA (≥ 4.5:1) on white and limestone. `--muted` may only be used for non-essential decoration or large text; the codebase uses `text-muted-foreground` mapped to `--muted-strong`.
- `--lime` is never used as text on `--white` or `--limestone` (contrast is insufficient). Lime is used as an accent on `--forest` or as a background behind forest text.
- Typography: **Plus Jakarta Sans** for headings, **DM Sans** for body, **IBM Plex Mono** for labels, numbers/codes and eyebrow text.
- Local images only: assets in `public/images/` with meaningful `alt` text describing the subject; no unverified external image URLs.
- Responsive from 320 px upward; touch targets ≥ 44 px where practical; motion respects `prefers-reduced-motion`.

---

## 3. Authentication requirements

- Use the **Better Auth client** (`better-auth/react`) only; no hand-rolled auth calls or password hashing.
- Registration fields: Full Name, Email, Phone Number, Password, Confirm Password. Public registration always creates `CUSTOMER` (no role field is sent).
- Login with email + password. Optional "Continue with Google" only when `NEXT_PUBLIC_GOOGLE_AUTH_ENABLED=true` (and the backend has Google OAuth configured).
- After login, determine the role from the backend (`GET /api/auth/me`) and redirect to the role home:
  - `CUSTOMER` → `/dashboard`
  - `OPERATOR` → `/operator/dashboard` (or `/operator/profile?changePassword=1` when `mustChangePassword`)
  - `ADMIN` → `/admin/dashboard`
- Honour a safe in-app `?next=` path only when it belongs to the authenticated role's route area; reject off-site URLs (`//evil`, absolute URLs) and wrong-area paths.
- JWT flow: browser calls `GET /api/auth/token` (same-origin, `credentials: "include"`) to obtain a short-lived JWT when a Bearer token is needed; token is cached in memory only (never localStorage), cleared on sign-out, refreshed on expiry/401 retry once. Browser talks same-origin `/api/*`, proxied by `next.config.ts` to the backend (`BACKEND_ORIGIN`, default `http://localhost:5000`) so cookies are first-party.
- Change password via Better Auth `changePassword` for all roles. Operator accounts with `mustChangePassword=true` are redirected to `/operator/profile?changePassword=1` and must change their temporary password before business APIs work (`403 PASSWORD_CHANGE_REQUIRED` is surfaced clearly).
- Inactive/deactivated accounts (`403 ACCOUNT_INACTIVE` or sign-in rejection) are sent to `/access-denied?reason=inactive`.
- Session guard shows a loading state while the session is being resolved; unauthenticated visitors go to `/login?next=<encoded path>`.
- Admin accounts are created only by the backend bootstrap script; there is no frontend admin creation route. Operators are created only by an Admin on `/admin/operators`.

---

## 4. Required routes

### Public
`/`, `/about`, `/services`, `/waste-categories`, `/login`, `/register`, `/privacy-policy`, `/terms`

### Customer (`CUSTOMER` only)
`/dashboard`, `/dashboard/request-pickup`, `/dashboard/requests`, `/dashboard/requests/[id]`, `/dashboard/payments`, `/dashboard/profile`

### Operator (`OPERATOR` only)
`/operator/dashboard`, `/operator/requests`, `/operator/requests/[id]`, `/operator/recycling`, `/operator/profile`

### Admin (`ADMIN` only)
`/admin/dashboard`, `/admin/categories`, `/admin/operators`, `/admin/areas`, `/admin/requests`, `/admin/requests/[id]`, `/admin/profile`

### Shared authenticated
`/notifications`, `/assistant` (all roles, shell adapts to the user's role), and payment result pages:
`/payment/success`, `/payment/failed`, `/payment/cancelled`

### System
`/unauthorized`, `/access-denied`, 404 (`not-found.tsx`), root error boundary (`error.tsx`)

---

## 5. Feature requirements by area

### 5.1 Public site
- Home page explains the service, shows live published categories and active service areas from the API (never hardcoded), pricing explanation, workflow steps and calls to action.
- About, Services, Privacy Policy, Terms pages are complete, original LOOPWISE content.
- Waste categories page lists active categories from the API with search, pagination, price per kg, accepted examples, image and detail dialog.
- Header/footer navigation adapts to auth state and role; mobile nav uses a sheet.

### 5.2 Customer
- Dashboard: live stats from `GET /api/customer/dashboard` plus recent requests; no fabricated numbers.
- New pickup request: choose active service area (address, city, preferred date not in the past, time slot, instructions) and 1–20 active categories with estimated weight in kg, optional description and waste image upload (`POST /api/uploads`); show category unit prices and state clearly that the server calculates the fee. Handles server validation errors per field (`errors[].path`).
- Requests list: search, status filter, pagination, status/payment badges separately; link to request detail.
- Request detail: request number, items with estimated/actual weights and line fees, pickup info, timeline, rejection reason, collection notes/proof, recycling records; cancel action only for `REQUESTED | APPROVED | SCHEDULED`; payment action only when `status === AWAITING_PAYMENT` and `paymentStatus !== PAID`; start payment session (`POST /api/payments/:requestId/session`) and redirect to `gatewayPageUrl`; if `409 PAYMENT_PENDING` with `errors[0].gatewayPageUrl`, offer/redirect to the existing pending gateway page; idempotency key sent per attempt.
- Payments: list own payments with search/status filter/pagination; paginated payment detail dialog (amount in BDT, transaction ID, method, status badge, paid time, failure reason when present).
- Profile: update name / phone / optional image via `GET/PATCH /api/customer/profile`; change password form.
- Payment result pages (`/payment/success|failed|cancelled`): re-fetch request and payment records from the API and display only server-verified state. A payment is successful only when the backend reports the request `paymentStatus === "PAID"` / payment record `PAID`; `PENDING` shows "verification still in progress"; failed/cancelled shows the gateway reason if present. Missing references show a neutral "No payment reference found" state. Gateway result is never trusted by itself.

### 5.3 Operator
- Dashboard: live stats from `GET /api/operator/dashboard` and `GET /api/operator/analytics` (assigned counts, collected weights, category/status charts).
- Requests list: assigned requests only, search/filter/pagination.
- Request detail: schedule form (`PATCH .../schedule`) for `APPROVED` requests (date today or future, time slot exact labels); collection form (`PATCH .../collection`) for `SCHEDULED` requests (actual weight per category in kg → integer grams, collection date not in the future, optional notes, optional collection proof upload); recycling form (`PATCH .../recycling`) only after `PAID` (recyclable + non-recyclable must equal each collected weight, optional center/notes, `PENDING`/`PROCESSED` status; processed records are locked/read-only); complete action (`PATCH .../complete`) only when every category is processed; timeline and customer info.
- Recycling page: paid requests requiring processing from `GET /api/operator/recycling`.
- Profile: account info + change password (operators with a temporary password must change it here).

### 5.4 Admin
- Dashboard: live stats + charts from `GET /api/admin/dashboard` and `GET /api/admin/analytics` (users, requests, pending, scheduled, completed, collected/recycled weights, verified revenue, monthly requests/revenue, category distribution, recycling performance, status distribution).
- Categories: CRUD (`/api/admin/categories*`) with name, description, price per kg in BDT (converted to poisha), accepted waste examples list, status, category image upload (requires paired `imageUrl` + `imagePublicId`); used categories cannot be deleted (server enforced, UI hides/disables delete when used).
- Areas: CRUD (`/api/admin/areas*`) with area name, city/district, description, status; used areas cannot be deleted.
- Operators: list, create (name, email, phone, temporary password including letter+number; server forces role `OPERATOR` and `mustChangePassword`), view detail with statistics and recent assigned requests, edit name/phone/isActive, delete only unused operators.
- Requests: list all with search, status/payment filters, pagination; detail with approve (only `REQUESTED`, choose active operator), reject (`REQUESTED|APPROVED`, reason 3–500 chars), reassign (`APPROVED|SCHEDULED`, active operator), cancel (`REQUESTED|APPROVED|SCHEDULED`, optional reason 3–500 chars), delete only when eligible (no collection date, actual weights, payments or recycling records and not `AWAITING_PAYMENT|PAID|COMPLETED`; server remains authoritative), payments table, recycling tracker, timeline and collection proof.
- Profile: account info + change password.

### 5.5 AI assistant
- `/assistant` for all authenticated roles: chat UI with suggested questions, message history in component state, character counter (max 1500 chars), sends `POST /api/ai/chat` with `{ messages }` (history trimmed to 20 messages / 12,000 chars, never starting with an assistant message), shows reply and model name, rolls back the unanswered user message and restores the draft on failure, surfaces rate-limit/503/504 errors, "Clear chat" resets the conversation, disclaimer that AI answers are not authoritative.

### 5.6 Notifications
- `/notifications` for all roles: list own notifications with pagination (12/page), All/Unread scope, type filter, unread badges, "Mark as read" per item, "Mark all as read", "Open request" links to the role-appropriate request detail page (`/dashboard/requests/:id`, `/operator/requests/:id`, `/admin/requests/:id`); empty/out-of-range page handling; header bell shows unread count from live API.

### 5.7 Analytics & charts
- Recharts charts fed only by backend analytics data; zero/empty datasets render empty states, not fake curves. Charts use the brand chart palette with accessible labels and surrounding textual summaries.

### 5.8 Error, empty and loading states
- Every data view has loading, error (with retry) and empty states from shared components.
- Global `error.tsx` boundary and 404 page styled with brand layout.
- 401/403/ACCOUNT_INACTIVE/PASSWORD_CHANGE_REQUIRED handled in auth layer.

---

## 6. Accessibility requirements

- Semantic landmarks (`header`, `nav`, `main#main-content`, `footer`), skip link to main content.
- Every form control has a programmatic label; errors are announced/associated and shown next to fields; required/invalid state exposed.
- Keyboard-operable dialogs/sheets/menus (Radix primitives), visible focus rings, logical focus order.
- Status conveyed by text + colour (status badges always contain the status label).
- Images have meaningful `alt`; decorative images are `aria-hidden`/empty alt.
- Live regions for async counts/chat; reduced-motion support in CSS.
- Automated axe checks on components plus a manual WCAG 2.2 AA checklist in [`ACCESSIBILITY_CHECKLIST.md`](./ACCESSIBILITY_CHECKLIST.md).

---

## 7. Testing requirements

- Vitest + React Testing Library + MSW (API mocks) + axe-core covering: public/auth forms, guards and role redirects, customer payment-result verification, operator schedule/collection/recycling forms, admin action gating rules, assistant chat limits and rollback, notifications (filter, mark read, role-specific links), formatting/validation/status constants, accessibility checks.
- `npm run lint`, `npm run typecheck`, `npm run test`, `npm run build` must all pass.
- Playwright E2E and live-backend tests are desirable; if tooling or credentials are unavailable they must be reported as `BLOCKED`/`PARTIAL`, never claimed as passed.

---

## 8. Required documentation (`docs/`)

`ASSIGNMENT-10.md`, `API_CONTRACT.md`, `DATA_MODEL.md`, `REQUIREMENT_TRACEABILITY.md`, `INITIAL_FRONTEND_AUDIT.md`, `FRONTEND_ARCHITECTURE.md`, `DESIGN_SYSTEM.md`, `PAGE_INVENTORY.md`, `FRONTEND_API_MAPPING.md`, `ACCESSIBILITY_CHECKLIST.md`, `FRONTEND_TEST_PLAN.md`, `FINAL_FRONTEND_AUDIT.md`.

Statuses in all docs use: `PASS`, `PARTIAL`, `BLOCKED`, `FAIL`. Backend-credential-dependent features and live E2E verification are reported honestly.
