import sharp from "sharp";

export const MAX_IMAGE_BYTES = 6 * 1024 * 1024;
const MAX_PIXELS = 40_000_000; // refuse decompression bombs

/** Identify by magic bytes. The browser's file name and type are never trusted. */
export function sniffImage(b: Uint8Array): "jpeg" | "png" | "webp" | null {
  if (b.length > 12 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "jpeg";
  if (b.length > 12 && [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a].every((v, i) => b[i] === v)) return "png";
  const ascii = (from: number, len: number) => String.fromCharCode(...b.slice(from, from + len));
  if (b.length > 12 && ascii(0, 4) === "RIFF" && ascii(8, 4) === "WEBP") return "webp";
  return null;
}

/**
 * Re-encode the upload. This drops EXIF (including GPS), embedded scripts and odd chunks,
 * so only plain pixels are ever stored and served.
 */
export async function processGalleryImage(bytes: Uint8Array) {
  if (bytes.length > MAX_IMAGE_BYTES) throw new Error("The image is larger than 6 MB.");
  if (!sniffImage(bytes)) throw new Error("Only JPEG, PNG or WebP images are accepted.");
  const src = () => sharp(bytes, { limitInputPixels: MAX_PIXELS, failOn: "error" }).rotate();
  const full = await src().resize({ width: 1600, height: 1600, fit: "inside", withoutEnlargement: true }).webp({ quality: 78 }).toBuffer({ resolveWithObject: true });
  const thumb = await src().resize({ width: 480, height: 480, fit: "inside", withoutEnlargement: true }).webp({ quality: 72 }).toBuffer();
  return { full: full.data, thumb, width: full.info.width, height: full.info.height };
}

export const galleryKey = (id: string, size: "full" | "thumb") => (size === "full" ? `gallery/${id}.webp` : `gallery/${id}-t.webp`);
