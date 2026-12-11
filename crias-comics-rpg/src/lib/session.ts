import { SignJWT, jwtVerify } from "jose";
import type { UserRoleKey } from "@/types/rpg";

export const SESSION_COOKIE_NAME = "crias_comics_session";
export const SESSION_MAX_AGE = 60 * 60 * 24 * 14; // 14 dias

export interface SessionPayload {
  userId: string;
  username: string;
  email: string | null;
  role: UserRoleKey;
  characterId: string | null;
}

function getAuthSecretBytes(): Uint8Array {
  const secret =
    process.env.AUTH_SECRET ||
    "crias-comics-dev-secret-troque-em-producao-vercel-2026";
  return new TextEncoder().encode(secret);
}

export async function signSessionToken(
  payload: SessionPayload
): Promise<string> {
  return new SignJWT({
    userId: payload.userId,
    username: payload.username,
    email: payload.email,
    role: payload.role,
    characterId: payload.characterId,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${SESSION_MAX_AGE}s`)
    .sign(getAuthSecretBytes());
}

export async function verifySessionToken(
  token: string
): Promise<SessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getAuthSecretBytes());
    if (
      typeof payload.userId !== "string" ||
      typeof payload.username !== "string" ||
      (payload.role !== "PLAYER" && payload.role !== "GM")
    ) {
      return null;
    }

    return {
      userId: payload.userId,
      username: payload.username,
      email: typeof payload.email === "string" ? payload.email : null,
      role: payload.role,
      characterId:
        typeof payload.characterId === "string" ? payload.characterId : null,
    };
  } catch {
    return null;
  }
}

export function getSessionCookieOptions() {
  return {
    name: SESSION_COOKIE_NAME,
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_MAX_AGE,
  };
}
