-- ============================================================================
-- CRIAS COMICS RPG — MIGRAÇÃO INCREMENTAL DE ATUALIZAÇÕES (SEGURA / NÃO DESTRUTIVA)
-- ============================================================================
-- Rode diretamente no SQL Editor do Supabase.
-- Preserva 100% dos usuários, fichas, perícias, ataques, habilidades e combates
-- já cadastrados.
-- ============================================================================

-- 1. Vínculo de campanha na ficha (permite "Remover da campanha" sem excluir o personagem)
ALTER TABLE "Character"
  ADD COLUMN IF NOT EXISTS "inCampaign" BOOLEAN NOT NULL DEFAULT true;

-- 2. Atualização da escala de Fama de -10 até +10
ALTER TABLE "Character"
  DROP CONSTRAINT IF EXISTS "Character_fameLevel_check";

ALTER TABLE "Character"
  ADD CONSTRAINT "Character_fameLevel_check"
  CHECK ("fameLevel" >= -10 AND "fameLevel" <= 10);

-- 3. Personalização de ícones e imagens em Ataques e Habilidades
ALTER TABLE "Attack"
  ADD COLUMN IF NOT EXISTS "iconKey" TEXT,
  ADD COLUMN IF NOT EXISTS "imageUrl" TEXT;

ALTER TABLE "Ability"
  ADD COLUMN IF NOT EXISTS "iconKey" TEXT,
  ADD COLUMN IF NOT EXISTS "imageUrl" TEXT;

-- 4. Nova tabela de Resistências individuais por tipo de dano
CREATE TABLE IF NOT EXISTS "Resistance" (
    "id" TEXT NOT NULL,
    "characterId" TEXT NOT NULL,
    "damageType" TEXT NOT NULL,
    "value" INTEGER NOT NULL DEFAULT 0,
    "iconKey" TEXT NOT NULL DEFAULT 'shield',
    "order" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Resistance_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "Resistance_characterId_order_idx"
  ON "Resistance"("characterId", "order");

DO $$ BEGIN
    ALTER TABLE "Resistance"
        ADD CONSTRAINT "Resistance_characterId_fkey"
        FOREIGN KEY ("characterId") REFERENCES "Character"("id")
        ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- 5. Garantir tabelas do Modo de Combate caso ainda não existam
DO $$ BEGIN
    CREATE TYPE "CombatParticipantType" AS ENUM ('PLAYER', 'ENEMY');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

CREATE TABLE IF NOT EXISTS "CombatEncounter" (
    "id" TEXT NOT NULL,
    "key" TEXT NOT NULL DEFAULT 'default',
    "isActive" BOOLEAN NOT NULL DEFAULT false,
    "round" INTEGER NOT NULL DEFAULT 1,
    "currentParticipantId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "CombatEncounter_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "CombatParticipant" (
    "id" TEXT NOT NULL,
    "encounterId" TEXT NOT NULL,
    "type" "CombatParticipantType" NOT NULL,
    "characterId" TEXT,
    "name" TEXT NOT NULL DEFAULT '',
    "fixedInitiative" INTEGER NOT NULL DEFAULT 0,
    "pvCurrent" INTEGER NOT NULL DEFAULT 20,
    "pvMax" INTEGER NOT NULL DEFAULT 20,
    "movement" INTEGER NOT NULL DEFAULT 9,
    "initiativeRoll" INTEGER NOT NULL DEFAULT 0,
    "tieBreakerOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "CombatParticipant_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "CombatEncounter_key_key" ON "CombatEncounter"("key");
CREATE UNIQUE INDEX IF NOT EXISTS "CombatParticipant_characterId_key" ON "CombatParticipant"("characterId");
CREATE INDEX IF NOT EXISTS "CombatParticipant_encounterId_idx" ON "CombatParticipant"("encounterId");

DO $$ BEGIN
    ALTER TABLE "CombatParticipant"
        ADD CONSTRAINT "CombatParticipant_encounterId_fkey"
        FOREIGN KEY ("encounterId") REFERENCES "CombatEncounter"("id")
        ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
    ALTER TABLE "CombatParticipant"
        ADD CONSTRAINT "CombatParticipant_characterId_fkey"
        FOREIGN KEY ("characterId") REFERENCES "Character"("id")
        ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- 6. Supabase Realtime nas tabelas relevantes (incluindo Resistance e Combate)
ALTER TABLE "Character" REPLICA IDENTITY FULL;
ALTER TABLE "Skill" REPLICA IDENTITY FULL;
ALTER TABLE "Attack" REPLICA IDENTITY FULL;
ALTER TABLE "Ability" REPLICA IDENTITY FULL;
ALTER TABLE "Resistance" REPLICA IDENTITY FULL;
ALTER TABLE "CombatEncounter" REPLICA IDENTITY FULL;
ALTER TABLE "CombatParticipant" REPLICA IDENTITY FULL;

DO $$
DECLARE
  tbl TEXT;
BEGIN
  FOREACH tbl IN ARRAY ARRAY[
    'Character',
    'Skill',
    'Attack',
    'Ability',
    'Resistance',
    'CombatEncounter',
    'CombatParticipant'
  ] LOOP
    IF NOT EXISTS (
      SELECT 1
      FROM pg_publication_tables
      WHERE pubname = 'supabase_realtime'
        AND schemaname = 'public'
        AND tablename = tbl
    ) THEN
      EXECUTE format('ALTER PUBLICATION supabase_realtime ADD TABLE %I', tbl);
    END IF;
  END LOOP;
END;
$$;

-- 7. Bucket público do Supabase Storage para imagens de ataques, habilidades e retratos
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'crias-media',
  'crias-media',
  true,
  5242880,
  ARRAY['image/jpeg', 'image/png', 'image/webp']
)
ON CONFLICT (id) DO UPDATE
  SET public = true,
      file_size_limit = EXCLUDED.file_size_limit,
      allowed_mime_types = EXCLUDED.allowed_mime_types;

DROP POLICY IF EXISTS "crias_media_public_read" ON storage.objects;
CREATE POLICY "crias_media_public_read"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'crias-media');

DROP POLICY IF EXISTS "crias_media_upload" ON storage.objects;
CREATE POLICY "crias_media_upload"
  ON storage.objects FOR INSERT
  WITH CHECK (bucket_id = 'crias-media');

DROP POLICY IF EXISTS "crias_media_update" ON storage.objects;
CREATE POLICY "crias_media_update"
  ON storage.objects FOR UPDATE
  USING (bucket_id = 'crias-media')
  WITH CHECK (bucket_id = 'crias-media');

DROP POLICY IF EXISTS "crias_media_delete" ON storage.objects;
CREATE POLICY "crias_media_delete"
  ON storage.objects FOR DELETE
  USING (bucket_id = 'crias-media');
