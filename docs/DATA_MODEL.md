# LOOPWISE — Frontend Data Model

> How the frontend models the backend data it renders and submits. The authoritative
> database models live in the backend (`C:\Projects\waste-resycle-server`,
> `docs/DATA_MODEL.md`); this document maps them to TypeScript types in
> `src/types/api.ts`, form schemas in `src/lib/validation.ts`, and formatting helpers
> in `src/lib/format.ts`.
>
> **Status:** `PASS` for type-level mapping against backend serializers/source (reviewed
> 2026‑12‑18); live backend schema parity is `BLOCKED` on a running backend/DB in this
> environment.

---

## 1. Conventions

| Concept | Representation | Helpers |
| --- | --- | --- |
| Money | Integer **poisha** (BDT 1.00 = 100) | `formatMoney(minor)` → `"BDT 45.00"`, `formatMoneyAmount`, `bdtInputToPoisha("20.5")` → `2050`, `minorToDecimalString` |
| Weight | Integer **grams** | `formatWeight(2100)` → `"2.1 kg"`, `kgInputToGrams("2.125")` → `2125`, `parseDecimalToInt` |
| Percentages | Derived from two counts | `formatPercent(part, total)`, `formatPercent(part, total, false)` |
| Date-only strings | `YYYY-MM-DD` request inputs; UTC-midnight ISO strings in responses | `formatDateOnly`, `todayDateInput`, `addDaysDateInput` |
| Timestamps | ISO-8601 UTC | `formatDateTime` |
| IDs | Backend string ids (Mongo ObjectIds, 24-hex for path params) | — |
| Pagination | `Paginated<T> = { items: T[]; meta: PaginationMeta }` | `Pagination` component |

**No browser fee arithmetic:** `estimatedFee`, `finalFee`, `estimatedLineFee`, `actualLineFee`, `savedUnitPrice`, `pricePerKg`, `amount`, `totalAmountPaidMinor`, `revenueMinor` are server-calculated and only formatted for display. The browser converts user decimal input to integers for submission only.

---

## 2. Enums & constants (`src/types/api.ts`)

### 2.1 Roles

```ts
ROLES = ["ADMIN", "OPERATOR", "CUSTOMER"]
ROLE_LABELS = { ADMIN: "Administrator", OPERATOR: "Field operator", CUSTOMER: "Customer" }
```

Role home paths (`roleHomePath` in `src/lib/nav.ts`): `ADMIN → /admin/dashboard`, `OPERATOR → /operator/dashboard`, `CUSTOMER → /dashboard`.

### 2.2 Status constants (never merged)

| Constant | Exact values | Used by |
| --- | --- | --- |
| `REQUEST_STATUSES` | `REQUESTED`, `APPROVED`, `REJECTED`, `SCHEDULED`, `COLLECTED`, `AWAITING_PAYMENT`, `PAID`, `COMPLETED`, `CANCELLED` | `CollectionRequest.status` |
| `PAYMENT_STATUSES` | `UNPAID`, `PENDING`, `PAID`, `FAILED` | `CollectionRequest.paymentStatus` |
| `PAYMENT_RECORD_STATUSES` | `PENDING`, `PAID`, `FAILED` | `Payment.status` |
| `RECYCLING_PROCESSING_STATUSES` | `PENDING`, `PROCESSED` | `RecyclingRecord.processingStatus` |
| `ACTIVE_STATUSES` | `ACTIVE`, `INACTIVE` | Category / Area / RecyclingCenter status |
| `TIME_SLOTS` | `MORNING`, `AFTERNOON`, `EVENING` | Pickup preferred/confirmed slot |

Exact time slot labels (`TIME_SLOT_LABELS`):

- `MORNING` → `Morning (08:00 - 12:00)`
- `AFTERNOON` → `Afternoon (12:00 - 16:00)`
- `EVENING` → `Evening (16:00 - 20:00)`

### 2.3 Transition sets (mirrored from backend)

| Constant | Values | Frontend use |
| --- | --- | --- |
| `CUSTOMER_CANCELLABLE_STATUSES` | `REQUESTED`, `APPROVED`, `SCHEDULED` | Customer request detail cancel button |
| `ADMIN_CANCELLABLE_STATUSES` | `REQUESTED`, `APPROVED`, `SCHEDULED` | Admin cancel action |
| `ADMIN_REJECTABLE_STATUSES` | `REQUESTED`, `APPROVED` | Admin reject action |
| `ADMIN_ASSIGNABLE_STATUSES` | `APPROVED`, `SCHEDULED` | Admin reassign action |
| `COLLECTED_REQUEST_STATUSES` | `AWAITING_PAYMENT`, `PAID`, `COMPLETED` | Collected/after-collection views |

