# LOOPWISE — Frontend Test Plan & Verification

> Automated unit/component test plan and execution record for
> `C:\Projects\waste-resycle-frontend`.
>
> **Last executed:** 2026‑12‑20. `npm run test` → **11 files, 91 tests, 91 passed,
> 0 failed**. See [`FINAL_FRONTEND_AUDIT.md`](./FINAL_FRONTEND_AUDIT.md) for the full
> gate evidence (`lint`, `typecheck`, `test`, `build`).

---

## 1. Quality gates

```powershell
npm.cmd run typecheck   # tsc --noEmit (includes src/test)
npm.cmd run lint        # eslint (Next 16 core-web-vitals + TS + React Compiler rules)
npm.cmd run test        # vitest run
npm.cmd run build       # next build (Turbopack, cacheComponents + PPR)
```

A change is acceptable only when all four pass (4 React Compiler warnings from React Hook Form `watch()` are documented, not errors).

---

## 2. Tooling & configuration

| Layer | Choice | File |
| --- | --- | --- |
| Runner | **Vitest 5** (`environment: "jsdom"`, `globals: true`, `restoreMocks: true`, `testTimeout: 30000`) | `vitest.config.mts` |
| React transform | `@vitejs/plugin-react` (automatic JSX runtime) | `vitest.config.mts` |
| Paths | native `resolve.tsconfigPaths: true` (resolves `@/*`) | `vitest.config.mts` |
| DOM URL | jsdom `url: "http://localhost:3000"` | `vitest.config.mts` |
| Component testing | `@testing-library/react`, `@testing-library/user-event`, `@testing-library/jest-dom`; `configure({ asyncUtilTimeout: 5000 })` so async queries survive full-suite CPU contention | `src/test/setup.ts` |
| Network mocking | **MSW 3** (`setupServer`; unmocked requests fail the test via `onUnhandledFrame: "error"`) | `src/test/msw/server.ts`, `src/test/msw/handlers.ts`, `src/test/setup.ts` |
| Accessibility | `axe-core` via `expectNoAxeViolations` helper (colour-contrast rule disabled in jsdom) | `src/test/utils.tsx` |
| Environment polyfills | `matchMedia`, `ResizeObserver`, `IntersectionObserver`, `scrollIntoView`, pointer-capture methods, `HTMLElement.prototype.hasPointerCapture` | `src/test/setup.ts` |
| Test data | Typed fixture builders for users, categories, areas, centres, requests, payments, notifications, dashboards | `src/test/fixtures.ts` |
| E2E browser | **Not installed** | — (`BLOCKED`, see §7) |

### Test helpers

- `renderWithQuery(ui, { route? })` — fresh `QueryClient` per test (`retry: false`, `gcTime: 0`), retry options, and optional user in `AuthProvider` mock.
- `ok(data)` / `fail(status, code, message, errors)` — build backend envelopes `{ success, data }` / `{ success: false, code, message, errors }`.
- `testJwt(expOffsetSeconds)` — unsigned-shape JWT with `exp` for `/api/auth/token` responses (decoded client-side only for expiry).
- Default MSW handler: `GET */api/auth/token` → `{ token: testJwt() }`, so business calls obtain a Bearer token automatically.
- `expectNoAxeViolations(container)` — runs axe with the printed rule set minus `color-contrast` (jsdom has no layout/CSS computation); asserts zero violations.
- `next/navigation` (`useRouter`, `usePathname`, `useSearchParams`, `useParams`) is mocked per test file where the component navigates; `@/lib/auth/session` is mocked for shell components that call `useAuth()`.

---

## 3. Suite inventory (11 files, 91 tests)

### 3.1 `core.test.ts` — 23 tests (pure functions & contract constants)

