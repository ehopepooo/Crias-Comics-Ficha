-- ============================================================================
-- CRIAS COMICS RPG — MIGRAÇÃO DO MODO DE COMBATE (ESCUDO DO MESTRE)
-- ============================================================================
-- Seguro para rodar diretamente no SQL Editor do Supabase em bancos já ativos.
-- NÃO altera nem remove nenhum usuário ou personagem já cadastrado.
-- ============================================================================

-- Enum de tipo de participante no combate
DO $$ BEGIN
    CREATE TYPE "CombatParticipantType" AS ENUM ('PLAYER', 'ENEMY');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- Tabela: CombatEncounter (Estado persistente do combate no Escudo do Mestre)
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

-- Tabela: CombatParticipant (Participantes do combate: jogadores sincronizados + inimigos manuais)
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

-- Índices e Restrições Únicas
CREATE UNIQUE INDEX IF NOT EXISTS "CombatEncounter_key_key"
    ON "CombatEncounter"("key");

CREATE UNIQUE INDEX IF NOT EXISTS "CombatParticipant_characterId_key"
    ON "CombatParticipant"("characterId");

CREATE INDEX IF NOT EXISTS "CombatParticipant_encounterId_idx"
    ON "CombatParticipant"("encounterId");

-- Chaves Estrangeiras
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

-- ============================================================================
-- SUPABASE REALTIME — SINCRONIZAÇÃO DO COMBATE ENTRE SESSÕES DO MESTRE
-- ============================================================================
ALTER TABLE "CombatEncounter" REPLICA IDENTITY FULL;
ALTER TABLE "CombatParticipant" REPLICA IDENTITY FULL;

DO $$ BEGIN
    ALTER PUBLICATION supabase_realtime ADD TABLE "CombatEncounter";
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
    ALTER PUBLICATION supabase_realtime ADD TABLE "CombatParticipant";
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
