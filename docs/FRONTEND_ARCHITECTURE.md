# LOOPWISE — Frontend Architecture

> Technical architecture of the Next.js 16 App Router frontend at `C:\Projects\waste-resycle-frontend`.

---

## 1. High-level topology

```
Browser (same origin: NEXT_PUBLIC_APP_URL)
   │  React Server/Client Components, Better Auth client, fetch
   ├── /api/*  ──(next.config.ts rewrite)──▶  BACKEND_ORIGIN (Express 5) /api/*
   │      Better Auth at /api/auth/*  +  Business API  +  /api/auth/token (JWT)
   └── /payment/{success,failed,cancelled}  ◀── 302 from backend SSLCommerz callbacks
```

- **Same-origin proxy:** the browser only calls the frontend origin. `next.config.ts` rewrites `/api/:path*` to `${BACKEND_ORIGIN}/api/:path*`, so Better Auth session cookies stay first-party/host-only and the backend origin (server-side env) is never exposed to the browser.
- **Two auth credentials:** the Better Auth session cookie authenticates Better Auth routes and `GET /api/auth/token`; the resulting short-lived JWT is sent as `Authorization: Bearer <token>` on all business API calls.
- **Runtime configuration** (public only): `NEXT_PUBLIC_APP_URL`, `NEXT_PUBLIC_API_URL` (default `/api`), `NEXT_PUBLIC_BETTER_AUTH_URL`, `NEXT_PUBLIC_GOOGLE_AUTH_ENABLED`, `NEXT_PUBLIC_CONTACT_EMAIL`, `NEXT_PUBLIC_CONTACT_PHONE`, `NEXT_PUBLIC_SOCIAL_X_URL`, `NEXT_PUBLIC_SOCIAL_FACEBOOK_URL`, `NEXT_PUBLIC_SOCIAL_INSTAGRAM_URL`; server-side: `BACKEND_ORIGIN` (default `http://localhost:5000`). See `.env.example`.

---

## 2. Directory structure

```
src/
├─ app/
│  ├─ layout.tsx                 fonts (DM Sans, Plus Jakarta Sans, IBM Plex Mono), metadata, skip link
│  ├─ globals.css                Tailwind v4 + shadcn imports, brand/semantic tokens, utilities, reduced motion
│  ├─ error.tsx                  global error boundary (client)
│  ├─ not-found.tsx              404 page
│  ├─ icon.svg, favicon.ico
│  ├─ (public)/                  SiteHeader + SiteFooter + <main id="main-content">
│  │  ├─ layout.tsx
│  │  ├─ page.tsx                home
│  │  ├─ about/, services/, waste-categories/, privacy-policy/, terms/
│  │  ├─ login/, register/, auth/continue/
│  │  └─ unauthorized/, access-denied/
│  └─ (app)/
│     ├─ layout.tsx              AuthGuard in Suspense
│     ├─ (shared)/               DashboardShell + RoleGuard-less shared pages (any role)
│     │  ├─ layout.tsx           renders DashboardShell with the authenticated user's role
│     │  ├─ notifications/page.tsx
│     │  └─ assistant/page.tsx
│     ├─ payment/{success,failed,cancelled}/page.tsx   PaymentResultPage in Suspense
│     ├─ dashboard/              CUSTOMER area (layout: AuthGuard + RoleGuard CUSTOMER + DashboardShell)
│     │  ├─ page.tsx, request-pickup/, requests/, requests/[id]/, payments/, profile/
│     ├─ operator/               OPERATOR area (layout: RoleGuard OPERATOR + DashboardShell)
│     │  ├─ dashboard/, requests/, requests/[id]/, recycling/, profile/
│     └─ admin/                  ADMIN area (layout: RoleGuard ADMIN + DashboardShell)
│        ├─ dashboard/, categories/, operators/, areas/, requests/, requests/[id]/, profile/
├─ components/
│  ├─ auth/                      auth-shell, login-form, register-form
│  ├─ layout/                    site-header, site-footer, dashboard-shell
│  ├─ operator/                  schedule-form, collection-form, recycling-form
│  ├─ payments/                  payment-result (View + Page)
│  ├─ profile/                   account-profile, customer-profile, change-password-form
│  ├─ public/                    home-sections, service-categories, request-pickup-cta
│  ├─ requests/                  request-parts (shared request detail sections)
│  ├─ shared/                    brand, status-badge, states, pagination, page-header, confirm-dialog,
│  │                             image-upload, charts, remote-image, sort-select, date-range-filter, social-icons
│  ├─ system/                    access-denied-content
│  ├─ providers.tsx              QueryClientProvider, ThemeProvider, Toaster, AuthProvider
│  └─ ui/                        31 shadcn/ui primitives (Radix-based; import `cn` from "cn")
├─ lib/
│  ├─ env.ts                     typed public env + getAuthBaseUrl + absoluteUrl
│  ├─ api/http.ts                ApiError, token cache/fetch, query builder, apiRequest
│  ├─ api/index.ts               typed endpoint functions (single API surface for components)
│  ├─ auth-client.ts             Better Auth browser client + authApi wrapper
│  ├─ auth/session.tsx           AuthProvider + useAuth (session + authoritative me)
│  ├─ auth/guard.tsx             FullPageLoader, AuthGuard, RoleGuard
│  ├─ format.ts                  money/weight/date/number formatters + date input helpers
│  ├─ status.ts                  status label/tone tables, notification labels
│  ├─ validation.ts              Zod form schemas + exact kg/BDT parsers
│  ├─ nav.ts                     roleHomePath, roleProfilePath, ROLE_LABELS
│  └─ utils.ts                   cn helper
├─ types/api.ts                  full API contract types/enums/limits/query params
└─ test/                         Vitest setup, MSW server/handlers, fixtures, utils, 11 test suites
public/images/                   6 local brand photographs (with descriptive alt text at usage sites)
docs/                            required frontend documentation (12 files)
```

