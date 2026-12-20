import { describe, expect, it } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ImageUpload } from "@/components/shared/image-upload";
import { RemoteImage } from "@/components/shared/remote-image";
import type { UploadedAsset } from "@/types/api";

const uploaded: UploadedAsset = {
  id: "upload-1",
  url: "https://res.cloudinary.com/demo/image/upload/sample.jpg",
  publicId: "loopwise/categories/sample",
  purpose: "CATEGORY_IMAGE",
  mimeType: "image/jpeg",
  bytes: 1200,
  originalName: "sample.jpg",
  requestId: null,
};

describe("RemoteImage", () => {
  it("renders the remote image and falls back to a labelled placeholder when it fails to load", () => {
    render(<RemoteImage src={uploaded.url} alt="Plastic category image" className="h-12 w-12" />);

    const img = screen.getByRole("img", { name: "Plastic category image" });
    expect(img.tagName).toBe("IMG");
    expect(img).toHaveAttribute("src", uploaded.url);

    fireEvent.error(img);

    const fallback = screen.getByRole("img", { name: "Plastic category image (Image unavailable)" });
    expect(fallback.tagName).toBe("DIV");
    expect(fallback).toHaveTextContent("Plastic category image");
  });

  it("shows the branded placeholder when no image URL is provided", () => {
    render(<RemoteImage src={null} alt="Category image" />);
    expect(screen.getByRole("img", { name: "Category image (Image unavailable)" })).toBeInTheDocument();
  });
});

describe("ImageUpload", () => {
  it("rejects unsupported file types locally before uploading", async () => {
    const { container } = render(
      <ImageUpload purpose="CATEGORY_IMAGE" value={null} onChange={() => {}} label="Category image" />,
    );
    const input = container.querySelector('input[type="file"]') as HTMLInputElement;
    const unsupported = new File(["hello"], "notes.txt", { type: "text/plain" });

    expect(input).toHaveAttribute("accept", "image/jpeg,image/png,image/webp");
    fireEvent.change(input, { target: { files: [unsupported] } });

    expect(await screen.findByRole("alert")).toHaveTextContent("Only JPEG, PNG and WebP images are supported.");
  });

  it("rejects images larger than 5 MB locally", async () => {
    const user = userEvent.setup();
    const { container } = render(
      <ImageUpload purpose="CATEGORY_IMAGE" value={null} onChange={() => {}} label="Category image" />,
    );
    const input = container.querySelector('input[type="file"]') as HTMLInputElement;
    const large = new File(["x"], "large.png", { type: "image/png" });
    Object.defineProperty(large, "size", { value: 5 * 1024 * 1024 + 1 });

    await user.upload(input, large);

    expect(await screen.findByRole("alert")).toHaveTextContent("Image must be 5 MB or smaller.");
  });

  it("previews an uploaded asset and lets the user remove it before saving", async () => {
    const changes: Array<UploadedAsset | null> = [];
    render(
      <ImageUpload
        purpose="CATEGORY_IMAGE"
        value={uploaded}
        onChange={(asset) => changes.push(asset)}
        label="Category image"
      />,
    );

    expect(screen.getByText(/Image uploaded \(sample\.jpg\)\. Save your changes to apply it\./)).toBeInTheDocument();
    expect(screen.getByRole("img", { name: "Uploaded image: sample.jpg" })).toHaveAttribute("src", uploaded.url);

    const user = userEvent.setup();
    await user.click(screen.getByRole("button", { name: "Remove uploaded image" }));
    expect(changes).toEqual([null]);
  });
});
