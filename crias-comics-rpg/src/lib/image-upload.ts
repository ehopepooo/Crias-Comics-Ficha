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
