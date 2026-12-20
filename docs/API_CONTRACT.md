# LOOPWISE — Frontend API Contract

> **Purpose:** the HTTP contract the LOOPWISE frontend consumes and implements against.
> **Derivation:** written against the authoritative Express backend in
> `C:\Projects\waste-resycle-server` (source under `src/`, plus its
> `docs/API_CONTRACT.md`, `docs/DATA_MODEL.md`, `docs/WORKFLOW_AND_STATUS.md`) as of 2026‑12‑18.
> The backend repository was not modified.
>
> **Verification status:** `PARTIAL` — the contract is derived from backend source/docs and
> encoded in `src/types/api.ts` + `src/lib/api/index.ts`; unit/component tests mock the API
> with MSW. Live end-to-end verification against a running backend with MongoDB, Cloudinary,
> Gemini and SSLCommerz credentials is `BLOCKED` in this environment (see
> [`FINAL_FRONTEND_AUDIT.md`](./FINAL_FRONTEND_AUDIT.md)).

---

## 1. Topology & base URL

| Item | Value |
| --- | --- |
| Browser API base | `NEXT_PUBLIC_API_URL` — default `/api` (same-origin) |
| Browser auth base | `NEXT_PUBLIC_BETTER_AUTH_URL` — default the current origin (`window.location.origin`, SSR fallback `NEXT_PUBLIC_APP_URL`) |
| Proxy | `next.config.ts` rewrites `/api/:path*` → `${BACKEND_ORIGIN}/api/:path*` (server-side `BACKEND_ORIGIN`, default `http://localhost:5000`) |
| Backend direct (dev docs) | `http://localhost:5000` |

Why same-origin proxy: Better Auth session cookies remain first-party/host-only, and the
browser never needs `BACKEND_ORIGIN` (which stays server-side). All API calls send
`credentials: "include"`.

---

## 2. Authentication & JWT flow

1. **Register:** Better Auth `POST /api/auth/sign-up/email` with `{ name, email, password, phone }`.
   Public registration **always** creates `CUSTOMER` (`isActive: true`, `mustChangePassword: false`).
   Privilege fields (`role`, `isAdmin`, `isOperator`, …) are never sent by the frontend and are rejected/ignored server-side.
2. **Login:** Better Auth `POST /api/auth/sign-in/email` with `{ email, password }` (via `authApi.signInEmail`).
   Deactivated accounts are refused by Better Auth (`"This account has been deactivated. Please contact support."`).
3. **Google OAuth (optional):** `authApi.signInSocial("google", callbackURL)` → Better Auth `POST /api/auth/sign-in/social`; only exposed when `NEXT_PUBLIC_GOOGLE_AUTH_ENABLED=true`.
4. **Identity / role:** frontend calls `GET /api/auth/me` (`Authorization: Bearer <jwt>`) to learn the authoritative `role`, `isActive`, `mustChangePassword`; redirects are chosen from that response, never from sign-in request data.
5. **JWT for business APIs:** `GET /api/auth/token` with the session cookie returns `{ token }` (Better Auth JWT plugin, short-lived, default 15 min). The client fetches it directly with `credentials: "include"`, caches it **in memory only** (using the JWT `exp` minus 30 s), sends `Authorization: Bearer <token>` on every business API call, and on a `401` clears/refreshes the token and retries the request **once**.
6. **Logout:** Better Auth `POST /api/auth/sign-out`; frontend clears the in-memory token cache and React Query cache.
7. **Change password:** Better Auth `POST /api/auth/change-password` with `{ currentPassword, newPassword, revokeOtherSessions: true }`. Operators with `mustChangePassword=true` are redirected to `/operator/profile?changePassword=1`; business APIs return `403 FORBIDDEN` with `errors: [{ reason: "PASSWORD_CHANGE_REQUIRED" }]` until changed. After success the session/`me` is refreshed.

Frontend implementation: `src/lib/auth-client.ts`, `src/lib/api/http.ts`, `src/lib/auth/session.tsx`, `src/lib/auth/guard.tsx`.

---

## 3. Envelopes, errors, pagination

### 3.1 Success envelope

```json
{ "success": true, "message": "Human-readable message", "data": { } }
```

