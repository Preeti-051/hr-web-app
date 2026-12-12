import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";

export type UserRole = "SUPER_ADMIN" | "HR_MANAGER" | "DEPT_MANAGER" | "EMPLOYEE";

export interface SessionPayload {
  userId: string;
  employeeId: string | null;
  email: string;
  role: UserRole;
  name: string;
}

export const SESSION_COOKIE_NAME = "vellum_session";

function getSecret(): Uint8Array {
  const secret = process.env.SESSION_SECRET || "vellum-hr-dev-session-secret-change-in-production-32chars";
  return new TextEncoder().encode(secret);
}

export async function signSessionToken(payload: SessionPayload): Promise<string> {
  return new SignJWT({ ...payload })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(getSecret());
}

export async function verifySessionToken(token: string): Promise<SessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getSecret());
    return {
      userId: String(payload.userId),
      employeeId: payload.employeeId ? String(payload.employeeId) : null,
      email: String(payload.email),
      role: payload.role as UserRole,
      name: String(payload.name),
    };
  } catch {
    return null;
  }
}

export async function getSession(): Promise<SessionPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;
  return verifySessionToken(token);
}

export function isHR(role: UserRole): boolean {
  return role === "SUPER_ADMIN" || role === "HR_MANAGER";
}

export function isManagerOrHR(role: UserRole): boolean {
  return role === "SUPER_ADMIN" || role === "HR_MANAGER" || role === "DEPT_MANAGER";
}
