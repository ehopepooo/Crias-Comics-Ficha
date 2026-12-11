import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getAuthenticatedUser } from "@/lib/auth-server";
import { GmShieldClient } from "@/components/GmShieldClient";
import type { GmCharacterCardDTO } from "@/types/rpg";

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

  const rows = await prisma.character.findMany({
    orderBy: [{ name: "asc" }],
    select: {
      id: true,
      userId: true,
      photoUrl: true,
      name: true,
      secretIdentity: true,
      heroClass: true,
      level: true,
      velocidade: true,
      defenseBonus: true,
      pvCurrent: true,
      pvMax: true,
      ppCurrent: true,
      ppMax: true,
      fameLevel: true,
      updatedAt: true,
      user: { select: { username: true } },
    },
  });

  const initialCharacters: GmCharacterCardDTO[] = rows.map((row) => ({
    id: row.id,
    userId: row.userId,
    ownerUsername: row.user.username,
    photoUrl: row.photoUrl,
    name: row.name,
    secretIdentity: row.secretIdentity,
    heroClass: row.heroClass,
    level: row.level,
    velocidade: row.velocidade,
    defenseBonus: row.defenseBonus,
    pvCurrent: row.pvCurrent,
    pvMax: row.pvMax,
    ppCurrent: row.ppCurrent,
    ppMax: row.ppMax,
    fameLevel: row.fameLevel,
    updatedAt: row.updatedAt.toISOString(),
  }));

  return (
    <GmShieldClient
      initialCharacters={initialCharacters}
      gmUsername={user.username}
    />
  );
}