The typed client (`apiRequest<T>`) returns `data` as `T`. Better Auth `/api/auth/*` responses use Better Auth's own shape, not this envelope. `GET /api/auth/token` returns `{ "token": "<jwt>" }` directly.

### 3.2 Error envelope

```json
{ "success": false, "message": "Human-readable message", "code": "MACHINE_CODE", "errors": [] }
```

`errors` items for validation: `{ path, message, code }`; for business conflicts they may be contextual objects, e.g. `{ currentStatus, requestedStatus }`, `{ reason: "PASSWORD_CHANGE_REQUIRED" }`, or for `PAYMENT_PENDING`: `{ paymentId, transactionId, gatewayPageUrl }`.

### 3.3 HTTP status / code handling in the UI

| HTTP | `code` | Frontend handling |
| --- | --- | --- |
| 400 | `VALIDATION_ERROR` | Show `message` |
| 401 | `UNAUTHENTICATED` | Retry once with a fresh token, otherwise surface error / re-authenticate |
| 403 | `FORBIDDEN` | If `errors[]` contains `reason: "PASSWORD_CHANGE_REQUIRED"` → prompt operator password change; otherwise show error |
| 403 | `ACCOUNT_INACTIVE` | Redirect to `/access-denied?reason=inactive` |
| 404 | `NOT_FOUND` | Show not-found/error state (also returned for non-owned/assigned resources) |
| 409 | `CONFLICT`, `INVALID_TRANSITION` | Show server message (e.g. used category/area cannot be deleted, invalid status action) |
| 409 | `PAYMENT_PENDING` | Use `errors[0].gatewayPageUrl` to resume the live pending payment attempt |
| 413 | `UPLOAD_ERROR` | Upload-size error on `ImageUpload` |
| 422 | `VALIDATION_ERROR` | Map `errors[].path` to form fields where wired (`/dashboard/request-pickup` uses `mapPickupServerFieldErrors` for `items.*` and `pickup.*` paths); otherwise show `message` |
| 429 | `RATE_LIMITED` | Show server message (AI chat, auth, payments, uploads) |
| 502 | `PAYMENT_GATEWAY_ERROR`, `AI_PROVIDER_ERROR` | Show provider-specific error message |
| 503 | `SERVICE_UNAVAILABLE` | Show "service not configured/unavailable" message |
| 504 | `AI_TIMEOUT` | Show timeout error in assistant |
| 500 | `INTERNAL_ERROR` | Show generic message |

`ApiError` (`src/lib/api/http.ts`) exposes `status`, `code`, `message`, `errors`, `passwordChangeRequired`; helpers `getErrorMessage`, `getFieldErrors`.

### 3.4 Pagination

```json
{
  "items": [],
  "meta": { "page": 1, "limit": 10, "total": 0, "totalPages": 0, "hasNextPage": false, "hasPreviousPage": false }
}
```

Query helpers: `page` (≥1, default 1), `limit` (1–100, default 10), `search` (≤100 chars, regex-escaped), `sortOrder` (`asc|desc`), `sortBy` (endpoint whitelist), `startDate`/`endDate` (`YYYY-MM-DD`). Unknown query keys are rejected with `422`. The frontend `toQueryString` skips `undefined`, `null`, and empty strings.

### 3.5 Units & dates

- **Money:** integer minor units (poisha). `BDT 1.00 = 100`. Display via `formatMoney` (`"BDT 45.00"`); input parsing via `bdtInputToPoisha`.
- **Weights:** integer grams. Display via `formatWeight` (`"2.1 kg"`); input parsing via `kgInputToGrams` (0.001–1000 kg, up to 3 decimals), recycling reconciliation uses 0-allowed parsing.
- **Date-only values:** sent as `YYYY-MM-DD`; serialized responses are UTC-midnight ISO strings (`"2026-02-01T00:00:00.000Z"`). `formatDateOnly` reads the date portion without timezone drift.
- **Timestamps:** ISO-8601 UTC (`createdAt`, `updatedAt`, `paidAt`, `processedAt`, timeline `at`).

---

## 4. Endpoint index

Access legend: `Public` = no auth; `Session` = Better Auth session cookie; `Any active` = any active authenticated role (operator needs password changed); `CUSTOMER`, `OPERATOR`, `ADMIN` = role-bound (verified against the DB user, not token claims).

