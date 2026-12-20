# LOOPWISE — Frontend Audit (2026‑12‑20)

> Independent frontend audit and repair pass for the LOOPWISE Next.js app, including the
> **Admin Categories image-upload workflow** end-to-end. The Express backend
> (`C:\Projects\waste-resycle-server`) was treated as **read-only and authoritative**:
> no backend source, validation, auth/claim rules or API contracts were changed.

## 1. Scope & method

| Area | What was checked |
| --- | --- |
| Admin Categories image workflow | `POST /api/uploads` multipart (`file` + `purpose=CATEGORY_IMAGE`), admin Bearer JWT, upload progress/validation/success/failure feedback, `PATCH /api/admin/categories/:id` with **paired** `imageUrl` + `imagePublicId`, cache invalidation, edit dialog for every category, safe replacement without losing existing fields |
| Display paths | Admin Categories table + edit-dialog preview, Homepage live categories, `/waste-categories` listing + detail modal; broken/removed image fallback |
| Auth & guards | Better Auth-only login/register, role resolution from `GET /api/auth/me`, inactive-account handling, operator temporary-password redirect, `?next=` safety, in-memory Bearer token from `GET /api/auth/token`, 401 refresh-retry |
| Session & rendering | Session refresh race, instant-navigation validation warnings, route metadata/titles, loading states for auth-gated pages |
| Assistant | Failure rollback, draft restore, 401 session-expired notice without losing the typed message |
| UX, tokens, responsive, a11y | Brand tokens, lime-on-white prohibition, 320–1440 px reflow, alt/label coverage, focus states, reduced motion CSS |
| Gates | `npm.cmd run typecheck`, `lint`, `test`, `build`; production build HTML title verification; headless Chrome CDP smoke/responsive checks |

**Environment note:** earlier in this pass the real backend was running and live checks
succeeded (admin login, one real Cloudinary upload for Plastic, one live Gemini reply).
Later the backend could not start because MongoDB Atlas refused connections
(`MongooseServerSelectionError … IP whitelist`), so final live re-verification was
blocked. That outage is recorded honestly below and is **not** a frontend failure.

---

## 2. Admin Categories image-upload audit

### 2.1 Contract alignment (verified against backend validation/controller/service)

| Step | Backend requirement | Frontend implementation | Verdict |
| --- | --- | --- | --- |
| Upload call | `POST /api/uploads`, multipart `file` + `purpose` (strict); `requestId` only valid for `COLLECTION_PROOF` | `uploadImage(file, "CATEGORY_IMAGE")` builds `FormData` with `file` + `purpose=CATEGORY_IMAGE` (no `requestId`) and calls `uploadFormData("/uploads", form)` | **PASS** |
| Auth | Admin session cookie + `Authorization: Bearer <JWT>` from `GET /api/auth/token`; upload route also requires active user + password changed (backend enforced) | Same in-memory token helper as all API calls; XHR sets `credentials=include` and Bearer header; single 401 refresh-retry preserves the multipart body | **PASS** |
| Progress & validation | 5 MB max; JPEG/PNG/WebP | Local file-type and 5 MB checks before upload; XHR `upload.onprogress` drives real percentage + `role="progressbar"` + status text; Save/Cancel disabled while uploading; success toast + preview; backend error envelope shown via `role="alert"` + toast | **PASS** |
| Category update | `PATCH /api/admin/categories/:id`; `imageUrl` and `imagePublicId` must be provided **together**; changed pair triggers `claimUploadAsset` (`ownerId`, `purpose=CATEGORY_IMAGE`, exact `url` + `publicId`) | `CategoryFormDialog` submits the returned `upload.url` + `upload.publicId` together (or the unchanged existing pair when no new image was chosen); all other fields remain in the payload | **PASS** |
| Ownership / claim security | Backend rejects unowned, wrong-purpose, reused or mismatched URL/publicId pairs; old asset destroyed only on successful change | Frontend never fabricates or guesses Cloudinary URLs/publicIds; only pairs returned by the upload API are sent; no security checks are bypassed | **PASS** |
| All 5 categories | Each seeded category must be editable/replaceable without breaking existing data | Edit dialog opens for every row (`key={editingCategory.id}`), shows current image preview, preserves name/description/price/examples/status, accepts a replacement image, refreshes admin + public query caches after save | **PASS (frontend)**; live replacement of the 4 placeholder categories was **BLOCKED** by the later DB outage (only Plastic was replaced live earlier) |
| Display paths | Returned `imageUrl` shown in Admin Categories, Homepage, `/waste-categories` listing/detail | `RemoteImage` renders exact server URL in all four places; after save invalidates `["admin","categories"]`, `["admin","category"]`, `["public","categories"]`, `["public","category"]` | **PASS (live for Plastic, MSW test for Paper)** |
| External image failures | Broken/unreachable remote images must not leave blank alt-less boxes | `RemoteImage` falls back to a branded, labelled `role="img"` placeholder when the URL is missing or fires `onError` | **PASS** |

