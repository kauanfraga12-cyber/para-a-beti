import {
  BETI_EXPRESSION_SPRITES,
  BETI_HERO_PORTRAIT,
  BETI_MONSTER_SHEET_URL,
  COHESIVE_MASTER_SHEET_URL,
  CabinSpriteKind,
  HORROR_EXPANSION_SHEET_URL,
  HOUSE_INTERIOR_ATLAS_URL,
  INDOOR_PROPS_SHEET_URL,
  INTERIOR_BASE_SHEET_URL,
  NPC_CUTSCENE_SHEET_URL,
  NPC_STICKERS_URL,
  NpcId,
  OUTDOOR_BASE_SHEET_URL,
  PELICAN_NPC_SPRITE_URLS,
  PelicanNpcId,
  TreeKind,
} from '../types/game';

export interface ProcessedSprite {
  canvas: HTMLCanvasElement;
  width: number;
  height: number;
  dataUrl?: string;
}

export interface BetiPixelFrames {
  down: ProcessedSprite[]; // [idle, walk1, walk2]
  up: ProcessedSprite[]; // [idle, walk1, walk2]
  left: ProcessedSprite[]; // [walk1, walk2]
  right: ProcessedSprite[]; // [walk1, walk2]
}

export interface EnvSprites {
  tiles: {
    grass: ProcessedSprite;
    grassMud: ProcessedSprite;
    grassFlower1: ProcessedSprite;
    grassFlower2: ProcessedSprite;
    dirtCross: ProcessedSprite;
    dirtCrossAlt: ProcessedSprite;
    dirtVert: ProcessedSprite;
    dirtHoriz: ProcessedSprite;
    dirtTee: ProcessedSprite;
    cobbleVert: ProcessedSprite;
    brokenStoneVert: ProcessedSprite;
    bridgeWood: ProcessedSprite;
    bridgeGrass: ProcessedSprite;
    shoreRightStone: ProcessedSprite;
    shoreRightCurve: ProcessedSprite;
    shoreBottomGrass: ProcessedSprite;
    shoreDiagBR: ProcessedSprite;
    shoreDiagBL: ProcessedSprite;
    pondEdgeTop: ProcessedSprite;
    pondEdgeDiagBR: ProcessedSprite;
    pondEdgeCorner: ProcessedSprite;
    pondEdgeCurve: ProcessedSprite;
    dockCapLeft: ProcessedSprite;
    dockCapRight: ProcessedSprite;
  };
  cabins: Record<CabinSpriteKind, ProcessedSprite>;
  trees: Record<TreeKind, ProcessedSprite>;
  deadTreeSmall: ProcessedSprite;
  foliage: {
    bush: ProcessedSprite;
    bushAlt: ProcessedSprite;
    berryBush1: ProcessedSprite;
    berryBush2: ProcessedSprite;
    brambles: ProcessedSprite;
    bramblesAlt: ProcessedSprite;
    mushrooms: ProcessedSprite;
    mushroomSingle: ProcessedSprite;
    bioMushrooms: ProcessedSprite;
    bioMushroomsGreen: ProcessedSprite;
    reeds: ProcessedSprite;
    rock1: ProcessedSprite;
    rock2: ProcessedSprite;
    log: ProcessedSprite;
  };
  props: {
    lanternOff: ProcessedSprite;
    lanternOn: ProcessedSprite;
    lampPost: ProcessedSprite;
    fenceLong: ProcessedSprite;
    fenceBroken: ProcessedSprite;
    signArrow: ProcessedSprite;
    signFlat: ProcessedSprite;
    signCross: ProcessedSprite;
    bench: ProcessedSprite;
    barrels: ProcessedSprite;
    crate: ProcessedSprite;
    crateSmall: ProcessedSprite;
    well: ProcessedSprite;
    dockVert: ProcessedSprite;
    dockHoriz: ProcessedSprite;
    bridgeRails: ProcessedSprite;
    cave: ProcessedSprite;
    wagon: ProcessedSprite;
    tombstones: ProcessedSprite[];
    campfire: ProcessedSprite;
    totem: ProcessedSprite;
    mailboxWood: ProcessedSprite;
    mailboxMetal: ProcessedSprite;
    buriedChest: ProcessedSprite;
  };
}

export interface InteriorSprites {
  roomBackdrop: ProcessedSprite;
  kitchenStove: ProcessedSprite;
  kitchenCounter: ProcessedSprite;
  kitchenPantry: ProcessedSprite;
  kitchenHangingPots: ProcessedSprite;
  kitchenIsland: ProcessedSprite;
  kitchenPrepTable: ProcessedSprite;
  kitchenJars: ProcessedSprite;
  bedroomSingleBed: ProcessedSprite;
  bedroomGreenBed: ProcessedSprite;
  bedroomBlueBed: ProcessedSprite;
  bedroomRoseBed: ProcessedSprite;
  bedroomWardrobe: ProcessedSprite;
  bedroomDresser: ProcessedSprite;
  bedroomChest: ProcessedSprite;
  bathroomTub: ProcessedSprite;
  bathroomSink: ProcessedSprite;
  bathroomScreen: ProcessedSprite;
  clock: ProcessedSprite;
  deskBell: ProcessedSprite;
  bookshelf: ProcessedSprite;
  cupboardPotions: ProcessedSprite;
  hearthLit: ProcessedSprite;
  hearthUnlit: ProcessedSprite;
  bellFrame: ProcessedSprite;
  chestGold: ProcessedSprite;
  crate: ProcessedSprite;
  barrel: ProcessedSprite;
  cupboard: ProcessedSprite;
  mysteryBox: ProcessedSprite;
  twigPedestal: ProcessedSprite;
  tomeOpen: ProcessedSprite;
  mirrorOval: ProcessedSprite;
  mirrorRect: ProcessedSprite;
  scrollsWall: ProcessedSprite;
  herbsHanging: ProcessedSprite;
  bookOpenFloor: ProcessedSprite;
  chairWood: ProcessedSprite;
  lanternTable: ProcessedSprite;
  wallLanterns: ProcessedSprite;
  potionCluster: ProcessedSprite;
}

export interface CohesiveEffectsSprites {
  reactions: {
    scared: ProcessedSprite;
    angry: ProcessedSprite;
    crying: ProcessedSprite;
    dramatic: ProcessedSprite;
  };
  puddleRipples: [ProcessedSprite, ProcessedSprite];
  bushRustle: ProcessedSprite;
  fishingBobber: ProcessedSprite;
  monsterReachBox: ProcessedSprite;
}

interface SheetData {
  canvas: HTMLCanvasElement;
  w: number;
  h: number;
  data: Uint8ClampedArray;
  bgR: number;
  bgG: number;
  bgB: number;
}

