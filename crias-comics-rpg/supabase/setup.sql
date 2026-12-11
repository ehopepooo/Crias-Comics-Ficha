-- ============================================================================
-- CRIAS COMICS RPG — SCRIPT DE CRIAÇÃO DO BANCO NO SUPABASE (POSTGRESQL)
-- ============================================================================
-- Como usar:
-- 1. No painel do Supabase, abra "SQL Editor" no menu lateral esquerdo.
-- 2. Clique em "New query", cole todo este arquivo e clique em "Run".
-- 3. Este script cria todos os tipos, tabelas, restrições (1 ficha por jogador),
--    índices e habilita o Supabase Realtime para sincronização bidirecional.
-- ============================================================================

-- Enums
DO $$ BEGIN
    CREATE TYPE "UserRole" AS ENUM ('PLAYER', 'GM');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
    CREATE TYPE "HeroClass" AS ENUM ('SENTINELA', 'ESTRATEGISTA', 'EXTRAORDINARIO');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
    CREATE TYPE "HeroAttribute" AS ENUM ('FOR', 'VEL', 'MEN', 'POD', 'VIG', 'CAR');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
    CREATE TYPE "TrainingLevel" AS ENUM ('DESTREINADO', 'TREINADO', 'EXPERT', 'VETERANO');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- Tabela: User
CREATE TABLE IF NOT EXISTS "User" (
    "id" TEXT NOT NULL,
    "username" TEXT NOT NULL,
    "email" TEXT,
    "passwordHash" TEXT NOT NULL,
    "role" "UserRole" NOT NULL DEFAULT 'PLAYER',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- Tabela: Character (Relação estrita 1:1 com User via UNIQUE em userId)
CREATE TABLE IF NOT EXISTS "Character" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "photoUrl" TEXT,
    "name" TEXT NOT NULL DEFAULT 'Novo Herói',
    "secretIdentity" TEXT NOT NULL DEFAULT '',
    "heroClass" "HeroClass" NOT NULL DEFAULT 'SENTINELA',
    "level" INTEGER NOT NULL DEFAULT 1,
    "forca" INTEGER NOT NULL DEFAULT 0,
    "velocidade" INTEGER NOT NULL DEFAULT 0,
    "mente" INTEGER NOT NULL DEFAULT 0,
    "poder" INTEGER NOT NULL DEFAULT 0,
    "vigor" INTEGER NOT NULL DEFAULT 0,
    "carisma" INTEGER NOT NULL DEFAULT 0,
    "pvCurrent" INTEGER NOT NULL DEFAULT 30,
    "pvMax" INTEGER NOT NULL DEFAULT 30,
    "ppCurrent" INTEGER NOT NULL DEFAULT 15,
    "ppMax" INTEGER NOT NULL DEFAULT 15,
    "defenseBonus" INTEGER NOT NULL DEFAULT 0,
    "movement" INTEGER NOT NULL DEFAULT 9,
    "flightMovement" TEXT NOT NULL DEFAULT '',
    "resistance" INTEGER NOT NULL DEFAULT 100,
    "heroismMask" INTEGER NOT NULL DEFAULT 31,
    "fameLevel" INTEGER NOT NULL DEFAULT 0,
    "notes" TEXT NOT NULL DEFAULT '',
    "personality" TEXT NOT NULL DEFAULT '',
    "appearance" TEXT NOT NULL DEFAULT '',
    "background" TEXT NOT NULL DEFAULT '',
    "objective" TEXT NOT NULL DEFAULT '',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Character_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "Character_level_check" CHECK ("level" >= 1 AND "level" <= 20),
    CONSTRAINT "Character_fameLevel_check" CHECK ("fameLevel" >= 0 AND "fameLevel" <= 10),
    CONSTRAINT "Character_resistance_check" CHECK ("resistance" >= 0 AND "resistance" <= 100),
    CONSTRAINT "Character_heroismMask_check" CHECK ("heroismMask" >= 0 AND "heroismMask" <= 31)
);

