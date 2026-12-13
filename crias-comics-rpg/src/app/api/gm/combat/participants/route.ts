import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireGm } from "@/lib/auth-server";
import {
  DEFAULT_ENCOUNTER_KEY,
  getOrSyncCombatEncounter,
} from "@/lib/combat-server";

export const dynamic = "force-dynamic";

const createEnemySchema = z.object({
  name: z.string().trim().min(1, "Informe o nome do inimigo.").max(80),
  fixedInitiative: z.number().int().min(-99).max(999).default(0),
  initiativeRoll: z.number().int().min(-99).max(999).default(0),
  pvCurrent: z.number().int().min(0).max(99999).default(20),
  pvMax: z.number().int().min(1).max(99999).default(20),
  movement: z.number().int().min(0).max(9999).default(9),
});

export async function POST(request: Request) {
  const auth = await requireGm();
  if (auth.error) return auth.error;

  try {
    const body = await request.json();
    const parsed = createEnemySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error:
            parsed.error.issues[0]?.message ??
            "Dados inválidos para criar inimigo.",
        },
        { status: 400 }
      );
    }

    const baseEncounter = await prisma.combatEncounter.upsert({
      where: { key: DEFAULT_ENCOUNTER_KEY },
      create: { key: DEFAULT_ENCOUNTER_KEY, isActive: true, round: 1 },
      update: { isActive: true },
    });

    const maxOrderRow = await prisma.combatParticipant.aggregate({
      where: { encounterId: baseEncounter.id },
      _max: { tieBreakerOrder: true },
    });

    const nextOrder = (maxOrderRow._max.tieBreakerOrder ?? -1) + 1;
    const data = parsed.data;

    await prisma.combatParticipant.create({
      data: {
        encounterId: baseEncounter.id,
        type: "ENEMY",
        characterId: null,
        name: data.name,
        fixedInitiative: data.fixedInitiative,
        initiativeRoll: data.initiativeRoll,
        pvCurrent: Math.min(data.pvCurrent, data.pvMax),
        pvMax: data.pvMax,
        movement: data.movement,
        tieBreakerOrder: nextOrder,
      },
    });

    const encounter = await getOrSyncCombatEncounter();
    return NextResponse.json(
      { encounter },
      { status: 201, headers: { "Cache-Control": "no-store, max-age=0" } }
    );
  } catch (err) {
    console.error("[POST /api/gm/combat/participants]", err);
    return NextResponse.json(
      { error: "Erro ao adicionar inimigo ao combate." },
      { status: 500 }
    );
  }
}
