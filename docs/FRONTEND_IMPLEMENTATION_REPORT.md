# LOOPWISE — Frontend Implementation Report (2026‑12‑20)

> Summary of the audit/repair/refinement pass over the LOOPWISE Next.js 16 frontend.
> Backend `C:\Projects\waste-resycle-server` was read-only and not modified; all API
> contracts, auth rules and upload ownership/claim rules remain backend-authoritative.

## 1. What was implemented / changed

### 1.1 Admin Categories image-upload workflow
- **`src/lib/api/http.ts`**
  - Added `uploadFormData(path, form, { onProgress })`: XHR multipart upload with real
    `upload.onprogress` percentages, `withCredentials`, `Authorization: Bearer <JWT>` from the
    existing in-memory token cache (`GET /api/auth/token`), and the same single 401 refresh-retry
    as `apiRequest`. Falls back to `apiRequest` when XHR is unavailable.
  - Retry rejection is forwarded to the outer promise (`.catch(reject)`) so failed token refresh
    cannot leave an upload pending forever.
  - Reuses `errorFromRecord` so backend `{ success:false, code, message, errors }` envelopes surface
    as `ApiError` with status/code/message/field errors.
- **`src/lib/api/index.ts`**
  - `uploadImage(file, purpose, requestId?, onProgress?)` now forwards progress and posts
    `FormData` with `file` + `purpose` (+ `requestId` only when supplied). Admin category uploads
    call `uploadImage(file, "CATEGORY_IMAGE")` — paired URL/publicId come only from the real upload
    response.
- **`src/components/shared/image-upload.tsx`**
  - Local validation: JPEG/PNG/WebP only and ≤ 5 MB, with accessible `role="alert"` errors.
  - Real progress UI (`role="progressbar"`, percentage status) driven by XHR events; upload
    success toast + preview; error alert/toast; input reset; `onUploadingChange` lets parent forms
    disable Save/Cancel while uploading.
  - Preview uses `RemoteImage`; removal button lets the admin choose a replacement.
- **`src/app/(app)/admin/categories/page-client.tsx`**
  - Uses updated `ImageUpload` with `purpose="CATEGORY_IMAGE"` and existing-current-image preview.
  - Submits `imageUrl` + `imagePublicId` together to `PATCH /api/admin/categories/:id`; preserves
    name/description/price/examples/status; disables Save/Cancel during upload/submit; shows
    dynamic button labels and loading state.
  - After create/update/delete, invalidates `["admin","categories"]`, `["admin","category"]`,
    `["public","categories"]`, `["public","category"]`.

### 1.2 Safe image display
- **`src/components/shared/remote-image.tsx`**
  - Plain `<img loading="lazy" decoding="async">` for backend-provided URLs (Cloudinary or other
    hosts), avoiding Next Image remote-pattern failures. On missing URL or load error, renders a
    branded, labelled `role="img"` placeholder (`"<alt> (Image unavailable)"`).
  - Used by admin category table thumbnails, edit-dialog current preview, upload preview, Homepage
    featured categories, Services categories, and `/waste-categories` listing/detail.

### 1.3 Authentication, session & navigation
- **`src/lib/auth/session.tsx`**
  - `refresh()` clears the token cache, awaits Better Auth `session.refetch()`, then resolves the
    authoritative profile from `GET /api/auth/me` using the **refetched** user id, avoiding stale-id
    races. Inactive accounts map to `status="inactive"`; other profile failures do not expose an
    active user.
- **`src/components/auth/login-form.tsx`**
  - No role selector, no silent `CUSTOMER` fallback on `/auth/me` failure; shows errors clearly.
  - Role-aware post-login redirect; operator `mustChangePassword` → `/operator/profile?changePassword=1`;
    inactive account (`ACCOUNT_INACTIVE`/deactivated message) → `/access-denied?reason=inactive`;
    safe role-scoped `?next=` handling.
- **`src/components/auth/auth-shell.tsx`**
  - Redesigned split auth panel using exact brand tokens and local hero photography
    (`/images/seedling-in-hands.jpg`, eager loading).
- **`src/app/(public)/auth/continue/page.tsx`**
  - Handles loading, inactive, operator must-change-password and active role-home states.
- **`src/app/(app)/(shared)/layout.tsx` + `src/components/layout/shared-shell.tsx`**
  - Server layout + Suspense + client shell with `FullPageLoader` while the Better Auth session
    resolves; DashboardShell includes a clear "Back to LOOPWISE public site" link.
- **Server page wrappers for all 20 auth-gated client pages** (`page.tsx` + `page-client.tsx`):
  - Each exports page `metadata` and `instant = false`. Layouts and payment pages also opt out of
    instant-navigation validation as required by Next 16 `cacheComponents` for client-gated routes.
  - Removed duplicate plain `title` from intermediate workspace layouts (`admin`, `operator`,
    `dashboard`, `(shared)`, `assistant`, `notifications`) so every page title inherits the root
    `"%s · LOOPWISE"` template (verified in production HTML).
