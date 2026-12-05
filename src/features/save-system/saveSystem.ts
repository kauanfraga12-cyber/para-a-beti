import type {
  BetiFacing,
  FishId,
  HouseDef,
  MonsterPhase,
  RelicKey,
  SideQuestId,
  SideQuestProgress,
} from '../../types/game';
import type { SocialCharacterId, SocialDayPhase } from '../social-life/socialLife';
import {
  HOUSES,
  NPCS,
  ORE_NODE_SPOTS,
  PELICAN_CROP_SPOTS,
  WORLD_H,
  WORLD_W,
  isBlockedInWorld,
} from '../../world/villageData';

// Pontos conhecidos por serem livres no mapa, usados apenas se a busca local falhar.
const SAFE_FOREST_ANCHORS = [
  { x: 870, y: 2420 },
  { x: 540, y: 1620 },
  { x: 870, y: 1500 },
  { x: 1005, y: 2310 },
];

/**
 * Devolve um ponto do mundo livre para isBlockedInWorld, próximo de (x, y).
 * Usado ao carregar saves antigos cuja posição pode ter virado casa/prop com um
 * novo layout da vila; não altera coordenadas que já são válidas.
 */
export function findSafeForestPosition(x: number, y: number): { x: number; y: number } {
  if (!Number.isFinite(x) || !Number.isFinite(y)) return { ...SAFE_FOREST_ANCHORS[0] };
  if (!isBlockedInWorld(x, y)) return { x, y };

  const baseX = Math.max(56, Math.min(WORLD_W - 56, Math.round(x)));
  const baseY = Math.max(291, Math.min(WORLD_H - 61, Math.round(y)));
  for (let radius = 16; radius <= 320; radius += 16) {
    for (let step = 0; step < 24; step++) {
      const angle = (step / 24) * Math.PI * 2;
      const nx = Math.round(baseX + Math.cos(angle) * radius);
      const ny = Math.round(baseY + Math.sin(angle) * radius);
      if (!isBlockedInWorld(nx, ny)) return { x: nx, y: ny };
    }
  }
  for (const anchor of SAFE_FOREST_ANCHORS) {
    if (!isBlockedInWorld(anchor.x, anchor.y)) return { ...anchor };
  }
  return { x: baseX, y: baseY };
}

export const GAME_SAVE_KEY = 'para-a-beti:campaign-save';
export const GAME_SAVE_VERSION = 1 as const;
const MAX_SAVE_BYTES = 256_000;
const FISH_IDS: FishId[] = ['peixinho', 'carpa', 'truta', 'enguia', 'estrela', 'lotus'];
const RELIC_KEYS: RelicKey[] = ['papel', 'sino', 'graveto'];
const QUEST_IDS: SideQuestId[] = [
  'cat_fish', 'witch_lotus', 'dwarf_hammer', 'master_angler',
  'pierre_crops', 'lewis_shorts', 'clint_ore', 'gunther_museum',
];
const QUEST_STATES: Record<SideQuestId, readonly string[]> = {
  cat_fish: ['locked', 'active', 'done'],
  witch_lotus: ['locked', 'active', 'done'],
  dwarf_hammer: ['locked', 'active', 'has_hammer', 'done'],
  master_angler: ['active', 'done'],
  pierre_crops: ['locked', 'active', 'ready', 'done'],
  lewis_shorts: ['locked', 'active', 'has_shorts', 'done'],
  clint_ore: ['locked', 'active', 'ready', 'done'],
  gunther_museum: ['locked', 'active', 'has_fossil', 'done'],
};
const SOCIAL_IDS: SocialCharacterId[] = [...NPCS.map((npc) => npc.id), 'cat'];
const DAY_PHASES: SocialDayPhase[] = ['morning', 'midday', 'evening', 'night'];
const HOME_ACTIONS = ['cook', 'eat', 'bathe', 'rest', 'clue'] as const;