### 2.2 Frontend defects found and fixed

1. **No upload progress in the upload API** — uploads previously used `fetch` without progress events.
   Added XHR-based `uploadFormData` (`src/lib/api/http.ts`) with real percentage events and a
   fallback to `fetch` when XHR is unavailable.
2. **Unhandled async rejection on 401 retry** — in `uploadFormData`, the retried attempt was launched
   with `void attempt(true, true)` so a token-retrieval failure could leave the upload promise pending
   forever. Fixed with `.catch(reject)`.
3. **Stale category detail cache after image save** — admin refresh invalidated list queries but not
   `["admin","category"]` / `["public","category"]` detail queries. All four prefixes are now invalidated.
4. **Broken remote images had no fallback** — `RemoteImage` is now a plain `<img>` (avoids Next Image
   remote-pattern failures for arbitrary uploader hosts) with a labelled branded fallback on `onError`.
5. **Edit dialog allowed Save/Cancel during an in-flight upload** — now disabled via
   `onUploadingChange`, and the submit button shows an uploading state.
6. **Missing current-image preview/context in the edit dialog** — existing image is shown alongside the
   replacement uploader so admins can see what is being replaced.

### 2.3 Backend seeded-data / external-service issue (NOT a frontend defect)

The backend database contains **one real Cloudinary asset** (Plastic, uploaded earlier in this pass:
`https://res.cloudinary.com/x9uz2yv2/image/upload/v1797706807/loopwise/categories/fggoaf20fl7xgswaiyz7.jpg`)
and **four seeded placeholder categories** (E-Waste, Glass, Metal, Paper) whose stored `imageUrl` values are
`https://placehold.co/600x400/png?text=<Name>` with seeded fake `imagePublicId` values.

- During live checks, `placehold.co` returned 502/timeouts (Chrome logged `ERR_BLOCKED_BY_ORB` / `ERR_TIMED_OUT`).
- The frontend now handles this gracefully with the branded fallback; it does **not** invent Cloudinary URLs,
  rewrite seeded records, or bypass the upload/claim workflow.
- To give those four categories real images, an admin must upload a real image for each through the
  existing workflow (which uses the real Cloudinary upload + claim path). This was not completed live
  because the backend/MongoDB became unreachable.
- The backend repository was not modified.

---

## 3. Other frontend findings (fixed unless noted)

