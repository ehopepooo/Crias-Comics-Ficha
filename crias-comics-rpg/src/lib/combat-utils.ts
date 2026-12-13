import type { CombatParticipantDTO } from "@/types/rpg";

export function sortCombatParticipants(
  list: CombatParticipantDTO[]
): CombatParticipantDTO[] {
  return [...list].sort((a, b) => {
    const totalDiff = b.totalInitiative - a.totalInitiative;
    if (totalDiff !== 0) return totalDiff;

    const tieDiff = a.tieBreakerOrder - b.tieBreakerOrder;
    if (tieDiff !== 0) return tieDiff;

    return a.name.localeCompare(b.name, "pt-BR");
  });
}
