# LOOPWISE — Frontend Test Report (2026‑12‑20)

> Factual verification record for the frontend audit/repair pass. Statuses use only
> **PASS / PARTIAL / BLOCKED / FAIL**; mocked tests never claim proof of live external integrations.

## 1. Final local gate results

| Gate | Command | Result | Evidence |
| --- | --- | --- | --- |
| TypeScript | `npm.cmd run typecheck` | **PASS** | `tsc --noEmit` exit 0, no output |
| ESLint | `npm.cmd run lint` | **PASS (0 errors)** | 4 warnings (`react-hooks/incompatible-library` from React Hook Form `watch()` in `admin/areas`, `admin/categories`, `admin/operators`, `dashboard/request-pickup`) |
| Unit/component tests | `npm.cmd run test` | **PASS** | **15 files, 108 tests passed** (Vitest 5.1.2, jsdom, RTL, MSW) |
| Production build | `npm.cmd run build` | **PASS** | Compiled + TypeScript + 37 static/prerender entries (34 static, 3 dynamic detail routes Partial Prerender) |
| Production HTML titles | build artifact inspection | **PASS** | `admin/*`, `operator/*`, `dashboard/*`, `assistant`, `notifications`, `payment/*`, public/auth pages all carry `… · LOOPWISE` (verified in `.next/server/app/**/*.html`) |

Run time for full suite: ~130 s (15 jsdom environments).

### Test suite inventory (all passing)

| Suite | Tests |
| --- | --- |
| `core.test.ts` | 23 |
| `auth-guards.test.tsx` | 10 |
| `login-form.test.tsx` | 10 |
| `public-ui.test.tsx` | 10 |
| `operator-forms.test.tsx` | 11 |
| `payment-result.test.tsx` | 8 |
| `assistant-page.test.tsx` | 6 |
| `notifications-page.test.tsx` | 5 |
| `register-form.test.tsx` | 5 |
| `media-components.test.tsx` | 5 |
| `status-badge.test.tsx` | 4 |
| `upload-api.test.ts` | 4 |
| `request-pickup-wizard.test.tsx` | 3 |
| `session-refresh.test.tsx` | 3 |
| `admin-categories-upload.test.tsx` | 1 |
| **Total** | **108** |

### New/updated regression coverage in this pass

- **`upload-api.test.ts` (4)**
  - `uploadImage(file, "CATEGORY_IMAGE", …, onProgress)` posts `POST /api/uploads` as multipart
    `FormData` containing `file` + `purpose=CATEGORY_IMAGE`, no `requestId`; sends Bearer auth;
    emits progress `[30, 100]`; resolves the backend upload asset.
  - 401 response triggers one token refresh and one retry with the multipart body intact.
  - Backend `{ success:false, code, message }` surfaces as `ApiError` with status/code/message.
  - Transport failure maps to `ApiError(0, "NETWORK_ERROR", …)`.
- **`admin-categories-upload.test.tsx` (1)**
  - Renders Admin Categories with a seeded category (`placehold.co` URL + seed publicId).
  - Opens Edit; verifies current-image preview renders existing URL.
  - Rejects unsupported `.txt` locally **before** calling `uploadImage`; shows alert.
  - Uploads replacement with `purpose="CATEGORY_IMAGE"`; shows preview of returned Cloudinary URL.
  - Save sends `PATCH /api/admin/categories/:id` with `imageUrl: upload.url` **and**
    `imagePublicId: upload.publicId` together, preserving name/description/price/examples/status.
  - Refetches admin list after save and displays the new image URL in the table row.
- **`media-components.test.tsx` (5)**
  - `RemoteImage` renders server URL and falls back to labelled `role="img"` placeholder on error/missing.
  - `ImageUpload` rejects unsupported types and >5 MB locally; previews uploaded asset and allows removal.
- **`session-refresh.test.tsx` (3)**
  - `AuthProvider.refresh()` resolves fresh refetched session id via `/api/auth/me` and exposes active user.
  - Inactive account maps to `status="inactive"`; other profile errors do not expose an active session.
- **`login-form.test.tsx` (+3 cases, 10 total)**
  - Operator temporary password → `/operator/profile?changePassword=1`.
  - Inactive/deactivated account → `/access-denied?reason=inactive` (never `/dashboard`).
  - Profile lookup failure shows alert and does not redirect/guess a role.
- **`assistant-page.test.tsx` (+1 case, 6 total)**
  - 401 response removes optimistic message, restores draft, shows session-expired notice + sign-in link.

## 2. Lint warnings (non-blocking)

`react-hooks/incompatible-library`: React Compiler skips memoizing components that read React Hook
Form's `watch()` directly:
- `src/app/(app)/admin/areas/page-client.tsx:139`
- `src/app/(app)/admin/categories/page-client.tsx:185`
- `src/app/(app)/admin/operators/page-client.tsx:240`
- `src/app/(app)/dashboard/request-pickup/page-client.tsx:94`

These are warnings only (0 lint errors); components render correctly in tests and live checks.

## 3. Live / browser verification

### 3.1 Earlier live session (backend and DB available)
Recorded before the later Atlas outage:
- Admin login via real backend succeeded → `/admin/dashboard`.
- Assistant chat returned HTTP 200 with real provider reply
  (`Answered by gemini-3.5-flash-lite`).
- Real admin category image upload for **Plastic**:
  - `POST /api/uploads` multipart `file` + `purpose=CATEGORY_IMAGE` with Bearer auth → 201
    `upload.url` + `upload.publicId`.
  - `PATCH /api/admin/categories/:id` sent the returned pair → 200.
  - Returned Cloudinary URL stored in backend:
    `https://res.cloudinary.com/x9uz2yv2/image/upload/v1797706807/loopwise/categories/fggoaf20fl7xgswaiyz7.jpg`.
  - Displayed in Admin Categories table, Homepage live categories and `/waste-categories` listing.
