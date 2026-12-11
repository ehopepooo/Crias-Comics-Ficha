"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { AlertCircle, Loader2, Lock, User } from "lucide-react";

export default function LoginPage() {
  const router = useRouter();
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identifier, password }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error ?? "Credenciais inválidas.");
        return;
      }
      router.push(json.redirectTo || "/");
      router.refresh();
    } catch {
      setError("Erro de conexão ao realizar login.");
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
          <div className="mb-2 inline-block -skew-x-6 border-2 border-comic-ink bg-comic-yellow px-2.5 py-0.5">
            <span className="block skew-x-6 font-display text-[10px] font-bold italic uppercase tracking-wider text-comic-ink">
              EDIÇÃO DIGITAL • TEMPO REAL
            </span>
          </div>
          <h1 className="font-comic text-4xl leading-none tracking-wider text-comic-red comic-logo-stroke">
            CRIAS{" "}
            <span className="text-comic-yellow">COMICS RPG</span>
          </h1>
          <p className="mt-1.5 font-sans text-xs text-[#E5DEC9]">
            Acesse sua ficha de herói ou o Escudo do Mestre.
          </p>
        </div>

        {/* Faixa Vermelha de Seção */}
        <div className="comic-banner-red">
          <span className="comic-banner-title text-sm">
            ACESSO DE IDENTIDADE
          </span>
          <span className="font-display text-[10px] font-bold uppercase tracking-wider text-comic-yellow">
            LOGIN
          </span>
        </div>

        <div className="p-6">
          {error && (
            <div className="mb-4 flex items-center gap-2 border-2 border-comic-ink bg-comic-red/15 px-3 py-2 text-xs font-semibold text-comic-red-dark">
              <AlertCircle className="h-4 w-4 shrink-0 text-comic-red" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="login-identifier"
                className="mb-1 block font-display text-xs font-bold uppercase tracking-wider text-comic-ink"
              >
                Usuário (ou E-mail do Mestre)
              </label>
              <div className="relative">
                <User className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-comic-muted" />
                <input
                  id="login-identifier"
                  type="text"
                  required
                  autoComplete="username"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="Ex.: vanguard ou mestre@criascomics.rpg"
                  className="comic-input pl-9 text-sm"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="login-password"
                className="mb-1 block font-display text-xs font-bold uppercase tracking-wider text-comic-ink"
              >
                Senha
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-comic-muted" />
                <input
                  id="login-password"
                  type="password"
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="comic-input pl-9 text-sm"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="comic-btn-red mt-2 w-full py-2.5 text-sm"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Autenticando...
                </>
              ) : (
                "Entrar no Sistema"
              )}
            </button>
          </form>

          <div className="mt-5 border-t-2 border-comic-ink/20 pt-4 text-center text-xs font-medium text-comic-muted">
            Ainda não possui conta?{" "}
            <Link
              href="/registro"
              className="font-display font-bold uppercase tracking-wide text-comic-red underline-offset-4 hover:underline"
            >
              Criar Conta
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
