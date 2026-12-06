import { hash, verify } from "@node-rs/argon2";

// @node-rs/argon2 defaults to Argon2id with OWASP-recommended parameters.
export const hashPassword = (password: string) => hash(password);

export async function verifyPassword(stored: string, password: string): Promise<boolean> {
  try {
    return await verify(stored, password);
  } catch {
    return false;
  }
}

let dummy: Promise<string> | undefined;
/** Burn equal CPU time when the user does not exist, so timing doesn't reveal accounts. */
export async function fakeVerify(password: string) {
  dummy ??= hashPassword("not-a-real-password");
  await verifyPassword(await dummy, password);
}
