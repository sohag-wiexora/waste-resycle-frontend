import { HttpResponse } from "msw";

/** Successful backend envelope: `{ success: true, data }`. */
export function ok<T>(data: T) {
  return HttpResponse.json({ success: true, data });
}

/** Error backend envelope: `{ success: false, message, code, errors }`. */
export function fail(status: number, message: string, code = "ERROR", errors: unknown[] = []) {
  return HttpResponse.json({ success: false, message, code, errors }, { status });
}

/** A syntactically valid JWT with a far-future `exp` so the client token cache accepts it. */
export function testJwt(expSeconds = 4_102_444_800): string {
  const header = btoa(JSON.stringify({ alg: "HS256", typ: "JWT" })).replace(/=+$/, "");
  const payload = btoa(JSON.stringify({ sub: "user-1", exp: expSeconds })).replace(/=+$/, "");
  return `${header}.${payload}.test-signature`;
}
