"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import useSWR from "swr";
import type {
  CharacterFullDTO,
  SaveStatus,
  TrainingLevelKey,
  UserRoleKey,
} from "@/types/rpg";
import { getSupabaseBrowserClient } from "@/lib/supabase-browser";
import { GeneralColumn } from "@/components/GeneralColumn";
import { SkillsColumn } from "@/components/SkillsColumn";
import { NavigationColumn } from "@/components/NavigationColumn";
import { ComicHeader, PhotoUploadModal } from "@/components/HudChrome";

interface CharacterSheetClientProps {
  initialCharacter: CharacterFullDTO;
  viewerRole: UserRoleKey;
  viewerUsername: string;
}

const EDITABLE_CHAR_FIELDS = new Set<keyof CharacterFullDTO>([
  "name",
  "secretIdentity",
  "heroClass",
  "level",
  "forca",
  "velocidade",
  "mente",
  "poder",
  "vigor",
  "carisma",
  "pvCurrent",
  "pvMax",
  "ppCurrent",
  "ppMax",
  "defenseBonus",
  "movement",
  "flightMovement",
  "resistance",
  "heroismMask",
  "fameLevel",
  "notes",
  "personality",
  "appearance",
  "background",
  "objective",
]);

const sheetFetcher = async (url: string): Promise<CharacterFullDTO> => {
  const res = await fetch(url, { cache: "no-store" });
  if (!res.ok) throw new Error("Falha ao sincronizar ficha");
  const json = await res.json();
  return json.character as CharacterFullDTO;
};

