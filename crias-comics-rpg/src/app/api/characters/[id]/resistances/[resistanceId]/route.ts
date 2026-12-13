import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireCharacterAccess } from "@/lib/auth-server";

const updateResistanceSchema = z.object({
  damageType: z.string().trim().min(1).max(50).optional(),
  value: z.coerce.number().int().min(0).max(9999).optional(),
  iconKey: z.string().trim().min(1).max(32).optional(),
});

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; resistanceId: string }> }
) {
  const { id, resistanceId } = await params;
  const auth = await requireCharacterAccess(id);
  if (auth.error) return auth.error;

  try {
    const body = await request.json();
    const parsed = updateResistanceSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Dados inválidos." },
        { status: 400 }
      );
    }

    const existing = await prisma.resistance.findFirst({
      where: { id: resistanceId, characterId: id },
      select: { id: true },
    });
    if (!existing) {
      return NextResponse.json(
        { error: "Resistência não encontrada." },
        { status: 404 }
      );
    }

    const [resistance, updatedChar] = await prisma.$transaction([
      prisma.resistance.update({
        where: { id: resistanceId },
        data: parsed.data,
      }),
      prisma.character.update({
        where: { id },
        data: { updatedAt: new Date() },
        select: { updatedAt: true },
      }),
    ]);

    return NextResponse.json({
      resistance: {
        ...resistance,
        createdAt: resistance.createdAt.toISOString(),
      },
      updatedAt: updatedChar.updatedAt.toISOString(),
    });
  } catch (error) {
    console.error("Erro ao atualizar resistência:", error);
    return NextResponse.json(
      { error: "Erro ao atualizar resistência." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string; resistanceId: string }> }
) {
  const { id, resistanceId } = await params;
  const auth = await requireCharacterAccess(id);
  if (auth.error) return auth.error;

  const existing = await prisma.resistance.findFirst({
    where: { id: resistanceId, characterId: id },
    select: { id: true },
  });
  if (!existing) {
    return NextResponse.json(
      { error: "Resistência não encontrada." },
      { status: 404 }
    );
  }

  const [, updatedChar] = await prisma.$transaction([
    prisma.resistance.delete({ where: { id: resistanceId } }),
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
