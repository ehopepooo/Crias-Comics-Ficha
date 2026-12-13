import { createClient } from "@supabase/supabase-js";
import crypto from "crypto";

const MEDIA_BUCKET = "crias-media";
const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;
const ALLOWED_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);

function getExtension(mime: string): string {
  if (mime === "image/png") return "png";
  if (mime === "image/webp") return "webp";
  return "jpg";
}

export async function uploadCharacterAssetToStorage(params: {
  characterId: string;
  kind: "attack" | "ability" | "photo";
  buffer: Buffer;
  contentType: string;
}): Promise<{ url: string; storage: "supabase" | "inline" }> {
  const { characterId, kind, buffer, contentType } = params;

  if (!ALLOWED_TYPES.has(contentType)) {
    throw new Error("Formato não suportado. Envie JPG, PNG ou WebP.");
  }
  if (buffer.byteLength > MAX_UPLOAD_BYTES) {
    throw new Error("A imagem excede o limite de 5 MB.");
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseKey =
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (supabaseUrl && supabaseKey) {
    try {
      const supabase = createClient(supabaseUrl, supabaseKey, {
        auth: { persistSession: false, autoRefreshToken: false },
      });

      const ext = getExtension(contentType);
      const unique = crypto.randomBytes(8).toString("hex");
      const filePath = `${characterId}/${kind}/${Date.now()}-${unique}.${ext}`;

      const { error: uploadError } = await supabase.storage
        .from(MEDIA_BUCKET)
        .upload(filePath, buffer, {
          contentType,
          cacheControl: "3600",
          upsert: false,
        });

      if (!uploadError) {
        const { data } = supabase.storage
          .from(MEDIA_BUCKET)
          .getPublicUrl(filePath);
        if (data?.publicUrl) {
          return { url: data.publicUrl, storage: "supabase" };
        }
      } else {
        console.warn("[Supabase Storage upload fallback]", uploadError.message);
      }
    } catch (err) {
      console.warn("[Supabase Storage unavailable, using inline fallback]", err);
    }
  }

  // Fallback seguro quando o bucket ainda não foi criado ou em ambiente local offline
  const base64 = buffer.toString("base64");
  const dataUrl = `data:${contentType};base64,${base64}`;
  if (dataUrl.length > 750_000) {
    throw new Error(
      "Supabase Storage não configurado e imagem grande demais para fallback inline."
    );
  }
  return { url: dataUrl, storage: "inline" };
}
