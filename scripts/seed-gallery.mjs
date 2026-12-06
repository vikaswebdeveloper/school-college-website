// Adds the three placeholder photos to the gallery (demo only). Refuses in production
// and does nothing if the gallery already has photos.
import { createRequire } from "node:module";
import { readFile } from "node:fs/promises";
import { randomUUID } from "node:crypto";

const require = createRequire(import.meta.url);
require("dotenv").config({ path: ".env.local", quiet: true });
const { Client } = require("pg");
const sharp = require("sharp");
const { S3Client, PutObjectCommand } = require("@aws-sdk/client-s3");

if (process.env.NODE_ENV === "production" || /^https:\/\/(?!localhost)/.test(process.env.APP_URL ?? "")) {
  console.error("Refusing to seed: this looks like a production environment.");
  process.exit(1);
}
const e = process.env;
const s3 = new S3Client({
  region: e.B2_REGION, endpoint: e.B2_ENDPOINT, forcePathStyle: true,
  credentials: { accessKeyId: e.B2_KEY_ID, secretAccessKey: e.B2_APPLICATION_KEY },
  requestChecksumCalculation: "WHEN_REQUIRED", responseChecksumValidation: "WHEN_REQUIRED",
});
const photos = [
  ["campus-brick.webp", "Red brick academic block at sunset"],
  ["library.webp", "A quiet corner of the library"],
  ["atrium.webp", "The glass-roofed central atrium"],
];

const c = new Client({ connectionString: e.DATABASE_URL });
await c.connect();
try {
  const { rows } = await c.query(`select count(*)::int n from "GalleryImage"`);
  if (rows[0].n > 0) { console.log("Gallery already has photos. Nothing to do."); process.exit(0); }
  for (const [file, title] of photos) {
    const bytes = await readFile(new URL(`../public/images/${file}`, import.meta.url));
    const full = await sharp(bytes).rotate().resize({ width: 1600, height: 1600, fit: "inside", withoutEnlargement: true }).webp({ quality: 78 }).toBuffer({ resolveWithObject: true });
    const thumb = await sharp(bytes).rotate().resize({ width: 480, height: 480, fit: "inside", withoutEnlargement: true }).webp({ quality: 72 }).toBuffer();
    const id = randomUUID().replace(/-/g, "").slice(0, 25);
    for (const [key, body] of [[`gallery/${id}.webp`, full.data], [`gallery/${id}-t.webp`, thumb]]) {
      await s3.send(new PutObjectCommand({ Bucket: e.B2_BUCKET, Key: key, Body: body, ContentType: "image/webp" }));
    }
    await c.query(`insert into "GalleryImage"(id,title,width,height) values ($1,$2,$3,$4)`, [id, title, full.info.width, full.info.height]);
    console.log("Added:", title);
  }
} finally {
  await c.end();
}
