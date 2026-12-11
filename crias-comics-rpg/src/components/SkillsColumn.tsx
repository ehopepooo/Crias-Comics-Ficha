"use client";

import React, { useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronRight, Search, X } from "lucide-react";
import type {
  CharacterFullDTO,
  SkillDTO,
  TrainingLevelKey,
} from "@/types/rpg";
import {
  calculateSkillTotal,
  HERO_ATTRIBUTE_META,
  OFFICIAL_SKILLS,
  SKILL_CATALOG_MAP,
  TRAINING_LEVEL_OPTIONS,
  type SkillCatalogEntry,
} from "@/lib/rpg-rules";

interface SkillsColumnProps {
  character: CharacterFullDTO;
  onSkillChange: (
    skillId: string,
    patch: { training?: TrainingLevelKey; bonus?: number }
  ) => void;
}

export function SkillsColumn({ character, onSkillChange }: SkillsColumnProps) {
  const [selectedSkillInfo, setSelectedSkillInfo] =
    useState<SkillCatalogEntry | null>(null);
  const [onlyTrained, setOnlyTrained] = useState(false);
  const [guideOpen, setGuideOpen] = useState(false);
  const [guideQuery, setGuideQuery] = useState("");

  const orderedSkills = useMemo(() => {
    const sorted = [...character.skills].sort((a, b) => {
      const idxA = SKILL_CATALOG_MAP.get(a.name)?.index ?? 999;
      const idxB = SKILL_CATALOG_MAP.get(b.name)?.index ?? 999;
      if (idxA !== idxB) return idxA - idxB;
      return a.name.localeCompare(b.name, "pt-BR");
    });
    if (!onlyTrained) return sorted;
    return sorted.filter((s) => s.training !== "DESTREINADO");
  }, [character.skills, onlyTrained]);

  const trainedCount = useMemo(
    () => character.skills.filter((s) => s.training !== "DESTREINADO").length,
    [character.skills]
  );

  const filteredGuideSkills = useMemo(() => {
    const q = guideQuery.trim().toLowerCase();
    if (!q) return OFFICIAL_SKILLS;
    return OFFICIAL_SKILLS.filter(
      (s) =>
        s.name.toLowerCase().includes(q) ||
        HERO_ATTRIBUTE_META[s.attribute].label.toLowerCase().includes(q) ||
        s.explanation.toLowerCase().includes(q)
    );
  }, [guideQuery]);

  return (
    <section
      aria-label="Perícias do Herói"
      className="comic-panel flex flex-col overflow-hidden"
    >
      {/* Banner Vermelho Inclinado PERÍCIAS */}
      <div className="relative flex items-center justify-between border-b-[2.5px] border-comic-ink bg-comic-paper">
        <div
          className="relative z-10 inline-flex items-center border-r-[3px] border-comic-ink bg-comic-red px-4 py-1.5 pr-8 comic-halftone-red"
          style={{
            clipPath: "polygon(0 0, 100% 0, 90% 100%, 0 100%)",
          }}
        >
          <h2 className="comic-banner-title text-xl tracking-wider sm:text-2xl">
            PERÍCIAS
          </h2>
        </div>

        {/* Filtro Rápido Todas / Treinadas */}
        <div className="flex items-center gap-1.5 pr-2.5">
          <button
            type="button"
            onClick={() => setOnlyTrained(false)}
            className={`border-2 border-comic-ink px-2 py-0.5 font-display text-[10px] font-bold uppercase tracking-wider transition-colors ${
              !onlyTrained
                ? "bg-comic-charcoal text-white"
                : "bg-comic-paper-bright text-comic-ink hover:bg-comic-yellow"
            }`}
          >
            Todas ({character.skills.length})
          </button>
          <button
            type="button"
            onClick={() => setOnlyTrained(true)}
            className={`border-2 border-comic-ink px-2 py-0.5 font-display text-[10px] font-bold uppercase tracking-wider transition-colors ${
              onlyTrained
                ? "bg-comic-red text-white"
                : "bg-comic-paper-bright text-comic-ink hover:bg-comic-yellow"
            }`}
          >
            Treinadas ({trainedCount})
          </button>
        </div>
      </div>

      {/* Cabeçalho Escuro da Tabela de Perícias */}
      <div className="grid grid-cols-[minmax(0,1fr)_52px_96px_46px_46px] items-center gap-1.5 border-b-2 border-comic-ink bg-comic-charcoal px-2.5 py-1.5 font-display text-[11px] font-bold uppercase tracking-wider text-white sm:grid-cols-[minmax(0,1fr)_64px_104px_48px_48px]">
        <span>PERÍCIA</span>
        <span className="text-center">ATRIBUTO</span>
        <span className="text-center">TREINO</span>
        <span className="text-center">BÔNUS</span>
        <span className="text-right pr-1">TOTAL</span>
      </div>

      {/* Lista Compacta das 22 Perícias — SEM botões ou ícones de rolagem de dados */}
      <div className="divide-y divide-comic-ink/20 bg-comic-paper">
        {orderedSkills.length === 0 ? (
          <div className="px-4 py-8 text-center text-xs text-comic-muted">
            Nenhuma perícia treinada ainda. Altere o nível de treinamento na aba{" "}
            <strong className="text-comic-ink">Todas</strong>.
          </div>
        ) : (
          orderedSkills.map((skill: SkillDTO, idx: number) => {
            const attrMeta = HERO_ATTRIBUTE_META[skill.attribute];
            const attrValue = character[attrMeta.field];
            const total = calculateSkillTotal(
              skill.training,
              attrValue,
              skill.bonus
            );
            const catalogEntry = SKILL_CATALOG_MAP.get(skill.name) ?? null;

            return (
              <div
                key={skill.id}
                className={`grid grid-cols-[minmax(0,1fr)_52px_96px_46px_46px] items-center gap-1.5 px-2.5 py-[5px] transition-colors hover:bg-comic-yellow/25 sm:grid-cols-[minmax(0,1fr)_64px_104px_48px_48px] ${
                  idx % 2 === 1 ? "bg-comic-paper-alt/45" : "bg-comic-paper"
                }`}
              >
                {/* 1. Nome da Perícia (clicável -> modal explicativo) */}
                <button
                  type="button"
                  onClick={() =>
                    catalogEntry && setSelectedSkillInfo(catalogEntry)
                  }
                  className="truncate text-left font-sans text-xs font-bold text-comic-ink transition-colors hover:text-comic-red focus:outline-none focus-visible:underline sm:text-[13px]"
                  title={`Ver explicação de ${skill.name}`}
                >
                  {skill.name}
                </button>

                {/* 2. Atributo vinculado + valor atual */}
                <div className="flex flex-col items-center justify-center leading-none">
                  <span className="font-sans text-[10px] font-semibold text-comic-muted">
                    {attrMeta.code}
                  </span>
                  <span className="mt-0.5 font-sans text-[9px] font-bold tabular-nums text-comic-ink/70">
                    {attrValue >= 0 ? `+${attrValue}` : attrValue}
                  </span>
                </div>

                {/* 3. Treinamento (Destreinado, Treinado, Expert, Veterano) */}
                <select
                  aria-label={`Treinamento de ${skill.name}`}
                  value={skill.training}
                  onChange={(e) =>
                    onSkillChange(skill.id, {
                      training: e.target.value as TrainingLevelKey,
                    })
                  }
                  className={`h-6 w-full cursor-pointer rounded-[2px] border px-1 font-sans text-[11px] font-semibold transition-colors focus:border-comic-red focus:outline-none ${
                    skill.training === "VETERANO"
                      ? "border-comic-ink bg-comic-yellow text-comic-ink"
                      : skill.training === "EXPERT"
                        ? "border-comic-ink bg-comic-red/15 text-comic-red-dark"
                        : skill.training === "TREINADO"
                          ? "border-comic-ink/70 bg-comic-blue/15 text-comic-blue-dark"
                          : "border-comic-ink/35 bg-comic-paper-bright text-comic-muted"
                  }`}
                >
                  {TRAINING_LEVEL_OPTIONS.map((opt) => (
                    <option
                      key={opt.value}
                      value={opt.value}
                      className="bg-comic-paper text-comic-ink"
                    >
                      {opt.label}
                    </option>
                  ))}
                </select>

                {/* 4. Bônus editável */}
                <input
                  type="number"
                  aria-label={`Bônus de ${skill.name}`}
                  value={skill.bonus}
                  onChange={(e) => {
                    const val = parseInt(e.target.value, 10);
                    if (!Number.isNaN(val)) {
                      onSkillChange(skill.id, {
                        bonus: Math.max(-99, Math.min(999, val)),
                      });
                    }
                  }}
                  className="h-6 w-full rounded-[2px] border border-comic-ink/45 bg-comic-paper-bright px-1 text-center font-sans text-xs font-bold tabular-nums text-comic-ink focus:border-comic-red focus:bg-white focus:outline-none"
                />

                {/* 5. Total (somente leitura, auto-calculado, alinhado à direita) */}
                <div
                  aria-label={`Total de ${skill.name}`}
                  className={`pr-1 text-right font-display text-sm font-bold tabular-nums ${
                    total >= 6
                      ? "text-comic-red"
                      : total > 0
                        ? "text-comic-ink"
                        : "text-comic-muted"
                  }`}
                >
                  {total >= 0 ? `+${total}` : total}
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Faixa Inferior Amarela Envelhecida: MAIS PERÍCIAS */}
      <button
        type="button"
        onClick={() => setGuideOpen(true)}
        className="group flex w-full items-center justify-between border-t-[3px] border-comic-ink bg-comic-yellow px-3.5 py-2.5 text-left transition-colors hover:bg-[#F0C55A] comic-halftone-yellow focus:outline-none"
      >
        <div>
          <p className="font-display text-base font-bold italic uppercase leading-tight tracking-wide text-comic-ink">
            MAIS PERÍCIAS
          </p>
          <p className="font-sans text-[11px] font-semibold text-comic-ink/80">
            Consulte todas as 22 perícias e fórmulas de treinamento.
          </p>
        </div>
        <ChevronRight className="h-6 w-6 shrink-0 stroke-comic-ink stroke-[2.8] transition-transform group-hover:translate-x-1" />
      </button>

      {/* Modal Informativo da Perícia */}
      <AnimatePresence>
        {selectedSkillInfo && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setSelectedSkillInfo(null)}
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
              className="comic-panel relative w-full max-w-lg shadow-comic-lg"
            >
              <div className="comic-banner-red">
                <div>
                  <h3 className="comic-banner-title text-lg">
                    {selectedSkillInfo.name}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedSkillInfo(null)}
                  aria-label="Fechar"
                  className="border-2 border-comic-ink bg-comic-paper p-0.5 text-comic-ink hover:bg-comic-yellow"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="space-y-3.5 p-4">
                <span className="inline-flex items-center border-2 border-comic-ink bg-comic-yellow px-2.5 py-0.5 font-display text-xs font-bold uppercase tracking-wider text-comic-ink">
                  Atributo Vinculado:{" "}
                  {HERO_ATTRIBUTE_META[selectedSkillInfo.attribute].label} (
                  {selectedSkillInfo.attribute})
                </span>

                <p className="text-sm leading-relaxed text-comic-text">
                  {selectedSkillInfo.explanation}
                </p>

                <div className="comic-subpanel p-3.5">
                  <h4 className="font-display text-xs font-bold uppercase tracking-wider text-comic-red">
                    Exemplos de Uso em Jogo
                  </h4>
                  <ul className="mt-2 space-y-1.5 text-xs leading-relaxed text-comic-text">
                    {selectedSkillInfo.examples.map((ex, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <span className="mt-1.5 h-1.5 w-1.5 shrink-0 bg-comic-red" />
                        <span>{ex}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Modal: Guia Completo das 22 Perícias (acionado por MAIS PERÍCIAS) */}
      <AnimatePresence>
        {guideOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setGuideOpen(false)}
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
              className="comic-panel relative flex max-h-[88vh] w-full max-w-2xl flex-col shadow-comic-lg"
            >
              <div className="comic-banner-red">
                <h3 className="comic-banner-title text-base">
                  CATÁLOGO OFICIAL • 22 PERÍCIAS
                </h3>
                <button
                  type="button"
                  onClick={() => setGuideOpen(false)}
                  aria-label="Fechar guia"
                  className="border-2 border-comic-ink bg-comic-paper p-0.5 text-comic-ink hover:bg-comic-yellow"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="border-b-2 border-comic-ink bg-comic-yellow/55 p-3">
                <div className="mb-2 flex flex-wrap gap-x-4 gap-y-1 font-display text-[11px] font-bold uppercase text-comic-ink">
                  <span>Destreinado = 0</span>
                  <span>• Treinado = Atributo</span>
                  <span>• Expert = Atributo + 3</span>
                  <span>• Veterano = Atributo + 5</span>
                </div>
                <div className="relative">
                  <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-comic-muted" />
                  <input
                    type="text"
                    value={guideQuery}
                    onChange={(e) => setGuideQuery(e.target.value)}
                    placeholder="Filtrar perícia ou atributo..."
                    className="comic-input py-1.5 pl-8 text-xs"
                  />
                </div>
              </div>

              <div className="overflow-y-auto p-3 space-y-2">
                {filteredGuideSkills.map((entry) => (
                  <button
                    key={entry.name}
                    type="button"
                    onClick={() => {
                      setGuideOpen(false);
                      setSelectedSkillInfo(entry);
                    }}
                    className="comic-subpanel block w-full p-2.5 text-left transition-colors hover:bg-comic-yellow/25"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-display text-sm font-bold uppercase text-comic-ink">
                        {entry.name}
                      </span>
                      <span className="border border-comic-ink bg-comic-paper-alt px-1.5 py-0.5 font-display text-[10px] font-bold uppercase text-comic-ink">
                        {HERO_ATTRIBUTE_META[entry.attribute].label} (
                        {entry.attribute})
                      </span>
                    </div>
                    <p className="mt-1 text-xs leading-snug text-comic-muted">
                      {entry.explanation}
                    </p>
                  </button>
                ))}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
