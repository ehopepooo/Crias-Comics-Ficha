"use client";

import React, { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  ChevronLeft,
  ChevronRight,
  Crown,
  Footprints,
  Heart,
  Loader2,
  Plus,
  RotateCcw,
  Shield,
  Skull,
  Swords,
  Trash2,
  X,
} from "lucide-react";
import type { CombatEncounterDTO, CombatParticipantDTO } from "@/types/rpg";

interface CombatTrackerPanelProps {
  encounter: CombatEncounterDTO;
  busy: boolean;
  error: string | null;
  onSelectTurn: (participantId: string) => void;
  onPrevTurn: () => void;
  onNextTurn: () => void;
  onUpdateParticipant: (
    participantId: string,
    patch: Partial<{
      name: string;
      fixedInitiative: number;
      initiativeRoll: number;
      pvCurrent: number;
      pvMax: number;
      movement: number;
    }>
  ) => void;
  onAddEnemy: (data: {
    name: string;
    fixedInitiative: number;
    initiativeRoll: number;
    pvCurrent: number;
    pvMax: number;
    movement: number;
  }) => Promise<void>;
  onRemoveEnemy: (participantId: string) => void;
  onReorderTie: (index: number, direction: "up" | "down") => void;
  onResetRolls: () => void;
  onClearCombat: () => Promise<void>;
}

function CombatNumberInput({
  value,
  min = -99,
  max = 99999,
  ariaLabel,
  className = "",
  onChangeValue,
}: {
  value: number;
  min?: number;
  max?: number;
  ariaLabel: string;
  className?: string;
  onChangeValue: (next: number) => void;
}) {
  const [draft, setDraft] = useState(String(value));
  const [focused, setFocused] = useState(false);

  useEffect(() => {
    if (!focused) {
      setDraft(String(value));
    }
  }, [value, focused]);

  return (
    <input
      type="text"
      inputMode="numeric"
      aria-label={ariaLabel}
      value={focused ? draft : String(value)}
      onClick={(e) => e.stopPropagation()}
      onFocus={(e) => {
        setFocused(true);
        setDraft(String(value));
        e.currentTarget.select();
      }}
      onChange={(e) => {
        const raw = e.target.value;
        if (!/^-?\d*$/.test(raw)) return;
        setDraft(raw);
        if (raw !== "" && raw !== "-") {
          const parsed = parseInt(raw, 10);
          if (!Number.isNaN(parsed)) {
            const clamped = Math.max(min, Math.min(max, parsed));
            if (clamped !== value) {
              onChangeValue(clamped);
            }
          }
        }
      }}
      onBlur={() => {
        setFocused(false);
        const parsed = parseInt(draft, 10);
        if (Number.isNaN(parsed)) {
          setDraft(String(value));
        } else {
          const clamped = Math.max(min, Math.min(max, parsed));
          setDraft(String(clamped));
          if (clamped !== value) {
            onChangeValue(clamped);
          }
        }
      }}
      onKeyDown={(e) => {
        if (e.key === "Enter") {
          e.currentTarget.blur();
        }
      }}
      className={className}
    />
  );
}

function CombatTextInput({
  value,
  ariaLabel,
  className = "",
  onCommit,
}: {
  value: string;
  ariaLabel: string;
  className?: string;
  onCommit: (next: string) => void;
}) {
  const [draft, setDraft] = useState(value);
  const [focused, setFocused] = useState(false);

  useEffect(() => {
    if (!focused) setDraft(value);
  }, [value, focused]);

  return (
    <input
      type="text"
      aria-label={ariaLabel}
      value={focused ? draft : value}
      onClick={(e) => e.stopPropagation()}
      onFocus={() => {
        setFocused(true);
        setDraft(value);
      }}
      onChange={(e) => setDraft(e.target.value)}
      onBlur={() => {
        setFocused(false);
        const trimmed = draft.trim();
        if (trimmed && trimmed !== value) {
          onCommit(trimmed);
        } else {
          setDraft(value);
        }
      }}
      onKeyDown={(e) => {
        if (e.key === "Enter") {
          e.currentTarget.blur();
        }
      }}
      className={className}
    />
  );
}