### 2.4 Notification types

`NOTIFICATION_TYPES`: `REQUEST_CREATED`, `REQUEST_APPROVED`, `REQUEST_REJECTED`, `REQUEST_CANCELLED`, `REQUEST_REASSIGNED`, `PICKUP_SCHEDULED`, `WASTE_COLLECTED`, `PAYMENT_COMPLETED`, `RECYCLING_COMPLETED`. Labels: `NOTIFICATION_TYPE_LABELS` in `src/lib/status.ts`.

### 2.5 Upload purposes

`UPLOAD_PURPOSES`: `CATEGORY_IMAGE`, `PROFILE_IMAGE`, `WASTE_IMAGE`, `COLLECTION_PROOF`.

### 2.6 Limits

| Limit | Value | Frontend enforcement |
| --- | --- | --- |
| `MAX_REQUEST_ITEMS` | 20 | Request-pickup form max 20 category rows |
| `MAX_WEIGHT_GRAMS_PER_ITEM` | 1,000,000 (1000 kg) | `kgInputToGrams` / recycling parsers |
| `MAX_PRICE_PER_KG_MINOR` | 10,000,000 (BDT 100,000) | `bdtInputToPoisha` |
| `MAX_PAGE_SIZE` | 100 | List page sizes |
| `MAX_MESSAGE_CHARS` | 1500 | Assistant textarea maxLength + guard |
| `MAX_AI_MESSAGES` | 20 | Assistant history trim |
| `MAX_TOTAL_AI_CHARS` | 12000 | Assistant history trim |

### 2.7 Status meta & tones

`getStatusMeta(kind, status)` with `StatusKind = "request" | "payment" | "active" | "recycling"` returns `{ label, tone }`, rendered by `<StatusBadge kind="…" status="…" />`. `kind="payment"` covers payment-record statuses (`PENDING|PAID|FAILED`); request payment statuses (`UNPAID|PENDING|PAID|FAILED`) also render via `kind="payment"` for the four shared labels. `TONE_CLASSES` maps tones (`neutral`, `info`, `success`, `warning`, `danger`, `brand`) to AA-safe colour pairs.

---

## 3. Identity & auth

### `PublicUser`

```ts
{ id, name, email, phone: string | null, role: Role, isActive: boolean,
  mustChangePassword: boolean, image: string | null }
```

Sources: `GET /api/auth/me` → `{ user: PublicUser }`; admin operator list/updates also use `PublicUser`. `OperatorDetail.operator` extends it with optional `createdAt`/`updatedAt`.

### `UploadedAsset`

`{ id, url, publicId, purpose, mimeType, bytes, originalName, requestId: string | null }` — returned as `{ upload }` from `POST /api/uploads`. Components keep `url` + `publicId` pairs to submit with the consuming record.

---

## 4. Catalogue

### `PublicCategory` (public list/detail)

`{ id, name, description, imageUrl, acceptedWasteExamples: string[], pricePerKg (poisha/kg), status: ActiveStatus, createdAt, updatedAt }`.

### `AdminCategory` extends public fields

Adds `normalizedName`, `imagePublicId`, `createdBy`. `AdminCategoryDetail` adds `usageCount`, `isUsed`.

### `PublicArea`

`{ id, areaName, cityOrDistrict, description, status, createdAt, updatedAt }`.

### `AdminArea` / `AdminAreaDetail`

Admin area adds `normalizedName`; detail adds `usageCount`, `isUsed`.

### `RecyclingCenter`

`{ id, name, location, description: string | null, status: ActiveStatus, isDemoData: boolean }` — sample/demo records are labelled accordingly in the UI.

---

## 5. Collection request

### `RequestItem`

`{ categoryId, categoryName, categoryNameSnapshot, estimatedWeight (g), actualWeight (g) | null, savedUnitPrice (poisha/kg), estimatedLineFee (poisha), actualLineFee (poisha) | null, description: string | null, wasteImageUrl: string | null }`.

### `RequestPickup`

`{ address, areaId, city, preferredDate, preferredTimeSlot: TimeSlot, instructions: string | null, confirmedDate: string | null, confirmedTimeSlot: TimeSlot | null }`.

### `RequestBase` (list items, recent requests)