export type SavedHomeAction = (typeof HOME_ACTIONS)[number] | null;
export interface SavedHomeProgress {
  cooked: boolean;
  eaten: boolean;
  bathed: boolean;
  rested: boolean;
  action: SavedHomeAction;
  actionTime: number;
}
export interface GameSaveData {
  version: typeof GAME_SAVE_VERSION;
  savedAt: string;
  player: {
    x: number;
    y: number;
    facing: BetiFacing;
    currentMap: 'forest' | 'interior';
    interiorX: number;
    interiorY: number;
    activeHouseId: string | null;
    interiorRoom: 'bedroom' | 'kitchen';
  };
  world: {
    inventory: Record<RelicKey, boolean>;
    caughtFish: Record<FishId, number>;
    sideQuests: SideQuestProgress;
    collectedCrops: string[];
    collectedOres: string[];
    hasLewisShorts: boolean;
    hasAncientFossil: boolean;
    metCat: boolean;
    offeredAtCave: boolean;
    monsterPhase: MonsterPhase;
    monsterX: number;
    monsterY: number;
    stealthProgress: number;
    boxSpawned: boolean;
    visitedHouses: string[];
    discoveredVillageEchoes: string[];
    homeProgress: Record<string, SavedHomeProgress>;
  };
  social: {
    day: number;
    daySeconds: number;
    phase: SocialDayPhase;
    affinity: Record<SocialCharacterId, number>;
    lastTalkDay: Partial<Record<SocialCharacterId, number>>;
    rewardedQuests: SideQuestId[];
  };
}

export type SaveLoadResult =
  | { status: 'available'; data: GameSaveData }
  | { status: 'empty' }
  | { status: 'invalid' }
  | { status: 'unavailable' };

export type SaveWriteResult = { ok: true } | { ok: false; reason: 'unavailable' | 'invalid' };

export type GameSaveDraft = Omit<GameSaveData, 'version' | 'savedAt'>;

const HOUSE_IDS = new Set(HOUSES.map((house) => house.id));
const NPC_IDS = new Set(SOCIAL_IDS);
const CROP_IDS = new Set(PELICAN_CROP_SPOTS.map((spot) => spot.id));
const ORE_IDS = new Set(ORE_NODE_SPOTS.map((spot) => spot.id));
const ECHO_IDS = new Set(['well_main', 'campfire_nevoa', 'bench_plaza']);
const QUEST_ID_SET = new Set<string>(QUEST_IDS);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isBoolean(value: unknown): value is boolean {
  return typeof value === 'boolean';
}

function isFiniteInRange(value: unknown, min: number, max: number): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= min && value <= max;
}

function isIntegerInRange(value: unknown, min: number, max: number): value is number {
  return Number.isInteger(value) && isFiniteInRange(value, min, max);
}

function isStringArray(value: unknown, allowed: Set<string>, maxLength: number): value is string[] {
  return Array.isArray(value) && value.length <= maxLength &&
    value.every((item) => typeof item === 'string' && allowed.has(item)) &&
    new Set(value).size === value.length;
}

function isSideQuestProgress(value: unknown): value is SideQuestProgress {
  if (!isRecord(value)) return false;
  return QUEST_IDS.every((id) => typeof value[id] === 'string' && QUEST_STATES[id].includes(value[id] as string));
}

function isStringNumberRecord(value: unknown, allowed: Set<string>, min: number, max: number): value is Record<string, number> {
  return isRecord(value) && Object.entries(value).every(([key, item]) =>
    allowed.has(key) && isIntegerInRange(item, min, max)
  );
}

function isHomeProgress(value: unknown): value is Record<string, SavedHomeProgress> {
  if (!isRecord(value) || Object.keys(value).length > HOUSE_IDS.size) return false;
  return Object.entries(value).every(([houseId, home]) => {
    if (!HOUSE_IDS.has(houseId) || !isRecord(home)) return false;
    return isBoolean(home.cooked) && isBoolean(home.eaten) && isBoolean(home.bathed) &&
      isBoolean(home.rested) && (home.action === null || HOME_ACTIONS.includes(home.action as SavedHomeAction & never)) &&
      isFiniteInRange(home.actionTime, 0, 10);
  });
}

