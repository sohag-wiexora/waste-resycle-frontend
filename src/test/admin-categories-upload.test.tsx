import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http } from "msw";
import { ok } from "./msw/handlers";
import { server } from "./msw/server";
import { makeAdminCategory, makeMeta } from "./fixtures";
import { renderWithQuery } from "./utils";
import type { AdminCategory, UploadedAsset } from "@/types/api";
import { clearAccessTokenCache } from "@/lib/api/http";
import { uploadImage } from "@/lib/api";

vi.mock("@/lib/api", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/api")>();
  return { ...actual, uploadImage: vi.fn() };
});

import AdminCategoriesPage from "@/app/(app)/admin/categories/page-client";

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

const original = makeAdminCategory({
  id: "cat-1",
  name: "Paper & cardboard",
  imageUrl: "https://placehold.co/600x400/png?text=Paper",
  imagePublicId: "seed/paper",
  pricePerKg: 500,
  description: "Dry cardboard boxes and clean paper.",
  acceptedWasteExamples: ["Cardboard boxes", "Newspapers"],
});

describe("AdminCategoriesPage image replacement workflow", () => {
  beforeEach(() => {
    clearAccessTokenCache();
    vi.mocked(uploadImage).mockReset();
  });

  it("validates the file, uploads with purpose=CATEGORY_IMAGE, and PATCHes url + publicId together", async () => {
    vi.mocked(uploadImage).mockImplementation(async (_file, purpose, _requestId, onProgress) => {
      expect(purpose).toBe("CATEGORY_IMAGE");
      onProgress?.(45);
      onProgress?.(100);
      return { upload: uploadedAsset };
    });

    let categories: AdminCategory[] = [original];
    let listCalls = 0;
    const patches: Array<{ id: string; body: Record<string, unknown> }> = [];
    server.use(
      http.get("*/api/admin/categories", () => {
        listCalls += 1;
        return ok({ items: categories, meta: makeMeta({ total: categories.length, limit: 10 }) });
      }),
      http.patch("*/api/admin/categories/:id", async ({ request, params }) => {
        const body = (await request.json()) as Record<string, unknown>;
        patches.push({ id: String(params.id), body });
        categories = [{ ...original, ...(body as Partial<AdminCategory>) }];
        return ok({ category: categories[0] });
      }),
    );

    const user = userEvent.setup();
    renderWithQuery(<AdminCategoriesPage />);

    expect(await screen.findByText("Paper & cardboard")).toBeInTheDocument();
    expect(screen.getByRole("img", { name: "Paper & cardboard category image" })).toHaveAttribute(
      "src",
      original.imageUrl,
    );

    await user.click(screen.getByRole("button", { name: /^edit$/i }));
    const dialog = await screen.findByRole("dialog");
    expect(within(dialog).getByText("Current image")).toBeInTheDocument();
    expect(
      within(dialog).getByRole("img", { name: "Current image for Paper & cardboard" }),
    ).toHaveAttribute("src", original.imageUrl);

    const fileInput = dialog.querySelector('input[type="file"]') as HTMLInputElement;
    const unsupported = new File(["not an image"], "notes.txt", { type: "text/plain" });
    fireEvent.change(fileInput, { target: { files: [unsupported] } });
    expect(await within(dialog).findByRole("alert")).toHaveTextContent(
      "Only JPEG, PNG and WebP images are supported.",
    );
    expect(uploadImage).not.toHaveBeenCalled();

    const replacement = new File(["image-bytes"], "replacement.jpg", { type: "image/jpeg" });
    fireEvent.change(fileInput, { target: { files: [replacement] } });

    expect(await within(dialog).findByText(/Image uploaded \(replacement\.jpg\)\./)).toBeInTheDocument();
    expect(uploadImage).toHaveBeenCalledWith(replacement, "CATEGORY_IMAGE", undefined, expect.any(Function));
    expect(
      within(dialog).getByRole("img", { name: "Uploaded image: replacement.jpg" }),
    ).toHaveAttribute("src", uploadedAsset.url);

    await user.click(within(dialog).getByRole("button", { name: "Save changes" }));

    await waitFor(() => expect(patches).toHaveLength(1));
    expect(patches[0].id).toBe("cat-1");
    expect(patches[0].body).toMatchObject({
      name: "Paper & cardboard",
      description: "Dry cardboard boxes and clean paper.",
      pricePerKg: 500,
      status: "ACTIVE",
      acceptedWasteExamples: ["Cardboard boxes", "Newspapers"],
      imageUrl: uploadedAsset.url,
      imagePublicId: uploadedAsset.publicId,
    });

    await waitFor(() => expect(listCalls).toBeGreaterThanOrEqual(2));
    await waitFor(() =>
      expect(screen.getByRole("img", { name: "Paper & cardboard category image" })).toHaveAttribute(
        "src",
        uploadedAsset.url,
      ),
    );
  });
});
