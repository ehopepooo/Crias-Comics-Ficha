import type { Metadata } from "next";
import { Bangers, Inter, Oswald } from "next/font/google";
import "./globals.css";
import { HudBackground } from "@/components/HudChrome";

const oswald = Oswald({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--font-oswald",
  display: "swap",
});

const bangers = Bangers({
  subsets: ["latin"],
  weight: ["400"],
  variable: "--font-bangers",
  display: "swap",
});

const inter = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Crias Comics RPG — Ficha de Super-Herói",
  description:
    "Sistema digital em tempo real para fichas de super-heróis e Escudo do Mestre de Crias Comics RPG.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="pt-BR"
      className={`${oswald.variable} ${bangers.variable} ${inter.variable}`}
    >
      <body className="relative min-h-screen bg-comic-ink font-sans text-comic-text antialiased selection:bg-comic-yellow selection:text-comic-ink">
        <HudBackground />
        <div className="relative z-10 min-h-screen">{children}</div>
      </body>
    </html>
  );
}
