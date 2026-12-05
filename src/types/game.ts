export const BETI_HERO_PORTRAIT = '/src/assets/images/beti_portrait_redhair_3d_1796010053596.jpg';

export const BETI_EXPRESSION_SPRITES = {
  feliz: '/src/assets/images/beti_expr_feliz.png',
  piscando: '/src/assets/images/beti_expr_piscando.png',
  surpresa: '/src/assets/images/beti_expr_surpresa.png',
  brava: '/src/assets/images/beti_expr_brava.png',
  triste: '/src/assets/images/beti_expr_triste.png',
  curiosa: '/src/assets/images/beti_expr_curiosa.png',
  risonha: '/src/assets/images/beti_expr_risonha.png',
  determinada: '/src/assets/images/beti_expr_determinada.png',
} as const;

export const BETI_PORTRAIT_NORMAL = BETI_EXPRESSION_SPRITES.feliz;
export const BETI_PORTRAIT_WINK = BETI_EXPRESSION_SPRITES.piscando;
export const BETI_PORTRAIT_BLUSH = BETI_EXPRESSION_SPRITES.risonha;
export const BETI_PORTRAIT_PLAYFUL = BETI_EXPRESSION_SPRITES.risonha;
export const BETI_PORTRAIT_SCARED = BETI_EXPRESSION_SPRITES.surpresa;
export const BETI_PORTRAIT_ANGRY = BETI_EXPRESSION_SPRITES.brava;
export const BETI_PORTRAIT_CURIOUS = BETI_EXPRESSION_SPRITES.curiosa;
export const BETI_PORTRAIT_SAD = BETI_EXPRESSION_SPRITES.triste;
export const BETI_PORTRAIT_DETERMINED = BETI_EXPRESSION_SPRITES.determinada;

export const BETI_SPRITE_URL = '/src/assets/images/beti_redhair_3d_pixel_1796010052815.jpg';
export const NPC_STICKERS_URL = '/assets/aistudio/Pixel_Art_Stickers_5f3e6dac.jpg';

// 4 Master 16-bit Cozy-Horror Sprite Sheets (1376x768 on #2a3338)
export const OUTDOOR_BASE_SHEET_URL = '/assets/aistudio/Gemini_Generated_Image_wfpnprwfpnprwfpn_ae2fcd54.jpg';
export const INTERIOR_BASE_SHEET_URL = '/assets/aistudio/Gemini_Generated_Image_fbv7ttfbv7ttfbv7_22a6171c.jpg';
export const HOUSE_INTERIOR_ATLAS_URL = '/src/assets/images/house_interior_reference_atlas.jpg';
export const INDOOR_PROPS_SHEET_URL = '/src/assets/images/indoor_props_isolated_sheet_1796049530484.jpg';
export const BETI_MONSTER_SHEET_URL = '/src/assets/images/beti_monster_sheet_1796048451932.jpg';
export const HORROR_EXPANSION_SHEET_URL = '/src/assets/images/horror_village_expansion_1796048451045.jpg';
export const COHESIVE_MASTER_SHEET_URL = '/src/assets/images/cohesive_horror_master_sheet_1796050119329.jpg';
export const NPC_CUTSCENE_SHEET_URL = '/src/assets/images/npc_cutscene_master_sheet_1796051058735.jpg';

export type BetiFacing = 'down' | 'up' | 'left' | 'right';

export type TreeKind = 'pine' | 'oak' | 'dead' | 'willow' | 'autumn';

export type CabinSpriteKind =
  | 'cabinWideUnlit'
  | 'cabinTallDoor'
  | 'cabinTallPorch'
  | 'cabinWidePorch'
  | 'cabinMedLitLeft'
  | 'cabinMedLitRight'
  | 'huntingCabin'
  | 'watchtower'
  | 'ruinedChapel'
  | 'pumpkinCottage';

export type GamePhase =
  | 'TITLE'
  | 'CHALLENGE_1'
  | 'CHALLENGE_2'
  | 'CHALLENGE_3'
  | 'CHALLENGE_4'
  | 'CHALLENGE_5'
  | 'PENALTY'
  | 'FOREST_RPG'
  | 'CINEMATIC'
  | 'POST_CREDITS';

export type Mood =
  | 'normal'
  | 'happy'
  | 'angry'
  | 'scared'
  | 'blush'
  | 'wink'
  | 'playful'
  | 'curious'
  | 'sad'
  | 'determined';

export type NpcId =
  | 'knight'
  | 'torchVillager'
  | 'ranger'
  | 'warrior'
  | 'witch'
  | 'wizard'
  | 'dwarf'
  | 'elder'
  | 'goblin'
  | 'mayor'
  | 'pierre'
  | 'clint'
  | 'gunther';

export type PelicanNpcId = 'mayor' | 'pierre' | 'clint' | 'gunther';

export const PELICAN_NPC_SPRITE_URLS: Record<PelicanNpcId, string> = {
  mayor: '/src/assets/images/npc_mayor_lewis_1796010961463.jpg',
  pierre: '/src/assets/images/npc_shopkeeper_pierre_1796010962074.jpg',
  clint: '/src/assets/images/npc_blacksmith_clint_1796010962222.jpg',
  gunther: '/src/assets/images/npc_curator_gunther_1796010962751.jpg',
};

export interface DialogueLine {
  speaker: string;
  mood: Mood;
  text: string;
  npcId?: NpcId;
}

export type RelicKey = 'papel' | 'sino' | 'graveto';

export interface InventoryState {
  papel: boolean;
  sino: boolean;
  graveto: boolean;
}

