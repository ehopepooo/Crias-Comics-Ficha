"use client";

import React, { useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ChevronDown,
  Edit3,
  Pencil,
  Plus,
  Sparkles,
  Star,
  Swords,
  Trash2,
  X,
} from "lucide-react";
import type { AbilityDTO, AttackDTO, CharacterFullDTO } from "@/types/rpg";
import {
  calculateSkillTotal,
  HERO_ATTRIBUTE_META,
  OFFICIAL_SKILLS,
} from "@/lib/rpg-rules";
import { ConfirmDeleteModal } from "@/components/HudChrome";

type NavView = "combate" | "habilidades" | "historia" | "anotacoes";

interface NavigationColumnProps {
  character: CharacterFullDTO;
  onFieldChange: <K extends keyof CharacterFullDTO>(
    field: K,
    value: CharacterFullDTO[K]
  ) => void;
  onAddAttack: (data: {
    name: string;
    damage: string;
    critValue: string;
    damageType: string;
    range: string;
    skillName: string;
    description: string;
  }) => Promise<void>;
  onUpdateAttack: (
    attackId: string,
    data: Partial<{
      name: string;
      damage: string;
      critValue: string;
      damageType: string;
      range: string;
      skillName: string;
      description: string;
    }>
  ) => Promise<void>;
  onDeleteAttack: (attackId: string) => Promise<void>;
  onAddAbility: (data: {
    name: string;
    ppCost: number;
    description: string;
  }) => Promise<void>;
  onUpdateAbility: (
    abilityId: string,
    data: Partial<{
      name: string;
      ppCost: number;
      description: string;
    }>
  ) => Promise<void>;
  onDeleteAbility: (abilityId: string) => Promise<void>;
}

const HISTORY_BLOCKS: {
  field: "personality" | "appearance" | "background" | "objective";
  title: string;
  placeholder: string;
}[] = [
  {
    field: "personality",
    title: "PERSONALIDADE",
    placeholder: "Temperamento, valores, postura em equipe e manias do herói...",
  },
  {
    field: "appearance",
    title: "APARÊNCIA",
    placeholder: "Traje, cores, símbolos, traços físicos e identidade visual...",
  },
  {
    field: "background",
    title: "BACKGROUND",
    placeholder: "Origem dos poderes, eventos marcantes e história pregressa...",
  },
  {
    field: "objective",
    title: "OBJETIVO",
    placeholder: "Missão pessoal, metas de longo prazo e juramentos heroicos...",
  },
];

function AttackComicIcon({ attack }: { attack: AttackDTO }) {
  const combined = `${attack.name} ${attack.range} ${attack.damageType} ${attack.skillName}`.toLowerCase();
  const isRanged =
    combined.includes("dist") ||
    combined.includes("mira") ||
    combined.includes("teia") ||
    combined.includes("raio") ||
    combined.includes("disparo") ||
    /\d+\s*m/.test(combined);
  const isEnergy =
    combined.includes("energ") ||
    combined.includes("elétr") ||
    combined.includes("eletr") ||
    combined.includes("solar") ||
    combined.includes("plasma") ||
    combined.includes("fogo");

  if (isRanged) {
    return (
      <div className="relative flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden border-2 border-comic-ink bg-[#D7E4EE]">
        <svg
          viewBox="0 0 48 48"
          className="h-11 w-11"
          fill="none"
          stroke="#080808"
          strokeWidth="2"
        >
          {/* Teia / Mira Radial HQ */}
          <line x1="24" y1="2" x2="24" y2="46" />
          <line x1="2" y1="24" x2="46" y2="24" />
          <line x1="8" y1="8" x2="40" y2="40" />
          <line x1="40" y1="8" x2="8" y2="40" />
          <polygon
            points="24,10 34,14 38,24 34,34 24,38 14,34 10,24 14,14"
            fill="none"
          />
          <polygon
            points="24,17 29,19 31,24 29,29 24,31 19,29 17,24 19,19"
            fill={isEnergy ? "#E6B747" : "#F4F0E7"}
          />
        </svg>
      </div>
    );
  }

  return (
    <div className="relative flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden border-2 border-comic-ink bg-comic-yellow comic-halftone-yellow">
      {/* Impacto / Soco estilo HQ */}
      <svg viewBox="0 0 48 48" className="h-11 w-11">
        <polygon
          points="24,4 29,14 41,10 35,21 45,27 33,31 37,43 25,36 16,44 16,32 5,30 14,21 8,11 19,15"
          fill="#C93632"
          stroke="#080808"
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
        <circle
          cx="24"
          cy="24"
          r="6.5"
          fill="#E6B747"
          stroke="#080808"
          strokeWidth="2"
        />
      </svg>
    </div>
  );
}

