import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Volume2, VolumeX, Pause, Play, RotateCcw, Compass, SkipForward, Layers, Mic } from 'lucide-react';
import {
  BetiFacing,
  DialogueLine,
  FishId,
  FishSpecies,
  HouseDef,
  InventoryState,
  MonsterPhase,
  NpcId,
  RelicKey,
  RpgSnapshot,
  SideQuestProgress,
} from '../types/game';
import { soundEngine, MusicZone } from '../audio/soundEngine';
import {
  BetiPixelFrames,
  CohesiveEffectsSprites,
  EnvSprites,
  InteriorSprites,
  ProcessedSprite,
  loadBetiChibiSprite,
  loadBetiPixelFrames,
  loadCohesiveEffectsSprites,
  loadEnvSprites,
  loadInteriorSprites,
  loadMonsterFrames,
  loadNpcSprites,
} from '../utils/spriteLoader';
import { VisualNovelDialogue } from './VisualNovelDialogue';
import { MysteriousBoxModal } from './MysteriousBoxModal';
import { FishingMinigame } from './FishingMinigame';
import { SideQuestsPanel } from './SideQuestsPanel';
import { LiveVoiceModal, LiveCharacterId } from './LiveVoiceModal';
import {
  getCompletedSideQuestCount,
  getRelicGateMessage,
  getRelicQuestRequirement,
} from '../features/relic-progression/gates';
import {
  discoverVillageEcho,
  getNextVillageEchoTarget,
  getVillageEchoBanner,
  MIN_VILLAGE_ECHOES_FOR_ALTAR,
} from '../features/village-echoes/echoes';
import { createChapterEndingContext } from '../features/story-progression/storyProgression';
import type { ChapterEndingContext } from '../features/story-progression/storyProgression';
import { createGameSave, findSavedHouse, GameSaveData, writeGameSave } from '../features/save-system/saveSystem';
import {
  advanceSocialClock,
  createSocialLifeState,
  findNpcPath,
  getNpcRoutine,
  getSocialSnapshot,
  recordCompletedQuestBonds,
  recordNpcConversation,
  SocialSnapshot,
} from '../features/social-life/socialLife';
import {
  ANCIENT_FOSSIL_POS,
  BULLETIN_BOARD,
  CAT_PROXIMITY_QUIPS,
  CAT_ROCK,
  CAVE,
  DWARF_HAMMER_POS,
  FISH_POOL,
  HIDING_BUSH,
  HOUSES,
  INTERIOR_H,
  INTERIOR_W,
  LAGO_SERENO,
  LANTERNS,
  LEWIS_SHORTS_POS,
  MYSTERY_BOX_POS,
  NPCS,
  ORE_NODE_SPOTS,
  PELICAN_CROP_SPOTS,
  PROPS,
  RIVER,
  SIDE_QUESTS_META,
  TOWN_FOUNTAIN,
  WORLD_H,
  WORLD_W,
  findNearestInspectableProp,
  isBlockedInWorld,
  isPointInFishingZone,
  isPointOnBridge,
} from '../world/villageData';
import {
  BETI_AMBIENT_MIST_QUIPS,
  BETI_AMBIENT_PELICAN_QUIPS,
  BETI_HIDING_QUIPS,
  BETI_IDLE_QUIPS,
  BETI_LIGHTNING_QUIPS,
  detectBetiZone,
  getAmbientPropDialogue,
  getPropInteractLabel,
  pickRandomQuip,
} from '../world/betiThoughts';
import {
  ChimneySmoke,
  DustPuff,
  buildVillageTerrainCanvas,
  computeDepthScale,
  drawAnimatedWaterAndStructures,
  render25DWorld,
} from '../world/renderer25d';

let cachedCutoutStamp: HTMLCanvasElement | null = null;
function getCutoutStamp(): HTMLCanvasElement {
  if (cachedCutoutStamp) return cachedCutoutStamp;
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d');
  if (ctx) {
    const g = ctx.createRadialGradient(64, 64, 4, 64, 64, 64);
    g.addColorStop(0, 'rgba(0, 0, 0, 1)');
    g.addColorStop(0.38, 'rgba(0, 0, 0, 0.92)');
    g.addColorStop(0.72, 'rgba(0, 0, 0, 0.42)');
    g.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
  }
  cachedCutoutStamp = c;
  return c;
}

