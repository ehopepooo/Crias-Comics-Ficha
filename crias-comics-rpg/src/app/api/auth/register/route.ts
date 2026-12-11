import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import {
  getSessionCookieOptions,
  signSessionToken,
} from "@/lib/session";
import {
  getConfiguredGmEmail,
  isAuthorizedGmEmail,
} from "@/lib/auth-server";
import { OFFICIAL_SKILLS } from "@/lib/rpg-rules";

const registerSchema = z.object({
  username: z
    .string()
    .trim()
    .min(3, "O nome de usuário deve ter pelo menos 3 caracteres.")
    .max(32, "O nome de usuário deve ter no máximo 32 caracteres.")
    .regex(
      /^[a-zA-Z0-9._-]+$/,
      "Use apenas letras, números, ponto, traço ou sublinhado no usuário."
    ),
  password: z
    .string()
    .min(6, "A senha deve ter pelo menos 6 caracteres.")
    .max(72),
  heroName: z.string().trim().max(80).optional(),
  gmEmail: z.string().trim().email("E-mail inválido.").optional().or(z.literal("")),
});

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const parsed = registerSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Dados inválidos." },
        { status: 400 }
      );
    }

    const usernameNormalized = parsed.data.username.toLowerCase();
    const submittedEmail = parsed.data.gmEmail
      ? parsed.data.gmEmail.trim().toLowerCase()
      : null;

    // Verificar se o e-mail informado corresponde ao GM_EMAIL autorizado
    let isGm = false;
    if (submittedEmail) {
      const configuredGm = getConfiguredGmEmail();
      if (!configuredGm || !isAuthorizedGmEmail(submittedEmail)) {
        return NextResponse.json(
          {
            error:
              "O e-mail informado não corresponde ao e-mail autorizado do Mestre (GM_EMAIL).",
          },
          { status: 403 }
        );
      }
      isGm = true;
    }

    const existing = await prisma.user.findFirst({
      where: {
        OR: [
          { username: { equals: usernameNormalized, mode: "insensitive" } },
          ...(submittedEmail
            ? [{ email: { equals: submittedEmail, mode: "insensitive" as const } }]
            : []),
        ],
      },
      select: { id: true },
    });

    if (existing) {
      return NextResponse.json(
        { error: "Este nome de usuário ou e-mail já está cadastrado." },
        { status: 409 }
      );
    }

    const passwordHash = await bcrypt.hash(parsed.data.password, 10);

    // Regra 1-para-1: jogador já nasce com exatamente uma ficha e as 22 perícias oficiais
    const user = await prisma.user.create({
      data: {
        username: usernameNormalized,
        email: submittedEmail,
        passwordHash,
        role: isGm ? "GM" : "PLAYER",
        ...(!isGm
          ? {
              character: {
                create: {
                  name: parsed.data.heroName?.trim() || parsed.data.username,
                  skills: {
                    create: OFFICIAL_SKILLS.map((s) => ({
                      name: s.name,
                      attribute: s.attribute,
                      training: "DESTREINADO",
                      bonus: 0,
                    })),
                  },
                },
              },
            }
          : {}),
      },
      include: {
        character: { select: { id: true } },
      },
    });

    const characterId = user.character?.id ?? null;
    const role = isGm ? "GM" : "PLAYER";

    const token = await signSessionToken({
      userId: user.id,
      username: user.username,
      email: user.email,
      role,
      characterId,
    });

    const redirectTo =
      role === "GM"
        ? "/gm"
        : characterId
          ? `/personagem/${characterId}`
          : "/";

    const response = NextResponse.json(
      {
        user: {
          id: user.id,
          username: user.username,
          email: user.email,
          role,
          characterId,
        },
        redirectTo,
      },
      { status: 201 }
    );

    response.cookies.set(
      getSessionCookieOptions().name,
      token,
      getSessionCookieOptions()
    );
    return response;
  } catch (error) {
    console.error("Erro no cadastro:", error);
    return NextResponse.json(
      { error: "Erro interno ao criar conta." },
      { status: 500 }
    );
  }
}