const sheetCache = new Map<string, Promise<SheetData>>();

let cachedBetiFrames: BetiPixelFrames | null = null;
let betiFramesPromise: Promise<BetiPixelFrames> | null = null;

let cachedChibiSprite: ProcessedSprite | null = null;
let chibiPromise: Promise<ProcessedSprite> | null = null;

let cachedMonsterFrames: ProcessedSprite[] | null = null;
let monsterPromise: Promise<ProcessedSprite[]> | null = null;

let cachedEnvSprites: EnvSprites | null = null;
let envPromise: Promise<EnvSprites> | null = null;

let cachedInteriorSprites: InteriorSprites | null = null;
let interiorPromise: Promise<InteriorSprites> | null = null;

export interface NpcCutsceneAssets {
  npcs: {
    lanternKeeper: ProcessedSprite[];
    herbalist: ProcessedSprite[];
    traveler: ProcessedSprite[];
  };
  cutscenes: {
    forest: ProcessedSprite;
    cabin: ProcessedSprite;
  };
  vulto: [ProcessedSprite, ProcessedSprite];
}

let cachedCohesiveEffects: CohesiveEffectsSprites | null = null;
let cohesiveEffectsPromise: Promise<CohesiveEffectsSprites> | null = null;

let cachedNpcCutsceneAssets: NpcCutsceneAssets | null = null;
let npcCutscenePromise: Promise<NpcCutsceneAssets> | null = null;

let cachedNpcSprites: Record<NpcId, ProcessedSprite> | null = null;
let npcPromise: Promise<Record<NpcId, ProcessedSprite>> | null = null;

function loadSheet(url: string): Promise<SheetData> {
  const existing = sheetCache.get(url);
  if (existing) return existing;

  const p = new Promise<SheetData>((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const w = img.naturalWidth || 1376;
      const h = img.naturalHeight || 768;
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        reject(new Error(`No 2D context for ${url}`));
        return;
      }
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(img, 0, 0, w, h);
      const imgData = ctx.getImageData(0, 0, w, h);
      const d = imgData.data;
      // Sample top-left slate corner pixel (#2a3338)
      const idx = (4 * w + 4) * 4;
      resolve({
        canvas,
        w,
        h,
        data: d,
        bgR: d[idx],
        bgG: d[idx + 1],
        bgB: d[idx + 2],
      });
    };
    img.onerror = () => reject(new Error(`Failed to load sheet: ${url}`));
    img.src = url;
  });

  sheetCache.set(url, p);
  return p;
}

function isSlateColor(
  r: number,
  g: number,
  b: number,
  bgR: number,
  bgG: number,
  bgB: number,
  distSqMax = 215
): boolean {
  const dr = r - bgR;
  const dg = g - bgG;
  const db = b - bgB;
  return dr * dr + dg * dg + db * db <= distSqMax;
}

/**
 * Extracts a rectangular region from a #2a3338 sheet using border flood-fill + optional
 * interior slate hole clearing (safe for black pixel outlines and dark wood/stone).
 */
function extractSlateSprite(
  sheet: SheetData,
  sx: number,
  sy: number,
  sw: number,
  sh: number,
  opts: {
    trim?: boolean;
    clearInternalSlate?: boolean;
    targetMaxH?: number;
  } = {}
): ProcessedSprite {
  const { trim = true, clearInternalSlate = true, targetMaxH = 0 } = opts;
  const x0 = Math.max(0, Math.floor(sx));
  const y0 = Math.max(0, Math.floor(sy));
  const cw = Math.max(1, Math.min(sheet.w - x0, Math.floor(sw)));
  const ch = Math.max(1, Math.min(sheet.h - y0, Math.floor(sh)));

  const off = document.createElement('canvas');
  off.width = cw;
  off.height = ch;
  const ctx = off.getContext('2d');
  if (!ctx) return { canvas: off, width: cw, height: ch };

  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(sheet.canvas, x0, y0, cw, ch, 0, 0, cw, ch);
  const imgData = ctx.getImageData(0, 0, cw, ch);
  const data = imgData.data;

  const { bgR, bgG, bgB } = sheet;
  const isBg = (pIdx: number, thresh = 230) =>
    isSlateColor(data[pIdx], data[pIdx + 1], data[pIdx + 2], bgR, bgG, bgB, thresh);

  const visited = new Uint8Array(cw * ch);
  const stack = new Int32Array(cw * ch);
  let sp = 0;

  const pushIfBg = (x: number, y: number) => {
    const pos = y * cw + x;
    if (!visited[pos] && isBg(pos * 4, 240)) {
      visited[pos] = 1;
      stack[sp++] = pos;
    }
  };

  for (let x = 0; x < cw; x++) {
    pushIfBg(x, 0);
    pushIfBg(x, ch - 1);
  }
  for (let y = 0; y < ch; y++) {
    pushIfBg(0, y);
    pushIfBg(cw - 1, y);
  }

  while (sp > 0) {
    const pos = stack[--sp];
    data[pos * 4 + 3] = 0;
    const x = pos % cw;
    const y = (pos - x) / cw;

    if (x > 0 && !visited[pos - 1] && isBg((pos - 1) * 4, 235)) {
      visited[pos - 1] = 1;
      stack[sp++] = pos - 1;
    }
    if (x < cw - 1 && !visited[pos + 1] && isBg((pos + 1) * 4, 235)) {
      visited[pos + 1] = 1;
      stack[sp++] = pos + 1;
    }
    if (y > 0 && !visited[pos - cw] && isBg((pos - cw) * 4, 235)) {
      visited[pos - cw] = 1;
      stack[sp++] = pos - cw;
    }
    if (y < ch - 1 && !visited[pos + cw] && isBg((pos + cw) * 4, 235)) {
      visited[pos + cw] = 1;
      stack[sp++] = pos + cw;
    }
  }

  // Punch enclosed slate-teal background holes (e.g. between legs, watchtower frame, fence pickets)
  if (clearInternalSlate) {
    for (let i = 0; i < cw * ch; i++) {
      if (visited[i]) continue;
      const pIdx = i * 4;
      const r = data[pIdx];
      const g = data[pIdx + 1];
      const b = data[pIdx + 2];
      // Strict #2a3338 hue match (b >= r + 6) so dark neutral stone & black outlines stay 100% opaque
      if (b - r >= 6 && g - r >= 3 && isSlateColor(r, g, b, bgR, bgG, bgB, 115)) {
        visited[i] = 1;
        data[pIdx + 3] = 0;
      }
    }
  }

  // Clean 1px JPEG compression fringe directly bordering removed slate background
  for (let y = 1; y < ch - 1; y++) {
    for (let x = 1; x < cw - 1; x++) {
      const pos = y * cw + x;
      if (visited[pos]) continue;
      if (visited[pos - 1] || visited[pos + 1] || visited[pos - cw] || visited[pos + cw]) {
        const idx = pos * 4;
        const r = data[idx];
        const g = data[idx + 1];
        const b = data[idx + 2];
        if (b >= r && isSlateColor(r, g, b, bgR, bgG, bgB, 340)) {
          data[idx + 3] = Math.floor(data[idx + 3] * 0.35);
        }
      }
    }
  }

  ctx.putImageData(imgData, 0, 0);

  let minX = 0;
  let minY = 0;
  let maxX = cw - 1;
  let maxY = ch - 1;

  if (trim) {
    minX = cw;
    minY = ch;
    maxX = 0;
    maxY = 0;
    for (let y = 0; y < ch; y++) {
      for (let x = 0; x < cw; x++) {
        if (data[(y * cw + x) * 4 + 3] > 32) {
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (y < minY) minY = y;
          if (y > maxY) maxY = y;
        }
      }
    }
    if (maxX < minX || maxY < minY) {
      minX = 0;
      minY = 0;
      maxX = cw - 1;
      maxY = ch - 1;
    }
  }

  const cropW = Math.max(1, maxX - minX + 1);
  const cropH = Math.max(1, maxY - minY + 1);
  const scale = targetMaxH > 0 && cropH > targetMaxH ? targetMaxH / cropH : 1;
  const outW = Math.max(1, Math.round(cropW * scale));
  const outH = Math.max(1, Math.round(cropH * scale));

  const out = document.createElement('canvas');
  out.width = outW;
  out.height = outH;
  const octx = out.getContext('2d');
  if (octx) {
    octx.imageSmoothingEnabled = false;
    octx.drawImage(off, minX, minY, cropW, cropH, 0, 0, outW, outH);
  }
  return { canvas: out, width: outW, height: outH };
}