- Admin Categories page, all category edit dialogs opened and showed current images; Plastic current
  preview loaded (`complete:true`, `naturalWidth:1200`).
- Public/error-state UI checks: 4 placeholder categories (`placehold.co` external URLs seeded in
  backend) failed externally (502 / timeouts; Chrome `ERR_BLOCKED_BY_ORB` / `ERR_TIMED_OUT`) and
  surfaced the branded fallback.

### 3.2 Headless Chrome CDP responsive & accessibility-name audit
Executed against the built production app (`next start`) using a local headless Chrome CDP script:
- Viewports: **320×700**, **390×844**, **768×900**, **1440×1000** (mobile DPR 2 on phone sizes).
- Routes: `/`, `/services`, `/about`, `/waste-categories`, `/login`, `/register`,
  `/access-denied?reason=inactive`, `/unauthorized`.
- Result: **0 horizontal page overflow** at all viewports/routes; `0` `<img>` without `alt`;
  `0` unnamed icon buttons; `0` unnamed links; exactly one visible `<h1>` per page; screenshots
  captured for 390 px mobile home and desktop route checks. Decorative `absolute -right-24` elements
  were clipped inside their containers with document scrollWidth still equal to viewport width.
- Responsive status: **PASS** for public/auth routes at 320–1440 px in headless Chrome.
  Authenticated role workspaces could not be included in the final CDP pass because the backend
  login endpoint was down.

### 3.3 Instant-navigation & metadata checks
- Route sweep on dev server after page-wrapper conversion logged **zero** instant-navigation /
  instant-unrendered-segment warnings (`instant-related logs: []`); remaining console errors were
  backend proxy `ECONNREFUSED`/500 only.
- Production build HTML verification: all page titles now include ` · LOOPWISE` after removing
  duplicate layout titles.

### 3.4 Category image workflow live/UAT status
| Item | Status | Notes |
| --- | --- | --- |
| `POST /api/uploads` purpose `CATEGORY_IMAGE` + Bearer auth | **PASS (live earlier + tests)** | Live Plastic upload earlier; XHR progress path covered by tests |
| `PATCH` paired `imageUrl` + `imagePublicId` | **PASS (live earlier + tests)** | Live Plastic update earlier; Paper flow tested with MSW |
| Progress/validation/success/failure UI | **PASS (component/API tests)** | Real XHR progress path not re-run live after outage |
| All 5 categories replaceable without data loss | **PARTIAL** | Dialog/edit/preserve logic tested; live replacement done only for Plastic; 4 remaining categories blocked by DB outage/placeholder seed data |
| Display in Admin/Homepage/`/waste-categories` | **PASS for Plastic live earlier; fallback for 4 placeholders** | Frontend displays exact server `imageUrl`; placeholder external URLs failing is a backend-seeded-data/external-service issue |

## 4. Blocked checks (honest)

| Item | Status | Reason / next step |
| --- | --- | --- |
| Backend startup & final live role flows | **BLOCKED** | Express `npm run dev` in `C:\Projects\waste-resycle-server` failed on `MongooseServerSelectionError: Could not connect to any servers in your MongoDB Atlas cluster` (likely Atlas IP whitelist/network). Port 5000 not listening. Not modified per constraint. |
| XHR progress upload live UAT after rewrite | **BLOCKED** | Needs backend/DB reachable and admin session; covered by mocked XHR tests meanwhile. |
| Replace all 4 non-Plastic seeded category images live | **BLOCKED** | Same backend/DB outage; also requires real admin upload via workflow for each category (no fabrication). |
| Google OAuth live | **BLOCKED** | Provider credentials/config absent. |
| SSLCommerz sandbox/live payment + IPN | **BLOCKED** | Provider credentials absent. |
| Full live Gemini coverage | **PARTIAL** | One live reply observed earlier; final live checks blocked by backend/DB outage. |
| Full keyboard/screen-reader/contrast manual audit | **BLOCKED** | Headless Chrome overflow/name checks done; manual WCAG 2.2 AA audit not performed in this environment. |
| Playwright E2E | **BLOCKED (not installed)** | Browser checks were run through temporary headless Chrome CDP scripts instead. |

## 5. Re-verification checklist once backend/DB is reachable

1. Start backend (`C:\Projects\waste-resycle-server`, read-only usage) and confirm
   `GET http://localhost:5000/api/categories?page=1&limit=6` returns 200 and MongoDB is connected.
2. Start frontend (`npm.cmd run build` already passing; `npm.cmd run start` or `npm.cmd run dev`).
3. Log in as admin; verify redirect to `/admin/dashboard`; open `/admin/categories`.
4. For each category (starting with the 4 seeded placeholder categories, then Plastic):
   - Click **Edit**; verify current image preview/fallback renders.
   - Choose a real local JPEG/PNG/WebP ≤5 MB; observe progress percentage bar and success toast.
   - Click **Save changes**; verify `POST /api/uploads` has `purpose=CATEGORY_IMAGE` + Bearer auth,
     then `PATCH /api/admin/categories/:id` carries the exact returned `imageUrl` + `imagePublicId`.
   - Confirm admin table row, Homepage **Waste categories & per-kg prices**, and
     `/waste-categories` listing/detail all show the new Cloudinary URL.
5. Confirm editing a category without changing the image preserves name/description/price/examples/
   status and does not trigger an asset claim for the unchanged pair.
6. Confirm old owned Cloudinary assets are removed by the backend only on successful replacement
   (backend behavior; not altered by frontend).
7. Re-run an assistant message (optional) and verify reply + model label; verify 401 handling on
   session expiry.
