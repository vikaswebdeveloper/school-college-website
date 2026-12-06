import { describe, expect, it } from "vitest";
import { MAX_PDF_BYTES, paperKey, validatePdf } from "@/lib/files";

const enc = (s: string) => new TextEncoder().encode(s);
const pdf = (body = "") => enc(`%PDF-1.4\n1 0 obj\n<< /Type /Catalog >>\nendobj\n${body}\n%%EOF`);

describe("validatePdf", () => {
  it("accepts a plain PDF", () => expect(validatePdf(pdf()).ok).toBe(true));
  it("rejects empty files", () => expect(validatePdf(new Uint8Array()).ok).toBe(false));
  it("rejects files that are not PDFs even if named .pdf", () => {
    expect(validatePdf(enc("<html><script>alert(1)</script></html>")).ok).toBe(false);
    expect(validatePdf(enc("MZ\x90\x00 executable")).ok).toBe(false);
  });
  it("rejects oversized files", () => {
    const big = new Uint8Array(MAX_PDF_BYTES + 1);
    big.set(enc("%PDF-1.4"));
    expect(validatePdf(big).ok).toBe(false);
  });
  it("rejects PDFs with scripts or auto actions", () => {
    for (const bad of ["/JavaScript (app.alert(1))", "/JS (x)", "/OpenAction 5 0 R", "/Launch", "/AA << >>", "/EmbeddedFile"]) {
      expect(validatePdf(pdf(bad)).ok, bad).toBe(false);
    }
  });
  it("does not reject similar but harmless names", () => {
    expect(validatePdf(pdf("/JSONData /Another")).ok).toBe(true);
  });
});

describe("paperKey", () => {
  it("builds keys from server ids only", () => {
    expect(paperKey("abc", "def")).toBe("papers/abc/def.pdf");
  });
});
