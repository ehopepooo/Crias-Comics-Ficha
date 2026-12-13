import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireGm } from "@/lib/auth-server";

export const dynamic = "force-dynamic";

const campaignActionSchema = z.object({
  action: z.enum(["remove_from_campaign", "add_to_campaign"]),
});

// Remover da campanha (preservando a ficha do jogador) ou Readicionar
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireGm();
  if (auth.error) return auth.error;

  const { id } = await params;

  try {
    const body = await request.json();
    const parsed = campaignActionSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Ação de campanha inválida." },
        { status: 400 }
      );
    }

    const existing = await prisma.character.findUnique({
      where: { id },
      select: { id: true },
    });
    if (!existing) {
      return NextResponse.json(
        { error: "Personagem não encontrado." },
        { status: 404 }
      );
    }

    const inCampaign = parsed.data.action === "add_to_campaign";

    await prisma.character.update({
      where: { id },
      data: { inCampaign },
    });

    // Se removido da campanha, retira da tabela de combate ativa (preservando a ficha)
    if (!inCampaign) {
      try {
        const participant = await prisma.combatParticipant.findUnique({
          where: { characterId: id },
          select: { id: true, encounterId: true },
        });
        if (participant) {
          await prisma.$transaction([
            prisma.combatParticipant.delete({
              where: { id: participant.id },
            }),
            prisma.combatEncounter.updateMany({
              where: {
                id: participant.encounterId,
                currentParticipantId: participant.id,
              },
              data: { currentParticipantId: null },
            }),
          ]);
        }
      } catch {
        // Caso as tabelas de combate ainda não existam no banco
      }
    }

    return NextResponse.json({ ok: true, id, inCampaign });
  } catch (error) {
    console.error("[PATCH /api/gm/characters/[id]]", error);
    return NextResponse.json(
      { error: "Erro ao atualizar vínculo da campanha." },
      { status: 500 }
    );
  }
}

// Exclusão permanente do personagem e de todos os dados associados (somente GM)
export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireGm();
  if (auth.error) return auth.error;

  const { id } = await params;

  try {
    const existing = await prisma.character.findUnique({
      where: { id },
      select: { id: true, name: true },
    });
    if (!existing) {
      return NextResponse.json(
        { error: "Personagem não encontrado." },
        { status: 404 }
      );
    }

    // Limpa referência de turno caso estivesse ativo no combate
    try {
      const participant = await prisma.combatParticipant.findUnique({
        where: { characterId: id },
        select: { id: true, encounterId: true },
      });
      if (participant) {
        await prisma.combatEncounter.updateMany({
          where: {
            id: participant.encounterId,
            currentParticipantId: participant.id,
          },
          data: { currentParticipantId: null },
        });
      }
    } catch {
      // Ignora se tabela de combate ainda não foi criada
    }

    await prisma.character.delete({ where: { id } });

    return NextResponse.json({ ok: true, deletedId: id });
  } catch (error) {
    console.error("[DELETE /api/gm/characters/[id]]", error);
    return NextResponse.json(
      { error: "Erro ao excluir personagem permanentemente." },
      { status: 500 }
    );
  }
}
