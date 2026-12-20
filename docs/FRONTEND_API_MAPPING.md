# LOOPWISE — Frontend API Mapping

> Maps every UI surface to the typed frontend API client (`src/lib/api/index.ts`),
> the HTTP endpoint, and the backend module that serves it
> (`C:\Projects\waste-resycle-server\src\routes\index.ts`). Mirrors the contract in
> [`API_CONTRACT.md`](./API_CONTRACT.md); types live in `src/types/api.ts`.
>
> **Status:** `PASS` (code-level mapping verified against backend source on 2026‑12‑18);
> live end-to-end execution against a running backend is `BLOCKED` here (no backend
> process/DB/provider credentials — see [`FINAL_FRONTEND_AUDIT.md`](./FINAL_FRONTEND_AUDIT.md)).

---

## 1. How requests are made

```
UI component / page
  └─ typed function from "@/lib/api"           (src/lib/api/index.ts)
       └─ apiRequest<T>(path, options)         (src/lib/api/http.ts)
            ├─ base URL: NEXT_PUBLIC_API_URL (default "/api")
            ├─ Authorization: Bearer <jwt>     (from in-memory cache; GET /api/auth/token via cookie)
            ├─ credentials: "include"
            ├─ 401 → clear token, refresh once, retry once
            └─ unwrap { success: true, data } → T; throw ApiError(status, code, message, errors)
```

- All business endpoints call `apiRequest` with `auth` defaulting to `true` (Bearer JWT).
- Only `getHealth`, `listPublicCategories`, `getPublicCategory`, `listPublicAreas` pass `auth: false`.
- Better Auth endpoints (`/api/auth/sign-in/email`, `/api/auth/sign-up/email`, `/api/auth/sign-out`, `/api/auth/change-password`, `/api/auth/sign-in/social`) are called through the Better Auth browser client (`src/lib/auth-client.ts`), not `apiRequest`.
- `GET /api/auth/token` is fetched directly inside `getAccessToken()` (`http.ts`) with `credentials: "include"`; the JWT is cached in module memory keyed by its `exp` claim and cleared by `clearAccessTokenCache()` on sign-out.
- `POST /api/uploads` sends `FormData` (`file`, `purpose`, optional `requestId`); all other bodies are JSON.

---

## 2. Client function → endpoint → backend module

### 2.1 Health, auth & bootstrap

| Client function | Method & path | Request / response data | Backend module | UI consumer |
| --- | --- | --- | --- | --- |
| `getHealth` | `GET /api/health` | public health payload | `routes/health.routes.ts` (mounted outside `/api` auth chain in `app.ts`) | Typed helper exported (not rendered in UI) |
| `getAccessToken` (internal to `http.ts`) | `GET /api/auth/token` | cookie session → `{ token }` | Better Auth JWT plugin (`/api/auth/*`) | Every authenticated `apiRequest`; sign-in refresh |
| `getMe` | `GET /api/auth/me` | Bearer → `{ user: PublicUser }` | Better Auth/session (`requireAuth`) | `AuthProvider`; `login-form.tsx`; `register-form.tsx` |
| `apiRequest` + `getAccessToken` | `GET/POST /api/auth/*` (via Better Auth client) | sign-up, sign-in, sign-out, change password, social | Better Auth handler in `src/auth/auth.ts` | `authApi` (`auth-client.ts`): login/register forms, profile password forms, `AuthProvider.signOut` |

### 2.2 Public catalogue