| Describe | Tests |
| --- | --- |
| money and weight formatting (integer minor units only) | `formatMoney` poisha → `BDT 45.00`; `formatWeight` grams → kg up to 3 decimals; `formatPercent` edge cases; `formatDateOnly` from UTC-midnight ISO without timezone drift; local date input builders (`todayDateInput`, `addDaysDateInput`) |
| exact decimal conversion helpers | `kgInputToGrams` valid/invalid/rounding-free; `bdtInputToPoisha` within backend limits; `parseDecimalToInt`/`minorToDecimalString` no float drift |
| status constants are kept separate and exact | exactly `["ADMIN","OPERATOR","CUSTOMER"]`; request/payment/recycling/active status arrays exact and distinct; exact time-slot labels; backend limits (`MAX_REQUEST_ITEMS` 20, `MAX_WEIGHT_GRAMS_PER_ITEM` 1,000,000, `MAX_PRICE_PER_KG_MINOR` 10,000,000, AI limits); admin transition sets (`CANCELLABLE/REJECTABLE/ASSIGNABLE`); `getStatusMeta` labels per kind; role home paths |
| validation schemas | login; registration (phone, matching passwords, no role); operator temp password (letter + number); change password (new ≠ current); category & area admin schemas (including BDT price bounds, required description/examples) |
| HTTP client helpers | `toQueryString` skips empty values and encodes; `ApiError` + `getErrorMessage` + `getFieldErrors` extraction; `mapPickupServerFieldErrors` maps backend `items.N.*` / `pickup.*` paths onto pickup-form fields and drops unmapped paths |

### 3.2 `login-form.test.tsx` — 7 tests

- Client-side validation messages for invalid email/password.
- Sign-in with normalized email → `getMe()` → `refresh()` → redirect to role home (customer and operator).
- Rejects off-site `?next=` (`//evil.example`, absolute URL) and wrong-role `?next=` (e.g., customer next → `/admin/dashboard`).
- Honours safe in-app `?next=` for matching role (`/dashboard/requests/req-1`).
- Better Auth error message displayed without redirect; thrown Request errors surfaced via `getErrorMessage`.
- Password visibility toggle with accessible button name and input type switch.

### 3.3 `register-form.test.tsx` — 5 tests

- Only customer accounts: **no role selector** rendered.
- Empty/invalid input validation errors.
- Mismatched confirm password blocked before API call.
- Submits **only** name, email, password, phone (assert payload has no `role` / privilege fields), then fetches `getMe` and redirects to `/dashboard`.
- Duplicate email error from Better Auth rendered clearly.

### 3.4 `auth-guards.test.tsx` — 10 tests

`AuthGuard`: loading state while session resolves; unauthenticated → `/login?next=<encoded>`; inactive account → `/access-denied?reason=inactive`; renders children for active customer; operator with `mustChangePassword` → `/operator/profile?changePassword=1`; same operator is allowed to view `/operator/profile` so the password can be changed.

`RoleGuard`: renders children when role matches; redirects customer from admin area, operator from customer area, admin from operator area to `/access-denied`.

### 3.5 `status-badge.test.tsx` — 4 tests

- Every request status renders its own exact label (9 statuses).
- Payment statuses stay separate from request statuses (`UNPAID`, `PENDING`, `PAID`, `FAILED`; and recycling/reused labels as applicable).
- Recycling and active statuses plus missing (`null` → `—`) handled gracefully.
- `expectNoAxeViolations` passes on rendered status badges (automated accessibility check).

### 3.6 `payment-result.test.tsx` — 8 tests (`PaymentResultView`)

- Verified success only if backend reports request `paymentStatus === "PAID"`.
- Success redirect with backend still `PENDING` → "verification still in progress" (never trusts URL).
- Failed record → failure result with gateway `reason`.
- Cancelled kind with no paid record → cancelled state; cancelled kind but verified `PAID` → verified success.
- Verified paid on already `COMPLETED` request → completed heading.
- No `requestId` and no `transactionId` → neutral "No payment reference found".
- Verification request fails → error state.

### 3.7 `operator-forms.test.tsx` — 11 tests

**ScheduleForm (3):** default date today + `MORNING` → exact payload; past date rejected before API; backend error surfaced and `onDone` not called.

**CollectionForm (4):** every category requires a valid actual weight; future collection date rejected; exact integer gram payload (`actualWeight`) with no fee fields sent; server validation error surfaced and `onDone` not called.

**RecyclingForm (4):** recyclable + non-recyclable must equal collected weight ("… must equal the collected weight of 2.1 kg."); integer gram payload for pending categories with trimmed notes; processed categories locked (cannot be edited or re-submitted); all-processed request shows read-only completion message.

### 3.8 `assistant-page.test.tsx` — 5 tests

