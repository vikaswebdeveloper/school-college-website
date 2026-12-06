import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { galleryKey } from "@/lib/images";
import { getObjectStream } from "@/lib/storage";

const ID_RE = /^[a-z0-9]{10,40}$/i;

// Public gallery photos. The bucket stays private; this route reads the file and streams it.
// An id never changes its content, so the response can be cached for a year.
export async function GET(_req: Request, ctx: { params: Promise<{ id: string; size: string }> }) {
  const { id, size } = await ctx.params;
  if (!ID_RE.test(id) || (size !== "full" && size !== "thumb")) return new NextResponse("Not found", { status: 404 });
  const row = await db.galleryImage.findUnique({ where: { id }, select: { id: true } });
  if (!row) return new NextResponse("Not found", { status: 404 });
  const obj = await getObjectStream(galleryKey(id, size));
  if (!obj) return new NextResponse("Not found", { status: 404 });
  return new NextResponse(obj.stream, {
    headers: {
      "Content-Type": "image/webp",
      "Cache-Control": "public, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": "default-src 'none'; sandbox",
      ...(obj.length ? { "Content-Length": String(obj.length) } : {}),
    },
  });
}