---

## 3. Rendering model (Next.js 16)

- **App Router with React Server Components by default**; interactive pages/components are `"use client"` entry points at the page level (data is fetched client-side with React Query against the authenticated API, since the JWT lives in browser session cookies + in-memory token).
- `next.config.ts` enables `cacheComponents: true`, `partialPrefetching: true`, `reactCompiler: true`, and Tailwind's Turbopack loader rule for `*.css`.
- **Suspense boundaries:** any client page using `useSearchParams` is wrapped in `<Suspense>` by its parent (e.g. `(app)/layout.tsx` wraps `AuthGuard`, payment result pages wrap `PaymentResultPage`, list pages wrap their inner content). `AuthGuard` and `RoleGuard` use `useSearchParams` (for `next`/redirect logic).
- **No dynamic values during prerender:** the footer copyright year was removed because `new Date()` is rejected during prerendering under `cacheComponents`; detail pages using dynamic route params render via `Suspense`/client components.
- **Metadata:** root `metadata` in `app/layout.tsx` (title template `"%s · LOOPWISE"`, description, OpenGraph image, `metadataBase` from `NEXT_PUBLIC_APP_URL`); each page exports its own `Metadata` where it is a server component (client pages inherit root metadata).
- **Fonts:** `next/font/google` for DM Sans, Plus Jakarta Sans, IBM Plex Mono; exposed as CSS variables and mapped through Tailwind `@theme inline`.

---

## 4. Authentication & session architecture

```
AuthProvider (src/lib/auth/session.tsx)
  ├─ authClient.useSession()            Better Auth session (cookie)
  ├─ getMe() via React Query            GET /api/auth/me with Bearer JWT
  └─ derived effective status during render:
        loading | unauthenticated | active | inactive
  Actions:
  ├─ refresh()                          invalidate/refetch session + me
  └─ signOut()                          authApi.signOut() → clearAccessTokenCache()
                                        → queryClient.clear() → router.replace("/login")
```

