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
  iconKey: string | null;
  imageUrl: string | null;
  order: number;
  createdAt: string;
}

export interface AbilityDTO {
  id: string;
  characterId: string;
  name: string;
  ppCost: number;
  description: string;
  iconKey: string | null;
  imageUrl: string | null;
  order: number;
  createdAt: string;
}

export interface ResistanceDTO {
  id: string;
  characterId: string;
  damageType: string;
  value: number;
  iconKey: string;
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
  inCampaign: boolean;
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
  resistances: ResistanceDTO[];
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
  forca: number;
  velocidade: number;
  mente: number;
  poder: number;
  vigor: number;
  carisma: number;
  defenseBonus: number;
  movement: number;
  flightMovement: string;
  pvCurrent: number;
  pvMax: number;
  ppCurrent: number;
  ppMax: number;
  fameLevel: number;
  inCampaign: boolean;
  updatedAt: string;
}

export type CombatParticipantTypeKey = "PLAYER" | "ENEMY";

export interface CombatParticipantDTO {
  id: string;
  encounterId: string;
  type: CombatParticipantTypeKey;
  characterId: string | null;
  ownerUsername: string | null;
  photoUrl: string | null;
  name: string;
  fixedInitiative: number;
  initiativeRoll: number;
  totalInitiative: number;
  pvCurrent: number;
  pvMax: number;
  movement: number;
  flightMovement: string;
  tieBreakerOrder: number;
}

export interface CombatEncounterDTO {
  id: string;
  isActive: boolean;
  round: number;
  currentParticipantId: string | null;
  updatedAt: string;
  participants: CombatParticipantDTO[];
}

export type SaveStatus = "idle" | "saving" | "saved" | "error";