/** Parse untrusted local data into a fresh, typed object. Unknown fields are ignored. */
export function validateGameSave(value: unknown): GameSaveData | null {
  if (!isRecord(value) || value.version !== GAME_SAVE_VERSION || typeof value.savedAt !== 'string' ||
      Number.isNaN(Date.parse(value.savedAt))) return null;
  const player = value.player;
  const world = value.world;
  const social = value.social;
  if (!isRecord(player) || !isRecord(world) || !isRecord(social)) return null;

  const facingOk = ['down', 'up', 'left', 'right'].includes(String(player.facing));
  const currentMapOk = player.currentMap === 'forest' || player.currentMap === 'interior';
  const roomOk = player.interiorRoom === 'bedroom' || player.interiorRoom === 'kitchen';
  const activeHouseOk = player.activeHouseId === null ||
    (typeof player.activeHouseId === 'string' && HOUSE_IDS.has(player.activeHouseId));
  if (!isFiniteInRange(player.x, 0, WORLD_W) || !isFiniteInRange(player.y, 0, WORLD_H) ||
      !isFiniteInRange(player.interiorX, 0, 480) || !isFiniteInRange(player.interiorY, 0, 400) ||
      !facingOk || !currentMapOk || !roomOk || !activeHouseOk ||
      (player.currentMap === 'interior' && player.activeHouseId === null)) return null;

  if (!isRecord(world.inventory) || !RELIC_KEYS.every((key) => isBoolean((world.inventory as Record<string, unknown>)[key])) ||
      !isRecord(world.caughtFish) || !FISH_IDS.every((id) => isIntegerInRange((world.caughtFish as Record<string, unknown>)[id], 0, 999)) ||
      !isSideQuestProgress(world.sideQuests) ||
      !isStringArray(world.collectedCrops, CROP_IDS, CROP_IDS.size) ||
      !isStringArray(world.collectedOres, ORE_IDS, ORE_IDS.size) ||
      !isBoolean(world.hasLewisShorts) || !isBoolean(world.hasAncientFossil) ||
      !isBoolean(world.metCat) || !isBoolean(world.offeredAtCave) || !isBoolean(world.boxSpawned) ||
      !['idle', 'emerging', 'patrolling', 'retreated'].includes(String(world.monsterPhase)) ||
      !isFiniteInRange(world.monsterX, 0, WORLD_W) || !isFiniteInRange(world.monsterY, 0, WORLD_H) ||
      !isFiniteInRange(world.stealthProgress, 0, 100) ||
      !isStringArray(world.visitedHouses, HOUSE_IDS, HOUSE_IDS.size) ||
      !isStringArray(world.discoveredVillageEchoes, ECHO_IDS, ECHO_IDS.size) ||
      !isHomeProgress(world.homeProgress)) return null;

  if (!isIntegerInRange(social.day, 1, 1_000_000) ||
      !isFiniteInRange(social.daySeconds, 0, 180) ||
      typeof social.phase !== 'string' || !DAY_PHASES.includes(social.phase as SocialDayPhase) ||
      !isStringNumberRecord(social.affinity, NPC_IDS, 0, 100) ||
      !isRecord(social.lastTalkDay) || !isStringArray(social.rewardedQuests, QUEST_ID_SET, QUEST_IDS.length)) return null;
  if (Object.entries(social.lastTalkDay).some(([id, day]) =>
    !NPC_IDS.has(id as SocialCharacterId) || !isIntegerInRange(day, 1, social.day as number)
  )) return null;
  if (Object.keys(social.affinity).some((id) => QUEST_ID_SET.has(id))) return null;
  if (Object.keys(social.affinity).length !== SOCIAL_IDS.length ||
      SOCIAL_IDS.some((id) => !isIntegerInRange((social.affinity as Record<string, unknown>)[id], 0, 100))) return null;
  if (Object.keys(social.lastTalkDay).some((id) => !NPC_IDS.has(id as SocialCharacterId))) return null;
  if (social.daySeconds === 180) return null;

  const safePlayerPosition = findSafeForestPosition(player.x as number, player.y as number);

  return {
    version: GAME_SAVE_VERSION,
    savedAt: value.savedAt,
    player: {
      x: safePlayerPosition.x,
      y: safePlayerPosition.y,
      facing: player.facing as BetiFacing,
      currentMap: player.currentMap as 'forest' | 'interior',
      interiorX: player.interiorX as number,
      interiorY: player.interiorY as number,
      activeHouseId: player.activeHouseId as string | null,
      interiorRoom: player.interiorRoom as 'bedroom' | 'kitchen',
    },
    world: {
      inventory: Object.fromEntries(RELIC_KEYS.map((key) => [key, (world.inventory as Record<string, unknown>)[key]])) as Record<RelicKey, boolean>,
      caughtFish: Object.fromEntries(FISH_IDS.map((id) => [id, (world.caughtFish as Record<string, unknown>)[id]])) as Record<FishId, number>,
      sideQuests: { ...(world.sideQuests as SideQuestProgress) },
      collectedCrops: [...(world.collectedCrops as string[])],
      collectedOres: [...(world.collectedOres as string[])],
      hasLewisShorts: world.hasLewisShorts as boolean,
      hasAncientFossil: world.hasAncientFossil as boolean,
      metCat: world.metCat as boolean,
      offeredAtCave: world.offeredAtCave as boolean,
      monsterPhase: world.monsterPhase as MonsterPhase,
      monsterX: world.monsterX as number,
      monsterY: world.monsterY as number,
      stealthProgress: world.stealthProgress as number,
      boxSpawned: world.boxSpawned as boolean,
      visitedHouses: [...(world.visitedHouses as string[])],
      discoveredVillageEchoes: [...(world.discoveredVillageEchoes as string[])],
      homeProgress: Object.fromEntries(Object.entries(world.homeProgress as Record<string, SavedHomeProgress>).map(([id, home]) => [id, { ...home }])),
    },
    social: {
      day: social.day as number,
      daySeconds: social.daySeconds as number,
      phase: social.phase as SocialDayPhase,
      affinity: Object.fromEntries(SOCIAL_IDS.map((id) => [id, (social.affinity as Record<string, number>)[id]])) as Record<SocialCharacterId, number>,
      lastTalkDay: { ...(social.lastTalkDay as Partial<Record<SocialCharacterId, number>>) },
      rewardedQuests: [...(social.rewardedQuests as SideQuestId[])],
    },
  };
}