- **`AuthGuard`** (in `(app)/layout.tsx`): waits while loading; redirects unauthenticated users to `/login?next=<encoded pathname+search>`; redirects `inactive` to `/access-denied?reason=inactive`; forces `OPERATOR` with `mustChangePassword=true` to `/operator/profile?changePassword=1` (except when already there).
- **`RoleGuard`** (per-area layouts): if the authenticated role differs, redirects to `/access-denied`. These guards are UX only; the backend independently authorizes every request.
- **`useAuth`** exposes `{ user, status, loading, refresh, signOut }`; components use `user.role` only for navigation/display.
- **Login / Register forms**: call `authApi.signInEmail` / `authApi.signUpEmail` (Better Auth client), then `getMe()` to learn the backend role, then `refresh()` and `router.replace(roleHomePath)` (login honours a safe, same-role `?next=`).
- **JWT client (`src/lib/api/http.ts`)**:
  - `getAccessToken()` fetches `GET ${getAuthBaseUrl()}/api/auth/token` with `credentials: "include"`, caches `{ token, expiresAt }` in module memory (expiry from JWT `exp` minus 30 s), deduplicates concurrent fetches via a shared promise.
  - `apiRequest(path, { method, body, query, auth, headers })`: builds URL from `NEXT_PUBLIC_API_URL` (default `/api`) + path + `toQueryString`; adds `Authorization: Bearer` when `auth !== false` and a token exists; `Content-Type: application/json` unless `FormData`; `credentials: "include"`.
  - On `401` (when authenticated request), clears the token cache, force-refreshes the token, and retries once.
  - Non-2xx responses parse the backend error envelope into `ApiError`; `ApiError.passwordChangeRequired` detects `403` + `errors[].reason === "PASSWORD_CHANGE_REQUIRED"`.
  - `clearAccessTokenCache()` is called on sign-out.
- **Operator temporary-password handling:** `AuthGuard` routes to the profile page; `ChangePasswordForm` calls `authApi.changePassword` then `refresh()`; backend continues to reject other APIs with `PASSWORD_CHANGE_REQUIRED` until changed.

---

## 5. Data fetching & state

- **React Query** (`Providers` → `QueryClientProvider`): client defaults `staleTime: 20s`, `refetchOnWindowFocus: false`; `retry` is disabled for 4xx `ApiError` responses and allows one retry otherwise (one extra attempt for network errors). Queries live in page components; mutations invalidate the relevant query keys (`["customer","request",id]`, `["notifications"]`, etc.) and call `onDone()` / refetch after success.
- **URL state** for list filters (search, status, page) is held in local state and passed as query keys/params; notification filters are local state with `page` reset on filter change.
- **No global client state library**; auth context + React Query cover all shared state. Form state uses React Hook Form with Zod resolvers.
- **Formatting boundaries:** API values are formatted only via `src/lib/format.ts`; status labels via `StatusBadge` (`getStatusMeta`) so status kinds never merge; money/weights are never recalculated in components.

---

## 6. API layer

- `src/types/api.ts` — single source of TypeScript types for all payloads, enums, limits and query params (mirrors backend serializers as documented in `DATA_MODEL.md` / `API_CONTRACT.md`).
- `src/lib/api/index.ts` — thin, typed functions per endpoint (e.g. `createCustomerRequest`, `createPaymentSession`, `scheduleOperatorPickup`, `recordOperatorCollection`, `updateOperatorRecycling`, admin CRUD/action functions, `chatWithAssistant`, `listNotifications`, `uploadImage`). Components import from here only.
- `uploadImage(file, purpose, requestId?)` posts `FormData` to `/uploads` (`file`, `purpose`, optional `requestId`) and returns `{ upload: UploadedAsset }`.
- `ImageUpload` validates client-side type/size (JPEG/PNG/WebP ≤ 5 MB), uploads, shows progress/errors and exposes `{ url, publicId }` to parent forms through `onChange(asset | null)`.

---

## 7. Error handling & UX states