-- Tabela: Skill (22 perícias oficiais por personagem)
CREATE TABLE IF NOT EXISTS "Skill" (
    "id" TEXT NOT NULL,
    "characterId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "attribute" "HeroAttribute" NOT NULL,
    "training" "TrainingLevel" NOT NULL DEFAULT 'DESTREINADO',
    "bonus" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "Skill_pkey" PRIMARY KEY ("id")
);

-- Tabela: Attack (Aba Combate)
CREATE TABLE IF NOT EXISTS "Attack" (
    "id" TEXT NOT NULL,
    "characterId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "damage" TEXT NOT NULL DEFAULT '',
    "critValue" TEXT NOT NULL DEFAULT '20',
    "damageType" TEXT NOT NULL DEFAULT '',
    "range" TEXT NOT NULL DEFAULT 'Corpo a corpo',
    "skillName" TEXT NOT NULL DEFAULT 'Briga',
    "description" TEXT NOT NULL DEFAULT '',
    "order" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Attack_pkey" PRIMARY KEY ("id")
);

-- Tabela: Ability (Aba Habilidades)
CREATE TABLE IF NOT EXISTS "Ability" (
    "id" TEXT NOT NULL,
    "characterId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "ppCost" INTEGER NOT NULL DEFAULT 0,
    "description" TEXT NOT NULL DEFAULT '',
    "order" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Ability_pkey" PRIMARY KEY ("id")
);

-- Índices e Restrições Únicas
CREATE UNIQUE INDEX IF NOT EXISTS "User_username_key" ON "User"("username");
CREATE UNIQUE INDEX IF NOT EXISTS "User_email_key" ON "User"("email");
CREATE UNIQUE INDEX IF NOT EXISTS "Character_userId_key" ON "Character"("userId");
CREATE INDEX IF NOT EXISTS "Skill_characterId_idx" ON "Skill"("characterId");
CREATE UNIQUE INDEX IF NOT EXISTS "Skill_characterId_name_key" ON "Skill"("characterId", "name");
CREATE INDEX IF NOT EXISTS "Attack_characterId_order_idx" ON "Attack"("characterId", "order");
CREATE INDEX IF NOT EXISTS "Ability_characterId_order_idx" ON "Ability"("characterId", "order");

-- Chaves Estrangeiras
DO $$ BEGIN
    ALTER TABLE "Character"
        ADD CONSTRAINT "Character_userId_fkey"
        FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
    ALTER TABLE "Skill"
        ADD CONSTRAINT "Skill_characterId_fkey"
        FOREIGN KEY ("characterId") REFERENCES "Character"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
    ALTER TABLE "Attack"
        ADD CONSTRAINT "Attack_characterId_fkey"
        FOREIGN KEY ("characterId") REFERENCES "Character"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
    ALTER TABLE "Ability"
        ADD CONSTRAINT "Ability_characterId_fkey"
        FOREIGN KEY ("characterId") REFERENCES "Character"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- ============================================================================
-- SUPABASE REALTIME — SINCRONIZAÇÃO BIDIRECIONAL EM TEMPO REAL
-- ============================================================================
ALTER TABLE "Character" REPLICA IDENTITY FULL;
ALTER TABLE "Skill" REPLICA IDENTITY FULL;
ALTER TABLE "Attack" REPLICA IDENTITY FULL;
ALTER TABLE "Ability" REPLICA IDENTITY FULL;

DO $$ BEGIN
    ALTER PUBLICATION supabase_realtime ADD TABLE "Character";
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
    ALTER PUBLICATION supabase_realtime ADD TABLE "Skill";
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
    ALTER PUBLICATION supabase_realtime ADD TABLE "Attack";
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
    ALTER PUBLICATION supabase_realtime ADD TABLE "Ability";
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
