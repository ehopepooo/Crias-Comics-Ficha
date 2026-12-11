import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import {
  getSessionCookieOptions,
  signSessionToken,
} from "@/lib/session";
import { resolveEffectiveRole } from "@/lib/auth-server";
import { OFFICIAL_SKILLS } from "@/lib/rpg-rules";

const loginSchema = z.object({
  identifier: z
    .string()
    .trim()
    .min(1, "Informe seu usuário ou e-mail do Mestre."),
  password: z.string().min(1, "Informe sua senha."),
});

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const parsed = loginSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Credenciais inválidas." },
        { status: 400 }
      );
    }

    const identifierLower = parsed.data.identifier.toLowerCase();

    const user = await prisma.user.findFirst({
      where: {
        OR: [
          { username: { equals: identifierLower, mode: "insensitive" } },
          { email: { equals: identifierLower, mode: "insensitive" } },
        ],
      },
      include: {
        character: { select: { id: true } },
      },
    });

    if (!user) {
      return NextResponse.json(
        { error: "Usuário ou senha incorretos." },
        { status: 401 }
      );
    }

    const validPassword = await bcrypt.compare(
      parsed.data.password,
      user.passwordHash
    );
    if (!validPassword) {
      return NextResponse.json(
        { error: "Usuário ou senha incorretos." },
        { status: 401 }
      );
    }

    const effectiveRole = resolveEffectiveRole({
      role: user.role,
      email: user.email,
    });

    // Garantir regra 1-para-1 para jogadores caso ainda não possuam ficha
    let characterId = user.character?.id ?? null;
    if (effectiveRole === "PLAYER" && !characterId) {
      const created = await prisma.character.create({
        data: {
          userId: user.id,
          name: user.username,
          skills: {
            create: OFFICIAL_SKILLS.map((s) => ({
              name: s.name,
              attribute: s.attribute,
              training: "DESTREINADO",
              bonus: 0,
            })),
          },
        },
        select: { id: true },
      });
      characterId = created.id;
    }

    const token = await signSessionToken({
      userId: user.id,
      username: user.username,
      email: user.email,
      role: effectiveRole,
      characterId,
    });

    const redirectTo =
      effectiveRole === "GM"
        ? "/gm"
        : characterId
          ? `/personagem/${characterId}`
          : "/";

    const response = NextResponse.json({
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
        role: effectiveRole,
        characterId,
      },
      redirectTo,
    });

    response.cookies.set(getSessionCookieOptions().name, token, getSessionCookieOptions());
    return response;
  } catch (error) {
    console.error("Erro no login:", error);
    return NextResponse.json(
      { error: "Erro interno ao realizar login." },
      { status: 500 }
    );
  }
}