| # | Method | Path | Access | Frontend consumer |
| --- | --- | --- | --- | --- |
| 1 | GET | `/api/health` | Public | `getHealth` (typed client; not shown in UI) |
| 2 | * | `/api/auth/*` | Public/Session | Better Auth client (`signUpEmail`, `signInEmail`, `signOut`, `changePassword`, `signInSocial`) |
| 3 | GET | `/api/auth/token` | Session cookie | `getAccessToken` (`http.ts`) |
| 4 | GET | `/api/auth/jwks` | Public | Backend verification only |
| 5 | GET | `/api/auth/me` | Any active | `getMe` (session bootstrap, login/register redirects) |
| 6 | GET | `/api/categories` | Public | `listPublicCategories` (home, footer category links, waste-categories, services, request-pickup) |
| 7 | GET | `/api/categories/:id` | Public | `getPublicCategory` (category detail dialog) |
| 8 | GET | `/api/areas` | Public | `listPublicAreas` (home, request-pickup) |
| 9 | GET | `/api/recycling-centers` | Any active | `listRecyclingCenters` (operator request detail recycling form) |
| 10 | POST | `/api/uploads` | Any active | `uploadImage` (`ImageUpload`: category image, waste image, collection proof) |
| 11 | GET | `/api/notifications` | Any active | `listNotifications` (notifications page, dashboard shell bell) |
| 12 | PATCH | `/api/notifications/:id/read` | Any active | `markNotificationRead` |
| 13 | PATCH | `/api/notifications/read-all` | Any active | `markAllNotificationsRead` |
| 14 | POST | `/api/ai/chat` | Any active | `chatWithAssistant` (`/assistant`) |
| 15 | GET | `/api/customer/profile` | CUSTOMER | `getCustomerProfile` (`CustomerProfileForm`) |
| 16 | PATCH | `/api/customer/profile` | CUSTOMER | `updateCustomerProfile` |
| 17 | POST | `/api/customer/requests` | CUSTOMER | `createCustomerRequest` (`/dashboard/request-pickup`) |
| 18 | GET | `/api/customer/requests` | CUSTOMER | `listCustomerRequests` (`/dashboard/requests`, dashboard recent requests) |
| 19 | GET | `/api/customer/requests/:id` | CUSTOMER owner | `getCustomerRequest` (`/dashboard/requests/[id]`, payment result) |
| 20 | PATCH | `/api/customer/requests/:id/cancel` | CUSTOMER owner | `cancelCustomerRequest` (`/dashboard/requests/[id]`) |
| 21 | GET | `/api/customer/payments` | CUSTOMER | `listCustomerPayments` (`/dashboard/payments`, payment result) |
| 22 | GET | `/api/customer/payments/:id` | CUSTOMER owner | `getCustomerPayment` (`/dashboard/payments` detail dialog) |
| 23 | GET | `/api/customer/dashboard` | CUSTOMER | `getCustomerDashboard` (`/dashboard`) |
| 24 | GET | `/api/customer/analytics` | CUSTOMER | `getCustomerAnalytics` (typed client; optional for customer analytics views) |
| 25 | POST | `/api/payments/:requestId/session` | CUSTOMER owner | `createPaymentSession` (`/dashboard/requests/[id]`) |
| 26 | POST | `/api/payments/sslcommerz/success` | Public (gateway) | Backend callback → 302 to `/payment/success?requestId&transactionId` |
| 27 | POST | `/api/payments/sslcommerz/fail` | Public (gateway) | Backend callback → 302 to `/payment/failed?requestId&transactionId&reason` |
| 28 | POST | `/api/payments/sslcommerz/cancel` | Public (gateway) | Backend callback → 302 to `/payment/cancelled?requestId&transactionId&reason=cancelled` |
| 29 | POST | `/api/payments/sslcommerz/ipn` | Public (gateway) | Backend only (always 200 JSON) |
| 30 | GET | `/api/operator/requests` | OPERATOR | `listOperatorRequests` (`/operator/requests`) |
| 31 | GET | `/api/operator/requests/:id` | OPERATOR assigned | `getOperatorRequest` (`/operator/requests/[id]`) |
| 32 | PATCH | `/api/operator/requests/:id/schedule` | OPERATOR assigned | `scheduleOperatorPickup` (`ScheduleForm`) |
| 33 | PATCH | `/api/operator/requests/:id/collection` | OPERATOR assigned | `recordOperatorCollection` (`CollectionForm`) |
| 34 | PATCH | `/api/operator/requests/:id/recycling` | OPERATOR assigned | `updateOperatorRecycling` (`RecyclingForm`) |
| 35 | PATCH | `/api/operator/requests/:id/complete` | OPERATOR assigned | `completeOperatorRequest` (`/operator/requests/[id]`) |
| 36 | GET | `/api/operator/recycling` | OPERATOR | `listOperatorRecycling` (`/operator/recycling`, `/operator/requests/[id]`) |
| 37 | GET | `/api/operator/dashboard` | OPERATOR | `getOperatorDashboard` (`/operator/dashboard`) |
| 38 | GET | `/api/operator/analytics` | OPERATOR | `getOperatorAnalytics` (`/operator/dashboard`) |
| 39 | GET | `/api/admin/dashboard` | ADMIN | `getAdminDashboard` (`/admin/dashboard`) |
| 40 | GET | `/api/admin/analytics` | ADMIN | `getAdminAnalytics` (`/admin/dashboard`) |
| 41 | GET | `/api/admin/categories` | ADMIN | `listAdminCategories` (`/admin/categories`) |
| 42 | POST | `/api/admin/categories` | ADMIN | `createAdminCategory` (`/admin/categories`) |
| 43 | GET | `/api/admin/categories/:id` | ADMIN | `getAdminCategory` (typed client) |
| 44 | PATCH | `/api/admin/categories/:id` | ADMIN | `updateAdminCategory` (`/admin/categories`) |
| 45 | DELETE | `/api/admin/categories/:id` | ADMIN | `deleteAdminCategory` (`/admin/categories`) |
| 46 | GET | `/api/admin/areas` | ADMIN | `listAdminAreas` (`/admin/areas`) |
| 47 | POST | `/api/admin/areas` | ADMIN | `createAdminArea` (`/admin/areas`) |
| 48 | GET | `/api/admin/areas/:id` | ADMIN | `getAdminArea` (typed client) |
| 49 | PATCH | `/api/admin/areas/:id` | ADMIN | `updateAdminArea` (`/admin/areas`) |
| 50 | DELETE | `/api/admin/areas/:id` | ADMIN | `deleteAdminArea` (`/admin/areas`) |
| 51 | GET | `/api/admin/operators` | ADMIN | `listAdminOperators` (`/admin/operators`, `/admin/requests/[id]` assignee select) |
| 52 | POST | `/api/admin/operators` | ADMIN | `createAdminOperator` (`/admin/operators`) |
| 53 | GET | `/api/admin/operators/:id` | ADMIN | `getAdminOperator` (`/admin/operators` detail) |
| 54 | PATCH | `/api/admin/operators/:id` | ADMIN | `updateAdminOperator` (`/admin/operators`) |
| 55 | DELETE | `/api/admin/operators/:id` | ADMIN | `deleteAdminOperator` (`/admin/operators`) |
| 56 | GET | `/api/admin/requests` | ADMIN | `listAdminRequests` (`/admin/requests`) |
| 57 | GET | `/api/admin/requests/:id` | ADMIN | `getAdminRequest` (`/admin/requests/[id]`) |
| 58 | PATCH | `/api/admin/requests/:id/approve` | ADMIN | `approveAdminRequest` (`/admin/requests/[id]`) |
| 59 | PATCH | `/api/admin/requests/:id/reject` | ADMIN | `rejectAdminRequest` |
| 60 | PATCH | `/api/admin/requests/:id/reassign` | ADMIN | `reassignAdminRequest` |
| 61 | PATCH | `/api/admin/requests/:id/cancel` | ADMIN | `cancelAdminRequest` |
| 62 | DELETE | `/api/admin/requests/:id` | ADMIN | `deleteAdminRequest` |

