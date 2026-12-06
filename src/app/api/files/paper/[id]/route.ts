import { NextResponse, type NextRequest } from "next/server";
import { db } from "@/lib/db";
import { getSession } from "@/lib/auth/session";
import { createRateLimiter } from "@/lib/security";
import { signedDownload } from "@/lib/storage";

const limiter = createRateLimiter(30, 10 * 60 * 1000); // 30 downloads / 10 min / user
const ID_RE = /^[a-z0-9]{10,40}$/i;

// Signed-in users only. The bucket is private; we hand out a 60 second link.
export async function GET(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const s = await getSession();
  if (!s) return NextResponse.redirect(new URL("/login", req.url), 302);
  if (!limiter(s.user.id).ok) return new NextResponse("Too many downloads. Try again later.", { status: 429, headers: { "Retry-After": "600" } });

  const { id } = await ctx.params;
  if (!ID_RE.test(id)) return new NextResponse("Not found", { status: 404 });
  const paper = await db.questionPaper.findUnique({
    where: { id },
    select: { fileKey: true, year: true, exam: true, subject: { select: { code: true } } },
  });
  if (!paper?.fileKey) return new NextResponse("Not found", { status: 404 });

  const name = `${paper.subject.code}-${paper.year}-${paper.exam.split(" ")[0]}.pdf`;
  const url = await signedDownload(paper.fileKey, name, 60);
  return NextResponse.redirect(url, { status: 302, headers: { "Cache-Control": "no-store" } });
}
