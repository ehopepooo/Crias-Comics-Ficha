import { notFound, redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getAuthenticatedUser } from "@/lib/auth-server";
import { OFFICIAL_SKILLS } from "@/lib/rpg-rules";
import { CharacterSheetClient } from "@/components/CharacterSheetClient";
import type { CharacterFullDTO } from "@/types/rpg";

export default async function CharacterSheetPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await getAuthenticatedUser();
  if (!user) {
    redirect("/api/auth/clear-session");
  }

  const { id } = await params;

  // Segurança obrigatória no backend: jogador só acessa sua própria ficha
  if (user.role !== "GM" && user.characterId && user.characterId !== id) {
    redirect(`/personagem/${user.characterId}`);
  }

  const whereClause =
    user.role === "GM" ? { id } : { id, userId: user.id };

  let character = await prisma.character.findFirst({
    where: whereClause,
    include: {
      user: { select: { username: true } },
      skills: { orderBy: { name: "asc" } },
      attacks: { orderBy: [{ order: "asc" }, { createdAt: "asc" }] },
      abilities: { orderBy: [{ order: "asc" }, { createdAt: "asc" }] },
      resistances: { orderBy: [{ order: "asc" }, { createdAt: "asc" }] },
    },
  });

  if (!character) {
    notFound();
  }

  // Garantir que todas as 22 perícias oficiais existam na ficha
  const existingNames = new Set(character.skills.map((s) => s.name));
  const missing = OFFICIAL_SKILLS.filter((s) => !existingNames.has(s.name));

  if (missing.length > 0) {
    await prisma.skill.createMany({
      data: missing.map((s) => ({
        characterId: character!.id,
        name: s.name,
        attribute: s.attribute,
        training: "DESTREINADO",
        bonus: 0,
      })),
    });

    character = await prisma.character.findFirst({
      where: whereClause,
      include: {
        user: { select: { username: true } },
        skills: { orderBy: { name: "asc" } },
        attacks: { orderBy: [{ order: "asc" }, { createdAt: "asc" }] },
        abilities: { orderBy: [{ order: "asc" }, { createdAt: "asc" }] },
        resistances: { orderBy: [{ order: "asc" }, { createdAt: "asc" }] },
      },
    });
  }

  if (!character) {
    notFound();
  }

  const dto: CharacterFullDTO = {
    id: character.id,
    userId: character.userId,
    ownerUsername: character.user.username,
    photoUrl: character.photoUrl,
    name: character.name,
    secretIdentity: character.secretIdentity,
    heroClass: character.heroClass,
    level: character.level,
    forca: character.forca,
    velocidade: character.velocidade,
    mente: character.mente,
    poder: character.poder,
    vigor: character.vigor,
    carisma: character.carisma,
    pvCurrent: character.pvCurrent,
    pvMax: character.pvMax,
    ppCurrent: character.ppCurrent,
    ppMax: character.ppMax,
    defenseBonus: character.defenseBonus,
    movement: character.movement,
    flightMovement: character.flightMovement,
    resistance: character.resistance,
    heroismMask: character.heroismMask,
    fameLevel: character.fameLevel,
    inCampaign: character.inCampaign,
    notes: character.notes,
    personality: character.personality,
    appearance: character.appearance,
    background: character.background,
    objective: character.objective,
    createdAt: character.createdAt.toISOString(),
    updatedAt: character.updatedAt.toISOString(),
    skills: character.skills,
    attacks: character.attacks.map((a) => ({
      ...a,
      createdAt: a.createdAt.toISOString(),
    })),
    abilities: character.abilities.map((ab) => ({
      ...ab,
      createdAt: ab.createdAt.toISOString(),
    })),
    resistances: character.resistances.map((r) => ({
      ...r,
      createdAt: r.createdAt.toISOString(),
    })),
  };

  return (
    <CharacterSheetClient
      initialCharacter={dto}
      viewerRole={user.role}
      viewerUsername={user.username}
    />
  );
}