- Shared `states.tsx`: `LoadingBlock`, `CardGridSkeleton`, `ErrorState` (message + retry), `EmptyState` (icon/title/description/action), `InlineNotice` (tones). Every list/detail view handles loading, error and empty states instead of fabricating data.
- `getErrorMessage(error, fallback)` surfaces backend `message` for `ApiError`, otherwise fallback; `getFieldErrors` maps `422` validation `errors[]` to form field paths (e.g. customer request items).
- Mutations show success/error `toast` (sonner) and keep form input/draft on failure (e.g. assistant rollback).
- Global `app/error.tsx` offers retry + home link; `app/not-found.tsx` is the 404 page.

---

## 8. Layouts & shells

- **`(public)/layout.tsx`**: `SiteHeader` (sticky, `animate-header-in`; brand, Home/About/Services/Waste categories; signed-out Login/Register or signed-in Dashboard button + avatar profile dropdown with Dashboard/Profile/Notifications/Logout; mobile `Sheet` with account card) → `<main id="main-content">` → `SiteFooter` (client component: brand blurb, quick links, live active waste-category links from `GET /api/categories`, contact email + phone, social links with inline SVG icons, Privacy Policy, Terms, static copyright).
- **`(app)/layout.tsx`**: `<Suspense fallback={<FullPageLoader/>}><AuthGuard>{children}</AuthGuard></Suspense>`.
- **`dashboard/layout.tsx` / `operator/layout.tsx` / `admin/layout.tsx`**: wrap children with `RoleGuard role="CUSTOMER|OPERATOR|ADMIN"` and `DashboardShell` navigation for that role.
- **`DashboardShell`** (`components/layout/dashboard-shell.tsx`): forest sidebar on desktop / sheet or compact nav on mobile, role badge, navigation items (role-specific + shared Assistant & Notifications), live unread notification bell count from the API (`listNotifications({ page:1, limit:1, unreadOnly:true })` or equivalent), user summary, sign-out. `(app)/(shared)/layout.tsx` renders `DashboardShell` without a RoleGuard so all authenticated roles can use `/notifications` and `/assistant`.

---

## 9. Testing architecture

- **Vitest 5** (`vitest.config.mts`): `@vitejs/plugin-react`, native `resolve.tsconfigPaths: true`, jsdom environment at `http://localhost:3000`, setup file `src/test/setup.ts`, include `src/test/**/*.test.{ts,tsx}`, `restoreMocks: true`.
- **Setup:** jest-dom matchers, Testing Library cleanup, MSW `server.listen({ onUnhandledFrame: "error" })` / `resetHandlers` / `close`, polyfills for `matchMedia`, `ResizeObserver`, `IntersectionObserver`, `scrollIntoView`, pointer-capture methods.
- **MSW 3:** handlers return backend envelopes (`ok`, `fail`, `testJwt` in `src/test/msw/handlers.ts`); default server hander serves `/api/auth/token`. Tests use `server.use(...)` per case.
- **Helpers:** `renderWithQuery` (fresh QueryClient per test), `expectNoAxeViolations` (axe-core; disables `color-contrast` because jsdom cannot compute colours), fixtures for every entity.
- **Test suites:** see [`FRONTEND_TEST_PLAN.md`](./FRONTEND_TEST_PLAN.md).

---

## 10. Build, lint & environment

- Scripts (`package.json`): `dev`, `build`, `start`, `lint`, `typecheck` (`tsc --noEmit`), `test` (`vitest run`), `test:watch`.
- **TypeScript**: strict; tests are included in `tsc --noEmit`.
- **ESLint 10 / eslint-config-next 16**: React Compiler rules are enabled; 4 non-blocking warnings remain for React Hook Form `watch()` usage in admin/areas, admin/categories, admin/operators and dashboard/request-pickup (library not memoizable; `react-hooks/incompatible-library`).
- **Build:** Next 16 production build with `cacheComponents`/PPR; routes verified after removing prerender-time `new Date()`.
- **Deployment assumptions:** frontend and backend share a site (proxy) or `NEXT_PUBLIC_API_URL` points to the API origin; `NEXT_PUBLIC_APP_URL` and `BACKEND_ORIGIN` configure metadata and rewrite target respectively; backend `FRONTEND_URL` must equal this app origin so payment callback redirects land here.