export function CharacterSheetClient({
  initialCharacter,
  viewerRole,
  viewerUsername,
}: CharacterSheetClientProps) {
  const router = useRouter();
  const [character, setCharacter] =
    useState<CharacterFullDTO>(initialCharacter);
  const [saveStatus, setSaveStatus] = useState<SaveStatus>("idle");
  const [photoModalOpen, setPhotoModalOpen] = useState(false);
  const [realtimeLive, setRealtimeLive] = useState(false);
  const [isInputFocused, setIsInputFocused] = useState(false);

  const pendingPatchRef = useRef<Record<string, unknown>>({});
  const patchTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const skillTimersRef = useRef<Map<string, ReturnType<typeof setTimeout>>>(
    new Map()
  );
  const pendingSkillPatchRef = useRef<
    Map<string, { training?: TrainingLevelKey; bonus?: number }>
  >(new Map());
  const inFlightRef = useRef(0);
  const savedTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastKnownUpdatedAtRef = useRef<string>(initialCharacter.updatedAt);

  const beginRequest = useCallback(() => {
    inFlightRef.current += 1;
    if (savedTimerRef.current) {
      clearTimeout(savedTimerRef.current);
      savedTimerRef.current = null;
    }
    setSaveStatus("saving");
  }, []);

  const endRequest = useCallback((ok: boolean, newUpdatedAt?: string) => {
    inFlightRef.current = Math.max(0, inFlightRef.current - 1);
    if (newUpdatedAt) {
      lastKnownUpdatedAtRef.current = newUpdatedAt;
      setCharacter((prev) => ({ ...prev, updatedAt: newUpdatedAt }));
    }
    if (!ok) {
      setSaveStatus("error");
      return;
    }
    if (inFlightRef.current === 0) {
      setSaveStatus("saved");
      savedTimerRef.current = setTimeout(() => {
        setSaveStatus("idle");
      }, 2200);
    }
  }, []);

  // Detectar foco em campos editáveis para evitar sobrescrever digitação em andamento
  useEffect(() => {
    function onFocusIn(e: FocusEvent) {
      const el = e.target as HTMLElement | null;
      if (
        el &&
        (el.tagName === "INPUT" ||
          el.tagName === "TEXTAREA" ||
          el.tagName === "SELECT")
      ) {
        setIsInputFocused(true);
      }
    }
    function onFocusOut() {
      setIsInputFocused(false);
    }
    window.addEventListener("focusin", onFocusIn);
    window.addEventListener("focusout", onFocusOut);
    return () => {
      window.removeEventListener("focusin", onFocusIn);
      window.removeEventListener("focusout", onFocusOut);
    };
  }, []);

  // SWR + Fallback polling caso Supabase Realtime não esteja configurado no ambiente
  const { data: remoteCharacter, mutate } = useSWR<CharacterFullDTO>(
    `/api/characters/${character.id}`,
    sheetFetcher,
    {
      refreshInterval: realtimeLive ? 0 : isInputFocused ? 0 : 2500,
      revalidateOnFocus: true,
      revalidateOnReconnect: true,
      dedupingInterval: 500,
    }
  );

  // Supabase Realtime: sincronização bidirecional instantânea (Jogador <-> Mestre <-> Escudo)
  useEffect(() => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return;

    const channel = supabase
      .channel(`crias-character-${character.id}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "Character",
          filter: `id=eq.${character.id}`,
        },
        () => {
          void mutate();
        }
      )
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "Skill",
          filter: `characterId=eq.${character.id}`,
        },
        () => {
          void mutate();
        }
      )
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "Attack",
          filter: `characterId=eq.${character.id}`,
        },
        () => {
          void mutate();
        }
      )
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "Ability",
          filter: `characterId=eq.${character.id}`,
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
  }, [character.id, mutate]);

  // Mesclar alterações remotas quando updatedAt for mais recente e não houver gravação local pendente
  useEffect(() => {
    if (!remoteCharacter) return;
    if (isInputFocused) return;
    if (inFlightRef.current > 0) return;
    if (Object.keys(pendingPatchRef.current).length > 0) return;
    if (skillTimersRef.current.size > 0) return;

    const remoteTime = new Date(remoteCharacter.updatedAt).getTime();
    const localTime = new Date(lastKnownUpdatedAtRef.current).getTime();

    if (remoteTime > localTime) {
      lastKnownUpdatedAtRef.current = remoteCharacter.updatedAt;
      setCharacter(remoteCharacter);
    }
  }, [remoteCharacter, isInputFocused]);

  const flushCharacterPatch = useCallback(async () => {
    if (patchTimerRef.current) {
      clearTimeout(patchTimerRef.current);
      patchTimerRef.current = null;
    }
    const payload = { ...pendingPatchRef.current };
    pendingPatchRef.current = {};

    if (typeof payload.name === "string" && payload.name.trim().length === 0) {
      delete payload.name;
    }
    if (Object.keys(payload).length === 0) return;

    beginRequest();
    try {
      const res = await fetch(`/api/characters/${character.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) throw new Error();
      const json = await res.json();
      endRequest(true, json.updatedAt);
    } catch {
      endRequest(false);
    }
  }, [beginRequest, character.id, endRequest]);

  useEffect(() => {
    const timersMap = skillTimersRef.current;
    return () => {
      if (patchTimerRef.current) clearTimeout(patchTimerRef.current);
      if (savedTimerRef.current) clearTimeout(savedTimerRef.current);
      timersMap.forEach((t) => clearTimeout(t));
    };
  }, []);

  const handleFieldChange = useCallback(
    <K extends keyof CharacterFullDTO>(field: K, value: CharacterFullDTO[K]) => {
      setCharacter((prev) => ({ ...prev, [field]: value }));
      if (!EDITABLE_CHAR_FIELDS.has(field)) return;

      pendingPatchRef.current[field] = value;
      setSaveStatus("saving");

      if (patchTimerRef.current) {
        clearTimeout(patchTimerRef.current);
      }
      patchTimerRef.current = setTimeout(() => {
        void flushCharacterPatch();
      }, 380);
    },
    [flushCharacterPatch]
  );

  const handleSavePhoto = useCallback(
    async (photoUrl: string | null) => {
      const previous = character.photoUrl;
      setCharacter((prev) => ({ ...prev, photoUrl }));
      beginRequest();
      try {
        const res = await fetch(`/api/characters/${character.id}/photo`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ photoUrl }),
        });
        if (!res.ok) throw new Error();
        const json = await res.json();
        setCharacter((prev) => ({ ...prev, photoUrl: json.photoUrl }));
        endRequest(true, json.updatedAt);
      } catch (err) {
        setCharacter((prev) => ({ ...prev, photoUrl: previous }));
        endRequest(false);
        throw err;
      }
    },
    [beginRequest, character.id, character.photoUrl, endRequest]
  );

  const handleSkillChange = useCallback(
    (
      skillId: string,
      patch: { training?: TrainingLevelKey; bonus?: number }
    ) => {
      setCharacter((prev) => ({
        ...prev,
        skills: prev.skills.map((s) =>
          s.id === skillId ? { ...s, ...patch } : s
        ),
      }));

      const accumulated = {
        ...(pendingSkillPatchRef.current.get(skillId) ?? {}),
        ...patch,
      };
      pendingSkillPatchRef.current.set(skillId, accumulated);
      setSaveStatus("saving");

      const existing = skillTimersRef.current.get(skillId);
      if (existing) clearTimeout(existing);

      const delay =
        patch.training !== undefined && patch.bonus === undefined ? 60 : 350;

      const timer = setTimeout(async () => {
        skillTimersRef.current.delete(skillId);
        const toSend = pendingSkillPatchRef.current.get(skillId);
        pendingSkillPatchRef.current.delete(skillId);
        if (!toSend) return;

        beginRequest();
        try {
          const res = await fetch(
            `/api/characters/${character.id}/skills/${skillId}`,
            {
              method: "PATCH",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify(toSend),
            }
          );
          if (!res.ok) throw new Error();
          const json = await res.json();
          endRequest(true, json.updatedAt);
        } catch {
          endRequest(false);
        }
      }, delay);

      skillTimersRef.current.set(skillId, timer);
    },
    [beginRequest, character.id, endRequest]
  );

  // CRUD Ataques
  const handleAddAttack = useCallback(
    async (data: {
      name: string;
      damage: string;
      critValue: string;
      damageType: string;
      range: string;
      skillName: string;
      description: string;
    }) => {
      beginRequest();
      try {
        const res = await fetch(`/api/characters/${character.id}/attacks`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(data),
        });
        if (!res.ok) throw new Error();
        const json = await res.json();
        setCharacter((prev) => ({
          ...prev,
          attacks: [...prev.attacks, json.attack],
        }));
        endRequest(true, json.updatedAt);
      } catch {
        endRequest(false);
      }
    },
    [beginRequest, character.id, endRequest]
  );

  const handleUpdateAttack = useCallback(
    async (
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
    ) => {
      const previous = character.attacks;
      setCharacter((prev) => ({
        ...prev,
        attacks: prev.attacks.map((a) =>
          a.id === attackId ? { ...a, ...data } : a
        ),
      }));
      beginRequest();
      try {
        const res = await fetch(
          `/api/characters/${character.id}/attacks/${attackId}`,
          {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(data),
          }
        );
        if (!res.ok) throw new Error();
        const json = await res.json();
        setCharacter((prev) => ({
          ...prev,
          attacks: prev.attacks.map((a) =>
            a.id === attackId ? json.attack : a
          ),
        }));
        endRequest(true, json.updatedAt);
      } catch {
        setCharacter((prev) => ({ ...prev, attacks: previous }));
        endRequest(false);
      }
    },
    [beginRequest, character.attacks, character.id, endRequest]
  );

  const handleDeleteAttack = useCallback(
    async (attackId: string) => {
      const previous = character.attacks;
      setCharacter((prev) => ({
        ...prev,
        attacks: prev.attacks.filter((a) => a.id !== attackId),
      }));
      beginRequest();
      try {
        const res = await fetch(
          `/api/characters/${character.id}/attacks/${attackId}`,
          { method: "DELETE" }
        );
        if (!res.ok) throw new Error();
        const json = await res.json();
        endRequest(true, json.updatedAt);
      } catch {
        setCharacter((prev) => ({ ...prev, attacks: previous }));
        endRequest(false);
      }
    },
    [beginRequest, character.attacks, character.id, endRequest]
  );

  // CRUD Habilidades
  const handleAddAbility = useCallback(
    async (data: { name: string; ppCost: number; description: string }) => {
      beginRequest();
      try {
        const res = await fetch(`/api/characters/${character.id}/abilities`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(data),
        });
        if (!res.ok) throw new Error();
        const json = await res.json();
        setCharacter((prev) => ({
          ...prev,
          abilities: [...prev.abilities, json.ability],
        }));
        endRequest(true, json.updatedAt);
      } catch {
        endRequest(false);
      }
    },
    [beginRequest, character.id, endRequest]
  );

  const handleUpdateAbility = useCallback(
    async (
      abilityId: string,
      data: Partial<{ name: string; ppCost: number; description: string }>
    ) => {
      const previous = character.abilities;
      setCharacter((prev) => ({
        ...prev,
        abilities: prev.abilities.map((ab) =>
          ab.id === abilityId ? { ...ab, ...data } : ab
        ),
      }));
      beginRequest();
      try {
        const res = await fetch(
          `/api/characters/${character.id}/abilities/${abilityId}`,
          {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(data),
          }
        );
        if (!res.ok) throw new Error();
        const json = await res.json();
        setCharacter((prev) => ({
          ...prev,
          abilities: prev.abilities.map((ab) =>
            ab.id === abilityId ? json.ability : ab
          ),
        }));
        endRequest(true, json.updatedAt);
      } catch {
        setCharacter((prev) => ({ ...prev, abilities: previous }));
        endRequest(false);
      }
    },
    [beginRequest, character.abilities, character.id, endRequest]
  );

  const handleDeleteAbility = useCallback(
    async (abilityId: string) => {
      const previous = character.abilities;
      setCharacter((prev) => ({
        ...prev,
        abilities: prev.abilities.filter((ab) => ab.id !== abilityId),
      }));
      beginRequest();
      try {
        const res = await fetch(
          `/api/characters/${character.id}/abilities/${abilityId}`,
          { method: "DELETE" }
        );
        if (!res.ok) throw new Error();
        const json = await res.json();
        endRequest(true, json.updatedAt);
      } catch {
        setCharacter((prev) => ({ ...prev, abilities: previous }));
        endRequest(false);
      }
    },
    [beginRequest, character.abilities, character.id, endRequest]
  );

  const handleLogout = useCallback(async () => {
    await flushCharacterPatch();
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }, [flushCharacterPatch, router]);

  return (
    <div className="min-h-screen bg-comic-ink pb-8">
      {/* Cabeçalho Global HQ: Skyline + Logo + Navegação + Legenda Amarela */}
      <ComicHeader
        activeNav="fichas"
        viewerRole={viewerRole}
        viewerUsername={viewerUsername}
        ownerUsername={character.ownerUsername}
        realtimeLive={realtimeLive}
        saveStatus={saveStatus}
        showGmBackLink={viewerRole === "GM"}
        onOpenPhotoModal={() => setPhotoModalOpen(true)}
        onLogout={handleLogout}
      />

      {/* Página Unificada de Quadrinhos em 3 Colunas com Sarjetas Nanquim (#080808) */}
      <main className="mx-auto max-w-[1640px] px-2.5 pt-2.5 sm:px-3.5 sm:pt-3">
        <div className="grid grid-cols-1 items-start gap-2.5 lg:gap-3 xl:grid-cols-12">
          {/* COLUNA 1: IDENTIDADE, ATRIBUTOS E VITAIS */}
          <div className="xl:col-span-4">
            <GeneralColumn
              character={character}
              onFieldChange={handleFieldChange}
              onOpenPhotoModal={() => setPhotoModalOpen(true)}
            />
          </div>

          {/* COLUNA 2: PERÍCIAS */}
          <div className="xl:col-span-4">
            <SkillsColumn
              character={character}
              onSkillChange={handleSkillChange}
            />
          </div>

          {/* COLUNA 3: COMBATE, HABILIDADES E PAINÉIS NARRATIVOS */}
          <div className="xl:col-span-4">
            <NavigationColumn
              character={character}
              onFieldChange={handleFieldChange}
              onAddAttack={handleAddAttack}
              onUpdateAttack={handleUpdateAttack}
              onDeleteAttack={handleDeleteAttack}
              onAddAbility={handleAddAbility}
              onUpdateAbility={handleUpdateAbility}
              onDeleteAbility={handleDeleteAbility}
            />
          </div>
        </div>
      </main>

      <PhotoUploadModal
        isOpen={photoModalOpen}
        characterName={character.name}
        currentPhotoUrl={character.photoUrl}
        onClose={() => setPhotoModalOpen(false)}
        onSavePhoto={handleSavePhoto}
      />
    </div>
  );
}