/**
 * Extracts a solid opaque crop (for seamless terrain tiles & interior backdrop).
 */
function extractSolidRegion(
  sheet: SheetData,
  sx: number,
  sy: number,
  sw: number,
  sh: number
): ProcessedSprite {
  const w = Math.max(1, Math.round(sw));
  const h = Math.max(1, Math.round(sh));
  const out = document.createElement('canvas');
  out.width = w;
  out.height = h;
  const octx = out.getContext('2d');
  if (octx) {
    octx.imageSmoothingEnabled = false;
    octx.drawImage(sheet.canvas, Math.round(sx), Math.round(sy), w, h, 0, 0, w, h);
  }
  return { canvas: out, width: w, height: h };
}

/**
 * Automatically detects exact cell boundaries of a cols x rows tile grid separated by #2a3338 gutters.
 */
function detectGridCells(
  sheet: SheetData,
  rx: number,
  ry: number,
  rw: number,
  rh: number,
  cols: number,
  rows: number
): { x: number; y: number; w: number; h: number }[][] {
  const { data, w: fullW, bgR, bgG, bgB } = sheet;

  const findBands = (
    start: number,
    len: number,
    isHoriz: boolean,
    crossStart: number,
    crossLen: number,
    expected: number
  ): [number, number][] => {
    const scores = new Float32Array(len);
    for (let i = 0; i < len; i++) {
      let nonBg = 0;
      for (let j = 0; j < crossLen; j += 2) {
        const x = isHoriz ? start + i : crossStart + j;
        const y = isHoriz ? crossStart + j : start + i;
        const idx = (y * fullW + x) * 4;
        if (!isSlateColor(data[idx], data[idx + 1], data[idx + 2], bgR, bgG, bgB, 175)) {
          nonBg++;
        }
      }
      scores[i] = nonBg / Math.max(1, crossLen / 2);
    }

    const bands: [number, number][] = [];
    let inBand = false;
    let bStart = 0;
    for (let i = 0; i < len; i++) {
      if (scores[i] > 0.42) {
        if (!inBand) {
          inBand = true;
          bStart = i;
        }
      } else if (inBand) {
        if (i - bStart >= 24) {
          bands.push([start + bStart + 1, start + i - 2]);
        }
        inBand = false;
      }
    }
    if (inBand && len - bStart >= 24) {
      bands.push([start + bStart + 1, start + len - 2]);
    }

    if (bands.length === expected) return bands;

    // Fallback uniform split inset by 6px
    const fallback: [number, number][] = [];
    const step = len / expected;
    for (let k = 0; k < expected; k++) {
      fallback.push([
        Math.round(start + k * step + 6),
        Math.round(start + (k + 1) * step - 6),
      ]);
    }
    return fallback;
  };

  const colBands = findBands(rx, rw, true, ry, rh, cols);
  const rowBands = findBands(ry, rh, false, rx, rw, rows);

  return rowBands.map(([y0, y1]) =>
    colBands.map(([x0, x1]) => ({
      x: x0,
      y: y0,
      w: Math.max(16, x1 - x0 + 1),
      h: Math.max(16, y1 - y0 + 1),
    }))
  );
}

/**
 * Splits a horizontal row of isolated sprites separated by #2a3338 gaps into exact bounding ranges.
 */
function splitHorizontalIslands(
  sheet: SheetData,
  rx: number,
  ry: number,
  rw: number,
  rh: number,
  expectedCount: number
): [number, number][] {
  const { data, w: fullW, bgR, bgG, bgB } = sheet;
  const active = new Uint8Array(rw);

  for (let i = 0; i < rw; i++) {
    const x = rx + i;
    let hits = 0;
    for (let y = ry; y < ry + rh; y += 2) {
      const idx = (y * fullW + x) * 4;
      if (!isSlateColor(data[idx], data[idx + 1], data[idx + 2], bgR, bgG, bgB, 195)) {
        hits++;
        if (hits >= 3) break;
      }
    }
    active[i] = hits >= 3 ? 1 : 0;
  }

  const raw: [number, number][] = [];
  let inSeg = false;
  let segStart = 0;
  for (let i = 0; i < rw; i++) {
    if (active[i]) {
      if (!inSeg) {
        inSeg = true;
        segStart = i;
      }
    } else if (inSeg) {
      if (i - segStart >= 24) {
        raw.push([Math.max(rx, rx + segStart - 4), Math.min(rx + rw, rx + i + 4)]);
      }
      inSeg = false;
    }
  }
  if (inSeg && rw - segStart >= 24) {
    raw.push([Math.max(rx, rx + segStart - 4), rx + rw]);
  }

  if (raw.length === expectedCount) return raw;

  const fallback: [number, number][] = [];
  const step = rw / expectedCount;
  for (let k = 0; k < expectedCount; k++) {
    fallback.push([Math.round(rx + k * step), Math.round(rx + (k + 1) * step)]);
  }
  return fallback;
}

