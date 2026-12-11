import { z } from "zod";

export const heroClassSchema = z.enum([
  "SENTINELA",
  "ESTRATEGISTA",
  "EXTRAORDINARIO",
]);

export const trainingLevelSchema = z.enum([
  "DESTREINADO",
  "TREINADO",
  "EXPERT",
  "VETERANO",
]);

export const photoUrlSchema = z
  .string()
  .trim()
  .nullable()
  .refine(
    (val) => {
      if (val === null || val === "") return true;
      if (
        /^data:image\/(jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=]+$/i.test(val)
      ) {
        return val.length <= 750_000;
      }
      try {
        const parsed = new URL(val);
        return parsed.protocol === "https:" || parsed.protocol === "http:";
      } catch {
        return false;
      }
    },
    {
      message:
        "Formato de imagem inválido ou arquivo muito grande. Use JPG, PNG, WebP (comprimido) ou URL válida.",
    }
  );
