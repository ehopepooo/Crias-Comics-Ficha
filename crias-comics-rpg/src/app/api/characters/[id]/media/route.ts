import { NextRequest, NextResponse } from "next/server";
import { requireCharacterAccess } from "@/lib/auth-server";
import { uploadCharacterAssetToStorage } from "@/lib/supabase-storage-server";

export const dynamic = "force-dynamic";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const auth = await requireCharacterAccess(id);
  if (auth.error) return auth.error;

  try {
    const formData = await request.formData();
    const file = formData.get("file");
    const kindRaw = String(formData.get("kind") ?? "attack");
    const kind =
      kindRaw === "ability" || kindRaw === "photo" ? kindRaw : "attack";

    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "Nenhum arquivo de imagem enviado." },
        { status: 400 }
      );
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    const uploaded = await uploadCharacterAssetToStorage({
      characterId: id,
      kind,
      buffer,
      contentType: file.type || "image/webp",
    });

    return NextResponse.json(uploaded, { status: 201 });
  } catch (error) {
    console.error("Erro no upload de mídia:", error);
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Erro ao enviar imagem para armazenamento.",
      },
      { status: 400 }
    );
  }
}
