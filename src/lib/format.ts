/** True once the date has passed. Kept out of components so render stays pure. */
export const isPast = (d: Date) => d.getTime() < Date.now();

export const fmtDateTime = (d: Date) => d.toISOString().slice(0, 16).replace("T", " ") + " UTC";

export const fmtDate = (d: Date) =>
  d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

export const CODE_RE = /^[A-Za-z0-9-]{1,12}$/;
