import { createHmac, randomBytes } from "node:crypto";
import { env } from "@/lib/env";

/** 256-bit random token, URL-safe. */
export const newToken = () => randomBytes(32).toString("base64url");

/** Keyed hash: database leaks alone cannot be used to forge tokens. */
export const hashToken = (token: string) =>
  createHmac("sha256", env().SESSION_SECRET).update(token).digest("hex");
