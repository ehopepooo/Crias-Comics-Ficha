import { prisma } from "@/lib/prisma";
import { sortCombatParticipants } from "@/lib/combat-utils";
import type { CombatEncounterDTO, CombatParticipantDTO } from "@/types/rpg";

export const DEFAULT_ENCOUNTER_KEY = "default";

export async function getOrSyncCombatEncounter(): Promise<CombatEncounterDTO> {
  const encounter = await prisma.combatEncounter.upsert({
    where: { key: DEFAULT_ENCOUNTER_KEY },
    create: {
      key: DEFAULT_ENCOUNTER_KEY,
      isActive: false,
      round: 1,
    },
    update: {},
  });

  const [allCharacters, existingParticipants] = await Promise.all([
    prisma.character.findMany({
      where: { inCampaign: true },
      orderBy: [{ name: "asc" }],
      select: {
        id: true,
        name: true,
        velocidade: true,
        pvCurrent: true,
        pvMax: true,
        movement: true,
        flightMovement: true,
        photoUrl: true,
        user: { select: { username: true } },
      },
    }),
    prisma.combatParticipant.findMany({
      where: { encounterId: encounter.id },
      include: {
        character: {
          select: {
            id: true,
            name: true,
            velocidade: true,
            pvCurrent: true,
            pvMax: true,
            movement: true,
            flightMovement: true,
            photoUrl: true,
            inCampaign: true,
            user: { select: { username: true } },
          },
        },
      },
    }),
  ]);

  const linkedCharIds = new Set(
    existingParticipants
      .map((p) => p.characterId)
      .filter((id): id is string => Boolean(id))
  );

  const missingCharacters = allCharacters.filter(
    (c) => !linkedCharIds.has(c.id)
  );

  if (missingCharacters.length > 0) {
    let maxTie = existingParticipants.reduce(
      (acc, p) => Math.max(acc, p.tieBreakerOrder),
      -1
    );

    await prisma.combatParticipant.createMany({
      data: missingCharacters.map((char) => {
        maxTie += 1;
        return {
          encounterId: encounter.id,
          type: "PLAYER" as const,
          characterId: char.id,
          name: char.name,
          fixedInitiative: char.velocidade,
          pvCurrent: char.pvCurrent,
          pvMax: char.pvMax,
          movement: char.movement,
          initiativeRoll: 0,
          tieBreakerOrder: maxTie,
        };
      }),
      skipDuplicates: true,
    });
  }

  // Recarrega se novos jogadores foram adicionados
  const finalParticipants =
    missingCharacters.length > 0
      ? await prisma.combatParticipant.findMany({
          where: { encounterId: encounter.id },
          include: {
            character: {
              select: {
                id: true,
                name: true,
                velocidade: true,
                pvCurrent: true,
                pvMax: true,
                movement: true,
                flightMovement: true,
                photoUrl: true,
                inCampaign: true,
                user: { select: { username: true } },
              },
            },
          },
        })
      : existingParticipants;

  const mapped: CombatParticipantDTO[] = finalParticipants
    .filter((p) => p.type === "ENEMY" || Boolean(p.character && p.character.inCampaign))
    .map((p) => {
      if (p.type === "PLAYER" && p.character) {
        const fixed = p.character.velocidade;
        return {
          id: p.id,
          encounterId: p.encounterId,
          type: "PLAYER",
          characterId: p.character.id,
          ownerUsername: p.character.user.username,
          photoUrl: p.character.photoUrl,
          name: p.character.name,
          fixedInitiative: fixed,
          initiativeRoll: p.initiativeRoll,
          totalInitiative: fixed + p.initiativeRoll,
          pvCurrent: p.character.pvCurrent,
          pvMax: p.character.pvMax,
          movement: p.character.movement,
          flightMovement: p.character.flightMovement,
          tieBreakerOrder: p.tieBreakerOrder,
        };
      }

      return {
        id: p.id,
        encounterId: p.encounterId,
        type: "ENEMY",
        characterId: null,
        ownerUsername: null,
        photoUrl: null,
        name: p.name || "Inimigo",
        fixedInitiative: p.fixedInitiative,
        initiativeRoll: p.initiativeRoll,
        totalInitiative: p.fixedInitiative + p.initiativeRoll,
        pvCurrent: p.pvCurrent,
        pvMax: p.pvMax,
        movement: p.movement,
        flightMovement: "",
        tieBreakerOrder: p.tieBreakerOrder,
      };
    });

  const sorted = sortCombatParticipants(mapped);

  // Garante que currentParticipantId ainda existe na lista
  const validCurrentId =
    encounter.currentParticipantId &&
    sorted.some((p) => p.id === encounter.currentParticipantId)
      ? encounter.currentParticipantId
      : null;

  return {
    id: encounter.id,
    isActive: encounter.isActive,
    round: encounter.round,
    currentParticipantId: validCurrentId,
    updatedAt: encounter.updatedAt.toISOString(),
    participants: sorted,
  };
}