export function createGameSave(draft: GameSaveDraft, now = new Date()): GameSaveData | null {
  return validateGameSave({ ...draft, version: GAME_SAVE_VERSION, savedAt: now.toISOString() });
}

export function decodeGameSave(serialized: string): GameSaveData | null {
  if (serialized.length > MAX_SAVE_BYTES) return null;
  try {
    return validateGameSave(JSON.parse(serialized) as unknown);
  } catch {
    return null;
  }
}

function getStorage(): Storage | null {
  try {
    if (typeof window === 'undefined') return null;
    return window.localStorage;
  } catch {
    return null;
  }
}

export function loadGameSave(): SaveLoadResult {
  const storage = getStorage();
  if (!storage) return { status: 'unavailable' };
  try {
    const raw = storage.getItem(GAME_SAVE_KEY);
    if (raw === null) return { status: 'empty' };
    const data = decodeGameSave(raw);
    return data ? { status: 'available', data } : { status: 'invalid' };
  } catch {
    return { status: 'unavailable' };
  }
}

export function writeGameSave(save: GameSaveData): SaveWriteResult {
  const storage = getStorage();
  if (!storage) return { ok: false, reason: 'unavailable' };
  const validated = validateGameSave(save);
  if (!validated) return { ok: false, reason: 'invalid' };
  try {
    storage.setItem(GAME_SAVE_KEY, JSON.stringify(validated));
    return { ok: true };
  } catch {
    return { ok: false, reason: 'unavailable' };
  }
}

export function findSavedHouse(id: string | null): HouseDef | null {
  return id ? HOUSES.find((house) => house.id === id) ?? null : null;
}