| Client function | Method & path | Response | Backend router | UI consumer |
| --- | --- | --- | --- | --- |
| `listPublicCategories` | `GET /api/categories` (`page`, `limit`, `search`) | `Paginated<PublicCategory>` | `categories/category.routes.ts` `publicCategoryRouter` | `home-sections.tsx` (`FeaturedCategories`), `/waste-categories`, `/dashboard/request-pickup` |
| `getPublicCategory` | `GET /api/categories/:id` | `{ category: PublicCategory }` | `categories/category.routes.ts` | `/waste-categories` detail dialog |
| `listPublicAreas` | `GET /api/areas` (`page`, `limit`, `search`) | `Paginated<PublicArea>` | `areas/area.routes.ts` `publicAreaRouter` | `home-sections.tsx` (`CoverageAreas`), `/dashboard/request-pickup` |
| `listRecyclingCenters` | `GET /api/recycling-centers` | `{ items: RecyclingCenter[] }` | `recycling-centers/recycling-center.routes.ts` | `/operator/requests/[id]` → `RecyclingForm` |

### 2.3 Shared authenticated services

| Client function | Method & path | Request / response | Backend router | UI consumer |
| --- | --- | --- | --- | --- |
| `uploadImage(file, purpose, requestId?)` | `POST /api/uploads` (multipart) | `{ file, purpose, requestId? }` → `{ upload: UploadedAsset }` | `uploads/uploads.routes.ts` | `ImageUpload` used by `/dashboard/request-pickup` (`WASTE_IMAGE`), `/dashboard/profile` (`PROFILE_IMAGE`), `/admin/categories` (`CATEGORY_IMAGE`), `/operator/requests/[id]` collection proof (`COLLECTION_PROOF` + `requestId`) |
| `listNotifications(query)` | `GET /api/notifications` (`page`, `limit`, `unreadOnly`, `type`) | `Paginated<NotificationItem>` | `notifications/notification.routes.ts` | `/notifications`, `DashboardShell` bell unread count |
| `markNotificationRead(id)` | `PATCH /api/notifications/:id/read` | `{ notification: NotificationItem }` | `notifications/notification.routes.ts` | `/notifications` |
| `markAllNotificationsRead()` | `PATCH /api/notifications/read-all` | `{ updated: number }` | `notifications/notification.routes.ts` | `/notifications` |
| `chatWithAssistant(messages)` | `POST /api/ai/chat` | `{ messages }` → `{ reply, model }` | `ai/ai.routes.ts` | `/assistant` |

### 2.4 Customer

| Client function | Method & path | Request / response | Backend router | UI consumer |
| --- | --- | --- | --- | --- |
| `getCustomerProfile` | `GET /api/customer/profile` | `{ profile: PublicUser }` | `users/user.routes.ts` `customerProfileRouter` | `CustomerProfileForm` on `/dashboard/profile` |
| `updateCustomerProfile(body)` | `PATCH /api/customer/profile` | `{ name?, phone?, imageUrl?, imagePublicId? }` → `{ profile }` | `users/user.routes.ts` | `CustomerProfileForm` |
| `getCustomerDashboard` | `GET /api/customer/dashboard` | `{ dashboard: CustomerDashboard }` | `analytics/analytics.routes.ts` (customer analytics router) | `/dashboard` |
| `getCustomerAnalytics` | `GET /api/customer/analytics` | `{ analytics: CustomerAnalytics }` | `analytics/analytics.routes.ts` | Typed helper exported; no dedicated view consumes it yet |
| `createCustomerRequest(body)` | `POST /api/customer/requests` | `{ items[], pickup }` → `{ request: RequestDetail }` | `requests/request.routes.ts` `customerRequestRouter` | `/dashboard/request-pickup` |
| `listCustomerRequests(query)` | `GET /api/customer/requests` (search, status, paymentStatus, dates, sort, page, limit) | `Paginated<RequestBase>` | `requests/request.routes.ts` | `/dashboard/requests` |
| `getCustomerRequest(id)` | `GET /api/customer/requests/:id` | `{ request: RequestDetail }` | `requests/request.routes.ts` | `/dashboard/requests/[id]`, `PaymentResultView` |
| `cancelCustomerRequest(id, reason?)` | `PATCH /api/customer/requests/:id/cancel` | `{ reason? }` → `{ request }` | `requests/request.routes.ts` | `/dashboard/requests/[id]` (shown only for `REQUESTED|APPROVED|SCHEDULED`) |
| `listCustomerPayments(query)` | `GET /api/customer/payments` (search, status, dates, sort, page, limit) | `Paginated<Payment>` | `payments/payment.routes.ts` `customerPaymentsRouter` | `/dashboard/payments`, `PaymentResultView` |
| `getCustomerPayment(id)` | `GET /api/customer/payments/:id` | `{ payment: PaymentDetail }` | `payments/payment.routes.ts` | `/dashboard/payments` detail dialog |
| `createPaymentSession(requestId, idempotencyKey?)` | `POST /api/payments/:requestId/session` | `{ idempotencyKey? }` → `{ payment, gatewayPageUrl, reused }` | `payments/payment.routes.ts` `paymentSessionRouter` | `/dashboard/requests/[id]` Pay action (only when `AWAITING_PAYMENT` and `paymentStatus !== "PAID"`), handles `409 PAYMENT_PENDING` `errors[0].gatewayPageUrl` |
| — (backend callbacks) | `POST /api/payments/sslcommerz/{success,fail,cancel,ipn}` | gateway → backend → 302 to `/payment/{success,failed,cancelled}?...` | `payments/payment.routes.ts` `paymentCallbackRouter` | Browser lands on `/payment/success`, `/payment/failed`, `/payment/cancelled`; pages re-verify via `getCustomerRequest` + `listCustomerPayments` |