export function NavigationColumn({
  character,
  onFieldChange,
  onAddAttack,
  onUpdateAttack,
  onDeleteAttack,
  onAddAbility,
  onUpdateAbility,
  onDeleteAbility,
}: NavigationColumnProps) {
  const [activeView, setActiveView] = useState<NavView>("combate");
  const [expandedAttackIds, setExpandedAttackIds] = useState<Set<string>>(
    new Set()
  );
  const [expandedAbilityIds, setExpandedAbilityIds] = useState<Set<string>>(
    new Set()
  );

  // Modal de Ataque
  const [attackModalOpen, setAttackModalOpen] = useState(false);
  const [editingAttack, setEditingAttack] = useState<AttackDTO | null>(null);
  const [atkName, setAtkName] = useState("");
  const [atkDamage, setAtkDamage] = useState("");
  const [atkCrit, setAtkCrit] = useState("20");
  const [atkDamageType, setAtkDamageType] = useState("");
  const [atkRange, setAtkRange] = useState("Corpo a corpo");
  const [atkSkill, setAtkSkill] = useState("Briga");
  const [atkDesc, setAtkDesc] = useState("");
  const [savingAttack, setSavingAttack] = useState(false);

  // Modal de Habilidade
  const [abilityModalOpen, setAbilityModalOpen] = useState(false);
  const [editingAbility, setEditingAbility] = useState<AbilityDTO | null>(null);
  const [abName, setAbName] = useState("");
  const [abPpCost, setAbPpCost] = useState("0");
  const [abDesc, setAbDesc] = useState("");
  const [savingAbility, setSavingAbility] = useState(false);

  // Modal Obrigatório de Confirmação de Exclusão
  const [deleteTarget, setDeleteTarget] = useState<{
    kind: "attack" | "ability";
    id: string;
    name: string;
  } | null>(null);
  const [deleting, setDeleting] = useState(false);

  // Mapa rápido de totais de perícia para o selo amarelo de ataque (+8, etc.)
  const skillTotalsByName = useMemo(() => {
    const map = new Map<string, number>();
    for (const s of character.skills) {
      const meta = HERO_ATTRIBUTE_META[s.attribute];
      const attrVal = character[meta.field];
      map.set(s.name, calculateSkillTotal(s.training, attrVal, s.bonus));
    }
    return map;
  }, [character]);

  function toggleAttackExpand(id: string) {
    setExpandedAttackIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function toggleAbilityExpand(id: string) {
    setExpandedAbilityIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function openNewAttackModal() {
    setEditingAttack(null);
    setAtkName("");
    setAtkDamage("");
    setAtkCrit("20");
    setAtkDamageType("");
    setAtkRange("Corpo a corpo");
    setAtkSkill("Briga");
    setAtkDesc("");
    setAttackModalOpen(true);
  }

  function openEditAttackModal(atk: AttackDTO) {
    setEditingAttack(atk);
    setAtkName(atk.name);
    setAtkDamage(atk.damage);
    setAtkCrit(atk.critValue);
    setAtkDamageType(atk.damageType);
    setAtkRange(atk.range);
    setAtkSkill(atk.skillName);
    setAtkDesc(atk.description);
    setAttackModalOpen(true);
  }

  async function handleAttackSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!atkName.trim()) return;
    setSavingAttack(true);
    try {
      const payload = {
        name: atkName.trim(),
        damage: atkDamage.trim(),
        critValue: atkCrit.trim() || "20",
        damageType: atkDamageType.trim(),
        range: atkRange.trim() || "Corpo a corpo",
        skillName: atkSkill.trim() || "Briga",
        description: atkDesc.trim(),
      };
      if (editingAttack) {
        await onUpdateAttack(editingAttack.id, payload);
      } else {
        await onAddAttack(payload);
      }
      setAttackModalOpen(false);
    } finally {
      setSavingAttack(false);
    }
  }

  function openNewAbilityModal() {
    setEditingAbility(null);
    setAbName("");
    setAbPpCost("0");
    setAbDesc("");
    setAbilityModalOpen(true);
  }

  function openEditAbilityModal(ab: AbilityDTO) {
    setEditingAbility(ab);
    setAbName(ab.name);
    setAbPpCost(String(ab.ppCost));
    setAbDesc(ab.description);
    setAbilityModalOpen(true);
  }

  async function handleAbilitySubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!abName.trim()) return;
    setSavingAbility(true);
    try {
      const payload = {
        name: abName.trim(),
        ppCost: Math.max(0, parseInt(abPpCost, 10) || 0),
        description: abDesc.trim(),
      };
      if (editingAbility) {
        await onUpdateAbility(editingAbility.id, payload);
      } else {
        await onAddAbility(payload);
      }
      setAbilityModalOpen(false);
    } finally {
      setSavingAbility(false);
    }
  }

  async function handleConfirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      if (deleteTarget.kind === "attack") {
        await onDeleteAttack(deleteTarget.id);
      } else {
        await onDeleteAbility(deleteTarget.id);
      }
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  }

  const navTabs: { id: NavView; label: string }[] = [
    { id: "combate", label: "COMBATE" },
    { id: "habilidades", label: "HABILIDADES" },
    { id: "historia", label: "HISTÓRIA" },
    { id: "anotacoes", label: "ANOTAÇÕES" },
  ];

  const showAttacks = activeView === "combate";
  const showAbilities = activeView === "combate" || activeView === "habilidades";
  const showNotes = activeView === "combate" || activeView === "anotacoes";
  const showHistory = activeView === "combate" || activeView === "historia";

  return (
    <section
      aria-label="Combate, Habilidades e Narrativa"
      className="flex flex-col gap-2.5"
    >
      {/* FAIXA SUPERIOR DE ABAS ESTILO PASTA DE QUADRINHOS */}
      <div
        role="tablist"
        aria-label="Abas da Coluna de Combate e História"
        className="grid grid-cols-4 border-[3px] border-comic-ink bg-comic-ink gap-[2.5px]"
      >
        {navTabs.map((tab) => {
          const active = activeView === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setActiveView(tab.id)}
              className={`px-1.5 py-2 font-display text-xs font-bold italic uppercase tracking-wider transition-colors sm:text-[13px] ${
                active
                  ? "bg-comic-red text-white comic-heading-stroke"
                  : "bg-comic-paper text-comic-ink hover:bg-comic-yellow"
              }`}
            >
              <span className="block truncate">{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* PAINEL DE ATAQUES */}
      {showAttacks && (
        <div className="comic-panel overflow-hidden">
          <div className="comic-banner-red">
            <h3 className="comic-banner-title text-base">ATAQUES</h3>
            <button
              type="button"
              onClick={openNewAttackModal}
              className="comic-btn-yellow py-0.5 px-2 text-[11px]"
            >
              <Plus className="h-3.5 w-3.5 stroke-[2.6]" />
              Adicionar
            </button>
          </div>

          <div className="space-y-2 p-2.5">
            {character.attacks.length === 0 ? (
              <div className="border-2 border-dashed border-comic-ink/45 bg-comic-paper-bright px-4 py-6 text-center">
                <Swords className="mx-auto mb-1.5 h-7 w-7 text-comic-red/70" />
                <p className="font-display text-sm font-bold uppercase text-comic-ink">
                  Nenhum ataque registrado
                </p>
                <p className="mt-0.5 text-xs text-comic-muted">
                  Clique em &ldquo;Adicionar&rdquo; para cadastrar golpes,
                  disparos ou poderes ofensivos.
                </p>
              </div>
            ) : (
              character.attacks.map((atk) => {
                const expanded = expandedAttackIds.has(atk.id);
                const skillBonus = skillTotalsByName.get(atk.skillName);
                const badgeText =
                  skillBonus !== undefined
                    ? skillBonus >= 0
                      ? `+${skillBonus}`
                      : `${skillBonus}`
                    : "—";

                return (
                  <article
                    key={atk.id}
                    className={`comic-subpanel overflow-hidden transition-colors ${
                      expanded ? "bg-white" : "hover:bg-white"
                    }`}
                  >
                    <div
                      role="button"
                      tabIndex={0}
                      onClick={() => toggleAttackExpand(atk.id)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          toggleAttackExpand(atk.id);
                        }
                      }}
                      className="flex cursor-pointer items-center gap-2.5 p-2.5"
                    >
                      {/* Ícone Ilustrado HQ à Esquerda */}
                      <AttackComicIcon attack={atk} />

                      {/* Nome, Alcance, Dano e Descrição Curta no Centro */}
                      <div className="min-w-0 flex-1">
                        <h4 className="truncate font-sans text-sm font-extrabold leading-tight text-comic-ink">
                          {atk.name}
                        </h4>
                        <p className="mt-0.5 truncate text-[11px] font-semibold text-comic-muted">
                          {atk.range || "Corpo a corpo"} • Dano:{" "}
                          <span className="text-comic-ink">
                            {atk.damage || "—"}
                          </span>
                          {atk.critValue ? ` • Crít: ${atk.critValue}` : ""}
                        </p>
                        {atk.description && !expanded && (
                          <p className="mt-0.5 truncate text-[11px] text-comic-muted/90">
                            {atk.description}
                          </p>
                        )}
                      </div>

                      {/* Selo Amarelo Inclinado (+8) + Chevron */}
                      <div className="flex shrink-0 items-center gap-1.5">
                        <div
                          title={`Bônus de ${atk.skillName}: ${badgeText}`}
                          className="-skew-x-12 border-2 border-comic-ink bg-comic-yellow px-2.5 py-0.5 shadow-comic-xs"
                        >
                          <span className="block skew-x-12 font-display text-base font-bold leading-none tabular-nums text-comic-ink">
                            {badgeText}
                          </span>
                        </div>
                        <ChevronDown
                          className={`h-4 w-4 shrink-0 text-comic-ink transition-transform duration-200 ${
                            expanded ? "rotate-180 text-comic-red" : ""
                          }`}
                        />
                      </div>
                    </div>

                    {/* Gaveta Expandida */}
                    <AnimatePresence initial={false}>
                      {expanded && (
                        <motion.div
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: "auto", opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={{ duration: 0.18 }}
                          className="overflow-hidden border-t-2 border-comic-ink"
                        >
                          <div className="space-y-2.5 bg-comic-paper p-3">
                            <div className="grid grid-cols-3 gap-2 text-xs">
                              <div className="border-2 border-comic-ink bg-comic-paper-bright p-1.5">
                                <span className="block font-display text-[9px] font-bold uppercase tracking-wider text-comic-red">
                                  Tipo de Dano
                                </span>
                                <span className="mt-0.5 block font-semibold text-comic-ink">
                                  {atk.damageType || "—"}
                                </span>
                              </div>
                              <div className="border-2 border-comic-ink bg-comic-paper-bright p-1.5">
                                <span className="block font-display text-[9px] font-bold uppercase tracking-wider text-comic-red">
                                  Alcance
                                </span>
                                <span className="mt-0.5 block font-semibold text-comic-ink">
                                  {atk.range || "—"}
                                </span>
                              </div>
                              <div className="border-2 border-comic-ink bg-comic-paper-bright p-1.5">
                                <span className="block font-display text-[9px] font-bold uppercase tracking-wider text-comic-red">
                                  Perícia
                                </span>
                                <span className="mt-0.5 block font-semibold text-comic-blue">
                                  {atk.skillName || "—"}
                                </span>
                              </div>
                            </div>

                            {atk.description && (
                              <div className="border-2 border-comic-ink/40 bg-comic-paper-bright p-2.5 text-xs leading-relaxed text-comic-text">
                                <span className="mb-0.5 block font-display text-[10px] font-bold uppercase tracking-wider text-comic-muted">
                                  Descrição do Ataque
                                </span>
                                <p className="whitespace-pre-line">
                                  {atk.description}
                                </p>
                              </div>
                            )}

                            <div className="flex justify-end gap-2">
                              <button
                                type="button"
                                onClick={() => openEditAttackModal(atk)}
                                className="comic-btn-paper py-1 text-[11px]"
                              >
                                <Edit3 className="h-3.5 w-3.5" />
                                Editar
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  setDeleteTarget({
                                    kind: "attack",
                                    id: atk.id,
                                    name: atk.name,
                                  })
                                }
                                className="comic-btn-danger py-1 text-[11px]"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                                Excluir
                              </button>
                            </div>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </article>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* PAINEL DE HABILIDADES */}
      {showAbilities && (
        <div className="comic-panel overflow-hidden">
          <div className="comic-banner-red">
            <h3 className="comic-banner-title text-base">HABILIDADES</h3>
            <button
              type="button"
              onClick={openNewAbilityModal}
              className="comic-btn-yellow py-0.5 px-2 text-[11px]"
            >
              <Plus className="h-3.5 w-3.5 stroke-[2.6]" />
              Adicionar
            </button>
          </div>

          <div className="space-y-2 p-2.5">
            {character.abilities.length === 0 ? (
              <div className="border-2 border-dashed border-comic-ink/45 bg-comic-paper-bright px-4 py-6 text-center">
                <Sparkles className="mx-auto mb-1.5 h-7 w-7 text-comic-blue/75" />
                <p className="font-display text-sm font-bold uppercase text-comic-ink">
                  Nenhuma habilidade registrada
                </p>
                <p className="mt-0.5 text-xs text-comic-muted">
                  Clique em &ldquo;Adicionar&rdquo; para cadastrar superpoderes
                  e técnicas especiais.
                </p>
              </div>
            ) : (
              character.abilities.map((ab) => {
                const expanded = expandedAbilityIds.has(ab.id);
                return (
                  <article
                    key={ab.id}
                    className={`comic-subpanel overflow-hidden transition-colors ${
                      expanded ? "bg-white" : "hover:bg-white"
                    }`}
                  >
                    <div
                      role="button"
                      tabIndex={0}
                      onClick={() => toggleAbilityExpand(ab.id)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          toggleAbilityExpand(ab.id);
                        }
                      }}
                      className="flex cursor-pointer items-center gap-2.5 p-2.5"
                    >
                      {/* Estrela HQ */}
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center border-2 border-comic-ink bg-comic-paper comic-halftone-paper">
                        <Star className="h-6 w-6 fill-comic-yellow stroke-comic-ink stroke-[2]" />
                      </div>

                      {/* Nome + Resumo */}
                      <div className="min-w-0 flex-1">
                        <h4 className="truncate font-sans text-sm font-extrabold leading-tight text-comic-ink">
                          {ab.name}
                        </h4>
                        {ab.description && !expanded && (
                          <p className="mt-0.5 truncate text-[11px] text-comic-muted">
                            {ab.description}
                          </p>
                        )}
                      </div>

                      {/* Custo em PP + Chevron */}
                      <div className="flex shrink-0 items-center gap-1.5">
                        <span className="border-2 border-comic-ink bg-comic-blue px-2 py-0.5 font-display text-xs font-bold uppercase tracking-wide text-white shadow-comic-xs">
                          {ab.ppCost} PP
                        </span>
                        <ChevronDown
                          className={`h-4 w-4 shrink-0 text-comic-ink transition-transform duration-200 ${
                            expanded ? "rotate-180 text-comic-red" : ""
                          }`}
                        />
                      </div>
                    </div>

                    <AnimatePresence initial={false}>
                      {expanded && (
                        <motion.div
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: "auto", opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={{ duration: 0.18 }}
                          className="overflow-hidden border-t-2 border-comic-ink"
                        >
                          <div className="space-y-2.5 bg-comic-paper p-3">
                            <p className="whitespace-pre-line text-xs leading-relaxed text-comic-text">
                              {ab.description || "Sem descrição registrada."}
                            </p>

                            <div className="flex justify-end gap-2">
                              <button
                                type="button"
                                onClick={() => openEditAbilityModal(ab)}
                                className="comic-btn-paper py-1 text-[11px]"
                              >
                                <Edit3 className="h-3.5 w-3.5" />
                                Editar
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  setDeleteTarget({
                                    kind: "ability",
                                    id: ab.id,
                                    name: ab.name,
                                  })
                                }
                                className="comic-btn-danger py-1 text-[11px]"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                                Excluir
                              </button>
                            </div>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </article>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* PAINEL NARRATIVO: ANOTAÇÕES */}
      {showNotes && (
        <div className="comic-panel overflow-hidden">
          <div className="comic-banner-red">
            <label
              htmlFor="narrative-notes"
              className="comic-banner-title cursor-pointer text-sm sm:text-[15px]"
            >
              ANOTAÇÕES
            </label>
            <Pencil className="h-3.5 w-3.5 text-white/90" />
          </div>
          <div className="p-2.5">
            <textarea
              id="narrative-notes"
              rows={activeView === "anotacoes" ? 14 : 3}
              value={character.notes}
              onChange={(e) => onFieldChange("notes", e.target.value)}
              placeholder="Contatos, pistas, equipamentos táticos e anotações de sessão..."
              className="w-full resize-y border border-transparent bg-transparent p-1 font-sans text-xs leading-relaxed text-comic-ink placeholder-[#8A8273] transition-colors focus:border-comic-ink focus:bg-white focus:outline-none sm:text-[13px]"
            />
          </div>
        </div>
      )}

      {/* PAINÉIS NARRATIVOS: PERSONALIDADE, APARÊNCIA, BACKGROUND, OBJETIVO */}
      {showHistory &&
        HISTORY_BLOCKS.map((block) => (
          <div key={block.field} className="comic-panel overflow-hidden">
            <div className="comic-banner-red">
              <label
                htmlFor={`narrative-${block.field}`}
                className="comic-banner-title cursor-pointer text-sm sm:text-[15px]"
              >
                {block.title}
              </label>
              <Pencil className="h-3.5 w-3.5 text-white/90" />
            </div>
            <div className="p-2.5">
              <textarea
                id={`narrative-${block.field}`}
                rows={activeView === "historia" ? 4 : 2}
                value={character[block.field]}
                onChange={(e) => onFieldChange(block.field, e.target.value)}
                placeholder={block.placeholder}
                className="w-full resize-y border border-transparent bg-transparent p-1 font-sans text-xs leading-relaxed text-comic-ink placeholder-[#8A8273] transition-colors focus:border-comic-ink focus:bg-white focus:outline-none sm:text-[13px]"
              />
            </div>
          </div>
        ))}

      {/* Modal Criar / Editar Ataque */}
      <AnimatePresence>
        {attackModalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setAttackModalOpen(false)}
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
              className="comic-panel relative max-h-[92vh] w-full max-w-lg overflow-y-auto shadow-comic-lg"
            >
              <div className="comic-banner-red sticky top-0 z-10">
                <h3 className="comic-banner-title text-base">
                  {editingAttack ? "EDITAR ATAQUE" : "ADICIONAR ATAQUE"}
                </h3>
                <button
                  type="button"
                  onClick={() => setAttackModalOpen(false)}
                  aria-label="Fechar"
                  className="border-2 border-comic-ink bg-comic-paper p-0.5 text-comic-ink hover:bg-comic-yellow"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <form onSubmit={handleAttackSubmit} className="space-y-3.5 p-5">
                <div>
                  <label className="mb-1 block font-display text-xs font-bold uppercase tracking-wider text-comic-ink">
                    Nome do Ataque *
                  </label>
                  <input
                    type="text"
                    required
                    value={atkName}
                    onChange={(e) => setAtkName(e.target.value)}
                    placeholder="Ex.: Soco Poderoso"
                    className="comic-input text-sm"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1 block font-display text-xs font-bold uppercase tracking-wider text-comic-ink">
                      Dano
                    </label>
                    <input
                      type="text"
                      value={atkDamage}
                      onChange={(e) => setAtkDamage(e.target.value)}
                      placeholder="Ex.: 2d8 + 4"
                      className="comic-input text-sm"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block font-display text-xs font-bold uppercase tracking-wider text-comic-ink">
                      Valor de Crítico
                    </label>
                    <input
                      type="text"
                      value={atkCrit}
                      onChange={(e) => setAtkCrit(e.target.value)}
                      placeholder="Ex.: 19-20 (x2)"
                      className="comic-input text-sm"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1 block font-display text-xs font-bold uppercase tracking-wider text-comic-ink">
                      Tipo de Dano
                    </label>
                    <input
                      type="text"
                      value={atkDamageType}
                      onChange={(e) => setAtkDamageType(e.target.value)}
                      placeholder="Ex.: Energia / Contundente"
                      className="comic-input text-sm"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block font-display text-xs font-bold uppercase tracking-wider text-comic-ink">
                      Alcance
                    </label>
                    <input
                      type="text"
                      value={atkRange}
                      onChange={(e) => setAtkRange(e.target.value)}
                      placeholder="Ex.: Corpo a corpo / 18m"
                      className="comic-input text-sm"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1 block font-display text-xs font-bold uppercase tracking-wider text-comic-ink">
                    Perícia Correspondente
                  </label>
                  <select
                    value={atkSkill}
                    onChange={(e) => setAtkSkill(e.target.value)}
                    className="comic-input text-sm"
                  >
                    {OFFICIAL_SKILLS.map((s) => (
                      <option
                        key={s.name}
                        value={s.name}
                        className="bg-comic-paper text-comic-ink"
                      >
                        {s.name} ({s.attribute})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block font-display text-xs font-bold uppercase tracking-wider text-comic-ink">
                    Descrição do Ataque
                  </label>
                  <textarea
                    rows={3}
                    value={atkDesc}
                    onChange={(e) => setAtkDesc(e.target.value)}
                    placeholder="Efeitos especiais, condições ou detalhes táticos do ataque..."
                    className="comic-input resize-none text-sm"
                  />
                </div>

                <div className="flex justify-end gap-2.5 border-t-2 border-comic-ink/20 pt-3">
                  <button
                    type="button"
                    onClick={() => setAttackModalOpen(false)}
                    className="comic-btn-paper"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    disabled={savingAttack}
                    className="comic-btn-red"
                  >
                    {savingAttack
                      ? "Salvando..."
                      : editingAttack
                        ? "Salvar Alterações"
                        : "Adicionar Ataque"}
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Modal Criar / Editar Habilidade */}
      <AnimatePresence>
        {abilityModalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setAbilityModalOpen(false)}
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
              className="comic-panel relative max-h-[92vh] w-full max-w-lg overflow-y-auto shadow-comic-lg"
            >
              <div className="comic-banner-red sticky top-0 z-10">
                <h3 className="comic-banner-title text-base">
                  {editingAbility
                    ? "EDITAR HABILIDADE"
                    : "ADICIONAR HABILIDADE"}
                </h3>
                <button
                  type="button"
                  onClick={() => setAbilityModalOpen(false)}
                  aria-label="Fechar"
                  className="border-2 border-comic-ink bg-comic-paper p-0.5 text-comic-ink hover:bg-comic-yellow"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <form onSubmit={handleAbilitySubmit} className="space-y-3.5 p-5">
                <div className="grid grid-cols-12 gap-3">
                  <div className="col-span-8">
                    <label className="mb-1 block font-display text-xs font-bold uppercase tracking-wider text-comic-ink">
                      Nome da Habilidade *
                    </label>
                    <input
                      type="text"
                      required
                      value={abName}
                      onChange={(e) => setAbName(e.target.value)}
                      placeholder="Ex.: Sentido Aranha"
                      className="comic-input text-sm"
                    />
                  </div>
                  <div className="col-span-4">
                    <label className="mb-1 block font-display text-xs font-bold uppercase tracking-wider text-comic-blue">
                      Custo em PP
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={9999}
                      value={abPpCost}
                      onChange={(e) => setAbPpCost(e.target.value)}
                      className="comic-input text-center font-display text-sm font-bold tabular-nums"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1 block font-display text-xs font-bold uppercase tracking-wider text-comic-ink">
                    Descrição Completa
                  </label>
                  <textarea
                    rows={5}
                    value={abDesc}
                    onChange={(e) => setAbDesc(e.target.value)}
                    placeholder="Descreva o funcionamento completo, duração e requisitos da habilidade..."
                    className="comic-input resize-y text-sm"
                  />
                </div>

                <div className="flex justify-end gap-2.5 border-t-2 border-comic-ink/20 pt-3">
                  <button
                    type="button"
                    onClick={() => setAbilityModalOpen(false)}
                    className="comic-btn-paper"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    disabled={savingAbility}
                    className="comic-btn-red"
                  >
                    {savingAbility
                      ? "Salvando..."
                      : editingAbility
                        ? "Salvar Alterações"
                        : "Adicionar Habilidade"}
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Modal Obrigatório de Confirmação de Exclusão */}
      <ConfirmDeleteModal
        isOpen={Boolean(deleteTarget)}
        itemName={deleteTarget?.name ?? ""}
        itemTypeLabel={
          deleteTarget?.kind === "attack" ? "o ataque" : "a habilidade"
        }
        deleting={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
      />
    </section>
  );
}
