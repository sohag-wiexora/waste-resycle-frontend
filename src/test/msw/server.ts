import { setupServer } from "msw/node";
import { http, HttpResponse } from "msw";
import { testJwt } from "./handlers";

export const server = setupServer(
  // Better Auth JWT endpoint used by the API client for `Authorization: Bearer`.
  http.get("*/api/auth/token", () => HttpResponse.json({ token: testJwt() })),
);
