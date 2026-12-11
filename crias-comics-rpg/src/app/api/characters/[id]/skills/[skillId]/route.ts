import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireCharacterAccess } from "@/lib/auth-server";
import { trainingLevelSchema } from "@/lib/validation";

const updateSkillSchema = z
  .object({
    training: trainingLevelSchema.optional(),
    bonus: z.coerce.number().int().min(-99).max(999).optional(),
  })
  .refine((d) => d.training !== undefined || d.bonus !== undefined, {
    message: "Informe treinamento ou bônus para atualizar.",
  });

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; skillId: string }> }
) {
  const { id, skillId } = await params;
  const auth = await requireCharacterAccess(id);
  if (auth.error) return auth.error;

  try {
    const body = await request.json();
    const parsed = updateSkillSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Dados de perícia inválidos." },
        { status: 400 }
      );
    }

    const existing = await prisma.skill.findFirst({
      where: { id: skillId, characterId: id },
      select: { id: true },
    });
    if (!existing) {
      return NextResponse.json(
        { error: "Perícia não encontrada." },
        { status: 404 }
      );
    }

    const [skill, updatedChar] = await prisma.$transaction([
      prisma.skill.update({
        where: { id: skillId },
        data: parsed.data,
      }),
      prisma.character.update({
        where: { id },
        data: { updatedAt: new Date() },
        select: { updatedAt: true },
      }),
    ]);

    return NextResponse.json({
      skill,
      updatedAt: updatedChar.updatedAt.toISOString(),
    });
  } catch (error) {
    console.error("Erro ao atualizar perícia:", error);
    return NextResponse.json(
      { error: "Erro ao salvar perícia." },
      { status: 500 }
    );
  }
}
