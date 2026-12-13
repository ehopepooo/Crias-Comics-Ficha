const MAX_FILE_BYTES = 5 * 1024 * 1024; // 5 MB

export function validateAvatarFile(file: File): string | null {
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
    return "Formato não suportado. Envie JPG, PNG ou WebP.";
  }
  if (file.size > MAX_FILE_BYTES) {
    return "A imagem excede o limite de 5 MB.";
  }
  return null;
}

export async function compressAvatarToDataUrl(
  file: File,
  targetSize = 280
): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () =>
      reject(new Error("Falha ao ler o arquivo selecionado."));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () =>
        reject(new Error("Não foi possível decodificar a imagem."));
      img.onload = () => {
        const side = Math.min(img.width, img.height);
        const sx = (img.width - side) / 2;
        const sy = (img.height - side) / 2;
        const out = Math.min(targetSize, side);

        const canvas = document.createElement("canvas");
        canvas.width = out;
        canvas.height = out;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          reject(new Error("Canvas indisponível no navegador."));
          return;
        }
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = "high";
        ctx.drawImage(img, sx, sy, side, side, 0, 0, out, out);

        let dataUrl = canvas.toDataURL("image/webp", 0.84);
        if (!dataUrl.startsWith("data:image/webp")) {
          dataUrl = canvas.toDataURL("image/jpeg", 0.84);
        }
        resolve(dataUrl);
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export async function compressImageToBlob(
  file: File,
  targetSize = 320
): Promise<File> {
  const dataUrl = await compressAvatarToDataUrl(file, targetSize);
  const res = await fetch(dataUrl);
  const blob = await res.blob();
  const isWebp = blob.type === "image/webp";
  const ext = isWebp ? "webp" : "jpg";
  return new File([blob], `media.${ext}`, {
    type: isWebp ? "image/webp" : "image/jpeg",
  });
}

export async function uploadCharacterMedia(
  characterId: string,
  file: File,
  kind: "attack" | "ability" | "photo"
): Promise<string> {
  const validationError = validateAvatarFile(file);
  if (validationError) {
    throw new Error(validationError);
  }

  const optimizedFile = await compressImageToBlob(
    file,
    kind === "photo" ? 360 : 280
  );

  const formData = new FormData();
  formData.append("file", optimizedFile);
  formData.append("kind", kind);

  const res = await fetch(`/api/characters/${characterId}/media`, {
    method: "POST",
    body: formData,
  });

  const json = await res.json().catch(() => ({}));
  if (!res.ok || !json.url) {
    throw new Error(json.error ?? "Falha ao enviar imagem para o servidor.");
  }

  return String(json.url);
}
