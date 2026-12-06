import { validateSessionSecret } from "../config/env";
import { SignJWT, jwtVerify } from "jose";

export type SessionRole = "USER" | "ADMIN";
export type SessionPayload = { userId: string; role: SessionRole };

const SESSION_COOKIE = "resume_session";
const SESSION_VERSION = 2;

function secretKey() {
  const secret = process.env.SESSION_SECRET ?? "";
  validateSessionSecret(secret);
  return new TextEncoder().encode(secret);
}

export function sessionCookieName() {
  return SESSION_COOKIE;
}

export async function signSessionValue(payload: SessionPayload) {
  return new SignJWT({ ...payload, sessionVersion: SESSION_VERSION })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(secretKey());
}

export async function verifySessionValue(value: string): Promise<SessionPayload> {
  const result = await jwtVerify(value, secretKey());
  const userId = result.payload.userId;
  const role = result.payload.role;
  const sessionVersion = result.payload.sessionVersion;

  if (
    typeof userId !== "string" ||
    (role !== "USER" && role !== "ADMIN") ||
    sessionVersion !== SESSION_VERSION
  ) {
    throw new Error("Invalid session payload");
  }

  return { userId, role };
}
