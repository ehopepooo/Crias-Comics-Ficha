import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireCharacterAccess } from "@/lib/auth-server";

const createResistanceSchema = z.object({
  damageType: z
    .string()
    .trim()
    .min(1, "Informe o tipo de dano.")
    .max(50),
  value: z.coerce.number().int().min(0).max(9999).default(0),
  iconKey: z.string().trim().min(1).max(32).default("shield"),
});

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const auth = await requireCharacterAccess(id);
  if (auth.error) return auth.error;

  try {
    const body = await request.json();
    const parsed = createResistanceSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Dados inválidos." },
        { status: 400 }
      );
    }

    const last = await prisma.resistance.findFirst({
      where: { characterId: id },
      orderBy: { order: "desc" },
      select: { order: true },
    });

    const [resistance, updatedChar] = await prisma.$transaction([
      prisma.resistance.create({
        data: {
          characterId: id,
          ...parsed.data,
          order: (last?.order ?? -1) + 1,
        },
      }),
      prisma.character.update({
        where: { id },
        data: { updatedAt: new Date() },
        select: { updatedAt: true },
      }),
    ]);

    return NextResponse.json(
      {
        resistance: {
          ...resistance,
          createdAt: resistance.createdAt.toISOString(),
        },
        updatedAt: updatedChar.updatedAt.toISOString(),
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Erro ao criar resistência:", error);
    return NextResponse.json(
      { error: "Erro ao adicionar resistência." },
      { status: 500 }
    );
  }
}
