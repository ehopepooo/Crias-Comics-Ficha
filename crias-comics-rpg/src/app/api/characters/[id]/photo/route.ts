import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireCharacterAccess } from "@/lib/auth-server";
import { photoUrlSchema } from "@/lib/validation";

const bodySchema = z.object({
  photoUrl: photoUrlSchema,
});

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const auth = await requireCharacterAccess(id);
  if (auth.error) return auth.error;

  try {
    const body = await request.json();
    const parsed = bodySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Imagem inválida." },
        { status: 400 }
      );
    }

    const cleanUrl =
      parsed.data.photoUrl && parsed.data.photoUrl.length > 0
        ? parsed.data.photoUrl
        : null;

    const updated = await prisma.character.update({
      where: { id },
      data: { photoUrl: cleanUrl },
      select: { photoUrl: true, updatedAt: true },
    });

    return NextResponse.json({
      photoUrl: updated.photoUrl,
      updatedAt: updated.updatedAt.toISOString(),
    });
  } catch (error) {
    console.error("Erro ao salvar foto do personagem:", error);
    return NextResponse.json(
      { error: "Erro interno ao salvar foto." },
      { status: 500 }
    );
  }
}
