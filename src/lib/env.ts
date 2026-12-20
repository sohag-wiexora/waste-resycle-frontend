function stripTrailingSlash(value: string): string {
  return value.replace(/\/+$/, "");
}

function readPublicEnv(value: string | undefined): string | undefined {
  const trimmed = value?.trim();
  return trimmed ? trimmed : undefined;
}

/**
 * Public runtime configuration. Only NEXT_PUBLIC_* values are ever available in
 * the browser; server secrets (Gemini, Cloudinary, SSLCommerz, DB) stay in the
 * backend and are never referenced by this app.
 */
export const env = {
  appUrl: stripTrailingSlash(readPublicEnv(process.env.NEXT_PUBLIC_APP_URL) ?? "http://localhost:3000"),
  apiBaseUrl: stripTrailingSlash(readPublicEnv(process.env.NEXT_PUBLIC_API_URL) ?? "/api"),
  googleAuthEnabled: readPublicEnv(process.env.NEXT_PUBLIC_GOOGLE_AUTH_ENABLED) === "true",
  /** Public contact email shown in the footer. */
  contactEmail: readPublicEnv(process.env.NEXT_PUBLIC_CONTACT_EMAIL) ?? "hello@loopwise.example",
  /** Public contact phone shown in the footer. */
  contactPhone: readPublicEnv(process.env.NEXT_PUBLIC_CONTACT_PHONE) ?? "+880 1700-000000",
  /** Official X (Twitter) profile link used for the latest X logo in the footer. */
  socialXUrl: readPublicEnv(process.env.NEXT_PUBLIC_SOCIAL_X_URL) ?? "https://x.com/loopwise",
  socialFacebookUrl: readPublicEnv(process.env.NEXT_PUBLIC_SOCIAL_FACEBOOK_URL) ?? "https://www.facebook.com/loopwise",
  socialInstagramUrl: readPublicEnv(process.env.NEXT_PUBLIC_SOCIAL_INSTAGRAM_URL) ?? "https://www.instagram.com/loopwise",
} as const;

/**
 * Better Auth client base URL. Defaults to the current origin so authentication
 * always travels through the same-origin `/api/auth/*` proxy (first-party cookies).
 */
export function getAuthBaseUrl(): string {
  const configured = readPublicEnv(process.env.NEXT_PUBLIC_BETTER_AUTH_URL);
  if (configured) return stripTrailingSlash(configured);
  if (typeof window !== "undefined") return window.location.origin;
  return env.appUrl;
}

export function absoluteUrl(path = "/"): string {
  return new URL(path, `${env.appUrl}/`).toString();
}