| # | Finding | Resolution | Status |
| --- | --- | --- | --- |
| 1 | Login silently fell back to `CUSTOMER` if `GET /api/auth/me` failed | Login now shows the error, never redirects with a guessed role; role-aware copy added; operator `mustChangePassword` goes to `/operator/profile?changePassword=1`; inactive account goes to `/access-denied?reason=inactive` | Fixed |
| 2 | `AuthProvider.refresh()` could pair a `GET /api/auth/me` result with a stale session user id race | Refresh awaits Better Auth `refetch()`, uses the refetched user id for the fresh `/auth/me` profile, and only exposes `active` when ids match | Fixed |
| 3 | `AuthGuard` / role workspaces showed blank shells during auth resolution | Suspense fallbacks + `FullPageLoader`; `(app)/(shared)` layout is now a server component wrapping a client `SharedShell` | Fixed |
| 4 | Next 16 `cacheComponents` instant-navigation errors for client auth-gated pages | All 20 `(app)` client pages converted to server `page.tsx` wrappers (`metadata` + `export const instant = false`) with `page-client.tsx`; relevant layouts/payment pages also opt out | Fixed |
| 5 | Nested layout titles caused `document.title` to lose the ` · LOOPWISE` template for admin/operator/shared pages | Removed duplicate plain `title` from intermediate layouts; every page title now resolves with the root template (verified in build HTML) | Fixed |
| 6 | Assistant error path left the unanswered user message in the transcript and lost the draft | Failed sends roll back the optimistic message, restore the draft, and a 401 shows an inline session-expired notice with a sign-in link | Fixed |
| 7 | `data-scroll-behavior` warning and LCP hint on auth imagery | Added `data-scroll-behavior="smooth"` on `<html>`; `loading="eager"` on the auth hero image | Fixed |
| 8 | Homepage/auth/category responsive polish and missing alt/label audit | Rechecked at 320/390/768/1440 px via headless Chrome CDP: 0 horizontal page overflow, 0 images without alt, 0 unnamed icon buttons/links; screenshots reviewed | Fixed / verified |
| 9 | Dynamic `animate-delay-${…}` class strings | Replaced with literal class map `fadeDelayClass()` | Fixed |
| 10 | Lint warnings from React Hook Form `watch()` under React Compiler | 4 existing `react-hooks/incompatible-library` warnings remain in `admin/areas`, `admin/categories`, `admin/operators`, `dashboard/request-pickup` (0 errors) | Open (non-blocking) |
| 11 | Admin request-action gating lacks a dedicated component test | Still covered by transitions constants + code review | Open / PARTIAL |
| 12 | Playwright E2E not installed; full manual keyboard/contrast audit not performed | Browser checks were run through headless Chrome CDP scripts; Playwright/manual audit remains open | Open / BLOCKED |

---

## 4. Honest residual limitations / blocked items

- **Backend/DB outage at final verification:** Express failed to start against MongoDB Atlas
  (`Could not connect to any servers in your MongoDB Atlas cluster … IP whitelist`). Final live
  re-checks (new XHR progress upload UI end-to-end, all 5 category replacements, customer/operator live
  flows) could not run. Earlier live checks (admin login, Plastic Cloudinary upload, assistant Gemini
  reply) remain recorded evidence.
- **Four seeded category images:** `placehold.co` URLs / fake seed `imagePublicId`s are backend data
  (see §2.3); not fabricated or patched by the frontend.
- **Provider credentials:** Google OAuth live flow, SSLCommerz sandbox/live payment redirect + IPN, and
  full Gemini coverage are not available in this environment.
- **Operator/admin profile editing/image upload:** backend exposes only customer profile mutation; these
  pages remain account-info + change-password.
- **Pre-submit fee total:** backend has no quote endpoint and the frontend intentionally performs no fee
  arithmetic; Step 4 explains fees are calculated by the server on submit.
- **Contact/social env defaults** are placeholders until deployment `.env.local` supplies real values.

## 5. Audit verdict

- **Frontend Admin Categories image-upload workflow:** implementation matches the backend contract and
  fails safely; automated tests cover multipart purpose, Bearer auth, XHR progress, 401 retry, error
  envelopes, validation, paired `imageUrl`/`imagePublicId` PATCH, and cache refresh.
- **Production readiness (frontend code):** typecheck, lint (0 errors), 108 tests, and production build
  all pass.
- **Live end-to-end readiness:** **PARTIAL** — admin login + upload/display + assistant reply were seen
  live earlier, but the backend/MongoDB outage blocks final full-role and 5-category live verification.
