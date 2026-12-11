"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import useSWR from "swr";
import { motion } from "framer-motion";
import {
  ChevronRight,
  Heart,
  Search,
  Shield,
  Users,
  Zap,
} from "lucide-react";
import type { GmCharacterCardDTO } from "@/types/rpg";
import {
  calculateFinalDefense,
  HERO_CLASS_LABELS,
} from "@/lib/rpg-rules";
import { getSupabaseBrowserClient } from "@/lib/supabase-browser";
import { ComicHeader, HeroAvatar } from "@/components/HudChrome";

interface GmShieldClientProps {
  initialCharacters: GmCharacterCardDTO[];
  gmUsername: string;
}

const gmFetcher = async (url: string): Promise<GmCharacterCardDTO[]> => {
  const res = await fetch(url, { cache: "no-store" });
  if (!res.ok) throw new Error("Falha ao atualizar Escudo do Mestre");
  const json = await res.json();
  return json.characters as GmCharacterCardDTO[];
};

export function GmShieldClient({
  initialCharacters,
  gmUsername,
}: GmShieldClientProps) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [realtimeLive, setRealtimeLive] = useState(false);

  const { data: characters = initialCharacters, mutate } = useSWR<
    GmCharacterCardDTO[]
  >("/api/gm/characters", gmFetcher, {
    fallbackData: initialCharacters,
    refreshInterval: realtimeLive ? 0 : 2500,
    revalidateOnFocus: true,
    revalidateOnReconnect: true,
  });

  // Supabase Realtime: atualiza o Escudo do Mestre instantaneamente quando qualquer jogador edita sua ficha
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
          void mutate();
        }
      )
      .subscribe((status) => {
        setRealtimeLive(status === "SUBSCRIBED");
      });

    return () => {
      setRealtimeLive(false);
      void supabase.removeChannel(channel);
    };
  }, [mutate]);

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
        <div className="comic-panel mb-3 overflow-hidden">
          <div className="comic-banner-red flex-wrap gap-2 py-2">
            <div className="flex items-center gap-2">
              <Users className="h-4 w-4 text-comic-yellow" />
              <h1 className="comic-banner-title text-base sm:text-lg">
                ESCUDO DO MESTRE • HERÓIS EM OPERAÇÃO ({characters.length})
              </h1>
            </div>
            <span className="border-2 border-comic-ink bg-comic-yellow px-2.5 py-0.5 font-display text-[11px] font-bold italic uppercase text-comic-ink">
              Mestre: @{gmUsername}
            </span>
          </div>

          <div className="flex flex-col items-stretch justify-between gap-2.5 bg-comic-paper p-3 sm:flex-row sm:items-center">
            <p className="text-xs font-medium text-comic-muted">
              Acompanhe PV, PP, Defesa e acesse qualquer ficha de herói em tempo
              real.
            </p>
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
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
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

              return (
                <Link
                  key={hero.id}
                  href={`/personagem/${hero.id}`}
                  className="group block focus:outline-none"
                >
                  <motion.article
                    whileHover={{ y: -2 }}
                    transition={{ duration: 0.14 }}
                    className="comic-panel flex h-full flex-col justify-between overflow-hidden transition-shadow group-hover:shadow-comic-yellow"
                  >
                    {/* Faixa Superior Vermelha com Nome e Nível */}
                    <div className="comic-banner-red">
                      <h3 className="comic-banner-title truncate text-base">
                        {hero.name}
                      </h3>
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

                        {/* Quadro Defesa */}
                        <div className="flex shrink-0 flex-col items-center border-2 border-comic-ink bg-comic-paper-bright px-2.5 py-1 text-center shadow-comic-xs">
                          <span className="font-display text-[9px] font-bold uppercase tracking-wider text-comic-red">
                            DEFESA
                          </span>
                          <span className="font-display text-2xl font-bold leading-tight tabular-nums text-comic-ink">
                            {totalDefense}
                          </span>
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
                              className="h-full bg-gradient-to-r from-[#1E873C] via-comic-green to-comic-green-bright transition-all duration-300"
                            />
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
                              className="h-full bg-gradient-to-r from-comic-blue-dark via-comic-blue to-[#4A83B5] transition-all duration-300"
                            />
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Rodapé Amarelo de Acesso Rápido */}
                    <div className="flex items-center justify-between border-t-[2.5px] border-comic-ink bg-comic-yellow px-3.5 py-2 comic-halftone-yellow transition-colors group-hover:bg-[#F0C55A]">
                      <span className="font-display text-xs font-bold italic uppercase tracking-wider text-comic-ink">
                        ABRIR FICHA COMPLETA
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