`{ id, requestNumber, customerId, assignedOperatorId: string | null, items: RequestItem[], pickup: RequestPickup, estimatedFee, finalFee: number | null, status: RequestStatus, paymentStatus: PaymentStatus, rejectionReason: string | null, collectionNotes: string | null, collectionProofUrl: string | null, collectionDate: string | null, createdAt, updatedAt }`.

### `RequestListItem`

`RequestBase` + optional `customer?: UserSummary | null` and `assignedOperator?: UserSummary | null`, returned by the backend's admin/operator request list serializers (`customer` and `assignedOperator` summaries; admin includes `email`). Customer list items are plain `RequestBase`.

> Contract note (verified against backend `request.serializer.ts` and `recycling.service.ts`):
> `GET /api/operator/requests` and `GET /api/admin/requests` return plain `RequestListItem`
> (no `recycling` field). Only `GET /api/operator/recycling` enriches each item with
> `recycling: { categoriesRequested, recordedCategories, processedCategories,
> pendingCategories, allProcessed }`, typed as `RequestListRecycling` and consumed by
> `/operator/recycling`. Recycling progress for a single request is read from
> `RequestDetail.recycling` on the request detail pages. Customer list items are plain
> `RequestBase`.

### `RequestDetail` (extends `RequestBase`)

Adds:

- `timeline: TimelineEntry[]` — `{ status: RequestStatus, at, actorId: string | null, actorRole: Role | null, note: string | null }`
- `customer?`, `assignedOperator?`
- `recycling: { records: RecyclingRecord[], summary: RecyclingSummary }`
- `payments?: Array<{ id, transactionId, amount, currency, status: PaymentRecordStatus, method, gatewayValidationReference, paidAt, failureReason, gatewayPageUrl, createdAt, updatedAt }>` — present on admin detail.

### Recycling

- `RecyclingRecord`: `{ id, categoryId, categoryName: string | null, actualWeight (g), recyclableWeight (g), nonRecyclableWeight (g), recyclingCenter: { id, name, location } | null, processingNotes: string | null, processingStatus: "PENDING" | "PROCESSED", processedAt: string | null }`.
- `RecyclingSummary`: `{ totalCategories, recordedCategories, processedCategories, allProcessed, totalRecyclableWeight, totalNonRecyclableWeight }` (weights in grams).

---

## 6. Payments

### `Payment` (customer payment list, session result)

`{ id, requestId, requestNumber?: string | null, transactionId, gatewayName, amount (poisha), currency, method: string | null, status: PaymentRecordStatus (PENDING|PAID|FAILED), paidAt: string | null, createdAt, updatedAt }`.

### `PaymentDetail` (extends `Payment`)

Adds `requestNumber: string | null`, `gatewayValidationReference: string | null`, `failureReason: string | null`, `gatewayPageUrl: string | null`, `request: { id, requestNumber, status: RequestStatus, paymentStatus: PaymentStatus, finalFee: number | null } | null`.

> The list serializer does **not** include `failureReason`; the payments page fetches `PaymentDetail` for the detail dialog and only shows a failure reason when the API returns it.

### `PaymentSessionResult`

`{ payment: Payment, gatewayPageUrl: string | null, reused: boolean }`.

---

## 7. Notifications & AI

### `NotificationItem`

`{ id, recipientId, type: NotificationType, title, message, requestId: string | null, readAt: string | null, createdAt, updatedAt }`.

### AI

`AiChatMessage = { role: "user" | "assistant", content: string }`; `AiChatResult = { reply: string, model: string }`.

---

## 8. Dashboards & analytics