- **`src/app/layout.tsx`**
  - Added `data-scroll-behavior="smooth"` (Next warning fix); global metadata/OG description updated.

### 1.4 Assistant reliability & UX
- **`src/app/(app)/(shared)/assistant/page-client.tsx`**
  - On send failure, removes the optimistic unanswered user message and restores the draft.
  - On 401, clears the pending send, shows an inline session-expired message with a safe
    "Sign in again" link (`/login?next=%2Fassistant`) while preserving the draft.
  - Suggestions disabled while sending; 1500-char limit and 20-message/12,000-char history trim
    remain aligned with the backend contract.

### 1.5 Public polish
- **`src/app/(public)/page.tsx`**
  - Cinematic hero using local `hero-green-waste-truck-v2.jpg`, journey card, trust points; cleaned
    section rhythm (`How it works`, live `FeaturedCategories`, Why LOOPWISE image cards, recycling
    awareness/coverage/CTA). Uses only local images in `public/images/`.
- **`src/lib/animation.ts`**
  - Literal `animate-delay-*` class map (`fadeDelayClass`) replacing dynamic class templates in
    homepage, Services categories and `/waste-categories`.

### 1.6 Tests added/updated
- `src/test/media-components.test.tsx` — `RemoteImage` fallback/missing URL; `ImageUpload` type/size
  validation, upload preview, remove action.
- `src/test/login-form.test.tsx` — operator temporary-password redirect, inactive-account handling,
  no role fallback on profile failure.
- `src/test/assistant-page.test.tsx` — 401 session-expired rollback/draft restore.
- `src/test/session-refresh.test.tsx` — refreshed session id resolution, inactive status, no fallback
  on profile failure.
- `src/test/upload-api.test.ts` — multipart `file` + `purpose=CATEGORY_IMAGE`, Bearer auth, progress
  percentages, 401 retry preserving body, backend error envelope, network error.
- `src/test/admin-categories-upload.test.tsx` — edit dialog current preview, local validation before
  upload, `CATEGORY_IMAGE` upload, paired `imageUrl` + `imagePublicId` PATCH preserving all other
  fields, cache refresh/reload showing new image.

## 2. Backend contract points preserved

- **Upload:** `POST /api/uploads` multipart with `file` and strict `purpose` (`CATEGORY_IMAGE` for
  categories; `requestId` not sent for category images).
- **Update:** `PATCH /api/admin/categories/:id` sends `imageUrl` and `imagePublicId` **together**;
  unchanged pairs are re-sent only to preserve existing data and backend skips claim when unchanged.
- **Auth/ownership:** Better Auth session + JWT from `GET /api/auth/token` in memory only; no role
  selection in UI; no fake Cloudinary data; no bypass of backend `claimUploadAsset` ownership/purpose
  validation.
- **Fees/statuses:** no browser fee arithmetic or invented statuses/roles.

## 3. File-level summary

| File | Change |
| --- | --- |
| `src/lib/api/http.ts` | XHR multipart upload with progress + 401 retry + safe retry rejection |
| `src/lib/api/index.ts` | `uploadImage` progress parameter |
| `src/components/shared/image-upload.tsx` | Validation, progress bar, accessible states |
| `src/components/shared/remote-image.tsx` | `<img>` + branded error/missing fallback |
| `src/app/(app)/admin/categories/page-client.tsx` | Image replacement, previews, invalidation, upload lock |
| `src/lib/auth/session.tsx` | Refetch-id profile resolution / race fix |
| `src/components/auth/login-form.tsx`, `auth-shell.tsx` | Role-aware, safe error/inactive/temp-password UX + redesign |
| `src/app/(public)/auth/continue/page.tsx` | OAuth/callback continuation handling |
| `src/components/layout/shared-shell.tsx`, `(app)/(shared)/layout.tsx` | Server Suspense shell + loader |
| `(app)` page wrappers (`page.tsx`/`page-client.tsx`) | Metadata + `instant = false` for auth-gated pages |
| `src/app/(app)/*` layouts, payment pages | `instant = false`, title template inheritance |
| `src/app/(public)/page.tsx`, `service-categories.tsx`, `waste-categories/page.tsx` | Premium polish + literal delay classes |
| `src/app/layout.tsx`, `src/lib/animation.ts` | Metadata/scroll behavior helper |
| `src/test/*` (6 new/updated suites) | Regression coverage for the above |

## 4. Status

- Implementation: **complete** for the audited frontend scope.
- Automated verification: **PASS** (see `FRONTEND_TEST_REPORT.md`).
- Live backend verification: **PARTIAL** — earlier live admin login, real Cloudinary upload for
  Plastic (displayed in admin/homepage/listing) and one live Gemini reply succeeded; the backend/MongoDB
  Atlas outage blocked final re-verification and the remaining four seeded category image replacements.