function mirrorSprite(sp: ProcessedSprite): ProcessedSprite {
  const out = document.createElement('canvas');
  out.width = sp.width;
  out.height = sp.height;
  const ctx = out.getContext('2d');
  if (ctx) {
    ctx.imageSmoothingEnabled = false;
    ctx.translate(sp.width, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(sp.canvas, 0, 0);
  }
  return { canvas: out, width: sp.width, height: sp.height };
}

/**
 * Loads Beti's crisp 16-bit 4-directional walk & idle sprite frames from beti_monster_sheet.
 */
export function loadBetiPixelFrames(): Promise<BetiPixelFrames> {
  if (cachedBetiFrames) return Promise.resolve(cachedBetiFrames);
  if (betiFramesPromise) return betiFramesPromise;

  betiFramesPromise = loadSheet(BETI_MONSTER_SHEET_URL).then((sheet) => {
    const slots = splitHorizontalIslands(sheet, 0, 8, sheet.w, 232, 8);
    const extracted = slots.map(([x0, x1]) =>
      extractSlateSprite(sheet, x0, 8, x1 - x0, 232, {
        trim: true,
        clearInternalSlate: true,
      })
    );

    const sideLeftMain = extracted[6];
    const sideRightMain = extracted[7];

    const frames: BetiPixelFrames = {
      down: [extracted[0], extracted[1], extracted[2]],
      up: [extracted[3], extracted[4], extracted[5]],
      left: [sideLeftMain, mirrorSprite(sideRightMain)],
      right: [sideRightMain, mirrorSprite(sideLeftMain)],
    };

    if (frames.down[0]) {
      frames.down[0].dataUrl = frames.down[0].canvas.toDataURL('image/png');
    }
    cachedBetiFrames = frames;
    return frames;
  });

  return betiFramesPromise;
}

export function loadBetiChibiSprite(): Promise<ProcessedSprite> {
  if (cachedChibiSprite) return Promise.resolve(cachedChibiSprite);
  if (chibiPromise) return chibiPromise;

  chibiPromise = loadBetiPixelFrames().then((frames) => {
    const front = frames.down[0];
    if (!front.dataUrl) {
      front.dataUrl = front.canvas.toDataURL('image/png');
    }
    cachedChibiSprite = front;
    return front;
  });

  return chibiPromise;
}

/**
 * Loads the 4 Shadow Monster frames (looming -> hunched -> kneeling -> crouching/reaching).
 */
export function loadMonsterFrames(): Promise<ProcessedSprite[]> {
  if (cachedMonsterFrames) return Promise.resolve(cachedMonsterFrames);
  if (monsterPromise) return monsterPromise;

  monsterPromise = loadSheet(BETI_MONSTER_SHEET_URL).then((sheet) => {
    const slots = splitHorizontalIslands(sheet, 0, 252, sheet.w, sheet.h - 252, 4);
    const frames = slots.map(([x0, x1]) =>
      extractSlateSprite(sheet, x0, 252, x1 - x0, sheet.h - 252, {
        trim: true,
        clearInternalSlate: true,
      })
    );
    cachedMonsterFrames = frames;
    return frames;
  });

  return monsterPromise;
}

/**
 * Loads all modular terrain tiles, 10 dark cabins/structures, trees, foliage, and props
 * from both outdoor pixel-art sprite sheets.
 */
export function loadEnvSprites(): Promise<EnvSprites> {
  if (cachedEnvSprites) return Promise.resolve(cachedEnvSprites);
  if (envPromise) return envPromise;

  envPromise = Promise.all([
    loadSheet(OUTDOOR_BASE_SHEET_URL),
    loadSheet(HORROR_EXPANSION_SHEET_URL),
  ]).then(([base, exp]) => {
    const baseGrid = detectGridCells(base, 6, 6, 650, 410, 5, 3);
    const expGrid = detectGridCells(exp, 6, 6, 660, 380, 5, 3);

    const tileFrom = (
      sheet: SheetData,
      g: { x: number; y: number; w: number; h: number }[][],
      r: number,
      c: number
    ) => {
      const cell = g[r][c];
      return extractSolidRegion(sheet, cell.x, cell.y, cell.w, cell.h);
    };

    const spBase = (x: number, y: number, w: number, h: number) =>
      extractSlateSprite(base, x, y, w, h, { trim: true, clearInternalSlate: true });
    const spExp = (x: number, y: number, w: number, h: number) =>
      extractSlateSprite(exp, x, y, w, h, { trim: true, clearInternalSlate: true });

    const env: EnvSprites = {
      tiles: {
        grass: tileFrom(base, baseGrid, 0, 0),
        grassMud: tileFrom(base, baseGrid, 0, 1),
        grassFlower1: tileFrom(exp, expGrid, 0, 0),
        grassFlower2: tileFrom(exp, expGrid, 0, 1),
        dirtCross: tileFrom(base, baseGrid, 1, 1),
        dirtCrossAlt: tileFrom(exp, expGrid, 1, 1),
        dirtVert: tileFrom(base, baseGrid, 2, 1),
        dirtHoriz: tileFrom(exp, expGrid, 1, 0),
        dirtTee: tileFrom(exp, expGrid, 0, 2),
        cobbleVert: tileFrom(base, baseGrid, 0, 3),
        brokenStoneVert: tileFrom(exp, expGrid, 0, 3),
        bridgeWood: tileFrom(base, baseGrid, 1, 3),
        bridgeGrass: tileFrom(base, baseGrid, 1, 0),
        shoreRightStone: tileFrom(base, baseGrid, 0, 4),
        shoreRightCurve: tileFrom(base, baseGrid, 1, 4),
        shoreBottomGrass: tileFrom(base, baseGrid, 2, 0),
        shoreDiagBR: tileFrom(base, baseGrid, 2, 3),
        shoreDiagBL: tileFrom(base, baseGrid, 2, 4),
        pondEdgeTop: tileFrom(exp, expGrid, 2, 0),
        pondEdgeDiagBR: tileFrom(exp, expGrid, 2, 2),
        pondEdgeCorner: tileFrom(exp, expGrid, 2, 3),
        pondEdgeCurve: tileFrom(exp, expGrid, 2, 4),
        dockCapLeft: tileFrom(exp, expGrid, 1, 3),
        dockCapRight: tileFrom(exp, expGrid, 1, 4),
      },
      cabins: {
        cabinWideUnlit: spBase(665, 2, 318, 194),
        cabinTallDoor: spBase(985, 2, 205, 196),
        cabinTallPorch: spBase(1190, 2, 184, 196),
        cabinWidePorch: spBase(665, 196, 318, 192),
        cabinMedLitLeft: spBase(985, 198, 205, 190),
        cabinMedLitRight: spBase(1190, 198, 184, 190),
        huntingCabin: spExp(685, 5, 345, 206),
        watchtower: spExp(1085, 5, 265, 232),
        ruinedChapel: spExp(705, 212, 295, 228),
        pumpkinCottage: spExp(1005, 238, 365, 208),
      },
      trees: {
        pine: spBase(2, 412, 212, 190),
        oak: spBase(196, 410, 190, 196),
        dead: spBase(500, 395, 155, 196),
        willow: spExp(5, 390, 285, 276),
        autumn: spExp(290, 395, 245, 258),
      },
      deadTreeSmall: spBase(2, 596, 122, 170),
      foliage: {
        bush: spBase(556, 580, 118, 98),
        bushAlt: spBase(382, 432, 114, 96),
        berryBush1: spExp(235, 650, 148, 112),
        berryBush2: spExp(385, 650, 148, 112),
        brambles: spBase(382, 528, 184, 86),
        bramblesAlt: spBase(396, 676, 166, 86),
        mushrooms: spBase(326, 610, 76, 66),
        mushroomSingle: spBase(126, 710, 44, 48),
        bioMushrooms: spExp(535, 418, 132, 186),
        bioMushroomsGreen: spExp(35, 668, 105, 95),
        reeds: spExp(535, 605, 135, 158),
        rock1: spBase(242, 615, 82, 70),
        rock2: spBase(426, 612, 128, 72),
        log: spBase(248, 676, 148, 86),
      },
      props: {
        lanternOff: spBase(685, 405, 64, 96),
        lanternOn: spBase(685, 500, 64, 92),
        lampPost: spBase(1110, 400, 82, 136),
        fenceLong: spBase(815, 420, 205, 78),
        fenceBroken: spBase(815, 505, 98, 78),
        signArrow: spBase(1025, 400, 82, 158),
        signFlat: spBase(1195, 400, 62, 162),
        signCross: spBase(1260, 400, 54, 162),
        bench: spBase(920, 595, 92, 68),
        barrels: spBase(685, 590, 122, 74),
        crate: spBase(810, 595, 60, 68),
        crateSmall: spBase(870, 600, 48, 62),
        well: spBase(1082, 536, 116, 128),
        dockVert: spBase(680, 665, 108, 101),
        dockHoriz: spBase(790, 665, 132, 101),
        bridgeRails: spBase(925, 665, 132, 101),
        cave: spBase(1185, 595, 188, 170),
        wagon: spExp(690, 445, 262, 182),
        tombstones: [
          spExp(935, 445, 102, 138),
          spExp(1038, 445, 118, 138),
          spExp(705, 605, 102, 158),
          spExp(805, 595, 112, 162),
        ],
        campfire: spExp(920, 585, 144, 172),
        totem: spExp(1065, 545, 134, 216),
        mailboxWood: spExp(1165, 445, 66, 168),
        mailboxMetal: spExp(1298, 445, 70, 168),
        buriedChest: spExp(1195, 622, 174, 140),
      },
    };

    cachedEnvSprites = env;
    return env;
  });

  return envPromise;
}

/**
 * Loads the dark wooden cabin interior backdrop and all standalone isolated indoor furniture & prop sprites.
 */
export function loadInteriorSprites(): Promise<InteriorSprites> {
  if (cachedInteriorSprites) return Promise.resolve(cachedInteriorSprites);
  if (interiorPromise) return interiorPromise;

  interiorPromise = Promise.all([
    loadSheet(INTERIOR_BASE_SHEET_URL),
    loadSheet(INDOOR_PROPS_SHEET_URL),
    loadSheet(HOUSE_INTERIOR_ATLAS_URL),
  ]).then(([sheet, iso, atlas]) => {
    const sp = (x: number, y: number, w: number, h: number) =>
      extractSlateSprite(sheet, x, y, w, h, { trim: true, clearInternalSlate: true });
    const atlasSp = (x: number, y: number, w: number, h: number) =>
      extractSlateSprite(atlas, x, y, w, h, { trim: true, clearInternalSlate: true });

    const sliceRow = (y0: number, y1: number) => {
      const rh = y1 - y0;
      const slots = splitHorizontalIslands(iso, 0, y0, iso.w, rh, 5);
      return slots.map(([x0, x1]) =>
        extractSlateSprite(iso, x0, y0, x1 - x0, rh, {
          trim: true,
          clearInternalSlate: true,
        })
      );
    };

    const row1 = sliceRow(0, 276);
    const row2 = sliceRow(272, 502);
    const row3 = sliceRow(498, iso.h);

    const sprites: InteriorSprites = {
      roomBackdrop: extractSolidRegion(sheet, 20, 404, 642, 352),
      // User-provided worn-wood interior atlas, cropped without resampling.
      kitchenStove: atlasSp(716, 96, 145, 134),
      kitchenCounter: atlasSp(918, 126, 328, 104),
      kitchenPantry: atlasSp(1247, 37, 116, 195),
      kitchenHangingPots: atlasSp(852, 30, 146, 88),
      kitchenIsland: atlasSp(716, 246, 158, 125),
      kitchenPrepTable: atlasSp(1000, 242, 202, 128),
      kitchenJars: atlasSp(874, 267, 100, 103),
      bedroomSingleBed: atlasSp(716, 396, 104, 174),
      bedroomGreenBed: atlasSp(890, 391, 141, 175),
      bedroomBlueBed: atlasSp(192, 584, 174, 179),
      bedroomRoseBed: atlasSp(0, 584, 126, 180),
      bedroomWardrobe: atlasSp(1028, 396, 104, 162),
      bedroomDresser: atlasSp(1131, 396, 112, 158),
      bedroomChest: atlasSp(367, 536, 104, 94),
      bathroomTub: atlasSp(716, 664, 184, 104),
      bathroomSink: atlasSp(905, 570, 98, 196),
      bathroomScreen: atlasSp(1004, 594, 122, 174),
      // Row 1 of isolated standalone props: clock, writing desk, chair, bookshelf, stone hearth
      clock: row1[0],
      deskBell: row1[1],
      chairWood: row1[2],
      bookshelf: row1[3],
      hearthLit: row1[4],
      // Row 2 of isolated standalone props: bronze bell, twig stand, scrolls, wood chest, golden mystery box
      bellFrame: row2[0],
      twigPedestal: row2[1],
      scrollsWall: row2[2],
      chestGold: row2[3],
      mysteryBox: row2[4],
      // Row 3 of isolated standalone props: barrel, crate, wall lanterns, potion/herb bottles, dusty mirror
      barrel: row3[0],
      crate: row3[1],
      wallLanterns: row3[2],
      potionCluster: row3[3],
      mirrorRect: row3[4],
      // Complementary props from interior base sheet
      hearthUnlit: sp(1125, 236, 168, 158),
      cupboardPotions: sp(1225, 16, 124, 142),
      cupboard: sp(1115, 396, 118, 128),
      tomeOpen: sp(1005, 535, 88, 78),
      mirrorOval: sp(1105, 530, 68, 108),
      herbsHanging: sp(1190, 625, 134, 108),
      bookOpenFloor: sp(825, 660, 92, 92),
      lanternTable: sp(1190, 540, 44, 72),
    };

    cachedInteriorSprites = sprites;
    return sprites;
  });

  return interiorPromise;
}

/**
 * Shared corner flood-fill extractor for studio white-background NPC sprites.
 */
function extractWhiteBgSprite(
  img: HTMLImageElement,
  targetMaxH: number,
  pixelatedDownscale: boolean
): ProcessedSprite {
  const w = img.naturalWidth || 256;
  const h = img.naturalHeight || 256;
  const off = document.createElement('canvas');
  off.width = w;
  off.height = h;
  const ctx = off.getContext('2d');
  if (!ctx) return { canvas: off, width: w, height: h };

  ctx.drawImage(img, 0, 0, w, h);
  const imgData = ctx.getImageData(0, 0, w, h);
  const data = imgData.data;

  const isBgPixel = (idx: number): boolean => {
    const r = data[idx];
    const g = data[idx + 1];
    const b = data[idx + 2];
    const maxC = Math.max(r, g, b);
    const minC = Math.min(r, g, b);
    const lum = (r + g + b) / 3;
    return lum > 224 && maxC - minC < 34;
  };

  const visited = new Uint8Array(w * h);
  const stack = new Int32Array(w * h);
  let sp = 0;

  const pushIfBg = (x: number, y: number) => {
    const pos = y * w + x;
    if (!visited[pos] && isBgPixel(pos * 4)) {
      visited[pos] = 1;
      stack[sp++] = pos;
    }
  };

  for (let x = 0; x < w; x++) {
    pushIfBg(x, 0);
    pushIfBg(x, h - 1);
  }
  for (let y = 0; y < h; y++) {
    pushIfBg(0, y);
    pushIfBg(w - 1, y);
  }

  while (sp > 0) {
    const pos = stack[--sp];
    data[pos * 4 + 3] = 0;
    const x = pos % w;
    const y = (pos - x) / w;
    if (x > 0 && !visited[pos - 1] && isBgPixel((pos - 1) * 4)) {
      visited[pos - 1] = 1;
      stack[sp++] = pos - 1;
    }
    if (x < w - 1 && !visited[pos + 1] && isBgPixel((pos + 1) * 4)) {
      visited[pos + 1] = 1;
      stack[sp++] = pos + 1;
    }
    if (y > 0 && !visited[pos - w] && isBgPixel((pos - w) * 4)) {
      visited[pos - w] = 1;
      stack[sp++] = pos - w;
    }
    if (y < h - 1 && !visited[pos + w] && isBgPixel((pos + w) * 4)) {
      visited[pos + w] = 1;
      stack[sp++] = pos + w;
    }
  }

  ctx.putImageData(imgData, 0, 0);

  let minX = w, minY = h, maxX = 0, maxY = 0;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (data[(y * w + x) * 4 + 3] > 24) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }

  const cropW = Math.max(1, maxX - minX + 1);
  const cropH = Math.max(1, maxY - minY + 1);
  const scale = cropH > targetMaxH ? targetMaxH / cropH : 1;
  const outW = Math.max(1, Math.round(cropW * scale));
  const outH = Math.max(1, Math.round(cropH * scale));

  const finalCanvas = document.createElement('canvas');
  finalCanvas.width = outW;
  finalCanvas.height = outH;
  const fctx = finalCanvas.getContext('2d');
  if (fctx) {
    fctx.imageSmoothingEnabled = !pixelatedDownscale;
    fctx.drawImage(off, minX, minY, cropW, cropH, 0, 0, outW, outH);
  }

  return { canvas: finalCanvas, width: outW, height: outH };
}

