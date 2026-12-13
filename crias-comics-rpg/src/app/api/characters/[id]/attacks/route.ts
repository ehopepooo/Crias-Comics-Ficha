import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireCharacterAccess } from "@/lib/auth-server";
import { photoUrlSchema } from "@/lib/validation";

const createAttackSchema = z.object({
  name: z.string().trim().min(1, "Informe o nome do ataque.").max(100),
  damage: z.string().trim().max(80).default(""),
  critValue: z.string().trim().max(40).default("20"),
  damageType: z.string().trim().max(80).default(""),
  range: z.string().trim().max(80).default("Corpo a corpo"),
  skillName: z.string().trim().max(60).default("Briga"),
  description: z.string().trim().max(3000).default(""),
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
    const parsed = createAttackSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Dados inválidos." },
        { status: 400 }
      );
    }

    const last = await prisma.attack.findFirst({
      where: { characterId: id },
      orderBy: { order: "desc" },
      select: { order: true },
    });

    const [attack, updatedChar] = await prisma.$transaction([
      prisma.attack.create({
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
        attack: { ...attack, createdAt: attack.createdAt.toISOString() },
        updatedAt: updatedChar.updatedAt.toISOString(),
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Erro ao criar ataque:", error);
    return NextResponse.json(
      { error: "Erro ao adicionar ataque." },
      { status: 500 }
    );
  }
}