| Type | Fields (summary) |
| --- | --- |
| `CustomerDashboard` | `totalRequests`, `pendingRequests`, `scheduledPickups`, `completedCollections`, `totalWasteCollectedGrams`, `totalAmountPaidMinor`, `recentRequests: RequestBase[]`, `requestStatusOverview: RequestStatusRow[]` |
| `CustomerAnalytics` | `totals{ totalRequests, totalWasteCollectedGrams, totalAmountPaidMinor }`, `wasteByCategory[]`, `recycledVsNonRecycled`, `monthlyWasteCollection[]`, `monthlyRevenue[]`, `areaWiseCollection[]`, `recyclingCenterPerformance[]`, `requestStatusDistribution[]` |
| `OperatorDashboard` | `totalAssignedRequests`, `newAssignedRequests`, `scheduledPickups`, `collectedRequests`, `completedRequests`, `totalCollectedWasteWeightGrams`, `collectionStatistics{…}`, `wasteCategoryDistribution[]`, `requestStatusDistribution[]` |
| `OperatorAnalytics` | `totals{ totalAssignedRequests, totalCollectedWeightGrams }`, `wasteByCategory[]`, `recycledVsNonRecycled`, `monthlyWasteCollection[]`, `monthlyRevenue[]`, `areaWiseCollection[]`, `recyclingCenterPerformance[]`, `requestStatusDistribution[]` |
| `AdminDashboard` | `totalCustomers`, `totalOperators`, `totalCollectionRequests`, `pendingRequests`, `scheduledPickups`, `completedRequests`, `totalWasteCollectedGrams`, `totalRecycledWasteGrams`, `totalRevenueMinor`, `charts{ monthlyCollectionRequests[], monthlyRevenue[], wasteCategoryDistribution[], recycledVsNonRecycled, requestStatusDistribution[] }` |
| `AdminAnalytics` | `totals{ totalRequests, totalWasteCollectedGrams, totalVerifiedRevenueMinor }`, `wasteByCategory[]`, `recycledVsNonRecycled`, `monthlyWasteCollection[]`, `monthlyRevenue[]`, `areaWiseCollection[]`, `recyclingCenterPerformance[]`, `requestStatusDistribution[]` |

Row types: `RequestStatusRow { status, count }`; `WasteByCategoryRow { categoryId, categoryName, totalWeightGrams, requests }`; `MonthlyWasteRow { month, totalWeightGrams, requests }`; `MonthlyRevenueRow { month, revenueMinor, payments }`; `AreaWiseRow { areaId, areaName, cityOrDistrict, totalWeightGrams, requests }`; `RecyclingCenterPerformanceRow { recyclingCenterId, name, location, isDemoData, recyclableWeightGrams, nonRecycledWeightGrams, totalProcessedWeightGrams, processedRecords }`; `RecycledVsNonRecycled { recycledWeightGrams, nonRecycledWeightGrams, totalProcessedWeightGrams, processedRecords }`.

### `OperatorDetail` (admin operator detail)

`{ operator: PublicUser & { createdAt?: string; updatedAt?: string }, statistics: { totalAssignedRequests, completedRequests, collectedRequests, totalCollectedWeightGrams }, recentAssignedRequests: Array<{ id, requestNumber, status, estimatedFee, finalFee, createdAt }> }`.

---

## 9. Query param types

- `RequestListQuery`: `page?`, `limit?`, `search?`, `startDate?`, `endDate?`, `status?: RequestStatus`, `sortBy?: "createdAt"|"updatedAt"|"preferredDate"|"estimatedFee"|"finalFee"|"status"`, `sortOrder?: "asc"|"desc"`, `paymentStatus?: PaymentStatus`.
- `PaymentListQuery`: adds `status?: PaymentRecordStatus`, `sortBy?: "createdAt"|"updatedAt"|"paidAt"|"amount"`.
- `NotificationListQuery`: `{ page?, limit?, unreadOnly?, type?: NotificationType }`.

`src/lib/api/index.ts` defines the concrete query builders used by each page (e.g. notifications omit empty filters; list pages pass `page`/`limit`/`search`/`status`).

---

## 10. Client-side invariants (mirrored validation)

Defined in `src/lib/validation.ts`; these improve UX only and never replace backend validation.

| Schema / helper | Rules |
| --- | --- |
| `loginSchema` | valid email; password 8–128 |
| `registerSchema` | name trimmed 2–100; valid email; phone `^[+]?[0-9\-\s()]{6,20}$`; password 8–128; confirm matches |
| `profileSchema` | name 2–100; phone regex |
| `changePasswordSchema` | current required; new 8–128; confirm matches; new ≠ current |
| `operatorCreateSchema` | name 2–100; email; phone; temporary password 8–128 with at least one letter and one digit |
| `operatorUpdateSchema` | name 2–100; phone; isActive boolean |
| `categorySchema` | name 2–120; description 5–2000; price BDT up to 2 decimals and > 0 max 100000; examples string ≤2000 (submitted as trimmed list); status ACTIVE/INACTIVE |
| `areaSchema` | areaName 2–120; cityOrDistrict 2–120; description 5–2000; status ACTIVE/INACTIVE |
| `kgInputToGrams` | `^\d+(\.\d{1,3})?$`, grams 1–1,000,000, exact integer (no float drift) |
| `kgAllowZeroToGrams` (recycling form) | same but 0–1,000,000 allowed |
| `bdtInputToPoisha` | `^\d+(\.\d{1,2})?$`, poisha 1–10,000,000 |
