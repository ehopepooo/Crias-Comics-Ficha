import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireGm } from "@/lib/auth-server";
import { getOrSyncCombatEncounter } from "@/lib/combat-server";

export const dynamic = "force-dynamic";

const updateParticipantSchema = z.object({
  name: z.string().trim().min(1).max(80).optional(),
  fixedInitiative: z.number().int().min(-99).max(999).optional(),
  initiativeRoll: z.number().int().min(-99).max(999).optional(),
  pvCurrent: z.number().int().min(0).max(99999).optional(),
  pvMax: z.number().int().min(1).max(99999).optional(),
  movement: z.number().int().min(0).max(9999).optional(),
  tieBreakerOrder: z.number().int().min(0).max(9999).optional(),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ participantId: string }> }
) {
  const auth = await requireGm();
  if (auth.error) return auth.error;

  const { participantId } = await context.params;

  try {
    const body = await request.json();
    const parsed = updateParticipantSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Dados inválidos para atualizar participante." },
        { status: 400 }
      );
    }

    const existing = await prisma.combatParticipant.findUnique({
      where: { id: participantId },
    });

    if (!existing) {
      return NextResponse.json(
        { error: "Participante não encontrado." },
        { status: 404 }
      );
    }

    const patch = parsed.data;

    // Para PLAYER, altera APENAS initiativeRoll e tieBreakerOrder (nunca altera atributos/vida da ficha!)
    const updateData =
      existing.type === "PLAYER"
        ? {
            ...(patch.initiativeRoll !== undefined
              ? { initiativeRoll: patch.initiativeRoll }
              : {}),
            ...(patch.tieBreakerOrder !== undefined
              ? { tieBreakerOrder: patch.tieBreakerOrder }
              : {}),
          }
        : {
            ...(patch.name !== undefined ? { name: patch.name } : {}),
            ...(patch.fixedInitiative !== undefined
              ? { fixedInitiative: patch.fixedInitiative }
              : {}),
            ...(patch.initiativeRoll !== undefined
              ? { initiativeRoll: patch.initiativeRoll }
              : {}),
            ...(patch.pvCurrent !== undefined
              ? { pvCurrent: patch.pvCurrent }
              : {}),
            ...(patch.pvMax !== undefined ? { pvMax: patch.pvMax } : {}),
            ...(patch.movement !== undefined
              ? { movement: patch.movement }
              : {}),
            ...(patch.tieBreakerOrder !== undefined
              ? { tieBreakerOrder: patch.tieBreakerOrder }
              : {}),
          };

    await prisma.$transaction([
      prisma.combatParticipant.update({
        where: { id: participantId },
        data: updateData,
      }),
      prisma.combatEncounter.update({
        where: { id: existing.encounterId },
        data: { isActive: true, updatedAt: new Date() },
      }),
    ]);

    const encounter = await getOrSyncCombatEncounter();
    return NextResponse.json(
      { encounter },
      { headers: { "Cache-Control": "no-store, max-age=0" } }
    );
  } catch (err) {
    console.error("[PATCH /api/gm/combat/participants/[id]]", err);
    return NextResponse.json(
      { error: "Erro ao atualizar participante do combate." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ participantId: string }> }
) {
  const auth = await requireGm();
  if (auth.error) return auth.error;

  const { participantId } = await context.params;

  try {
    const existing = await prisma.combatParticipant.findUnique({
      where: { id: participantId },
    });

    if (!existing) {
      return NextResponse.json(
        { error: "Participante não encontrado." },
        { status: 404 }
      );
    }

    if (existing.type !== "ENEMY") {
      return NextResponse.json(
        {
          error:
            "Personagens jogadores são sincronizados automaticamente e não podem ser removidos manualmente da tabela.",
        },
        { status: 400 }
      );
    }

    const encounterRow = await prisma.combatEncounter.findUnique({
      where: { id: existing.encounterId },
      select: { currentParticipantId: true },
    });

    await prisma.$transaction([
      prisma.combatParticipant.delete({
        where: { id: participantId },
      }),
      prisma.combatEncounter.update({
        where: { id: existing.encounterId },
        data: {
          ...(encounterRow?.currentParticipantId === participantId
            ? { currentParticipantId: null }
            : {}),
          updatedAt: new Date(),
        },
      }),
    ]);

    const encounter = await getOrSyncCombatEncounter();
    return NextResponse.json(
      { encounter },
      { headers: { "Cache-Control": "no-store, max-age=0" } }
    );
  } catch (err) {
    console.error("[DELETE /api/gm/combat/participants/[id]]", err);
    return NextResponse.json(
      { error: "Erro ao remover inimigo do combate." },
      { status: 500 }
    );
  }
}