let cachedWarmLanternStamp: HTMLCanvasElement | null = null;
function getWarmLanternStamp(): HTMLCanvasElement {
  if (cachedWarmLanternStamp) return cachedWarmLanternStamp;
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d');
  if (ctx) {
    const g = ctx.createRadialGradient(64, 64, 3, 64, 64, 64);
    g.addColorStop(0, 'rgba(255, 224, 152, 1)');
    g.addColorStop(0.45, 'rgba(251, 184, 48, 0.42)');
    g.addColorStop(1, 'rgba(251, 184, 48, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
  }
  cachedWarmLanternStamp = c;
  return c;
}

interface ForestRpgProps {
  muted: boolean;
  onToggleMute: () => void;
  onReachCinematic: (context: ChapterEndingContext) => void;
  onExitToTitle: () => void;
  onHudStepChange: (step: number, title: string) => void;
  initialSave?: GameSaveData | null;
  onSaveError?: () => void;
}

interface ParticleObj {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
  size: number;
}

interface TrailerShot {
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
  duration: number;
  caption: string;
}

const TRAILER_SHOTS: TrailerShot[] = [
  {
    fromX: 870,
    fromY: 2380,
    toX: 870,
    toY: 1520,
    duration: 2.4,
    caption: 'Vila da Névoa — Madeiras úmidas, lampiões solitários e chuva que abafa os passos...',
  },
  {
    fromX: 1550,
    fromY: 1500,
    toX: 2835,
    toY: 1465,
    duration: 2.5,
    caption: 'Ponte do Rio — Do outro lado fica Vila Pelicano, acolhedora à primeira vista.',
  },
  {
    fromX: 2650,
    fromY: 1850,
    toX: 3150,
    toY: 2680,
    duration: 2.4,
    caption: 'Lago Sereno — Águas escuras e silenciosas onde algo sempre se move por baixo.',
  },
  {
    fromX: 4180,
    fromY: 1750,
    toX: 870,
    toY: 2390,
    duration: 2.3,
    caption: 'Três relíquias, um arco de pedra ao norte... e a sensação de não estar sozinha.',
  },
];

function pickRandomFish(caughtFish: Record<FishId, number>): FishSpecies {
  const uncaught = FISH_POOL.filter((f) => !(caughtFish[f.id] > 0));
  if (uncaught.length > 0 && Math.random() < 0.34) {
    return uncaught[Math.floor(Math.random() * uncaught.length)];
  }
  const roll = Math.random();
  if (roll < 0.25) return FISH_POOL[0]; // Peixinho do Lago
  if (roll < 0.48) return FISH_POOL[1]; // Carpa da Névoa
  if (roll < 0.68) return FISH_POOL[2]; // Truta Arco-Íris
  if (roll < 0.82) return FISH_POOL[3]; // Enguia Elétrica
  if (roll < 0.93) return FISH_POOL[4]; // Bagre da Chuva
  return FISH_POOL[5]; // Lótus de Cristal
}

interface InteriorEntity {
  sprite: ProcessedSprite;
  x: number;
  y: number;
  drawH: number;
  colW: number;
  colH: number;
  solid: boolean;
  layer?: 'wall' | 'floor';
  glow?: 'fire' | 'lantern' | 'relic';
  mirrorShadow?: boolean;
}

type InteriorRoom = 'kitchen' | 'bedroom';
type HomeAction = 'cook' | 'eat' | 'bathe' | 'rest' | 'clue' | null;

function getHouseThemeSprite(theme: HouseDef['theme'], isp: InteriorSprites): ProcessedSprite {
  const sprites: Record<HouseDef['theme'], ProcessedSprite> = {
    clock: isp.clock,
    bells: isp.bellFrame,
    hearth: isp.hearthLit,
    botany: isp.herbsHanging,
    library: isp.bookshelf,
    mirrors: isp.mirrorOval,
    fishShack: isp.barrel,
    teaGazebo: isp.kitchenJars,
    pierreStore: isp.cupboardPotions,
    clinic: isp.potionCluster,
    saloon: isp.deskBell,
    mayorManor: isp.chestGold,
    trailer: isp.crate,
    smithy: isp.twigPedestal,
    museum: isp.mysteryBox,
    communityCenter: isp.scrollsWall,
    willowHouse: isp.bookOpenFloor,
    joja: isp.wallLanterns,
  };
  return sprites[theme];
}

const HOUSE_THEME_COLORS: Record<HouseDef['theme'], string> = {
  clock: '#d5a34c', bells: '#e7c66b', hearth: '#ed8354', botany: '#85a767',
  library: '#aa8ac5', mirrors: '#92b9d8', fishShack: '#6397a0', teaGazebo: '#dda7b6',
  pierreStore: '#86a8cf', clinic: '#83bba6', saloon: '#d19a61', mayorManor: '#d3bd82',
  trailer: '#c77d94', smithy: '#e26b4f', museum: '#9bbad1', communityCenter: '#b39b66',
  willowHouse: '#718c77', joja: '#b34960',
};

const INTERIOR_PALETTES: Record<HouseDef['theme'], { wall: string; shade: string; floor: string; plank: string; rug: string }> = {
  clock: { wall: '#49372a', shade: '#241e20', floor: '#49352b', plank: '#634a35', rug: '#8a5a36' },
  bells: { wall: '#57462c', shade: '#2a2320', floor: '#56402a', plank: '#705332', rug: '#94723a' },
  hearth: { wall: '#56352b', shade: '#291d1b', floor: '#503126', plank: '#704331', rug: '#9b4f37' },
  botany: { wall: '#344437', shade: '#1c2924', floor: '#3b362a', plank: '#4c4932', rug: '#667343' },
  library: { wall: '#3a3046', shade: '#1d1a2b', floor: '#3d3035', plank: '#574047', rug: '#664b76' },
  mirrors: { wall: '#35434c', shade: '#1b252e', floor: '#38414a', plank: '#4b5962', rug: '#536b7a' },
  fishShack: { wall: '#30444a', shade: '#19272b', floor: '#39413c', plank: '#4d5b4d', rug: '#41666b' },
  teaGazebo: { wall: '#59404b', shade: '#2b2029', floor: '#4a3636', plank: '#664848', rug: '#956170' },
  pierreStore: { wall: '#344255', shade: '#1b2531', floor: '#443a32', plank: '#5c4b3a', rug: '#456078' },
  clinic: { wall: '#36504a', shade: '#1b2b29', floor: '#42423a', plank: '#595546', rug: '#4e7c70' },
  saloon: { wall: '#563d2e', shade: '#2a211b', floor: '#533b2b', plank: '#704d34', rug: '#8b5635' },
  mayorManor: { wall: '#564b38', shade: '#2b2820', floor: '#504333', plank: '#6b583d', rug: '#897744' },
  trailer: { wall: '#543943', shade: '#2b2029', floor: '#49343a', plank: '#64434a', rug: '#9a5368' },
  smithy: { wall: '#493329', shade: '#261d1a', floor: '#49342a', plank: '#65432f', rug: '#873e2d' },
  museum: { wall: '#3d4a50', shade: '#1d282d', floor: '#48413a', plank: '#625748', rug: '#61717a' },
  communityCenter: { wall: '#51462f', shade: '#29231b', floor: '#4e402b', plank: '#685336', rug: '#8a7040' },
  willowHouse: { wall: '#354239', shade: '#1c2823', floor: '#40392e', plank: '#58503a', rug: '#627050' },
  joja: { wall: '#49313a', shade: '#241c25', floor: '#3f3032', plank: '#5b3e3c', rug: '#8a3547' },
};

function drawInteriorEnvironment(
  ctx: CanvasRenderingContext2D,
  house: HouseDef,
  room: InteriorRoom,
  time: number
) {
  const palette = INTERIOR_PALETTES[house.theme];
  const accent = HOUSE_THEME_COLORS[house.theme];
  const width = INTERIOR_W;
  const height = INTERIOR_H;

  // Timber-and-plaster shell, with a room-specific pool of lantern light.
  ctx.fillStyle = palette.wall;
  ctx.fillRect(0, 0, width, height);
  ctx.fillStyle = palette.shade;
  ctx.fillRect(0, 0, width, 62);
  ctx.fillRect(0, 0, 24, height);
  ctx.fillRect(width - 24, 0, 24, height);
  ctx.fillStyle = 'rgba(255,220,166,0.055)';
  ctx.fillRect(25, 44, width - 50, 125);

  // Repeating wall boards and hand-hewn beams are intentionally deterministic.
  ctx.strokeStyle = 'rgba(13,16,17,0.22)';
  ctx.lineWidth = 2;
  for (let x = 44; x < width - 30; x += 52) {
    ctx.beginPath(); ctx.moveTo(x, 54); ctx.lineTo(x, 153); ctx.stroke();
  }
  ctx.fillStyle = 'rgba(12,13,15,0.26)';
  ctx.fillRect(25, 151, width - 50, 8);
  ctx.fillStyle = accent;
  ctx.globalAlpha = 0.36;
  ctx.fillRect(25, 158, width - 50, 3);
  ctx.globalAlpha = 1;

  // Wide plank floor with a dark threshold band.
  ctx.fillStyle = palette.floor;
  ctx.fillRect(25, 164, width - 50, height - 164);
  ctx.fillStyle = palette.plank;
  ctx.globalAlpha = 0.16;
  for (let y = 166; y < height; y += 54) ctx.fillRect(26, y, width - 52, 27);
  ctx.globalAlpha = 1;
  ctx.strokeStyle = 'rgba(18,15,14,0.32)';
  ctx.lineWidth = 1;
  for (let y = 184; y < height; y += 27) {
    ctx.beginPath(); ctx.moveTo(25, y); ctx.lineTo(width - 25, y); ctx.stroke();
  }
  for (let x = 35; x < width - 20; x += 72) {
    for (let y = 165; y < height; y += 54) {
      const offset = Math.floor((y - 165) / 27) % 2 ? 36 : 0;
      ctx.beginPath(); ctx.moveTo(x + offset, y); ctx.lineTo(x + offset, Math.min(height, y + 27)); ctx.stroke();
    }
  }
  ctx.fillStyle = 'rgba(15,12,13,0.27)';
  ctx.fillRect(25, 164, width - 50, 5);

  // A dark woven rug varies by room without covering functional interaction anchors.
  ctx.fillStyle = palette.rug;
  ctx.globalAlpha = 0.48;
  ctx.beginPath(); ctx.roundRect(160, 350, 210, 104, 14); ctx.fill();
  ctx.globalAlpha = 1;
  ctx.strokeStyle = `${accent}88`;
  ctx.lineWidth = 2;
  ctx.strokeRect(170, 360, 190, 84);
  ctx.beginPath(); ctx.moveTo(176, 402); ctx.lineTo(354, 402); ctx.stroke();
  ctx.fillStyle = `${accent}55`;
  for (let i = 0; i < 5; i++) {
    const x = 190 + i * 35;
    ctx.beginPath(); ctx.moveTo(x, 368); ctx.lineTo(x + 11, 402); ctx.lineTo(x, 436); ctx.lineTo(x - 11, 402); ctx.closePath(); ctx.fill();
  }

  // Rain-lit window; mirrored rooms get a faint, deliberately uncanny shimmer.
  const wx = room === 'kitchen' ? 506 : 90;
  const wy = room === 'kitchen' ? 76 : 80;
  ctx.fillStyle = '#241e25'; ctx.fillRect(wx - 5, wy - 5, 104, 76);
  ctx.fillStyle = house.theme === 'mirrors' ? '#546a78' : '#263c45';
  ctx.fillRect(wx, wy, 94, 66);
  ctx.fillStyle = 'rgba(180,210,220,0.18)';
  ctx.fillRect(wx + 5, wy + 6, 37, 54);
  ctx.strokeStyle = `${accent}99`; ctx.lineWidth = 4;
  ctx.strokeRect(wx, wy, 94, 66);
  ctx.beginPath(); ctx.moveTo(wx + 47, wy); ctx.lineTo(wx + 47, wy + 66); ctx.moveTo(wx, wy + 33); ctx.lineTo(wx + 94, wy + 33); ctx.stroke();
  if (house.theme === 'mirrors') {
    ctx.fillStyle = `rgba(220,238,255,${0.07 + Math.sin(time * 1.7) * 0.04})`;
    ctx.fillRect(wx + 4, wy + 4, 86, 58);
  }

  // Theme medallion and fine inlay make each home's identity visible in both rooms.
  ctx.fillStyle = 'rgba(10,12,15,0.48)';
  ctx.beginPath(); ctx.arc(width / 2, 91, 35, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = `${accent}bb`; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(width / 2, 91, 29 + Math.sin(time * 1.4) * 1.5, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = accent; ctx.font = 'bold 19px serif'; ctx.textAlign = 'center';
  const sigils: Record<HouseDef['theme'], string> = {
    clock: '◷', bells: '♧', hearth: '♨', botany: '❧', library: '✣', mirrors: '◇', fishShack: '≈', teaGazebo: '❀',
    pierreStore: '✦', clinic: '+', saloon: '✶', mayorManor: '♜', trailer: '♥', smithy: '⚒', museum: '◈',
    communityCenter: '⌂', willowHouse: '♧', joja: '✕',
  };
  ctx.fillText(sigils[house.theme], width / 2, 98);

  // Tiny warm motes drift above the planks; they never influence collision or gameplay.
  for (let i = 0; i < 4; i++) {
    const x = 70 + i * 183 + Math.sin(time * 0.8 + i * 2) * 7;
    const y = 205 + ((time * 8 + i * 61) % 190);
    ctx.fillStyle = `rgba(255,219,153,${0.14 + Math.sin(time * 2 + i) * 0.05})`;
    ctx.beginPath(); ctx.arc(x, y, 1.7, 0, Math.PI * 2); ctx.fill();
  }
}

function buildInteriorEntities(
  house: HouseDef,
  isp: InteriorSprites,
  inv: InventoryState,
  room: InteriorRoom
): InteriorEntity[] {
  const cx = INTERIOR_W / 2;
  const entities: InteriorEntity[] = [
    { sprite: isp.wallLanterns, x: cx, y: 130, drawH: 58, colW: 0, colH: 0, solid: false, layer: 'wall', glow: 'lantern' },
  ];
  if (room === 'kitchen') {
    entities.push(
      { sprite: isp.kitchenStove, x: 118, y: 250, drawH: 100, colW: 52, colH: 20, solid: true, glow: 'fire' },
      { sprite: isp.kitchenCounter, x: 248, y: 235, drawH: 70, colW: 92, colH: 22, solid: true },
      { sprite: isp.kitchenPantry, x: 354, y: 234, drawH: 112, colW: 44, colH: 20, solid: true },
      { sprite: isp.kitchenHangingPots, x: 220, y: 144, drawH: 46, colW: 0, colH: 0, solid: false, layer: 'wall' },
      { sprite: isp.kitchenIsland, x: 228, y: 318, drawH: 72, colW: 66, colH: 20, solid: true },
      { sprite: isp.kitchenJars, x: 125, y: 322, drawH: 52, colW: 42, colH: 16, solid: false, layer: 'floor' },
    );
    const relic = house.item === 'papel' ? isp.tomeOpen : house.item === 'sino' ? isp.bellFrame : isp.twigPedestal;
    if (house.item && !inv[house.item]) entities.push({ sprite: relic, x: cx + 92, y: 315, drawH: 44, colW: 22, colH: 12, solid: false, glow: 'relic' });
    // Each home has its own visual signature, while retaining the shared functional kitchen.
    const themeSprite = getHouseThemeSprite(house.theme, isp);
    entities.push({ sprite: themeSprite, x: 84, y: 160, drawH: 42, colW: 0, colH: 0, solid: false, layer: 'wall' });
  } else {
    entities.push(
      { sprite: isp.bedroomRoseBed, x: 136, y: 242, drawH: 116, colW: 58, colH: 20, solid: true },
      { sprite: isp.bedroomWardrobe, x: 352, y: 236, drawH: 112, colW: 42, colH: 20, solid: true },
      { sprite: isp.bedroomDresser, x: 248, y: 238, drawH: 88, colW: 48, colH: 18, solid: true },
      { sprite: isp.bathroomScreen, x: 300, y: 312, drawH: 84, colW: 0, colH: 0, solid: false, layer: 'wall' },
      { sprite: isp.bathroomTub, x: 342, y: 328, drawH: 78, colW: 58, colH: 18, solid: true },
      { sprite: isp.bathroomSink, x: 78, y: 320, drawH: 76, colW: 32, colH: 16, solid: true },
      { sprite: isp.bedroomChest, x: 220, y: 342, drawH: 48, colW: 36, colH: 14, solid: true },
    );
    if (house.item && !inv[house.item]) {
      const relic = house.item === 'papel' ? isp.tomeOpen : house.item === 'sino' ? isp.bellFrame : isp.twigPedestal;
      entities.push({ sprite: relic, x: cx, y: 178, drawH: 42, colW: 20, colH: 10, solid: false, glow: 'relic' });
    }
    const signature = getHouseThemeSprite(house.theme, isp);
    entities.push({ sprite: signature, x: cx, y: 144, drawH: 48, colW: 0, colH: 0, solid: false, layer: 'wall' });
  }
  return entities;
}

function isBlockedInInterior(nx: number, ny: number, entities: InteriorEntity[]): boolean {
  if (nx < 52 || nx > INTERIOR_W - 52 || ny < 150 || ny > INTERIOR_H - 38) {
    return true;
  }
  const pxMin = nx - 12;
  const pxMax = nx + 12;
  const pyMin = ny + 4;
  const pyMax = ny + 16;

  for (const ent of entities) {
    if (!ent.solid || ent.colW <= 0 || ent.colH <= 0) continue;
    const halfW = ent.colW / 2;
    if (
      pxMax > ent.x - halfW &&
      pxMin < ent.x + halfW &&
      pyMax > ent.y - ent.colH &&
      pyMin < ent.y
    ) {
      return true;
    }
  }
  return false;
}

export const ForestRpg: React.FC<ForestRpgProps> = ({
  muted,
  onToggleMute,
  onReachCinematic,
  onExitToTitle,
  onHudStepChange,
  initialSave = null,
  onSaveError,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const lightCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const socialLifeRef = useRef(createSocialLifeState());
  const [socialSnapshot, setSocialSnapshot] = useState<SocialSnapshot>(() => getSocialSnapshot(socialLifeRef.current));
  const joyZoneRef = useRef<HTMLDivElement | null>(null);
  const joyKnobRef = useRef<HTMLDivElement | null>(null);

  const [snapshot, setSnapshot] = useState<RpgSnapshot>({
    inventory: { papel: false, sino: false, graveto: false },
    metCat: false,
    monsterPhase: 'idle',
    boxSpawned: false,
    questText: 'Explore Vila da Névoa e atravesse a ponte até Vila Pelicano.',
    stepNumber: 6,
    stepTitle: 'Vila da Névoa',
    stealthPct: 0,
    inInterior: null,
    currentVillage: 'Vila da Névoa',
    caughtFish: { peixinho: 0, carpa: 0, truta: 0, enguia: 0, estrela: 0, lotus: 0 },
    sideQuests: {
      cat_fish: 'active',
      witch_lotus: 'locked',
      dwarf_hammer: 'locked',
      master_angler: 'active',
      pierre_crops: 'locked',
      lewis_shorts: 'locked',
      clint_ore: 'locked',
      gunther_museum: 'locked',
    },
    cropsCollected: 0,
    oresCollected: 0,
    hasLewisShorts: false,
    hasAncientFossil: false,
    trailerPlaying: true,
    fishingStatus: null,
  });

  const [pelicanHousesVisited, setPelicanHousesVisited] = useState(0);
  const [activeDialogue, setActiveDialogue] = useState<DialogueLine[] | null>(null);
  const [showBoxModal, setShowBoxModal] = useState(false);
  const [showQuestsPanel, setShowQuestsPanel] = useState(false);
  const [activeFishingFish, setActiveFishingFish] = useState<FishSpecies | null>(null);
  const [catchBanner, setCatchBanner] = useState<string | null>(null);
  const [trailerCaption, setTrailerCaption] = useState(TRAILER_SHOTS[0].caption);
  const [paused, setPaused] = useState(false);
  const [perspective25D, setPerspective25D] = useState(true);
  const [npcSpriteUrls, setNpcSpriteUrls] = useState<Record<NpcId, string> | null>(null);
  const [isTouchDevice, setIsTouchDevice] = useState(false);
  const [nearbyPrompt, setNearbyPrompt] = useState<string | null>(null);
  const [liveVoiceCharacter, setLiveVoiceCharacter] = useState<LiveCharacterId | null>(null);
  const [compassHint, setCompassHint] = useState<string | null>(null);

  const dialogueCallbackRef = useRef<(() => void) | null>(null);
  const pausedRef = useRef(false);
  const perspectiveRef = useRef(true);
  const npcUrlsReadyRef = useRef(false);
  const npcDomRefs = useRef<Partial<Record<NpcId, HTMLDivElement | null>>>({});
  const npcAnimRefs = useRef<Partial<Record<NpcId, HTMLDivElement | null>>>({});
  const npcImgRefs = useRef<Partial<Record<NpcId, HTMLImageElement | null>>>({});
  const dialogueActiveRef = useRef(false);
  const boxModalRef = useRef(false);
  const questsPanelRef = useRef(false);
  const reelingRef = useRef(false);
  const liveVoiceRef = useRef(false);

  pausedRef.current = paused;
  perspectiveRef.current = perspective25D;
  npcUrlsReadyRef.current = npcSpriteUrls !== null;
  dialogueActiveRef.current = activeDialogue !== null;
  boxModalRef.current = showBoxModal;
  questsPanelRef.current = showQuestsPanel;
  reelingRef.current = activeFishingFish !== null;
  liveVoiceRef.current = liveVoiceCharacter !== null;

  const simRef = useRef({
    currentMap: 'forest' as 'forest' | 'interior',
    interiorRoom: 'bedroom' as InteriorRoom,
    homeProgress: {} as Record<string, { cooked: boolean; eaten: boolean; bathed: boolean; rested: boolean; action: HomeAction; actionTime: number }>,
    activeHouse: null as HouseDef | null,
    interiorEntities: [] as InteriorEntity[],
    trailer: {
      active: true,
      shotIdx: 0,
      shotElapsed: 0,
    },
    player: {
      x: 870,
      y: 2420,
      speed: 225,
      facing: 'down' as BetiFacing,
      facingLeft: false,
      walkTime: 0,
      stepAccum: 0,
      isMoving: false,
      hiddenInBush: false,
      squash: 1,
      fishingPhase: 'idle' as 'idle' | 'waiting' | 'biting' | 'reeling',
      fishingTimer: 0,
    },
    interiorPlayer: {
      x: INTERIOR_W / 2,
      y: INTERIOR_H - 95,
    },
    camera: { x: 0, y: 1750 },
    keys: new Set<string>(),
    joyVec: { x: 0, y: 0 },
    inventory: { papel: false, sino: false, graveto: false } as InventoryState,
    caughtFish: { peixinho: 0, carpa: 0, truta: 0, enguia: 0, estrela: 0, lotus: 0 } as Record<FishId, number>,
    sideQuests: {
      cat_fish: 'active',
      witch_lotus: 'locked',
      dwarf_hammer: 'locked',
      master_angler: 'active',
      pierre_crops: 'locked',
      lewis_shorts: 'locked',
      clint_ore: 'locked',
      gunther_museum: 'locked',
    } as SideQuestProgress,
    collectedCrops: new Set<string>(),
    collectedOres: new Set<string>(),
    hasLewisShorts: false,
    hasAncientFossil: false,
    metCat: false,
    offeredAtCave: false,
    monsterPhase: 'idle' as MonsterPhase,
    monster: {
      x: CAVE.x,
      y: CAVE.y,
      patrolAngle: 0,
      caughtCooldown: 0,
    },
    stealthProgress: 0,
    boxSpawned: false,
    shakeTime: 0,
    shakeIntensity: 0,
    hitFlash: 0,
    hitstop: 0,
    lightningAlpha: 0,
    nextLightning: 16,
    tick: 0,
    fireflies: [] as { x: number; y: number; phase: number; speed: number; brisa: boolean }[],
    petals: [] as { x: number; y: number; vx: number; vy: number; phase: number; color: string; butterfly: boolean }[],
    raindrops: [] as { x: number; y: number; len: number; speed: number }[],
    particles: [] as ParticleObj[],
    dustPuffs: [] as DustPuff[],
    footprints: [] as { x: number; y: number; life: number; maxLife: number }[],
    chimneySmoke: [] as ChimneySmoke[],
    smokeAccum: 0,
    watcher: {
      active: false,
      x: 0,
      y: 0,
      alpha: 0,
      life: 0,
      cooldown: 14,
      noticedOnce: false,
    },
    caveDripTimer: 3.6,
    nextHeartbeat: 1.6,
    chibiSprite: null as ProcessedSprite | null,
    betiFrames: null as BetiPixelFrames | null,
    monsterFrames: null as ProcessedSprite[] | null,
    envSprites: null as EnvSprites | null,
    interiorSprites: null as InteriorSprites | null,
    cohesiveEffects: null as CohesiveEffectsSprites | null,
    npcSprites: null as Record<NpcId, ProcessedSprite> | null,
    terrainCanvas: null as HTMLCanvasElement | null,
    visitedHouses: new Set<string>(),
    discoveredVillageEchoes: new Set<string>(),
    lanternBoostTimer: 0,
    knightShieldTimer: 0,
    goblinCamoTimer: 0,
    npcSim: Object.fromEntries(
      NPCS.map((npc) => [
        npc.id,
        {
          x: npc.x,
          y: npc.y,
          facingLeft: Boolean(npc.facingLeft),
          animState: 'idle' as 'idle' | 'walk',
          routeId: '',
          routePoints: [] as { x: number; y: number }[],
          routeIndex: 0,
          stuckSeconds: 0,
          retrySeconds: 0,
          lastX: npc.x,
          lastY: npc.y,
          domOpacity: '',
          domTransform: '',
          domZ: '',
          domFlip: '',
        },
      ])
    ) as Record<
      NpcId,
      {
        x: number;
        y: number;
        facingLeft: boolean;
        animState: 'idle' | 'walk';
        routeId: string;
        routePoints: { x: number; y: number }[];
        routeIndex: number;
        stuckSeconds: number;
        retrySeconds: number;
        lastX: number;
        lastY: number;
        domOpacity: string;
        domTransform: string;
        domZ: string;
        domFlip: string;
      }
    >,
    renderNpcs: NPCS.map((npc) => ({
      id: npc.id,
      name: npc.name,
      x: npc.x,
      y: npc.y,
      heightPx: npc.heightPx,
      facingLeft: npc.facingLeft,
      proximityQuips: npc.proximityQuips,
    })),
    npcBubbles: {} as Record<
      string,
      { inRange: boolean; alpha: number; scale: number; quipIndex: number; lingerTimer: number; talkCount: number }
    >,
    catBubble: { inRange: false, alpha: 0, scale: 0.85, quipIndex: 0, lingerTimer: 0 },
    betiBubble: {
      text: '',
      moodLabel: '',
      alpha: 0,
      scale: 0.85,
      timer: 0,
      cooldown: 4,
      idleTimer: 0,
      ambientTimer: 16,
      triggeredZones: new Set<string>(),
      lastQuip: '',
    },
  });

  const initialSaveAppliedRef = useRef(false);
  if (!initialSaveAppliedRef.current) {
    if (initialSave) {
      const s = simRef.current;
      const { player, world, social } = initialSave;
      s.player.x = player.x;
      s.player.y = player.y;
      s.player.facing = player.facing;
      s.player.hiddenInBush = false;
      s.player.fishingPhase = 'idle';
      s.currentMap = player.currentMap;
      s.interiorPlayer.x = player.interiorX;
      s.interiorPlayer.y = player.interiorY;
      s.interiorRoom = player.interiorRoom;
      s.activeHouse = findSavedHouse(player.activeHouseId);
      s.trailer.active = false;
      s.trailer.shotIdx = TRAILER_SHOTS.length - 1;
      s.inventory = { ...world.inventory };
      s.caughtFish = { ...world.caughtFish };
      s.sideQuests = { ...world.sideQuests };
      s.collectedCrops = new Set(world.collectedCrops);
      s.collectedOres = new Set(world.collectedOres);
      s.hasLewisShorts = world.hasLewisShorts;
      s.hasAncientFossil = world.hasAncientFossil;
      s.metCat = world.metCat;
      s.offeredAtCave = world.offeredAtCave;
      s.monsterPhase = world.monsterPhase;
      s.monster.x = world.monsterX;
      s.monster.y = world.monsterY;
      s.stealthProgress = world.stealthProgress;
      s.boxSpawned = world.boxSpawned;
      s.visitedHouses = new Set(world.visitedHouses);
      s.discoveredVillageEchoes = new Set(world.discoveredVillageEchoes);
      s.homeProgress = Object.fromEntries(Object.entries(world.homeProgress).map(([id, home]) => [id, { ...home }]));
      socialLifeRef.current = {
        day: social.day,
        daySeconds: social.daySeconds,
        phase: social.phase,
        affinity: { ...social.affinity },
        lastTalkDay: { ...social.lastTalkDay },
        rewardedQuests: new Set(social.rewardedQuests),
      };
    }
    initialSaveAppliedRef.current = true;
  }

  const bannerTimerRef = useRef<number | null>(null);
  const splashTimerRef = useRef<number | null>(null);
  const uncannyTimerRef = useRef<number | null>(null);
  const fallbackNpcIdsRef = useRef<Set<NpcId>>(new Set());

  const refreshInteriorEntities = useCallback(() => {
    const s = simRef.current;
    if (s.activeHouse && s.interiorSprites) {
      s.interiorEntities = buildInteriorEntities(s.activeHouse, s.interiorSprites, s.inventory, s.interiorRoom);
    } else {
      s.interiorEntities = [];
    }
  }, []);

  const isNearInteriorInspectable = useCallback((px: number, py: number, entities: InteriorEntity[]) => {
    if (Math.hypot(px - INTERIOR_W / 2, py - 185) < 78) return true;
    if (Math.hypot(px - 118, py - 250) < 88 || Math.hypot(px - 228, py - 318) < 88 || Math.hypot(px - 342, py - 328) < 88 || Math.hypot(px - 136, py - 242) < 88) return true;
    for (const ent of entities) {
      if (ent.glow === 'relic' || ent.mirrorShadow) {
        if (Math.hypot(px - ent.x, py - ent.y) < 84) return true;
      }
    }
    return false;
  }, []);

  const openDialogue = useCallback((lines: DialogueLine[], onDone?: () => void) => {
    simRef.current.keys.clear();
    dialogueCallbackRef.current = onDone || null;
    setActiveDialogue(lines);
  }, []);

  const showTimedBanner = useCallback((text: string) => {
    setCatchBanner(text);
    if (bannerTimerRef.current) window.clearTimeout(bannerTimerRef.current);
    bannerTimerRef.current = window.setTimeout(() => {
      setCatchBanner((prev) => (prev === text ? null : prev));
    }, 3000);
  }, []);

  const persistCurrentGame = useCallback(() => {
    const s = simRef.current;
    if (s.trailer.active) return;
    const social = socialLifeRef.current;
    const data = createGameSave({
      player: {
        x: s.player.x,
        y: s.player.y,
        facing: s.player.facing,
        currentMap: s.currentMap,
        interiorX: s.interiorPlayer.x,
        interiorY: s.interiorPlayer.y,
        activeHouseId: s.activeHouse?.id ?? null,
        interiorRoom: s.interiorRoom,
      },
      world: {
        inventory: { ...s.inventory },
        caughtFish: { ...s.caughtFish },
        sideQuests: { ...s.sideQuests },
        collectedCrops: [...s.collectedCrops],
        collectedOres: [...s.collectedOres],
        hasLewisShorts: s.hasLewisShorts,
        hasAncientFossil: s.hasAncientFossil,
        metCat: s.metCat,
        offeredAtCave: s.offeredAtCave,
        monsterPhase: s.monsterPhase,
        monsterX: s.monster.x,
        monsterY: s.monster.y,
        stealthProgress: s.stealthProgress,
        boxSpawned: s.boxSpawned,
        visitedHouses: [...s.visitedHouses],
        discoveredVillageEchoes: [...s.discoveredVillageEchoes],
        homeProgress: Object.fromEntries(Object.entries(s.homeProgress).map(([id, home]) => [id, { ...home }])),
      },
      social: {
        day: social.day,
        daySeconds: social.daySeconds,
        phase: social.phase,
        affinity: { ...social.affinity },
        lastTalkDay: { ...social.lastTalkDay },
        rewardedQuests: [...social.rewardedQuests],
      },
    });
    if (!data || !writeGameSave(data).ok) onSaveError?.();
  }, [onSaveError]);

  useEffect(() => {
    const autosaveId = window.setInterval(persistCurrentGame, 5000);
    const saveOnPageHide = () => persistCurrentGame();
    window.addEventListener('pagehide', saveOnPageHide);
    return () => {
      window.clearInterval(autosaveId);
      window.removeEventListener('pagehide', saveOnPageHide);
      persistCurrentGame();
    };
  }, [persistCurrentGame]);

  const syncSnapshot = useCallback(() => {
    const s = simRef.current;
    recordCompletedQuestBonds(socialLifeRef.current, s.sideQuests);
    setSocialSnapshot(getSocialSnapshot(socialLifeRef.current));
    const count = (s.inventory.papel ? 1 : 0) + (s.inventory.sino ? 1 : 0) + (s.inventory.graveto ? 1 : 0);
    const completedQuests = getCompletedSideQuestCount(s.sideQuests);
    const currentVillage: 'Vila da Névoa' | 'Vila Pelicano' =
      s.player.x >= RIVER.x2 - 20 ? 'Vila Pelicano' : 'Vila da Névoa';

    let stepNumber = 6;
    let stepTitle: string = currentVillage;
    let questText =
      currentVillage === 'Vila Pelicano'
        ? 'Explore a Praça da Fonte, o Armazém, o Saloon ou pesque no Lago Sereno!'
        : 'Explore Vila da Névoa, fale com os moradores e atravesse a ponte para Vila Pelicano.';

    if (s.boxSpawned) {
      stepNumber = 9;
      stepTitle = 'A Caixa Misteriosa';
      questText = 'Aproxime-se da Caixa Misteriosa brilhante sob o arco de pedra!';
    } else if (s.monsterPhase === 'emerging' || s.monsterPhase === 'patrolling') {
      stepNumber = 8;
      stepTitle = 'Esconda-se!';
      questText = s.player.hiddenInBush
        ? `Fique imóvel no arbusto do beco! (${Math.floor(s.stealthProgress)}%)`
        : 'Corra para o arbusto verde perto do Goblin!';
    } else if (count === 3 && s.discoveredVillageEchoes.size < MIN_VILLAGE_ECHOES_FOR_ALTAR) {
      stepNumber = 8;
      stepTitle = 'As lembranças da vila';
      questText = `Antes do altar, escute os ecos do poço, da fogueira e do banco da praça (${s.discoveredVillageEchoes.size}/${MIN_VILLAGE_ECHOES_FOR_ALTAR}).`;
    } else if (count === 3) {
      stepNumber = 8;
      stepTitle = 'O Arco ao Norte';
      questText = 'As lembranças da vila responderam. Suba pelo beco esquerdo até o altar sob o arco de pedra.';
    } else if (s.metCat) {
      const pendingRelic = HOUSES.find((house) => house.item && !s.inventory[house.item]);
      const requiredQuests = pendingRelic?.item ? getRelicQuestRequirement(pendingRelic.item) : 0;
      if (pendingRelic?.item && completedQuests < requiredQuests) {
        stepNumber = 7;
        stepTitle = 'A confiança da vila';
        questText = `Ajude moradores em missões para despertar ${pendingRelic.shortName} (${completedQuests}/${requiredQuests}).`;
      } else {
        stepNumber = 7;
        stepTitle = currentVillage;
        questText = `Encontre as 3 relíquias (${count}/3) e ajude os moradores das duas vilas.`;
      }
    }

    onHudStepChange(stepNumber, stepTitle);

    let fishingStatus: string | null = null;
    if (s.player.fishingPhase === 'waiting') fishingStatus = 'Aguardando peixe morder...';
    if (s.player.fishingPhase === 'biting') fishingStatus = 'FISGOU! Aperte [Espaço] ou [E] agora!';

    const pelicanVisitedCount = HOUSES.filter(
      (h) => h.village === 'brisa' && s.visitedHouses.has(h.id)
    ).length;
    setPelicanHousesVisited(pelicanVisitedCount);

    setSnapshot({
      inventory: { ...s.inventory },
      metCat: s.metCat,
      monsterPhase: s.monsterPhase,
      boxSpawned: s.boxSpawned,
      questText,
      stepNumber,
      stepTitle,
      stealthPct: Math.floor(s.stealthProgress),
      inInterior: s.activeHouse ? s.activeHouse.name : null,
      currentVillage,
      caughtFish: { ...s.caughtFish },
      sideQuests: { ...s.sideQuests },
      cropsCollected: s.collectedCrops.size,
      oresCollected: s.collectedOres.size,
      hasLewisShorts: s.hasLewisShorts,
      hasAncientFossil: s.hasAncientFossil,
      trailerPlaying: s.trailer.active,
      fishingStatus,
    });
    persistCurrentGame();
  }, [onHudStepChange, persistCurrentGame]);

  const finishTrailer = useCallback(() => {
    const s = simRef.current;
    if (!s.trailer.active) return;
    s.trailer.active = false;
    syncSnapshot();
    openDialogue([
      {
        speaker: 'Beti',
        mood: 'curious',
        text: 'Onde é que eu tô...? Uma vila na névoa ligada por uma ponte à enorme Vila Pelicano!',
      },
      {
        speaker: 'Beti',
        mood: 'angry',
        text: 'Kyo!! Se você me jogou aqui sem instruções, eu vou te dar uma bronca enorme! (Dica: segure Shift para correr!)',
      },
      {
        speaker: 'Beti',
        mood: 'determined',
        text: 'Vou conversar com os moradores, entrar nas casas e explorar a praça, o ferreiro, o museu e o Lago Sereno em Vila Pelicano!',
      },
    ]);
  }, [openDialogue, syncSnapshot]);

  const spawnBurst = useCallback((x: number, y: number, color: string, count = 16) => {
    const s = simRef.current;
    const room = Math.max(0, 90 - s.particles.length);
    const actualCount = Math.min(count, room);
    for (let i = 0; i < actualCount; i++) {
      const ang = (Math.PI * 2 * i) / Math.max(1, actualCount) + Math.random() * 0.3;
      const spd = 45 + Math.random() * 95;
      s.particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        life: 0.65,
        maxLife: 0.65,
        color,
        size: 2.5 + Math.random() * 2.5,
      });
    }
  }, []);

  const completeMonsterRetreat = useCallback(() => {
    const s = simRef.current;
    if (s.monsterPhase === 'retreated' && s.boxSpawned) return;
    s.monsterPhase = 'retreated';
    s.boxSpawned = true;
    soundEngine.playChime();
    spawnBurst(MYSTERY_BOX_POS.x, MYSTERY_BOX_POS.y, '#ffd166', 28);
    syncSnapshot();
    openDialogue([
      {
        speaker: 'Beti',
        mood: 'scared',
        text: 'Ufa... a criatura recuou para dentro do arco e deixou aquela caixa brilhando!',
      },
      {
        speaker: 'Beti',
        mood: 'blush',
        text: '.... sera que o kyo ta.. GOSTANDO DE MIM??? ..',
      },
    ]);
  }, [openDialogue, spawnBurst, syncSnapshot]);

  const triggerInteract = useCallback(() => {
    const s = simRef.current;
    if (s.trailer.active) {
      finishTrailer();
      return;
    }
    if (
      pausedRef.current ||
      dialogueActiveRef.current ||
      boxModalRef.current ||
      questsPanelRef.current ||
      reelingRef.current ||
      liveVoiceRef.current
    ) {
      return;
    }

    // Handle active fishing hook!
    if (s.player.fishingPhase === 'biting') {
      const chosen = pickRandomFish(s.caughtFish);
      s.player.fishingPhase = 'reeling';
      s.keys.clear();
      soundEngine.playPop();
      setActiveFishingFish(chosen);
      syncSnapshot();
      return;
    }
    if (s.player.fishingPhase === 'waiting') {
      // Cancel cast early
      s.player.fishingPhase = 'idle';
      syncSnapshot();
      return;
    }

    if (s.currentMap === 'interior' && s.activeHouse) {
      const h = s.activeHouse;
      const px = s.interiorPlayer.x;
      const py = s.interiorPlayer.y;

      if (Math.hypot(px - INTERIOR_W / 2, py - (INTERIOR_H - 42)) < 70) {
        if (uncannyTimerRef.current !== null) {
          window.clearTimeout(uncannyTimerRef.current);
          uncannyTimerRef.current = null;
        }
        soundEngine.playDoor();
        const zone: MusicZone = h.village === 'brisa' ? 'pelican' : 'mist';
        soundEngine.setMusicEnvironment(zone, 0.22, false);
        soundEngine.setRainContext(h.village === 'brisa' ? 'pelican' : 'outdoor_mist');
        s.particles.length = 0;
        s.currentMap = 'forest';
        s.player.x = h.doorX;
        s.player.y = h.doorY + 26;
        if (h.theme === 'mirrors' || h.theme === 'library') {
          s.betiBubble.text = 'Nossa... meu coração ainda tá disparado por causa daquela casa!';
          s.betiBubble.moodLabel = 'Arrepiada';
          s.betiBubble.timer = 4.6;
          s.betiBubble.scale = 0.82;
          s.betiBubble.cooldown = 10;
        } else if (h.village === 'brisa' && s.betiBubble.cooldown <= 2) {
          s.betiBubble.text = 'Cada cantinho dessa vila tem uma história diferente... Kyo caprichou mesmo!';
          s.betiBubble.moodLabel = 'Curiosa';
          s.betiBubble.timer = 4.2;
          s.betiBubble.scale = 0.82;
          s.betiBubble.cooldown = 12;
        }
        s.activeHouse = null;
        s.interiorEntities = [];
        syncSnapshot();
        return;
      }

      // Room doorway joins the kitchen and bedroom; the south mat still exits the house.
      if (Math.hypot(px - INTERIOR_W / 2, py - 178) < 62) {
        s.interiorRoom = s.interiorRoom === 'bedroom' ? 'kitchen' : 'bedroom';
        s.interiorPlayer.x = INTERIOR_W / 2;
        s.interiorPlayer.y = s.interiorRoom === 'kitchen' ? 196 : 196;
        refreshInteriorEntities();
        soundEngine.playDoor();
        showTimedBanner(s.interiorRoom === 'kitchen' ? 'Cozinha' : 'Quarto e banho');
        syncSnapshot();
        return;
      }

      const home = s.homeProgress[h.id] || (s.homeProgress[h.id] = { cooked: false, eaten: false, bathed: false, rested: false, action: null, actionTime: 0 });
      if (isNearInteriorInspectable(px, py, s.interiorEntities)) {
        if (h.item && !s.inventory[h.item] && s.interiorEntities.some((ent) => ent.glow === 'relic' && Math.hypot(px - ent.x, py - ent.y) < 84)) {
          const completedQuests = getCompletedSideQuestCount(s.sideQuests);
          const requiredQuests = getRelicQuestRequirement(h.item);
          if (completedQuests < requiredQuests) {
            soundEngine.playError();
            showTimedBanner(getRelicGateMessage(h.item, completedQuests));
            return;
          }
          s.inventory[h.item] = true;
          refreshInteriorEntities();
          soundEngine.playChime();
          spawnBurst(INTERIOR_W / 2, 165, '#ffd166', 22);
          s.player.squash = 1.22;
          const total =
            (s.inventory.papel ? 1 : 0) +
            (s.inventory.sino ? 1 : 0) +
            (s.inventory.graveto ? 1 : 0);

          openDialogue(
            [
              {
                speaker: 'Beti',
                mood: 'blush',
                text: `${h.riddle} Você pegou: ${h.itemLabel}!`,
              },
              {
                speaker: 'Beti',
                mood: total === 3 ? 'determined' : 'curious',
                text:
                  total === 3
                    ? 'Já tenho os três itens antigos! Agora só falta subir pelo beco esquerdo até o altar no arco de pedra ao norte...'
                    : `Faltam ${3 - total} relíquias. Melhor continuar procurando nas outras casas da vila.`,
              },
            ],
            () => syncSnapshot()
          );
        } else {
          soundEngine.playPop();
          const d = (x: number, y: number) => Math.hypot(px - x, py - y);
          const action: HomeAction = s.interiorRoom === 'kitchen'
            ? d(118, 250) < 88 ? 'cook' : d(228, 318) < 88 ? 'eat' : 'clue'
            : d(342, 328) < 88 ? 'bathe' : d(136, 242) < 88 ? 'rest' : 'clue';
          if (action === 'cook') {
            home.cooked = true; home.action = 'cook'; home.actionTime = 0;
            soundEngine.playChime();
            const text = home.eaten
              ? 'A panela ferve, a fumaça desenha dois corações... ou uma armadilha muito bem feita. Kyo sempre deixa pistas nos detalhes.'
              : 'Beti mexe a panela com cuidado. O cheiro é reconfortante — estranho como alguém já sabia exatamente do que ela gosta.';
            openDialogue([{ speaker: 'Beti', mood: 'happy', text }], () => { home.actionTime = 1.8; });
          } else if (action === 'eat') {
            home.eaten = true; home.action = 'eat'; home.actionTime = 0;
            const text = home.cooked
              ? 'A refeição tem o gosto exato de uma lembrança. No fundo do prato há três marcas: uma chama, uma gota e uma lua.'
              : 'A mesa está posta para duas pessoas. A segunda cadeira range sozinha. “Kyo, você continua exagerando no romantismo”, ela murmura.';
            openDialogue([{ speaker: 'Beti', mood: 'blush', text }], () => { home.actionTime = 1.5; });
          } else if (action === 'bathe') {
            home.bathed = true; home.action = 'bathe'; home.actionTime = 0;
            openDialogue([{ speaker: 'Beti', mood: 'curious', text: 'A água morna ondula sem ninguém tocar. Sob a espuma, três riscos formam uma sequência: fogo, água, descanso. “É uma senha... ou o jeito mais dramático de me mandar tomar banho.”' }], () => { home.actionTime = 2.2; });
          } else if (action === 'rest') {
            home.rested = true; home.action = 'rest'; home.actionTime = 0;
            const solved = home.cooked && home.eaten && home.bathed;
            const text = solved
              ? `As três marcas se alinham quando ela se deita. Um bilhete escondido no travesseiro diz: “Kyo ama você tanto que até os enigmas tentam cuidar de você.” Beti sorri — e então percebe que a letra no verso ainda está fresca.`
              : 'O colchão afunda como se alguém tivesse acabado de levantar. Ainda falta cumprir o ritual indicado pelos sinais desta casa.';
            openDialogue([{ speaker: 'Beti', mood: solved ? 'blush' : 'sad', text }], () => { home.actionTime = 2.0; });
          } else {
            openDialogue([{ speaker: 'Beti', mood: h.theme === 'mirrors' ? 'scared' : 'curious', text: h.item && s.inventory[h.item] ? `Já peguei ${h.itemLabel}. ${h.riddle}` : h.riddle }]);
          }
        }
      }
      return;
    }

    const px = s.player.x;
    const py = s.player.y;

    // 1. Mysterious Box
    if (s.boxSpawned && Math.hypot(px - MYSTERY_BOX_POS.x, py - MYSTERY_BOX_POS.y) < 82) {
      soundEngine.playPop();
      setShowBoxModal(true);
      return;
    }

    // 2. Lost Forge Hammer pickup in Vila Pelicano
    if (
      s.sideQuests.dwarf_hammer !== 'has_hammer' &&
      s.sideQuests.dwarf_hammer !== 'done' &&
      Math.hypot(px - DWARF_HAMMER_POS.x, py - DWARF_HAMMER_POS.y) < 64
    ) {
      s.sideQuests.dwarf_hammer = 'has_hammer';
      soundEngine.playChime();
      spawnBurst(DWARF_HAMMER_POS.x, DWARF_HAMMER_POS.y, '#fbbf24', 20);
      syncSnapshot();
      openDialogue([
        {
          speaker: 'Beti',
          mood: 'determined',
          text: 'Achei o Martelo de Forja caído perto do Pavilhão do Chá! Vou devolver para o Ferreiro Anão lá na Vila da Névoa.',
        },
      ]);
      return;
    }

    // 2b. Mayor Lewis's Lost Purple Shorts
    if (
      !s.hasLewisShorts &&
      s.sideQuests.lewis_shorts !== 'done' &&
      Math.hypot(px - LEWIS_SHORTS_POS.x, py - LEWIS_SHORTS_POS.y) < 64
    ) {
      s.hasLewisShorts = true;
      s.sideQuests.lewis_shorts = 'has_shorts';
      soundEngine.playChime();
      spawnBurst(LEWIS_SHORTS_POS.x, LEWIS_SHORTS_POS.y, '#c084fc', 22);
      syncSnapshot();
      openDialogue([
        {
          speaker: 'Beti',
          mood: 'curious',
          text: 'Eca... isso é um calção roxo com bordado dourado atrás do Trailer da Pam?! Só pode ser do Prefeito Lewis!',
        },
      ]);
      return;
    }

    // 2c. Ancient Fossil in Cemitério Antigo
    if (
      !s.hasAncientFossil &&
      s.sideQuests.gunther_museum !== 'done' &&
      Math.hypot(px - ANCIENT_FOSSIL_POS.x, py - ANCIENT_FOSSIL_POS.y) < 64
    ) {
      s.hasAncientFossil = true;
      s.sideQuests.gunther_museum = 'has_fossil';
      soundEngine.playChime();
      spawnBurst(ANCIENT_FOSSIL_POS.x, ANCIENT_FOSSIL_POS.y, '#7dd3fc', 22);
      syncSnapshot();
      openDialogue([
        {
          speaker: 'Beti',
          mood: 'curious',
          text: 'Encontrei um Fóssil Antigo preservado entre as pedras do Cemitério! O Curador Gunther no Museu vai adorar!',
        },
      ]);
      return;
    }

    // 2d. Pierre's Wild Harvest Crops
    for (const crop of PELICAN_CROP_SPOTS) {
      if (!s.collectedCrops.has(crop.id) && Math.hypot(px - crop.x, py - crop.y) < 60) {
        s.collectedCrops.add(crop.id);
        if (s.sideQuests.pierre_crops !== 'done') {
          s.sideQuests.pierre_crops = s.collectedCrops.size >= 3 ? 'ready' : 'active';
        }
        soundEngine.playPop();
        spawnBurst(crop.x, crop.y, '#4ade80', 18);
        showTimedBanner(`🌱 Colheu: ${crop.label} (${s.collectedCrops.size}/3)`);
        syncSnapshot();
        return;
      }
    }

    // 2e. Clint's Glittering Ore Nodes
    for (const ore of ORE_NODE_SPOTS) {
      if (!s.collectedOres.has(ore.id) && Math.hypot(px - ore.x, py - ore.y) < 64) {
        s.collectedOres.add(ore.id);
        if (s.sideQuests.clint_ore !== 'done') {
          s.sideQuests.clint_ore = s.collectedOres.size >= 3 ? 'ready' : 'active';
        }
        soundEngine.playTone(280, 'triangle', 0.14, 0.12, 420);
        spawnBurst(ore.x, ore.y, '#fb923c', 18);
        showTimedBanner(`⛏️ Coletou: ${ore.label} (${s.collectedOres.size}/3)`);
        syncSnapshot();
        return;
      }
    }

    // 2f. Town Square Fountain & Pierre Bulletin Board
    if (Math.hypot(px - TOWN_FOUNTAIN.x, py - TOWN_FOUNTAIN.y) < TOWN_FOUNTAIN.r + 36) {
      soundEngine.playSplash();
      soundEngine.playChime();
      spawnBurst(TOWN_FOUNTAIN.x, TOWN_FOUNTAIN.y - 18, '#7dd3fc', 20);
      showTimedBanner('🪙 Você jogou uma moedinha na Fonte da Praça de Vila Pelicano!');
      return;
    }

    if (Math.hypot(px - BULLETIN_BOARD.x, py - BULLETIN_BOARD.y) < 68) {
      soundEngine.playPop();
      openDialogue([
        {
          speaker: 'Quadro de Avisos de Vila Pelicano',
          mood: 'normal',
          text: 'AVISOS DA PRAÇA: Pierre busca 3 colheitas frescas · O Prefeito procura algo roxo perdido · Clint precisa de 3 minérios · Gunther aceita fósseis e relatos das casas!',
        },
      ]);
      return;
    }

    // 3. Northern Stone Archway Altar
    if (Math.hypot(px - CAVE.altarX, py - CAVE.altarY) < 95) {
      const count =
        (s.inventory.papel ? 1 : 0) +
        (s.inventory.sino ? 1 : 0) +
        (s.inventory.graveto ? 1 : 0);

      if (!s.offeredAtCave) {
        if (count < 3) {
          soundEngine.playError();
          openDialogue([
            {
              speaker: 'Beti',
              mood: 'sad',
              text: `O altar sob o arco de pedra tem três encaixes vazios... ainda preciso encontrar todas as relíquias (${count}/3).`,
            },
          ]);
        } else if (s.discoveredVillageEchoes.size < MIN_VILLAGE_ECHOES_FOR_ALTAR) {
          soundEngine.playError();
          openDialogue([
            {
              speaker: 'Beti',
              mood: 'curious',
              text: `As relíquias estão aqui, mas o altar não responde. Ainda faltam lembranças da vila (${s.discoveredVillageEchoes.size}/${MIN_VILLAGE_ECHOES_FOR_ALTAR}). O poço, a fogueira e o banco da praça parecem guardar alguma coisa.`,
            },
          ], () => syncSnapshot());
        } else {
          s.offeredAtCave = true;
          s.monsterPhase = 'emerging';
          s.monster.x = CAVE.x;
          s.monster.y = CAVE.y + 18;
          s.stealthProgress = 0;
          s.shakeTime = 1.2;
          s.shakeIntensity = 9;
          soundEngine.playThunder();
          soundEngine.playHeartbeat();
          spawnBurst(CAVE.altarX, CAVE.altarY, '#ff4d6d', 26);

          openDialogue(
            [
              {
                speaker: 'Beti',
                mood: 'scared',
                text: 'Coloquei o Papel, o Sino e o Graveto no altar... Espere— o chão de pedra está tremendo!!',
              },
              {
                speaker: 'Beti',
                mood: 'scared',
                text: 'TEM ALGO SAINDO DO TÚNEL ESCURO! Preciso me esconder naquele arbusto do beco à esquerda AGORA!',
              },
            ],
            () => {
              s.monsterPhase = 'patrolling';
              syncSnapshot();
            }
          );
          syncSnapshot();
        }
        return;
      }
    }

    // 4. Doors across both villages
    for (const h of HOUSES) {
      if (Math.hypot(px - h.doorX, py - h.doorY) < 76) {
        const firstVisit = !s.visitedHouses.has(h.id);
        soundEngine.playDoor();
        soundEngine.setRainContext('interior');
        soundEngine.setCaveDrone(0);
        const isEerieInterior = h.theme === 'mirrors' || h.theme === 'library';
        soundEngine.setMusicEnvironment('interior', isEerieInterior ? 0.58 : 0.2, false);
        if (isEerieInterior && firstVisit) {
          if (uncannyTimerRef.current !== null) window.clearTimeout(uncannyTimerRef.current);
          uncannyTimerRef.current = window.setTimeout(() => {
            uncannyTimerRef.current = null;
            soundEngine.playUncannySting();
          }, 240);
        }
        s.particles.length = 0;
        s.dustPuffs.length = 0;
        s.currentMap = 'interior';
        s.activeHouse = h;
        s.interiorRoom = 'bedroom';
        s.homeProgress[h.id] ||= { cooked: false, eaten: false, bathed: false, rested: false, action: null, actionTime: 0 };
        s.visitedHouses.add(h.id);
        s.interiorPlayer.x = INTERIOR_W / 2;
        s.interiorPlayer.y = INTERIOR_H - 95;
        refreshInteriorEntities();
        syncSnapshot();
        return;
      }
    }

    // 5. NPCs & Unique Per-Character Interactions (using live patrolling coordinates)
    for (const npc of NPCS) {
      const simNpc = s.npcSim[npc.id];
      if (Math.hypot(px - simNpc.x, py - simNpc.y) < 72) {
        recordNpcConversation(socialLifeRef.current, npc.id);
        setSocialSnapshot(getSocialSnapshot(socialLifeRef.current));
        simNpc.animState = 'idle';
        simNpc.facingLeft = px < simNpc.x;
        const bState = s.npcBubbles[npc.id] ?? {
          inRange: true,
          alpha: 0,
          scale: 0.85,
          quipIndex: 0,
          lingerTimer: 0,
          talkCount: 0,
        };
        const firstTalk = bState.talkCount === 0;
        bState.talkCount += 1;
        s.npcBubbles[npc.id] = bState;

        // 5.1 Bruxa da Taverna — Arcane Potion & Lótus de Cristal Quest
        if (npc.id === 'witch') {
          if (s.sideQuests.witch_lotus === 'locked') {
            s.sideQuests.witch_lotus = 'active';
          }
          if (s.sideQuests.witch_lotus === 'active' && s.caughtFish.lotus > 0) {
            s.sideQuests.witch_lotus = 'done';
            soundEngine.playQuestComplete();
            spawnBurst(simNpc.x, simNpc.y - 24, '#f472b6', 26);
            spawnBurst(s.player.x, s.player.y - 16, '#c084fc', 18);
            openDialogue(
              [
                {
                  speaker: 'Bruxa da Taverna',
                  npcId: 'witch',
                  mood: 'normal',
                  text: 'Oh!! Você pescou mesmo uma Lótus de Cristal no Lago Sereno?! Hihihi, você é incrível, garotinha!',
                },
                {
                  speaker: 'Beti',
                  mood: 'blush',
                  text: 'Não foi nada demais... Agora cumpre sua parte do trato!',
                },
                {
                  speaker: 'Bruxa da Taverna',
                  npcId: 'witch',
                  mood: 'normal',
                  text: 'Prontinho! Amuleto de Brisa ativado nos seus laços — sua velocidade aumentou em 25% permanentemente!',
                },
              ],
              () => syncSnapshot()
            );
            return;
          }
          if (s.sideQuests.witch_lotus === 'done') {
            soundEngine.playChime();
            spawnBurst(s.player.x, s.player.y - 14, '#f472b6', 14);
            openDialogue([
              {
                speaker: 'Bruxa da Taverna',
                npcId: 'witch',
                mood: 'normal',
                text: 'Minhas poções brilham como nunca! Aproveite a leveza do Amuleto de Brisa!',
              },
            ]);
            return;
          }
          soundEngine.playTone(620, 'sine', 0.18, 0.11, 880);
          spawnBurst(simNpc.x, simNpc.y - 22, '#e879f9', 16);
          if (firstTalk) {
            openDialogue(npc.lines, () => syncSnapshot());
          } else {
            openDialogue(
              [
                {
                  speaker: 'Bruxa da Taverna',
                  npcId: 'witch',
                  mood: 'normal',
                  text: 'Hihihi... misturei pó de vaga-lume pra você, mas ainda preciso da Lótus de Cristal do Lago Sereno lá a leste!',
                },
              ],
              () => syncSnapshot()
            );
          }
          return;
        }

        // 5.2 Ferreiro Anão — Anvil Forge & Martelo Perdido Quest
        if (npc.id === 'dwarf') {
          if (s.sideQuests.dwarf_hammer === 'locked') {
            s.sideQuests.dwarf_hammer = 'active';
          }
          if (s.sideQuests.dwarf_hammer === 'has_hammer') {
            s.sideQuests.dwarf_hammer = 'done';
            soundEngine.playQuestComplete();
            spawnBurst(simNpc.x, simNpc.y - 18, '#fbbf24', 26);
            spawnBurst(s.player.x, s.player.y - 14, '#fde047', 18);
            openDialogue(
              [
                {
                  speaker: 'Ferreiro Anão',
                  npcId: 'dwarf',
                  mood: 'normal',
                  text: 'MEU MARTELO DE FORJA!! Achou ele lá em Vila Pelicano?! Hahaha, toma aqui minha Lanterna Rúnica!',
                },
                {
                  speaker: 'Beti',
                  mood: 'wink',
                  text: 'Uau! A minha lanterna e todos os lampiões das duas vilas ficaram bem mais fortes e quentes!',
                },
              ],
              () => syncSnapshot()
            );
            return;
          }
          if (s.sideQuests.dwarf_hammer === 'done') {
            soundEngine.playTone(220, 'square', 0.12, 0.08, 330);
            spawnBurst(simNpc.x, simNpc.y - 14, '#fbbf24', 14);
            openDialogue([
              {
                speaker: 'Ferreiro Anão',
                npcId: 'dwarf',
                mood: 'normal',
                text: 'Com o martelo de volta na mão, sua Lanterna Rúnica não vai te deixar no escuro nunca mais!',
              },
            ]);
            return;
          }
          soundEngine.playTone(185, 'square', 0.14, 0.09, 130);
          spawnBurst(simNpc.x, simNpc.y - 14, '#f59e0b', 16);
          if (firstTalk) {
            openDialogue(npc.lines, () => syncSnapshot());
          } else {
            openDialogue(
              [
                {
                  speaker: 'Ferreiro Anão',
                  npcId: 'dwarf',
                  mood: 'normal',
                  text: 'CLANG! Se achar meu Martelo brilhando perto das cerejeiras do Pavilhão do Chá, eu forjo uma Lanterna Rúnica pra você!',
                },
              ],
              () => syncSnapshot()
            );
          }
          return;
        }

        // 5.3 Pescadora Hana — Fishing Master & 6-Species Tracker
        if (npc.id === 'ranger') {
          soundEngine.playSplash();
          spawnBurst(simNpc.x, simNpc.y - 18, '#38bdf8', 16);
          const missingFish = FISH_POOL.filter((f) => !(s.caughtFish[f.id] > 0));
          if (missingFish.length === 0 && s.sideQuests.master_angler !== 'done') {
            s.sideQuests.master_angler = 'done';
            soundEngine.playQuestComplete();
            spawnBurst(simNpc.x, simNpc.y - 20, '#fde047', 26);
            openDialogue(
              [
                {
                  speaker: 'Pescadora Hana',
                  npcId: 'ranger',
                  mood: 'normal',
                  text: `INACREDITÁVEL! Você capturou todas as ${FISH_POOL.length} espécies do Lago Sereno — até a Lótus de Cristal!`,
                },
                {
                  speaker: 'Beti',
                  mood: 'playful',
                  text: 'Hehe, eu avisei que eu era boa nisso!',
                },
                {
                  speaker: 'Pescadora Hana',
                  npcId: 'ranger',
                  mood: 'normal',
                  text: 'Fique com a Boia Dourada! Ela aumenta bastante a barra verde de captura na pesca!',
                },
              ],
              () => syncSnapshot()
            );
            return;
          }
          if (firstTalk) {
            openDialogue(npc.lines, () => syncSnapshot());
          } else if (missingFish.length === 0) {
            openDialogue([
              {
                speaker: 'Pescadora Hana',
                npcId: 'ranger',
                mood: 'normal',
                text: 'Mestre Pescadora Beti! A Boia Dourada combina direitinho com seus laços rosas.',
              },
            ]);
          } else {
            const list = missingFish.map((f) => `${f.emoji} ${f.name}`).join(', ');
            openDialogue([
              {
                speaker: 'Pescadora Hana',
                npcId: 'ranger',
                mood: 'normal',
                text: `Faltam ${missingFish.length} espécie(s) no seu diário do Lago Sereno: ${list}. Vá até a ponta do píer e aperte [Espaço]!`,
              },
            ]);
          }
          return;
        }

        // 5.4 Cavaleiro da Entrada — Escudo de Coragem & Relatório da Vila
        if (npc.id === 'knight') {
          s.knightShieldTimer = 25;
          soundEngine.playTone(310, 'triangle', 0.16, 0.13, 460);
          spawnBurst(s.player.x, s.player.y - 16, '#fbbf24', 18);
          showTimedBanner('🛡️ Coragem do Cavaleiro ativa! (25s)');
          if (firstTalk) {
            openDialogue(npc.lines, () => syncSnapshot());
          } else {
            const unvisitedNevoa = HOUSES.filter((h) => h.village === 'nevoa' && !s.visitedHouses.has(h.id));
            openDialogue([
              {
                speaker: 'Cavaleiro da Entrada',
                npcId: 'knight',
                mood: 'normal',
                text:
                  unvisitedNevoa.length > 0
                    ? `Tome a bênção do meu escudo! Você ainda não entrou em ${unvisitedNevoa.length} casa(s) da Vila da Névoa (como ${unvisitedNevoa[0].shortName}).`
                    : 'Você já explorou todas as casas da Vila da Névoa! Mantenha meu escudo de coragem firme ao subir para o Arco do Norte!',
              },
              {
                speaker: 'Beti',
                mood: 'determined',
                text: 'Hmph! Com ou sem escudo, nada nessa vila me assusta... muito!',
              },
            ]);
          }
          return;
        }

        // 5.5 Aldeão da Tocha — Reacende e amplia a Lanterna da Beti
        if (npc.id === 'torchVillager') {
          s.lanternBoostTimer = 25;
          soundEngine.playTone(440, 'sine', 0.18, 0.12, 660);
          spawnBurst(simNpc.x, simNpc.y - 22, '#fb923c', 16);
          spawnBurst(s.player.x, s.player.y - 14, '#fde047', 16);
          showTimedBanner('🔥 O Aldeão avivou sua lanterna! (+32% luz por 25s)');
          if (firstTalk) {
            openDialogue(npc.lines, () => syncSnapshot());
          } else {
            openDialogue([
              {
                speaker: 'Aldeão da Tocha',
                npcId: 'torchVillager',
                mood: 'normal',
                text: 'Toma uma faísca da minha tocha na sua lanterna, garotinha! Assim você enxerga bem longe nessa névoa escura!',
              },
            ]);
          }
          return;
        }

        // 5.6 Mago do Casarão — Visão Arcana das Relíquias
        if (npc.id === 'wizard') {
          soundEngine.playChime();
          spawnBurst(simNpc.x, simNpc.y - 26, '#a78bfa', 22);
          if (firstTalk) {
            openDialogue(npc.lines, () => syncSnapshot());
          } else {
            const missingRelics: string[] = [];
            if (!s.inventory.papel) missingRelics.push('Papel de 3000 Anos (Casa 1)');
            if (!s.inventory.sino) missingRelics.push('Sino Antigo (Loja do Toldo)');
            if (!s.inventory.graveto) missingRelics.push('Graveto Encantado (Forja do Poço)');

            openDialogue([
              {
                speaker: 'Mago do Casarão',
                npcId: 'wizard',
                mood: 'normal',
                text:
                  missingRelics.length > 0
                    ? `Pela minha Visão Arcana, você ainda busca: ${missingRelics.join(' · ')}.`
                    : 'Todas as três relíquias brilham com você! Suba até o Altar sob o Arco do Norte — e prepare-se para correr ao arbusto!',
              },
            ]);
          }
          return;
        }

        // 5.7 Sábio da Loja — Eco Cristalino & Memória das Casas
        if (npc.id === 'elder') {
          soundEngine.playTone(880, 'sine', 0.28, 0.1, 1046);
          spawnBurst(simNpc.x, simNpc.y - 20, '#e2e8f0', 16);
          if (firstTalk) {
            openDialogue(npc.lines, () => syncSnapshot());
          } else {
            openDialogue([
              {
                speaker: 'Sábio da Loja',
                npcId: 'elder',
                mood: 'normal',
                text: `Ouço seus passos nas tábuas antigas... você já investigou ${s.visitedHouses.size} de ${HOUSES.length} construções das duas vilas. Cada porta guarda uma pista!`,
              },
            ]);
          }
          return;
        }

        // 5.8 Goblin do Beco — Camuflagem de Folhas & Treino de Furtividade
        if (npc.id === 'goblin') {
          s.goblinCamoTimer = 10;
          soundEngine.playTone(620, 'triangle', 0.14, 0.12, 920);
          spawnBurst(simNpc.x, simNpc.y - 12, '#4ade80', 18);
          let goblinCompletedStealth = false;
          if (s.monsterPhase === 'patrolling') {
            s.stealthProgress = Math.min(100, s.stealthProgress + 12);
            goblinCompletedStealth = s.stealthProgress >= 100;
            showTimedBanner('🍃 Camuflagem de Goblin! (+12% furtividade)');
            syncSnapshot();
          } else {
            showTimedBanner('🍃 Camuflagem de Goblin ativa! (10s)');
          }
          const afterGoblinDialogue = () => {
            if (goblinCompletedStealth) {
              completeMonsterRetreat();
            } else {
              syncSnapshot();
            }
          };
          if (firstTalk) {
            openDialogue(npc.lines, afterGoblinDialogue);
          } else {
            openDialogue(
              [
                {
                  speaker: 'Goblin do Beco',
                  npcId: 'goblin',
                  mood: 'normal',
                  text: 'Hehe, joguei umas folhas mágicas nos seus laços! Agora o monstro do arco tem bem mais dificuldade de te notar!',
                },
              ],
              afterGoblinDialogue
            );
          }
          return;
        }

        // 5.9 Guardiã da Ponte — Boas-vindas a Vila Pelicano
        if (npc.id === 'warrior') {
          soundEngine.playTone(392, 'triangle', 0.18, 0.11, 523);
          spawnBurst(simNpc.x, simNpc.y - 20, '#f9a8d4', 22);
          if (firstTalk) {
            openDialogue(npc.lines, () => syncSnapshot());
          } else {
            const hasHammer = s.sideQuests.dwarf_hammer === 'has_hammer' || s.sideQuests.dwarf_hammer === 'done';
            openDialogue([
              {
                speaker: 'Guardiã da Ponte',
                npcId: 'warrior',
                mood: 'normal',
                text: hasHammer
                  ? 'Adoro ver as borboletas dançando na Praça Pelicano! Visite o Saloon, o Museu e o Lago Sereno quando quiser.'
                  : 'Dica da ponte: siga a trilha nordeste até o Pavilhão do Chá — alguém viu um martelo dourado caído entre as árvores!',
              },
            ]);
          }
          return;
        }

        // 5.10 Pierre do Armazém — Feira do Armazém Quest
        if (npc.id === 'pierre') {
          if (s.sideQuests.pierre_crops === 'locked') {
            s.sideQuests.pierre_crops = s.collectedCrops.size >= 3 ? 'ready' : 'active';
          }
          if (s.collectedCrops.size >= 3 && s.sideQuests.pierre_crops !== 'done') {
            s.sideQuests.pierre_crops = 'done';
            soundEngine.playQuestComplete();
            spawnBurst(simNpc.x, simNpc.y - 18, '#4ade80', 24);
            spawnBurst(s.player.x, s.player.y - 14, '#fde047', 18);
            openDialogue(
              [
                {
                  speaker: 'Pierre do Armazém',
                  npcId: 'pierre',
                  mood: 'normal',
                  text: 'Que colheita fresquinha! Nabo Dourado, Morango Silvestre e Chirívia! Nossa barraca na praça vai ser um sucesso!',
                },
                {
                  speaker: 'Pierre do Armazém',
                  npcId: 'pierre',
                  mood: 'normal',
                  text: 'Como prometido, aqui estão as Botas de Campo (+18% de velocidade permanente para suas caminhadas)!',
                },
              ],
              () => syncSnapshot()
            );
            return;
          }
          if (s.sideQuests.pierre_crops === 'done') {
            soundEngine.playPop();
            openDialogue([
              {
                speaker: 'Pierre do Armazém',
                npcId: 'pierre',
                mood: 'normal',
                text: 'Sementes de qualidade não faltam no meu armazém! Aproveite bem suas Botas de Campo, Beti!',
              },
            ]);
            return;
          }
          soundEngine.playPop();
          spawnBurst(simNpc.x, simNpc.y - 18, '#86efac', 14);
          if (firstTalk) {
            openDialogue(npc.lines, () => syncSnapshot());
          } else {
            openDialogue(
              [
                {
                  speaker: 'Pierre do Armazém',
                  npcId: 'pierre',
                  mood: 'normal',
                  text: `Você já colheu ${s.collectedCrops.size} de 3 frutos nos canteiros da Vila Pelicano (Parque/Centro, aqui perto do Armazém e na Rua do Salgueiro).`,
                },
              ],
              () => syncSnapshot()
            );
          }
          return;
        }

        // 5.11 Prefeito Lewis — O Segredo do Prefeito Quest
        if (npc.id === 'mayor') {
          if (s.sideQuests.lewis_shorts === 'locked') {
            s.sideQuests.lewis_shorts = s.hasLewisShorts ? 'has_shorts' : 'active';
          }
          if (s.hasLewisShorts && s.sideQuests.lewis_shorts !== 'done') {
            s.sideQuests.lewis_shorts = 'done';
            soundEngine.playQuestComplete();
            spawnBurst(simNpc.x, simNpc.y - 18, '#c084fc', 24);
            openDialogue(
              [
                {
                  speaker: 'Prefeito Lewis',
                  npcId: 'mayor',
                  mood: 'scared',
                  text: 'SHHH!! Você realmente encontrou meu calção roxo atrás do Trailer da Pam?! R-rápido, me dê isso antes que alguém veja!',
                },
                {
                  speaker: 'Beti',
                  mood: 'playful',
                  text: 'Hihihi, não se preocupe, senhor Prefeito... meu segredo custa só uma medalha brilhante!',
                },
                {
                  speaker: 'Prefeito Lewis',
                  npcId: 'mayor',
                  mood: 'normal',
                  text: 'Aqui está a Medalha Dourada de Vila Pelicano! E... obrigada pela discrição, jovem!',
                },
              ],
              () => syncSnapshot()
            );
            return;
          }
          if (s.sideQuests.lewis_shorts === 'done') {
            soundEngine.playChime();
            openDialogue([
              {
                speaker: 'Prefeito Lewis',
                npcId: 'mayor',
                mood: 'normal',
                text: 'Ahem! Um excelente dia para um passeio pela nossa Praça da Fonte, não é mesmo?',
              },
            ]);
            return;
          }
          soundEngine.playPop();
          if (firstTalk) {
            openDialogue(npc.lines, () => syncSnapshot());
          } else {
            openDialogue(
              [
                {
                  speaker: 'Prefeito Lewis',
                  npcId: 'mayor',
                  mood: 'scared',
                  text: 'Por favor, olhe com discrição perto dos arbustos entre o Trailer da Pam e o rio leste... meu calção roxo precisa voltar pra mim!',
                },
              ],
              () => syncSnapshot()
            );
          }
          return;
        }

        // 5.12 Ferreiro Clint — Minérios para a Bigorna Quest
        if (npc.id === 'clint') {
          if (s.sideQuests.clint_ore === 'locked') {
            s.sideQuests.clint_ore = s.collectedOres.size >= 3 ? 'ready' : 'active';
          }
          if (s.collectedOres.size >= 3 && s.sideQuests.clint_ore !== 'done') {
            s.sideQuests.clint_ore = 'done';
            soundEngine.playQuestComplete();
            spawnBurst(simNpc.x, simNpc.y - 18, '#fb923c', 26);
            spawnBurst(s.player.x, s.player.y - 14, '#fde047', 18);
            openDialogue(
              [
                {
                  speaker: 'Ferreiro Clint',
                  npcId: 'clint',
                  mood: 'normal',
                  text: 'Uau... Ametista da Névoa, Cobre do Pomar e Minério de Ferro! Isso sim é material de primeira para a bigorna!',
                },
                {
                  speaker: 'Ferreiro Clint',
                  npcId: 'clint',
                  mood: 'normal',
                  text: 'Forjei este Talismã de Brasa pra você — ele amplia em 25% a chama da sua lanterna na névoa!',
                },
              ],
              () => syncSnapshot()
            );
            return;
          }
          if (s.sideQuests.clint_ore === 'done') {
            soundEngine.playTone(250, 'square', 0.12, 0.08, 370);
            openDialogue([
              {
                speaker: 'Ferreiro Clint',
                npcId: 'clint',
                mood: 'normal',
                text: 'A fornalha está tinindo! Com o Talismã de Brasa, nenhuma névoa te segura.',
              },
            ]);
            return;
          }
          soundEngine.playTone(210, 'square', 0.12, 0.08, 160);
          if (firstTalk) {
            openDialogue(npc.lines, () => syncSnapshot());
          } else {
            openDialogue(
              [
                {
                  speaker: 'Ferreiro Clint',
                  npcId: 'clint',
                  mood: 'normal',
                  text: `Ainda preciso de ${3 - s.collectedOres.size} minério(s) brilhante(s). Procure perto do Arco Norte, no Pomar Dourado e atrás da minha ferraria!`,
                },
              ],
              () => syncSnapshot()
            );
          }
          return;
        }

        // 5.13 Curador Gunther — Tesouros do Museu Quest
        if (npc.id === 'gunther') {
          if (s.sideQuests.gunther_museum === 'locked') {
            s.sideQuests.gunther_museum = s.hasAncientFossil ? 'has_fossil' : 'active';
          }
          const pelicanVisited = HOUSES.filter(
            (h) => h.village === 'brisa' && s.visitedHouses.has(h.id)
          ).length;

          if (s.hasAncientFossil && pelicanVisited >= 6 && s.sideQuests.gunther_museum !== 'done') {
            s.sideQuests.gunther_museum = 'done';
            soundEngine.playQuestComplete();
            spawnBurst(simNpc.x, simNpc.y - 20, '#f9a8d4', 28);
            spawnBurst(s.player.x, s.player.y - 16, '#7dd3fc', 20);
            openDialogue(
              [
                {
                  speaker: 'Curador Gunther',
                  npcId: 'gunther',
                  mood: 'normal',
                  text: `MAGNÍFICO! O Fóssil Antigo do Cemitério e os relatos de ${pelicanVisited} construções de Vila Pelicano! Nosso Museu voltou à vida!`,
                },
                {
                  speaker: 'Curador Gunther',
                  npcId: 'gunther',
                  mood: 'normal',
                  text: 'Aceite a Coroa de Cerejeira! Pétalas encantadas vão acompanhar cada passo seu pelas duas vilas!',
                },
              ],
              () => syncSnapshot()
            );
            return;
          }
          if (s.sideQuests.gunther_museum === 'done') {
            soundEngine.playChime();
            openDialogue([
              {
                speaker: 'Curador Gunther',
                npcId: 'gunther',
                mood: 'normal',
                text: 'O Fóssil Antigo brilha na vitrine central! Obrigado por restaurar a memória de Vila Pelicano.',
              },
            ]);
            return;
          }
          soundEngine.playChime();
          if (firstTalk) {
            openDialogue(npc.lines, () => syncSnapshot());
          } else {
            openDialogue(
              [
                {
                  speaker: 'Curador Gunther',
                  npcId: 'gunther',
                  mood: 'normal',
                  text: `Progresso do Museu: Fóssil do Cemitério (${s.hasAncientFossil ? 'Sim' : 'Não'}) · Casas de Vila Pelicano visitadas (${pelicanVisited}/6).`,
                },
              ],
              () => syncSnapshot()
            );
          }
          return;
        }

        // Generic fallback
        soundEngine.playPop();
        openDialogue(npc.lines, () => syncSnapshot());
        return;
      }
    }

    // 6. Gato da Pedra (Main hint + Cat Fish Side Quest)
    if (Math.hypot(px - CAT_ROCK.x, py - CAT_ROCK.y) < 95) {
      recordNpcConversation(socialLifeRef.current, 'cat');
      setSocialSnapshot(getSocialSnapshot(socialLifeRef.current));
      soundEngine.playPop();
      if (!s.metCat) {
        s.metCat = true;
      }
      const hasSnack = (s.caughtFish.peixinho || 0) > 0 || (s.caughtFish.carpa || 0) > 0;
      if (s.sideQuests.cat_fish !== 'done' && hasSnack) {
        s.sideQuests.cat_fish = 'done';
        soundEngine.playQuestComplete();
        spawnBurst(CAT_ROCK.x, CAT_ROCK.catY, '#fde047', 22);
        openDialogue(
          [
            {
              speaker: 'Gato da Pedra',
              mood: 'normal',
              text: 'Miau!! Isso é cheiro de peixe fresco do Lago Sereno?! Nhac... DELÍCIA! Toma meu Olhar Felino — você vai se esconder 35% mais rápido no arbusto!',
            },
            {
              speaker: 'Beti',
              mood: 'blush',
              text: 'Fofo... quer dizer, obrigada pela bênção, gato esquisito!',
            },
          ],
          () => syncSnapshot()
        );
        return;
      }

      openDialogue(
        [
          {
            speaker: 'Gato da Pedra',
            mood: 'normal',
            text:
              s.sideQuests.cat_fish === 'done'
                ? 'Miau~ Aquele peixinho tava ótimo! Lembre-se: Papel, Sino e Graveto vão no altar ao norte, e depois corra pro arbusto!'
                : 'O Papel, o Sino e o Graveto estão nas casas da Vila da Névoa. Aliás... se pescar um Peixinho ou Carpa em Vila Pelicano e trouxer pra mim, eu te ajudo!',
          },
        ],
        () => syncSnapshot()
      );
      return;
    }

    // 7. Cast Fishing Rod at Lago Sereno / Pier!
    if (isPointInFishingZone(px, py) && s.player.fishingPhase === 'idle') {
      s.player.facingLeft = px > LAGO_SERENO.cx;
      s.player.fishingPhase = 'waiting';
      s.player.fishingTimer = 1.2 + Math.random() * 1.5;
      s.player.squash = 1.18;
      soundEngine.playCast();
      if (splashTimerRef.current) window.clearTimeout(splashTimerRef.current);
      splashTimerRef.current = window.setTimeout(() => {
        if (simRef.current.player.fishingPhase === 'waiting' && !pausedRef.current) {
          soundEngine.playSplash();
        }
      }, 260);
      syncSnapshot();
      return;
    }

    // 8. Hiding Bush curiosity inspection (when not actively hiding from monster)
    if (
      s.monsterPhase !== 'patrolling' &&
      Math.hypot(px - HIDING_BUSH.x, py - HIDING_BUSH.y) < HIDING_BUSH.radius + 16
    ) {
      soundEngine.playPop();
      openDialogue([
        {
          speaker: 'Beti',
          mood: 'curious',
          text: 'Um arbusto gigante bem no beco esquerdo... Dá perfeitamente para alguém pequena como eu sumir aqui dentro!',
        },
        {
          speaker: 'Beti',
          mood: 'blush',
          text: 'Espera... o Kyo fez esse esconderijo pensando na minha altura?! Ei!! Eu nem sou tão baixinha assim!!',
        },
      ]);
      return;
    }

    // 9. Ambient World Props Inspection (wells, campfires, totems, tombstones, mailboxes, signs, benches...)
    const nearbyProp = findNearestInspectableProp(px, py, 66);
    if (nearbyProp) {
      soundEngine.playPop();
      const echoProgress = discoverVillageEcho(nearbyProp.id, s.discoveredVillageEchoes);
      if (echoProgress) {
        showTimedBanner(getVillageEchoBanner(echoProgress));
        if (echoProgress.complete) {
          spawnBurst(nearbyProp.x, nearbyProp.y - 14, '#f9a8d4', 20);
        }
        syncSnapshot();
      }
      const currentVillage: 'Vila da Névoa' | 'Vila Pelicano' =
        px >= RIVER.x2 - 20 ? 'Vila Pelicano' : 'Vila da Névoa';
      const relicCount =
        (s.inventory.papel ? 1 : 0) + (s.inventory.sino ? 1 : 0) + (s.inventory.graveto ? 1 : 0);
      openDialogue(getAmbientPropDialogue(nearbyProp, { village: currentVillage, relicCount }));
    }
  }, [finishTrailer, openDialogue, showTimedBanner, spawnBurst, syncSnapshot]);

  // Initialize procedural terrain, assets, weather, and trailer
  useEffect(() => {
    const s = simRef.current;

    s.terrainCanvas = buildVillageTerrainCanvas();

    loadBetiChibiSprite()
      .then((sprite) => {
        s.chibiSprite = sprite;
      })
      .catch(() => {});

    loadBetiPixelFrames()
      .then((frames) => {
        s.betiFrames = frames;
        s.chibiSprite = frames.down[0];
      })
      .catch(() => {});

    loadMonsterFrames()
      .then((frames) => {
        s.monsterFrames = frames;
      })
      .catch(() => {});

    loadEnvSprites()
      .then((env) => {
        s.envSprites = env;
        s.terrainCanvas = buildVillageTerrainCanvas(env);
      })
      .catch(() => {});

    loadInteriorSprites()
      .then((intSp) => {
        s.interiorSprites = intSp;
        refreshInteriorEntities();
      })
      .catch(() => {});

    loadCohesiveEffectsSprites()
      .then((fx) => {
        s.cohesiveEffects = fx;
      })
      .catch(() => {});

    loadNpcSprites()
      .then((sprites) => {
        s.npcSprites = sprites;
        const urls = {} as Record<NpcId, string>;
        (Object.keys(sprites) as NpcId[]).forEach((id) => {
          urls[id] = sprites[id].dataUrl || sprites[id].canvas.toDataURL('image/png');
        });
        setNpcSpriteUrls(urls);
      })
      .catch(() => {});

    s.fireflies = Array.from({ length: 130 }, (_, i) => {
      const brisa = i >= 55;
      return {
        x: brisa ? 2020 + Math.random() * 2600 : 120 + Math.random() * 1560,
        y: 260 + Math.random() * (WORLD_H - 360),
        phase: Math.random() * Math.PI * 2,
        speed: 0.5 + Math.random() * 0.9,
        brisa,
      };
    });

    const butterflyCols = ['#f472b6', '#fde047', '#38bdf8', '#c084fc'];
    s.petals = Array.from({ length: 54 }, (_, i) => ({
      x: 2040 + Math.random() * 2550,
      y: 260 + Math.random() * (WORLD_H - 420),
      vx: 14 + Math.random() * 18,
      vy: 8 + Math.random() * 12,
      phase: Math.random() * Math.PI * 2,
      color: i % 3 === 0 ? butterflyCols[i % butterflyCols.length] : '#fbcfe8',
      butterfly: i % 3 === 0,
    }));

    s.raindrops = Array.from({ length: 115 }, () => ({
      x: Math.random() * window.innerWidth,
      y: Math.random() * window.innerHeight,
      len: 10 + Math.random() * 12,
      speed: 520 + Math.random() * 260,
    }));

    soundEngine.startRain();
    soundEngine.setRainContext('outdoor_mist');
    soundEngine.startNostalgicMusic();
    soundEngine.setMusicEnvironment('mist', 0.25, false);
    syncSnapshot();

    return () => {
      if (bannerTimerRef.current) window.clearTimeout(bannerTimerRef.current);
      if (splashTimerRef.current) window.clearTimeout(splashTimerRef.current);
      if (uncannyTimerRef.current) window.clearTimeout(uncannyTimerRef.current);
      soundEngine.stopRain();
      soundEngine.stopCaveDrone();
      soundEngine.stopNostalgicMusic();
    };
  }, [refreshInteriorEntities, syncSnapshot]);

  // Input listeners
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (liveVoiceRef.current) {
        if (e.key === 'Escape') {
          setLiveVoiceCharacter(null);
        }
        return;
      }
      const k = e.key.toLowerCase();
      if (k === 'escape') {
        if (questsPanelRef.current) {
          setShowQuestsPanel(false);
          return;
        }
        if (!dialogueActiveRef.current && !boxModalRef.current && !reelingRef.current) {
          setPaused((prev) => !prev);
        }
        return;
      }

      if (k === 'q' && !e.repeat && !dialogueActiveRef.current && !boxModalRef.current && !reelingRef.current && !simRef.current.trailer.active) {
        setShowQuestsPanel((prev) => !prev);
        return;
      }

      if (k === 'p' && !e.repeat && !dialogueActiveRef.current && !boxModalRef.current && !reelingRef.current) {
        setPerspective25D((prev) => !prev);
        return;
      }

      if (
        dialogueActiveRef.current ||
        boxModalRef.current ||
        pausedRef.current ||
        questsPanelRef.current ||
        reelingRef.current
      ) {
        return;
      }

      if ((k === 'e' || k === ' ' || k === 'enter') && !e.repeat) {
        e.preventDefault();
        triggerInteract();
        return;
      }

      simRef.current.keys.add(k);
    };

    const onKeyUp = (e: KeyboardEvent) => {
      simRef.current.keys.delete(e.key.toLowerCase());
    };

    const onBlur = () => {
      simRef.current.keys.clear();
      simRef.current.joyVec = { x: 0, y: 0 };
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, [triggerInteract]);

  useEffect(() => {
    const coarse = window.matchMedia?.('(pointer: coarse)').matches;
    if (coarse) {
      setIsTouchDevice(true);
      return;
    }
    const onFirstTouch = () => setIsTouchDevice(true);
    window.addEventListener('touchstart', onFirstTouch, { once: true, passive: true });
    return () => window.removeEventListener('touchstart', onFirstTouch);
  }, []);

  // Main 60fps Loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
      if (lightCanvasRef.current) {
        lightCanvasRef.current.width = Math.max(1, Math.ceil(window.innerWidth * 0.5));
        lightCanvasRef.current.height = Math.max(1, Math.ceil(window.innerHeight * 0.5));
      }
    };
    resize();
    window.addEventListener('resize', resize);

    let rafId = 0;
    let lastTime = performance.now();
    let lastPrompt: string | null = null;
    let lastStealthShown = -1;
    let lastVillage: 'Vila da Névoa' | 'Vila Pelicano' = 'Vila da Névoa';
    let lastDustStep = 0;

    const drawBetiInterior = (
      x: number,
      y: number,
      facing: BetiFacing,
      walkTime: number,
      squash: number
    ) => {
      const s = simRef.current;
      const hop = s.player.isMoving ? Math.abs(Math.sin(walkTime * 11)) * 2.5 : Math.sin(s.tick * 3) * 0.8;
      ctx.save();
      ctx.translate(x, y);
      ctx.fillStyle = 'rgba(0,0,0,0.45)';
      ctx.beginPath();
      ctx.ellipse(0, 14, 14, 5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.scale(squash, 2 - squash);

      let frame: ProcessedSprite | null = s.chibiSprite;
      if (s.betiFrames) {
        const dirSet = s.betiFrames[facing] || s.betiFrames.down;
        if (s.player.isMoving) {
          if (dirSet.length >= 3) {
            const seq = [0, 1, 0, 2];
            frame = dirSet[seq[Math.floor(walkTime * 7.5) % 4]];
          } else {
            frame = dirSet[Math.floor(walkTime * 6.5) % dirSet.length];
          }
        } else {
          frame = dirSet[0];
        }
      }

      if (frame) {
        const drawH = 54;
        const drawW = (frame.width / frame.height) * drawH;
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(frame.canvas, Math.round(-drawW / 2), Math.round(-drawH + 14 - hop), Math.round(drawW), Math.round(drawH));
      } else {
        ctx.fillStyle = '#d92638';
        ctx.beginPath();
        ctx.arc(0, -12 - hop, 12, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    };

    const loop = (now: number) => {
      const rawDt = (now - lastTime) / 1000;
      lastTime = now;
      const dt = Math.min(rawDt, 0.05);
      const s = simRef.current;

      if (!pausedRef.current) {
        if (s.hitstop > 0) {
          s.hitstop = Math.max(0, s.hitstop - dt);
        } else {
          s.tick += dt;
          if (
            s.currentMap === 'forest' &&
            !s.trailer.active &&
            !dialogueActiveRef.current &&
            !boxModalRef.current &&
            !questsPanelRef.current &&
            !reelingRef.current &&
            !liveVoiceRef.current
          ) {
            if (advanceSocialClock(socialLifeRef.current, dt)) {
              setSocialSnapshot(getSocialSnapshot(socialLifeRef.current));
            }
          }

          if (s.shakeTime > 0) s.shakeTime = Math.max(0, s.shakeTime - dt);
          if (s.hitFlash > 0) s.hitFlash = Math.max(0, s.hitFlash - dt * 2.5);
          if (s.monster.caughtCooldown > 0) s.monster.caughtCooldown -= dt;
          if (s.lanternBoostTimer > 0) s.lanternBoostTimer = Math.max(0, s.lanternBoostTimer - dt);
          if (s.knightShieldTimer > 0) s.knightShieldTimer = Math.max(0, s.knightShieldTimer - dt);
          if (s.goblinCamoTimer > 0) s.goblinCamoTimer = Math.max(0, s.goblinCamoTimer - dt);

          s.nextLightning -= dt;
          if (s.nextLightning <= 0 && s.currentMap === 'forest' && s.player.x < RIVER.x1) {
            s.lightningAlpha = 0.36;
            s.nextLightning = 15 + Math.random() * 14;
            soundEngine.playThunder();
            if (!s.trailer.active && !dialogueActiveRef.current && s.betiBubble.cooldown <= 2) {
              const line = pickRandomQuip(BETI_LIGHTNING_QUIPS, s.betiBubble.lastQuip);
              s.betiBubble.text = line;
              s.betiBubble.lastQuip = line;
              s.betiBubble.moodLabel = 'Assustada';
              s.betiBubble.timer = 4.4;
              s.betiBubble.cooldown = 12;
              s.betiBubble.scale = 0.8;
            }
          }
          if (s.lightningAlpha > 0) {
            s.lightningAlpha = Math.max(0, s.lightningAlpha - dt * 1.4);
          }

          // Chimney smoke emitter (capped for smooth performance)
          s.smokeAccum += dt;
          if (s.smokeAccum > 0.34 && s.currentMap === 'forest' && s.chimneySmoke.length < 85) {
            s.smokeAccum = 0;
            for (const h of HOUSES) {
              if (!h.hasChimney) continue;
              if (s.chimneySmoke.length >= 85) break;
              s.chimneySmoke.push({
                x: h.x + h.w - 31 + (Math.random() - 0.5) * 6,
                y: h.y - 22,
                vx: 6 + Math.random() * 8,
                vy: -22 - Math.random() * 12,
                life: 2.2,
                maxLife: 2.2,
                r: 5 + Math.random() * 4,
              });
            }
          }
          for (let i = s.chimneySmoke.length - 1; i >= 0; i--) {
            const sm = s.chimneySmoke[i];
            sm.x += sm.vx * dt;
            sm.y += sm.vy * dt;
            sm.r += dt * 4;
            sm.life -= dt;
            if (sm.life <= 0) s.chimneySmoke.splice(i, 1);
          }

          s.player.squash += (1 - s.player.squash) * Math.min(1, dt * 12);

          // Trailer Cutscene camera choreography
          if (s.trailer.active) {
            const shot = TRAILER_SHOTS[s.trailer.shotIdx];
            s.trailer.shotElapsed += dt;
            const t = Math.min(1, s.trailer.shotElapsed / shot.duration);
            const ease = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
            const focusX = shot.fromX + (shot.toX - shot.fromX) * ease;
            const focusY = shot.fromY + (shot.toY - shot.fromY) * ease;
            s.camera.x = Math.max(0, Math.min(WORLD_W - canvas.width, focusX - canvas.width / 2));
            s.camera.y = Math.max(0, Math.min(WORLD_H - canvas.height, focusY - canvas.height / 2));

            if (s.trailer.shotElapsed >= shot.duration) {
              if (s.trailer.shotIdx + 1 < TRAILER_SHOTS.length) {
                s.trailer.shotIdx += 1;
                s.trailer.shotElapsed = 0;
                setTrailerCaption(TRAILER_SHOTS[s.trailer.shotIdx].caption);
              } else {
                finishTrailer();
              }
            }
          } else {
            const modalOpen =
              dialogueActiveRef.current ||
              boxModalRef.current ||
              questsPanelRef.current ||
              reelingRef.current ||
              liveVoiceRef.current;

            // Fishing waiting -> biting timer (pauses cleanly when modals/menus are open)
            if (!modalOpen) {
              if (s.player.fishingPhase === 'waiting') {
                s.player.fishingTimer -= dt;
                if (s.player.fishingTimer <= 0) {
                  s.player.fishingPhase = 'biting';
                  s.player.fishingTimer = 1.9;
                  soundEngine.playBite();
                  syncSnapshot();
                }
              } else if (s.player.fishingPhase === 'biting') {
                s.player.fishingTimer -= dt;
                if (s.player.fishingTimer <= 0) {
                  s.player.fishingPhase = 'idle';
                  soundEngine.playEscape();
                  showTimedBanner('O peixe escapou antes de puxar!');
                  syncSnapshot();
                }
              }
            }

            // Player movement
            let mx = 0;
            let my = 0;
            const canMove =
              !dialogueActiveRef.current &&
              !boxModalRef.current &&
              !questsPanelRef.current &&
              !reelingRef.current &&
              !liveVoiceRef.current;

            if (canMove) {
              if (s.keys.has('w') || s.keys.has('arrowup')) my -= 1;
              if (s.keys.has('s') || s.keys.has('arrowdown')) my += 1;
              if (s.keys.has('a') || s.keys.has('arrowleft')) mx -= 1;
              if (s.keys.has('d') || s.keys.has('arrowright')) mx += 1;

              if (Math.abs(s.joyVec.x) > 0.1 || Math.abs(s.joyVec.y) > 0.1) {
                mx = s.joyVec.x;
                my = s.joyVec.y;
              }
            }

            const mag = Math.hypot(mx, my);
            if (mag > 0.01) {
              // Moving cancels idle fishing cast cleanly
              if (s.player.fishingPhase === 'waiting' || s.player.fishingPhase === 'biting') {
                s.player.fishingPhase = 'idle';
                syncSnapshot();
              }

              const isSprinting = s.keys.has('shift');
              const breezeBoost =
                (s.sideQuests.witch_lotus === 'done' ? 1.25 : 1.0) *
                (s.sideQuests.pierre_crops === 'done' ? 1.18 : 1.0);
              const spd = s.player.speed * (isSprinting ? 1.42 : 1.0) * breezeBoost;

              const nx = mx / Math.max(1, mag);
              const ny = my / Math.max(1, mag);
              if (Math.abs(ny) >= Math.abs(nx)) {
                s.player.facing = ny < 0 ? 'up' : 'down';
              } else {
                s.player.facing = nx < 0 ? 'left' : 'right';
              }
              if (nx < -0.1) s.player.facingLeft = true;
              if (nx > 0.1) s.player.facingLeft = false;
              s.player.isMoving = true;
              s.player.walkTime += dt * (isSprinting ? 1.35 : 1.0);
              s.player.stepAccum += dt * (isSprinting ? 1.35 : 1.0);

              if (s.player.stepAccum > 0.34) {
                s.player.stepAccum = 0;
                const surf =
                  s.currentMap === 'interior' || isPointOnBridge(s.player.x, s.player.y)
                    ? 'wood'
                    : s.player.x < RIVER.x1 && Math.abs(s.player.x - 870) > 130
                    ? 'mud'
                    : 'stone';
                soundEngine.playStep(surf);
              }

              if (s.currentMap === 'forest') {
                const stepX = nx * spd * dt;
                const stepY = ny * spd * dt;
                const tryX = s.player.x + stepX;
                if (!isBlockedInWorld(tryX, s.player.y)) {
                  s.player.x = tryX;
                } else if (Math.abs(ny) < 0.25 && Math.abs(stepX) > 0.1) {
                  // Smooth corner-slide assist past tree trunks and cabin walls
                  for (const nudge of [-5, 5]) {
                    if (!isBlockedInWorld(tryX, s.player.y + nudge)) {
                      s.player.x = tryX;
                      s.player.y += nudge * 0.55;
                      break;
                    }
                  }
                }
                const tryY = s.player.y + stepY;
                if (!isBlockedInWorld(s.player.x, tryY)) {
                  s.player.y = tryY;
                } else if (Math.abs(nx) < 0.25 && Math.abs(stepY) > 0.1) {
                  for (const nudge of [-5, 5]) {
                    if (!isBlockedInWorld(s.player.x + nudge, tryY)) {
                      s.player.y = tryY;
                      s.player.x += nudge * 0.55;
                      break;
                    }
                  }
                }

                // Wet mud footprints & subtle dust puffs (capped)
                if (s.tick - lastDustStep > (isSprinting ? 0.12 : 0.19)) {
                  lastDustStep = s.tick;
                  if (s.footprints.length < 40) {
                    s.footprints.push({
                      x: s.player.x + (Math.random() - 0.5) * 6,
                      y: s.player.y + 13,
                      life: 3.4,
                      maxLife: 3.4,
                    });
                  }
                  if (s.dustPuffs.length < 40) {
                    s.dustPuffs.push({
                      x: s.player.x + (Math.random() - 0.5) * 10,
                      y: s.player.y + 12,
                      vx: -nx * 16 + (Math.random() - 0.5) * 10,
                      vy: -7 - Math.random() * 9,
                      life: 0.35,
                      maxLife: 0.35,
                      size: 2.8 + Math.random() * 2,
                    });
                  }
                }
              } else {
                const intEntities = s.interiorEntities;
                const stepX = nx * 220 * dt;
                const stepY = ny * 220 * dt;
                const tryX = s.interiorPlayer.x + stepX;
                if (!isBlockedInInterior(tryX, s.interiorPlayer.y, intEntities)) {
                  s.interiorPlayer.x = tryX;
                } else if (Math.abs(ny) < 0.25 && Math.abs(stepX) > 0.1) {
                  for (const nudge of [-5, 5]) {
                    if (!isBlockedInInterior(tryX, s.interiorPlayer.y + nudge, intEntities)) {
                      s.interiorPlayer.x = tryX;
                      s.interiorPlayer.y += nudge * 0.55;
                      break;
                    }
                  }
                }
                const tryY = s.interiorPlayer.y + stepY;
                if (!isBlockedInInterior(s.interiorPlayer.x, tryY, intEntities)) {
                  s.interiorPlayer.y = tryY;
                } else if (Math.abs(nx) < 0.25 && Math.abs(stepY) > 0.1) {
                  for (const nudge of [-5, 5]) {
                    if (!isBlockedInInterior(s.interiorPlayer.x + nudge, tryY, intEntities)) {
                      s.interiorPlayer.y = tryY;
                      s.interiorPlayer.x += nudge * 0.55;
                      break;
                    }
                  }
                }
              }
            } else {
              s.player.isMoving = false;
              s.player.walkTime = 0;
            }
          }

          // Update mud footprints & dust puffs
          for (let i = s.footprints.length - 1; i >= 0; i--) {
            s.footprints[i].life -= dt;
            if (s.footprints[i].life <= 0) s.footprints.splice(i, 1);
          }
          for (let i = s.dustPuffs.length - 1; i >= 0; i--) {
            const d = s.dustPuffs[i];
            d.x += d.vx * dt;
            d.y += d.vy * dt;
            d.life -= dt;
            if (d.life <= 0) s.dustPuffs.splice(i, 1);
          }

          // Dynamic Environmental Suspense Music & Atmospheric Soundscape
          if (s.currentMap === 'interior' && s.activeHouse && !s.trailer.active) {
            const eerie = s.activeHouse.theme === 'mirrors' || s.activeHouse.theme === 'library';
            soundEngine.setMusicEnvironment('interior', eerie ? 0.58 : 0.22, false);
          } else if (s.currentMap === 'forest' && !s.trailer.active) {
            const caveProx =
              s.player.x < RIVER.x1
                ? Math.max(0, Math.min(1, (880 - s.player.y) / 480))
                : 0;
            const targetRainCtx =
              caveProx > 0.55
                ? 'cave'
                : s.player.x >= RIVER.x2
                ? 'pelican'
                : 'outdoor_mist';
            soundEngine.setRainContext(targetRainCtx);
            soundEngine.setCaveDrone(
              Math.max(caveProx * 0.85, s.monsterPhase === 'patrolling' ? 0.95 : 0)
            );

            const relicTotal =
              (s.inventory.papel ? 1 : 0) +
              (s.inventory.sino ? 1 : 0) +
              (s.inventory.graveto ? 1 : 0);

            let musicZone: MusicZone = s.player.x >= RIVER.x2 - 20 ? 'pelican' : 'mist';
            let musicTension = musicZone === 'pelican' ? 0.14 : 0.24 + relicTotal * 0.08;
            let musicMuffled = false;

            if (s.monsterPhase === 'emerging' || s.monsterPhase === 'patrolling') {
              const distMonster = Math.hypot(s.player.x - s.monster.x, s.player.y - s.monster.y);
              musicZone = 'chase';
              musicTension = Math.max(0.45, Math.min(1, 1.1 - distMonster / 420));
              musicMuffled = s.player.hiddenInBush;
            } else if (s.watcher.active) {
              musicZone = 'watcher';
              musicTension = 0.72;
            } else if (caveProx > 0.32) {
              musicZone = 'cave';
              musicTension = caveProx;
            }

            soundEngine.setMusicEnvironment(musicZone, musicTension, musicMuffled);

            if (caveProx > 0.35) {
              s.caveDripTimer -= dt;
              if (s.caveDripTimer <= 0) {
                s.caveDripTimer = 2.4 + Math.random() * 3.8;
                soundEngine.playDistantDrip();
              }
            }

            if (s.monsterPhase === 'patrolling' || caveProx > 0.78) {
              s.nextHeartbeat -= dt;
              if (s.nextHeartbeat <= 0) {
                s.nextHeartbeat = s.monsterPhase === 'patrolling' ? (s.player.hiddenInBush ? 1.55 : 0.95) : 1.9;
                soundEngine.playHeartbeat(s.monsterPhase === 'patrolling' ? 1.1 : 0.65);
              }
            }

            // Distant Watcher silhouette spawning at the dark edge of lantern reach
            const hasTensionTrigger =
              s.inventory.papel ||
              s.inventory.sino ||
              s.inventory.graveto ||
              s.visitedHouses.size >= 2;
            const inWatchZone =
              s.player.x < RIVER.x1 - 120 ||
              (s.player.x > 2700 && s.player.x < 3220 && s.player.y > 1760 && s.player.y < 2120);

            if (s.watcher.active) {
              s.watcher.life -= dt;
              const distW = Math.hypot(s.player.x - s.watcher.x, s.player.y - s.watcher.y);
              if (distW < 215 || s.watcher.life <= 0) {
                s.watcher.alpha = Math.max(0, s.watcher.alpha - dt * 3.4);
                if (s.watcher.alpha <= 0.01) {
                  s.watcher.active = false;
                  s.watcher.cooldown = 20 + Math.random() * 16;
                }
              } else {
                s.watcher.alpha = Math.min(0.88, s.watcher.alpha + dt * 1.4);
              }
            } else if (hasTensionTrigger && inWatchZone && s.monsterPhase === 'idle' && !dialogueActiveRef.current) {
              s.watcher.cooldown -= dt;
              if (s.watcher.cooldown <= 0) {
                const ang = Math.random() * Math.PI * 2;
                const dist = 285 + Math.random() * 55;
                const wx = Math.max(120, Math.min(WORLD_W - 120, s.player.x + Math.cos(ang) * dist));
                const wy = Math.max(330, Math.min(WORLD_H - 120, s.player.y + Math.sin(ang) * dist));
                s.watcher.active = true;
                s.watcher.x = wx;
                s.watcher.y = wy;
                s.watcher.alpha = 0.05;
                s.watcher.life = 5.5;
                if (!s.watcher.noticedOnce) {
                  s.watcher.noticedOnce = true;
                  soundEngine.playUncannySting();
                  showTimedBanner('Algo observou à distância e recuou para a névoa...');
                }
              }
            }

            const currV: 'Vila da Névoa' | 'Vila Pelicano' =
              s.player.x >= RIVER.x2 - 20 ? 'Vila Pelicano' : 'Vila da Névoa';
            if (currV !== lastVillage) {
              lastVillage = currV;
              syncSnapshot();
              showTimedBanner(`Chegou em ${currV}!`);
            }

            // First-time encounter with Talking Cat near South Plaza
            if (!s.metCat && Math.hypot(s.player.x - CAT_ROCK.x, s.player.y - CAT_ROCK.y) < 125) {
              s.metCat = true;
              recordNpcConversation(socialLifeRef.current, 'cat');
              soundEngine.playHeartbeat();
              openDialogue(
                [
                  { speaker: '???', mood: 'scared', text: 'Ps...... oi, garotinha.' },
                  {
                    speaker: 'Beti',
                    mood: 'scared',
                    text: 'AAAH!! UM GATO FALANDO EM CIMA DA PEDRA?! Meu coração quase saiu pela boca!!',
                  },
                  {
                    speaker: 'Gato da Pedra',
                    mood: 'normal',
                    text: 'Calma, baixinha... Há 6 casas na Vila da Névoa, mas só 3 guardam o Papel, o Sino e o Graveto para abrir o Arco do Norte.',
                  },
                  {
                    speaker: 'Gato da Pedra',
                    mood: 'normal',
                    text: 'E se atravessar a ponte ao leste até a Vila Pelicano e pescar um Peixinho fresco no Lago Sereno pra mim, eu te dou uma bênção felina!',
                  },
                ],
                () => syncSnapshot()
              );
            }

            s.player.hiddenInBush =
              Math.hypot(s.player.x - HIDING_BUSH.x, s.player.y - HIDING_BUSH.y) <=
              HIDING_BUSH.radius + 10;

            if (s.monsterPhase === 'patrolling' && !dialogueActiveRef.current) {
              s.monster.patrolAngle += dt * 1.15;
              s.monster.x = CAVE.x + Math.sin(s.monster.patrolAngle) * 140;
              s.monster.y = CAVE.y + 85 + Math.cos(s.monster.patrolAngle * 0.7) * 32;

              if (s.player.hiddenInBush) {
                const stealthRate =
                  (s.sideQuests.cat_fish === 'done' ? 25.0 : 18.5) *
                  (s.goblinCamoTimer > 0 ? 1.25 : 1.0);
                s.stealthProgress = Math.min(100, s.stealthProgress + dt * stealthRate);
                if (
                  Math.floor(s.stealthProgress) !== lastStealthShown &&
                  Math.floor(s.stealthProgress) % 10 === 0
                ) {
                  lastStealthShown = Math.floor(s.stealthProgress);
                  if (lastStealthShown > 0 && lastStealthShown < 100) {
                    soundEngine.playHeartbeat();
                  }
                  syncSnapshot();
                }

                if (s.stealthProgress >= 100) {
                  completeMonsterRetreat();
                }
              } else {
                const distToMonster = Math.hypot(s.player.x - s.monster.x, s.player.y - s.monster.y);
                const catchRadius = s.knightShieldTimer > 0 ? 115 : 145;
                if (distToMonster < catchRadius && s.monster.caughtCooldown <= 0) {
                  s.monster.caughtCooldown = 2.0;
                  s.hitstop = 0.06;
                  s.hitFlash = 0.75;
                  s.shakeTime = 0.45;
                  s.shakeIntensity = 8;
                  soundEngine.playAlert();
                  s.player.x = HIDING_BUSH.x;
                  s.player.y = HIDING_BUSH.y + 8;
                  openDialogue([
                    {
                      speaker: 'Beti',
                      mood: 'scared',
                      text: 'AAAH! Ela quase me pegou!! Preciso ficar escondida dentro do arbusto do beco até ela ir embora!',
                    },
                  ]);
                }
              }
            }

            // Deterministic daily routines: plan once per destination and recover if movement stalls.
            for (const npc of NPCS) {
              const simNpc = s.npcSim[npc.id];
              const routine = getNpcRoutine(npc.id, socialLifeRef.current.day, socialLifeRef.current.phase);
              const distanceToGoal = Math.hypot(routine.destination.x - simNpc.x, routine.destination.y - simNpc.y);
              simNpc.retrySeconds = Math.max(0, simNpc.retrySeconds - dt);
              const planRoute = () => {
                const path = findNpcPath({ x: simNpc.x, y: simNpc.y }, routine.destination);
                simNpc.routeId = routine.id;
                simNpc.routePoints = path || [];
                simNpc.routeIndex = 0;
                simNpc.stuckSeconds = 0;
                simNpc.retrySeconds = path ? 0 : 4;
              };
              if (
                simNpc.routeId !== routine.id ||
                (simNpc.routeIndex >= simNpc.routePoints.length && distanceToGoal > 12 && simNpc.retrySeconds <= 0)
              ) {
                planRoute();
              }
              const distToPlayer = Math.hypot(s.player.x - simNpc.x, s.player.y - simNpc.y);
              if (distToPlayer < 88 || dialogueActiveRef.current) {
                simNpc.animState = 'idle';
                if (distToPlayer < 120) {
                  simNpc.facingLeft = s.player.x < simNpc.x;
                }
              } else {
                const target = simNpc.routePoints[simNpc.routeIndex];
                if (!target) {
                  simNpc.animState = 'idle';
                } else {
                  const dx = target.x - simNpc.x;
                  const dy = target.y - simNpc.y;
                  const distance = Math.hypot(dx, dy);
                  if (distance <= 5) {
                    simNpc.x = target.x;
                    simNpc.y = target.y;
                    simNpc.routeIndex += 1;
                  } else {
                    const step = Math.min(distance, 46 * dt);
                    const nextX = simNpc.x + (dx / distance) * step;
                    const nextY = simNpc.y + (dy / distance) * step;
                    if (!isBlockedInWorld(nextX, nextY)) {
                      simNpc.x = nextX;
                      simNpc.y = nextY;
                    } else if (!isBlockedInWorld(nextX, simNpc.y)) {
                      simNpc.x = nextX;
                    } else if (!isBlockedInWorld(simNpc.x, nextY)) {
                      simNpc.y = nextY;
                    }
                    if (Math.abs(dx) > 1.5) simNpc.facingLeft = dx < 0;
                  }
                  const moved = Math.hypot(simNpc.x - simNpc.lastX, simNpc.y - simNpc.lastY);
                  if (moved < 0.35 && distanceToGoal > 12) simNpc.stuckSeconds += dt;
                  else simNpc.stuckSeconds = 0;
                  simNpc.lastX = simNpc.x;
                  simNpc.lastY = simNpc.y;
                  if (simNpc.stuckSeconds >= 1.25 && simNpc.retrySeconds <= 0) {
                    planRoute();
                    simNpc.retrySeconds = 1.5;
                  }
                  simNpc.animState = simNpc.routeIndex < simNpc.routePoints.length ? 'walk' : 'idle';
                }
              }
            }

            // Proximity Speech Bubbles
            const hideBubbles =
              dialogueActiveRef.current ||
              boxModalRef.current ||
              questsPanelRef.current ||
              reelingRef.current;

            for (const npc of NPCS) {
              const simNpc = s.npcSim[npc.id];
              if (!s.npcBubbles[npc.id]) {
                s.npcBubbles[npc.id] = {
                  inRange: false,
                  alpha: 0,
                  scale: 0.85,
                  quipIndex: 0,
                  lingerTimer: 0,
                  talkCount: 0,
                };
              }
              const b = s.npcBubbles[npc.id];
              const inRange = !hideBubbles && Math.hypot(s.player.x - simNpc.x, s.player.y - simNpc.y) < 155;
              if (inRange && !b.inRange) {
                b.quipIndex = (b.quipIndex + 1) % npc.proximityQuips.length;
                b.lingerTimer = 0;
              }
              b.inRange = inRange;
              if (inRange) {
                b.lingerTimer += dt;
                if (b.lingerTimer >= 4.6) {
                  b.lingerTimer = 0;
                  b.quipIndex = (b.quipIndex + 1) % npc.proximityQuips.length;
                  b.scale = 0.82;
                }
              }
              const targetA = inRange ? 1 : 0;
              const targetS = inRange ? 1 : 0.84;
              b.alpha += (targetA - b.alpha) * Math.min(1, dt * 11);
              b.scale += (targetS - b.scale) * Math.min(1, dt * 13);
            }

            const catInRange =
              !hideBubbles && Math.hypot(s.player.x - CAT_ROCK.x, s.player.y - CAT_ROCK.y) < 155;
            if (catInRange && !s.catBubble.inRange) {
              s.catBubble.quipIndex = (s.catBubble.quipIndex + 1) % CAT_PROXIMITY_QUIPS.length;
              s.catBubble.lingerTimer = 0;
            }
            s.catBubble.inRange = catInRange;
            if (catInRange) {
              s.catBubble.lingerTimer += dt;
              if (s.catBubble.lingerTimer >= 4.8) {
                s.catBubble.lingerTimer = 0;
                s.catBubble.quipIndex = (s.catBubble.quipIndex + 1) % CAT_PROXIMITY_QUIPS.length;
                s.catBubble.scale = 0.82;
              }
            }
            s.catBubble.alpha += ((catInRange ? 1 : 0) - s.catBubble.alpha) * Math.min(1, dt * 11);
            s.catBubble.scale += ((catInRange ? 1 : 0.84) - s.catBubble.scale) * Math.min(1, dt * 13);

            // Beti's Autonomous Environmental Self-Talk Bubbles
            const bb = s.betiBubble;
            if (bb.cooldown > 0) bb.cooldown = Math.max(0, bb.cooldown - dt);
            if (s.currentMap === 'forest' && !hideBubbles) {
              if (bb.timer > 0) {
                bb.timer = Math.max(0, bb.timer - dt);
              } else if (bb.cooldown <= 0) {
                const zone = detectBetiZone(s.player.x, s.player.y);
                if (zone && !bb.triggeredZones.has(zone.id)) {
                  bb.triggeredZones.add(zone.id);
                  bb.text = zone.text;
                  bb.moodLabel = zone.moodLabel || 'Pensando';
                  bb.timer = 5.4;
                  bb.cooldown = 12;
                  bb.scale = 0.82;
                  bb.idleTimer = 0;
                } else if (s.player.hiddenInBush && s.monsterPhase === 'patrolling') {
                  const line = pickRandomQuip(BETI_HIDING_QUIPS, bb.lastQuip);
                  bb.text = line;
                  bb.lastQuip = line;
                  bb.moodLabel = 'Escondida';
                  bb.timer = 4.6;
                  bb.cooldown = 10;
                  bb.scale = 0.82;
                } else if (!s.player.isMoving && s.player.fishingPhase === 'idle') {
                  bb.idleTimer += dt;
                  if (bb.idleTimer >= 11.5) {
                    bb.idleTimer = 0;
                    const line = pickRandomQuip(BETI_IDLE_QUIPS, bb.lastQuip);
                    bb.text = line;
                    bb.lastQuip = line;
                    bb.moodLabel = 'Esperando';
                    bb.timer = 5.0;
                    bb.cooldown = 16;
                    bb.scale = 0.82;
                  }
                } else {
                  bb.idleTimer = 0;
                  bb.ambientTimer -= dt;
                  if (bb.ambientTimer <= 0) {
                    const pool =
                      s.player.x >= RIVER.x2 - 20 ? BETI_AMBIENT_PELICAN_QUIPS : BETI_AMBIENT_MIST_QUIPS;
                    const line = pickRandomQuip(pool, bb.lastQuip);
                    bb.text = line;
                    bb.lastQuip = line;
                    bb.moodLabel = s.player.x >= RIVER.x2 - 20 ? 'Curiosa' : 'Pensando';
                    bb.timer = 5.0;
                    bb.cooldown = 18;
                    bb.ambientTimer = 24 + Math.random() * 10;
                    bb.scale = 0.82;
                  }
                }
              }
              if (s.player.isMoving) bb.idleTimer = 0;
            } else {
              bb.timer = 0;
            }

            const betiTargetA = !hideBubbles && s.currentMap === 'forest' && bb.timer > 0 ? 1 : 0;
            const betiTargetS = betiTargetA > 0 ? 1 : 0.84;
            bb.alpha += (betiTargetA - bb.alpha) * Math.min(1, dt * 11);
            bb.scale += (betiTargetS - bb.scale) * Math.min(1, dt * 13);
          }

          for (const f of s.fireflies) {
            f.phase += dt * 2.4 * f.speed;
            f.x += Math.cos(f.phase * 0.7) * 12 * dt;
            f.y += Math.sin(f.phase) * 10 * dt;
          }

          for (const pt of s.petals) {
            pt.phase += dt * (pt.butterfly ? 7.2 : 2.1);
            if (pt.butterfly) {
              pt.x += Math.cos(pt.phase * 0.35) * 28 * dt;
              pt.y += Math.sin(pt.phase * 0.5) * 18 * dt;
            } else {
              pt.x += (pt.vx + Math.sin(pt.phase) * 10) * dt;
              pt.y += pt.vy * dt;
              if (pt.x > WORLD_W - 80 || pt.y > WORLD_H - 80) {
                pt.x = 2040 + Math.random() * 2500;
                pt.y = 260 + Math.random() * 1900;
              }
            }
          }

          for (let i = s.particles.length - 1; i >= 0; i--) {
            const p = s.particles[i];
            p.x += p.vx * dt;
            p.y += p.vy * dt;
            p.life -= dt;
            if (p.life <= 0) s.particles.splice(i, 1);
          }

          for (const r of s.raindrops) {
            r.y += r.speed * dt;
            r.x -= r.speed * 0.22 * dt;
            if (r.y > canvas.height + 20) {
              r.y = -20;
              r.x = Math.random() * (canvas.width + 160);
            }
          }

          if (!s.trailer.active && s.currentMap === 'forest') {
            const targetCamX = Math.max(0, Math.min(WORLD_W - canvas.width, s.player.x - canvas.width / 2));
            const targetCamY = Math.max(0, Math.min(WORLD_H - canvas.height, s.player.y - canvas.height / 2));
            s.camera.x += (targetCamX - s.camera.x) * Math.min(1, dt * 4.8);
            s.camera.y += (targetCamY - s.camera.y) * Math.min(1, dt * 4.8);
          }

          // Compute Nearby Action Prompt
          let prompt: string | null = null;
          if (!s.trailer.active) {
            if (s.currentMap === 'interior' && s.activeHouse) {
              if (Math.hypot(s.interiorPlayer.x - INTERIOR_W / 2, s.interiorPlayer.y - (INTERIOR_H - 42)) < 70) {
                prompt = '[E / Espaço] Sair para a vila';
              } else if (Math.hypot(s.interiorPlayer.x - INTERIOR_W / 2, s.interiorPlayer.y - 178) < 62) {
                prompt = `[E / Espaço] Ir para ${s.interiorRoom === 'bedroom' ? 'cozinha' : 'quarto'}`;
              } else if (isNearInteriorInspectable(s.interiorPlayer.x, s.interiorPlayer.y, s.interiorEntities)) {
                prompt = s.interiorRoom === 'kitchen' ? '[E] Cozinhar / comer / examinar' : '[E] Tomar banho / descansar / examinar';
              }
            } else {
              const px = s.player.x;
              const py = s.player.y;
              if (s.player.fishingPhase === 'biting') {
                prompt = 'PEIXE MORDEU! [Espaço / E] Puxar agora!';
              } else if (s.player.fishingPhase === 'waiting') {
                prompt = 'Esperando peixe... ([E] Cancelar)';
              } else if (s.boxSpawned && Math.hypot(px - MYSTERY_BOX_POS.x, py - MYSTERY_BOX_POS.y) < 82) {
                prompt = '[E / Espaço] Abrir Caixa Misteriosa';
              } else if (
                s.sideQuests.dwarf_hammer !== 'has_hammer' &&
                s.sideQuests.dwarf_hammer !== 'done' &&
                Math.hypot(px - DWARF_HAMMER_POS.x, py - DWARF_HAMMER_POS.y) < 64
              ) {
                prompt = '[E / Espaço] Pegar Martelo de Forja';
              } else if (
                !s.hasLewisShorts &&
                s.sideQuests.lewis_shorts !== 'done' &&
                Math.hypot(px - LEWIS_SHORTS_POS.x, py - LEWIS_SHORTS_POS.y) < 64
              ) {
                prompt = '[E / Espaço] Pegar Calção Roxo Perdido';
              } else if (
                !s.hasAncientFossil &&
                s.sideQuests.gunther_museum !== 'done' &&
                Math.hypot(px - ANCIENT_FOSSIL_POS.x, py - ANCIENT_FOSSIL_POS.y) < 64
              ) {
                prompt = '[E / Espaço] Coletar Fóssil Antigo';
              } else if (!s.offeredAtCave && Math.hypot(px - CAVE.altarX, py - CAVE.altarY) < 95) {
                prompt = '[E / Espaço] Altar do Arco Norte';
              } else {
                for (const crop of PELICAN_CROP_SPOTS) {
                  if (!s.collectedCrops.has(crop.id) && Math.hypot(px - crop.x, py - crop.y) < 60) {
                    prompt = `[E / Espaço] Colher ${crop.label}`;
                    break;
                  }
                }
                if (!prompt) {
                  for (const ore of ORE_NODE_SPOTS) {
                    if (!s.collectedOres.has(ore.id) && Math.hypot(px - ore.x, py - ore.y) < 64) {
                      prompt = `[E / Espaço] Minerar ${ore.label}`;
                      break;
                    }
                  }
                }
                if (!prompt) {
                  for (const h of HOUSES) {
                    if (Math.hypot(px - h.doorX, py - h.doorY) < 76) {
                      prompt = `[E / Espaço] Entrar — ${h.shortName}`;
                      break;
                    }
                  }
                }
                if (!prompt) {
                  for (const npc of NPCS) {
                    const simNpc = s.npcSim[npc.id];
                    if (Math.hypot(px - simNpc.x, py - simNpc.y) < 72) {
                      prompt = `[E / Espaço] Falar com ${npc.name}`;
                      break;
                    }
                  }
                }
                if (!prompt && Math.hypot(px - BULLETIN_BOARD.x, py - BULLETIN_BOARD.y) < 68) {
                  prompt = '[E / Espaço] Ler Quadro de Avisos';
                }
                if (!prompt && Math.hypot(px - TOWN_FOUNTAIN.x, py - TOWN_FOUNTAIN.y) < TOWN_FOUNTAIN.r + 36) {
                  prompt = '[E / Espaço] Jogar moeda na Fonte';
                }
                if (!prompt && Math.hypot(px - CAT_ROCK.x, py - CAT_ROCK.y) < 95) {
                  prompt = '[E / Espaço] Falar com Gato da Pedra';
                }
                if (!prompt && isPointInFishingZone(px, py)) {
                  prompt = '[E / Espaço] Pescar no Lago Sereno';
                }
                if (
                  !prompt &&
                  s.monsterPhase !== 'patrolling' &&
                  Math.hypot(px - HIDING_BUSH.x, py - HIDING_BUSH.y) < HIDING_BUSH.radius + 16
                ) {
                  prompt = '[E / Espaço] Examinar Arbusto do Beco';
                }
                if (!prompt) {
                  const nearbyProp = findNearestInspectableProp(px, py, 66);
                  if (nearbyProp) {
                    prompt = getPropInteractLabel(nearbyProp);
                  }
                }
              }
            }
          }

          if (prompt !== lastPrompt) {
            lastPrompt = prompt;
            setNearbyPrompt(prompt);
          }

          // Subtle directional objective compass hint (throttled on low-frequency change)
          let nextCompass: string | null = null;
          if (!s.trailer.active && s.currentMap === 'forest') {
            let target: { x: number; y: number; label: string } | null = null;
            if ((s.monsterPhase === 'patrolling' || s.monsterPhase === 'emerging') && !s.player.hiddenInBush) {
              target = { x: HIDING_BUSH.x, y: HIDING_BUSH.y, label: 'Arbusto do Beco' };
            } else if (s.boxSpawned) {
              target = { x: MYSTERY_BOX_POS.x, y: MYSTERY_BOX_POS.y, label: 'Caixa Misteriosa' };
            } else {
              const relicCount =
                (s.inventory.papel ? 1 : 0) +
                (s.inventory.sino ? 1 : 0) +
                (s.inventory.graveto ? 1 : 0);
              if (relicCount === 3 && !s.offeredAtCave) {
                const echoTarget = getNextVillageEchoTarget(s.discoveredVillageEchoes);
                if (s.discoveredVillageEchoes.size < MIN_VILLAGE_ECHOES_FOR_ALTAR && echoTarget) {
                  target = { x: echoTarget.x, y: echoTarget.y, label: 'Lembrança da Vila' };
                } else {
                  target = { x: CAVE.altarX, y: CAVE.altarY, label: 'Altar do Arco Norte' };
                }
              } else if (s.metCat && relicCount < 3) {
                const pendingHouse = HOUSES.find((house) => house.item && !s.inventory[house.item]);
                if (pendingHouse?.item && getCompletedSideQuestCount(s.sideQuests) < getRelicQuestRequirement(pendingHouse.item)) {
                  target = { x: BULLETIN_BOARD.x, y: BULLETIN_BOARD.y, label: 'Quadro de Avisos' };
                } else if (pendingHouse) {
                  target = { x: pendingHouse.doorX, y: pendingHouse.doorY, label: pendingHouse.shortName };
                }
              }
            }
            if (target) {
              const dx = target.x - s.player.x;
              const dy = target.y - s.player.y;
              const dist = Math.round(Math.hypot(dx, dy) / 28);
              if (dist >= 3) {
                const dirs: string[] = [];
                if (dy < -75) dirs.push('Norte');
                else if (dy > 75) dirs.push('Sul');
                if (dx < -75) dirs.push('Oeste');
                else if (dx > 75) dirs.push('Leste');
                const dirText = dirs.join('-') || 'Perto';
                nextCompass = `${target.label}: ${dirText} (~${dist}m)`;
              }
            }
          }
          if (Math.floor(s.tick * 4) !== Math.floor((s.tick - dt) * 4)) {
            setCompassHint((prev) => (prev === nextCompass ? prev : nextCompass));
          }
        }
      }

      // === RENDER ===
      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);

      if (s.currentMap === 'interior' && s.activeHouse) {
        const house = s.activeHouse;
        ctx.fillStyle = '#04070e';
        ctx.fillRect(0, 0, w, h);

        const ox = Math.floor((w - INTERIOR_W) / 2);
        const oy = Math.floor((h - INTERIOR_H) / 2);

        ctx.save();
        ctx.translate(ox, oy);
        ctx.imageSmoothingEnabled = false;

        drawInteriorEnvironment(ctx, house, s.interiorRoom, s.tick);

        const cx = INTERIOR_W / 2;
        const accent = HOUSE_THEME_COLORS[house.theme];
        ctx.fillStyle = 'rgba(16,12,15,0.78)';
        ctx.fillRect(cx - 122, 14, 244, 28);
        ctx.fillStyle = accent;
        ctx.fillRect(cx - 122, 14, 4, 28);
        ctx.font = 'bold 11px sans-serif'; ctx.textAlign = 'center';
        ctx.fillText(`${house.shortName} · ${house.theme}`, cx, 32);
        const drawFurniture = (sp: ProcessedSprite, fx: number, fy: number, targetH: number) => {
          const fw = (sp.width / sp.height) * targetH;
          ctx.drawImage(sp.canvas, Math.round(fx - fw / 2), Math.round(fy - targetH), Math.round(fw), Math.round(targetH));
        };

        // Shared threshold connecting both rooms, and the exterior exit mat.
        ctx.fillStyle = '#573044';
        ctx.fillRect(cx - 34, 158, 68, 22);
        ctx.strokeStyle = '#c75d7c'; ctx.lineWidth = 2; ctx.strokeRect(cx - 34, 158, 68, 22);
        ctx.fillStyle = '#f6a5bd'; ctx.font = 'bold 10px sans-serif'; ctx.textAlign = 'center';
        ctx.fillText(s.interiorRoom === 'bedroom' ? 'COZINHA →' : '← QUARTO', cx, 154);
        // Exit mat (always beneath props and Beti)
        ctx.fillStyle = '#3d281c';
        ctx.fillRect(cx - 46, INTERIOR_H - 18, 92, 18);
        ctx.strokeStyle = '#1f140d';
        ctx.lineWidth = 2;
        ctx.strokeRect(cx - 46, INTERIOR_H - 18, 92, 18);

        const intEntities = s.interiorEntities;

        // 1. Wall-mounted props & flat floor books drawn first
        for (const ent of intEntities) {
          if (ent.layer === 'wall' || ent.layer === 'floor') {
            if (ent.glow === 'lantern') {
              const lg = ctx.createRadialGradient(ent.x, ent.y - ent.drawH * 0.45, 4, ent.x, ent.y - ent.drawH * 0.45, 76);
              lg.addColorStop(0, 'rgba(251, 191, 36, 0.28)');
              lg.addColorStop(1, 'rgba(251, 191, 36, 0)');
              ctx.fillStyle = lg;
              ctx.beginPath();
              ctx.arc(ent.x, ent.y - ent.drawH * 0.45, 76, 0, Math.PI * 2);
              ctx.fill();
            }
            drawFurniture(ent.sprite, ent.x, ent.y, ent.drawH);
          }
        }

        // 2. Y-sort solid standing props together with Beti's feet baseline
        const betiFeetY = s.interiorPlayer.y + 14;
        const activity = s.activeHouse ? s.homeProgress[s.activeHouse.id] : null;
        if (activity && activity.actionTime > 0) {
          activity.actionTime = Math.max(0, activity.actionTime - dt);
          const pulse = 0.5 + Math.sin(s.tick * 14) * 0.5;
          ctx.fillStyle = activity.action === 'cook' ? `rgba(255,130,75,${0.18 + pulse * 0.22})` : activity.action === 'bathe' ? `rgba(150,220,255,${0.14 + pulse * 0.2})` : `rgba(255,145,190,${0.12 + pulse * 0.2})`;
          ctx.beginPath(); ctx.ellipse(s.interiorPlayer.x, s.interiorPlayer.y - 20, 26 + pulse * 5, 34 + pulse * 4, 0, 0, Math.PI * 2); ctx.fill();
          if (activity.action === 'cook' || activity.action === 'bathe') {
            ctx.fillStyle = 'rgba(245,232,215,0.72)';
            for (let i=0;i<3;i++) { const yy = (s.tick * 30 + i * 17) % 46; ctx.beginPath(); ctx.arc(s.interiorPlayer.x - 10 + i * 10, s.interiorPlayer.y - 35 - yy, 2 + pulse, 0, Math.PI * 2); ctx.fill(); }
          }
          if (activity.action === 'eat') {
            const bite = 0.5 + Math.sin(s.tick * 10) * 0.5;
            ctx.fillStyle = '#ffd166'; ctx.beginPath();
            ctx.ellipse(s.interiorPlayer.x + 21 + bite * 7, s.interiorPlayer.y - 8, 5, 3, -0.25, 0, Math.PI * 2); ctx.fill();
          } else if (activity.action === 'rest') {
            ctx.fillStyle = `rgba(255,220,238,${0.7 - pulse * 0.25})`; ctx.font = 'bold 12px sans-serif'; ctx.textAlign = 'center';
            ctx.fillText('z', s.interiorPlayer.x + 23, s.interiorPlayer.y - 36 - pulse * 8);
            ctx.fillText('Z', s.interiorPlayer.x + 31, s.interiorPlayer.y - 50 - pulse * 8);
          }
        }
        const standingProps = intEntities
          .filter((ent) => ent.layer !== 'wall' && ent.layer !== 'floor')
          .sort((a, b) => a.y - b.y);

        let betiDrawn = false;
        const drawPropEntity = (ent: InteriorEntity) => {
          if (ent.glow === 'fire') {
            const fireGlow = ctx.createRadialGradient(ent.x, ent.y - 26, 8, ent.x, ent.y - 26, 118 + Math.sin(s.tick * 9) * 8);
            fireGlow.addColorStop(0, 'rgba(251, 146, 60, 0.36)');
            fireGlow.addColorStop(1, 'rgba(251, 146, 60, 0)');
            ctx.fillStyle = fireGlow;
            ctx.beginPath();
            ctx.arc(ent.x, ent.y - 26, 126, 0, Math.PI * 2);
            ctx.fill();
          } else if (ent.glow === 'relic') {
            const relicRad = 32 + Math.sin(s.tick * 5) * 5;
            const rg = ctx.createRadialGradient(ent.x, ent.y - ent.drawH * 0.48, 4, ent.x, ent.y - ent.drawH * 0.48, relicRad);
            rg.addColorStop(0, 'rgba(255, 225, 110, 0.88)');
            rg.addColorStop(1, 'rgba(255, 225, 110, 0)');
            ctx.fillStyle = rg;
            ctx.beginPath();
            ctx.arc(ent.x, ent.y - ent.drawH * 0.48, relicRad, 0, Math.PI * 2);
            ctx.fill();
          } else if (ent.glow === 'lantern') {
            const lg = ctx.createRadialGradient(ent.x, ent.y - ent.drawH * 0.55, 3, ent.x, ent.y - ent.drawH * 0.55, 58);
            lg.addColorStop(0, 'rgba(251, 191, 36, 0.25)');
            lg.addColorStop(1, 'rgba(251, 191, 36, 0)');
            ctx.fillStyle = lg;
            ctx.beginPath();
            ctx.arc(ent.x, ent.y - ent.drawH * 0.55, 58, 0, Math.PI * 2);
            ctx.fill();
          }

          if (ent.solid && ent.colW > 0) {
            ctx.fillStyle = 'rgba(0, 0, 0, 0.34)';
            ctx.beginPath();
            ctx.ellipse(ent.x, ent.y - 1, ent.colW * 0.52, Math.max(4, ent.colH * 0.28), 0, 0, Math.PI * 2);
            ctx.fill();
          }

          drawFurniture(ent.sprite, ent.x, ent.y, ent.drawH);

          if (ent.mirrorShadow) {
            ctx.fillStyle = `rgba(4, 7, 14, ${0.46 + 0.16 * Math.sin(s.tick * 2.2)})`;
            ctx.fillRect(ent.x - 7, ent.y - ent.drawH + 28, 14, 54);
            ctx.beginPath();
            ctx.arc(ent.x, ent.y - ent.drawH + 24, 7, 0, Math.PI * 2);
            ctx.fill();
          }
        };

        for (const ent of standingProps) {
          if (!betiDrawn && betiFeetY < ent.y) {
            drawBetiInterior(
              s.interiorPlayer.x,
              s.interiorPlayer.y,
              s.player.facing,
              s.player.walkTime,
              s.player.squash
            );
            betiDrawn = true;
          }
          drawPropEntity(ent);
        }

        if (!betiDrawn) {
          drawBetiInterior(
            s.interiorPlayer.x,
            s.interiorPlayer.y,
            s.player.facing,
            s.player.walkTime,
            s.player.squash
          );
        }

        for (const p of s.particles) {
          ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.fill();
          ctx.globalAlpha = 1;
        }
        ctx.restore();

        // Cozy interior radial lantern glow around Beti inside darker rooms (0.5x scaled + cached stamps)
        const intLx = ox + s.interiorPlayer.x + (s.player.facingLeft ? -8 : 8);
        const intLy = oy + s.interiorPlayer.y - 12;
        const intLightCanvas = lightCanvasRef.current;
        if (intLightCanvas) {
          const ilw = Math.max(1, Math.ceil(w * 0.5));
          const ilh = Math.max(1, Math.ceil(h * 0.5));
          if (intLightCanvas.width !== ilw || intLightCanvas.height !== ilh) {
            intLightCanvas.width = ilw;
            intLightCanvas.height = ilh;
          }
          const ilctx = intLightCanvas.getContext('2d');
          if (ilctx) {
            const cutoutStamp = getCutoutStamp();
            const warmStamp = getWarmLanternStamp();
            const intRad = (s.sideQuests.dwarf_hammer === 'done' ? 290 : 230) + Math.sin(s.tick * 6) * 3;
            const intDarkAlpha =
              house.village === 'nevoa'
                ? house.theme === 'mirrors' || house.theme === 'library'
                  ? 0.68
                  : 0.56
                : 0.26;
            ilctx.setTransform(0.5, 0, 0, 0.5, 0, 0);
            ilctx.globalCompositeOperation = 'source-over';
            ilctx.globalAlpha = 1;
            ilctx.clearRect(0, 0, w, h);
            ilctx.fillStyle = `rgba(4, 7, 14, ${intDarkAlpha})`;
            ilctx.fillRect(0, 0, w, h);

            ilctx.globalCompositeOperation = 'destination-out';
            ilctx.drawImage(cutoutStamp, intLx - intRad, intLy - intRad, intRad * 2, intRad * 2);

            for (const ent of intEntities) {
              if (!ent.glow) continue;
              const gx = ox + ent.x;
              const gy = oy + ent.y - ent.drawH * 0.45;
              const gradR = ent.glow === 'fire' ? 145 : ent.glow === 'lantern' ? 95 : 70;
              ilctx.globalAlpha = 0.92;
              ilctx.drawImage(cutoutStamp, gx - gradR, gy - gradR, gradR * 2, gradR * 2);
            }

            ilctx.globalCompositeOperation = 'source-over';
            ilctx.globalAlpha = 0.22;
            ilctx.drawImage(warmStamp, intLx - 180, intLy - 180, 360, 360);
            ilctx.globalAlpha = 1;
            ilctx.setTransform(1, 0, 0, 1, 0, 0);
          }
        }
      } else {
        ctx.save();
        if (s.shakeTime > 0) {
          ctx.translate((Math.random() - 0.5) * s.shakeIntensity, (Math.random() - 0.5) * s.shakeIntensity);
        }
        ctx.translate(-s.camera.x, -s.camera.y);

        // 1. Static modular pixel-art terrain layer (viewport-cropped blit for crisp 60fps performance)
        ctx.imageSmoothingEnabled = false;
        if (s.terrainCanvas) {
          const sx = Math.max(0, Math.floor(s.camera.x - 16));
          const sy = Math.max(0, Math.floor(s.camera.y - 16));
          const sw = Math.min(WORLD_W - sx, Math.ceil(w + 32));
          const sh = Math.min(WORLD_H - sy, Math.ceil(h + 32));
          if (sw > 0 && sh > 0) {
            ctx.drawImage(s.terrainCanvas, sx, sy, sw, sh, sx, sy, sw, sh);
          }
        } else {
          ctx.fillStyle = '#0f1d14';
          ctx.fillRect(0, 0, WORLD_W, WORLD_H);
        }

        // 2. Dark nocturnal rivers, Lago Sereno, pixel wooden bridges & pier
        drawAnimatedWaterAndStructures(
          ctx,
          s.tick,
          { x: s.camera.x, y: s.camera.y, viewW: w, viewH: h },
          s.envSprites
        );

        // Hand off overlapping NPCs behind Beti to canvas Y-sort so Beti never clips behind them
        const fallbackIds = fallbackNpcIdsRef.current;
        fallbackIds.clear();
        if (npcUrlsReadyRef.current) {
          for (const npc of NPCS) {
            const simNpc = s.npcSim[npc.id];
            const npcH = npc.heightPx || 52;
            if (
              s.player.y > simNpc.y + 2 &&
              s.player.y - simNpc.y < npcH + 14 &&
              Math.abs(s.player.x - simNpc.x) < 42
            ) {
              fallbackIds.add(npc.id);
            }
          }
        }

        // Update preallocated renderNpcs coordinates in place (zero per-frame array/object allocation)
        for (let i = 0; i < s.renderNpcs.length; i++) {
          const rn = s.renderNpcs[i];
          const simNpc = s.npcSim[rn.id];
          rn.x = simNpc.x;
          rn.y = simNpc.y;
          rn.facingLeft = simNpc.facingLeft;
        }

        // 3. Full Y-sorted 2.5D pixel-art scene
        render25DWorld(ctx, {
          tick: s.tick,
          camera: {
            x: s.camera.x,
            y: s.camera.y,
            viewW: w,
            viewH: h,
          },
          perspectiveEnabled: perspectiveRef.current,
          player: {
            ...s.player,
            camoActive: s.goblinCamoTimer > 0,
            shieldActive: s.knightShieldTimer > 0,
            petalCrownActive: s.sideQuests.gunther_museum === 'done',
          },
          betiFrames: s.betiFrames,
          monsterFrames: s.monsterFrames,
          envSprites: s.envSprites,
          interiorSprites: s.interiorSprites,
          cohesiveEffects: s.cohesiveEffects,
          chibiSprite: s.chibiSprite,
          npcSprites: s.npcSprites,
          renderNpcSpritesOnCanvas: !npcUrlsReadyRef.current,
          canvasFallbackNpcIds: fallbackIds,
          visitedHouses: s.visitedHouses,
          inventory: s.inventory,
          offeredAtCave: s.offeredAtCave,
          monsterPhase: s.monsterPhase,
          monster: s.monster,
          boxSpawned: s.boxSpawned,
          hasHammerPickup: s.sideQuests.dwarf_hammer === 'has_hammer',
          dwarfHammerDone: s.sideQuests.dwarf_hammer === 'done',
          hasLewisShorts: s.hasLewisShorts,
          lewisShortsDone: s.sideQuests.lewis_shorts === 'done',
          hasAncientFossil: s.hasAncientFossil,
          guntherDone: s.sideQuests.gunther_museum === 'done',
          collectedCrops: s.collectedCrops,
          collectedOres: s.collectedOres,
          lanternUpgraded:
            s.sideQuests.dwarf_hammer === 'done' ||
            s.sideQuests.clint_ore === 'done' ||
            s.lanternBoostTimer > 0,
          dustPuffs: s.dustPuffs,
          footprints: s.footprints,
          chimneySmoke: s.chimneySmoke,
          watcher: s.watcher,
          npcs: s.renderNpcs,
          npcBubbles: s.npcBubbles,
          catBubble: s.catBubble,
          catQuipText: CAT_PROXIMITY_QUIPS[s.catBubble.quipIndex % CAT_PROXIMITY_QUIPS.length],
          betiBubble: s.betiBubble.alpha > 0.02 ? s.betiBubble : undefined,
        });

        // Sync CSS-keyframed DOM NPC actors (diff-cached so static NPCs don't dirty DOM styles)
        if (npcUrlsReadyRef.current) {
          for (const npc of NPCS) {
            const actorEl = npcDomRefs.current[npc.id];
            const animEl = npcAnimRefs.current[npc.id];
            const imgEl = npcImgRefs.current[npc.id];
            if (!actorEl || !animEl || !imgEl) continue;

            const simNpc = s.npcSim[npc.id];
            const sx = simNpc.x - s.camera.x;
            const sy = simNpc.y - s.camera.y;

            if (
              fallbackIds.has(npc.id) ||
              sx < -80 ||
              sx > w + 80 ||
              sy < -80 ||
              sy > h + 80
            ) {
              if (simNpc.domOpacity !== '0') {
                simNpc.domOpacity = '0';
                actorEl.style.opacity = '0';
              }
              continue;
            }
            if (simNpc.domOpacity !== '1') {
              simNpc.domOpacity = '1';
              actorEl.style.opacity = '1';
            }
            const dScale = computeDepthScale(simNpc.y + 10, s.camera.y, h, perspectiveRef.current);
            const nextTransform = `translate3d(${sx.toFixed(1)}px, ${(sy + 12).toFixed(1)}px, 0) scale(${dScale.toFixed(3)})`;
            if (simNpc.domTransform !== nextTransform) {
              simNpc.domTransform = nextTransform;
              actorEl.style.transform = nextTransform;
            }
            const nextZ = String(Math.floor(simNpc.y));
            if (simNpc.domZ !== nextZ) {
              simNpc.domZ = nextZ;
              actorEl.style.zIndex = nextZ;
            }

            if (actorEl.dataset.state !== simNpc.animState) {
              actorEl.dataset.state = simNpc.animState;
              animEl.className = simNpc.animState === 'walk' ? 'npc-anim-walk' : 'npc-anim-idle';
            }

            const nextFlip = simNpc.facingLeft ? 'scaleX(-1)' : 'scaleX(1)';
            if (simNpc.domFlip !== nextFlip) {
              simNpc.domFlip = nextFlip;
              imgEl.style.transform = nextFlip;
            }
          }
        }

        // 4. Fireflies, Butterflies, Cherry Petals & Particles (culled to camera viewport)
        const fMinX = s.camera.x - 40;
        const fMaxX = s.camera.x + w + 40;
        const fMinY = s.camera.y - 40;
        const fMaxY = s.camera.y + h + 40;
        for (const f of s.fireflies) {
          if (f.x < fMinX || f.x > fMaxX || f.y < fMinY || f.y > fMaxY) continue;
          const alpha = 0.25 + 0.55 * (0.5 + 0.5 * Math.sin(f.phase));
          ctx.fillStyle = f.brisa ? `rgba(249, 168, 212, ${alpha})` : `rgba(253, 230, 138, ${alpha})`;
          ctx.beginPath();
          ctx.arc(f.x, f.y, f.brisa ? 2.6 : 2.2, 0, Math.PI * 2);
          ctx.fill();
        }

        for (const pt of s.petals) {
          if (pt.x < fMinX || pt.x > fMaxX || pt.y < fMinY || pt.y > fMaxY) continue;
          if (pt.butterfly) {
            const wing = 2.5 + Math.abs(Math.sin(pt.phase)) * 3.5;
            ctx.fillStyle = pt.color;
            ctx.fillRect(pt.x - wing, pt.y - 2, wing, 4);
            ctx.fillRect(pt.x + 1, pt.y - 2, wing, 4);
          } else {
            ctx.save();
            ctx.translate(pt.x, pt.y);
            ctx.rotate(pt.phase * 0.4);
            ctx.fillStyle = pt.color;
            ctx.fillRect(-3, -1.5, 6, 3);
            ctx.restore();
          }
        }

        for (const p of s.particles) {
          if (p.x < fMinX || p.x > fMaxX || p.y < fMinY || p.y > fMaxY) continue;
          ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.fill();
          ctx.globalAlpha = 1;
        }

        ctx.restore();

        // Rain drizzle falls steadily in Vila da Névoa & creeps softly across the bridge
        const focusWorldX = s.camera.x + w / 2;
        if (focusWorldX < RIVER.x2 + 520) {
          ctx.strokeStyle =
            focusWorldX < RIVER.x1
              ? 'rgba(176, 206, 238, 0.22)'
              : 'rgba(176, 206, 238, 0.1)';
          ctx.lineWidth = 1.1;
          ctx.beginPath();
          for (const r of s.raindrops) {
            ctx.moveTo(r.x, r.y);
            ctx.lineTo(r.x - r.len * 0.22, r.y + r.len);
          }
          ctx.stroke();
        }

        // Beti's Lantern Radial Gradient Illumination Layer over rgba(4, 7, 14, 0.85) darkness
        const westFocusX = s.trailer.active ? focusWorldX : s.player.x;
        const westFactor = Math.max(0, Math.min(1, 1 - (westFocusX - 1580) / 480));
        const caveDarkBoost =
          !s.trailer.active && s.player.x < RIVER.x1
            ? Math.max(0, Math.min(0.1, (860 - s.player.y) / 4800))
            : 0;
        const baseDarkAlpha = s.trailer.active
          ? 0.24 + westFactor * 0.36
          : 0.42 + westFactor * 0.43 + caveDarkBoost;
        const darkAlpha = Math.max(0.08, Math.min(0.86, baseDarkAlpha - s.lightningAlpha * 1.15));

        const flicker = Math.sin(s.tick * 6.5) * 4 + Math.cos(s.tick * 11.3) * 2.5;
        const upgradedMult =
          (s.sideQuests.dwarf_hammer === 'done' ? 1.32 : 1.0) *
          (s.sideQuests.clint_ore === 'done' ? 1.25 : 1.0);
        const boostMult = s.lanternBoostTimer > 0 ? 1.28 : 1.0;
        const lanternRad = (s.trailer.active ? 300 : 210 * upgradedMult * boostMult) + flicker;

        const lanternScreenX = s.trailer.active
          ? w / 2
          : s.player.x - s.camera.x + (s.player.facingLeft ? -8 : 8);
        const lanternScreenY = s.trailer.active
          ? h / 2
          : s.player.y - s.camera.y - 12;

        const lightCanvas = lightCanvasRef.current;
        if (lightCanvas) {
          const lw = Math.max(1, Math.ceil(w * 0.5));
          const lh = Math.max(1, Math.ceil(h * 0.5));
          if (lightCanvas.width !== lw || lightCanvas.height !== lh) {
            lightCanvas.width = lw;
            lightCanvas.height = lh;
          }
          const lctx = lightCanvas.getContext('2d');
          if (lctx) {
            const cutoutStamp = getCutoutStamp();
            const warmStamp = getWarmLanternStamp();

            lctx.setTransform(0.5, 0, 0, 0.5, 0, 0);
            lctx.globalCompositeOperation = 'source-over';
            lctx.globalAlpha = 1;
            lctx.clearRect(0, 0, w, h);
            lctx.fillStyle = `rgba(4, 7, 14, ${darkAlpha})`;
            lctx.fillRect(0, 0, w, h);

            lctx.globalCompositeOperation = 'destination-out';

            // Primary radial lantern "island of safety" following Beti
            lctx.drawImage(
              cutoutStamp,
              lanternScreenX - lanternRad,
              lanternScreenY - lanternRad,
              lanternRad * 2,
              lanternRad * 2
            );

            // Isolated warm street lantern "islands of safety"
            const streetRad = s.sideQuests.dwarf_hammer === 'done' ? 142 : 110;
            lctx.globalAlpha = 0.88;
            for (const l of LANTERNS) {
              const lx = l.x - s.camera.x;
              const ly = l.y - 38 - s.camera.y;
              if (lx < -streetRad || lx > w + streetRad || ly < -streetRad || ly > h + streetRad) continue;
              lctx.drawImage(cutoutStamp, lx - streetRad, ly - streetRad, streetRad * 2, streetRad * 2);
            }

            // Faint warm slivers spilling from cabin doorways/windows onto damp ground
            lctx.globalAlpha = 0.56;
            for (const house of HOUSES) {
              const hx = house.doorX - s.camera.x;
              const hy = house.doorY - 26 - s.camera.y;
              if (hx < -90 || hx > w + 90 || hy < -90 || hy > h + 90) continue;
              const hr = house.village === 'brisa' ? 88 : 58;
              lctx.drawImage(cutoutStamp, hx - hr, hy - hr, hr * 2, hr * 2);
            }

            // Warm campfire & eerie rune totem light cutouts
            lctx.globalAlpha = 0.85;
            for (const p of PROPS) {
              if (p.kind !== 'campfire' && p.kind !== 'totem') continue;
              const px = p.x - s.camera.x;
              const py = p.y - 22 - s.camera.y;
              const pr = p.kind === 'campfire' ? 115 : 85;
              if (px < -pr || px > w + pr || py < -pr || py > h + pr) continue;
              lctx.drawImage(cutoutStamp, px - pr, py - pr, pr * 2, pr * 2);
            }

            if (s.boxSpawned) {
              const bx = MYSTERY_BOX_POS.x - s.camera.x;
              const by = MYSTERY_BOX_POS.y - s.camera.y;
              lctx.globalAlpha = 0.95;
              lctx.drawImage(cutoutStamp, bx - 130, by - 130, 260, 260);
            }

            // Warm golden lantern tint radiating from Beti over the scene & NPCs
            if (!s.trailer.active) {
              lctx.globalCompositeOperation = 'source-over';
              const glowR = lanternRad * 0.8;
              const coreAlpha =
                (s.sideQuests.dwarf_hammer === 'done' || s.lanternBoostTimer > 0 ? 0.3 : 0.22) *
                (0.48 + 0.52 * westFactor);
              lctx.globalAlpha = coreAlpha;
              lctx.drawImage(
                warmStamp,
                lanternScreenX - glowR,
                lanternScreenY - glowR,
                glowR * 2,
                glowR * 2
              );
            }
            lctx.globalAlpha = 1;
            lctx.setTransform(1, 0, 0, 1, 0, 0);
          }
        }

        if (s.lightningAlpha > 0) {
          ctx.fillStyle = `rgba(220, 232, 255, ${s.lightningAlpha})`;
          ctx.fillRect(0, 0, w, h);
        }

        if (s.hitFlash > 0) {
          ctx.fillStyle = `rgba(220, 38, 38, ${s.hitFlash * 0.45})`;
          ctx.fillRect(0, 0, w, h);
        }

        // Subtle atmospheric horizon haze for 2.5D distance depth
        if (perspectiveRef.current) {
          const focusBrisa = s.camera.x + w / 2 >= RIVER.x2;
          const fog = ctx.createLinearGradient(0, 0, 0, h * 0.25);
          fog.addColorStop(0, focusBrisa ? 'rgba(255, 224, 178, 0.14)' : 'rgba(10, 16, 28, 0.34)');
          fog.addColorStop(1, 'rgba(0, 0, 0, 0)');
          ctx.fillStyle = fog;
          ctx.fillRect(0, 0, w, h * 0.25);
        }
      }

      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, [
    completeMonsterRetreat,
    finishTrailer,
    isNearInteriorInspectable,
    openDialogue,
    showTimedBanner,
    spawnBurst,
    syncSnapshot,
  ]);

  const handleJoyMove = (e: React.TouchEvent<HTMLDivElement>) => {
    const zone = joyZoneRef.current;
    const knob = joyKnobRef.current;
    if (!zone || !knob) return;
    const touch = e.touches[0];
    if (!touch) return;
    const rect = zone.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    let dx = touch.clientX - cx;
    let dy = touch.clientY - cy;
    const dist = Math.hypot(dx, dy);
    const maxR = 38;
    if (dist > maxR) {
      dx = (dx / dist) * maxR;
      dy = (dy / dist) * maxR;
    }
    knob.style.transform = `translate(${dx}px, ${dy}px)`;
    simRef.current.joyVec = { x: dx / maxR, y: dy / maxR };
  };

  const handleJoyEnd = () => {
    if (joyKnobRef.current) {
      joyKnobRef.current.style.transform = 'translate(0px, 0px)';
    }
    simRef.current.joyVec = { x: 0, y: 0 };
  };

  const relicSlots: { key: RelicKey; icon: string; label: string }[] = [
    { key: 'papel', icon: '📜', label: '3000 ANOS' },
    { key: 'sino', icon: '🔔', label: 'SINO' },
    { key: 'graveto', icon: '🥢', label: 'GRAVETO' },
  ];

  const completedQuestsCount = Object.values(snapshot.sideQuests).filter((st) => st === 'done').length;

  const useOutdoor3D = perspective25D && !snapshot.inInterior;

  return (
    <div
      className="relative w-full h-full bg-[#0c1318] overflow-hidden"
      style={{
        perspective: '1600px',
        perspectiveOrigin: '50% 45%',
      }}
    >
      <div
        className="w-full h-full transition-transform duration-500 ease-out relative"
        style={{
          transformStyle: 'preserve-3d',
          transformOrigin: '50% 96%',
          transform: useOutdoor3D
            ? 'rotateX(7deg) scale(1.04) translateY(-0.5%)'
            : 'rotateX(0deg) scale(1) translateY(0%)',
        }}
      >
        <canvas ref={canvasRef} className="block w-full h-full" style={{ imageRendering: 'pixelated' }} />

        {/* CSS-Keyframed NPC Actors (idle & walk states) synced in 3D space */}
        {npcSpriteUrls && !snapshot.inInterior && (
          <div className="absolute inset-0 pointer-events-none overflow-hidden">
            {NPCS.map((npc) => (
              <div
                key={npc.id}
                ref={(el) => {
                  npcDomRefs.current[npc.id] = el;
                }}
                data-npc-id={npc.id}
                data-state="idle"
                className="absolute top-0 left-0 origin-top-left will-change-transform"
                style={{ opacity: 0 }}
              >
                <div className="-translate-x-1/2 -translate-y-full">
                  <div
                    ref={(el) => {
                      npcAnimRefs.current[npc.id] = el;
                    }}
                    className="npc-anim-idle"
                  >
                    <img
                      ref={(el) => {
                        npcImgRefs.current[npc.id] = el;
                      }}
                      src={npcSpriteUrls[npc.id]}
                      alt={npc.name}
                      draggable={false}
                      className="block w-auto select-none"
                      style={{ height: `${npc.heightPx}px`, imageRendering: 'pixelated' }}
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Radial-gradient Lantern Lighting Overlay (follows Beti across Vila da Névoa & interiors) */}
        <canvas
          ref={lightCanvasRef}
          className="absolute inset-0 block w-full h-full pointer-events-none z-10"
        />
      </div>

      {/* Village Trailer Cutscene Overlay */}
      {snapshot.trailerPlaying && (
        <div className="fixed inset-0 z-30 pointer-events-none flex flex-col justify-between">
          <div className="h-[11vh] bg-black/95 flex items-center justify-between px-6">
            <span className="font-mono-tabular text-xs uppercase tracking-widest text-[#ffb7ce]">
              Trailer do Mundo · Duas Vilas
            </span>
            <button
              onClick={finishTrailer}
              className="pointer-events-auto min-h-10 px-4 py-1.5 rounded-xl bg-[#27182b] hover:bg-[#3a223f] border border-[#ff8da1]/70 text-pink-100 text-xs font-semibold flex items-center gap-2 cursor-pointer"
            >
              <SkipForward className="w-3.5 h-3.5" />
              <span>Pular Trailer [Espaço]</span>
            </button>
          </div>

          <div className="h-[13vh] bg-black/95 flex items-center justify-center px-6">
            <p className="text-white text-center text-base sm:text-xl font-medium max-w-2xl">
              {trailerCaption}
            </p>
          </div>
        </div>
      )}

      {/* Unobtrusive Perimeter Gameplay HUD */}
      {!snapshot.trailerPlaying && (
        <div className="fixed inset-0 pointer-events-none z-20 p-4 flex flex-col justify-between">
          <div className="flex items-start justify-between gap-4">
            <div className="flex flex-col gap-2.5 max-w-[260px] sm:max-w-[285px]">
              <div className="flex items-center gap-2">
                {relicSlots.map((slot) => {
                  const collected = snapshot.inventory[slot.key];
                  return (
                    <div
                      key={slot.key}
                      className={`w-13 h-13 rounded-xl border-2 flex flex-col items-center justify-center transition-colors ${
                        collected
                          ? 'bg-[#2a1727]/90 border-[#f472b6] text-white'
                          : 'bg-[#0f1412]/88 border-[#33413a] text-slate-500'
                      }`}
                    >
                      <span className="text-lg leading-none">{slot.icon}</span>
                      <span className="font-mono-tabular text-[9px] mt-1 tracking-tight">
                        {slot.label}
                      </span>
                    </div>
                  );
                })}
              </div>

              <div className="bg-[#0f1412]/78 backdrop-blur-sm border border-[#33413a] rounded-xl px-3.5 py-2 text-slate-200 text-xs sm:text-sm leading-snug">
                <div className="flex items-center justify-between gap-2 text-[11px] font-bold text-[#f9a8d4] mb-0.5">
                  <span>{snapshot.inInterior || snapshot.currentVillage}</span>
                  <span className="font-mono-tabular text-amber-300">
                    Missões {completedQuestsCount}/{SIDE_QUESTS_META.length}
                  </span>
                </div>
                <div>{snapshot.fishingStatus || snapshot.questText}</div>
                {compassHint && (
                  <div className="mt-1 pt-1 border-t border-white/10 text-[11px] font-mono-tabular text-emerald-300">
                    Bússola · {compassHint}
                  </div>
                )}
              </div>

              {snapshot.monsterPhase === 'patrolling' && (
                <div className="bg-[#1a1118]/92 border border-[#f43f5e] rounded-xl px-3.5 py-2 text-xs text-rose-100">
                  <div className="flex justify-between mb-1 font-mono-tabular">
                    <span>Furtividade no arbusto</span>
                    <span>{snapshot.stealthPct}%</span>
                  </div>
                  <div className="w-full h-2 bg-slate-800 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-emerald-400 transition-all duration-100"
                      style={{ width: `${snapshot.stealthPct}%` }}
                    />
                  </div>
                </div>
              )}
            </div>

            <div className="flex items-center gap-2 pointer-events-auto">
              <button
                onClick={() => setLiveVoiceCharacter('beti')}
                aria-label="Conversar ao vivo com personagens"
                title="Falar ao vivo com Beti, Gato ou Goblin"
                className="h-11 px-3.5 rounded-xl bg-[#13261d]/92 border border-emerald-400/70 text-emerald-100 hover:bg-[#193528] flex items-center gap-1.5 text-xs font-semibold cursor-pointer transition-colors"
              >
                <Mic className="w-4 h-4 text-emerald-300" />
                <span className="hidden sm:inline">Voz ao Vivo</span>
              </button>
              <button
                onClick={() => setPerspective25D((p) => !p)}
                aria-label="Alternar perspectiva 2.5D"
                title="Alternar perspectiva 2.5D [P]"
                className={`h-11 px-3 rounded-xl border flex items-center gap-1.5 text-xs font-mono-tabular font-bold cursor-pointer transition-colors ${
                  perspective25D
                    ? 'bg-[#25172c]/92 border-[#f472b6] text-[#fbcfe8]'
                    : 'bg-[#0f1412]/90 border-[#33413a] text-slate-300 hover:border-[#f472b6]'
                }`}
              >
                <Layers className="w-4 h-4" />
                <span>{perspective25D ? '2.5D' : '2D'}</span>
              </button>
              <button
                onClick={() => setShowQuestsPanel(true)}
                aria-label="Abrir missões e diário de pesca"
                className="h-11 px-3.5 rounded-xl bg-[#0f1412]/90 border border-[#33413a] text-slate-200 hover:border-[#f472b6] flex items-center gap-2 text-xs font-semibold cursor-pointer"
              >
                <Compass className="w-4 h-4 text-[#f9a8d4]" />
                <span className="hidden sm:inline">Missões [Q]</span>
              </button>
              <button
                onClick={onToggleMute}
                aria-label={muted ? 'Ativar som' : 'Silenciar som'}
                className="w-11 h-11 rounded-xl bg-[#0f1412]/90 border border-[#33413a] text-slate-200 hover:border-[#f472b6] flex items-center justify-center cursor-pointer"
              >
                {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
              </button>
              <button
                onClick={() => setPaused((p) => !p)}
                aria-label="Pausar jogo"
                className="w-11 h-11 rounded-xl bg-[#0f1412]/90 border border-[#33413a] text-slate-200 hover:border-[#f472b6] flex items-center justify-center cursor-pointer"
              >
                <Pause className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="flex flex-col items-center gap-3">
            {catchBanner && (
              <div className="px-5 py-2 rounded-xl bg-[#16202e]/82 backdrop-blur-md border-2 border-[#38bdf8] text-[#e0f2fe] font-display font-bold text-sm shadow-lg">
                {catchBanner}
              </div>
            )}

            {nearbyPrompt && !activeDialogue && !showBoxModal && !activeFishingFish && !showQuestsPanel && (
              <button
                onClick={triggerInteract}
                className="pointer-events-auto min-h-11 px-5 py-2.5 rounded-xl bg-[#1f1522]/95 border-2 border-[#f472b6] text-pink-100 font-semibold text-sm shadow-lg cursor-pointer hover:bg-[#2d1c30]"
              >
                {nearbyPrompt}
              </button>
            )}

            {isTouchDevice && !activeDialogue && !showBoxModal && !activeFishingFish && !showQuestsPanel && (
              <div className="w-full flex items-end justify-between px-2 pb-2">
                <div
                  ref={joyZoneRef}
                  onTouchStart={handleJoyMove}
                  onTouchMove={handleJoyMove}
                  onTouchEnd={handleJoyEnd}
                  onTouchCancel={handleJoyEnd}
                  className="w-28 h-28 rounded-full bg-white/10 border-2 border-white/25 relative pointer-events-auto touch-none"
                >
                  <div
                    ref={joyKnobRef}
                    className="w-12 h-12 rounded-full bg-[#ffb7ce]/85 border-2 border-white absolute top-7 left-7"
                  />
                </div>
                <button
                  onClick={triggerInteract}
                  className="w-18 h-18 rounded-full bg-[#ff5c8a]/90 border-2 border-white text-white font-display font-bold text-xs pointer-events-auto shadow-lg"
                >
                  INTERAGIR
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Stardew-style Fishing Minigame */}
      {activeFishingFish && (
        <FishingMinigame
          fish={activeFishingFish}
          hasGoldenBobber={snapshot.sideQuests.master_angler === 'done'}
          onSuccess={(fish) => {
            const s = simRef.current;
            s.caughtFish[fish.id] = (s.caughtFish[fish.id] || 0) + 1;
            s.player.fishingPhase = 'idle';
            setActiveFishingFish(null);
            spawnBurst(s.player.x + (s.player.facingLeft ? -45 : 45), s.player.y, '#38bdf8', 22);
            showTimedBanner(`${fish.emoji} Pescou: ${fish.name}!`);
            syncSnapshot();
          }}
          onEscape={() => {
            simRef.current.player.fishingPhase = 'idle';
            setActiveFishingFish(null);
            showTimedBanner('O peixe soltou do anzol...');
            syncSnapshot();
          }}
        />
      )}

      {/* Side Quests & Fish Collection Panel */}
      {showQuestsPanel && (
        <SideQuestsPanel
          sideQuests={snapshot.sideQuests}
          caughtFish={snapshot.caughtFish}
          cropsCollected={snapshot.cropsCollected}
          oresCollected={snapshot.oresCollected}
          pelicanHousesVisited={pelicanHousesVisited}
          social={socialSnapshot}
          onClose={() => setShowQuestsPanel(false)}
        />
      )}

      {activeDialogue && (
        <VisualNovelDialogue
          lines={activeDialogue}
          onOpenLiveVoice={(char) => {
            setActiveDialogue(null);
            dialogueCallbackRef.current = null;
            setLiveVoiceCharacter(char);
          }}
          onComplete={() => {
            setActiveDialogue(null);
            if (dialogueCallbackRef.current) {
              const cb = dialogueCallbackRef.current;
              dialogueCallbackRef.current = null;
              cb();
            }
          }}
        />
      )}

      {liveVoiceCharacter && (
        <LiveVoiceModal
          initialCharacter={liveVoiceCharacter}
          onClose={() => setLiveVoiceCharacter(null)}
        />
      )}

      {showBoxModal && (
        <MysteriousBoxModal
          onClose={() => setShowBoxModal(false)}
          onUnlock={() => {
            setShowBoxModal(false);
            const s = simRef.current;
            const homeRituals = Object.values(s.homeProgress).filter(
              (home) => home.cooked && home.eaten && home.bathed && home.rested
            ).length;
            onReachCinematic(createChapterEndingContext({
              sideQuests: s.sideQuests,
              social: getSocialSnapshot(socialLifeRef.current),
              visitedHouses: s.visitedHouses.size,
              totalHouses: HOUSES.length,
              homeRituals,
              villageEchoes: s.discoveredVillageEchoes.size,
            }));
          }}
        />
      )}

      {paused && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-5">
          <div className="w-full max-w-sm bg-[#16111c] border-2 border-[#ff8da1] rounded-3xl p-7 text-center text-white shadow-2xl">
            <h2 className="font-display font-bold text-2xl text-[#ffb7ce] mb-2">Jogo Pausado</h2>
            <p className="text-slate-300 text-sm mb-6">{snapshot.questText}</p>
            <div className="flex flex-col gap-3">
              <button
                onClick={() => setPaused(false)}
                className="min-h-11 px-6 py-2.5 rounded-xl bg-[#ff5c8a] hover:bg-[#ff477b] text-white font-semibold flex items-center justify-center gap-2 cursor-pointer"
              >
                <Play className="w-4 h-4 fill-current" />
                <span>Continuar</span>
              </button>
              <button
                onClick={onExitToTitle}
                className="min-h-11 px-6 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold flex items-center justify-center gap-2 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Voltar ao Início</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
