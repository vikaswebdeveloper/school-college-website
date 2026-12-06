// Create a staff/admin account (self-registration only ever makes students).
// Usage (PowerShell):
//   $env:NEW_EMAIL="a@b.edu"; $env:NEW_NAME="Admin"; $env:NEW_ROLE="ADMIN"; $env:NEW_PASSWORD="<12+ chars>"
//   node scripts/create-user.mjs
// Passing the password via env keeps it out of shell history and argv.
import { config } from "dotenv";
import { hash } from "@node-rs/argon2";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client.ts";

config({ path: ".env.local" });

const { NEW_EMAIL, NEW_NAME, NEW_ROLE = "ADMIN", NEW_PASSWORD } = process.env;
const roles = ["ADMIN", "FACULTY", "PARENT", "STUDENT"];
if (!NEW_EMAIL || !NEW_NAME || !NEW_PASSWORD) throw new Error("NEW_EMAIL, NEW_NAME and NEW_PASSWORD are required");
if (!roles.includes(NEW_ROLE)) throw new Error(`NEW_ROLE must be one of ${roles.join(", ")}`);
if (NEW_PASSWORD.length < 12) throw new Error("Password must be at least 12 characters");

const db = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }) });
const email = NEW_EMAIL.trim().toLowerCase();
const user = await db.user.create({
  data: {
    email,
    name: NEW_NAME.trim(),
    role: NEW_ROLE,
    passwordHash: await hash(NEW_PASSWORD),
    emailVerifiedAt: new Date(),
  },
});
await db.auditLog.create({ data: { action: "user.created.cli", userId: user.id, meta: { role: NEW_ROLE } } });
console.log(`Created ${NEW_ROLE} account for ${email}`);
await db.$disconnect();