const NPC_GRID_ORDER: NpcId[] = [
  'knight',
  'torchVillager',
  'ranger',
  'warrior',
  'witch',
  'wizard',
  'dwarf',
  'elder',
  'goblin',
];

export function loadNpcSprites(): Promise<Record<NpcId, ProcessedSprite>> {
  if (cachedNpcSprites) return Promise.resolve(cachedNpcSprites);
  if (npcPromise) return npcPromise;

  const loadStickers = new Promise<Partial<Record<NpcId, ProcessedSprite>>>((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const fullW = img.naturalWidth;
      const fullH = img.naturalHeight;
      const cellW = Math.floor(fullW / 3);
      const cellH = Math.floor(fullH / 3);
      const partial: Partial<Record<NpcId, ProcessedSprite>> = {};

      for (let idx = 0; idx < 9; idx++) {
        const col = idx % 3;
        const row = Math.floor(idx / 3);
        const sx = col * cellW;
        const sy = row * cellH;

        const off = document.createElement('canvas');
        off.width = cellW;
        off.height = cellH;
        const ctx = off.getContext('2d');
        if (!ctx) continue;

        ctx.drawImage(img, sx, sy, cellW, cellH, 0, 0, cellW, cellH);
        const imgData = ctx.getImageData(0, 0, cellW, cellH);
        const data = imgData.data;

        const isStickerBg = (pIdx: number): boolean => {
          const r = data[pIdx];
          const g = data[pIdx + 1];
          const b = data[pIdx + 2];
          const maxC = Math.max(r, g, b);
          const minC = Math.min(r, g, b);
          const lum = (r + g + b) / 3;
          return lum > 182 && maxC - minC < 34;
        };

        const visited = new Uint8Array(cellW * cellH);
        const stack = new Int32Array(cellW * cellH);
        let sp = 0;

        const pushIfBg = (x: number, y: number) => {
          const pos = y * cellW + x;
          if (!visited[pos] && isStickerBg(pos * 4)) {
            visited[pos] = 1;
            stack[sp++] = pos;
          }
        };

        for (let x = 0; x < cellW; x++) {
          pushIfBg(x, 0);
          pushIfBg(x, cellH - 1);
        }
        for (let y = 0; y < cellH; y++) {
          pushIfBg(0, y);
          pushIfBg(cellW - 1, y);
        }

        while (sp > 0) {
          const pos = stack[--sp];
          data[pos * 4 + 3] = 0;
          const x = pos % cellW;
          const y = (pos - x) / cellW;
          if (x > 0 && !visited[pos - 1] && isStickerBg((pos - 1) * 4)) {
            visited[pos - 1] = 1;
            stack[sp++] = pos - 1;
          }
          if (x < cellW - 1 && !visited[pos + 1] && isStickerBg((pos + 1) * 4)) {
            visited[pos + 1] = 1;
            stack[sp++] = pos + 1;
          }
          if (y > 0 && !visited[pos - cellW] && isStickerBg((pos - cellW) * 4)) {
            visited[pos - cellW] = 1;
            stack[sp++] = pos - cellW;
          }
          if (y < cellH - 1 && !visited[pos + cellW] && isStickerBg((pos + cellW) * 4)) {
            visited[pos + cellW] = 1;
            stack[sp++] = pos + cellW;
          }
        }

        for (let y = 1; y < cellH - 1; y++) {
          for (let x = 1; x < cellW - 1; x++) {
            const pos = y * cellW + x;
            if (visited[pos]) continue;
            const pIdx = pos * 4;
            const lum = (data[pIdx] + data[pIdx + 1] + data[pIdx + 2]) / 3;
            if (
              (visited[pos - 1] || visited[pos + 1] || visited[pos - cellW] || visited[pos + cellW]) &&
              lum > 180
            ) {
              data[pIdx + 3] = 0;
            }
          }
        }

        ctx.putImageData(imgData, 0, 0);

        let minX = cellW, minY = cellH, maxX = 0, maxY = 0;
        for (let y = 0; y < cellH; y++) {
          for (let x = 0; x < cellW; x++) {
            if (data[(y * cellW + x) * 4 + 3] > 25) {
              if (x < minX) minX = x;
              if (x > maxX) maxX = x;
              if (y < minY) minY = y;
              if (y > maxY) maxY = y;
            }
          }
        }

        const cropW = Math.max(1, maxX - minX + 1);
        const cropH = Math.max(1, maxY - minY + 1);
        const finalCanvas = document.createElement('canvas');
        finalCanvas.width = cropW;
        finalCanvas.height = cropH;
        const fctx = finalCanvas.getContext('2d');
        if (fctx) {
          fctx.drawImage(off, minX, minY, cropW, cropH, 0, 0, cropW, cropH);
        }

        partial[NPC_GRID_ORDER[idx]] = {
          canvas: finalCanvas,
          width: cropW,
          height: cropH,
          dataUrl: finalCanvas.toDataURL('image/png'),
        };
      }

      resolve(partial);
    };
    img.onerror = () => reject(new Error('Failed to load NPC stickers'));
    img.src = NPC_STICKERS_URL;
  });

  const pelicanIds: PelicanNpcId[] = ['mayor', 'pierre', 'clint', 'gunther'];
  const loadPelican = Promise.all(
    pelicanIds.map(
      (pid) =>
        new Promise<[PelicanNpcId, ProcessedSprite]>((resolve, reject) => {
          const img = new Image();
          img.crossOrigin = 'anonymous';
          img.onload = () => {
            const sp = extractWhiteBgSprite(img, 144, true);
            sp.dataUrl = sp.canvas.toDataURL('image/png');
            resolve([pid, sp]);
          };
          img.onerror = () => reject(new Error(`Failed to load Pelican NPC: ${pid}`));
          img.src = PELICAN_NPC_SPRITE_URLS[pid];
        })
    )
  );

  const loadCutsceneVillageNpcs = loadNpcCutsceneAssets().catch(() => null);

  npcPromise = Promise.all([loadStickers, loadPelican, loadCutsceneVillageNpcs]).then(
    ([stickerMap, pelicanEntries, cutsceneAssets]) => {
      const merged = { ...stickerMap } as Record<NpcId, ProcessedSprite>;
      for (const [pid, sp] of pelicanEntries) {
        merged[pid] = sp;
      }
      if (cutsceneAssets) {
        if (cutsceneAssets.npcs.lanternKeeper[0]) {
          merged.torchVillager = cutsceneAssets.npcs.lanternKeeper[0];
        }
        if (cutsceneAssets.npcs.herbalist[0]) {
          merged.witch = cutsceneAssets.npcs.herbalist[0];
        }
        if (cutsceneAssets.npcs.traveler[0]) {
          merged.elder = cutsceneAssets.npcs.traveler[0];
        }
      }
      cachedNpcSprites = merged;
      return merged;
    }
  );

  return npcPromise;
}