### 2.5 Operator

| Client function | Method & path | Request / response | Backend router | UI consumer |
| --- | --- | --- | --- | --- |
| `getOperatorDashboard` | `GET /api/operator/dashboard` | `{ dashboard: OperatorDashboard }` | `analytics/analytics.routes.ts` (operator analytics router) | `/operator/dashboard` |
| `getOperatorAnalytics` | `GET /api/operator/analytics` | `{ analytics: OperatorAnalytics }` | `analytics/analytics.routes.ts` | `/operator/dashboard` |
| `listOperatorRequests(query)` | `GET /api/operator/requests` | `Paginated<RequestListItem>` | `requests/request.routes.ts` `operatorRequestRouter` | `/operator/requests` |
| `getOperatorRequest(id)` | `GET /api/operator/requests/:id` | `{ request: RequestDetail }` | `requests/request.routes.ts` | `/operator/requests/[id]` |
| `scheduleOperatorPickup(id, body)` | `PATCH /api/operator/requests/:id/schedule` | `{ confirmedDate, confirmedTimeSlot }` → `{ request }` | `requests/request.routes.ts` | `ScheduleForm` on `/operator/requests/[id]` (`APPROVED`) |
| `recordOperatorCollection(id, body)` | `PATCH /api/operator/requests/:id/collection` | `{ items:[{categoryId, actualWeight}], collectionNotes?, collectionDate?, collectionProofUrl?, collectionProofPublicId? }` → `{ request }` | `requests/request.routes.ts` | `CollectionForm` (`SCHEDULED`) |
| `updateOperatorRecycling(id, records)` | `PATCH /api/operator/requests/:id/recycling` | `{ records:[{categoryId, recyclableWeight, nonRecyclableWeight, recyclingCenterId?, processingNotes?, processingStatus?}] }` → `{ request }` | `requests/request.routes.ts` | `RecyclingForm` (`PAID`, pending categories only) |
| `completeOperatorRequest(id)` | `PATCH /api/operator/requests/:id/complete` | `{ request }` | `requests/request.routes.ts` | `/operator/requests/[id]` Complete action (only when all processed) |
| `listOperatorRecycling(query)` | `GET /api/operator/recycling` | `Paginated<RequestListRecycling>` (`recycling` summary per item) | `requests/request.routes.ts` `operatorRecyclingRouter`; service `recycling/recycling.service.ts#listOperatorRecycling` | `/operator/recycling` |

