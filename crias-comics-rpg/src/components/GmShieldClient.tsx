"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import useSWR from "swr";
import { AnimatePresence, motion } from "framer-motion";
import {
  ChevronRight,
  Crown,
  Footprints,
  Heart,
  Search,
  Shield,
  Swords,
  Users,
  Zap,
} from "lucide-react";
import type {
  CombatEncounterDTO,
  CombatParticipantDTO,
  GmCharacterCardDTO,
} from "@/types/rpg";
import {
  calculateFinalDefense,
  HERO_CLASS_LABELS,
} from "@/lib/rpg-rules";
import { sortCombatParticipants } from "@/lib/combat-utils";
import { getSupabaseBrowserClient } from "@/lib/supabase-browser";
import { ComicHeader, HeroAvatar } from "@/components/HudChrome";
import { CombatTrackerPanel } from "@/components/CombatTrackerPanel";

interface GmShieldClientProps {
  initialCharacters: GmCharacterCardDTO[];
  initialCombat: CombatEncounterDTO | null;
  gmUsername: string;
}

const gmFetcher = async (url: string): Promise<GmCharacterCardDTO[]> => {
  const res = await fetch(url, { cache: "no-store" });
  if (!res.ok) throw new Error("Falha ao atualizar Escudo do Mestre");
  const json = await res.json();
  return json.characters as GmCharacterCardDTO[];
};

const combatFetcher = async (url: string): Promise<CombatEncounterDTO> => {
  const res = await fetch(url, { cache: "no-store" });
  if (!res.ok) {
    const json = await res.json().catch(() => ({}));
    throw new Error(json.error ?? "Falha ao carregar modo de combate");
  }
  const json = await res.json();
  return json.encounter as CombatEncounterDTO;
};

const EMPTY_COMBAT: CombatEncounterDTO = {
  id: "pending",
  isActive: false,
  round: 1,
  currentParticipantId: null,
  updatedAt: new Date(0).toISOString(),
  participants: [],
};