export type HouseTheme =
  | 'clock'
  | 'bells'
  | 'hearth'
  | 'botany'
  | 'library'
  | 'mirrors'
  | 'fishShack'
  | 'teaGazebo'
  | 'pierreStore'
  | 'clinic'
  | 'saloon'
  | 'mayorManor'
  | 'trailer'
  | 'smithy'
  | 'museum'
  | 'communityCenter'
  | 'willowHouse'
  | 'joja';

export type HouseArchStyle =
  | 'cottage'
  | 'pierre'
  | 'clinic'
  | 'saloon'
  | 'mayor'
  | 'trailer'
  | 'smithy'
  | 'museum'
  | 'community'
  | 'joja'
  | 'willow'
  | 'fishShack'
  | 'teaGazebo';

export interface HouseDef {
  id: string;
  name: string;
  shortName: string;
  x: number;
  y: number;
  w: number;
  h: number;
  doorX: number;
  doorY: number;
  roofColor: string;
  roofTrim: string;
  wallColor: string;
  theme: HouseTheme;
  archStyle?: HouseArchStyle;
  spriteKind: CabinSpriteKind;
  item: RelicKey | null;
  itemLabel?: string;
  riddle: string;
  hasChimney?: boolean;
  hasAwning?: boolean;
  village: 'nevoa' | 'brisa';
}

export interface NpcDef {
  id: NpcId;
  name: string;
  x: number;
  y: number;
  heightPx: number;
  facingLeft?: boolean;
  village: 'nevoa' | 'brisa';
  patrolPoints?: { x: number; y: number }[];
  proximityQuips: string[];
  lines: DialogueLine[];
  alternateLines?: DialogueLine[][];
  questHandlerId?: 'cat' | 'witch' | 'dwarf' | 'fisherman' | 'pierre' | 'mayor' | 'clint' | 'gunther';
}

export type MonsterPhase = 'idle' | 'emerging' | 'patrolling' | 'retreated';

export type FishId = 'peixinho' | 'carpa' | 'truta' | 'enguia' | 'estrela' | 'lotus';

export interface FishSpecies {
  id: FishId;
  name: string;
  emoji: string;
  rarity: 'Comum' | 'Incomum' | 'Raro' | 'Místico';
  minSpeed: number;
  maxSpeed: number;
  jitter: number;
  desc: string;
}

export type SideQuestId =
  | 'cat_fish'
  | 'witch_lotus'
  | 'dwarf_hammer'
  | 'master_angler'
  | 'pierre_crops'
  | 'lewis_shorts'
  | 'clint_ore'
  | 'gunther_museum';

export interface SideQuestProgress {
  cat_fish: 'locked' | 'active' | 'done';
  witch_lotus: 'locked' | 'active' | 'done';
  dwarf_hammer: 'locked' | 'active' | 'has_hammer' | 'done';
  master_angler: 'active' | 'done';
  pierre_crops: 'locked' | 'active' | 'ready' | 'done';
  lewis_shorts: 'locked' | 'active' | 'has_shorts' | 'done';
  clint_ore: 'locked' | 'active' | 'ready' | 'done';
  gunther_museum: 'locked' | 'active' | 'has_fossil' | 'done';
}

export interface RpgSnapshot {
  inventory: InventoryState;
  metCat: boolean;
  monsterPhase: MonsterPhase;
  boxSpawned: boolean;
  questText: string;
  stepNumber: number;
  stepTitle: string;
  stealthPct: number;
  inInterior: string | null;
  currentVillage: 'Vila da Névoa' | 'Vila Pelicano';
  caughtFish: Record<FishId, number>;
  sideQuests: SideQuestProgress;
  cropsCollected: number;
  oresCollected: number;
  hasLewisShorts: boolean;
  hasAncientFossil: boolean;
  trailerPlaying: boolean;
  fishingStatus: string | null;
}

export function getBetiPortraitByMood(mood: Mood): string {
  switch (mood) {
    case 'wink':
      return BETI_PORTRAIT_WINK;
    case 'blush':
    case 'playful':
      return BETI_PORTRAIT_BLUSH;
    case 'scared':
      return BETI_PORTRAIT_SCARED;
    case 'angry':
      return BETI_PORTRAIT_ANGRY;
    case 'curious':
      return BETI_PORTRAIT_CURIOUS;
    case 'sad':
      return BETI_PORTRAIT_SAD;
    case 'determined':
      return BETI_PORTRAIT_DETERMINED;
    case 'happy':
    case 'normal':
    default:
      return BETI_PORTRAIT_NORMAL;
  }
}

export function getBetiMoodMeta(mood: Mood): {
  label: string;
  borderClass: string;
  animClass: string;
} {
  switch (mood) {
    case 'angry':
      return { label: 'Brava', borderClass: 'border-[#ff4d6d]', animClass: 'animate-shake-hit' };
    case 'scared':
      return { label: 'Surpresa', borderClass: 'border-[#7dd3fc]', animClass: 'animate-shake-hit' };
    case 'curious':
      return { label: 'Curiosa', borderClass: 'border-[#fde047]', animClass: 'animate-float-slow' };
    case 'determined':
      return { label: 'Determinada', borderClass: 'border-[#fb923c]', animClass: '' };
    case 'sad':
      return { label: 'Triste', borderClass: 'border-[#94a3b8]', animClass: '' };
    case 'blush':
    case 'playful':
      return { label: 'Risonha', borderClass: 'border-[#f472b6]', animClass: 'animate-float-slow' };
    case 'wink':
      return { label: 'Piscando', borderClass: 'border-[#ff8da1]', animClass: 'animate-float-slow' };
    case 'happy':
    case 'normal':
    default:
      return { label: 'Feliz', borderClass: 'border-[#ff8da1]', animClass: '' };
  }
}
