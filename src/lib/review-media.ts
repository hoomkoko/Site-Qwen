import { mkdir, writeFile } from "fs/promises";
import { randomBytes } from "crypto";
import { join } from "path";
import sharp from "sharp";

const REVIEW_UPLOAD_DIR = join(process.cwd(), "public", "uploads", "reviews");
const DATA_URL_REGEX = /^data:(image\/[a-z0-9.+-]+);base64,(.+)$/i;
const ALLOWED_MIME_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/avif",
  "image/gif",
]);

export async function persistReviewPhotos(inputs: string[]) {
  const uniqueInputs = Array.from(new Set(inputs.filter(Boolean))).slice(0, 3);
  if (!uniqueInputs.length) return [];

  await mkdir(REVIEW_UPLOAD_DIR, { recursive: true });

  const uploadedUrls = await Promise.all(
    uniqueInputs.map(async (input) => {
      if (input.startsWith("/uploads/")) return input;

      const match = DATA_URL_REGEX.exec(input);
      if (!match) {
        throw new Error("Unsupported review photo format");
      }

      const mimeType = match[1].toLowerCase();
      if (!ALLOWED_MIME_TYPES.has(mimeType)) {
        throw new Error("Unsupported review photo type");
      }

      const buffer = Buffer.from(match[2], "base64");
      const filename = `${randomBytes(16).toString("hex")}.webp`;
      const outputPath = join(REVIEW_UPLOAD_DIR, filename);
      const optimized = await sharp(buffer)
        .resize(1600, 1600, { fit: "inside", withoutEnlargement: true })
        .webp({ quality: 82 })
        .toBuffer();

      await writeFile(outputPath, optimized);
      return `/uploads/reviews/${filename}`;
    })
  );

  return uploadedUrls;
}
