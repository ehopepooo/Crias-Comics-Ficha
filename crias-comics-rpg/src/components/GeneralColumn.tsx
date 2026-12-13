"use client";

import React, { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertTriangle,
  Award,
  ChevronsRight,
  Footprints,
  Heart,
  HelpCircle,
  Plus,
  Shield,
  Star,
  Trash2,
  Wind,
  X,
  Zap,
} from "lucide-react";
import type {
  CharacterFullDTO,
  HeroAttributeKey,
  HeroClassKey,
  ResistanceDTO,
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
import { COMIC_ICON_LIBRARY, getComicIcon } from "@/lib/comic-icons";
import { HeroAvatar, TechCorners } from "@/components/HudChrome";

interface GeneralColumnProps {
  character: CharacterFullDTO;
  onFieldChange: <K extends keyof CharacterFullDTO>(
    field: K,
    value: CharacterFullDTO[K]
  ) => void;
  onOpenPhotoModal: () => void;
  onAddResistance: (data: {
    damageType: string;
    value: number;
    iconKey: string;
  }) => Promise<void>;
  onUpdateResistance: (
    resistanceId: string,
    data: Partial<{ damageType: string; value: number; iconKey: string }>
  ) => Promise<void>;
  onDeleteResistance: (resistanceId: string) => Promise<void>;
}

export function GeneralColumn({
  character,
  onFieldChange,
  onOpenPhotoModal,
  onAddResistance,
  onUpdateResistance,
  onDeleteResistance,
}: GeneralColumnProps) {
  const [activeAttributeModal, setActiveAttributeModal] =
    useState<HeroAttributeKey | null>(null);
  const [heroismModalOpen, setHeroismModalOpen] = useState(false);

  // Estado local de rascunho para digitar números negativos facilmente na Fama
  const [fameDraft, setFameDraft] = useState(String(character.fameLevel));
  const [fameFocused, setFameFocused] = useState(false);

  useEffect(() => {
    if (!fameFocused) {
      setFameDraft(String(character.fameLevel));
    }
  }, [character.fameLevel, fameFocused]);

  // Modal CRUD de Resistências
  const [resModalOpen, setResModalOpen] = useState(false);
  const [editingResistance, setEditingResistance] =
    useState<ResistanceDTO | null>(null);
  const [resDamageType, setResDamageType] = useState("");
  const [resValue, setResValue] = useState("5");
  const [resIconKey, setResIconKey] = useState("flame");
  const [savingRes, setSavingRes] = useState(false);
  const [deletingRes, setDeletingRes] = useState(false);

  const pvPct = Math.max(
    0,
    Math.min(
      100,
      Math.round((character.pvCurrent / Math.max(1, character.pvMax)) * 100)
    )
  );
  const pvTemp = Math.max(0, character.pvCurrent - character.pvMax);

  const ppPct = Math.max(
    0,
    Math.min(
      100,
      Math.round((character.ppCurrent / Math.max(1, character.ppMax)) * 100)
    )
  );
  const ppTemp = Math.max(0, character.ppCurrent - character.ppMax);

  const baseDefense = calculateBaseDefense(character.velocidade);
  const finalDefense = calculateFinalDefense(
    character.velocidade,
    character.defenseBonus
  );
  const initiative = calculateInitiative(character.velocidade);
  const fameCategory = getFameCategory(character.fameLevel);

  function adjustPv(delta: number) {
    const next = Math.max(0, Math.min(99999, character.pvCurrent + delta));
    onFieldChange("pvCurrent", next);
  }

  function adjustPp(delta: number) {
    const next = Math.max(0, Math.min(99999, character.ppCurrent + delta));
    onFieldChange("ppCurrent", next);
  }

  function adjustFame(delta: number) {
    const next = Math.max(-10, Math.min(10, character.fameLevel + delta));
    onFieldChange("fameLevel", next);
  }

  function toggleHeroismDot(index: number) {
    const bit = 1 << index;
    const nextMask = character.heroismMask ^ bit;
    onFieldChange("heroismMask", nextMask);
  }

  function openNewResistanceModal() {
    setEditingResistance(null);
    setResDamageType("");
    setResValue("5");
    setResIconKey("flame");
    setResModalOpen(true);
  }

  function openEditResistanceModal(res: ResistanceDTO) {
    setEditingResistance(res);
    setResDamageType(res.damageType);
    setResValue(String(res.value));
    setResIconKey(res.iconKey || "shield");
    setResModalOpen(true);
  }

  async function handleResistanceSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!resDamageType.trim()) return;
    setSavingRes(true);
    try {
      const payload = {
        damageType: resDamageType.trim(),
        value: Math.max(0, Math.min(9999, parseInt(resValue, 10) || 0)),
        iconKey: resIconKey || "shield",
      };
      if (editingResistance) {
        await onUpdateResistance(editingResistance.id, payload);
      } else {
        await onAddResistance(payload);
      }
      setResModalOpen(false);
    } finally {
      setSavingRes(false);
    }
  }

  async function handleDeleteEditingResistance() {
    if (!editingResistance) return;
    setDeletingRes(true);
    try {
      await onDeleteResistance(editingResistance.id);
      setResModalOpen(false);
    } finally {
      setDeletingRes(false);
    }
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
                data-sync-field="name"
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
                data-sync-field="secretIdentity"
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
                  data-sync-field="heroClass"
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
                  data-sync-field="level"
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
                  data-sync-field={meta.field}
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

      {/* 3. PONTOS DE VIDA (PV) — Com controles -5, -1, +1, +5 e suporte a PV temporário */}
      <div className="comic-panel flex overflow-hidden">
        <div className="flex w-12 shrink-0 items-center justify-center border-r-[2.5px] border-comic-ink bg-comic-red comic-halftone-red sm:w-14">
          <Heart className="h-7 w-7 fill-comic-red stroke-comic-ink stroke-[2.2] drop-shadow-[1px_1px_0_#FAF7F0]" />
        </div>

        <div className="flex min-w-0 flex-1 flex-col">
          <div className="comic-banner-red py-1">
            <span className="comic-banner-title text-xs sm:text-[13px]">
              PONTOS DE VIDA (PV)
            </span>
            {pvTemp > 0 && (
              <span className="border border-comic-ink bg-comic-yellow px-1.5 py-0.5 font-display text-[10px] font-bold uppercase leading-none text-comic-ink">
                +{pvTemp} TEMP
              </span>
            )}
          </div>

          <div className="flex flex-col gap-1.5 bg-comic-paper px-2.5 py-2">
            <div className="flex items-center gap-2.5">
              {/* Barra Verde travada em 100% quando excede máximo */}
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
                  data-sync-field="pvCurrent"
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
                  className={`w-12 border bg-comic-paper-bright px-1 py-0.5 text-center font-display text-sm font-bold focus:border-comic-red focus:bg-white focus:outline-none ${
                    pvTemp > 0
                      ? "border-comic-green text-[#186A3B]"
                      : "border-comic-ink/40 text-comic-ink"
                  }`}
                />
                <span className="px-0.5 text-comic-muted">/</span>
                <input
                  type="number"
                  data-sync-field="pvMax"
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
                  className="w-12 border border-comic-ink/40 bg-comic-paper-bright px-1 py-0.5 text-center font-display text-sm font-bold text-comic-muted focus:border-comic-red focus:bg-white focus:text-comic-ink focus:outline-none"
                />
              </div>
            </div>

            {/* 4 Botões Compactos: -5, -1, +1, +5 */}
            <div className="grid grid-cols-4 gap-1">
              {(
                [
                  { delta: -5, label: "-5", tone: "minus" },
                  { delta: -1, label: "-1", tone: "minus" },
                  { delta: 1, label: "+1", tone: "plus" },
                  { delta: 5, label: "+5", tone: "plus" },
                ] as const
              ).map((btn) => (
                <button
                  key={btn.label}
                  type="button"
                  disabled={btn.delta < 0 && character.pvCurrent <= 0}
                  onClick={() => adjustPv(btn.delta)}
                  aria-label={`${btn.delta > 0 ? "Aumentar" : "Diminuir"} PV em ${Math.abs(btn.delta)}`}
                  className={`border-2 border-comic-ink py-0.5 font-display text-xs font-bold tabular-nums transition-all active:translate-y-[1px] disabled:cursor-not-allowed disabled:opacity-40 ${
                    btn.tone === "minus"
                      ? "bg-comic-paper-bright text-comic-red-dark hover:bg-comic-red hover:text-white"
                      : "bg-comic-green text-white hover:bg-[#1E873C]"
                  }`}
                >
                  {btn.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* 4. PONTOS DE PODER (PP) — Com controles -5, -1, +1, +5 e suporte a PP temporário */}
      <div className="comic-panel flex overflow-hidden">
        <div className="flex w-12 shrink-0 items-center justify-center border-r-[2.5px] border-comic-ink bg-comic-blue comic-halftone-blue sm:w-14">
          <Zap className="h-7 w-7 fill-comic-yellow stroke-comic-ink stroke-[2]" />
        </div>

        <div className="flex min-w-0 flex-1 flex-col">
          <div className="comic-banner-red py-1">
            <span className="comic-banner-title text-xs sm:text-[13px]">
              PONTOS DE PODER (PP)
            </span>
            {ppTemp > 0 && (
              <span className="border border-comic-ink bg-comic-yellow px-1.5 py-0.5 font-display text-[10px] font-bold uppercase leading-none text-comic-ink">
                +{ppTemp} TEMP
              </span>
            )}
          </div>

          <div className="flex flex-col gap-1.5 bg-comic-paper px-2.5 py-2">
            <div className="flex items-center gap-2.5">
              {/* Barra Azul travada em 100% quando excede máximo */}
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
                  data-sync-field="ppCurrent"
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
                  className={`w-12 border bg-comic-paper-bright px-1 py-0.5 text-center font-display text-sm font-bold focus:border-comic-blue focus:bg-white focus:outline-none ${
                    ppTemp > 0
                      ? "border-comic-blue text-comic-blue-dark"
                      : "border-comic-ink/40 text-comic-ink"
                  }`}
                />
                <span className="px-0.5 text-comic-muted">/</span>
                <input
                  type="number"
                  data-sync-field="ppMax"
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
                  className="w-12 border border-comic-ink/40 bg-comic-paper-bright px-1 py-0.5 text-center font-display text-sm font-bold text-comic-muted focus:border-comic-blue focus:bg-white focus:text-comic-ink focus:outline-none"
                />
              </div>
            </div>

            {/* 4 Botões Compactos: -5, -1, +1, +5 */}
            <div className="grid grid-cols-4 gap-1">
              {(
                [
                  { delta: -5, label: "-5", tone: "minus" },
                  { delta: -1, label: "-1", tone: "minus" },
                  { delta: 1, label: "+1", tone: "plus" },
                  { delta: 5, label: "+5", tone: "plus" },
                ] as const
              ).map((btn) => (
                <button
                  key={btn.label}
                  type="button"
                  disabled={btn.delta < 0 && character.ppCurrent <= 0}
                  onClick={() => adjustPp(btn.delta)}
                  aria-label={`${btn.delta > 0 ? "Aumentar" : "Diminuir"} PP em ${Math.abs(btn.delta)}`}
                  className={`border-2 border-comic-ink py-0.5 font-display text-xs font-bold tabular-nums transition-all active:translate-y-[1px] disabled:cursor-not-allowed disabled:opacity-40 ${
                    btn.tone === "minus"
                      ? "bg-comic-paper-bright text-comic-red-dark hover:bg-comic-red hover:text-white"
                      : "bg-comic-blue text-white hover:bg-comic-blue-dark"
                  }`}
                >
                  {btn.label}
                </button>
              ))}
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
              data-sync-field="defenseBonus"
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
              data-sync-field="movement"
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
              data-sync-field="flightMovement"
              aria-label="Voo"
              value={character.flightMovement}
              onChange={(e) => onFieldChange("flightMovement", e.target.value)}
              placeholder="Voo"
              className="w-full border border-comic-ink/40 bg-comic-paper-bright px-1 py-0.5 text-center font-sans text-[10px] font-semibold text-comic-ink placeholder-[#8C8474] focus:border-comic-blue focus:bg-white focus:outline-none"
            />
          </div>
        </div>
      </div>

      {/* 6. PONTOS DE HEROÍSMO */}
      <div className="comic-panel flex items-center justify-between gap-2 px-3 py-2">
        <div className="flex items-center gap-2">
          <Star className="h-5 w-5 shrink-0 fill-comic-yellow stroke-comic-ink stroke-[2]" />
          <div>
            <button
              type="button"
              onClick={() => setHeroismModalOpen(true)}
              className="inline-flex items-center gap-1 font-display text-xs font-bold uppercase tracking-wider text-comic-ink transition-colors hover:text-comic-red"
            >
              <span>PONTOS DE HEROÍSMO</span>
              <HelpCircle className="h-3.5 w-3.5 text-comic-red" />
            </button>
            <p className="text-[10px] font-semibold text-comic-muted">
              +1d10 por ponto gasto
            </p>
          </div>
        </div>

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

      {/* 7. RESISTÊNCIAS INDIVIDUAIS — Quadrados Compactos Lado a Lado (Estilo HQ) */}
      <div className="comic-panel overflow-hidden">
        <div className="comic-banner-red py-1">
          <span className="comic-banner-title text-xs sm:text-[13px]">
            RESISTÊNCIAS
          </span>
          <button
            type="button"
            onClick={openNewResistanceModal}
            className="comic-btn-yellow px-2 py-0.5 text-[10px]"
          >
            <Plus className="h-3 w-3 stroke-[2.8]" />
            Adicionar
          </button>
        </div>

        <div className="p-2">
          {character.resistances.length === 0 ? (
            <button
              type="button"
              onClick={openNewResistanceModal}
              className="flex w-full items-center justify-center gap-1.5 border-2 border-dashed border-comic-ink/35 bg-comic-paper-bright py-2.5 text-xs font-semibold text-comic-muted transition-colors hover:border-comic-ink hover:bg-comic-yellow/25 hover:text-comic-ink"
            >
              <Plus className="h-3.5 w-3.5 text-comic-red" />
              Nenhuma resistência registrada — clique para adicionar
            </button>
          ) : (
            <div className="grid grid-cols-4 gap-1.5 sm:grid-cols-5">
              {character.resistances.map((res) => {
                const iconEntry = getComicIcon(res.iconKey);
                const { Icon } = iconEntry;
                return (
                  <button
                    key={res.id}
                    type="button"
                    onClick={() => openEditResistanceModal(res)}
                    title={`${res.damageType}: Redução ${res.value} (clique para editar)`}
                    className="group flex aspect-square flex-col items-center justify-between border-2 border-comic-ink bg-comic-paper-bright p-1 text-center shadow-comic-xs transition-colors hover:bg-comic-yellow/35 focus:outline-none focus-visible:ring-2 focus-visible:ring-comic-red"
                  >
                    <div
                      className={`flex h-6 w-6 items-center justify-center border border-comic-ink ${iconEntry.bgClass}`}
                    >
                      <Icon
                        className={`h-3.5 w-3.5 stroke-[2.3] ${iconEntry.iconClass}`}
                      />
                    </div>
                    <span className="w-full truncate font-sans text-[10px] font-bold leading-tight text-comic-ink">
                      {res.damageType}
                    </span>
                    <span className="w-full border-t border-comic-ink/30 pt-0.5 font-display text-sm font-bold leading-none tabular-nums text-comic-red">
                      {res.value}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* 8. SISTEMA DE FAMA (-10 a +10 com Categoria & Penalidade Automáticas) */}
      <div className="comic-panel overflow-hidden">
        <div className="flex items-center justify-between gap-2 px-3 py-2">
          <div className="flex items-center gap-2">
            <div
              className={`flex h-7 w-7 shrink-0 items-center justify-center border-2 border-comic-ink ${
                fameCategory.isNegative
                  ? "bg-comic-red text-white"
                  : "bg-comic-yellow text-comic-ink"
              }`}
            >
              <Award className="h-4 w-4 stroke-[2.2]" />
            </div>
            <div>
              <label
                htmlFor="hero-fame-level"
                className="block font-display text-xs font-bold uppercase leading-tight tracking-wider text-comic-ink"
              >
                NÍVEL DE FAMA
              </label>
              <span
                className={`mt-0.5 inline-block border-2 border-comic-ink px-2 py-0.5 font-display text-[10px] font-bold italic uppercase leading-none tracking-wider shadow-[1.5px_1.5px_0_#080808] ${fameCategory.badgeClass}`}
              >
                {fameCategory.label}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-1">
            <button
              type="button"
              disabled={character.fameLevel <= -10}
              onClick={() => adjustFame(-1)}
              aria-label="Diminuir Fama em 1"
              className="h-8 border-2 border-comic-ink bg-comic-paper-bright px-2 font-display text-xs font-bold text-comic-red-dark transition-colors hover:bg-comic-red hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
            >
              -1
            </button>
            <input
              id="hero-fame-level"
              data-sync-field="fameLevel"
              type="text"
              inputMode="numeric"
              value={
                fameFocused
                  ? fameDraft
                  : character.fameLevel > 0
                    ? `+${character.fameLevel}`
                    : String(character.fameLevel)
              }
              onFocus={(e) => {
                setFameFocused(true);
                setFameDraft(String(character.fameLevel));
                e.currentTarget.select();
              }}
              onChange={(e) => {
                const raw = e.target.value;
                if (!/^-?\d*$/.test(raw)) return;
                setFameDraft(raw);
                if (raw !== "" && raw !== "-") {
                  const n = parseInt(raw, 10);
                  if (!Number.isNaN(n)) {
                    onFieldChange("fameLevel", Math.max(-10, Math.min(10, n)));
                  }
                }
              }}
              onBlur={() => {
                setFameFocused(false);
                const n = parseInt(fameDraft, 10);
                if (Number.isNaN(n)) {
                  setFameDraft(String(character.fameLevel));
                } else {
                  const clamped = Math.max(-10, Math.min(10, n));
                  setFameDraft(String(clamped));
                  onFieldChange("fameLevel", clamped);
                }
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter") e.currentTarget.blur();
              }}
              className="h-8 w-12 border-2 border-comic-ink bg-comic-paper-bright text-center font-display text-base font-bold tabular-nums text-comic-ink focus:border-comic-red focus:bg-white focus:outline-none"
            />
            <button
              type="button"
              disabled={character.fameLevel >= 10}
              onClick={() => adjustFame(1)}
              aria-label="Aumentar Fama em 1"
              className="h-8 border-2 border-comic-ink bg-comic-yellow px-2 font-display text-xs font-bold text-comic-ink transition-colors hover:bg-[#F0C55A] disabled:cursor-not-allowed disabled:opacity-40"
            >
              +1
            </button>
          </div>
        </div>

        {/* Faixa de Penalidade da Fama */}
        <div
          className={`border-t-2 border-comic-ink px-3 py-1.5 text-[11px] ${
            fameCategory.isNegative
              ? "bg-comic-red/15 text-comic-red-dark"
              : "bg-comic-paper-alt/60 text-comic-muted"
          }`}
        >
          {fameCategory.isNegative ? (
            <div className="flex items-start gap-1.5">
              <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-comic-red" />
              <p className="leading-snug">
                <strong className="font-display uppercase tracking-wide text-comic-red">
                  Penalidade: {fameCategory.penalty}
                </strong>{" "}
                — aplicada a testes sociais ligados à reputação pública.
              </p>
            </div>
          ) : (
            <p className="font-semibold">
              <span className="font-display uppercase tracking-wide text-comic-ink">
                Penalidade: Nenhuma
              </span>{" "}
              (escala -10 a +10)
            </p>
          )}
        </div>
      </div>

      {/* Modal: Criar / Editar Resistência Individual */}
      <AnimatePresence>
        {resModalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setResModalOpen(false)}
            role="dialog"
            aria-modal="true"
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.94, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94, y: 10 }}
              transition={{ duration: 0.15 }}
              onClick={(e) => e.stopPropagation()}
              className="comic-panel relative max-h-[90vh] w-full max-w-md overflow-y-auto shadow-comic-lg"
            >
              <div className="comic-banner-red sticky top-0 z-10">
                <h3 className="comic-banner-title text-base">
                  {editingResistance
                    ? "EDITAR RESISTÊNCIA"
                    : "ADICIONAR RESISTÊNCIA"}
                </h3>
                <button
                  type="button"
                  onClick={() => setResModalOpen(false)}
                  aria-label="Fechar"
                  className="border-2 border-comic-ink bg-comic-paper p-0.5 text-comic-ink hover:bg-comic-yellow"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <form onSubmit={handleResistanceSubmit} className="space-y-3.5 p-4">
                <div className="grid grid-cols-12 gap-3">
                  <div className="col-span-8">
                    <label className="mb-1 block font-display text-xs font-bold uppercase tracking-wider text-comic-ink">
                      Tipo de Dano *
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={50}
                      value={resDamageType}
                      onChange={(e) => setResDamageType(e.target.value)}
                      placeholder="Ex.: Fogo, Eletricidade, Frio..."
                      className="comic-input text-sm"
                    />
                  </div>
                  <div className="col-span-4">
                    <label className="mb-1 block font-display text-xs font-bold uppercase tracking-wider text-comic-red">
                      Redução *
                    </label>
                    <input
                      type="number"
                      required
                      min={0}
                      max={9999}
                      value={resValue}
                      onChange={(e) => setResValue(e.target.value)}
                      className="comic-input text-center font-display text-sm font-bold tabular-nums"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1.5 block font-display text-xs font-bold uppercase tracking-wider text-comic-ink">
                    Ícone da Resistência
                  </label>
                  <div className="grid grid-cols-5 gap-1.5">
                    {COMIC_ICON_LIBRARY.map((opt) => {
                      const { Icon } = opt;
                      const selected = resIconKey === opt.key;
                      return (
                        <button
                          key={opt.key}
                          type="button"
                          onClick={() => setResIconKey(opt.key)}
                          title={opt.label}
                          className={`flex flex-col items-center gap-0.5 border-2 p-1.5 transition-all ${
                            selected
                              ? "border-comic-red bg-comic-yellow shadow-comic-xs"
                              : "border-comic-ink/40 bg-comic-paper-bright hover:border-comic-ink hover:bg-comic-yellow/25"
                          }`}
                        >
                          <div
                            className={`flex h-6 w-6 items-center justify-center border border-comic-ink ${opt.bgClass}`}
                          >
                            <Icon
                              className={`h-3.5 w-3.5 stroke-[2.2] ${opt.iconClass}`}
                            />
                          </div>
                          <span className="w-full truncate text-center text-[9px] font-bold text-comic-ink">
                            {opt.label.split(" ")[0]}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 border-t-2 border-comic-ink/20 pt-3">
                  {editingResistance ? (
                    <button
                      type="button"
                      disabled={deletingRes || savingRes}
                      onClick={() => void handleDeleteEditingResistance()}
                      className="comic-btn-danger px-2.5 py-1.5 text-[11px]"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      {deletingRes ? "Excluindo..." : "Excluir"}
                    </button>
                  ) : (
                    <span />
                  )}

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setResModalOpen(false)}
                      className="comic-btn-paper"
                    >
                      Cancelar
                    </button>
                    <button
                      type="submit"
                      disabled={savingRes || deletingRes}
                      className="comic-btn-red"
                    >
                      {savingRes ? "Salvando..." : "Salvar"}
                    </button>
                  </div>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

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