/**
 * Extracts a sprite surrounded by a uniform non-slate local background (such as dark pond water)
 * using border flood-fill sampled from the crop's top-left pixel.
 */
function extractLocalBgSprite(
  sheet: SheetData,
  sx: number,
  sy: number,
  sw: number,
  sh: number
): ProcessedSprite {
  const x0 = Math.max(0, Math.floor(sx));
  const y0 = Math.max(0, Math.floor(sy));
  const cw = Math.max(1, Math.min(sheet.w - x0, Math.floor(sw)));
  const ch = Math.max(1, Math.min(sheet.h - y0, Math.floor(sh)));

  const off = document.createElement('canvas');
  off.width = cw;
  off.height = ch;
  const ctx = off.getContext('2d');
  if (!ctx) return { canvas: off, width: cw, height: ch };

  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(sheet.canvas, x0, y0, cw, ch, 0, 0, cw, ch);
  const imgData = ctx.getImageData(0, 0, cw, ch);
  const data = imgData.data;

  const bgR = data[0];
  const bgG = data[1];
  const bgB = data[2];
  const isLocalBg = (pIdx: number) =>
    isSlateColor(data[pIdx], data[pIdx + 1], data[pIdx + 2], bgR, bgG, bgB, 420);

  const visited = new Uint8Array(cw * ch);
  const stack = new Int32Array(cw * ch);
  let sp = 0;

  const pushIfBg = (x: number, y: number) => {
    const pos = y * cw + x;
    if (!visited[pos] && isLocalBg(pos * 4)) {
      visited[pos] = 1;
      stack[sp++] = pos;
    }
  };

  for (let x = 0; x < cw; x++) {
    pushIfBg(x, 0);
    pushIfBg(x, ch - 1);
  }
  for (let y = 0; y < ch; y++) {
    pushIfBg(0, y);
    pushIfBg(cw - 1, y);
  }

  while (sp > 0) {
    const pos = stack[--sp];
    data[pos * 4 + 3] = 0;
    const x = pos % cw;
    const y = (pos - x) / cw;
    if (x > 0 && !visited[pos - 1] && isLocalBg((pos - 1) * 4)) {
      visited[pos - 1] = 1;
      stack[sp++] = pos - 1;
    }
    if (x < cw - 1 && !visited[pos + 1] && isLocalBg((pos + 1) * 4)) {
      visited[pos + 1] = 1;
      stack[sp++] = pos + 1;
    }
    if (y > 0 && !visited[pos - cw] && isLocalBg((pos - cw) * 4)) {
      visited[pos - cw] = 1;
      stack[sp++] = pos - cw;
    }
    if (y < ch - 1 && !visited[pos + cw] && isLocalBg((pos + cw) * 4)) {
      visited[pos + cw] = 1;
      stack[sp++] = pos + cw;
    }
  }

  let minX = cw;
  let minY = ch;
  let maxX = -1;
  let maxY = -1;
  for (let y = 0; y < ch; y++) {
    for (let x = 0; x < cw; x++) {
      if (data[(y * cw + x) * 4 + 3] > 20) {
        if (x < minX) minX = x;
        if (y < minY) minY = y;
        if (x > maxX) maxX = x;
        if (y > maxY) maxY = y;
      }
    }
  }
  ctx.putImageData(imgData, 0, 0);
  if (maxX < minX || maxY < minY) {
    return { canvas: off, width: cw, height: ch };
  }
  const tw = maxX - minX + 1;
  const th = maxY - minY + 1;
  const out = document.createElement('canvas');
  out.width = tw;
  out.height = th;
  const octx = out.getContext('2d');
  if (octx) {
    octx.imageSmoothingEnabled = false;
    octx.drawImage(off, minX, minY, tw, th, 0, 0, tw, th);
  }
  return { canvas: out, width: tw, height: th };
}

