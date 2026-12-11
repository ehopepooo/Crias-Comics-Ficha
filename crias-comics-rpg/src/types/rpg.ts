export type UserRoleKey = "PLAYER" | "GM";
export type HeroClassKey = "SENTINELA" | "ESTRATEGISTA" | "EXTRAORDINARIO";
export type HeroAttributeKey = "FOR" | "VEL" | "MEN" | "POD" | "VIG" | "CAR";
export type TrainingLevelKey =
  | "DESTREINADO"
  | "TREINADO"
  | "EXPERT"
  | "VETERANO";

export interface SkillDTO {
  id: string;
  characterId: string;
  name: string;
  attribute: HeroAttributeKey;
  training: TrainingLevelKey;
  bonus: number;
}

export interface AttackDTO {
  id: string;
  characterId: string;
  name: string;
  damage: string;
  critValue: string;
  damageType: string;
  range: string;
  skillName: string;
  description: string;
  order: number;
  createdAt: string;
}

export interface AbilityDTO {
  id: string;
  characterId: string;
  name: string;
  ppCost: number;
  description: string;
  order: number;
  createdAt: string;
}

export interface CharacterFullDTO {
  id: string;
  userId: string;
  ownerUsername: string;
  photoUrl: string | null;
  name: string;
  secretIdentity: string;
  heroClass: HeroClassKey;
  level: number;
  forca: number;
  velocidade: number;
  mente: number;
  poder: number;
  vigor: number;
  carisma: number;
  pvCurrent: number;
  pvMax: number;
  ppCurrent: number;
  ppMax: number;
  defenseBonus: number;
  movement: number;
  flightMovement: string;
  resistance: number;
  heroismMask: number;
  fameLevel: number;
  notes: string;
  personality: string;
  appearance: string;
  background: string;
  objective: string;
  createdAt: string;
  updatedAt: string;
  skills: SkillDTO[];
  attacks: AttackDTO[];
  abilities: AbilityDTO[];
}

export interface GmCharacterCardDTO {
  id: string;
  userId: string;
  ownerUsername: string;
  photoUrl: string | null;
  name: string;
  secretIdentity: string;
  heroClass: HeroClassKey;
  level: number;
  velocidade: number;
  defenseBonus: number;
  pvCurrent: number;
  pvMax: number;
  ppCurrent: number;
  ppMax: number;
  fameLevel: number;
  updatedAt: string;
}

export type SaveStatus = "idle" | "saving" | "saved" | "error";