---

## 5. Key request/response shapes used by the frontend

All types are mirrored in `src/types/api.ts`; serializers and validation rules live in the backend.

### 5.1 Public catalogue

- `GET /api/categories?page&limit&search` → `{ items: PublicCategory[], meta }`; active only.
  `PublicCategory = { id, name, description, imageUrl, acceptedWasteExamples[], pricePerKg (poisha/kg), status, createdAt, updatedAt }`.
- `GET /api/categories/:id` → `{ category: PublicCategory }` (active only).
- `GET /api/areas?page&limit&search` → `{ items: PublicArea[], meta }`; active only.
  `PublicArea = { id, areaName, cityOrDistrict, description, status, createdAt, updatedAt }`.
- `GET /api/recycling-centers` → `{ items: RecyclingCenter[] }` (active centers; `isDemoData: true` marks sample records and UI labels them as sample/demo, not verified partners).

### 5.2 Uploads — `POST /api/uploads` (`multipart/form-data`)

Fields: `file` (JPEG/PNG/WebP, magic-byte verified, ≤5 MB default), `purpose` ∈ `CATEGORY_IMAGE | PROFILE_IMAGE | WASTE_IMAGE | COLLECTION_PROOF`, optional `requestId` (required for `COLLECTION_PROOF`; customer must own / operator must be assigned to an eligible request). Returns `{ upload: UploadedAsset }` (`id, url, publicId, purpose, mimeType, bytes, originalName, requestId`). Frontend sends `url`/`publicId` pairs to the consuming API; errors: `413 UPLOAD_ERROR`, `422 VALIDATION_ERROR`, `503 SERVICE_UNAVAILABLE` when Cloudinary is unconfigured.

