"use client";

import React from "react";
import {
  Atom,
  Brain,
  Crosshair,
  Droplets,
  Eye,
  Flame,
  Hammer,
  Heart,
  Moon,
  Radiation,
  Shield,
  Skull,
  Snowflake,
  Sparkles,
  Star,
  Sun,
  Swords,
  Volume2,
  Wind,
  Zap,
  type LucideIcon,
} from "lucide-react";

export interface ComicIconOption {
  key: string;
  label: string;
  Icon: LucideIcon;
  bgClass: string;
  iconClass: string;
}

export const COMIC_ICON_LIBRARY: ComicIconOption[] = [
  {
    key: "swords",
    label: "Combate",
    Icon: Swords,
    bgClass: "bg-comic-red",
    iconClass: "text-comic-yellow",
  },
  {
    key: "hammer",
    label: "Impacto",
    Icon: Hammer,
    bgClass: "bg-comic-yellow",
    iconClass: "text-comic-ink",
  },
  {
    key: "crosshair",
    label: "Mira / Teia",
    Icon: Crosshair,
    bgClass: "bg-comic-blue",
    iconClass: "text-white",
  },
  {
    key: "zap",
    label: "Eletricidade",
    Icon: Zap,
    bgClass: "bg-comic-yellow",
    iconClass: "text-comic-red",
  },
  {
    key: "flame",
    label: "Fogo",
    Icon: Flame,
    bgClass: "bg-comic-red",
    iconClass: "text-comic-yellow",
  },
  {
    key: "snowflake",
    label: "Frio / Gelo",
    Icon: Snowflake,
    bgClass: "bg-[#D7E8F7]",
    iconClass: "text-comic-blue-dark",
  },
  {
    key: "shield",
    label: "Escudo",
    Icon: Shield,
    bgClass: "bg-comic-blue",
    iconClass: "text-comic-yellow",
  },
  {
    key: "star",
    label: "Poder",
    Icon: Star,
    bgClass: "bg-comic-paper-bright",
    iconClass: "text-comic-yellow fill-comic-yellow stroke-comic-ink",
  },
  {
    key: "sparkles",
    label: "Energia",
    Icon: Sparkles,
    bgClass: "bg-comic-blue",
    iconClass: "text-comic-yellow",
  },
  {
    key: "brain",
    label: "Psíquico",
    Icon: Brain,
    bgClass: "bg-[#E9D7F5]",
    iconClass: "text-[#4A1D6B]",
  },
  {
    key: "wind",
    label: "Vento / Ar",
    Icon: Wind,
    bgClass: "bg-[#DDF0EE]",
    iconClass: "text-[#145856]",
  },
  {
    key: "droplets",
    label: "Água / Ácido",
    Icon: Droplets,
    bgClass: "bg-[#D5ECDF]",
    iconClass: "text-[#186A3B]",
  },
  {
    key: "radiation",
    label: "Radiação",
    Icon: Radiation,
    bgClass: "bg-comic-yellow",
    iconClass: "text-comic-ink",
  },
  {
    key: "volume",
    label: "Sônico",
    Icon: Volume2,
    bgClass: "bg-comic-paper-alt",
    iconClass: "text-comic-blue-dark",
  },
  {
    key: "sun",
    label: "Solar / Luz",
    Icon: Sun,
    bgClass: "bg-comic-yellow",
    iconClass: "text-comic-red-dark",
  },
  {
    key: "moon",
    label: "Sombra",
    Icon: Moon,
    bgClass: "bg-comic-charcoal",
    iconClass: "text-comic-yellow",
  },
  {
    key: "skull",
    label: "Veneno / Trevas",
    Icon: Skull,
    bgClass: "bg-comic-charcoal",
    iconClass: "text-white",
  },
  {
    key: "atom",
    label: "Quântico",
    Icon: Atom,
    bgClass: "bg-comic-blue",
    iconClass: "text-white",
  },
  {
    key: "eye",
    label: "Sentido",
    Icon: Eye,
    bgClass: "bg-comic-red",
    iconClass: "text-white",
  },
  {
    key: "heart",
    label: "Vitalidade",
    Icon: Heart,
    bgClass: "bg-comic-green",
    iconClass: "text-white",
  },
];

export const COMIC_ICON_MAP = new Map<string, ComicIconOption>(
  COMIC_ICON_LIBRARY.map((entry) => [entry.key, entry])
);

export function getComicIcon(key: string | null | undefined): ComicIconOption {
  if (key && COMIC_ICON_MAP.has(key)) {
    return COMIC_ICON_MAP.get(key)!;
  }
  return COMIC_ICON_MAP.get("shield")!;
}

export function ComicIconTile({
  iconKey,
  size = "md",
}: {
  iconKey: string | null | undefined;
  size?: "sm" | "md" | "lg";
}) {
  const entry = getComicIcon(iconKey);
  const { Icon } = entry;
  const dims =
    size === "sm"
      ? "h-7 w-7"
      : size === "lg"
        ? "h-12 w-12"
        : "h-10 w-10";
  const iconDims =
    size === "sm"
      ? "h-4 w-4"
      : size === "lg"
        ? "h-6 w-6"
        : "h-5 w-5";

  return (
    <div
      className={`flex shrink-0 items-center justify-center border-2 border-comic-ink ${entry.bgClass} ${dims}`}
    >
      <Icon className={`${iconDims} stroke-[2.2] ${entry.iconClass}`} />
    </div>
  );
}
