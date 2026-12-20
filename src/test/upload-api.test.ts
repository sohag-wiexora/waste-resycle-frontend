import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { http, HttpResponse } from "msw";
import { server } from "./msw/server";
import type { UploadedAsset } from "@/types/api";
import { clearAccessTokenCache, ApiError } from "@/lib/api/http";
import { uploadImage } from "@/lib/api";

class FakeXMLHttpRequest {
  static instances: FakeXMLHttpRequest[] = [];
  static behavior: ((xhr: FakeXMLHttpRequest, index: number) => void) | null = null;

  static reset(behavior: (xhr: FakeXMLHttpRequest, index: number) => void) {
    this.instances = [];
    this.behavior = behavior;
  }

  upload: { onprogress?: (event: ProgressEvent) => void } = {};
  onload: (() => void) | null = null;
  onerror: (() => void) | null = null;
  onabort: (() => void) | null = null;
  withCredentials = false;
  status = 0;
  responseText = "";
  method = "";
  url = "";
  headers: Record<string, string> = {};
  body: unknown = null;

  open(method: string, url: string) {
    this.method = method;
    this.url = url;
  }

  setRequestHeader(name: string, value: string) {
    this.headers[name] = value;
  }

  send(body: unknown) {
    this.body = body;
    const index = FakeXMLHttpRequest.instances.length;
    FakeXMLHttpRequest.instances.push(this);
    queueMicrotask(() => FakeXMLHttpRequest.behavior?.(this, index));
  }

  emitProgress(loaded: number, total: number) {
    this.upload.onprogress?.({ lengthComputable: true, loaded, total } as ProgressEvent);
  }

  respond(status: number, payload: unknown) {
    this.status = status;
    this.responseText = typeof payload === "string" ? payload : JSON.stringify(payload);
    this.onload?.();
  }
}

const uploadedAsset: UploadedAsset = {
  id: "upload-1",
  url: "https://res.cloudinary.com/demo/image/upload/v123/loopwise/categories/replacement.jpg",
  publicId: "loopwise/categories/replacement",
  purpose: "CATEGORY_IMAGE",
  mimeType: "image/jpeg",
  bytes: 2048,
  originalName: "replacement.jpg",
  requestId: null,
};

describe("uploadImage API client", () => {
  beforeEach(() => {
    clearAccessTokenCache();
    vi.stubGlobal("XMLHttpRequest", FakeXMLHttpRequest);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    clearAccessTokenCache();
  });

  it("posts multipart file + purpose=CATEGORY_IMAGE with Bearer auth, reports progress and returns the asset", async () => {
    FakeXMLHttpRequest.reset((xhr) => {
      xhr.emitProgress(30, 100);
      xhr.emitProgress(100, 100);
      xhr.respond(201, { success: true, data: { upload: uploadedAsset } });
    });
    const progress: number[] = [];
    const file = new File(["image-bytes"], "replacement.jpg", { type: "image/jpeg" });

    const result = await uploadImage(file, "CATEGORY_IMAGE", undefined, (percent) => progress.push(percent));

    expect(result.upload).toEqual(uploadedAsset);
    expect(progress).toEqual([30, 100]);
    expect(FakeXMLHttpRequest.instances).toHaveLength(1);
    const request = FakeXMLHttpRequest.instances[0];
    expect(request.method).toBe("POST");
    expect(request.url).toBe("/api/uploads");
    expect(request.withCredentials).toBe(true);
    expect(request.headers.Authorization).toMatch(/^Bearer /);
    expect(request.headers.Accept).toBe("application/json");
    const sent = request.body as FormData;
    expect(sent).toBeInstanceOf(FormData);
    expect(sent.get("file")).toBe(file);
    expect(sent.get("purpose")).toBe("CATEGORY_IMAGE");
    expect(sent.get("requestId")).toBeNull();
  });

  it("retries once with a refreshed token after a 401 without losing the multipart body", async () => {
    let tokenCalls = 0;
    server.use(
      http.get("*/api/auth/token", () => {
        tokenCalls += 1;
        return HttpResponse.json({
          token: `header.${btoa(JSON.stringify({ exp: 4_102_444_800, call: tokenCalls }))}.sig`,
        });
      }),
    );
    FakeXMLHttpRequest.reset((xhr, index) => {
      if (index === 0) {
        xhr.respond(401, { success: false, code: "UNAUTHORIZED", message: "Unauthorized", errors: [] });
        return;
      }
      xhr.respond(201, { success: true, data: { upload: uploadedAsset } });
    });
    const file = new File(["image-bytes"], "replacement.jpg", { type: "image/jpeg" });

    const result = await uploadImage(file, "CATEGORY_IMAGE");

    expect(result.upload.url).toBe(uploadedAsset.url);
    expect(tokenCalls).toBeGreaterThanOrEqual(2);
    expect(FakeXMLHttpRequest.instances).toHaveLength(2);
    expect((FakeXMLHttpRequest.instances[1].body as FormData).get("purpose")).toBe("CATEGORY_IMAGE");
    expect(FakeXMLHttpRequest.instances[1].headers.Authorization).toMatch(/^Bearer /);
  });

  it("surfaces the backend error envelope when an upload is rejected", async () => {
    FakeXMLHttpRequest.reset((xhr) => {
      xhr.respond(400, {
        success: false,
        code: "VALIDATION_ERROR",
        message: "Only JPEG, PNG and WebP images are supported",
        errors: [{ path: "file", message: "Unsupported file type" }],
      });
    });
    const file = new File(["bad"], "notes.txt", { type: "text/plain" });

    const error = await uploadImage(file, "CATEGORY_IMAGE").catch((caught: unknown) => caught);

    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({
      status: 400,
      code: "VALIDATION_ERROR",
      message: "Only JPEG, PNG and WebP images are supported",
    });
  });

  it("rejects with a network error when the request fails to reach the server", async () => {
    FakeXMLHttpRequest.reset((xhr) => {
      xhr.onerror?.();
    });
    const file = new File(["image-bytes"], "replacement.jpg", { type: "image/jpeg" });

    await expect(uploadImage(file, "CATEGORY_IMAGE")).rejects.toMatchObject({
      status: 0,
      code: "NETWORK_ERROR",
    });
  });
});