### 5.3 Customer request creation — `POST /api/customer/requests`

```json
{
  "items": [
    { "categoryId": "…", "estimatedWeight": 2000, "description": "optional", "wasteImageUrl": "optional", "imagePublicId": "optional" }
  ],
  "pickup": {
    "address": "…", "areaId": "…", "city": "…",
    "preferredDate": "YYYY-MM-DD", "preferredTimeSlot": "MORNING | AFTERNOON | EVENING",
    "instructions": "optional"
  }
}
```

`estimatedWeight` is integer grams (1–1,000,000 per item); 1–20 items, no duplicate category; active category & active area; client never sends prices or fees. `201` → `{ request: RequestDetail }`. Server computes `estimatedFee` and snapshots (`categoryNameSnapshot`, `savedUnitPrice`, `estimatedLineFee`).

### 5.4 Customer requests & payments

- `GET /api/customer/requests` (search, status, paymentStatus, startDate, endDate, sortBy, sortOrder, page, limit) → paginated `RequestBase[]` (plain customer view). Admin/operator request lists return `RequestListItem` (`RequestBase` + `customer?` / `assignedOperator?`); the admin list also accepts `paymentStatus`.
- `GET /api/customer/requests/:id` → `{ request: RequestDetail }` (with `timeline` and `recycling: { records, summary }`).
- `PATCH /api/customer/requests/:id/cancel` optional body `{ reason?: string }` → `{ request: RequestDetail }`; allowed only from `REQUESTED | APPROVED | SCHEDULED`.
- `GET /api/customer/payments` (search, status ∈ `PENDING|PAID|FAILED`, startDate, endDate, sortBy, sortOrder, page, limit) → paginated `Payment[]`. **Note:** list items do not include `failureReason`; the frontend only shows failure reason where the API supplies it.
- `GET /api/customer/payments/:id` → `{ payment: PaymentDetail }` (includes `gatewayValidationReference`, `failureReason`, `gatewayPageUrl`, `request` summary). The payments page opens this detail dialog on demand.
- `GET /api/customer/dashboard` → `{ dashboard: CustomerDashboard }` (`totalRequests`, `pendingRequests`, `scheduledPickups`, `completedCollections`, `totalWasteCollectedGrams`, `totalAmountPaidMinor`, `recentRequests[]`, `requestStatusOverview[]`).
- `GET /api/customer/analytics` → `{ analytics: CustomerAnalytics }` (typed; available for future views).

### 5.5 Payment session — `POST /api/payments/:requestId/session`

Body `{}` or `{ idempotencyKey }`; optional header `Idempotency-Key` (8–100 chars; if both sent they must match). Request must belong to the customer, be `AWAITING_PAYMENT`, have `finalFee`, and not already be paid.

