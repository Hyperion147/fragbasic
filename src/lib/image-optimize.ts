import crypto from "node:crypto";
import sharp from "sharp";

/**
 * Normalizes uploads before they hit storage: auto-orient, cap the long edge
 * at 2000px while preserving proportions, and convert to WebP.
 */
export async function optimizeImageBuffer(input: Buffer) {
  const image = sharp(input, { limitInputPixels: 40_000_000, failOn: "error" });
  const metadata = await image.metadata();
  if (!metadata.format || !["jpeg", "png", "webp", "heif"].includes(metadata.format)) {
    throw new Error("Unsupported image contents");
  }
  const { data: buffer, info } = await image
    .rotate()
    .resize({ width: 2000, height: 2000, fit: "inside", withoutEnlargement: true })
    .webp({ quality: 84 })
    .toBuffer({ resolveWithObject: true });
  const sha256 = crypto.createHash("sha256").update(buffer).digest("hex");
  return {
    buffer,
    mimeType: "image/webp",
    extension: "webp",
    width: info.width,
    height: info.height,
    sha256,
  };
}