- Suggested question sends payload and renders reply with answering model name.
- Typed multi-turn messages include prior history; Clear chat resets conversation.
- Failure rolls back unanswered user message, restores the draft and shows the error.
- Message > 1500 chars rejected without calling the API.
- History trimmed to ≤ 20 messages / 12,000 chars, never starting with an assistant message.

### 3.9 `notifications-page.test.tsx` — 5 tests

- Unread count, messages and request links for `CUSTOMER` (`/dashboard/requests/:id`).
- Links for `OPERATOR` (`/operator/requests/:id`) and `ADMIN` (`/admin/requests/:id`).
- Mark single notification read sends `PATCH /notifications/:id/read` and refreshes inbox.
- Mark all read sends `PATCH /notifications/read-all`.
- Unread scope sent to server (`unreadOnly=true`); empty unread state shows reset action.

### 3.10 `public-ui.test.tsx` — 10 tests

- `parseSortValue` parses `field:order` and falls back to the default field/`desc` for malformed values (2 tests).
- `RequestPickupCta`: signed-out → `/login?next=%2Fdashboard%2Frequest-pickup`; customer → `/dashboard/request-pickup`; admin/operator → their own role dashboard (3 tests).
- `DateRangeFilter`: From/To date inputs, min/max constraints between bounds, change callbacks (1 test).
- `XLogoIcon` renders decorative inline SVG with `viewBox="0 0 24 24"` (1 test).
- `SiteFooter`: contact email + phone links, X/Facebook/Instagram links from env, Privacy Policy / Terms links, copyright, live category links (`/waste-categories?category=…`) + view-all link, browse fallback when no categories (2 tests).
- `FeaturedCategories`: live category card renders server price and “Learn More” link to `/waste-categories?category=…` (1 test).

### 3.11 `request-pickup-wizard.test.tsx` — 3 tests

- Step 1 blocks progression with per-field messages when category/weight are missing (no step-2 heading rendered).
- Full 4-step walk-through: select category + weight → pickup details (area selection auto-fills city, date) → photos/notes → Step 4 review shows `BDT 20.00 / kg`, estimated weight, “No fee is calculated in your browser” notice and **no** client-computed `BDT 50.00`; submit sends `{ items: [{ categoryId, estimatedWeight: 2500 }], pickup: { … } }` and redirects to `/dashboard/requests/req-1`.
- Completed stepper step is clickable to jump back to Step 1 with entered values preserved.

---

## 4. Requirements → test coverage matrix

| Area | Requirement IDs (see `REQUIREMENT_TRACEABILITY.md`) | Tests | Status |
| --- | --- | --- | --- |
| Formatting/money/weight helpers | UI-003, UI-006, CUS-002 | `core.test.ts` | PASS |
| Status constants & labels | UI-006, PAY-001 | `core.test.ts`, `status-badge.test.tsx` | PASS |
| Validation schemas | AUTH-001, ADM-002, ADM-003, ADM-004 | `core.test.ts` + form tests | PASS |
| Login/register/auth redirects | AUTH-001…003 | `login-form.test.tsx`, `register-form.test.tsx` | PASS |
| Guards & role redirects | AUTH-006, AUTH-008 | `auth-guards.test.tsx` | PASS |
| Payment result verification | CUS-008, PAY-001 | `payment-result.test.tsx` | PASS |
| Operator schedule/collection/recycling | OPS-003, OPS-004, OPS-005 | `operator-forms.test.tsx` | PASS |
| Assistant | AI-001, AI-002 | `assistant-page.test.tsx` | PASS |
| Notifications | NOTIF-001…003 | `notifications-page.test.tsx` | PASS |
| Customer request-pickup 4-step wizard | CUS-002 | `request-pickup-wizard.test.tsx` (validation, review/no fee maths, payload, stepper) | PASS (basic flow; 422 path mapping still unit-tested only) |
| Public chrome & home/services/categories | PUB-001…004 | `public-ui.test.tsx` (`RequestPickupCta`, footer, FeaturedCategories, sort/date helpers) | PASS (page-level code review for Services/Waste categories) |
| Advanced list controls (Challenge 1) | CHAL-001 | `parseSortValue`, `DateRangeFilter` tests + query-param code review against backend whitelists | PASS (helper-level + code review) |
| Accessibility (automated axe) | A11Y-003 | `status-badge.test.tsx` | PARTIAL (only badge) |
| Admin request action gating | ADM-006 | transition sets in `core.test.ts` only | PARTIAL (no component test yet) |
| Admin CRUD dialogs, dashboards/charts, list pages | ADM-001…005, OPS-002/007, CUS-003…007 | Manual code review | PARTIAL (implemented; no component tests yet) |