- `201` (new) / `200` (reused pending session) → `{ payment: Payment, gatewayPageUrl, reused }`.
- `409 CONFLICT` already paid; `409 INVALID_TRANSITION` not `AWAITING_PAYMENT`; `409 PAYMENT_PENDING` with `errors: [{ paymentId, transactionId, gatewayPageUrl }]` when a live `PENDING` attempt exists → frontend redirects/links to that `gatewayPageUrl`; `503 SERVICE_UNAVAILABLE` when SSLCommerz is not configured; `502 PAYMENT_GATEWAY_ERROR` if initiation failed (attempt marked `FAILED`).

Frontend: creates the session, then `window.location.assign(gatewayPageUrl)`. On return, gateway redirects to the backend callbacks which verify server-side and 302 to:
- `/payment/success?requestId=…&transactionId=…`
- `/payment/failed?requestId=…&transactionId=…&reason=…`
- `/payment/cancelled?requestId=…&transactionId=…&reason=cancelled`

**Result pages never trust the URL.** `PaymentResultView` (`src/components/payments/payment-result.tsx`) re-fetches the request and payment records and shows: verified success only if the backend reports `paymentStatus === "PAID"` (or a `PAID` payment record matching `transactionId`); "Verification is still in progress" while `paymentStatus === "PENDING"` or the record is `PENDING`; failed with `reason`; cancelled; neutral "No payment reference found" when neither `requestId` nor `transactionId` exists.

### 5.6 Operator endpoints

- `GET /api/operator/requests` (search, status, startDate, endDate, sort, pagination) → paginated `RequestListItem[]` (customer + assigned operator summaries; no `recycling` field on this endpoint).
- `GET /api/operator/requests/:id` → `{ request: RequestDetail }` (assigned only; other operators/customers get 404).
- `PATCH /api/operator/requests/:id/schedule` body `{ confirmedDate: "YYYY-MM-DD", confirmedTimeSlot: "MORNING|AFTERNOON|EVENING" }`; `APPROVED → SCHEDULED`. Frontend rejects past dates before calling.
- `PATCH /api/operator/requests/:id/collection` body:
  ```json
  {
    "items": [{ "categoryId": "…", "actualWeight": 2125 }],
    "collectionNotes": "optional ≤1000",
    "collectionDate": "YYYY-MM-DD (not in future)",
    "collectionProofUrl": "optional",
    "collectionProofPublicId": "optional"
  }
  ```
  Exact category set, integer grams 1–1,000,000; server computes `actualLineFee` from `savedUnitPrice` snapshot and `finalFee`, moves `SCHEDULED → COLLECTED → AWAITING_PAYMENT`, keeps/sets `paymentStatus` (UNPAID initially). Frontend never sends fees.
- `PATCH /api/operator/requests/:id/recycling` body:
  ```json
  {
    "records": [
      { "categoryId": "…", "recyclableWeight": 1900, "nonRecyclableWeight": 200,
        "recyclingCenterId": "optional", "processingNotes": "optional ≤1000",
        "processingStatus": "PENDING | PROCESSED" }
    ]
  }
  ```
  Request must be `PAID`; one record per request/category; all-or-nothing; `recyclableWeight + nonRecyclableWeight === actualWeight` (integer grams); processed records are immutable (the frontend hides/locks them and never sends them again). Frontend validates reconciliation before submitting.
- `PATCH /api/operator/requests/:id/complete` no body; succeeds only when every category has a `PROCESSED` record; `PAID → COMPLETED`.
- `GET /api/operator/recycling` (page, limit, search, sortBy `createdAt|updatedAt`, sortOrder) → paginated `RequestListRecycling[]`: assigned `PAID` requests, each with a `recycling` summary `{ categoriesRequested, recordedCategories, processedCategories, pendingCategories, allProcessed }`.
- `GET /api/operator/dashboard` → `{ dashboard: OperatorDashboard }`; `GET /api/operator/analytics` → `{ analytics: OperatorAnalytics }`.

### 5.7 Admin endpoints

