import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  SESSION_COOKIE_NAME,
  verifySessionToken,
  type SessionPayload,
} from "@/lib/session";
import type { UserRoleKey } from "@/types/rpg";

export function getConfiguredGmEmail(): string | null {
  const raw = process.env.GM_EMAIL?.trim().toLowerCase();
  return raw && raw.length > 0 ? raw : null;
}

export function isAuthorizedGmEmail(email: string | null | undefined): boolean {
  const gmEmail = getConfiguredGmEmail();
  if (!gmEmail || !email) return false;
  return email.trim().toLowerCase() === gmEmail;
}

export function resolveEffectiveRole(user: {
  role: UserRoleKey;
  email: string | null;
}): UserRoleKey {
  const gmEmail = getConfiguredGmEmail();
  if (gmEmail) {
    return isAuthorizedGmEmail(user.email) ? "GM" : "PLAYER";
  }
  return user.role;
}

export async function getSession(): Promise<SessionPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;
  return verifySessionToken(token);
}

export interface AuthenticatedUser {
  id: string;
  username: string;
  email: string | null;
  role: UserRoleKey;
  characterId: string | null;
}

export async function getAuthenticatedUser(): Promise<AuthenticatedUser | null> {
  const session = await getSession();
  if (!session) return null;

  const user = await prisma.user.findUnique({
    where: { id: session.userId },
    select: {
      id: true,
      username: true,
      email: true,
      role: true,
      character: { select: { id: true } },
    },
  });

  if (!user) return null;

  const effectiveRole = resolveEffectiveRole({
    role: user.role,
    email: user.email,
  });

  return {
    id: user.id,
    username: user.username,
    email: user.email,
    role: effectiveRole,
    characterId: user.character?.id ?? null,
  };
}

export async function requireGm() {
  const user = await getAuthenticatedUser();
  if (!user) {
    return {
      error: NextResponse.json(
        { error: "Não autenticado." },
        { status: 401 }
      ),
      user: null,
    };
  }
  if (user.role !== "GM") {
    return {
      error: NextResponse.json(
        { error: "Acesso restrito ao Mestre (GM)." },
        { status: 403 }
      ),
      user: null,
    };
  }
  return { error: null, user };
}

export async function requireCharacterAccess(characterId: string) {
  const user = await getAuthenticatedUser();
  if (!user) {
    return {
      error: NextResponse.json(
        { error: "Não autenticado." },
        { status: 401 }
      ),
      user: null,
      character: null,
    };
  }

  const character = await prisma.character.findUnique({
    where: { id: characterId },
    select: { id: true, userId: true },
  });

  if (!character) {
    return {
      error: NextResponse.json(
        { error: "Ficha não encontrada." },
        { status: 404 }
      ),
      user: null,
      character: null,
    };
  }

  // Regra estrita de segurança: jogador só pode acessar e editar a própria ficha
  if (user.role !== "GM" && character.userId !== user.id) {
    return {
      error: NextResponse.json(
        { error: "Acesso negado. Você só pode acessar a sua própria ficha." },
        { status: 403 }
      ),
      user: null,
      character: null,
    };
  }

  return { error: null, user, character };
}
