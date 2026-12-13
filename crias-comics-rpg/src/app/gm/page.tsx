import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getAuthenticatedUser } from "@/lib/auth-server";
import { getOrSyncCombatEncounter } from "@/lib/combat-server";
import { GmShieldClient } from "@/components/GmShieldClient";
import type { CombatEncounterDTO, GmCharacterCardDTO } from "@/types/rpg";

export default async function GmShieldPage() {
  const user = await getAuthenticatedUser();
  if (!user) {
    redirect("/api/auth/clear-session");
  }

  // Acesso exclusivo do Mestre (GM) validado no servidor
  if (user.role !== "GM") {
    if (user.characterId) {
      redirect(`/personagem/${user.characterId}`);
    }
    redirect("/login");
  }

  const [rows, initialCombat] = await Promise.all([
    prisma.character.findMany({
      orderBy: [{ name: "asc" }],
      select: {
        id: true,
        userId: true,
        photoUrl: true,
        name: true,
        secretIdentity: true,
        heroClass: true,
        level: true,
        forca: true,
        velocidade: true,
        mente: true,
        poder: true,
        vigor: true,
        carisma: true,
        defenseBonus: true,
        movement: true,
        flightMovement: true,
        pvCurrent: true,
        pvMax: true,
        ppCurrent: true,
        ppMax: true,
        fameLevel: true,
        inCampaign: true,
        updatedAt: true,
        user: { select: { username: true } },
      },
    }),
    getOrSyncCombatEncounter().catch((): CombatEncounterDTO | null => null),
  ]);

  const initialCharacters: GmCharacterCardDTO[] = rows.map((row) => ({
    id: row.id,
    userId: row.userId,
    ownerUsername: row.user.username,
    photoUrl: row.photoUrl,
    name: row.name,
    secretIdentity: row.secretIdentity,
    heroClass: row.heroClass,
    level: row.level,
    forca: row.forca,
    velocidade: row.velocidade,
    mente: row.mente,
    poder: row.poder,
    vigor: row.vigor,
    carisma: row.carisma,
    defenseBonus: row.defenseBonus,
    movement: row.movement,
    flightMovement: row.flightMovement,
    pvCurrent: row.pvCurrent,
    pvMax: row.pvMax,
    ppCurrent: row.ppCurrent,
    ppMax: row.ppMax,
    fameLevel: row.fameLevel,
    inCampaign: row.inCampaign,
    updatedAt: row.updatedAt.toISOString(),
  }));

  return (
    <GmShieldClient
      initialCharacters={initialCharacters}
      initialCombat={initialCombat}
      gmUsername={user.username}
    />
  );
}
