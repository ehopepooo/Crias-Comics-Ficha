import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireCharacterAccess } from "@/lib/auth-server";
import { heroClassSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

const updateCharacterSchema = z.object({
  name: z.string().trim().min(1).max(80).optional(),
  secretIdentity: z.string().trim().max(100).optional(),
  heroClass: heroClassSchema.optional(),
  level: z.coerce.number().int().min(1).max(20).optional(),
  forca: z.coerce.number().int().min(-20).max(99).optional(),
  velocidade: z.coerce.number().int().min(-20).max(99).optional(),
  mente: z.coerce.number().int().min(-20).max(99).optional(),
  poder: z.coerce.number().int().min(-20).max(99).optional(),
  vigor: z.coerce.number().int().min(-20).max(99).optional(),
  carisma: z.coerce.number().int().min(-20).max(99).optional(),
  pvCurrent: z.coerce.number().int().min(0).max(99999).optional(),
  pvMax: z.coerce.number().int().min(1).max(99999).optional(),
  ppCurrent: z.coerce.number().int().min(0).max(99999).optional(),
  ppMax: z.coerce.number().int().min(0).max(99999).optional(),
  defenseBonus: z.coerce.number().int().min(-99).max(999).optional(),
  movement: z.coerce.number().int().min(0).max(9999).optional(),
  flightMovement: z.string().trim().max(40).optional(),
  resistance: z.coerce.number().int().min(0).max(100).optional(),
  heroismMask: z.coerce.number().int().min(0).max(31).optional(),
  fameLevel: z.coerce.number().int().min(-10).max(10).optional(),
  notes: z.string().max(15000).optional(),
  personality: z.string().max(15000).optional(),
  appearance: z.string().max(15000).optional(),
  background: z.string().max(15000).optional(),
  objective: z.string().max(15000).optional(),
});

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const auth = await requireCharacterAccess(id);
  if (auth.error) return auth.error;

  const character = await prisma.character.findUnique({
    where: { id },
    include: {
      user: { select: { username: true } },
      skills: { orderBy: { name: "asc" } },
      attacks: { orderBy: [{ order: "asc" }, { createdAt: "asc" }] },
      abilities: { orderBy: [{ order: "asc" }, { createdAt: "asc" }] },
      resistances: { orderBy: [{ order: "asc" }, { createdAt: "asc" }] },
    },
  });

  if (!character) {
    return NextResponse.json(
      { error: "Ficha não encontrada." },
      { status: 404 }
    );
  }

  return NextResponse.json(
    {
      character: {
        ...character,
        ownerUsername: character.user.username,
        createdAt: character.createdAt.toISOString(),
        updatedAt: character.updatedAt.toISOString(),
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
      },
    },
    {
      headers: { "Cache-Control": "no-store, max-age=0" },
    }
  );
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const auth = await requireCharacterAccess(id);
  if (auth.error) return auth.error;

  try {
    const body = await request.json();
    const parsed = updateCharacterSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Dados inválidos." },
        { status: 400 }
      );
    }

    const updated = await prisma.character.update({
      where: { id },
      data: parsed.data,
      select: { id: true, updatedAt: true },
    });

    return NextResponse.json({
      ok: true,
      updatedAt: updated.updatedAt.toISOString(),
    });
  } catch (error) {
    console.error("Erro ao atualizar ficha:", error);
    return NextResponse.json(
      { error: "Erro interno ao salvar ficha." },
      { status: 500 }
    );
  }
}