### 2.6 Admin

| Client function | Method & path | Request / response | Backend router | UI consumer |
| --- | --- | --- | --- | --- |
| `getAdminDashboard` | `GET /api/admin/dashboard` | `{ dashboard: AdminDashboard }` | `analytics/analytics.routes.ts` (admin analytics router) | `/admin/dashboard` |
| `getAdminAnalytics` | `GET /api/admin/analytics` | `{ analytics: AdminAnalytics }` | `analytics/analytics.routes.ts` | `/admin/dashboard` |
| `listAdminCategories(query)` | `GET /api/admin/categories` | `Paginated<AdminCategory>` | `categories/category.routes.ts` `adminCategoryRouter` | `/admin/categories` |
| `getAdminCategory(id)` | `GET /api/admin/categories/:id` | `AdminCategoryDetail` | `categories/category.routes.ts` | Typed helper exported (dialog edits from list row data) |
| `createAdminCategory(body)` | `POST /api/admin/categories` | `CategoryInput` (incl. paired `imageUrl`/`imagePublicId`, `pricePerKg` poisha) → `{ category }` | `categories/category.routes.ts` | `/admin/categories` create dialog |
| `updateAdminCategory(id, body)` | `PATCH /api/admin/categories/:id` | `Partial<CategoryInput>` → `{ category }` | `categories/category.routes.ts` | `/admin/categories` edit dialog |
| `deleteAdminCategory(id)` | `DELETE /api/admin/categories/:id` | `{ id, deleted: true }` | `categories/category.routes.ts` | `/admin/categories` (disabled when `isUsed`/usage > 0; server returns `409` if used) |
| `listAdminAreas(query)` | `GET /api/admin/areas` | `Paginated<AdminArea>` | `areas/area.routes.ts` `adminAreaRouter` | `/admin/areas` |
| `getAdminArea(id)` | `GET /api/admin/areas/:id` | `AdminAreaDetail` | `areas/area.routes.ts` | Typed helper exported |
| `createAdminArea(body)` | `POST /api/admin/areas` | `AreaInput` → `{ area }` | `areas/area.routes.ts` | `/admin/areas` create dialog |
| `updateAdminArea(id, body)` | `PATCH /api/admin/areas/:id` | `Partial<AreaInput>` → `{ area }` | `areas/area.routes.ts` | `/admin/areas` edit dialog |
| `deleteAdminArea(id)` | `DELETE /api/admin/areas/:id` | `{ id, deleted: true }` | `areas/area.routes.ts` | `/admin/areas` (used areas protected) |
| `listAdminOperators(query)` | `GET /api/admin/operators` (`page`, `limit`, `search`, `isActive`, `sortBy`, `sortOrder`) | `Paginated<PublicUser>` | `users/user.routes.ts` `adminOperatorRouter` | `/admin/operators`, `/admin/requests/[id]` active-operator picker (`isActive: true`) |
| `getAdminOperator(id)` | `GET /api/admin/operators/:id` | `OperatorDetail` (`operator`, `statistics`, `recentAssignedRequests`) | `users/user.routes.ts` | `/admin/operators` detail panel |
| `createAdminOperator(body)` | `POST /api/admin/operators` | `{ name, email, phone, temporaryPassword }` → `{ operator }` | `users/user.routes.ts` | `/admin/operators` create dialog (no role field sent) |
| `updateAdminOperator(id, body)` | `PATCH /api/admin/operators/:id` | `{ name?, phone?, isActive? }` → `{ operator }` | `users/user.routes.ts` | `/admin/operators` edit dialog |
| `deleteAdminOperator(id)` | `DELETE /api/admin/operators/:id` | `{ id, deleted: true }` | `users/user.routes.ts` | `/admin/operators` (only unused operators; server enforces) |
| `listAdminRequests(query)` | `GET /api/admin/requests` (search, status, paymentStatus, dates, sort, page, limit) | `Paginated<RequestListItem>` | `requests/request.routes.ts` `adminRequestRouter` | `/admin/requests` |
| `getAdminRequest(id)` | `GET /api/admin/requests/:id` | `{ request: RequestDetail }` (includes `payments[]`, `customer`, `assignedOperator`, `timeline`, `recycling`) | `requests/request.routes.ts` | `/admin/requests/[id]` |
| `approveAdminRequest(id, operatorId)` | `PATCH /api/admin/requests/:id/approve` | `{ operatorId }` → `{ request }` | `requests/request.routes.ts` | `/admin/requests/[id]` Approve (only `REQUESTED`, active operator) |
| `rejectAdminRequest(id, reason)` | `PATCH /api/admin/requests/:id/reject` | `{ reason }` (3–500) → `{ request }` | `requests/request.routes.ts` | `/admin/requests/[id]` Reject (`REQUESTED|APPROVED`) |
| `reassignAdminRequest(id, operatorId)` | `PATCH /api/admin/requests/:id/reassign` | `{ operatorId }` → `{ request }` | `requests/request.routes.ts` | `/admin/requests/[id]` Reassign (`APPROVED|SCHEDULED`) |
| `cancelAdminRequest(id, reason?)` | `PATCH /api/admin/requests/:id/cancel` | `{ reason? }` (3–500 if given) → `{ request }` | `requests/request.routes.ts` | `/admin/requests/[id]` Cancel (`REQUESTED|APPROVED|SCHEDULED`) |
| `deleteAdminRequest(id)` | `DELETE /api/admin/requests/:id` | `{ id, deleted: true }` | `requests/request.routes.ts` | `/admin/requests/[id]` Delete (UI disabled unless no collection data/payments/recycling and status not `AWAITING_PAYMENT|PAID|COMPLETED`) |

