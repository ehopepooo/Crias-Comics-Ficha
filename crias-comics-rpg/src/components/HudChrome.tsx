"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  BookOpen,
  Camera,
  CheckCircle2,
  Image as ImageIcon,
  Link2,
  Loader2,
  LogOut,
  Radio,
  Settings,
  Shield,
  Trash2,
  Upload,
  User,
  Users,
  X,
} from "lucide-react";
import {
  compressAvatarToDataUrl,
  validateAvatarFile,
} from "@/lib/image-upload";
import {
  HERO_ATTRIBUTES_ORDER,
  HERO_ATTRIBUTE_META,
  HERO_CLASS_OPTIONS,
  HEROISM_TUTORIAL_TEXT,
  TRAINING_LEVEL_OPTIONS,
} from "@/lib/rpg-rules";
import type { SaveStatus, UserRoleKey } from "@/types/rpg";

export function HudBackground() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-comic-ink"
    >
      {/* Textura sutil de tinta impressa no fundo preto das sarjetas */}
      <div
        className="absolute inset-0 opacity-20"
        style={{
          backgroundImage:
            "radial-gradient(rgba(244, 240, 231, 0.08) 1px, transparent 1px)",
          backgroundSize: "16px 16px",
        }}
      />
    </div>
  );
}

export function TechCorners({
  className = "opacity-35",
}: {
  className?: string;
}) {
  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute right-0 top-0 h-16 w-24 comic-halftone-paper ${className}`}
      style={{
        maskImage: "radial-gradient(circle at top right, black 20%, transparent 75%)",
        WebkitMaskImage:
          "radial-gradient(circle at top right, black 20%, transparent 75%)",
      }}
    />
  );
}

interface HeroAvatarProps {
  photoUrl: string | null;
  name: string;
  size?: "sm" | "md" | "lg" | "xl" | "panel";
  editable?: boolean;
  onClick?: () => void;
}

const AVATAR_SIZES = {
  sm: "h-12 w-12",
  md: "h-16 w-16",
  lg: "h-24 w-24",
  xl: "h-32 w-32",
  panel: "h-full min-h-[178px] w-full",
};

export function HeroAvatar({
  photoUrl,
  name,
  size = "xl",
  editable = false,
  onClick,
}: HeroAvatarProps) {
  const [failed, setFailed] = useState(false);
  const showImg = Boolean(photoUrl && !failed);

  const frame = (
    <div
      className={`relative shrink-0 overflow-hidden border-[3px] border-comic-ink bg-[#22466B] ${AVATAR_SIZES[size]} ${
        editable ? "cursor-pointer transition-transform" : ""
      }`}
    >
      {showImg ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          key={photoUrl!}
          src={photoUrl!}
          alt={`Retrato de ${name}`}
          onError={() => setFailed(true)}
          className="h-full w-full object-cover contrast-[1.06]"
        />
      ) : (
        <div className="relative flex h-full w-full flex-col items-center justify-center overflow-hidden bg-gradient-to-b from-[#315C85] via-[#244769] to-[#132538]">
          {/* Retícula de quadrinhos no fundo do retrato */}
          <div className="comic-halftone-blue pointer-events-none absolute inset-0 opacity-70" />
          {/* Silhueta de prédios ao fundo */}
          <svg
            aria-hidden="true"
            viewBox="0 0 160 70"
            className="pointer-events-none absolute bottom-0 left-0 right-0 w-full text-comic-ink/90"
            preserveAspectRatio="none"
          >
            <path
              fill="currentColor"
              d="M0 70V34h16V18h14v24h10V10h18v32h12V24h16v18h14V6h20v36h10V22h16v48H0z"
            />
            <g fill="#E6B747" opacity="0.8">
              <rect x="20" y="24" width="3" height="4" />
              <rect x="25" y="32" width="3" height="4" />
              <rect x="44" y="16" width="3" height="4" />
              <rect x="50" y="24" width="3" height="4" />
              <rect x="104" y="14" width="3" height="4" />
              <rect x="110" y="22" width="3" height="4" />
              <rect x="136" y="28" width="3" height="4" />
            </g>
          </svg>
          {/* Emblema heroico */}
          <div className="relative z-10 flex flex-col items-center">
            <div className="flex h-14 w-14 items-center justify-center border-2 border-comic-ink bg-comic-red text-comic-yellow shadow-comic-xs">
              <Shield className="h-8 w-8 stroke-[2.2]" />
            </div>
            {size === "panel" && (
              <span className="mt-2 border border-comic-ink bg-comic-yellow px-2 py-0.5 font-display text-[10px] font-bold italic uppercase tracking-wider text-comic-ink">
                Sem Retrato
              </span>
            )}
          </div>
        </div>
      )}

      {/* Borda interna de tinta sutil */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 ring-1 ring-inset ring-black/25"
      />

      {editable && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-comic-ink/75 opacity-0 transition-opacity group-hover/avatar:opacity-100">
          <div className="flex flex-col items-center border-2 border-comic-ink bg-comic-yellow px-2.5 py-1.5 text-comic-ink shadow-comic-xs">
            <Camera className="h-4 w-4" />
            <span className="mt-0.5 font-display text-[10px] font-bold italic uppercase tracking-wider">
              Alterar Foto
            </span>
          </div>
        </div>
      )}
    </div>
  );

  if (editable && onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        aria-label="Alterar foto do personagem"
        title="Clique para alterar a foto do herói"
        className={`group/avatar relative block text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-comic-yellow ${
          size === "panel" ? "h-full w-full" : ""
        }`}
      >
        {frame}
      </button>
    );
  }

  return frame;
}

/* ============================================================================
   GLOBAL COMIC HEADER & NAVIGATION BAR (Marvel / Spider-Man Skyline Style)
   ============================================================================ */
interface ComicHeaderProps {
  activeNav: "fichas" | "campanhas";
  viewerRole: UserRoleKey;
  viewerUsername: string;
  ownerUsername?: string;
  realtimeLive: boolean;
  saveStatus?: SaveStatus;
  showGmBackLink?: boolean;
  onOpenPhotoModal?: () => void;
  onLogout: () => Promise<void> | void;
}

export function ComicHeader({
  activeNav,
  viewerRole,
  viewerUsername,
  ownerUsername,
  realtimeLive,
  saveStatus,
  showGmBackLink = false,
  onOpenPhotoModal,
  onLogout,
}: ComicHeaderProps) {
  const [libraryOpen, setLibraryOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [campaignModalOpen, setCampaignModalOpen] = useState(false);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setAccountMenuOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  const navLinkBase =
    "font-display text-xs sm:text-[13px] font-bold uppercase tracking-[0.09em] transition-colors cursor-pointer";

  return (
    <>
      <header className="sticky top-0 z-30 border-b-[3px] border-comic-ink bg-comic-ink text-white">
        {/* Fundo ilustrado: Skyline de cidade noturna + teia no canto direito */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 overflow-hidden"
        >
          {/* Halo carmesim noturno atrás dos prédios */}
          <div
            className="absolute inset-y-0 left-[38%] right-[12%] opacity-60"
            style={{
              background:
                "radial-gradient(ellipse at 55% 100%, rgba(201,54,50,0.48) 0%, rgba(158,36,33,0.18) 48%, transparent 78%)",
            }}
          />

          {/* Silhueta do skyline da cidade com janelas amarelas */}
          <svg
            viewBox="0 0 1440 80"
            preserveAspectRatio="xMidYMax slice"
            className="absolute bottom-0 left-0 h-full w-full"
          >
            {/* Prédios de fundo (tom chumbo/vermelho escuro) */}
            <path
              fill="#191314"
              d="M520 80V34h26V22h18v24h16V14h32v30h14V28h28v16h18V8h24v36h18V24h26v20h20V16h34v28h16V30h28v22h22V12h28v34h20V26h26v54H520z"
            />
            {/* Prédios em primeiro plano (preto nanquim) */}
            <path
              fill="#080808"
              d="M480 80V44h30V28h22v22h14V18h28v32h18V32h24v20h14V12h12l4-8 4 8h12v34h16V26h30v24h16V20h26v30h20V14h18l3-7 3 7h14v32h18V34h28v18h16V22h26v28h24V38h34v42H480z"
            />
            {/* Janelas quentes amarelas nos prédios */}
            <g fill="#E6B747" opacity="0.85">
              <rect x="518" y="36" width="3" height="4" />
              <rect x="524" y="36" width="3" height="4" />
              <rect x="518" y="44" width="3" height="4" />
              <rect x="556" y="26" width="3" height="4" />
              <rect x="562" y="26" width="3" height="4" />
              <rect x="568" y="34" width="3" height="4" />
              <rect x="556" y="42" width="3" height="4" />
              <rect x="606" y="38" width="3" height="4" />
              <rect x="612" y="46" width="3" height="4" />
              <rect x="646" y="20" width="3" height="4" />
              <rect x="652" y="20" width="3" height="4" />
              <rect x="658" y="28" width="3" height="4" />
              <rect x="646" y="36" width="3" height="4" />
              <rect x="652" y="44" width="3" height="4" />
              <rect x="694" y="34" width="3" height="4" />
              <rect x="700" y="34" width="3" height="4" />
              <rect x="706" y="42" width="3" height="4" />
              <rect x="738" y="28" width="3" height="4" />
              <rect x="744" y="36" width="3" height="4" />
              <rect x="750" y="28" width="3" height="4" />
              <rect x="786" y="24" width="3" height="4" />
              <rect x="792" y="32" width="3" height="4" />
              <rect x="798" y="24" width="3" height="4" />
              <rect x="792" y="42" width="3" height="4" />
              <rect x="836" y="40" width="3" height="4" />
              <rect x="844" y="48" width="3" height="4" />
              <rect x="878" y="30" width="3" height="4" />
              <rect x="884" y="38" width="3" height="4" />
              <rect x="920" y="44" width="3" height="4" />
            </g>
          </svg>

          {/* Teia de aranha fina no canto superior direito */}
          <svg
            viewBox="0 0 180 90"
            className="absolute right-0 top-0 h-full w-44 text-[#F4F0E7]/25"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.1"
          >
            <line x1="180" y1="0" x2="65" y2="90" />
            <line x1="180" y1="0" x2="108" y2="90" />
            <line x1="180" y1="0" x2="148" y2="90" />
            <line x1="180" y1="0" x2="25" y2="55" />
            <line x1="180" y1="0" x2="10" y2="18" />
            <path d="M155 0 Q150 18 164 26 Q172 30 180 28" />
            <path d="M126 0 Q122 28 144 45 Q162 56 180 54" />
            <path d="M92 0 Q92 42 122 65 Q150 82 180 78" />
            <path d="M56 0 Q64 52 98 84" />
          </svg>
        </div>

        {/* Conteúdo da Barra Superior */}
        <div className="relative z-10 mx-auto flex max-w-[1640px] flex-wrap items-center justify-between gap-x-4 gap-y-2 px-3 py-2 lg:px-5">
          {/* Esquerda: Logo HQ + Navegação */}
          <div className="flex flex-wrap items-center gap-3 md:gap-5">
            <Link
              href={viewerRole === "GM" ? "/gm" : "/"}
              className="group flex flex-col leading-none focus:outline-none"
            >
              <span className="font-comic text-xl leading-[0.88] tracking-wider text-comic-red comic-logo-stroke transition-transform group-hover:-skew-x-6 sm:text-2xl">
                CRIAS
              </span>
              <span className="font-comic text-base leading-[0.95] tracking-wider text-comic-yellow comic-logo-stroke sm:text-lg">
                COMICS RPG
              </span>
            </Link>

            <span
              aria-hidden="true"
              className="hidden h-7 w-[2px] bg-[#F4F0E7]/35 sm:inline-block"
            />

            <nav
              aria-label="Navegação Principal"
              className="flex flex-wrap items-center gap-2 sm:gap-3"
            >
              <Link
                href={viewerRole === "GM" ? "/gm" : "/"}
                className={`${navLinkBase} ${
                  activeNav === "fichas"
                    ? "text-comic-yellow underline decoration-comic-red decoration-2 underline-offset-4"
                    : "text-[#F4F0E7] hover:text-comic-yellow"
                }`}
              >
                FICHAS
              </Link>

              <span className="text-[10px] text-comic-yellow/80" aria-hidden="true">
                •
              </span>

              {viewerRole === "GM" ? (
                <Link
                  href="/gm"
                  className={`${navLinkBase} ${
                    activeNav === "campanhas"
                      ? "text-comic-yellow underline decoration-comic-red decoration-2 underline-offset-4"
                      : "text-[#F4F0E7] hover:text-comic-yellow"
                  }`}
                >
                  CAMPANHAS
                </Link>
              ) : (
                <button
                  type="button"
                  onClick={() => setCampaignModalOpen(true)}
                  className={`${navLinkBase} text-[#F4F0E7] hover:text-comic-yellow`}
                >
                  CAMPANHAS
                </button>
              )}

              <span className="text-[10px] text-comic-yellow/80" aria-hidden="true">
                •
              </span>

              <button
                type="button"
                onClick={() => setLibraryOpen(true)}
                className={`${navLinkBase} text-[#F4F0E7] hover:text-comic-yellow`}
              >
                BIBLIOTECA
              </button>

              <span className="text-[10px] text-comic-yellow/80" aria-hidden="true">
                •
              </span>

              <button
                type="button"
                onClick={() => setSettingsOpen(true)}
                className={`${navLinkBase} text-[#F4F0E7] hover:text-comic-yellow`}
              >
                CONFIGURAÇÕES
              </button>
            </nav>

            {showGmBackLink && viewerRole === "GM" && (
              <Link
                href="/gm"
                className="comic-btn-yellow py-1 text-[11px]"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Escudo do Mestre
              </Link>
            )}
          </div>

          {/* Direita: Status de Salvamento + Legenda Amarela HQ + Conta */}
          <div className="flex items-center gap-2.5 sm:gap-3">
            {/* Indicador discreto de auto-save quando ativo */}
            {saveStatus && saveStatus !== "idle" && (
              <div className="flex items-center gap-1 border-2 border-comic-ink bg-comic-paper px-2 py-0.5 font-display text-[11px] font-bold uppercase tracking-wider text-comic-ink">
                {saveStatus === "saving" && (
                  <>
                    <Loader2 className="h-3 w-3 animate-spin text-comic-blue" />
                    <span>Salvando...</span>
                  </>
                )}
                {saveStatus === "saved" && (
                  <>
                    <CheckCircle2 className="h-3 w-3 text-comic-green" />
                    <span>Salvo</span>
                  </>
                )}
                {saveStatus === "error" && (
                  <>
                    <AlertCircle className="h-3 w-3 text-comic-red" />
                    <span className="text-comic-red">Erro</span>
                  </>
                )}
              </div>
            )}

            {/* Caixa de legenda amarela inclinada — fiel ao mockup */}
            <div className="hidden -skew-x-6 border-2 border-comic-ink bg-comic-yellow px-3 py-1 text-center shadow-[2px_2px_0_#000] xl:block">
              <p className="skew-x-6 font-display text-[11px] font-bold italic uppercase leading-tight tracking-wide text-comic-ink">
                GRANDES HERÓIS
                <br />
                FAZEM GRANDES HISTÓRIAS!
              </p>
            </div>

            {/* Menu de Conta do Usuário */}
            <div ref={menuRef} className="relative">
              <button
                type="button"
                onClick={() => setAccountMenuOpen((prev) => !prev)}
                aria-label="Menu da conta"
                title={`Conta: ${viewerUsername}`}
                className="flex h-9 w-9 items-center justify-center rounded-full border-2 border-[#F4F0E7] bg-comic-ink text-[#F4F0E7] transition-colors hover:border-comic-yellow hover:text-comic-yellow focus:outline-none focus-visible:ring-2 focus-visible:ring-comic-yellow"
              >
                <User className="h-5 w-5" />
              </button>

              <AnimatePresence>
                {accountMenuOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 6, scale: 0.96 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 6, scale: 0.96 }}
                    transition={{ duration: 0.14 }}
                    className="comic-panel absolute right-0 mt-2 w-64 shadow-comic-lg"
                  >
                    <div className="comic-banner-red">
                      <span className="comic-banner-title text-xs">
                        {viewerRole === "GM" ? "CONTA DO MESTRE" : "CONTA DO HERÓI"}
                      </span>
                      <span className="border border-comic-ink bg-comic-yellow px-1.5 py-0.5 font-display text-[10px] font-bold uppercase text-comic-ink">
                        {viewerRole === "GM" ? "GM" : "JOGADOR"}
                      </span>
                    </div>

                    <div className="space-y-2.5 p-3 text-xs">
                      <div className="border-b border-comic-ink/20 pb-2">
                        <p className="font-bold text-comic-ink">
                          @{viewerUsername}
                        </p>
                        {ownerUsername && viewerRole === "GM" && (
                          <p className="mt-0.5 text-[11px] text-comic-muted">
                            Editando ficha de @{ownerUsername}
                          </p>
                        )}
                      </div>

                      <div className="flex items-center gap-1.5 font-display text-[11px] font-bold uppercase tracking-wider text-comic-ink">
                        <Radio
                          className={`h-3.5 w-3.5 ${
                            realtimeLive
                              ? "animate-pulse text-comic-green"
                              : "text-comic-blue"
                          }`}
                        />
                        {realtimeLive ? "Tempo Real Ativo" : "Sincronizado"}
                      </div>

                      <div className="flex flex-col gap-1.5 pt-1">
                        <button
                          type="button"
                          onClick={() => {
                            setAccountMenuOpen(false);
                            setSettingsOpen(true);
                          }}
                          className="comic-btn-paper w-full justify-start text-[11px]"
                        >
                          <Settings className="h-3.5 w-3.5" />
                          Configurações
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setAccountMenuOpen(false);
                            void onLogout();
                          }}
                          className="comic-btn-danger w-full justify-start text-[11px]"
                        >
                          <LogOut className="h-3.5 w-3.5" />
                          Sair da Conta
                        </button>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </div>
      </header>

      {/* Modal: BIBLIOTECA OFICIAL DE REGRAS (Crias Comics RPG) */}
      <AnimatePresence>
        {libraryOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setLibraryOpen(false)}
            role="dialog"
            aria-modal="true"
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 8 }}
              transition={{ duration: 0.15 }}
              onClick={(e) => e.stopPropagation()}
              className="comic-panel relative max-h-[88vh] w-full max-w-2xl overflow-y-auto shadow-comic-lg"
            >
              <div className="comic-banner-red sticky top-0 z-10">
                <div className="flex items-center gap-2">
                  <BookOpen className="h-4 w-4 text-comic-yellow" />
                  <h3 className="comic-banner-title text-base">
                    BIBLIOTECA • GUIA RÁPIDO CRIAS COMICS RPG
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setLibraryOpen(false)}
                  aria-label="Fechar biblioteca"
                  className="border-2 border-comic-ink bg-comic-paper p-0.5 text-comic-ink hover:bg-comic-yellow"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="space-y-4 p-4 text-xs leading-relaxed text-comic-text">
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="comic-subpanel p-3">
                    <h4 className="font-display text-xs font-bold uppercase tracking-wider text-comic-red">
                      Fórmulas de Combate
                    </h4>
                    <ul className="mt-1.5 space-y-1 text-comic-text">
                      <li>
                        <strong>Defesa Base:</strong> 20 + Velocidade
                      </li>
                      <li>
                        <strong>Defesa Final:</strong> 20 + Velocidade + Bônus
                      </li>
                      <li>
                        <strong>Iniciativa:</strong> Igual à Velocidade
                      </li>
                    </ul>
                  </div>

                  <div className="comic-subpanel p-3">
                    <h4 className="font-display text-xs font-bold uppercase tracking-wider text-comic-red">
                      Treinamento em Perícias
                    </h4>
                    <ul className="mt-1.5 space-y-1 text-comic-text">
                      {TRAINING_LEVEL_OPTIONS.map((opt) => (
                        <li key={opt.value}>
                          <strong>{opt.label}:</strong>{" "}
                          {opt.value === "DESTREINADO"
                            ? "0 + Bônus"
                            : opt.value === "TREINADO"
                              ? "Atributo + Bônus"
                              : opt.value === "EXPERT"
                                ? "Atributo + 3 + Bônus"
                                : "Atributo + 5 + Bônus"}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                <div className="comic-subpanel p-3">
                  <h4 className="font-display text-xs font-bold uppercase tracking-wider text-comic-red">
                    Classes Oficiais
                  </h4>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {HERO_CLASS_OPTIONS.map((cls) => (
                      <span
                        key={cls.value}
                        className="border-2 border-comic-ink bg-comic-yellow px-2.5 py-0.5 font-display text-xs font-bold italic uppercase text-comic-ink"
                      >
                        {cls.label}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="comic-subpanel p-3">
                  <h4 className="font-display text-xs font-bold uppercase tracking-wider text-comic-red">
                    Atributos de Herói
                  </h4>
                  <div className="mt-2 grid gap-2 sm:grid-cols-2">
                    {HERO_ATTRIBUTES_ORDER.map((code) => {
                      const attr = HERO_ATTRIBUTE_META[code];
                      return (
                        <div
                          key={code}
                          className="border border-comic-ink/30 bg-comic-paper p-2"
                        >
                          <p className="font-display text-xs font-bold uppercase text-comic-ink">
                            {attr.label}{" "}
                            <span className="text-comic-red">({attr.code})</span>
                          </p>
                          <p className="mt-0.5 text-[11px] text-comic-muted">
                            {attr.description}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="comic-caption-yellow p-3">
                  <h4 className="font-display text-xs font-bold italic uppercase text-comic-ink">
                    Pontos de Heroísmo
                  </h4>
                  <p className="mt-1 text-xs text-comic-ink">
                    {HEROISM_TUTORIAL_TEXT}
                  </p>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Modal: CAMPANHAS (para Jogadores) */}
      <AnimatePresence>
        {campaignModalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setCampaignModalOpen(false)}
            role="dialog"
            aria-modal="true"
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 8 }}
              transition={{ duration: 0.15 }}
              onClick={(e) => e.stopPropagation()}
              className="comic-panel relative w-full max-w-md shadow-comic-lg"
            >
              <div className="comic-banner-red">
                <div className="flex items-center gap-2">
                  <Users className="h-4 w-4 text-comic-yellow" />
                  <h3 className="comic-banner-title text-base">
                    CAMPANHA ATIVA
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setCampaignModalOpen(false)}
                  aria-label="Fechar"
                  className="border-2 border-comic-ink bg-comic-paper p-0.5 text-comic-ink hover:bg-comic-yellow"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="space-y-3 p-4 text-xs text-comic-text">
                <p className="leading-relaxed">
                  Sua ficha está conectada diretamente ao{" "}
                  <strong>Escudo do Mestre</strong> de Crias Comics RPG. Todas as
                  alterações feitas em atributos, PV, PP, perícias, ataques e
                  habilidades são sincronizadas automaticamente.
                </p>
                <div className="comic-subpanel flex items-center justify-between p-2.5">
                  <span className="font-display text-xs font-bold uppercase">
                    Status de Sincronização
                  </span>
                  <span className="inline-flex items-center gap-1.5 border border-comic-ink bg-comic-yellow px-2 py-0.5 font-display text-[11px] font-bold uppercase text-comic-ink">
                    <Radio
                      className={`h-3 w-3 ${
                        realtimeLive ? "animate-pulse text-comic-green" : "text-comic-blue"
                      }`}
                    />
                    {realtimeLive ? "Tempo Real Ativo" : "Sincronizado"}
                  </span>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Modal: CONFIGURAÇÕES */}
      <AnimatePresence>
        {settingsOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setSettingsOpen(false)}
            role="dialog"
            aria-modal="true"
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 8 }}
              transition={{ duration: 0.15 }}
              onClick={(e) => e.stopPropagation()}
              className="comic-panel relative w-full max-w-md shadow-comic-lg"
            >
              <div className="comic-banner-red">
                <div className="flex items-center gap-2">
                  <Settings className="h-4 w-4 text-comic-yellow" />
                  <h3 className="comic-banner-title text-base">
                    CONFIGURAÇÕES DA CONTA
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setSettingsOpen(false)}
                  aria-label="Fechar configurações"
                  className="border-2 border-comic-ink bg-comic-paper p-0.5 text-comic-ink hover:bg-comic-yellow"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="space-y-3 p-4 text-xs">
                <div className="comic-subpanel space-y-1.5 p-3">
                  <div className="flex items-center justify-between">
                    <span className="font-display font-bold uppercase text-comic-muted">
                      Usuário
                    </span>
                    <span className="font-bold text-comic-ink">
                      @{viewerUsername}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="font-display font-bold uppercase text-comic-muted">
                      Perfil
                    </span>
                    <span className="border border-comic-ink bg-comic-yellow px-2 py-0.5 font-display text-[10px] font-bold uppercase text-comic-ink">
                      {viewerRole === "GM" ? "Mestre (GM)" : "Jogador"}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="font-display font-bold uppercase text-comic-muted">
                      Sincronização
                    </span>
                    <span className="inline-flex items-center gap-1 font-semibold text-comic-ink">
                      <Radio
                        className={`h-3 w-3 ${
                          realtimeLive
                            ? "animate-pulse text-comic-green"
                            : "text-comic-blue"
                        }`}
                      />
                      {realtimeLive ? "Tempo Real Ativo" : "Sincronizado"}
                    </span>
                  </div>
                </div>

                {onOpenPhotoModal && (
                  <button
                    type="button"
                    onClick={() => {
                      setSettingsOpen(false);
                      onOpenPhotoModal();
                    }}
                    className="comic-btn-yellow w-full"
                  >
                    <Camera className="h-4 w-4" />
                    Alterar Retrato do Herói
                  </button>
                )}

                <div className="flex items-center justify-end gap-2 border-t-2 border-comic-ink/20 pt-3">
                  <button
                    type="button"
                    onClick={() => setSettingsOpen(false)}
                    className="comic-btn-paper"
                  >
                    Fechar
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setSettingsOpen(false);
                      void onLogout();
                    }}
                    className="comic-btn-danger"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    Sair da Conta
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

