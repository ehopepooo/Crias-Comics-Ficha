"use client";

import React, { useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Award,
  ChevronsRight,
  Footprints,
  Heart,
  HelpCircle,
  Shield,
  Star,
  Wind,
  X,
  Zap,
} from "lucide-react";
import type {
  CharacterFullDTO,
  HeroAttributeKey,
  HeroClassKey,
} from "@/types/rpg";
import {
  calculateBaseDefense,
  calculateFinalDefense,
  calculateInitiative,
  getFameCategory,
  HERO_ATTRIBUTE_META,
  HERO_ATTRIBUTES_ORDER,
  HERO_CLASS_OPTIONS,
  HEROISM_TUTORIAL_TEXT,
  HEROISM_TUTORIAL_TITLE,
} from "@/lib/rpg-rules";
import { HeroAvatar, TechCorners } from "@/components/HudChrome";

interface GeneralColumnProps {
  character: CharacterFullDTO;
  onFieldChange: <K extends keyof CharacterFullDTO>(
    field: K,
    value: CharacterFullDTO[K]
  ) => void;
  onOpenPhotoModal: () => void;
}

function getComicFameBadgeStyle(fameLevel: number): string {
  const clamped = Math.max(0, Math.min(10, Math.floor(fameLevel)));
  if (clamped <= 1) {
    return "bg-comic-paper-alt text-comic-ink";
  }
  if (clamped <= 3) {
    return "bg-[#D9EDD8] text-[#14532D]";
  }
  if (clamped <= 5) {
    return "bg-[#D9E7F4] text-[#1B3A57]";
  }
  if (clamped <= 7) {
    return "bg-comic-blue text-white";
  }
  if (clamped <= 9) {
    return "bg-comic-red text-white";
  }
  return "bg-comic-yellow text-comic-ink";
}

