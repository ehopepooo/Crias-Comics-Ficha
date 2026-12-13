import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireCharacterAccess } from "@/lib/auth-server";
import { photoUrlSchema } from "@/lib/validation";

const updateAbilitySchema = z.object({
  name: z.string().trim().min(1).max(100).optional(),
  ppCost: z.coerce.number().int().min(0).max(9999).optional(),
  description: z.string().trim().max(4000).optional(),
  iconKey: z.string().trim().max(32).nullable().optional(),
  imageUrl: photoUrlSchema.optional(),
});

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; abilityId: string }> }
) {
  const { id, abilityId } = await params;
  const auth = await requireCharacterAccess(id);
  if (auth.error) return auth.error;

  try {
    const body = await request.json();
    const parsed = updateAbilitySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Dados inválidos." },
        { status: 400 }
      );
    }

    const existing = await prisma.ability.findFirst({
      where: { id: abilityId, characterId: id },
      select: { id: true },
    });
    if (!existing) {
      return NextResponse.json(
        { error: "Habilidade não encontrada." },
        { status: 404 }
      );
    }

    const [ability, updatedChar] = await prisma.$transaction([
      prisma.ability.update({
        where: { id: abilityId },
        data: {
          ...parsed.data,
          ...(parsed.data.imageUrl !== undefined
            ? { imageUrl: parsed.data.imageUrl || null }
            : {}),
          ...(parsed.data.iconKey !== undefined
            ? { iconKey: parsed.data.iconKey || null }
            : {}),
        },
      }),
      prisma.character.update({
        where: { id },
        data: { updatedAt: new Date() },
        select: { updatedAt: true },
      }),
    ]);

    return NextResponse.json({
      ability: { ...ability, createdAt: ability.createdAt.toISOString() },
      updatedAt: updatedChar.updatedAt.toISOString(),
    });
  } catch (error) {
    console.error("Erro ao atualizar habilidade:", error);
    return NextResponse.json(
      { error: "Erro ao atualizar habilidade." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string; abilityId: string }> }
) {
  const { id, abilityId } = await params;
  const auth = await requireCharacterAccess(id);
  if (auth.error) return auth.error;

  const existing = await prisma.ability.findFirst({
    where: { id: abilityId, characterId: id },
    select: { id: true },
  });
  if (!existing) {
    return NextResponse.json(
      { error: "Habilidade não encontrada." },
      { status: 404 }
    );
  }

  const [, updatedChar] = await prisma.$transaction([
    prisma.ability.delete({ where: { id: abilityId } }),
    prisma.character.update({
      where: { id },
      data: { updatedAt: new Date() },
      select: { updatedAt: true },
    }),
  ]);

  return NextResponse.json({
    ok: true,
    updatedAt: updatedChar.updatedAt.toISOString(),
  });
}
