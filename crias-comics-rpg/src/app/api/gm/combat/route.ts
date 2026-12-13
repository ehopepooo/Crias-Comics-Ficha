import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireGm } from "@/lib/auth-server";
import {
  DEFAULT_ENCOUNTER_KEY,
  getOrSyncCombatEncounter,
} from "@/lib/combat-server";

export const dynamic = "force-dynamic";

const patchCombatSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("set_state"),
    isActive: z.boolean().optional(),
    round: z.number().int().min(1).max(999).optional(),
    currentParticipantId: z.string().min(1).nullable().optional(),
  }),
  z.object({
    action: z.literal("reset_rolls"),
  }),
  z.object({
    action: z.literal("reorder"),
    orderedIds: z.array(z.string().min(1)).min(1),
  }),
]);

export async function GET() {
  const auth = await requireGm();
  if (auth.error) return auth.error;

  try {
    const encounter = await getOrSyncCombatEncounter();
    return NextResponse.json(
      { encounter },
      { headers: { "Cache-Control": "no-store, max-age=0" } }
    );
  } catch (err) {
    console.error("[GET /api/gm/combat]", err);
    return NextResponse.json(
      {
        error:
          "Erro ao carregar o modo de combate. Verifique se a migração supabase/combat_migration.sql foi executada.",
      },
      { status: 500 }
    );
  }
}

export async function PATCH(request: Request) {
  const auth = await requireGm();
  if (auth.error) return auth.error;

  try {
    const body = await request.json();
    const parsed = patchCombatSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Dados inválidos para atualizar o combate." },
        { status: 400 }
      );
    }

    const baseEncounter = await prisma.combatEncounter.upsert({
      where: { key: DEFAULT_ENCOUNTER_KEY },
      create: { key: DEFAULT_ENCOUNTER_KEY, isActive: true, round: 1 },
      update: {},
    });

    const payload = parsed.data;

    if (payload.action === "set_state") {
      await prisma.combatEncounter.update({
        where: { id: baseEncounter.id },
        data: {
          ...(payload.isActive !== undefined
            ? { isActive: payload.isActive }
            : {}),
          ...(payload.round !== undefined ? { round: payload.round } : {}),
          ...(payload.currentParticipantId !== undefined
            ? { currentParticipantId: payload.currentParticipantId }
            : {}),
        },
      });
    } else if (payload.action === "reset_rolls") {
      await prisma.$transaction([
        prisma.combatParticipant.updateMany({
          where: { encounterId: baseEncounter.id },
          data: { initiativeRoll: 0 },
        }),
        prisma.combatEncounter.update({
          where: { id: baseEncounter.id },
          data: { updatedAt: new Date() },
        }),
      ]);
    } else if (payload.action === "reorder") {
      await prisma.$transaction([
        ...payload.orderedIds.map((id, index) =>
          prisma.combatParticipant.updateMany({
            where: { id, encounterId: baseEncounter.id },
            data: { tieBreakerOrder: index },
          })
        ),
        prisma.combatEncounter.update({
          where: { id: baseEncounter.id },
          data: { updatedAt: new Date() },
        }),
      ]);
    }

    const encounter = await getOrSyncCombatEncounter();
    return NextResponse.json(
      { encounter },
      { headers: { "Cache-Control": "no-store, max-age=0" } }
    );
  } catch (err) {
    console.error("[PATCH /api/gm/combat]", err);
    return NextResponse.json(
      { error: "Erro ao atualizar estado do combate." },
      { status: 500 }
    );
  }
}

export async function DELETE() {
  const auth = await requireGm();
  if (auth.error) return auth.error;

  try {
    const baseEncounter = await prisma.combatEncounter.upsert({
      where: { key: DEFAULT_ENCOUNTER_KEY },
      create: { key: DEFAULT_ENCOUNTER_KEY, isActive: false, round: 1 },
      update: {},
    });

    await prisma.$transaction([
      prisma.combatParticipant.deleteMany({
        where: { encounterId: baseEncounter.id, type: "ENEMY" },
      }),
      prisma.combatParticipant.updateMany({
        where: { encounterId: baseEncounter.id, type: "PLAYER" },
        data: { initiativeRoll: 0, tieBreakerOrder: 0 },
      }),
      prisma.combatEncounter.update({
        where: { id: baseEncounter.id },
        data: {
          isActive: false,
          round: 1,
          currentParticipantId: null,
        },
      }),
    ]);

    const encounter = await getOrSyncCombatEncounter();
    return NextResponse.json(
      { encounter },
      { headers: { "Cache-Control": "no-store, max-age=0" } }
    );
  } catch (err) {
    console.error("[DELETE /api/gm/combat]", err);
    return NextResponse.json(
      { error: "Erro ao limpar o combate." },
      { status: 500 }
    );
  }
}
