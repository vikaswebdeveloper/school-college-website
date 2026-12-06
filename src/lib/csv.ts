export const CSV_MAX_CHARS = 100_000;
export const CSV_MAX_ROWS = 500;

export type CsvResult = { rows: { line: number; values: Record<string, string> }[] } | { error: string };

/**
 * Deliberately strict CSV reader for pasted text.
 * - exact header row required (any order is NOT accepted: keeps imports unambiguous)
 * - no quoted fields (values must not contain commas), so there is no quoting ambiguity
 * - bounded size and row count
 * - control characters rejected
 */
export function parseCsv(text: string, headers: readonly string[], maxRows = CSV_MAX_ROWS): CsvResult {
  if (text.length > CSV_MAX_CHARS) return { error: `Too much data (limit ${CSV_MAX_CHARS} characters).` };
  if (/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/.test(text)) return { error: "The data contains invalid control characters." };
  if (text.includes('"')) return { error: 'Quoted values are not supported. Remove any " characters and avoid commas inside values.' };

  const lines = text.split(/\r?\n/);
  const first = lines.findIndex((l) => l.trim() !== "");
  if (first === -1) return { error: "Paste the CSV data first." };

  const got = (lines.at(first) ?? "").split(",").map((h) => h.trim().toLowerCase());
  const want = headers.map((h) => h.toLowerCase());
  if (got.length !== want.length || got.some((h, i) => h !== want.at(i))) {
    return { error: `The first line must be exactly: ${headers.join(",")}` };
  }

  const rows: { line: number; values: Record<string, string> }[] = [];
  for (let i = first + 1; i < lines.length; i++) {
    const raw = lines.at(i) ?? "";
    if (raw.trim() === "") continue;
    const cells = raw.split(",").map((c) => c.trim());
    if (cells.length !== headers.length) return { error: `Line ${i + 1}: expected ${headers.length} columns but found ${cells.length}.` };
    if (rows.length >= maxRows) return { error: `Too many rows (limit ${maxRows} per import).` };
    rows.push({ line: i + 1, values: Object.fromEntries(headers.map((h, j) => [h, cells.at(j) ?? ""])) });
  }
  if (rows.length === 0) return { error: "No data rows found under the header." };
  return { rows };
}
