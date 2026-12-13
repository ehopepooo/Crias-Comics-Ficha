import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireCharacterAccess } from "@/lib/auth-server";
import { photoUrlSchema } from "@/lib/validation";

const createAbilitySchema = z.object({
  name: z.string().trim().min(1, "Informe o nome da habilidade.").max(100),
  ppCost: z.coerce.number().int().min(0).max(9999).default(0),
  description: z.string().trim().max(4000).default(""),
  iconKey: z.string().trim().max(32).nullable().optional(),
  imageUrl: photoUrlSchema.optional(),
});

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const auth = await requireCharacterAccess(id);
  if (auth.error) return auth.error;

  try {
    const body = await request.json();
    const parsed = createAbilitySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Dados inválidos." },
        { status: 400 }
      );
    }

    const last = await prisma.ability.findFirst({
      where: { characterId: id },
      orderBy: { order: "desc" },
      select: { order: true },
    });

    const [ability, updatedChar] = await prisma.$transaction([
      prisma.ability.create({
        data: {
          characterId: id,
          ...parsed.data,
          iconKey: parsed.data.iconKey || null,
          imageUrl: parsed.data.imageUrl || null,
          order: (last?.order ?? -1) + 1,
        },
      }),
      prisma.character.update({
        where: { id },
        data: { updatedAt: new Date() },
        select: { updatedAt: true },
      }),
    ]);

    return NextResponse.json(
      {
        ability: { ...ability, createdAt: ability.createdAt.toISOString() },
        updatedAt: updatedChar.updatedAt.toISOString(),
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Erro ao criar habilidade:", error);
    return NextResponse.json(
      { error: "Erro ao adicionar habilidade." },
      { status: 500 }
    );
  }
}
