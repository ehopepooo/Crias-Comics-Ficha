"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import {
  AlertCircle,
  Crown,
  Loader2,
  Lock,
  Mail,
  User,
} from "lucide-react";

export default function RegisterPage() {
  const router = useRouter();
  const [accountMode, setAccountMode] = useState<"player" | "gm">("player");
  const [username, setUsername] = useState("");
  const [heroName, setHeroName] = useState("");
  const [gmEmail, setGmEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username,
          password,
          heroName: accountMode === "player" ? heroName : undefined,
          gmEmail: accountMode === "gm" ? gmEmail : "",
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error ?? "Não foi possível criar a conta.");
        return;
      }
      router.push(json.redirectTo || "/");
      router.refresh();
    } catch {
      setError("Erro de conexão ao criar conta.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-comic-ink px-4 py-10">
      {/* Silhueta da cidade ao fundo */}
      <svg
        aria-hidden="true"
        viewBox="0 0 1440 180"
        preserveAspectRatio="xMidYMax slice"
        className="pointer-events-none fixed bottom-0 left-0 right-0 h-44 w-full opacity-45"
      >
        <path
          fill="#161012"
          d="M0 180V85h50V52h35v56h25V34h62v74h30V60h48v44h36V20h54v88h32V56h60v52h36V42h52v66h28V72h64v38h38V24h56v84h44V58h58v54h38V36h56v72h42V68h60v44h42V28h54v80h36V52h64v62h44V46h68v68h58V78h84v102H0z"
        />
        <g fill="#E6B747" opacity="0.65">
          <rect x="64" y="64" width="5" height="7" />
          <rect x="74" y="64" width="5" height="7" />
          <rect x="132" y="48" width="5" height="7" />
          <rect x="142" y="62" width="5" height="7" />
          <rect x="304" y="34" width="5" height="7" />
          <rect x="314" y="48" width="5" height="7" />
          <rect x="654" y="40" width="5" height="7" />
          <rect x="664" y="54" width="5" height="7" />
          <rect x="1084" y="42" width="5" height="7" />
          <rect x="1094" y="58" width="5" height="7" />
        </g>
      </svg>

      {/* Teia de canto */}
      <svg
        aria-hidden="true"
        viewBox="0 0 220 220"
        className="pointer-events-none fixed right-0 top-0 h-52 w-52 text-[#F4F0E7]/20"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.3"
      >
        <line x1="220" y1="0" x2="40" y2="220" />
        <line x1="220" y1="0" x2="115" y2="220" />
        <line x1="220" y1="0" x2="175" y2="220" />
        <line x1="220" y1="0" x2="0" y2="120" />
        <line x1="220" y1="0" x2="0" y2="45" />
        <path d="M180 0 Q176 28 196 42 Q208 48 220 46" />
        <path d="M135 0 Q135 50 170 76 Q194 94 220 92" />
        <path d="M85 0 Q92 78 144 118 Q182 146 220 144" />
      </svg>

      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.22 }}
        className="comic-panel relative z-10 w-full max-w-md overflow-hidden shadow-comic-red"
      >
        {/* Cabeçalho de Capa de Gibi */}
        <div className="border-b-[3px] border-comic-ink bg-comic-ink px-5 py-4 text-center">
          <h1 className="font-comic text-3xl leading-none tracking-wider text-comic-red comic-logo-stroke sm:text-4xl">
            CRIAS <span className="text-comic-yellow">COMICS RPG</span>
          </h1>
          <p className="mt-1.5 font-sans text-xs text-[#E5DEC9]">
            Cada conta de jogador possui exatamente 1 ficha de super-herói.
          </p>
        </div>

        {/* Faixa Vermelha */}
        <div className="comic-banner-red">
          <span className="comic-banner-title text-sm">
            ORIGEM DO HERÓI • CADASTRO
          </span>
        </div>

        <div className="p-6">
          {/* Alternador Jogador / Mestre */}
          <div className="mb-4 grid grid-cols-2 border-2 border-comic-ink bg-comic-ink gap-[2px]">
            <button
              type="button"
              onClick={() => {
                setAccountMode("player");
                setError(null);
              }}
              className={`inline-flex items-center justify-center gap-1.5 py-2 font-display text-xs font-bold italic uppercase tracking-wider transition-colors ${
                accountMode === "player"
                  ? "bg-comic-red text-white"
                  : "bg-comic-paper-bright text-comic-ink hover:bg-comic-yellow"
              }`}
            >
              <User className="h-3.5 w-3.5" />
              Jogador
            </button>
            <button
              type="button"
              onClick={() => {
                setAccountMode("gm");
                setError(null);
              }}
              className={`inline-flex items-center justify-center gap-1.5 py-2 font-display text-xs font-bold italic uppercase tracking-wider transition-colors ${
                accountMode === "gm"
                  ? "bg-comic-yellow text-comic-ink"
                  : "bg-comic-paper-bright text-comic-ink hover:bg-comic-yellow/60"
              }`}
            >
              <Crown className="h-3.5 w-3.5" />
              Mestre (GM)
            </button>
          </div>

          {error && (
            <div className="mb-4 flex items-center gap-2 border-2 border-comic-ink bg-comic-red/15 px-3 py-2 text-xs font-semibold text-comic-red-dark">
              <AlertCircle className="h-4 w-4 shrink-0 text-comic-red" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-3.5">
            <div>
              <label
                htmlFor="reg-username"
                className="mb-1 block font-display text-xs font-bold uppercase tracking-wider text-comic-ink"
              >
                Nome de Usuário *
              </label>
              <div className="relative">
                <User className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-comic-muted" />
                <input
                  id="reg-username"
                  type="text"
                  required
                  minLength={3}
                  maxLength={32}
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="Ex.: sentinela_sp"
                  className="comic-input pl-9 text-sm"
                />
              </div>
            </div>

            {accountMode === "player" ? (
              <div>
                <label
                  htmlFor="reg-hero-name"
                  className="mb-1 block font-display text-xs font-bold uppercase tracking-wider text-comic-ink"
                >
                  Nome do Herói (inicial)
                </label>
                <input
                  id="reg-hero-name"
                  type="text"
                  maxLength={80}
                  value={heroName}
                  onChange={(e) => setHeroName(e.target.value)}
                  placeholder="Ex.: Relâmpago Azul"
                  className="comic-input text-sm"
                />
              </div>
            ) : (
              <div>
                <label
                  htmlFor="reg-gm-email"
                  className="mb-1 block font-display text-xs font-bold uppercase tracking-wider text-comic-red"
                >
                  E-mail Autorizado do Mestre *
                </label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-comic-muted" />
                  <input
                    id="reg-gm-email"
                    type="email"
                    required
                    value={gmEmail}
                    onChange={(e) => setGmEmail(e.target.value)}
                    placeholder="mestre@criascomics.rpg"
                    className="comic-input pl-9 text-sm"
                  />
                </div>
                <p className="mt-1 text-[11px] text-comic-muted">
                  Deve corresponder exatamente à variável de ambiente GM_EMAIL.
                </p>
              </div>
            )}

            <div>
              <label
                htmlFor="reg-password"
                className="mb-1 block font-display text-xs font-bold uppercase tracking-wider text-comic-ink"
              >
                Senha *
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-comic-muted" />
                <input
                  id="reg-password"
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Mínimo 6 caracteres"
                  className="comic-input pl-9 text-sm"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className={`${
                accountMode === "gm" ? "comic-btn-yellow" : "comic-btn-red"
              } mt-2 w-full py-2.5 text-sm`}
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Criando conta...
                </>
              ) : accountMode === "gm" ? (
                "Criar Conta do Mestre"
              ) : (
                "Criar Conta e Ficha de Herói"
              )}
            </button>
          </form>

          <div className="mt-5 border-t-2 border-comic-ink/20 pt-4 text-center text-xs font-medium text-comic-muted">
            Já possui conta?{" "}
            <Link
              href="/login"
              className="font-display font-bold uppercase tracking-wide text-comic-red underline-offset-4 hover:underline"
            >
              Fazer Login
            </Link>
          </div>
        </div>

        {/* Rodapé de Legenda Amarela */}
        <div className="border-t-[2.5px] border-comic-ink bg-comic-yellow px-4 py-2 text-center comic-halftone-yellow">
          <p className="font-display text-xs font-bold italic uppercase tracking-wider text-comic-ink">
            GRANDES HERÓIS FAZEM GRANDES HISTÓRIAS!
          </p>
        </div>
      </motion.div>
    </main>
  );
}
