"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { audit, requireRole } from "@/lib/auth/session";
import { galleryKey, MAX_IMAGE_BYTES, processGalleryImage } from "@/lib/images";
import { parseForm } from "@/lib/form";
import { createRateLimiter } from "@/lib/security";
import { deleteObject, putObject } from "@/lib/storage";

export type FormState = { error?: string; ok?: string };

const limiter = createRateLimiter(30, 10 * 60 * 1000); // 30 uploads / 10 min / admin
const titleSchema = z.object({ title: z.string().trim().min(2, "Add a short title").max(100) });

const refresh = () => { revalidatePath("/campus/gallery"); revalidatePath("/dashboard/admin/gallery"); };

export async function uploadGalleryAction(_: FormState, fd: FormData): Promise<FormState> {
  const admin = await requireRole("ADMIN");
  if (!limiter(admin.id).ok) return { error: "Too many uploads. Please wait a few minutes." };
  const p = parseForm(titleSchema, fd);
  if ("error" in p) return p;
  const file = fd.get("file");
  if (!(file instanceof File) || file.size === 0) return { error: "Choose an image." };
  if (file.size > MAX_IMAGE_BYTES) return { error: "The image is larger than 6 MB." };

  let out;
  try {
    out = await processGalleryImage(new Uint8Array(await file.arrayBuffer()));
  } catch (e) {
    return { error: e instanceof Error && /accepted|larger/.test(e.message) ? e.message : "That image could not be read." };
  }
  const row = await db.galleryImage.create({ data: { title: p.data.title, width: out.width, height: out.height }, select: { id: true } });
  try {
    await putObject(galleryKey(row.id, "full"), out.full, "image/webp");
    await putObject(galleryKey(row.id, "thumb"), out.thumb, "image/webp");
  } catch {
    await db.galleryImage.delete({ where: { id: row.id } });
    return { error: "Could not store the image. Please try again." };
  }
  await audit("gallery.upload", admin.id, { id: row.id });
  refresh();
  return { ok: "Photo added to the gallery." };
}

export async function deleteGalleryAction(fd: FormData) {
  const admin = await requireRole("ADMIN");
  const p = parseForm(z.object({ id: z.string().min(10).max(40) }), fd);
  if ("error" in p) return;
  const row = await db.galleryImage.findUnique({ where: { id: p.data.id }, select: { id: true } });
  if (!row) return;
  await db.galleryImage.delete({ where: { id: row.id } });
  await deleteObject(galleryKey(row.id, "full")).catch(() => {});
  await deleteObject(galleryKey(row.id, "thumb")).catch(() => {});
  await audit("gallery.delete", admin.id, { id: row.id });
  refresh();
}