export function CombatTrackerPanel({
  encounter,
  busy,
  error,
  onSelectTurn,
  onPrevTurn,
  onNextTurn,
  onUpdateParticipant,
  onAddEnemy,
  onRemoveEnemy,
  onReorderTie,
  onResetRolls,
  onClearCombat,
}: CombatTrackerPanelProps) {
  const [enemyModalOpen, setEnemyModalOpen] = useState(false);
  const [clearModalOpen, setClearModalOpen] = useState(false);
  const [addingEnemy, setAddingEnemy] = useState(false);
  const [clearingCombat, setClearingCombat] = useState(false);

  // Campos do formulário de novo inimigo
  const [enemyName, setEnemyName] = useState("");
  const [enemyFixedInit, setEnemyFixedInit] = useState("0");
  const [enemyRoll, setEnemyRoll] = useState("0");
  const [enemyPvCurrent, setEnemyPvCurrent] = useState("30");
  const [enemyPvMax, setEnemyPvMax] = useState("30");
  const [enemyMovement, setEnemyMovement] = useState("9");

  const participants = encounter.participants;
  const activeParticipant =
    participants.find((p) => p.id === encounter.currentParticipantId) ?? null;

  // Detecta empates de Iniciativa Total para sinalizar e habilitar desempate manual
  const totalCounts = new Map<number, number>();
  for (const p of participants) {
    totalCounts.set(
      p.totalInitiative,
      (totalCounts.get(p.totalInitiative) ?? 0) + 1
    );
  }

  function openNewEnemyModal() {
    setEnemyName("");
    setEnemyFixedInit("0");
    setEnemyRoll("0");
    setEnemyPvCurrent("30");
    setEnemyPvMax("30");
    setEnemyMovement("9");
    setEnemyModalOpen(true);
  }

  async function handleEnemySubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!enemyName.trim()) return;
    setAddingEnemy(true);
    try {
      const parsedMax = Math.max(1, parseInt(enemyPvMax, 10) || 20);
      const parsedCurr = Math.max(
        0,
        Math.min(parsedMax, parseInt(enemyPvCurrent, 10) || parsedMax)
      );
      await onAddEnemy({
        name: enemyName.trim(),
        fixedInitiative: parseInt(enemyFixedInit, 10) || 0,
        initiativeRoll: parseInt(enemyRoll, 10) || 0,
        pvCurrent: parsedCurr,
        pvMax: parsedMax,
        movement: Math.max(0, parseInt(enemyMovement, 10) || 0),
      });
      setEnemyModalOpen(false);
    } finally {
      setAddingEnemy(false);
    }
  }

  async function handleConfirmClear() {
    setClearingCombat(true);
    try {
      await onClearCombat();
      setClearModalOpen(false);
    } finally {
      setClearingCombat(false);
    }
  }

  return (
    <section
      aria-label="Modo de Combate — Tracker de Iniciativa"
      className="comic-panel mb-4 overflow-hidden shadow-comic"
    >
      {/* Faixa Vermelha Principal do Combate */}
      <div className="comic-banner-red flex-wrap gap-2 py-2">
        <div className="flex flex-wrap items-center gap-2">
          <Swords className="h-4 w-4 text-comic-yellow" />
          <h2 className="comic-banner-title text-base sm:text-lg">
            MODO DE COMBATE • ORDEM DE INICIATIVA
          </h2>
          <span className="border-2 border-comic-ink bg-comic-yellow px-2 py-0.5 font-display text-[11px] font-bold uppercase text-comic-ink shadow-comic-xs">
            RODADA {encounter.round}
          </span>
          {busy && (
            <span className="inline-flex items-center gap-1 border border-comic-ink bg-comic-paper px-1.5 py-0.5 font-display text-[10px] font-bold uppercase text-comic-ink">
              <Loader2 className="h-3 w-3 animate-spin text-comic-blue" />
              Salvando
            </span>
          )}
        </div>

        {/* Botões de Gestão do Combate */}
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={openNewEnemyModal}
            className="comic-btn-yellow py-1 text-[11px]"
          >
            <Plus className="h-3.5 w-3.5 stroke-[2.6]" />
            Adicionar Inimigo
          </button>
          <button
            type="button"
            onClick={onResetRolls}
            disabled={participants.length === 0}
            className="comic-btn-paper py-1 text-[11px]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reiniciar Rolagens
          </button>
          <button
            type="button"
            onClick={() => setClearModalOpen(true)}
            className="comic-btn-danger py-1 text-[11px]"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Limpar Combate
          </button>
        </div>
      </div>

      {/* Barra de Controle de Turno */}
      <div className="flex flex-col items-stretch justify-between gap-2.5 border-b-[2.5px] border-comic-ink bg-comic-paper-alt px-3 py-2.5 md:flex-row md:items-center">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-display text-xs font-bold uppercase tracking-wider text-comic-muted">
            Turno Atual:
          </span>
          {activeParticipant ? (
            <div className="inline-flex items-center gap-2 border-2 border-comic-ink bg-comic-yellow px-2.5 py-1 shadow-comic-xs">
              {activeParticipant.type === "PLAYER" ? (
                <Crown className="h-4 w-4 text-comic-red" />
              ) : (
                <Skull className="h-4 w-4 text-comic-ink" />
              )}
              <span className="font-display text-sm font-bold italic uppercase text-comic-ink">
                {activeParticipant.name}
              </span>
              <span
                className={`border border-comic-ink px-1.5 py-0.5 font-display text-[10px] font-bold uppercase ${
                  activeParticipant.type === "PLAYER"
                    ? "bg-comic-blue text-white"
                    : "bg-comic-red text-white"
                }`}
              >
                {activeParticipant.type === "PLAYER" ? "HERÓI" : "INIMIGO"}
              </span>
              <span className="font-display text-xs font-bold tabular-nums text-comic-ink">
                INIT {activeParticipant.totalInitiative}
              </span>
            </div>
          ) : (
            <span className="border-2 border-dashed border-comic-ink/50 bg-comic-paper-bright px-2.5 py-1 text-xs font-semibold text-comic-muted">
              Nenhum turno selecionado — clique em um participante ou em &ldquo;Próximo&rdquo;
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onPrevTurn}
            disabled={participants.length === 0}
            className="comic-btn-paper flex-1 py-1.5 text-xs md:flex-none"
          >
            <ChevronLeft className="h-4 w-4 stroke-[2.5]" />
            Participante Anterior
          </button>
          <button
            type="button"
            onClick={onNextTurn}
            disabled={participants.length === 0}
            className="comic-btn-red flex-1 py-1.5 text-xs md:flex-none"
          >
            Próximo Participante
            <ChevronRight className="h-4 w-4 stroke-[2.5]" />
          </button>
        </div>
      </div>

      {error && (
        <div className="border-b-2 border-comic-ink bg-comic-red/15 px-3 py-2 text-xs font-semibold text-comic-red-dark">
          {error}
        </div>
      )}

      {/* Tabela de Iniciativa Estilo HQ */}
      <div className="overflow-x-auto bg-comic-paper">
        {participants.length === 0 ? (
          <div className="px-4 py-8 text-center">
            <p className="font-display text-base font-bold uppercase text-comic-ink">
              Nenhum participante no combate
            </p>
            <p className="mt-1 text-xs text-comic-muted">
              Jogadores cadastrados entram automaticamente. Use &ldquo;Adicionar
              Inimigo&rdquo; para incluir vilões e capangas.
            </p>
          </div>
        ) : (
          <table className="w-full min-w-[820px] border-collapse text-left">
            <thead>
              <tr className="border-b-[2.5px] border-comic-ink bg-comic-charcoal font-display text-[11px] font-bold uppercase tracking-wider text-white">
                <th className="px-3 py-2">Participante</th>
                <th className="w-28 px-2 py-2 text-center">Iniciativa Fixa</th>
                <th className="w-28 px-2 py-2 text-center">Rolagem</th>
                <th className="w-24 px-2 py-2 text-center">Total</th>
                <th className="w-44 px-2 py-2 text-center">Vida</th>
                <th className="w-28 px-2 py-2 text-center">Deslocamento</th>
                <th className="w-32 px-2 py-2 text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y-2 divide-comic-ink/25">
              {participants.map((p: CombatParticipantDTO, index: number) => {
                const isTurn = encounter.currentParticipantId === p.id;
                const isTied = (totalCounts.get(p.totalInitiative) ?? 0) > 1;
                const canMoveUp =
                  index > 0 &&
                  participants[index - 1].totalInitiative === p.totalInitiative;
                const canMoveDown =
                  index < participants.length - 1 &&
                  participants[index + 1].totalInitiative === p.totalInitiative;

                const pvPct = Math.max(
                  0,
                  Math.min(
                    100,
                    Math.round((p.pvCurrent / Math.max(1, p.pvMax)) * 100)
                  )
                );

                return (
                  <tr
                    key={p.id}
                    onClick={() => onSelectTurn(p.id)}
                    title="Clique na linha para definir como participante da vez"
                    className={`cursor-pointer transition-colors ${
                      isTurn
                        ? "bg-[#FCE9A8] outline outline-2 -outline-offset-2 outline-[#D4AF37]"
                        : index % 2 === 1
                          ? "bg-comic-paper-alt/50 hover:bg-comic-yellow/25"
                          : "bg-comic-paper hover:bg-comic-yellow/25"
                    }`}
                  >
                    {/* Participante */}
                    <td className="px-3 py-2">
                      <div className="flex items-center gap-2.5">
                        <span
                          className={`flex h-6 w-6 shrink-0 items-center justify-center border-2 border-comic-ink font-display text-xs font-bold tabular-nums ${
                            isTurn
                              ? "bg-comic-yellow text-comic-ink shadow-comic-xs"
                              : "bg-comic-paper-bright text-comic-ink"
                          }`}
                        >
                          {index + 1}
                        </span>

                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            {p.type === "PLAYER" ? (
                              <span className="truncate font-sans text-sm font-extrabold text-comic-ink">
                                {p.name}
                              </span>
                            ) : (
                              <CombatTextInput
                                value={p.name}
                                ariaLabel={`Nome do inimigo ${p.name}`}
                                onCommit={(nextName) =>
                                  onUpdateParticipant(p.id, { name: nextName })
                                }
                                className="w-40 rounded-[2px] border border-comic-ink/50 bg-comic-paper-bright px-1.5 py-0.5 font-sans text-sm font-extrabold text-comic-ink focus:border-comic-red focus:bg-white focus:outline-none"
                              />
                            )}

                            <span
                              className={`inline-flex items-center gap-1 border border-comic-ink px-1.5 py-0.5 font-display text-[9px] font-bold uppercase tracking-wider ${
                                p.type === "PLAYER"
                                  ? "bg-comic-blue text-white"
                                  : "bg-comic-red text-white"
                              }`}
                            >
                              {p.type === "PLAYER" ? (
                                <>
                                  <Shield className="h-2.5 w-2.5" />
                                  HERÓI
                                </>
                              ) : (
                                <>
                                  <Skull className="h-2.5 w-2.5" />
                                  INIMIGO
                                </>
                              )}
                            </span>

                            {isTurn && (
                              <span className="inline-flex items-center gap-1 border-2 border-comic-ink bg-comic-yellow px-1.5 py-0.5 font-display text-[10px] font-bold italic uppercase text-comic-ink shadow-comic-xs">
                                <Crown className="h-3 w-3 text-comic-red" />
                                NA VEZ
                              </span>
                            )}

                            {isTied && (
                              <span className="border border-comic-ink bg-comic-paper-bright px-1 py-0.5 font-display text-[9px] font-bold uppercase text-comic-red">
                                EMPATE
                              </span>
                            )}
                          </div>
                          {p.ownerUsername && (
                            <p className="text-[11px] font-semibold text-comic-muted">
                              @{p.ownerUsername}
                            </p>
                          )}
                        </div>
                      </div>
                    </td>

                    {/* Iniciativa Fixa */}
                    <td className="px-2 py-2 text-center">
                      {p.type === "PLAYER" ? (
                        <div className="inline-flex flex-col items-center">
                          <span className="border-2 border-comic-ink/50 bg-comic-paper-alt px-2.5 py-0.5 font-display text-sm font-bold tabular-nums text-comic-ink">
                            {p.fixedInitiative >= 0
                              ? `+${p.fixedInitiative}`
                              : p.fixedInitiative}
                          </span>
                          <span className="mt-0.5 font-display text-[9px] font-bold uppercase text-comic-muted">
                            VEL (Ficha)
                          </span>
                        </div>
                      ) : (
                        <CombatNumberInput
                          value={p.fixedInitiative}
                          min={-99}
                          max={999}
                          ariaLabel={`Iniciativa fixa de ${p.name}`}
                          onChangeValue={(n) =>
                            onUpdateParticipant(p.id, { fixedInitiative: n })
                          }
                          className="w-16 rounded-[2px] border-2 border-comic-ink bg-comic-paper-bright px-1.5 py-1 text-center font-display text-sm font-bold tabular-nums text-comic-ink focus:border-comic-red focus:bg-white focus:outline-none"
                        />
                      )}
                    </td>

                    {/* Rolagem (editável para todos) */}
                    <td className="px-2 py-2 text-center">
                      <CombatNumberInput
                        value={p.initiativeRoll}
                        min={-99}
                        max={999}
                        ariaLabel={`Rolagem de iniciativa de ${p.name}`}
                        onChangeValue={(n) =>
                          onUpdateParticipant(p.id, { initiativeRoll: n })
                        }
                        className="w-16 rounded-[2px] border-2 border-comic-ink bg-white px-1.5 py-1 text-center font-display text-sm font-bold tabular-nums text-comic-ink shadow-comic-xs focus:border-comic-red focus:outline-none"
                      />
                    </td>

                    {/* Total = Fixa + Rolagem */}
                    <td className="px-2 py-2 text-center">
                      <span
                        className={`inline-block min-w-[44px] -skew-x-6 border-2 border-comic-ink px-2 py-0.5 font-display text-base font-bold tabular-nums shadow-comic-xs ${
                          isTurn
                            ? "bg-comic-red text-white"
                            : "bg-comic-yellow text-comic-ink"
                        }`}
                      >
                        <span className="inline-block skew-x-6">
                          {p.totalInitiative}
                        </span>
                      </span>
                    </td>

                    {/* Vida */}
                    <td className="px-2 py-2">
                      {p.type === "PLAYER" ? (
                        <div className="mx-auto max-w-[155px]">
                          <div className="mb-1 flex items-center justify-between text-[11px]">
                            <span className="inline-flex items-center gap-1 font-display font-bold uppercase text-comic-ink">
                              <Heart className="h-3 w-3 fill-comic-red stroke-comic-ink stroke-[2]" />
                              PV
                            </span>
                            <span className="font-display font-bold tabular-nums text-comic-ink">
                              {p.pvCurrent} / {p.pvMax}
                            </span>
                          </div>
                          <div className="h-2.5 w-full overflow-hidden border-2 border-comic-ink bg-comic-charcoal">
                            <div
                              style={{ width: `${pvPct}%` }}
                              className="h-full bg-comic-green transition-all duration-200"
                            />
                          </div>
                        </div>
                      ) : (
                        <div className="mx-auto max-w-[165px]">
                          <div className="mb-1 flex items-center justify-center gap-1">
                            <CombatNumberInput
                              value={p.pvCurrent}
                              min={0}
                              max={99999}
                              ariaLabel={`Vida atual de ${p.name}`}
                              onChangeValue={(n) =>
                                onUpdateParticipant(p.id, { pvCurrent: n })
                              }
                              className="w-12 rounded-[2px] border border-comic-ink bg-comic-paper-bright px-1 py-0.5 text-center font-display text-xs font-bold tabular-nums text-comic-ink focus:border-comic-red focus:bg-white focus:outline-none"
                            />
                            <span className="font-display text-xs font-bold text-comic-muted">
                              /
                            </span>
                            <CombatNumberInput
                              value={p.pvMax}
                              min={1}
                              max={99999}
                              ariaLabel={`Vida máxima de ${p.name}`}
                              onChangeValue={(n) =>
                                onUpdateParticipant(p.id, {
                                  pvMax: n,
                                  pvCurrent: Math.min(p.pvCurrent, n),
                                })
                              }
                              className="w-12 rounded-[2px] border border-comic-ink bg-comic-paper-bright px-1 py-0.5 text-center font-display text-xs font-bold tabular-nums text-comic-muted focus:border-comic-red focus:bg-white focus:text-comic-ink focus:outline-none"
                            />
                          </div>
                          <div className="h-2.5 w-full overflow-hidden border-2 border-comic-ink bg-comic-charcoal">
                            <div
                              style={{ width: `${pvPct}%` }}
                              className="h-full bg-comic-green transition-all duration-200"
                            />
                          </div>
                        </div>
                      )}
                    </td>

                    {/* Deslocamento */}
                    <td className="px-2 py-2 text-center">
                      {p.type === "PLAYER" ? (
                        <div className="inline-flex flex-col items-center">
                          <span className="inline-flex items-center gap-1 font-display text-sm font-bold tabular-nums text-comic-ink">
                            <Footprints className="h-3.5 w-3.5 stroke-comic-ink stroke-[2]" />
                            {p.movement}m
                          </span>
                          {p.flightMovement && (
                            <span className="text-[10px] font-semibold text-comic-blue">
                              Voo: {p.flightMovement}
                            </span>
                          )}
                        </div>
                      ) : (
                        <div className="inline-flex items-center gap-1">
                          <CombatNumberInput
                            value={p.movement}
                            min={0}
                            max={9999}
                            ariaLabel={`Deslocamento de ${p.name}`}
                            onChangeValue={(n) =>
                              onUpdateParticipant(p.id, { movement: n })
                            }
                            className="w-14 rounded-[2px] border border-comic-ink bg-comic-paper-bright px-1 py-0.5 text-center font-display text-xs font-bold tabular-nums text-comic-ink focus:border-comic-red focus:bg-white focus:outline-none"
                          />
                          <span className="font-display text-xs font-bold text-comic-ink">
                            m
                          </span>
                        </div>
                      )}
                    </td>

                    {/* Ações: Desempate (↑ ↓) + Remover Inimigo */}
                    <td className="px-2 py-2 text-right">
                      <div
                        className="inline-flex items-center justify-end gap-1"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          type="button"
                          disabled={!canMoveUp}
                          onClick={() => onReorderTie(index, "up")}
                          title="Subir na ordem de desempate"
                          aria-label={`Subir ${p.name} na ordem de desempate`}
                          className="border-2 border-comic-ink bg-comic-paper-bright p-1 text-comic-ink transition-colors hover:bg-comic-yellow disabled:cursor-not-allowed disabled:opacity-30"
                        >
                          <ArrowUp className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={!canMoveDown}
                          onClick={() => onReorderTie(index, "down")}
                          title="Descer na ordem de desempate"
                          aria-label={`Descer ${p.name} na ordem de desempate`}
                          className="border-2 border-comic-ink bg-comic-paper-bright p-1 text-comic-ink transition-colors hover:bg-comic-yellow disabled:cursor-not-allowed disabled:opacity-30"
                        >
                          <ArrowDown className="h-3.5 w-3.5" />
                        </button>
                        {p.type === "ENEMY" && (
                          <button
                            type="button"
                            onClick={() => onRemoveEnemy(p.id)}
                            title={`Remover inimigo ${p.name}`}
                            aria-label={`Remover inimigo ${p.name}`}
                            className="border-2 border-comic-ink bg-comic-red p-1 text-white transition-colors hover:bg-comic-red-dark"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      {/* Modal: Adicionar Inimigo */}
      <AnimatePresence>
        {enemyModalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setEnemyModalOpen(false)}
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
              className="comic-panel relative w-full max-w-md shadow-comic-lg"
            >
              <div className="comic-banner-red">
                <div className="flex items-center gap-2">
                  <Skull className="h-4 w-4 text-comic-yellow" />
                  <h3 className="comic-banner-title text-base">
                    ADICIONAR INIMIGO AO COMBATE
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setEnemyModalOpen(false)}
                  aria-label="Fechar"
                  className="border-2 border-comic-ink bg-comic-paper p-0.5 text-comic-ink hover:bg-comic-yellow"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <form onSubmit={handleEnemySubmit} className="space-y-3.5 p-5">
                <div>
                  <label className="mb-1 block font-display text-xs font-bold uppercase tracking-wider text-comic-ink">
                    Nome do Inimigo *
                  </label>
                  <input
                    type="text"
                    required
                    value={enemyName}
                    onChange={(e) => setEnemyName(e.target.value)}
                    placeholder="Ex.: Duende Sombrio, Capanga Blindado..."
                    className="comic-input text-sm"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1 block font-display text-xs font-bold uppercase tracking-wider text-comic-ink">
                      Iniciativa Fixa
                    </label>
                    <input
                      type="number"
                      value={enemyFixedInit}
                      onChange={(e) => setEnemyFixedInit(e.target.value)}
                      className="comic-input text-center font-display text-sm font-bold tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block font-display text-xs font-bold uppercase tracking-wider text-comic-ink">
                      Rolagem de Iniciativa
                    </label>
                    <input
                      type="number"
                      value={enemyRoll}
                      onChange={(e) => setEnemyRoll(e.target.value)}
                      className="comic-input text-center font-display text-sm font-bold tabular-nums"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="mb-1 block font-display text-xs font-bold uppercase tracking-wider text-comic-green">
                      Vida Atual
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={enemyPvCurrent}
                      onChange={(e) => setEnemyPvCurrent(e.target.value)}
                      className="comic-input text-center font-display text-sm font-bold tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block font-display text-xs font-bold uppercase tracking-wider text-comic-green">
                      Vida Máxima
                    </label>
                    <input
                      type="number"
                      min={1}
                      value={enemyPvMax}
                      onChange={(e) => {
                        const v = e.target.value;
                        setEnemyPvMax(v);
                        if (enemyPvCurrent === enemyPvMax) {
                          setEnemyPvCurrent(v);
                        }
                      }}
                      className="comic-input text-center font-display text-sm font-bold tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block font-display text-xs font-bold uppercase tracking-wider text-comic-ink">
                      Desloc. (m)
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={enemyMovement}
                      onChange={(e) => setEnemyMovement(e.target.value)}
                      className="comic-input text-center font-display text-sm font-bold tabular-nums"
                    />
                  </div>
                </div>

                <div className="flex justify-end gap-2 border-t-2 border-comic-ink/20 pt-3">
                  <button
                    type="button"
                    onClick={() => setEnemyModalOpen(false)}
                    className="comic-btn-paper"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    disabled={addingEnemy}
                    className="comic-btn-red"
                  >
                    {addingEnemy ? "Adicionando..." : "Adicionar Inimigo"}
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Modal Obrigatório de Confirmação: Limpar / Excluir Combate */}
      <AnimatePresence>
        {clearModalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => !clearingCombat && setClearModalOpen(false)}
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
              className="comic-panel relative w-full max-w-md shadow-comic-lg"
            >
              <div className="comic-banner-red">
                <div className="flex items-center gap-2">
                  <AlertTriangle className="h-4 w-4 text-comic-yellow" />
                  <h3 className="comic-banner-title text-base">
                    LIMPAR COMBATE
                  </h3>
                </div>
              </div>

              <div className="p-5">
                <p className="text-sm leading-relaxed text-comic-text">
                  Tem certeza que deseja{" "}
                  <strong className="text-comic-red">
                    encerrar e limpar todo o combate atual
                  </strong>
                  ? Todos os inimigos adicionados serão removidos, as rolagens
                  de iniciativa serão zeradas e o turno voltará ao início. As
                  fichas dos jogadores não serão alteradas.
                </p>

                <div className="mt-5 flex justify-end gap-2.5 border-t-2 border-comic-ink/20 pt-4">
                  <button
                    type="button"
                    disabled={clearingCombat}
                    onClick={() => setClearModalOpen(false)}
                    className="comic-btn-paper"
                  >
                    Cancelar
                  </button>
                  <button
                    type="button"
                    disabled={clearingCombat}
                    onClick={() => void handleConfirmClear()}
                    className="comic-btn-danger"
                  >
                    {clearingCombat ? "Limpando..." : "Confirmar Limpeza"}
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