---

## 3. UI surface → APIs consumed (quick checklist)

| Route / component | APIs |
| --- | --- |
| `SiteHeader` | `useAuth()` only (no direct API calls) — brand, public nav, Dashboard button + profile dropdown (Dashboard, Profile, Notifications, Logout), mobile sheet |
| `SiteFooter` | `GET /api/categories` (dynamic active category links) + `NEXT_PUBLIC_CONTACT_*` / `NEXT_PUBLIC_SOCIAL_*` env |
| `/` (`home-sections.tsx`) | `GET /api/categories`, `GET /api/areas` |
| `/services` (`service-categories.tsx`) | `GET /api/categories` (live Admin-created categories) |
| `/waste-categories` | `GET /api/categories`, `GET /api/categories/:id` |
| `/login`, `/register` | Better Auth sign-in/sign-up (+ optional social), `GET /api/auth/me` |
| `/dashboard` | `GET /api/customer/dashboard` |
| `/dashboard/request-pickup` | `GET /api/categories`, `GET /api/areas`, `POST /api/uploads` (waste image), `POST /api/customer/requests` |
| `/dashboard/requests` | `GET /api/customer/requests` |
| `/dashboard/requests/[id]` | `GET /api/customer/requests/:id`, `PATCH .../cancel`, `POST /api/payments/:requestId/session` |
| `/dashboard/payments` | `GET /api/customer/payments`, `GET /api/customer/payments/:id` |
| `/dashboard/profile` | `GET/PATCH /api/customer/profile`, `POST /api/uploads` (profile image), `POST /api/auth/change-password` |
| `/operator/dashboard` | `GET /api/operator/dashboard`, `GET /api/operator/analytics` |
| `/operator/requests` | `GET /api/operator/requests` |
| `/operator/requests/[id]` | `GET /api/operator/requests/:id`, `PATCH .../schedule|collection|recycling|complete`, `GET /api/recycling-centers`, `POST /api/uploads` (collection proof) |
| `/operator/recycling` | `GET /api/operator/recycling` |
| `/operator/profile`, `/admin/profile` | `POST /api/auth/change-password`; account info from `useAuth()` (`GET /api/auth/me`) |
| `/admin/dashboard` | `GET /api/admin/dashboard`, `GET /api/admin/analytics` |
| `/admin/categories` | `GET/POST /api/admin/categories`, `PATCH/DELETE /api/admin/categories/:id`, `POST /api/uploads` (category image) |
| `/admin/areas` | `GET/POST /api/admin/areas`, `PATCH/DELETE /api/admin/areas/:id` |
| `/admin/operators` | `GET/POST /api/admin/operators`, `GET/PATCH/DELETE /api/admin/operators/:id` |
| `/admin/requests` | `GET /api/admin/requests` |
| `/admin/requests/[id]` | `GET /api/admin/requests/:id`, `PATCH .../approve|reject|reassign|cancel`, `DELETE /api/admin/requests/:id`, `GET /api/admin/operators?isActive=true` |
| `/notifications` | `GET /api/notifications`, `PATCH /api/notifications/:id/read`, `PATCH /api/notifications/read-all` |
| `/assistant` | `POST /api/ai/chat` |
| `/payment/{success,failed,cancelled}` | `GET /api/customer/requests/:id`, `GET /api/customer/payments` |
| `DashboardShell` | `GET /api/notifications` (unread bell count), `POST /api/auth/sign-out` |
| `AuthProvider` | `GET /api/auth/me`, Better Auth session (`useSession`), `POST /api/auth/sign-out` |
| `http.ts` | `GET /api/auth/token` on demand / after 401 |