export function GmShieldClient({
  initialCharacters,
  initialCombat,
  gmUsername,
}: GmShieldClientProps) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [realtimeLive, setRealtimeLive] = useState(false);
  const [combatOpen, setCombatOpen] = useState<boolean>(
    Boolean(initialCombat?.isActive)
  );
  const [combatState, setCombatState] = useState<CombatEncounterDTO | null>(
    initialCombat
  );
  const [combatBusy, setCombatBusy] = useState(false);
  const [combatError, setCombatError] = useState<string | null>(null);

  const participantTimersRef = useRef<
    Map<string, ReturnType<typeof setTimeout>>
  >(new Map());
  const pendingParticipantPatchesRef = useRef<
    Map<string, Record<string, unknown>>
  >(new Map());
  const inFlightCombatRef = useRef(0);

  const { data: characters = initialCharacters, mutate: mutateCharacters } =
    useSWR<GmCharacterCardDTO[]>("/api/gm/characters", gmFetcher, {
      fallbackData: initialCharacters,
      refreshInterval: realtimeLive ? 0 : 2500,
      revalidateOnFocus: true,
      revalidateOnReconnect: true,
    });

  const { data: remoteCombat, mutate: mutateCombat } =
    useSWR<CombatEncounterDTO>("/api/gm/combat", combatFetcher, {
      fallbackData: initialCombat ?? undefined,
      refreshInterval: realtimeLive ? 0 : 3000,
      revalidateOnFocus: true,
      revalidateOnReconnect: true,
      onError: (err) => {
        setCombatError(err instanceof Error ? err.message : "Erro no combate.");
      },
    });

  // Sincroniza estado remoto do combate quando não há escrita local pendente
  useEffect(() => {
    if (!remoteCombat) return;
    if (
      inFlightCombatRef.current > 0 ||
      pendingParticipantPatchesRef.current.size > 0
    ) {
      return;
    }
    setCombatState(remoteCombat);
    setCombatError(null);
  }, [remoteCombat]);

  // Limpa timers pendentes ao desmontar
  useEffect(() => {
    const timers = participantTimersRef.current;
    return () => {
      timers.forEach((t) => clearTimeout(t));
      timers.clear();
    };
  }, []);

  // Supabase Realtime: atualiza fichas dos jogadores e estado do combate instantaneamente
  useEffect(() => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return;

    const channel = supabase
      .channel("crias-gm-shield")
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "Character",
        },
        () => {
          void mutateCharacters();
          void mutateCombat();
        }
      )
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "CombatEncounter",
        },
        () => {
          void mutateCombat();
        }
      )
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "CombatParticipant",
        },
        () => {
          void mutateCombat();
        }
      )
      .subscribe((status) => {
        setRealtimeLive(status === "SUBSCRIBED");
      });

    return () => {
      setRealtimeLive(false);
      void supabase.removeChannel(channel);
    };
  }, [mutateCharacters, mutateCombat]);

  // Mescla em tempo real os dados mais recentes das fichas (PV, VEL, Deslocamento) na tabela de combate
  const liveCombat = useMemo<CombatEncounterDTO>(() => {
    const base = combatState ?? EMPTY_COMBAT;
    const charById = new Map(characters.map((c) => [c.id, c]));

    const syncedParticipants: CombatParticipantDTO[] = base.participants.map(
      (p) => {
        if (p.type === "PLAYER" && p.characterId) {
          const liveChar = charById.get(p.characterId);
          if (liveChar) {
            const fixed = liveChar.velocidade;
            return {
              ...p,
              name: liveChar.name,
              ownerUsername: liveChar.ownerUsername,
              photoUrl: liveChar.photoUrl,
              fixedInitiative: fixed,
              totalInitiative: fixed + p.initiativeRoll,
              pvCurrent: liveChar.pvCurrent,
              pvMax: liveChar.pvMax,
              movement: liveChar.movement,
              flightMovement: liveChar.flightMovement,
            };
          }
        }
        return {
          ...p,
          totalInitiative: p.fixedInitiative + p.initiativeRoll,
        };
      }
    );

    const sorted = sortCombatParticipants(syncedParticipants);
    const validCurrentId =
      base.currentParticipantId &&
      sorted.some((p) => p.id === base.currentParticipantId)
        ? base.currentParticipantId
        : null;

    return {
      ...base,
      currentParticipantId: validCurrentId,
      participants: sorted,
    };
  }, [combatState, characters]);

  const activeTurnParticipant = useMemo(
    () =>
      liveCombat.participants.find(
        (p) => p.id === liveCombat.currentParticipantId
      ) ?? null,
    [liveCombat]
  );

  const runCombatRequest = useCallback(
    async (
      url: string,
      init: RequestInit
    ): Promise<CombatEncounterDTO | null> => {
      inFlightCombatRef.current += 1;
      setCombatBusy(true);
      setCombatError(null);
      try {
        const res = await fetch(url, init);
        const json = await res.json().catch(() => ({}));
        if (!res.ok) {
          throw new Error(json.error ?? "Erro ao atualizar combate.");
        }
        const encounter = json.encounter as CombatEncounterDTO;
        setCombatState(encounter);
        void mutateCombat(encounter, false);
        return encounter;
      } catch (err) {
        setCombatError(
          err instanceof Error ? err.message : "Erro ao salvar combate."
        );
        void mutateCombat();
        return null;
      } finally {
        inFlightCombatRef.current = Math.max(0, inFlightCombatRef.current - 1);
        if (inFlightCombatRef.current === 0) {
          setCombatBusy(false);
        }
      }
    },
    [mutateCombat]
  );

  const handleToggleCombatPanel = useCallback(() => {
    setCombatOpen((prev) => {
      const next = !prev;
      if (next && !combatState) {
        void mutateCombat();
      }
      return next;
    });
  }, [combatState, mutateCombat]);

  const handleSelectTurn = useCallback(
    (participantId: string) => {
      setCombatState((prev) =>
        prev
          ? {
              ...prev,
              isActive: true,
              currentParticipantId: participantId,
            }
          : prev
      );
      void runCombatRequest("/api/gm/combat", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "set_state",
          isActive: true,
          currentParticipantId: participantId,
        }),
      });
    },
    [runCombatRequest]
  );

  const handleNextTurn = useCallback(() => {
    const list = liveCombat.participants;
    if (list.length === 0) return;

    const currIdx = list.findIndex(
      (p) => p.id === liveCombat.currentParticipantId
    );
    let nextIdx = 0;
    let nextRound = liveCombat.round;

    if (currIdx === -1) {
      nextIdx = 0;
    } else if (currIdx + 1 >= list.length) {
      nextIdx = 0;
      nextRound = liveCombat.round + 1;
    } else {
      nextIdx = currIdx + 1;
    }

    const nextParticipantId = list[nextIdx].id;
    setCombatState((prev) =>
      prev
        ? {
            ...prev,
            isActive: true,
            round: nextRound,
            currentParticipantId: nextParticipantId,
          }
        : prev
    );

    void runCombatRequest("/api/gm/combat", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "set_state",
        isActive: true,
        round: nextRound,
        currentParticipantId: nextParticipantId,
      }),
    });
  }, [liveCombat, runCombatRequest]);

  const handlePrevTurn = useCallback(() => {
    const list = liveCombat.participants;
    if (list.length === 0) return;

    const currIdx = list.findIndex(
      (p) => p.id === liveCombat.currentParticipantId
    );
    let prevIdx = list.length - 1;
    let nextRound = liveCombat.round;

    if (currIdx <= 0) {
      prevIdx = list.length - 1;
      if (currIdx === 0 && liveCombat.round > 1) {
        nextRound = liveCombat.round - 1;
      }
    } else {
      prevIdx = currIdx - 1;
    }

    const prevParticipantId = list[prevIdx].id;
    setCombatState((prev) =>
      prev
        ? {
            ...prev,
            isActive: true,
            round: nextRound,
            currentParticipantId: prevParticipantId,
          }
        : prev
    );

    void runCombatRequest("/api/gm/combat", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "set_state",
        isActive: true,
        round: nextRound,
        currentParticipantId: prevParticipantId,
      }),
    });
  }, [liveCombat, runCombatRequest]);

  const handleUpdateParticipant = useCallback(
    (
      participantId: string,
      patch: Partial<{
        name: string;
        fixedInitiative: number;
        initiativeRoll: number;
        pvCurrent: number;
        pvMax: number;
        movement: number;
      }>
    ) => {
      // Optimistic UI imediato com reordenação automática
      setCombatState((prev) => {
        if (!prev) return prev;
        const updatedList = prev.participants.map((p) => {
          if (p.id !== participantId) return p;
          const nextFixed =
            p.type === "PLAYER"
              ? p.fixedInitiative
              : (patch.fixedInitiative ?? p.fixedInitiative);
          const nextRoll = patch.initiativeRoll ?? p.initiativeRoll;
          return {
            ...p,
            ...(p.type === "ENEMY" ? patch : {}),
            initiativeRoll: nextRoll,
            fixedInitiative: nextFixed,
            totalInitiative: nextFixed + nextRoll,
          };
        });
        return {
          ...prev,
          isActive: true,
          participants: sortCombatParticipants(updatedList),
        };
      });

      const merged = {
        ...(pendingParticipantPatchesRef.current.get(participantId) ?? {}),
        ...patch,
      };
      pendingParticipantPatchesRef.current.set(participantId, merged);

      const existingTimer = participantTimersRef.current.get(participantId);
      if (existingTimer) clearTimeout(existingTimer);

      const timer = setTimeout(() => {
        participantTimersRef.current.delete(participantId);
        const toSend = pendingParticipantPatchesRef.current.get(participantId);
        pendingParticipantPatchesRef.current.delete(participantId);
        if (!toSend) return;

        void runCombatRequest(`/api/gm/combat/participants/${participantId}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(toSend),
        });
      }, 280);

      participantTimersRef.current.set(participantId, timer);
    },
    [runCombatRequest]
  );

  const handleAddEnemy = useCallback(
    async (data: {
      name: string;
      fixedInitiative: number;
      initiativeRoll: number;
      pvCurrent: number;
      pvMax: number;
      movement: number;
    }) => {
      await runCombatRequest("/api/gm/combat/participants", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
    },
    [runCombatRequest]
  );

  const handleRemoveEnemy = useCallback(
    (participantId: string) => {
      setCombatState((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          currentParticipantId:
            prev.currentParticipantId === participantId
              ? null
              : prev.currentParticipantId,
          participants: prev.participants.filter((p) => p.id !== participantId),
        };
      });

      void runCombatRequest(`/api/gm/combat/participants/${participantId}`, {
        method: "DELETE",
      });
    },
    [runCombatRequest]
  );

  const handleReorderTie = useCallback(
    (index: number, direction: "up" | "down") => {
      const list = [...liveCombat.participants];
      const swapIndex = direction === "up" ? index - 1 : index + 1;
      if (swapIndex < 0 || swapIndex >= list.length) return;
      if (list[index].totalInitiative !== list[swapIndex].totalInitiative) {
        return;
      }

      const temp = list[index];
      list[index] = list[swapIndex];
      list[swapIndex] = temp;

      const withUpdatedTieOrder = list.map((p, idx) => ({
        ...p,
        tieBreakerOrder: idx,
      }));
      const orderedIds = withUpdatedTieOrder.map((p) => p.id);

      setCombatState((prev) =>
        prev ? { ...prev, participants: withUpdatedTieOrder } : prev
      );

      void runCombatRequest("/api/gm/combat", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "reorder",
          orderedIds,
        }),
      });
    },
    [liveCombat.participants, runCombatRequest]
  );

  const handleResetRolls = useCallback(() => {
    setCombatState((prev) => {
      if (!prev) return prev;
      const reset = prev.participants.map((p) => ({
        ...p,
        initiativeRoll: 0,
        totalInitiative: p.fixedInitiative,
      }));
      return {
        ...prev,
        participants: sortCombatParticipants(reset),
      };
    });

    void runCombatRequest("/api/gm/combat", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "reset_rolls" }),
    });
  }, [runCombatRequest]);

  const handleClearCombat = useCallback(async () => {
    await runCombatRequest("/api/gm/combat", {
      method: "DELETE",
    });
  }, [runCombatRequest]);

  const filtered = characters.filter((c) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return (
      c.name.toLowerCase().includes(q) ||
      c.ownerUsername.toLowerCase().includes(q) ||
      HERO_CLASS_LABELS[c.heroClass].toLowerCase().includes(q)
    );
  });

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  return (
    <div className="min-h-screen bg-comic-ink pb-10">
      {/* Cabeçalho Global HQ */}
      <ComicHeader
        activeNav="campanhas"
        viewerRole="GM"
        viewerUsername={gmUsername}
        realtimeLive={realtimeLive}
        onLogout={handleLogout}
      />

      <main className="mx-auto max-w-[1640px] px-2.5 pt-3 sm:px-3.5">
        {/* Faixa de Controle do Escudo do Mestre */}
        <div className="comic-panel mb-3 overflow-hidden shadow-comic">
          <div className="comic-banner-red flex-wrap gap-2 py-2">
            <div className="flex items-center gap-2">
              <Users className="h-4 w-4 text-comic-yellow" />
              <h1 className="comic-banner-title text-base sm:text-lg">
                ESCUDO DO MESTRE • HERÓIS EM OPERAÇÃO ({characters.length})
              </h1>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {/* Botão de Destaque: COMBATE */}
              <button
                type="button"
                aria-expanded={combatOpen}
                onClick={handleToggleCombatPanel}
                className={`inline-flex items-center gap-1.5 rounded-[2px] border-2 border-comic-ink px-3.5 py-1 font-display text-xs font-bold italic uppercase tracking-wider shadow-comic-xs transition-all active:translate-x-[1.5px] active:translate-y-[1.5px] active:shadow-none ${
                  combatOpen
                    ? "bg-comic-ink text-comic-yellow hover:bg-comic-charcoal"
                    : "bg-comic-yellow text-comic-ink hover:bg-[#F0C55A]"
                }`}
              >
                <Swords className="h-3.5 w-3.5 stroke-[2.5]" />
                <span>COMBATE</span>
                {liveCombat.isActive && (
                  <span className="ml-0.5 border border-comic-ink bg-comic-red px-1.5 py-0.5 text-[9px] not-italic text-white">
                    ATIVO
                  </span>
                )}
              </button>

              <span className="border-2 border-comic-ink bg-comic-paper-bright px-2.5 py-0.5 font-display text-[11px] font-bold italic uppercase text-comic-ink">
                Mestre: @{gmUsername}
              </span>
            </div>
          </div>

          <div className="flex flex-col items-stretch justify-between gap-2.5 bg-comic-paper p-3 sm:flex-row sm:items-center">
            <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-comic-muted">
              <span>
                Acompanhe PV, PP, Defesa, Deslocamento e acesse qualquer ficha
                de herói em tempo real.
              </span>
              {activeTurnParticipant && !combatOpen && (
                <button
                  type="button"
                  onClick={() => setCombatOpen(true)}
                  className="inline-flex items-center gap-1.5 border-2 border-comic-ink bg-comic-yellow px-2 py-0.5 font-display text-[11px] font-bold italic uppercase text-comic-ink shadow-comic-xs hover:bg-[#F0C55A]"
                >
                  <Crown className="h-3 w-3 text-comic-red" />
                  Na vez: {activeTurnParticipant.name}
                </button>
              )}
            </div>
            <div className="relative w-full sm:w-80">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-comic-muted" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Buscar herói, classe ou jogador..."
                className="comic-input py-1.5 pl-8 text-xs"
              />
            </div>
          </div>
        </div>

        {/* Painel Expansível do Modo de Combate (ocultar preserva todo o estado salvo) */}
        <AnimatePresence initial={false}>
          {combatOpen && (
            <motion.div
              key="gm-combat-tracker"
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.16 }}
            >
              <CombatTrackerPanel
                encounter={liveCombat}
                busy={combatBusy}
                error={combatError}
                onSelectTurn={handleSelectTurn}
                onPrevTurn={handlePrevTurn}
                onNextTurn={handleNextTurn}
                onUpdateParticipant={handleUpdateParticipant}
                onAddEnemy={handleAddEnemy}
                onRemoveEnemy={handleRemoveEnemy}
                onReorderTie={handleReorderTie}
                onResetRolls={handleResetRolls}
                onClearCombat={handleClearCombat}
              />
            </motion.div>
          )}
        </AnimatePresence>

        {/* Grade de Quadros HQ dos Heróis */}
        {filtered.length === 0 ? (
          <div className="comic-panel p-10 text-center">
            <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center border-2 border-comic-ink bg-comic-yellow text-comic-ink shadow-comic-xs">
              <Shield className="h-7 w-7" />
            </div>
            <h2 className="font-display text-lg font-bold italic uppercase tracking-wider text-comic-ink">
              {characters.length === 0
                ? "Nenhum herói cadastrado na campanha"
                : "Nenhum herói corresponde à busca"}
            </h2>
            <p className="mt-1 text-xs text-comic-muted">
              Assim que os jogadores criarem suas contas, suas fichas aparecerão
              aqui automaticamente em tempo real.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2 xl:grid-cols-3">
            {filtered.map((hero) => {
              const totalDefense = calculateFinalDefense(
                hero.velocidade,
                hero.defenseBonus
              );
              const pvPct = Math.max(
                0,
                Math.min(
                  100,
                  Math.round((hero.pvCurrent / Math.max(1, hero.pvMax)) * 100)
                )
              );
              const ppPct = Math.max(
                0,
                Math.min(
                  100,
                  Math.round((hero.ppCurrent / Math.max(1, hero.ppMax)) * 100)
                )
              );
              const isHeroTurn = Boolean(
                activeTurnParticipant &&
                  activeTurnParticipant.type === "PLAYER" &&
                  activeTurnParticipant.characterId === hero.id
              );

              return (
                <Link
                  key={hero.id}
                  href={`/personagem/${hero.id}`}
                  className="group block focus:outline-none"
                >
                  <motion.article
                    whileHover={{ y: -2 }}
                    transition={{ duration: 0.14 }}
                    className={`comic-panel flex h-full flex-col justify-between overflow-hidden transition-all ${
                      isHeroTurn
                        ? "comic-turn-gold-card"
                        : "shadow-comic group-hover:shadow-comic-yellow"
                    }`}
                  >
                    {/* Faixa Superior Vermelha com Nome, Selo NA VEZ (quando no turno) e Nível */}
                    <div className="comic-banner-red gap-2">
                      <div className="flex min-w-0 items-center gap-2">
                        <h3 className="comic-banner-title truncate text-base">
                          {hero.name}
                        </h3>
                        {isHeroTurn && (
                          <span className="inline-flex shrink-0 items-center gap-1 border-2 border-comic-ink bg-comic-yellow px-2 py-0.5 font-display text-[10px] font-bold italic uppercase tracking-wider text-comic-ink shadow-comic-xs">
                            <Crown className="h-3 w-3 text-comic-red" />
                            NA VEZ
                          </span>
                        )}
                      </div>
                      <span className="shrink-0 border-2 border-comic-ink bg-comic-yellow px-2 py-0.5 font-display text-[11px] font-bold uppercase text-comic-ink">
                        NV. {hero.level}
                      </span>
                    </div>

                    {/* Corpo do Painel HQ */}
                    <div className="flex flex-1 flex-col justify-between p-3.5">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex min-w-0 items-center gap-3">
                          <HeroAvatar
                            photoUrl={hero.photoUrl}
                            name={hero.name}
                            size="md"
                          />
                          <div className="min-w-0">
                            <span className="inline-block border-2 border-comic-ink bg-comic-blue px-2 py-0.5 font-display text-[10px] font-bold uppercase tracking-wider text-white">
                              {HERO_CLASS_LABELS[hero.heroClass]}
                            </span>
                            {hero.secretIdentity && (
                              <p className="mt-1 truncate text-xs font-bold text-comic-ink">
                                {hero.secretIdentity}
                              </p>
                            )}
                            <p className="mt-0.5 font-sans text-[11px] font-semibold text-comic-muted">
                              @{hero.ownerUsername}
                            </p>
                          </div>
                        </div>

                        {/* Quadros Defesa & Deslocamento */}
                        <div className="flex shrink-0 gap-1.5">
                          <div className="flex flex-col items-center border-2 border-comic-ink bg-comic-paper-bright px-2.5 py-1 text-center shadow-comic-xs">
                            <span className="font-display text-[9px] font-bold uppercase tracking-wider text-comic-red">
                              DEFESA
                            </span>
                            <span className="font-display text-2xl font-bold leading-tight tabular-nums text-comic-ink">
                              {totalDefense}
                            </span>
                          </div>
                          <div className="flex flex-col items-center border-2 border-comic-ink bg-comic-paper-bright px-2 py-1 text-center shadow-comic-xs">
                            <span className="font-display text-[9px] font-bold uppercase tracking-wider text-comic-blue">
                              DESLOC.
                            </span>
                            <span className="mt-0.5 inline-flex items-center gap-0.5 font-display text-lg font-bold leading-tight tabular-nums text-comic-ink">
                              <Footprints className="h-3.5 w-3.5 stroke-comic-ink stroke-[2]" />
                              {hero.movement}m
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Barras de PV (Verde) e PP (Azul) */}
                      <div className="mt-3.5 space-y-2">
                        <div>
                          <div className="mb-1 flex items-center justify-between text-[11px]">
                            <span className="inline-flex items-center gap-1 font-display font-bold uppercase tracking-wider text-comic-ink">
                              <Heart className="h-3.5 w-3.5 fill-comic-red stroke-comic-ink stroke-[2]" />
                              PV
                            </span>
                            <span className="font-display font-bold tabular-nums text-comic-ink">
                              {hero.pvCurrent} / {hero.pvMax}
                            </span>
                          </div>
                          <div className="h-3 w-full overflow-hidden border-2 border-comic-ink bg-comic-charcoal">
                            <div
                              style={{ width: `${pvPct}%` }}
                              className="relative h-full bg-comic-green transition-all duration-300"
                            >
                              <div
                                aria-hidden="true"
                                className="absolute inset-x-0 top-0 h-[2px] bg-[#64DF83]"
                              />
                            </div>
                          </div>
                        </div>

                        <div>
                          <div className="mb-1 flex items-center justify-between text-[11px]">
                            <span className="inline-flex items-center gap-1 font-display font-bold uppercase tracking-wider text-comic-ink">
                              <Zap className="h-3.5 w-3.5 fill-comic-yellow stroke-comic-ink stroke-[2]" />
                              PP
                            </span>
                            <span className="font-display font-bold tabular-nums text-comic-ink">
                              {hero.ppCurrent} / {hero.ppMax}
                            </span>
                          </div>
                          <div className="h-3 w-full overflow-hidden border-2 border-comic-ink bg-comic-charcoal">
                            <div
                              style={{ width: `${ppPct}%` }}
                              className="relative h-full bg-comic-blue transition-all duration-300"
                            >
                              <div
                                aria-hidden="true"
                                className="absolute inset-x-0 top-0 h-[2px] bg-[#5E93C2]"
                              />
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Rodapé Amarelo de Acesso Rápido */}
                    <div
                      className={`flex items-center justify-between border-t-[2.5px] border-comic-ink px-3.5 py-2 comic-halftone-yellow transition-colors ${
                        isHeroTurn
                          ? "bg-[#F3C94C] group-hover:bg-comic-yellow"
                          : "bg-comic-yellow group-hover:bg-[#F0C55A]"
                      }`}
                    >
                      <span className="font-display text-xs font-bold italic uppercase tracking-wider text-comic-ink">
                        {isHeroTurn
                          ? "★ TURNO ATIVO — ABRIR FICHA"
                          : "ABRIR FICHA COMPLETA"}
                      </span>
                      <ChevronRight className="h-4 w-4 stroke-comic-ink stroke-[2.8] transition-transform group-hover:translate-x-1" />
                    </div>
                  </motion.article>
                </Link>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