- Categories: `GET /api/admin/categories` (search, status, page, limit, sort) → paginated `AdminCategory[]`; `POST` body `{ name, description, imageUrl, imagePublicId, pricePerKg, acceptedWasteExamples[], status? }`; `GET /:id` → `{ category: AdminCategoryDetail }` with `usageCount`, `isUsed`; `PATCH /:id` partial (at least one field); `DELETE /:id` only unused (`409 CONFLICT` if used).
- Areas: `GET /api/admin/areas`; `POST` `{ areaName, cityOrDistrict, description, status? }`; `GET /:id` → `{ area: AdminAreaDetail }` with `usageCount`, `isUsed`; `PATCH /:id`; `DELETE /:id` only unused.
- Operators: `GET /api/admin/operators` (search, isActive, page, limit) → paginated `PublicUser[]`; `POST` `{ name, email, phone, temporaryPassword }` → `{ operator }` (server sets role `OPERATOR` and `mustChangePassword: true`); `GET /:id` → `OperatorDetail` (`operator`, `statistics`, `recentAssignedRequests[]`); `PATCH /:id` `{ name?, phone?, isActive? }`; `DELETE /:id` only operators with no assigned requests.
- Requests: `GET /api/admin/requests` (search by customer/request number, status, paymentStatus, date range, sort, pagination) → paginated `RequestListItem[]`; `GET /api/admin/requests/:id` → `{ request: RequestDetail }` (includes `payments[]`); actions:
  - `PATCH .../approve` `{ operatorId }` — from `REQUESTED` only, operator must be active.
  - `PATCH .../reject` `{ reason }` — from `REQUESTED | APPROVED`; reason 3–500 chars.
  - `PATCH .../reassign` `{ operatorId }` — from `APPROVED | SCHEDULED`; active operator.
  - `PATCH .../cancel` `{ reason? }` — from `REQUESTED | APPROVED | SCHEDULED`; optional reason 3–500 chars.
  - `DELETE /api/admin/requests/:id` — backend authoritative; frontend disables delete when collection date, actual weights, payments or recycling records exist or status is `AWAITING_PAYMENT | PAID | COMPLETED`.
- Dashboards: `GET /api/admin/dashboard` → `{ dashboard: AdminDashboard }`; `GET /api/admin/analytics` → `{ analytics: AdminAnalytics }`.

### 5.8 Notifications

- `GET /api/notifications?page&limit&unreadOnly&type` → `{ items: NotificationItem[], meta }` (own only).
  `NotificationItem = { id, recipientId, type, title, message, requestId, readAt, createdAt, updatedAt }`.
  Types: `REQUEST_CREATED`, `REQUEST_APPROVED`, `REQUEST_REJECTED`, `REQUEST_CANCELLED`, `REQUEST_REASSIGNED`, `PICKUP_SCHEDULED`, `WASTE_COLLECTED`, `PAYMENT_COMPLETED`, `RECYCLING_COMPLETED`.
- `PATCH /api/notifications/:id/read` → `{ notification }` (idempotent; other users' ids return 404).
- `PATCH /api/notifications/read-all` → `{ updated: number }`.

### 5.9 AI assistant — `POST /api/ai/chat`

Body `{ messages: [{ role: "user" | "assistant", content: string }] }`.
Rules enforced by backend (mirrored client-side): 1–20 messages, each ≤1500 chars, total ≤12,000 chars, last message must be `user`, do not start with `assistant`. Response: `{ reply, model }`. Errors: `422 VALIDATION_ERROR`, `429 RATE_LIMITED` (AI limiter, default 15/min), `502 AI_PROVIDER_ERROR`, `503 SERVICE_UNAVAILABLE` (Gemini not configured), `504 AI_TIMEOUT`. Rate limiting is per IP and in-memory; frontend shows the server message and restores the draft for retry.

---

## 6. Security & frontend boundaries

- Frontend never stores JWTs, session secrets or roles in `localStorage`; role is read from `GET /api/auth/me` each session; guard redirects are UX only.
- All API mutations rely on backend validation; frontend Zod schemas mirror limits for fast feedback only.
- Strict backend schemas reject unknown fields (`role`, `pricePerKg`, `finalFee`, `status`, `customerId`, …) — the frontend never sends them.
- No secrets in client bundle; only `NEXT_PUBLIC_*` env values are bundled.
- Backend error messages are displayed as-is (human-readable) and never expose stack traces.