export function GeneralColumn({
  character,
  onFieldChange,
  onOpenPhotoModal,
}: GeneralColumnProps) {
  const [activeAttributeModal, setActiveAttributeModal] =
    useState<HeroAttributeKey | null>(null);
  const [heroismModalOpen, setHeroismModalOpen] = useState(false);

  const resistanceBarRef = useRef<HTMLDivElement | null>(null);
  const draggingResistanceRef = useRef(false);

  const pvPct = Math.max(
    0,
    Math.min(
      100,
      Math.round((character.pvCurrent / Math.max(1, character.pvMax)) * 100)
    )
  );
  const ppPct = Math.max(
    0,
    Math.min(
      100,
      Math.round((character.ppCurrent / Math.max(1, character.ppMax)) * 100)
    )
  );

  const baseDefense = calculateBaseDefense(character.velocidade);
  const finalDefense = calculateFinalDefense(
    character.velocidade,
    character.defenseBonus
  );
  const initiative = calculateInitiative(character.velocidade);
  const fameCategory = getFameCategory(character.fameLevel);
  const fameBadgeComicClass = getComicFameBadgeStyle(character.fameLevel);

  function updateResistanceFromClientX(clientX: number) {
    const bar = resistanceBarRef.current;
    if (!bar) return;
    const rect = bar.getBoundingClientRect();
    const ratio = (clientX - rect.left) / Math.max(1, rect.width);
    const clamped = Math.max(0, Math.min(100, Math.round(ratio * 100)));
    onFieldChange("resistance", clamped);
  }

  function handleResistancePointerDown(e: React.PointerEvent<HTMLDivElement>) {
    draggingResistanceRef.current = true;
    e.currentTarget.setPointerCapture(e.pointerId);
    updateResistanceFromClientX(e.clientX);
  }

  function handleResistancePointerMove(e: React.PointerEvent<HTMLDivElement>) {
    if (!draggingResistanceRef.current) return;
    updateResistanceFromClientX(e.clientX);
  }

  function handleResistancePointerUp(e: React.PointerEvent<HTMLDivElement>) {
    if (draggingResistanceRef.current) {
      draggingResistanceRef.current = false;
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
  }

  function toggleHeroismDot(index: number) {
    const bit = 1 << index;
    const nextMask = character.heroismMask ^ bit;
    onFieldChange("heroismMask", nextMask);
  }

  const activeAttrInfo = activeAttributeModal
    ? HERO_ATTRIBUTE_META[activeAttributeModal]
    : null;

  return (
    <section
      aria-label="Identidade e Atributos do Herói"
      className="flex flex-col gap-2.5"
    >
      {/* 1. PAINEL DE DESTAQUE DO HERÓI & IDENTIDADE */}
      <div className="grid grid-cols-12 gap-2.5">
        {/* Retrato em Quadro de Gibi (Protagonista em Destaque) */}
        <div className="relative col-span-5 shadow-comic">
          <HeroAvatar
            photoUrl={character.photoUrl}
            name={character.name}
            size="panel"
            editable
            onClick={onOpenPhotoModal}
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute left-1.5 top-1.5 border-2 border-comic-ink bg-comic-yellow px-1.5 py-0.5 font-display text-[9px] font-bold italic uppercase tracking-wider text-comic-ink shadow-comic-xs"
          >
            HERÓI
          </span>
        </div>

        {/* Painel IDENTIDADE */}
        <div className="comic-panel col-span-7 flex flex-col justify-between overflow-hidden">
          <TechCorners className="opacity-30" />
          {/* Faixa vermelha inclinada IDENTIDADE */}
          <div className="relative flex items-center bg-comic-paper">
            <div
              className="relative z-10 inline-flex items-center border-b-[2.5px] border-r-[2.5px] border-comic-ink bg-comic-red px-3 py-1 pr-5"
              style={{
                clipPath: "polygon(0 0, 100% 0, 88% 100%, 0 100%)",
              }}
            >
              <span className="comic-banner-title text-xs sm:text-sm">
                IDENTIDADE
              </span>
            </div>
            <div className="comic-halftone-paper h-full flex-1 border-b-[2.5px] border-comic-ink/20" />
          </div>

          <div className="flex flex-1 flex-col justify-between px-3 pb-2.5 pt-1.5">
            {/* Nome do Herói */}
            <div className="border-b-2 border-comic-ink pb-1">
              <input
                type="text"
                aria-label="Nome do Herói"
                value={character.name}
                onChange={(e) => onFieldChange("name", e.target.value)}
                placeholder="NOME DO HERÓI"
                className="w-full bg-transparent font-display text-2xl font-bold italic uppercase leading-tight tracking-tight text-comic-ink placeholder-[#8C8474] focus:bg-white/75 focus:outline-none sm:text-[26px]"
              />
            </div>

            {/* Nome Real (Identidade Secreta) */}
            <div className="mt-1.5 border-b border-comic-ink/25 pb-1.5">
              <label
                htmlFor="hero-secret-identity"
                className="block font-sans text-[11px] font-bold leading-none text-comic-muted"
              >
                Nome Real:
              </label>
              <input
                id="hero-secret-identity"
                type="text"
                value={character.secretIdentity}
                onChange={(e) =>
                  onFieldChange("secretIdentity", e.target.value)
                }
                placeholder="Nome civil do herói"
                className="mt-0.5 w-full bg-transparent font-sans text-xs font-semibold text-comic-ink placeholder-[#9A9282] focus:bg-white/80 focus:outline-none sm:text-[13px]"
              />
            </div>

            {/* Classe & Nível */}
            <div className="mt-1.5 grid grid-cols-12 items-end gap-2">
              <div className="col-span-8">
                <label
                  htmlFor="hero-class"
                  className="block font-sans text-[11px] font-bold leading-none text-comic-muted"
                >
                  Classe:
                </label>
                <select
                  id="hero-class"
                  value={character.heroClass}
                  onChange={(e) =>
                    onFieldChange("heroClass", e.target.value as HeroClassKey)
                  }
                  className="mt-0.5 w-full cursor-pointer border-b border-comic-ink/40 bg-transparent py-0.5 font-sans text-xs font-bold text-comic-ink focus:border-comic-red focus:bg-white focus:outline-none sm:text-[13px]"
                >
                  {HERO_CLASS_OPTIONS.map((opt) => (
                    <option
                      key={opt.value}
                      value={opt.value}
                      className="bg-comic-paper text-comic-ink"
                    >
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="col-span-4 flex items-center justify-end gap-1">
                <label
                  htmlFor="hero-level"
                  className="font-sans text-[11px] font-bold text-comic-muted"
                >
                  Nível:
                </label>
                <input
                  id="hero-level"
                  type="number"
                  min={1}
                  max={20}
                  value={character.level}
                  onChange={(e) => {
                    const n = parseInt(e.target.value, 10);
                    if (!Number.isNaN(n)) {
                      onFieldChange("level", Math.max(1, Math.min(20, n)));
                    }
                  }}
                  className="w-10 border-2 border-comic-ink bg-comic-yellow py-0.5 text-center font-display text-sm font-bold tabular-nums text-comic-ink focus:bg-white focus:outline-none"
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 2. PAINEL DE ATRIBUTOS (GRADE 3x2 COM DIVISÓRIAS NANQUIM) */}
      <div className="comic-panel overflow-hidden">
        <div className="comic-banner-red">
          <h2 className="comic-banner-title text-base tracking-wider">
            ATRIBUTOS
          </h2>
          <span className="font-sans text-[10px] font-semibold uppercase tracking-wide text-white/90">
            Clique no nome para detalhes
          </span>
        </div>

        <div className="grid grid-cols-3 bg-comic-ink gap-[2px]">
          {HERO_ATTRIBUTES_ORDER.map((attrCode) => {
            const meta = HERO_ATTRIBUTE_META[attrCode];
            const val = character[meta.field];
            const signed = val >= 0 ? `+${val}` : `${val}`;

            return (
              <div
                key={attrCode}
                className="group relative flex flex-col items-center justify-center bg-comic-paper px-2 py-2.5 transition-colors hover:bg-comic-paper-bright"
              >
                <button
                  type="button"
                  onClick={() => setActiveAttributeModal(attrCode)}
                  title={`Ver descrição de ${meta.label}`}
                  className="font-display text-xs font-bold uppercase tracking-wider text-comic-ink transition-colors hover:text-comic-red focus:outline-none focus-visible:underline"
                >
                  {meta.label}
                </button>

                <input
                  type="number"
                  aria-label={meta.label}
                  value={val}
                  onChange={(e) => {
                    const num = parseInt(e.target.value, 10);
                    if (!Number.isNaN(num)) {
                      onFieldChange(
                        meta.field,
                        Math.max(-20, Math.min(99, num))
                      );
                    }
                  }}
                  className="my-0.5 w-full bg-transparent text-center font-display text-3xl font-bold leading-none tabular-nums text-comic-ink focus:bg-white/80 focus:text-comic-red focus:outline-none"
                />

                <span className="font-sans text-xs font-bold tabular-nums text-comic-muted">
                  ({signed})
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* 3. PONTOS DE VIDA (PV) */}
      <div className="comic-panel flex overflow-hidden">
        {/* Ícone Coração em Quadro Bordado */}
        <div className="flex w-12 shrink-0 items-center justify-center border-r-[2.5px] border-comic-ink bg-comic-red comic-halftone-red sm:w-14">
          <Heart className="h-7 w-7 fill-comic-red stroke-comic-ink stroke-[2.2] drop-shadow-[1px_1px_0_#FAF7F0]" />
        </div>

        <div className="flex min-w-0 flex-1 flex-col">
          <div className="comic-banner-red py-1">
            <span className="comic-banner-title text-xs sm:text-[13px]">
              PONTOS DE VIDA (PV)
            </span>
          </div>

          <div className="flex items-center gap-2.5 bg-comic-paper px-2.5 py-2">
            {/* Barra Verde Vibrante Estilo HQ */}
            <div className="relative h-4 flex-1 overflow-hidden border-2 border-comic-ink bg-comic-charcoal">
              <motion.div
                initial={false}
                animate={{ width: `${pvPct}%` }}
                transition={{ type: "spring", stiffness: 220, damping: 26 }}
                className="relative h-full bg-comic-green"
              >
                <div
                  aria-hidden="true"
                  className="absolute inset-x-0 top-0 h-[3px] bg-[#64DF83]"
                />
              </motion.div>
            </div>

            {/* Leitura Editável Atual / Máximo */}
            <div className="flex shrink-0 items-center gap-0.5 font-display text-sm font-bold tabular-nums text-comic-ink">
              <input
                type="number"
                min={0}
                max={99999}
                aria-label="PV Atual"
                value={character.pvCurrent}
                onChange={(e) => {
                  const n = parseInt(e.target.value, 10);
                  if (!Number.isNaN(n)) {
                    onFieldChange(
                      "pvCurrent",
                      Math.max(0, Math.min(99999, n))
                    );
                  }
                }}
                className="w-11 border border-comic-ink/40 bg-comic-paper-bright px-1 py-0.5 text-center font-display text-sm font-bold text-comic-ink focus:border-comic-red focus:bg-white focus:outline-none"
              />
              <span className="px-0.5 text-comic-muted">/</span>
              <input
                type="number"
                min={1}
                max={99999}
                aria-label="PV Máximo"
                value={character.pvMax}
                onChange={(e) => {
                  const n = parseInt(e.target.value, 10);
                  if (!Number.isNaN(n)) {
                    onFieldChange("pvMax", Math.max(1, Math.min(99999, n)));
                  }
                }}
                className="w-11 border border-comic-ink/40 bg-comic-paper-bright px-1 py-0.5 text-center font-display text-sm font-bold text-comic-muted focus:border-comic-red focus:bg-white focus:text-comic-ink focus:outline-none"
              />
            </div>
          </div>
        </div>
      </div>

      {/* 4. PONTOS DE PODER (PP) */}
      <div className="comic-panel flex overflow-hidden">
        {/* Ícone Raio Amarelo em Quadro Azul Bordado */}
        <div className="flex w-12 shrink-0 items-center justify-center border-r-[2.5px] border-comic-ink bg-comic-blue comic-halftone-blue sm:w-14">
          <Zap className="h-7 w-7 fill-comic-yellow stroke-comic-ink stroke-[2]" />
        </div>

        <div className="flex min-w-0 flex-1 flex-col">
          <div className="comic-banner-red py-1">
            <span className="comic-banner-title text-xs sm:text-[13px]">
              PONTOS DE PODER (PP)
            </span>
          </div>

          <div className="flex items-center gap-2.5 bg-comic-paper px-2.5 py-2">
            {/* Barra Azul Tradicional de Quadrinhos (#315C85) */}
            <div className="relative h-4 flex-1 overflow-hidden border-2 border-comic-ink bg-comic-charcoal">
              <motion.div
                initial={false}
                animate={{ width: `${ppPct}%` }}
                transition={{ type: "spring", stiffness: 220, damping: 26 }}
                className="relative h-full bg-comic-blue"
              >
                <div
                  aria-hidden="true"
                  className="absolute inset-x-0 top-0 h-[3px] bg-[#5E93C2]"
                />
              </motion.div>
            </div>

            {/* Leitura Editável Atual / Máximo */}
            <div className="flex shrink-0 items-center gap-0.5 font-display text-sm font-bold tabular-nums text-comic-ink">
              <input
                type="number"
                min={0}
                max={99999}
                aria-label="PP Atual"
                value={character.ppCurrent}
                onChange={(e) => {
                  const n = parseInt(e.target.value, 10);
                  if (!Number.isNaN(n)) {
                    onFieldChange(
                      "ppCurrent",
                      Math.max(0, Math.min(99999, n))
                    );
                  }
                }}
                className="w-11 border border-comic-ink/40 bg-comic-paper-bright px-1 py-0.5 text-center font-display text-sm font-bold text-comic-ink focus:border-comic-blue focus:bg-white focus:outline-none"
              />
              <span className="px-0.5 text-comic-muted">/</span>
              <input
                type="number"
                min={0}
                max={99999}
                aria-label="PP Máximo"
                value={character.ppMax}
                onChange={(e) => {
                  const n = parseInt(e.target.value, 10);
                  if (!Number.isNaN(n)) {
                    onFieldChange("ppMax", Math.max(0, Math.min(99999, n)));
                  }
                }}
                className="w-11 border border-comic-ink/40 bg-comic-paper-bright px-1 py-0.5 text-center font-display text-sm font-bold text-comic-muted focus:border-comic-blue focus:bg-white focus:text-comic-ink focus:outline-none"
              />
            </div>
          </div>
        </div>
      </div>

      {/* 5. FAIXA DE COMBATE & MOVIMENTO (3 MINI PAINÉIS LADO A LADO) */}
      <div className="grid grid-cols-3 gap-2">
        {/* DEFESA */}
        <div className="comic-panel flex flex-col justify-between p-2 text-center">
          <span className="font-display text-[11px] font-bold uppercase tracking-wider text-comic-ink">
            DEFESA
          </span>

          <div className="my-1 flex items-center justify-center gap-1.5">
            <Shield className="h-6 w-6 shrink-0 fill-comic-paper-alt stroke-comic-ink stroke-[2]" />
            <span className="font-display text-2xl font-bold leading-none tabular-nums text-comic-ink">
              {finalDefense}
            </span>
          </div>

          <div className="flex items-center justify-center gap-1 border-t border-comic-ink/25 pt-1 text-[10px]">
            <span className="font-semibold text-comic-muted">
              {baseDefense}+
            </span>
            <input
              type="number"
              aria-label="Bônus de Defesa"
              value={character.defenseBonus}
              onChange={(e) => {
                const n = parseInt(e.target.value, 10);
                if (!Number.isNaN(n)) {
                  onFieldChange(
                    "defenseBonus",
                    Math.max(-99, Math.min(999, n))
                  );
                }
              }}
              className="w-10 border border-comic-ink bg-comic-paper-bright py-0.5 text-center font-display text-xs font-bold tabular-nums text-comic-ink focus:border-comic-red focus:bg-white focus:outline-none"
            />
          </div>
        </div>

        {/* INICIATIVA */}
        <div className="comic-panel flex flex-col justify-between p-2 text-center">
          <span className="font-display text-[11px] font-bold uppercase tracking-wider text-comic-ink">
            INICIATIVA
          </span>

          <div className="my-1 flex items-center justify-center gap-1">
            <ChevronsRight className="h-6 w-6 shrink-0 stroke-comic-ink stroke-[2.4]" />
            <span className="font-display text-2xl font-bold leading-none tabular-nums text-comic-ink">
              {initiative >= 0 ? `+${initiative}` : initiative}
            </span>
          </div>

          <div className="border-t border-comic-ink/25 pt-1 font-display text-[10px] font-semibold uppercase tracking-wide text-comic-muted">
            Auto (VEL)
          </div>
        </div>

        {/* MOVIMENTO / DESLOCAMENTO */}
        <div className="comic-panel flex flex-col justify-between p-2 text-center">
          <span className="font-display text-[11px] font-bold uppercase tracking-wider text-comic-ink">
            MOVIMENTO
          </span>

          <div className="my-1 flex items-center justify-center gap-0.5">
            <Footprints className="h-5 w-5 shrink-0 stroke-comic-ink stroke-[2]" />
            <input
              type="number"
              min={0}
              max={9999}
              aria-label="Deslocamento"
              value={character.movement}
              onChange={(e) => {
                const n = parseInt(e.target.value, 10);
                if (!Number.isNaN(n)) {
                  onFieldChange("movement", Math.max(0, Math.min(9999, n)));
                }
              }}
              className="w-10 bg-transparent text-center font-display text-2xl font-bold leading-none tabular-nums text-comic-ink focus:bg-white/80 focus:text-comic-red focus:outline-none"
            />
            <span className="font-display text-sm font-bold text-comic-ink">
              m
            </span>
          </div>

          <div className="flex items-center gap-1 border-t border-comic-ink/25 pt-1">
            <Wind className="h-3 w-3 shrink-0 text-comic-blue" />
            <input
              type="text"
              aria-label="Voo"
              value={character.flightMovement}
              onChange={(e) => onFieldChange("flightMovement", e.target.value)}
              placeholder="Voo"
              className="w-full border border-comic-ink/40 bg-comic-paper-bright px-1 py-0.5 text-center font-sans text-[10px] font-semibold text-comic-ink placeholder-[#8C8474] focus:border-comic-blue focus:bg-white focus:outline-none"
            />
          </div>
        </div>
      </div>

      {/* 6. RESISTÊNCIA & PONTOS DE HEROÍSMO */}
      <div className="grid grid-cols-12 gap-2">
        {/* Barra de Resistência — SEM nenhum valor numérico! */}
        <div className="comic-panel col-span-5 flex flex-col justify-between p-2.5">
          <div className="flex items-center justify-between gap-1">
            <span className="font-display text-[11px] font-bold uppercase tracking-wider text-comic-ink">
              RESISTÊNCIA
            </span>
            <span className="text-[9px] font-semibold uppercase text-comic-muted">
              Arraste
            </span>
          </div>

          <div
            ref={resistanceBarRef}
            role="slider"
            tabIndex={0}
            aria-label="Barra de Resistência"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={character.resistance}
            onPointerDown={handleResistancePointerDown}
            onPointerMove={handleResistancePointerMove}
            onPointerUp={handleResistancePointerUp}
            onKeyDown={(e) => {
              if (e.key === "ArrowLeft" || e.key === "ArrowDown") {
                e.preventDefault();
                onFieldChange(
                  "resistance",
                  Math.max(0, character.resistance - 10)
                );
              } else if (e.key === "ArrowRight" || e.key === "ArrowUp") {
                e.preventDefault();
                onFieldChange(
                  "resistance",
                  Math.min(100, character.resistance + 10)
                );
              }
            }}
            className="relative mt-2 h-5 w-full cursor-pointer select-none overflow-hidden border-2 border-comic-ink bg-comic-paper-alt touch-none"
          >
            <div
              style={{ width: `${character.resistance}%` }}
              className="h-full bg-comic-red transition-[width] duration-75"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 grid grid-cols-10"
            >
              {Array.from({ length: 10 }).map((_, idx) => (
                <div
                  key={idx}
                  className={idx < 9 ? "border-r border-comic-ink/55" : ""}
                />
              ))}
            </div>
          </div>
        </div>

        {/* Pontos de Heroísmo (5 fichas circulares clicáveis + modal tutorial exato) */}
        <div className="comic-panel col-span-7 flex flex-col justify-between p-2.5">
          <div className="flex items-center justify-between gap-1">
            <button
              type="button"
              onClick={() => setHeroismModalOpen(true)}
              className="inline-flex items-center gap-1 font-display text-[11px] font-bold uppercase tracking-wider text-comic-ink transition-colors hover:text-comic-red"
            >
              <span>HEROÍSMO</span>
              <HelpCircle className="h-3.5 w-3.5 text-comic-red" />
            </button>
            <span className="text-[9px] font-semibold uppercase text-comic-muted">
              +1d10 / ponto
            </span>
          </div>

          <div className="mt-2 flex items-center justify-between gap-1.5">
            <Star className="h-6 w-6 shrink-0 fill-comic-yellow stroke-comic-ink stroke-[2]" />

            <div
              className="flex items-center gap-1.5"
              role="group"
              aria-label="Pontos de Heroísmo"
            >
              {[0, 1, 2, 3, 4].map((dotIndex) => {
                const available = Boolean(
                  character.heroismMask & (1 << dotIndex)
                );
                return (
                  <button
                    key={dotIndex}
                    type="button"
                    aria-pressed={available}
                    aria-label={
                      available
                        ? `Ponto de Heroísmo ${dotIndex + 1} disponível — clique para gastar`
                        : `Ponto de Heroísmo ${dotIndex + 1} gasto — clique para recuperar`
                    }
                    onClick={() => toggleHeroismDot(dotIndex)}
                    className={`h-6 w-6 rounded-full border-2 border-comic-ink transition-transform active:scale-90 ${
                      available
                        ? "bg-comic-yellow shadow-[1.5px_1.5px_0_#080808]"
                        : "bg-comic-paper-bright hover:bg-comic-yellow/40"
                    }`}
                  />
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* 7. FAIXA DE FAMA (0 a 10 + Categoria Automática) */}
      <div className="comic-panel flex items-center justify-between gap-3 px-3 py-2">
        <div className="flex items-center gap-2">
          <div className="flex h-7 w-7 items-center justify-center border-2 border-comic-ink bg-comic-yellow text-comic-ink">
            <Award className="h-4 w-4 stroke-[2.2]" />
          </div>
          <label
            htmlFor="hero-fame-level"
            className="font-display text-xs font-bold uppercase tracking-wider text-comic-ink"
          >
            NÍVEL DE FAMA
          </label>
        </div>

        <div className="flex items-center gap-2">
          <span
            className={`border-2 border-comic-ink px-2.5 py-0.5 font-display text-[11px] font-bold italic uppercase tracking-wider shadow-[1.5px_1.5px_0_#080808] ${fameBadgeComicClass}`}
          >
            {fameCategory.label}
          </span>

          <input
            id="hero-fame-level"
            type="number"
            min={0}
            max={10}
            value={character.fameLevel}
            onChange={(e) => {
              const n = parseInt(e.target.value, 10);
              if (!Number.isNaN(n)) {
                onFieldChange("fameLevel", Math.max(0, Math.min(10, n)));
              }
            }}
            className="h-8 w-12 border-2 border-comic-ink bg-comic-paper-bright text-center font-display text-base font-bold tabular-nums text-comic-ink focus:border-comic-red focus:bg-white focus:outline-none"
          />
        </div>
      </div>

      {/* Modal: Descrição do Atributo */}
      <AnimatePresence>
        {activeAttrInfo && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setActiveAttributeModal(null)}
            role="dialog"
            aria-modal="true"
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.94, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94, y: 8 }}
              transition={{ duration: 0.15 }}
              onClick={(e) => e.stopPropagation()}
              className="comic-panel relative w-full max-w-md shadow-comic-lg"
            >
              <div className="comic-banner-red">
                <div className="flex items-center gap-2">
                  <span className="border-2 border-comic-ink bg-comic-yellow px-1.5 py-0.5 font-display text-xs font-bold text-comic-ink">
                    {activeAttrInfo.code}
                  </span>
                  <h3 className="comic-banner-title text-base">
                    {activeAttrInfo.label}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveAttributeModal(null)}
                  aria-label="Fechar"
                  className="border-2 border-comic-ink bg-comic-paper p-0.5 text-comic-ink hover:bg-comic-yellow"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="p-4">
                <p className="text-sm leading-relaxed text-comic-text">
                  {activeAttrInfo.description}
                </p>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Modal: Tutorial Pontos de Heroísmo (Texto Exato) */}
      <AnimatePresence>
        {heroismModalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setHeroismModalOpen(false)}
            role="dialog"
            aria-modal="true"
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.94, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94, y: 8 }}
              transition={{ duration: 0.15 }}
              onClick={(e) => e.stopPropagation()}
              className="comic-panel relative w-full max-w-md shadow-comic-lg"
            >
              <div className="comic-banner-red">
                <div className="flex items-center gap-2">
                  <Star className="h-4 w-4 fill-comic-yellow stroke-comic-ink stroke-[2]" />
                  <h3 className="comic-banner-title text-base">
                    {HEROISM_TUTORIAL_TITLE}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setHeroismModalOpen(false)}
                  aria-label="Fechar"
                  className="border-2 border-comic-ink bg-comic-paper p-0.5 text-comic-ink hover:bg-comic-yellow"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="p-4">
                <div className="comic-caption-yellow p-3.5">
                  <p className="text-sm font-medium leading-relaxed text-comic-ink">
                    {HEROISM_TUTORIAL_TEXT}
                  </p>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
