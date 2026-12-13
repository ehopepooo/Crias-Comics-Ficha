import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireGm } from "@/lib/auth-server";

export const dynamic = "force-dynamic";

export async function GET() {
  const auth = await requireGm();
  if (auth.error) return auth.error;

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
      user: {
        select: { username: true },
      },
    },
  });

  const characters = rows.map((row) => ({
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

  return NextResponse.json(
    { characters },
    {
      headers: { "Cache-Control": "no-store, max-age=0" },
    }
  );
}
