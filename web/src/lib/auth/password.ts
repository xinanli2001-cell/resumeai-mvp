import bcrypt from "bcryptjs";

const LEGACY_DEMO_PASSWORDS = new Set(["ChangeMe123!", "Student123!"]);
const LEGACY_DEMO_EMAILS = new Set(["admin@example.com", "student@example.com"]);

export async function hashPassword(password: string) {
  return bcrypt.hash(password, 12);
}

export async function verifyPassword(password: string, hash: string) {
  return bcrypt.compare(password, hash);
}

export function isLegacyDemoPassword(password: string) {
  return LEGACY_DEMO_PASSWORDS.has(password);
}

export function isLegacyDemoEmail(email: string) {
  return LEGACY_DEMO_EMAILS.has(email.toLowerCase());
}
