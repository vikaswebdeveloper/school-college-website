"use server";

import { audit, requireRole } from "@/lib/auth/session";
import { importResults } from "@/lib/results-import";

export type FormState = { error?: string; ok?: string };

export async function importResultsAction(_: FormState, fd: FormData): Promise<FormState> {
  const me = await requireRole("ADMIN", "FACULTY");
  const r = await importResults(String(fd.get("csv") ?? ""), { id: me.id, role: me.role === "ADMIN" ? "ADMIN" : "FACULTY" });
  if (r.ok) await audit("results.import", me.id);
  return r;
}
