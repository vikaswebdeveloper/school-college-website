import "server-only";
import { randomUUID } from "node:crypto";
import { DeleteObjectCommand, GetObjectCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { z } from "zod";

const schema = z.object({
  B2_ENDPOINT: z.string().url().startsWith("https://"),
  B2_REGION: z.string().min(2),
  B2_BUCKET: z.string().min(3),
  B2_KEY_ID: z.string().min(8),
  B2_APPLICATION_KEY: z.string().min(16),
});

let client: { s3: S3Client; bucket: string } | undefined;

function get() {
  if (!client) {
    const r = schema.safeParse(process.env);
    if (!r.success) throw new Error(`File storage is not configured: ${r.error.issues.map((i) => i.path.join(".")).join(", ")}`);
    const e = r.data;
    client = {
      bucket: e.B2_BUCKET,
      s3: new S3Client({
        region: e.B2_REGION,
        endpoint: e.B2_ENDPOINT,
        forcePathStyle: true,
        credentials: { accessKeyId: e.B2_KEY_ID, secretAccessKey: e.B2_APPLICATION_KEY },
        // B2 does not support the newer default checksums.
        requestChecksumCalculation: "WHEN_REQUIRED",
        responseChecksumValidation: "WHEN_REQUIRED",
      }),
    };
  }
  return client;
}

export const newObjectId = () => randomUUID();

/** Store a validated PDF in the private bucket. */
export async function putPdf(key: string, body: Uint8Array) {
  const { s3, bucket } = get();
  await s3.send(new PutObjectCommand({ Bucket: bucket, Key: key, Body: body, ContentType: "application/pdf", ContentDisposition: "attachment" }));
}

/** Store a processed object (for example a re-encoded image) in the private bucket. */
export async function putObject(key: string, body: Uint8Array, contentType: string) {
  const { s3, bucket } = get();
  await s3.send(new PutObjectCommand({ Bucket: bucket, Key: key, Body: body, ContentType: contentType }));
}

/** Read an object as a web stream, or null if it does not exist. */
export async function getObjectStream(key: string) {
  const { s3, bucket } = get();
  try {
    const r = await s3.send(new GetObjectCommand({ Bucket: bucket, Key: key }));
    return r.Body ? { stream: r.Body.transformToWebStream(), length: r.ContentLength } : null;
  } catch (e) {
    if (e instanceof Error && (e.name === "NoSuchKey" || e.name === "NotFound")) return null;
    throw e;
  }
}

export async function deleteObject(key: string) {
  const { s3, bucket } = get();
  await s3.send(new DeleteObjectCommand({ Bucket: bucket, Key: key }));
}

/** Short-lived download link. The bucket stays private. */
export async function signedDownload(key: string, filename: string, seconds = 60) {
  const { s3, bucket } = get();
  const safe = filename.replace(/[^A-Za-z0-9._-]/g, "_");
  return getSignedUrl(
    s3,
    new GetObjectCommand({
      Bucket: bucket,
      Key: key,
      ResponseContentType: "application/pdf",
      ResponseContentDisposition: `attachment; filename="${safe}"`,
    }),
    { expiresIn: seconds },
  );
}