---

## 4. Contract alignment notes

- **Envelopes:** all business endpoints return `{ success: true, message, data }` / `{ success: false, message, code, errors }`; `apiRequest` unwraps `data`. Better Auth endpoints use Better Auth's own response shape; `{ token }` from `/api/auth/token` is returned directly.
- **Uploads:** backend responds `{ upload: UploadedAsset }` (`201`); `uploadImage` returns that shape and `ImageUpload` passes `asset.url` + `asset.publicId` to parent forms.
- **Request item image fields:** the customer request payload pairs `wasteImageUrl` + `imagePublicId` (not `wasteImagePublicId`), matching backend `request.validation.ts`.
- **No query/body keys outside the strict backend schemas:** the client omits empty values (`toQueryString` skips `undefined`/`null`/`""`), never sends role, price, fee, status-transition or ownership fields. The only optional extra key is `idempotencyKey`, generated per Pay attempt (`crypto.randomUUID()` with a timestamp fallback) and accepted by the `POST /api/payments/:requestId/session` schema.
- **Operator requests list has no `recycling` summary** on `GET /api/operator/requests`; the recycling progress column lives on `/operator/recycling` (`GET /api/operator/recycling`), which is the only list endpoint returning `RequestListRecycling`. Detail pages read `RequestDetail.recycling`.
- **List query params mirror backend whitelists:** `sortBy` on customer/operator requests is `createdAt|updatedAt|preferredDate|estimatedFee|finalFee` (admin requests also allow `status`; payments `createdAt|updatedAt|paidAt|amount`; categories `name|pricePerKg|status|createdAt|updatedAt`; areas `areaName|cityOrDistrict|status|createdAt|updatedAt`; operators `name|email|createdAt|updatedAt`). Date filters send `startDate`/`endDate` (`YYYY-MM-DD`, start ≤ end). No unsupported sort field is ever sent.
- **Unexercised typed helpers:** `getHealth`, `getCustomerAnalytics`, `getAdminCategory`, `getAdminArea` are exported from `src/lib/api/index.ts` for completeness but no UI view calls them in this version.
- **Callbacks:** SSLCommerz success/fail/cancel/IPN endpoints are server-to-server (or gateway redirect); the frontend never calls them directly and never treats their query params as proof of payment.