/**
 * Loads cohesive 16-bit Beti reactions, puddle ripples, rustling bush, fishing bobber,
 * and monster reaching-for-box sprite from the cohesive master sheet.
 */
export function loadCohesiveEffectsSprites(): Promise<CohesiveEffectsSprites> {
  if (cachedCohesiveEffects) return Promise.resolve(cachedCohesiveEffects);
  if (cohesiveEffectsPromise) return cohesiveEffectsPromise;

  cohesiveEffectsPromise = loadSheet(COHESIVE_MASTER_SHEET_URL).then((sheet) => {
    const reactionSlots = splitHorizontalIslands(sheet, 520, 46, 525, 136, 4);
    const reactionSprites = reactionSlots.map(([x0, x1]) => {
      const sp = extractSlateSprite(sheet, x0, 46, x1 - x0, 136, {
        trim: true,
        clearInternalSlate: true,
      });
      sp.dataUrl = sp.canvas.toDataURL('image/png');
      return sp;
    });

    const motionSlots = splitHorizontalIslands(sheet, 1045, 50, 327, 132, 4);
    const motionSprites = motionSlots.map(([x0, x1]) =>
      extractSlateSprite(sheet, x0, 50, x1 - x0, 132, {
        trim: true,
        clearInternalSlate: true,
      })
    );

    const fishingBobber = extractLocalBgSprite(sheet, 472, 256, 52, 54);

    const monsterSlots = splitHorizontalIslands(sheet, 0, 602, sheet.w, sheet.h - 602, 4);
    const reachBoxSlot = monsterSlots[3] || [Math.round(sheet.w * 0.72), sheet.w];
    const monsterReachBox = extractSlateSprite(
      sheet,
      reachBoxSlot[0],
      602,
      reachBoxSlot[1] - reachBoxSlot[0],
      sheet.h - 602,
      { trim: true, clearInternalSlate: true }
    );

    const res: CohesiveEffectsSprites = {
      reactions: {
        scared: reactionSprites[0],
        angry: reactionSprites[1],
        crying: reactionSprites[2],
        dramatic: reactionSprites[3],
      },
      puddleRipples: [motionSprites[0], motionSprites[1]],
      bushRustle: motionSprites[3] || motionSprites[2],
      fishingBobber,
      monsterReachBox,
    };

    cachedCohesiveEffects = res;
    return res;
  });

  return cohesiveEffectsPromise;
}