---

## 5. What is deliberately **not** asserted as passing

- **No live backend tests**: all HTTP is intercepted by MSW; nothing in the suite talks to Express, MongoDB, Cloudinary, Gemini or SSLCommerz.
- **No real-browser rendering**: jsdom does not compute CSS colours/layout; axe colour-contrast is disabled and visual/responsive checks are not covered.
- **No end-to-end flow**: Playwright is not installed, so public→register→login→request→pay→operator→admin journeys are not automated.

---

## 6. Manual / scripted checks used to supplement tests

- `npm run build` route table confirms all 34 page routes + `_not-found` + `/icon.svg` compile and prerender/partial-prerender as expected (37 static/prerender entries).
- Source review of every page's API usage against `src/lib/api/index.ts` (recorded in `FRONTEND_API_MAPPING.md`).
- Numerical contrast checks of design tokens (`DESIGN_SYSTEM.md`).
- `curl`/browser smoke tests against a running backend were **not** performed here (`BLOCKED`).

---

## 7. Gaps & next tests to add

| Gap | Priority | Notes |
| --- | --- | --- |
| Playwright E2E (install `@playwright/test`, config `webServer`, auth storage state) | High | `BLOCKED` — dependency not installed; needs backend + seeded DB + provider creds for full flow |
| `AdminRequestDetail` action gating tests (approve only `REQUESTED`, reject reason length, reassign `APPROVED|SCHEDULED`, cancel, delete disabled rules, server error toasts) | High | Rules implemented; add RTL/MSW tests mirroring `operator-forms.test.tsx` |
| Customer `request-pickup` MSW-mocked `422` `errors[].path` landing on fields + jump to offending step; duplicate-category prevention; 20-item cap | Medium | Basic wizard flow, validation, payload and no-fee-arithmetic assertions covered in `request-pickup-wizard.test.tsx`; pure path mapping covered in `core.test.ts` |
| `DashboardShell` unread bell + sign-out cache/token clearing | Medium | Needs MSW + auth mock; core `clearAccessTokenCache` covered indirectly |
| Payment session start/`409 PAYMENT_PENDING` resume UI test | Medium | Logic implemented in `/dashboard/requests/[id]` |
| List pages (search/status filter/pagination/out-of-range) for customer/operator/admin requests, payments, admin categories/areas/operators | Medium | Shared `Pagination` + `ErrorState`/`EmptyState` components are already exercised indirectly |
| Axe checks on more pages (forms, payment result, dialogs, assistant) | Medium | Extend `expectNoAxeViolations` usage |
| Live integration smoke script against `http://localhost:5000` via Next `/api` proxy | High (when backend available) | `BLOCKED` on backend run/credentials |

---

## 8. Conventions for new tests

1. Put tests in `src/test/<name>.test.ts(x)`; keep them type-clean (`tsc --noEmit` includes them).
2. Mock network at the MSW boundary (`server.use(http.get("*/api/...", () => HttpResponse.json(ok(...))))`), not by stubbing `@/lib/api`, so envelope/auth/query handling is exercised. Remember `onUnhandledFrame: "error"` — any unmocked request fails the suite.
3. Mock `next/navigation` and `@/lib/auth/session` only when the component under test calls them; keep router push/replace assertions in the mock spies.
4. Use fixture builders from `src/test/fixtures.ts` and override only the fields relevant to the case.
5. Keep component queries role/label based (`getByRole`, `getByLabelText`); avoid CSS-class selectors. Note: in jsdom, accessible names concatenate visually hidden spans, and the shadcn `Select` renders both a native `<select>` and a trigger button.
6. For accessibility checks, call `await expectNoAxeViolations(container)` and remember the `color-contrast` rule is disabled under jsdom.
7. Never write a test that asserts a hardcoded business value coming from the frontend (fees, prices, stats); assert that the **server-returned** value is rendered or the **submitted payload** matches backend contract.