/* ============================================================================
   PHOTO UPLOAD MODAL (Estilo Quadrinho Impresso)
   ============================================================================ */
interface PhotoUploadModalProps {
  isOpen: boolean;
  characterName: string;
  currentPhotoUrl: string | null;
  onClose: () => void;
  onSavePhoto: (photoUrl: string | null) => Promise<void>;
}

export function PhotoUploadModal({
  isOpen,
  characterName,
  currentPhotoUrl,
  onClose,
  onSavePhoto,
}: PhotoUploadModalProps) {
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [mode, setMode] = useState<"upload" | "url">("upload");
  const [preview, setPreview] = useState<string | null>(currentPhotoUrl);
  const [urlInput, setUrlInput] = useState(
    currentPhotoUrl && !currentPhotoUrl.startsWith("data:")
      ? currentPhotoUrl
      : ""
  );
  const [error, setError] = useState<string | null>(null);
  const [processing, setProcessing] = useState(false);
  const [saving, setSaving] = useState(false);

  async function handleFile(file: File | undefined) {
    if (!file) return;
    setError(null);
    const err = validateAvatarFile(file);
    if (err) {
      setError(err);
      return;
    }
    setProcessing(true);
    try {
      const dataUrl = await compressAvatarToDataUrl(file, 280);
      setPreview(dataUrl);
    } catch (e) {
      setError(
        e instanceof Error ? e.message : "Erro ao processar a imagem."
      );
    } finally {
      setProcessing(false);
    }
  }

  function handleApplyUrl() {
    setError(null);
    const trimmed = urlInput.trim();
    if (!trimmed) {
      setError("Informe uma URL de imagem.");
      return;
    }
    try {
      const parsed = new URL(trimmed);
      if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
        setError("A URL deve começar com https:// ou http://.");
        return;
      }
      setPreview(trimmed);
    } catch {
      setError("URL inválida.");
    }
  }

  async function handleSave() {
    setError(null);
    setSaving(true);
    try {
      await onSavePhoto(preview);
      onClose();
    } catch {
      setError("Falha ao salvar a foto do personagem.");
    } finally {
      setSaving(false);
    }
  }

  async function handleRemove() {
    setError(null);
    setSaving(true);
    try {
      await onSavePhoto(null);
      setPreview(null);
      setUrlInput("");
      onClose();
    } catch {
      setError("Falha ao remover a foto.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: 12 }}
            transition={{ duration: 0.16 }}
            onClick={(e) => e.stopPropagation()}
            className="comic-panel relative w-full max-w-md shadow-comic-lg"
          >
            <div className="comic-banner-red">
              <div>
                <h3 className="comic-banner-title text-base">
                  RETRATO DE {characterName}
                </h3>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Fechar modal"
                className="border-2 border-comic-ink bg-comic-paper p-0.5 text-comic-ink hover:bg-comic-yellow"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="p-5">
              <div className="mb-5 flex flex-col items-center">
                <HeroAvatar
                  key={preview ?? "empty"}
                  photoUrl={preview}
                  name={characterName}
                  size="xl"
                />
              </div>

              <div className="grid grid-cols-2 border-2 border-comic-ink bg-comic-ink gap-[2px]">
                <button
                  type="button"
                  onClick={() => {
                    setMode("upload");
                    setError(null);
                  }}
                  className={`inline-flex items-center justify-center gap-1.5 py-1.5 font-display text-xs font-bold uppercase tracking-wider transition-colors ${
                    mode === "upload"
                      ? "bg-comic-red text-white"
                      : "bg-comic-paper-bright text-comic-ink hover:bg-comic-yellow"
                  }`}
                >
                  <Upload className="h-3.5 w-3.5" />
                  Enviar Arquivo
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMode("url");
                    setError(null);
                  }}
                  className={`inline-flex items-center justify-center gap-1.5 py-1.5 font-display text-xs font-bold uppercase tracking-wider transition-colors ${
                    mode === "url"
                      ? "bg-comic-red text-white"
                      : "bg-comic-paper-bright text-comic-ink hover:bg-comic-yellow"
                  }`}
                >
                  <Link2 className="h-3.5 w-3.5" />
                  URL Direta
                </button>
              </div>

              {error && (
                <div className="mt-3 flex items-center gap-2 border-2 border-comic-ink bg-comic-red/15 px-3 py-2 text-xs font-medium text-comic-red-dark">
                  <AlertCircle className="h-4 w-4 shrink-0 text-comic-red" />
                  <span>{error}</span>
                </div>
              )}

              {mode === "upload" ? (
                <div className="mt-4">
                  <input
                    ref={fileRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={(e) => void handleFile(e.target.files?.[0])}
                    className="hidden"
                  />
                  <button
                    type="button"
                    disabled={processing}
                    onClick={() => fileRef.current?.click()}
                    className="flex w-full flex-col items-center justify-center border-2 border-dashed border-comic-ink bg-comic-paper-bright px-4 py-6 text-center transition-colors hover:bg-comic-yellow/25"
                  >
                    {processing ? (
                      <>
                        <Loader2 className="mb-2 h-6 w-6 animate-spin text-comic-red" />
                        <span className="text-xs font-semibold text-comic-ink">
                          Otimizando imagem...
                        </span>
                      </>
                    ) : (
                      <>
                        <ImageIcon className="mb-2 h-7 w-7 text-comic-red" />
                        <span className="font-display text-sm font-bold uppercase text-comic-ink">
                          Escolher imagem do dispositivo
                        </span>
                        <span className="mt-1 text-[11px] text-comic-muted">
                          JPG, PNG ou WebP até 5 MB
                        </span>
                      </>
                    )}
                  </button>
                </div>
              ) : (
                <div className="mt-4 flex gap-2">
                  <input
                    type="url"
                    value={urlInput}
                    onChange={(e) => setUrlInput(e.target.value)}
                    placeholder="https://exemplo.com/heroi.webp"
                    className="comic-input text-xs"
                  />
                  <button
                    type="button"
                    onClick={handleApplyUrl}
                    className="comic-btn-yellow shrink-0"
                  >
                    Aplicar
                  </button>
                </div>
              )}

              <div className="mt-5 flex items-center justify-between gap-2 border-t-2 border-comic-ink/20 pt-4">
                {currentPhotoUrl || preview ? (
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => void handleRemove()}
                    className="comic-btn-danger px-2.5 py-1.5 text-[11px]"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Remover
                  </button>
                ) : (
                  <span />
                )}

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={onClose}
                    className="comic-btn-paper"
                  >
                    Cancelar
                  </button>
                  <button
                    type="button"
                    disabled={saving || processing}
                    onClick={() => void handleSave()}
                    className="comic-btn-red"
                  >
                    {saving ? "Salvando..." : "Salvar Foto"}
                  </button>
                </div>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/* ============================================================================
   CONFIRM DELETE MODAL (Estilo Quadrinho Impresso)
   ============================================================================ */
interface ConfirmDeleteModalProps {
  isOpen: boolean;
  itemName: string;
  itemTypeLabel: string;
  deleting?: boolean;
  onCancel: () => void;
  onConfirm: () => Promise<void>;
}

export function ConfirmDeleteModal({
  isOpen,
  itemName,
  itemTypeLabel,
  deleting = false,
  onCancel,
  onConfirm,
}: ConfirmDeleteModalProps) {
  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onCancel}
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
                  CONFIRMAR EXCLUSÃO
                </h3>
              </div>
            </div>

            <div className="p-5">
              <p className="text-sm leading-relaxed text-comic-text">
                Tem certeza que deseja excluir {itemTypeLabel}{" "}
                <strong className="text-comic-red">
                  &ldquo;{itemName}&rdquo;
                </strong>
                ? Esta ação não pode ser desfeita.
              </p>

              <div className="mt-5 flex justify-end gap-2.5 border-t-2 border-comic-ink/20 pt-4">
                <button
                  type="button"
                  disabled={deleting}
                  onClick={onCancel}
                  className="comic-btn-paper"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  disabled={deleting}
                  onClick={() => void onConfirm()}
                  className="comic-btn-danger"
                >
                  {deleting ? "Excluindo..." : "Confirmar"}
                </button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