/**
 * Loads the 3 16-bit village NPCs (lantern-keeper, forest herbalist, weary traveler),
 * 2 conversation cutscene vignettes (rainy forest & lantern-lit cabin doorway),
 * and the 2 upright/crouching Shadow Vulto silhouettes from npc_cutscene_master_sheet.
 */
export function loadNpcCutsceneAssets(): Promise<NpcCutsceneAssets> {
  if (cachedNpcCutsceneAssets) return Promise.resolve(cachedNpcCutsceneAssets);
  if (npcCutscenePromise) return npcCutscenePromise;

  npcCutscenePromise = loadSheet(NPC_CUTSCENE_SHEET_URL).then((sheet) => {
    const sliceNpcGroup = (rx: number, rw: number) => {
      const slots = splitHorizontalIslands(sheet, rx, 256, rw, 166, 4);
      return slots.map(([x0, x1], idx) => {
        const sp = extractSlateSprite(sheet, x0, 256, x1 - x0, 166, {
          trim: true,
          clearInternalSlate: true,
        });
        if (idx === 0) {
          sp.dataUrl = sp.canvas.toDataURL('image/png');
        }
        return sp;
      });
    };

    const lanternKeeper = sliceNpcGroup(20, 392);
    const herbalist = sliceNpcGroup(452, 424);
    const traveler = sliceNpcGroup(912, 444);

    const forest = extractSolidRegion(sheet, 34, 492, 374, 258);
    forest.dataUrl = forest.canvas.toDataURL('image/png');

    const cabin = extractSolidRegion(sheet, 422, 492, 382, 258);
    cabin.dataUrl = cabin.canvas.toDataURL('image/png');

    const vultoSlots = splitHorizontalIslands(sheet, 840, 498, 516, 260, 2);
    const vultoSprites = vultoSlots.map(([x0, x1]) =>
      extractSlateSprite(sheet, x0, 498, x1 - x0, 260, {
        trim: true,
        clearInternalSlate: true,
      })
    );

    const assets: NpcCutsceneAssets = {
      npcs: {
        lanternKeeper,
        herbalist,
        traveler,
      },
      cutscenes: {
        forest,
        cabin,
      },
      vulto: [vultoSprites[0], vultoSprites[1] || vultoSprites[0]],
    };

    cachedNpcCutsceneAssets = assets;
    return assets;
  });

  return npcCutscenePromise;
}

export function preloadBetiAssets(): void {
  void loadBetiPixelFrames().catch(() => {});
  void loadMonsterFrames().catch(() => {});
  void loadEnvSprites().catch(() => {});
  void loadInteriorSprites().catch(() => {});
  void loadCohesiveEffectsSprites().catch(() => {});
  void loadNpcCutsceneAssets().catch(() => {});
  void loadNpcSprites().catch(() => {});

  const portraitUrls = [
    BETI_HERO_PORTRAIT,
    ...Object.values(BETI_EXPRESSION_SPRITES),
  ];
  for (const url of portraitUrls) {
    const img = new Image();
    img.src = url;
  }
}
