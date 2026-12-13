import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireCharacterAccess } from "@/lib/auth-server";
import { photoUrlSchema } from "@/lib/validation";

const updateAttackSchema = z.object({
  name: z.string().trim().min(1).max(100).optional(),
  damage: z.string().trim().max(80).optional(),
  critValue: z.string().trim().max(40).optional(),
  damageType: z.string().trim().max(80).optional(),
  range: z.string().trim().max(80).optional(),
  skillName: z.string().trim().max(60).optional(),
  description: z.string().trim().max(3000).optional(),
  iconKey: z.string().trim().max(32).nullable().optional(),
  imageUrl: photoUrlSchema.optional(),
});

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; attackId: string }> }
) {
  const { id, attackId } = await params;
  const auth = await requireCharacterAccess(id);
  if (auth.error) return auth.error;

  try {
    const body = await request.json();
    const parsed = updateAttackSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Dados inválidos." },
        { status: 400 }
      );
    }

    const existing = await prisma.attack.findFirst({
      where: { id: attackId, characterId: id },
      select: { id: true },
    });
    if (!existing) {
      return NextResponse.json(
        { error: "Ataque não encontrado." },
        { status: 404 }
      );
    }

    const [attack, updatedChar] = await prisma.$transaction([
      prisma.attack.update({
        where: { id: attackId },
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
      attack: { ...attack, createdAt: attack.createdAt.toISOString() },
      updatedAt: updatedChar.updatedAt.toISOString(),
    });
  } catch (error) {
    console.error("Erro ao atualizar ataque:", error);
    return NextResponse.json(
      { error: "Erro ao atualizar ataque." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string; attackId: string }> }
) {
  const { id, attackId } = await params;
  const auth = await requireCharacterAccess(id);
  if (auth.error) return auth.error;

  const existing = await prisma.attack.findFirst({
    where: { id: attackId, characterId: id },
    select: { id: true },
  });
  if (!existing) {
    return NextResponse.json(
      { error: "Ataque não encontrado." },
      { status: 404 }
    );
  }

  const [, updatedChar] = await prisma.$transaction([
    prisma.attack.delete({ where: { id: attackId } }),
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
