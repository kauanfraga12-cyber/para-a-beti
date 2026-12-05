import { BetiFacing, HouseDef, NpcId } from '../types/game';
import {
  BetiPixelFrames,
  CohesiveEffectsSprites,
  EnvSprites,
  InteriorSprites,
  ProcessedSprite,
} from '../utils/spriteLoader';
import {
  ANCIENT_FOSSIL_POS,
  AMBIENT_HOUSES,
  BRIDGE,
  BULLETIN_BOARD,
  CAT_ROCK,
  CAVE,
  CEMETERY_RECT,
  DWARF_HAMMER_POS,
  EAST_BRIDGES,
  FOLIAGE,
  FoliageDef,
  HIDING_BUSH,
  HOUSES,
  LAGO_SERENO,
  LANTERNS,
  LEWIS_SHORTS_POS,
  MYSTERY_BOX_POS,
  ORE_NODE_SPOTS,
  PELICAN_CROP_SPOTS,
  PELICAN_RIVER,
  PIER_RECT,
  PROPS,
  PropDef,
  RIVER,
  TOWN_FOUNTAIN,
  TREES,
  TreeDef,
  VILLAGE_GROUND_PATHS,
  WORLD_H,
  WORLD_W,
} from './villageData';

export interface DustPuff {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
}

export interface ChimneySmoke {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  r: number;
}

type GlowColorKey =
  | 'amber'
  | 'gold'
  | 'emerald'
  | 'fire'
  | 'purple'
  | 'cyan'
  | 'bioGreen'
  | 'bioBlue'
  | 'boxGold'
  | 'lanternGold'
  | 'lanternWarm';

const GLOW_STAMPS = new Map<GlowColorKey, HTMLCanvasElement>();
const GLOW_COLORS: Record<GlowColorKey, [string, string]> = {
  amber: ['rgba(251, 184, 72, 1)', 'rgba(251, 184, 72, 0)'],
  gold: ['rgba(253, 224, 71, 1)', 'rgba(253, 224, 71, 0)'],
  emerald: ['rgba(74, 222, 128, 1)', 'rgba(74, 222, 128, 0)'],
  fire: ['rgba(251, 146, 60, 1)', 'rgba(251, 146, 60, 0)'],
  purple: ['rgba(192, 132, 252, 1)', 'rgba(192, 132, 252, 0)'],
  cyan: ['rgba(125, 211, 252, 1)', 'rgba(125, 211, 252, 0)'],
  bioGreen: ['rgba(74, 222, 128, 1)', 'rgba(0, 0, 0, 0)'],
  bioBlue: ['rgba(56, 189, 248, 1)', 'rgba(0, 0, 0, 0)'],
  boxGold: ['rgba(255, 209, 102, 1)', 'rgba(255, 105, 150, 0)'],
  lanternGold: ['rgba(253, 218, 108, 1)', 'rgba(251, 184, 72, 0)'],
  lanternWarm: ['rgba(251, 184, 72, 1)', 'rgba(251, 184, 72, 0)'],
};

function getGlowStamp(key: GlowColorKey): HTMLCanvasElement {
  let c = GLOW_STAMPS.get(key);
  if (c) return c;
  c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const gctx = c.getContext('2d');
  if (gctx) {
    const [c0, c1] = GLOW_COLORS[key];
    const g = gctx.createRadialGradient(64, 64, 4, 64, 64, 64);
    g.addColorStop(0, c0);
    g.addColorStop(1, c1);
    gctx.fillStyle = g;
    gctx.fillRect(0, 0, 128, 128);
  }
  GLOW_STAMPS.set(key, c);
  return c;
}

function drawGlowStamp(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  key: GlowColorKey,
  alpha: number
): void {
  if (alpha <= 0.01 || radius <= 0) return;
  const stamp = getGlowStamp(key);
  const prevAlpha = ctx.globalAlpha;
  ctx.globalAlpha = prevAlpha * alpha;
  ctx.drawImage(stamp, x - radius, y - radius, radius * 2, radius * 2);
  ctx.globalAlpha = prevAlpha;
}

const LABEL_WIDTH_CACHE = new Map<string, number>();

function getCachedLabelWidth(ctx: CanvasRenderingContext2D, font: string, text: string): number {
  const key = `${font}|${text}`;
  const hit = LABEL_WIDTH_CACHE.get(key);
  if (hit !== undefined) return hit;
  ctx.font = font;
  const w = ctx.measureText(text).width;
  if (LABEL_WIDTH_CACHE.size < 250) {
    LABEL_WIDTH_CACHE.set(key, w);
  }
  return w;
}

interface CachedBubbleLayout {
  wrappedLines: string[];
  boxW: number;
  boxH: number;
}

const BUBBLE_LAYOUT_CACHE = new Map<string, CachedBubbleLayout>();

const TILE_SIZE = 64; // 4800 / 64 = 75 cols, 3200 / 64 = 50 rows

function hash2D(a: number, b: number): number {
  const n = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return n - Math.floor(n);
}

/**
 * Builds the 4800x3200 static pixel-art terrain canvas using modular 64x64 tiles
 * from the dark cozy-horror environment sprite sheets.
 */
export function buildVillageTerrainCanvas(envSprites?: EnvSprites | null): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = WORLD_W;
  c.height = WORLD_H;
  const ctx = c.getContext('2d');
  if (!ctx) return c;

  ctx.imageSmoothingEnabled = false;
  ctx.fillStyle = '#0f1d14';
  ctx.fillRect(0, 0, WORLD_W, WORLD_H);

  if (!envSprites) {
    return c;
  }

  const { tiles } = envSprites;
  const cols = Math.ceil(WORLD_W / TILE_SIZE); // 75
  const rows = Math.ceil(WORLD_H / TILE_SIZE); // 50

  const dirtGrid: boolean[][] = Array.from({ length: rows }, () => Array(cols).fill(false));
  const cobbleGrid: boolean[][] = Array.from({ length: rows }, () => Array(cols).fill(false));

  const fillGridRect = (
    grid: boolean[][],
    x1: number,
    y1: number,
    x2: number,
    y2: number
  ) => {
    const c0 = Math.max(0, Math.floor(x1 / TILE_SIZE));
    const c1 = Math.min(cols - 1, Math.floor(x2 / TILE_SIZE));
    const r0 = Math.max(0, Math.floor(y1 / TILE_SIZE));
    const r1 = Math.min(rows - 1, Math.floor(y2 / TILE_SIZE));
    for (let r = r0; r <= r1; r++) {
      for (let col = c0; col <= c1; col++) {
        grid[r][col] = true;
      }
    }
  };

  // Paths are shared with foliage placement so the walkways stay visually readable.
  for (const path of VILLAGE_GROUND_PATHS) {
    fillGridRect(path.kind === 'dirt' ? dirtGrid : cobbleGrid, path.x1, path.y1, path.x2, path.y2);
  }

  const isInRiver = (wx: number) =>
    (wx >= RIVER.x1 && wx <= RIVER.x2) || (wx >= PELICAN_RIVER.x1 && wx <= PELICAN_RIVER.x2);

  // 1. Base Damp Grass / Mud / Night-Blooming Flowers
  for (let r = 0; r < rows; r++) {
    for (let col = 0; col < cols; col++) {
      const wx = col * TILE_SIZE;
      const wy = r * TILE_SIZE;
      if (isInRiver(wx + 32)) continue;

      const n = hash2D(col, r);
      const isNorthCave = col < 27 && r < 13;
      const isCemetery =
        wx >= CEMETERY_RECT.x - 40 &&
        wx <= CEMETERY_RECT.x + CEMETERY_RECT.w + 40 &&
        wy >= CEMETERY_RECT.y - 40 &&
        wy <= CEMETERY_RECT.y + CEMETERY_RECT.h + 40;

      let baseTile = tiles.grass;
      if (isNorthCave || isCemetery) {
        baseTile = n > 0.42 ? tiles.grassMud : tiles.grass;
      } else if (n > 0.93) {
        baseTile = tiles.grassFlower1;
      } else if (n > 0.86) {
        baseTile = tiles.grassFlower2;
      } else if (n > 0.75) {
        baseTile = tiles.grassMud;
      }

      ctx.drawImage(baseTile.canvas, wx, wy, TILE_SIZE, TILE_SIZE);
    }
  }

  // 2. Dirt Trails (auto-oriented edges & intersections)
  for (let r = 0; r < rows; r++) {
    for (let col = 0; col < cols; col++) {
      if (!dirtGrid[r][col] || cobbleGrid[r][col]) continue;
      const wx = col * TILE_SIZE;
      const wy = r * TILE_SIZE;
      if (isInRiver(wx + 32)) continue;

      const up = r > 0 && (dirtGrid[r - 1][col] || cobbleGrid[r - 1][col]);
      const down = r < rows - 1 && (dirtGrid[r + 1][col] || cobbleGrid[r + 1][col]);
      const left = col > 0 && (dirtGrid[r][col - 1] || cobbleGrid[r][col - 1]);
      const right = col < cols - 1 && (dirtGrid[r][col + 1] || cobbleGrid[r][col + 1]);

      const count = (up ? 1 : 0) + (down ? 1 : 0) + (left ? 1 : 0) + (right ? 1 : 0);
      let tile = tiles.dirtVert;
      if (count >= 4) {
        tile = hash2D(col, r) > 0.45 ? tiles.dirtCrossAlt : tiles.dirtCross;
      } else if (count === 3) {
        tile = tiles.dirtTee;
      } else if ((left || right) && !(up && down)) {
        tile = tiles.dirtHoriz;
      } else {
        tile = tiles.dirtVert;
      }

      ctx.drawImage(tile.canvas, wx, wy, TILE_SIZE, TILE_SIZE);
    }
  }

  // 3. Cobblestone Plazas & Broken Stone Roads
  for (let r = 0; r < rows; r++) {
    for (let col = 0; col < cols; col++) {
      if (!cobbleGrid[r][col]) continue;
      const wx = col * TILE_SIZE;
      const wy = r * TILE_SIZE;
      if (isInRiver(wx + 32)) continue;

      const isHauntedNorth = col < 28 && r < 14;
      const n = hash2D(col * 3, r * 5);
      const stoneTile = isHauntedNorth || n > 0.86 ? tiles.brokenStoneVert : tiles.cobbleVert;
      ctx.drawImage(stoneTile.canvas, wx, wy, TILE_SIZE, TILE_SIZE);
    }
  }

  // 4. River Embankment Shoreline Tiles
  const stampRiverBanks = (x1: number, x2: number, skipRows: (wy: number) => boolean) => {
    const leftCol = Math.floor((x1 - 44) / TILE_SIZE);
    const rightCol = Math.floor((x2 - 8) / TILE_SIZE);
    for (let r = 0; r < rows; r++) {
      const wy = r * TILE_SIZE;
      if (skipRows(wy)) continue;
      const n = hash2D(leftCol, r);
      const leftBank = n > 0.5 ? tiles.shoreRightStone : tiles.shoreRightCurve;
      ctx.drawImage(leftBank.canvas, leftCol * TILE_SIZE, wy, TILE_SIZE, TILE_SIZE);

      ctx.save();
      ctx.translate((rightCol + 1) * TILE_SIZE, wy);
      ctx.scale(-1, 1);
      ctx.drawImage(leftBank.canvas, 0, 0, TILE_SIZE, TILE_SIZE);
      ctx.restore();
    }
  };

  stampRiverBanks(RIVER.x1, RIVER.x2, (wy) => wy + TILE_SIZE > BRIDGE.y1 && wy < BRIDGE.y2);
  stampRiverBanks(
    PELICAN_RIVER.x1,
    PELICAN_RIVER.x2,
    (wy) => EAST_BRIDGES.some((eb) => wy + TILE_SIZE > eb.y1 && wy < eb.y2)
  );

  // 5. Lago Sereno Algae & Water-Lily Shoreline Perimeter
  const pondTileAngles = 28;
  for (let i = 0; i < pondTileAngles; i++) {
    const ang = (i / pondTileAngles) * Math.PI * 2;
    const px = LAGO_SERENO.cx + Math.cos(ang) * (LAGO_SERENO.rx + 18) - TILE_SIZE / 2;
    const py = LAGO_SERENO.cy + Math.sin(ang) * (LAGO_SERENO.ry + 18) - TILE_SIZE / 2;
    // Leave clear gap for the wooden fishing pier on the west shore
    if (
      px + TILE_SIZE > PIER_RECT.x1 - 12 &&
      px < PIER_RECT.x2 + 12 &&
      py + TILE_SIZE > PIER_RECT.y1 - 24 &&
      py < PIER_RECT.y2 + 24
    ) {
      continue;
    }
    const edgeTile =
      i % 4 === 0
        ? tiles.pondEdgeTop
        : i % 4 === 1
        ? tiles.pondEdgeDiagBR
        : i % 4 === 2
        ? tiles.pondEdgeCorner
        : tiles.pondEdgeCurve;
    ctx.drawImage(edgeTile.canvas, Math.round(px), Math.round(py), TILE_SIZE, TILE_SIZE);
  }

  return c;
}

/**
 * Draws nocturnal rivers, dark Lago Sereno with faint ripples & submerged shadow,
 * pixel-art wooden bridges, floating fishing pier, and Town Square stone well.
 */
export function drawAnimatedWaterAndStructures(
  ctx: CanvasRenderingContext2D,
  tick: number,
  camera?: { x: number; y: number; viewW: number; viewH: number },
  envSprites?: EnvSprites | null
): void {
  const viewLeft = camera ? camera.x - 160 : 0;
  const viewRight = camera ? camera.x + camera.viewW + 160 : WORLD_W;
  ctx.imageSmoothingEnabled = false;

  const drawStream = (x1: number, x2: number, murky: boolean) => {
    if (x2 < viewLeft || x1 > viewRight) return;
    const w = x2 - x1;
    const riverGrad = ctx.createLinearGradient(x1, 0, x2, 0);
    riverGrad.addColorStop(0, murky ? '#091622' : '#0b1e2d');
    riverGrad.addColorStop(0.5, murky ? '#122a3d' : '#16354b');
    riverGrad.addColorStop(1, murky ? '#091622' : '#0b1e2d');
    ctx.fillStyle = riverGrad;
    ctx.fillRect(x1, 0, w, WORLD_H);

    // Subtle crisp pixel water ripples
    ctx.fillStyle = murky ? 'rgba(130, 175, 205, 0.2)' : 'rgba(148, 197, 232, 0.24)';
    const yStart = camera ? Math.max(0, Math.floor((camera.y - 120) / 80) * 80) : 0;
    const yEnd = camera ? Math.min(WORLD_H, camera.y + camera.viewH + 120) : WORLD_H;
    const phase = Math.floor((tick * 36) % 80);
    for (let wy = yStart - 80 + phase; wy < yEnd; wy += 80) {
      ctx.fillRect(x1 + 24, wy, 28, 3);
      ctx.fillRect(x1 + w * 0.48, wy + 28, 36, 3);
      ctx.fillRect(x1 + w * 0.22, wy + 54, 22, 3);
    }
  };

  drawStream(RIVER.x1, RIVER.x2, true);
  drawStream(PELICAN_RIVER.x1, PELICAN_RIVER.x2, false);

  // Dark Nocturnal Lago Sereno
  if (LAGO_SERENO.cx + LAGO_SERENO.rx >= viewLeft && LAGO_SERENO.cx - LAGO_SERENO.rx <= viewRight) {
    ctx.save();
    const lakeGrad = ctx.createRadialGradient(
      LAGO_SERENO.cx - 35,
      LAGO_SERENO.cy - 25,
      20,
      LAGO_SERENO.cx,
      LAGO_SERENO.cy,
      LAGO_SERENO.rx
    );
    lakeGrad.addColorStop(0, '#132e42');
    lakeGrad.addColorStop(0.6, '#0a1d2c');
    lakeGrad.addColorStop(1, '#050e17');
    ctx.fillStyle = lakeGrad;
    ctx.beginPath();
    ctx.ellipse(LAGO_SERENO.cx, LAGO_SERENO.cy, LAGO_SERENO.rx, LAGO_SERENO.ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(110, 152, 185, 0.25)';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.clip();

    // Unseen dark shape gliding beneath the murky surface
    const deepAng = tick * 0.24;
    const dsx = LAGO_SERENO.cx + 115 + Math.cos(deepAng) * 140;
    const dsy = LAGO_SERENO.cy + 16 + Math.sin(deepAng * 1.4) * 68;
    ctx.fillStyle = 'rgba(2, 5, 10, 0.5)';
    ctx.beginPath();
    ctx.ellipse(dsx, dsy, 26, 9, Math.atan2(Math.cos(deepAng * 1.4), -Math.sin(deepAng)), 0, Math.PI * 2);
    ctx.fill();

    // Crisp horizontal pixel water glints
    ctx.fillStyle = 'rgba(155, 195, 224, 0.2)';
    for (let i = 0; i < 14; i++) {
      const wx = LAGO_SERENO.cx - 250 + (i % 5) * 120 + Math.sin(tick * 1.2 + i) * 10;
      const wy = LAGO_SERENO.cy - 110 + Math.floor(i / 5) * 88;
      ctx.fillRect(Math.round(wx), Math.round(wy), 26, 3);
    }

    // Dark lily pads & rare pale lotus blooms
    const pads = [
      { x: LAGO_SERENO.cx + 145, y: LAGO_SERENO.cy - 65, r: 15, bloom: true },
      { x: LAGO_SERENO.cx + 185, y: LAGO_SERENO.cy - 42, r: 12, bloom: false },
      { x: LAGO_SERENO.cx - 75, y: LAGO_SERENO.cy + 125, r: 14, bloom: true },
      { x: LAGO_SERENO.cx + 80, y: LAGO_SERENO.cy + 105, r: 13, bloom: false },
      { x: LAGO_SERENO.cx + 260, y: LAGO_SERENO.cy + 40, r: 14, bloom: true },
    ];
    for (const pad of pads) {
      const bob = Math.sin(tick * 2 + pad.x) * 1.5;
      ctx.fillStyle = '#15271b';
      ctx.beginPath();
      ctx.arc(pad.x, pad.y + bob, pad.r, 0.25, Math.PI * 2 - 0.25);
      ctx.lineTo(pad.x, pad.y + bob);
      ctx.closePath();
      ctx.fill();
      if (pad.bloom) {
        ctx.fillStyle = '#f4a2b8';
        ctx.fillRect(pad.x - 4, pad.y + bob - 5, 8, 6);
        ctx.fillStyle = '#fde68a';
        ctx.fillRect(pad.x - 2, pad.y + bob - 3, 4, 2);
      }
    }
    ctx.restore();
  }

  // Bridges rendered using pixel-art bridgeWood & bridgeRails sprites
  const drawBridge = (b: { x1: number; y1: number; x2: number; y2: number }) => {
    if (b.x2 < viewLeft || b.x1 > viewRight) return;
    const bw = b.x2 - b.x1;
    const bh = b.y2 - b.y1;

    ctx.fillStyle = 'rgba(4, 7, 14, 0.45)';
    ctx.fillRect(b.x1 + 6, b.y2 - 2, bw - 12, 16);

    if (envSprites) {
      const plank = envSprites.tiles.bridgeWood;
      const segW = 68;
      const count = Math.max(1, Math.ceil(bw / segW));
      const actualW = bw / count;
      for (let i = 0; i < count; i++) {
        ctx.drawImage(plank.canvas, b.x1 + i * actualW, b.y1 + 6, actualW + 1, bh - 12);
      }
      // Wooden railings at bridge edges
      const rail = envSprites.props.bridgeRails;
      for (let i = 0; i < count; i++) {
        ctx.drawImage(rail.canvas, b.x1 + i * actualW, b.y1 - 14, actualW + 1, 24);
        ctx.drawImage(rail.canvas, b.x1 + i * actualW, b.y2 - 18, actualW + 1, 24);
      }
    } else {
      ctx.fillStyle = '#29201a';
      ctx.fillRect(b.x1, b.y1 + 8, bw, bh - 16);
    }
  };

  drawBridge(BRIDGE);
  for (const eb of EAST_BRIDGES) {
    drawBridge(eb);
  }

  // Wooden Fishing Pier rendered from pixel-art dock sprites
  if (PIER_RECT.x2 >= viewLeft && PIER_RECT.x1 <= viewRight) {
    const pw = PIER_RECT.x2 - PIER_RECT.x1;
    const ph = PIER_RECT.y2 - PIER_RECT.y1;
    ctx.fillStyle = 'rgba(4, 7, 14, 0.5)';
    ctx.fillRect(PIER_RECT.x1 + 16, PIER_RECT.y2, pw - 12, 14);

    if (envSprites) {
      const midTile = envSprites.tiles.bridgeWood;
      const endCap = envSprites.tiles.dockCapRight;
      const segs = 4;
      const segW = pw / segs;
      for (let i = 0; i < segs; i++) {
        const sp = i === segs - 1 ? endCap : midTile;
        ctx.drawImage(sp.canvas, PIER_RECT.x1 + i * segW, PIER_RECT.y1, segW + 1, ph);
      }
      const lantern = envSprites.props.lanternOn;
      const lh = 40;
      const lw = (lantern.width / lantern.height) * lh;
      ctx.drawImage(lantern.canvas, PIER_RECT.x2 - lw - 6, PIER_RECT.y1 - lh + 18, lw, lh);
    } else {
      ctx.fillStyle = '#2f2622';
      ctx.fillRect(PIER_RECT.x1, PIER_RECT.y1, pw, ph);
    }
  }

  // Pelican Square Centerpiece (Weathered Stone Well & Moonlight Basin)
  if (TOWN_FOUNTAIN.x + 120 >= viewLeft && TOWN_FOUNTAIN.x - 120 <= viewRight) {
    const { x, y } = TOWN_FOUNTAIN;
    ctx.fillStyle = 'rgba(4, 7, 14, 0.42)';
    ctx.beginPath();
    ctx.ellipse(x, y + 14, 52, 18, 0, 0, Math.PI * 2);
    ctx.fill();

    if (envSprites) {
      const well = envSprites.props.well;
      const drawH = 112;
      const drawW = (well.width / well.height) * drawH;
      ctx.drawImage(well.canvas, x - drawW / 2, y - drawH + 22, drawW, drawH);
    }
  }
}

function drawHouse25D(
  ctx: CanvasRenderingContext2D,
  h: HouseDef,
  tick: number,
  collected: boolean,
  visited: boolean,
  distToPlayer: number,
  playerBehindRoof: boolean,
  envSprites: EnvSprites | null
): void {
  const { x, y, w, h: bh, doorX, doorY } = h;

  ctx.save();
  if (playerBehindRoof) {
    ctx.globalAlpha = 0.56;
  }

  // Soft long shadow beneath building footprint
  ctx.fillStyle = 'rgba(4, 7, 14, 0.48)';
  ctx.beginPath();
  ctx.ellipse(x + w / 2 + 8, y + bh + 4, w * 0.54, 18, 0, 0, Math.PI * 2);
  ctx.fill();

  const sprite = envSprites ? envSprites.cabins[h.spriteKind] : null;
  if (sprite) {
    const drawW = w + 22;
    const drawH = Math.max(bh + 24, (sprite.height / sprite.width) * drawW);
    const drawX = x + w / 2 - drawW / 2;
    const drawY = y + bh - drawH + 8;
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(sprite.canvas, Math.round(drawX), Math.round(drawY), Math.round(drawW), Math.round(drawH));

    // Faint moody window/pumpkin candlelight shimmer for lit cabins & pumpkin cottage
    const isLit =
      h.spriteKind === 'cabinMedLitLeft' ||
      h.spriteKind === 'cabinMedLitRight' ||
      h.spriteKind === 'pumpkinCottage' ||
      h.spriteKind === 'watchtower';
    if (isLit) {
      const pulse = 0.22 + 0.08 * Math.sin(tick * 4.2 + x);
      drawGlowStamp(ctx, doorX, doorY - 42, 74, 'amber', pulse);
    }
  } else {
    ctx.fillStyle = '#29201a';
    ctx.fillRect(x, y, w, bh);
  }

  ctx.restore();

  // Doormat indicator glow & floating doorway nameplate (always full opacity)
  if (distToPlayer < 420) {
    const pulse = 22 + Math.sin(tick * 3.5) * 4;
    drawGlowStamp(ctx, doorX, doorY - 6, pulse, collected ? 'emerald' : 'gold', 0.42);
  }

  if (distToPlayer < 250) {
    const labelFont = '700 11px "Plus Jakarta Sans", sans-serif';
    ctx.font = labelFont;
    ctx.textAlign = 'center';
    const tw = Math.max(114, getCachedLabelWidth(ctx, labelFont, h.shortName) + 20);
    ctx.fillStyle = 'rgba(10, 14, 18, 0.9)';
    ctx.beginPath();
    ctx.roundRect(doorX - tw / 2, doorY - 42, tw, 20, 6);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = collected ? '#6ee7b7' : visited ? '#e2e8f0' : '#fde047';
    ctx.fillText(h.shortName, doorX, doorY - 28);
  }
}

function drawTree25D(
  ctx: CanvasRenderingContext2D,
  t: TreeDef,
  tick: number,
  envSprites: EnvSprites | null,
  playerBehindCanopy: boolean
): void {
  const wind = Math.sin(tick * 0.34 + t.y * 0.002);
  const sway = (Math.sin(tick * 1.6 + t.x * 0.02 + t.y * 0.01) * 2.1 + wind * 1.15) * t.scale;
  ctx.save();
  ctx.translate(t.x, t.y);
  if (playerBehindCanopy) {
    ctx.globalAlpha = 0.56;
  }

  ctx.fillStyle = 'rgba(4, 7, 14, 0.42)';
  ctx.beginPath();
  ctx.ellipse(4, 6, 34 * t.scale, 12 * t.scale, 0, 0, Math.PI * 2);
  ctx.fill();

  const sprite = envSprites
    ? t.kind === 'dead' && t.scale <= 1.1
      ? envSprites.deadTreeSmall
      : envSprites.trees[t.kind]
    : null;

  if (sprite) {
    const baseH = t.kind === 'willow' ? 168 : t.kind === 'autumn' ? 156 : 148;
    const drawH = baseH * t.scale;
    const drawW = (sprite.width / sprite.height) * drawH;
    ctx.transform(1, 0, sway * 0.0018, 1, 0, 0);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(sprite.canvas, Math.round(-drawW / 2), Math.round(-drawH + 14), Math.round(drawW), Math.round(drawH));
  }

  ctx.restore();
}

function drawAmbientHouse25D(
  ctx: CanvasRenderingContext2D,
  house: (typeof AMBIENT_HOUSES)[number],
  tick: number,
  envSprites: EnvSprites | null
): void {
  const sprite = envSprites?.cabins[house.spriteKind];
  if (!sprite) return;
  const drawW = house.w + 14;
  const drawH = Math.max(house.h + 22, (sprite.height / sprite.width) * drawW);
  const drawX = house.x + house.w / 2 - drawW / 2;
  const drawY = house.y + house.h - drawH + 8;
  ctx.save();
  ctx.fillStyle = 'rgba(4, 7, 14, 0.48)';
  ctx.beginPath();
  ctx.ellipse(house.x + house.w / 2 + 5, house.y + house.h + 4, house.w * 0.54, 13, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(sprite.canvas, Math.round(drawX), Math.round(drawY), Math.round(drawW), Math.round(drawH));
  if (house.light) {
    const glow = 0.22 + 0.07 * Math.sin(tick * 3.8 + house.x);
    drawGlowStamp(ctx, house.x + house.w * 0.63, house.y + house.h - 55, 48, 'amber', glow);
  }
  ctx.restore();
}

function drawFoliage25D(
  ctx: CanvasRenderingContext2D,
  f: FoliageDef,
  tick: number,
  envSprites: EnvSprites | null
): void {
  if (!envSprites) return;
  const { foliage } = envSprites;
  const tint = f.tint ?? 0;

  let sp: ProcessedSprite;
  let baseH = 48;
  switch (f.kind) {
    case 'bush':
      sp = tint % 2 === 0 ? foliage.bush : foliage.bushAlt;
      baseH = 54;
      break;
    case 'berrybush':
      sp = tint % 2 === 0 ? foliage.berryBush1 : foliage.berryBush2;
      baseH = 50;
      break;
    case 'brambles':
      sp = tint % 2 === 0 ? foliage.brambles : foliage.bramblesAlt;
      baseH = 44;
      break;
    case 'mushrooms':
      sp = tint % 3 === 0 ? foliage.mushroomSingle : foliage.mushrooms;
      baseH = 34;
      break;
    case 'bioMushrooms':
      sp = tint % 2 === 0 ? foliage.bioMushrooms : foliage.bioMushroomsGreen;
      baseH = 62;
      break;
    case 'reeds':
      sp = foliage.reeds;
      baseH = 64;
      break;
    case 'rock':
      sp = tint % 2 === 0 ? foliage.rock1 : foliage.rock2;
      baseH = 42;
      break;
    case 'log':
    default:
      sp = foliage.log;
      baseH = 48;
      break;
  }

  const drawH = baseH * f.scale;
  const drawW = (sp.width / sp.height) * drawH;
  const sway =
    f.kind === 'reeds' || f.kind === 'bush' || f.kind === 'berrybush'
      ? (Math.sin(tick * 1.9 + f.x * 0.03) + Math.sin(tick * 0.36 + f.y * 0.008) * 0.42) * 0.016
      : 0;

  ctx.save();
  ctx.translate(f.x, f.y);

  // Bioluminescent poisonous mushroom glow
  if (f.kind === 'bioMushrooms') {
    const pulse = 30 + Math.sin(tick * 2.8 + f.x) * 4;
    const isGreen = tint % 2 === 1;
    drawGlowStamp(ctx, 0, -18, pulse, isGreen ? 'bioGreen' : 'bioBlue', isGreen ? 0.34 : 0.36);
  }

  if (sway !== 0) {
    ctx.transform(1, 0, sway, 1, 0, 0);
  }
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(sp.canvas, Math.round(-drawW / 2), Math.round(-drawH + 8), Math.round(drawW), Math.round(drawH));
  ctx.restore();
}

function drawProp25D(
  ctx: CanvasRenderingContext2D,
  p: PropDef,
  tick: number,
  envSprites: EnvSprites | null,
  distToPlayer: number
): void {
  if (!envSprites) return;
  const { props } = envSprites;
  const v = p.variant ?? 0;

  let sp: ProcessedSprite = props.crate;
  let targetH = 46;
  switch (p.kind) {
    case 'well':
      sp = props.well;
      targetH = 92;
      break;
    case 'barrels':
      sp = props.barrels;
      targetH = 54;
      break;
    case 'crate':
      sp = props.crate;
      targetH = 46;
      break;
    case 'sign':
      sp = v === 1 ? props.signFlat : v === 2 ? props.signCross : props.signArrow;
      targetH = 78;
      break;
    case 'bench':
      sp = props.bench;
      targetH = 46;
      break;
    case 'mailbox':
      sp = v === 1 ? props.mailboxMetal : props.mailboxWood;
      targetH = 60;
      break;
    case 'tombstone':
      sp = props.tombstones[v % props.tombstones.length];
      targetH = 62;
      break;
    case 'fence':
      sp = v === 1 ? props.fenceBroken : props.fenceLong;
      targetH = 48;
      break;
    case 'wagon':
      sp = props.wagon;
      targetH = 90;
      break;
    case 'campfire':
      sp = props.campfire;
      targetH = 82;
      break;
    case 'totem':
      sp = props.totem;
      targetH = 96;
      break;
    case 'buriedChest':
      sp = props.buriedChest;
      targetH = 64;
      break;
  }

  const drawW = (sp.width / sp.height) * targetH;

  ctx.save();
  ctx.translate(p.x, p.y);

  ctx.fillStyle = 'rgba(4, 7, 14, 0.36)';
  ctx.beginPath();
  ctx.ellipse(2, 6, drawW * 0.38, 7, 0, 0, Math.PI * 2);
  ctx.fill();

  if (p.kind === 'campfire') {
    const rad = 64 + Math.sin(tick * 9 + p.x) * 6;
    drawGlowStamp(ctx, 0, -14, rad, 'fire', 0.45);
  } else if (p.kind === 'totem') {
    const rad = 52 + Math.sin(tick * 3.4 + p.x) * 6;
    drawGlowStamp(ctx, 0, -34, rad, 'purple', 0.42);
  }

  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(sp.canvas, Math.round(-drawW / 2), Math.round(-targetH + 8), Math.round(drawW), Math.round(targetH));

  if (p.kind === 'sign' && p.label && distToPlayer < 165) {
    const signFont = '700 10px "Plus Jakarta Sans", sans-serif';
    ctx.font = signFont;
    ctx.textAlign = 'center';
    const tw = Math.max(96, getCachedLabelWidth(ctx, signFont, p.label) + 18);
    ctx.fillStyle = 'rgba(12, 16, 22, 0.9)';
    ctx.beginPath();
    ctx.roundRect(-tw / 2, -targetH - 18, tw, 18, 5);
    ctx.fill();
    ctx.fillStyle = '#fde68a';
    ctx.fillText(p.label, 0, -targetH - 5);
  }

  ctx.restore();
}

function drawStoneArch25D(
  ctx: CanvasRenderingContext2D,
  offeredAtCave: boolean,
  tick: number,
  envSprites: EnvSprites | null
): void {
  const { x, y } = CAVE;
  ctx.save();
  ctx.translate(x, y);

  if (envSprites) {
    const cave = envSprites.props.cave;
    const drawH = 160;
    const drawW = (cave.width / cave.height) * drawH;
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(cave.canvas, Math.round(-drawW / 2), Math.round(-drawH + 34), Math.round(drawW), Math.round(drawH));
  } else {
    ctx.fillStyle = '#030408';
    ctx.beginPath();
    ctx.arc(0, -12, 48, Math.PI, 0);
    ctx.lineTo(48, 34);
    ctx.lineTo(-48, 34);
    ctx.closePath();
    ctx.fill();
  }

  // Eerie mist seeping slowly from the cave mouth
  const mistDrift = Math.sin(tick * 1.4) * 8;
  ctx.fillStyle = 'rgba(148, 175, 195, 0.14)';
  ctx.beginPath();
  ctx.ellipse(mistDrift, 28, 38, 10, 0, 0, Math.PI * 2);
  ctx.fill();

  // Faint watching eyes deep inside the dark cave mouth before offering
  if (!offeredAtCave) {
    const eyeAlpha = 0.45 + 0.35 * Math.sin(tick * 2.1);
    ctx.fillStyle = `rgba(192, 132, 252, ${eyeAlpha})`;
    ctx.fillRect(-10, -24, 5, 3);
    ctx.fillRect(5, -24, 5, 3);
  } else {
    ctx.fillStyle = '#ff2a55';
    ctx.beginPath();
    ctx.arc(0, -56, 5, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

function getBubbleLayout(
  ctx: CanvasRenderingContext2D,
  speakerName: string,
  text: string
): CachedBubbleLayout {
  const key = `${speakerName}|${text}`;
  const cached = BUBBLE_LAYOUT_CACHE.get(key);
  if (cached) return cached;

  const maxLineWidth = 186;
  const paddingX = 10;
  const paddingY = 8;
  ctx.font = '600 11.5px "Plus Jakarta Sans", sans-serif';

  const words = text.split(' ');
  const wrappedLines: string[] = [];
  let currentLine = '';
  for (const word of words) {
    const testLine = currentLine ? `${currentLine} ${word}` : word;
    if (ctx.measureText(testLine).width > maxLineWidth && currentLine) {
      wrappedLines.push(currentLine);
      currentLine = word;
    } else {
      currentLine = testLine;
    }
  }
  if (currentLine) wrappedLines.push(currentLine);

  ctx.font = '700 10px "Plus Jakarta Sans", sans-serif';
  let contentWidth = ctx.measureText(speakerName).width;
  ctx.font = '600 11.5px "Plus Jakarta Sans", sans-serif';
  for (const line of wrappedLines) {
    contentWidth = Math.max(contentWidth, ctx.measureText(line).width);
  }

  const boxW = Math.max(102, Math.ceil(contentWidth + paddingX * 2));
  const lineH = 14;
  const headerH = 14;
  const boxH = paddingY * 2 + headerH + wrappedLines.length * lineH;

  const layout = { wrappedLines, boxW, boxH };
  if (BUBBLE_LAYOUT_CACHE.size > 200) {
    BUBBLE_LAYOUT_CACHE.clear();
  }
  BUBBLE_LAYOUT_CACHE.set(key, layout);
  return layout;
}

function drawSpeechBubble(
  ctx: CanvasRenderingContext2D,
  anchorX: number,
  anchorY: number,
  speakerName: string,
  text: string,
  alpha: number,
  scale: number,
  accentStyle: 'npc' | 'beti' = 'npc'
): void {
  if (alpha <= 0.02 || !text) return;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(anchorX, anchorY);
  ctx.scale(scale, scale);

  const paddingX = 10;
  const paddingY = 8;
  const lineH = 14;
  const headerH = 14;
  const { wrappedLines, boxW, boxH } = getBubbleLayout(ctx, speakerName, text);

  const rx = -boxW / 2;
  const ry = -boxH - 10;
  const bgColor = accentStyle === 'beti' ? '#fff0f6' : '#fff7fa';
  const strokeColor = accentStyle === 'beti' ? '#be185d' : '#3b1c2e';
  const headerColor = accentStyle === 'beti' ? '#db2777' : '#d9386a';

  ctx.fillStyle = 'rgba(0, 0, 0, 0.36)';
  ctx.beginPath();
  ctx.roundRect(rx + 2, ry + 3, boxW, boxH, 10);
  ctx.fill();

  ctx.fillStyle = bgColor;
  ctx.strokeStyle = strokeColor;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(rx, ry, boxW, boxH, 10);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = bgColor;
  ctx.beginPath();
  ctx.moveTo(-7, ry + boxH - 1);
  ctx.lineTo(0, ry + boxH + 8);
  ctx.lineTo(7, ry + boxH - 1);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = strokeColor;
  ctx.beginPath();
  ctx.moveTo(-7, ry + boxH);
  ctx.lineTo(0, ry + boxH + 8);
  ctx.lineTo(7, ry + boxH);
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.font = '700 10px "Plus Jakarta Sans", sans-serif';
  ctx.fillStyle = headerColor;
  ctx.fillText(speakerName, rx + paddingX, ry + paddingY + 9);

  ctx.font = '600 11.5px "Plus Jakarta Sans", sans-serif';
  ctx.fillStyle = '#241420';
  for (let i = 0; i < wrappedLines.length; i++) {
    ctx.fillText(wrappedLines[i], rx + paddingX, ry + paddingY + headerH + 10 + i * lineH);
  }
  ctx.restore();
}

export interface WorldRenderState {
  tick: number;
  camera: {
    x: number;
    y: number;
    viewW: number;
    viewH: number;
  };
  perspectiveEnabled: boolean;
  player: {
    x: number;
    y: number;
    facing: BetiFacing;
    facingLeft: boolean;
    walkTime: number;
    isMoving: boolean;
    squash: number;
    hiddenInBush: boolean;
    fishingPhase: 'idle' | 'waiting' | 'biting' | 'reeling';
    camoActive?: boolean;
    shieldActive?: boolean;
    petalCrownActive?: boolean;
  };
  betiFrames: BetiPixelFrames | null;
  monsterFrames: ProcessedSprite[] | null;
  envSprites: EnvSprites | null;
  interiorSprites: InteriorSprites | null;
  cohesiveEffects?: CohesiveEffectsSprites | null;
  chibiSprite: ProcessedSprite | null;
  npcSprites: Record<NpcId, ProcessedSprite> | null;
  renderNpcSpritesOnCanvas?: boolean;
  canvasFallbackNpcIds?: Set<NpcId>;
  visitedHouses: Set<string>;
  inventory: { papel: boolean; sino: boolean; graveto: boolean };
  offeredAtCave: boolean;
  monsterPhase: string;
  monster: { x: number; y: number };
  boxSpawned: boolean;
  hasHammerPickup: boolean;
  dwarfHammerDone: boolean;
  hasLewisShorts: boolean;
  lewisShortsDone: boolean;
  hasAncientFossil: boolean;
  guntherDone: boolean;
  collectedCrops: Set<string>;
  collectedOres: Set<string>;
  lanternUpgraded: boolean;
  dustPuffs: DustPuff[];
  chimneySmoke: ChimneySmoke[];
  footprints?: { x: number; y: number; life: number; maxLife: number }[];
  watcher?: { active: boolean; x: number; y: number; alpha: number };
  npcs: {
    id: NpcId;
    name: string;
    x: number;
    y: number;
    heightPx: number;
    facingLeft?: boolean;
    proximityQuips: string[];
  }[];
  npcBubbles: Record<string, { alpha: number; scale: number; quipIndex: number }>;
  catBubble: { alpha: number; scale: number; quipIndex: number };
  catQuipText: string;
  betiBubble?: { text: string; alpha: number; scale: number; moodLabel?: string };
}

interface DrawItem {
  ySort: number;
  anchorX: number;
  anchorY: number;
  draw: () => void;
}

export function computeDepthScale(
  worldY: number,
  camY: number,
  viewH: number,
  enabled: boolean
): number {
  if (!enabled || viewH <= 0) return 1;
  const screenY = worldY - camY;
  const norm = Math.max(0, Math.min(1, screenY / viewH));
  return 0.86 + norm * 0.14;
}

/**
 * Full Y-sorted 2.5D cozy-horror pixel-art scene renderer.
 */
export function render25DWorld(ctx: CanvasRenderingContext2D, state: WorldRenderState): void {
  const { tick, player, camera, envSprites, betiFrames, monsterFrames, interiorSprites } = state;
  const viewLeft = camera.x - 240;
  const viewRight = camera.x + camera.viewW + 240;
  const viewTop = camera.y - 260;
  const viewBottom = camera.y + camera.viewH + 280;
  const isVisible = (wx: number, wy: number) =>
    wx >= viewLeft && wx <= viewRight && wy >= viewTop && wy <= viewBottom;

  ctx.imageSmoothingEnabled = false;

  // Rain puddle ripple animations along damp paths & plazas
  if (state.cohesiveEffects?.puddleRipples) {
    const [r0, r1] = state.cohesiveEffects.puddleRipples;
    const ripplePts = [
      { x: 870, y: 2290 },
      { x: 840, y: 1860 },
      { x: 895, y: 1290 },
      { x: 640, y: 1500 },
      { x: 1380, y: 1510 },
      { x: 690, y: 495 },
      { x: 2490, y: 1505 },
      { x: 2835, y: 1310 },
      { x: 2630, y: 2540 },
    ];
    for (let i = 0; i < ripplePts.length; i++) {
      const rp = ripplePts[i];
      if (!isVisible(rp.x, rp.y)) continue;
      const cycle = (tick * 2.2 + i * 0.7) % 2;
      const frame = cycle < 1 ? r0 : r1;
      if (!frame) continue;
      ctx.save();
      ctx.globalAlpha = 0.55 + Math.sin(tick * 3 + i) * 0.15;
      const rw = 30;
      const rh = (frame.height / frame.width) * rw;
      ctx.drawImage(frame.canvas, Math.round(rp.x - rw / 2), Math.round(rp.y - rh / 2), rw, Math.round(rh));
      ctx.restore();
    }
  }

  // Damp mud footprints fading behind Beti
  if (state.footprints) {
    for (const fp of state.footprints) {
      if (!isVisible(fp.x, fp.y)) continue;
      const a = Math.max(0, fp.life / fp.maxLife) * 0.42;
      ctx.fillStyle = `rgba(12, 9, 7, ${a})`;
      ctx.beginPath();
      ctx.ellipse(fp.x, fp.y, 4, 2.2, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Footstep dust puffs
  for (const d of state.dustPuffs) {
    if (!isVisible(d.x, d.y)) continue;
    const a = Math.max(0, d.life / d.maxLife) * 0.36;
    ctx.fillStyle = `rgba(203, 213, 225, ${a})`;
    ctx.beginPath();
    ctx.arc(d.x, d.y, d.size, 0, Math.PI * 2);
    ctx.fill();
  }

  // Altar stone pad outside Northern Cave
  if (isVisible(CAVE.altarX, CAVE.altarY)) {
    ctx.fillStyle = state.offeredAtCave ? '#4c1d95' : '#262b30';
    ctx.fillRect(CAVE.altarX - 28, CAVE.altarY - 10, 56, 20);
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 2;
    ctx.strokeRect(CAVE.altarX - 28, CAVE.altarY - 10, 56, 20);
    if (!state.offeredAtCave) {
      ctx.fillStyle = '#cbd5e1';
      ctx.font = '700 10.5px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('ALTAR DE PEDRA', CAVE.altarX, CAVE.altarY - 16);
    }
  }

  const items: DrawItem[] = [];

  // Shelter Hiding Bush in alley (Y-sorted so Beti tucks cleanly inside)
  if (isVisible(HIDING_BUSH.x, HIDING_BUSH.y)) {
    items.push({
      ySort: HIDING_BUSH.y + 16,
      anchorX: HIDING_BUSH.x,
      anchorY: HIDING_BUSH.y + 16,
      draw: () => {
        const rustle = player.hiddenInBush ? Math.sin(tick * 11) * 1.5 : 0;
        ctx.save();
        ctx.translate(HIDING_BUSH.x + rustle, HIDING_BUSH.y);
        ctx.fillStyle = 'rgba(4, 7, 14, 0.48)';
        ctx.beginPath();
        ctx.ellipse(4, 14, 42, 14, 0, 0, Math.PI * 2);
        ctx.fill();
        if (player.hiddenInBush && state.cohesiveEffects?.bushRustle) {
          const bush = state.cohesiveEffects.bushRustle;
          const drawH = 92;
          const drawW = (bush.width / bush.height) * drawH;
          ctx.imageSmoothingEnabled = false;
          ctx.drawImage(bush.canvas, Math.round(-drawW / 2), Math.round(-drawH + 20), Math.round(drawW), Math.round(drawH));
        } else if (envSprites) {
          const bush = envSprites.foliage.bush;
          const drawH = 92;
          const drawW = (bush.width / bush.height) * drawH;
          ctx.imageSmoothingEnabled = false;
          ctx.drawImage(bush.canvas, Math.round(-drawW / 2), Math.round(-drawH + 20), Math.round(drawW), Math.round(drawH));
        } else {
          ctx.fillStyle = '#0f1d14';
          ctx.beginPath();
          ctx.arc(0, -10, 34, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      },
    });
  }

  // Northern Cave Stone Archway
  if (isVisible(CAVE.x, CAVE.y)) {
    items.push({
      ySort: CAVE.y + 34,
      anchorX: CAVE.x,
      anchorY: CAVE.y + 34,
      draw: () => drawStoneArch25D(ctx, state.offeredAtCave, tick, envSprites),
    });
  }

  // Pierre's Town Square Bulletin Board
  if (isVisible(BULLETIN_BOARD.x, BULLETIN_BOARD.y)) {
    items.push({
      ySort: BULLETIN_BOARD.y,
      anchorX: BULLETIN_BOARD.x,
      anchorY: BULLETIN_BOARD.y,
      draw: () => {
        ctx.save();
        ctx.translate(BULLETIN_BOARD.x, BULLETIN_BOARD.y);
        if (envSprites) {
          const sign = envSprites.props.signCross;
          const drawH = 88;
          const drawW = (sign.width / sign.height) * drawH;
          ctx.drawImage(sign.canvas, Math.round(-drawW / 2), Math.round(-drawH + 8), Math.round(drawW), Math.round(drawH));
        }
        ctx.fillStyle = '#fef3c7';
        ctx.fillRect(-14, -56, 12, 14);
        ctx.fillStyle = '#fbcfe8';
        ctx.fillRect(2, -52, 11, 12);
        ctx.restore();
      },
    });
  }

  // Cabins & Structures across Vila da Névoa & Vila Pelicano
  for (const house of HOUSES) {
    if (
      house.x + house.w < viewLeft ||
      house.x > viewRight ||
      house.y + house.h < viewTop ||
      house.y - 120 > viewBottom
    ) {
      continue;
    }
    const dist = Math.hypot(player.x - house.doorX, player.y - house.doorY);
    const collected = Boolean(house.item && state.inventory[house.item]);
    const visited = state.visitedHouses.has(house.id);
    const playerBehindRoof =
      player.y < house.y + house.h &&
      player.y > house.y - 75 &&
      player.x > house.x - 12 &&
      player.x < house.x + house.w + 12;

    items.push({
      ySort: house.y + house.h,
      anchorX: house.x + house.w / 2,
      anchorY: house.y + house.h,
      draw: () =>
        drawHouse25D(ctx, house, tick, collected, visited, dist, playerBehindRoof, envSprites),
    });
  }

  // Decorative neighborhood cottages have no labels or interior interaction.
  for (const house of AMBIENT_HOUSES) {
    if (
      house.x + house.w < viewLeft ||
      house.x > viewRight ||
      house.y + house.h < viewTop ||
      house.y - 120 > viewBottom
    ) continue;
    items.push({
      ySort: house.y + house.h,
      anchorX: house.x + house.w / 2,
      anchorY: house.y + house.h,
      draw: () => drawAmbientHouse25D(ctx, house, tick, envSprites),
    });
  }

  // Trees
  for (const t of TREES) {
    if (!isVisible(t.x, t.y)) continue;
    const playerBehindCanopy =
      player.y < t.y &&
      player.y > t.y - 115 * t.scale &&
      Math.abs(player.x - t.x) < 42 * t.scale;

    items.push({
      ySort: t.y,
      anchorX: t.x,
      anchorY: t.y,
      draw: () => drawTree25D(ctx, t, tick, envSprites, playerBehindCanopy),
    });
  }

  // Dark Nature Foliage
  for (const f of FOLIAGE) {
    if (!isVisible(f.x, f.y)) continue;
    items.push({
      ySort: f.y,
      anchorX: f.x,
      anchorY: f.y,
      draw: () => drawFoliage25D(ctx, f, tick, envSprites),
    });
  }

  // Props
  for (const p of PROPS) {
    if (!isVisible(p.x, p.y)) continue;
    const dist = Math.hypot(player.x - p.x, player.y - p.y);
    items.push({
      ySort: p.y + 8,
      anchorX: p.x,
      anchorY: p.y + 8,
      draw: () => drawProp25D(ctx, p, tick, envSprites, dist),
    });
  }

  // Street Lantern Posts
  for (const l of LANTERNS) {
    if (!isVisible(l.x, l.y)) continue;
    items.push({
      ySort: l.y,
      anchorX: l.x,
      anchorY: l.y,
      draw: () => {
        ctx.save();
        ctx.translate(l.x, l.y);
        ctx.fillStyle = 'rgba(4, 7, 14, 0.38)';
        ctx.beginPath();
        ctx.ellipse(0, 5, 11, 4, 0, 0, Math.PI * 2);
        ctx.fill();
        if (envSprites) {
          const post = envSprites.props.lampPost;
          const drawH = 92;
          const drawW = (post.width / post.height) * drawH;
          ctx.drawImage(post.canvas, Math.round(-drawW / 2), Math.round(-drawH + 8), Math.round(drawW), Math.round(drawH));
        }
        ctx.restore();
      },
    });
  }

  // Quest Collectibles
  if (!state.hasHammerPickup && !state.dwarfHammerDone && isVisible(DWARF_HAMMER_POS.x, DWARF_HAMMER_POS.y)) {
    items.push({
      ySort: DWARF_HAMMER_POS.y,
      anchorX: DWARF_HAMMER_POS.x,
      anchorY: DWARF_HAMMER_POS.y,
      draw: () => {
        const bob = Math.sin(tick * 4) * 3;
        ctx.save();
        ctx.translate(DWARF_HAMMER_POS.x, DWARF_HAMMER_POS.y + bob);
        drawGlowStamp(ctx, 0, 0, 24, 'amber', 0.68);
        ctx.rotate(-0.4);
        ctx.fillStyle = '#78350f';
        ctx.fillRect(-2, -4, 5, 20);
        ctx.fillStyle = '#94a3b8';
        ctx.fillRect(-9, -11, 18, 9);
        ctx.restore();
      },
    });
  }

  if (!state.hasLewisShorts && !state.lewisShortsDone && isVisible(LEWIS_SHORTS_POS.x, LEWIS_SHORTS_POS.y)) {
    items.push({
      ySort: LEWIS_SHORTS_POS.y,
      anchorX: LEWIS_SHORTS_POS.x,
      anchorY: LEWIS_SHORTS_POS.y,
      draw: () => {
        const bob = Math.sin(tick * 3.8 + 1) * 2.5;
        ctx.save();
        ctx.translate(LEWIS_SHORTS_POS.x, LEWIS_SHORTS_POS.y + bob);
        drawGlowStamp(ctx, 0, 0, 22, 'purple', 0.7);
        ctx.fillStyle = '#9333ea';
        ctx.fillRect(-9, -8, 18, 8);
        ctx.fillRect(-9, 0, 7, 7);
        ctx.fillRect(2, 0, 7, 7);
        ctx.fillStyle = '#fde047';
        ctx.fillRect(-9, -8, 18, 2);
        ctx.restore();
      },
    });
  }

  if (!state.hasAncientFossil && !state.guntherDone && isVisible(ANCIENT_FOSSIL_POS.x, ANCIENT_FOSSIL_POS.y)) {
    items.push({
      ySort: ANCIENT_FOSSIL_POS.y,
      anchorX: ANCIENT_FOSSIL_POS.x,
      anchorY: ANCIENT_FOSSIL_POS.y,
      draw: () => {
        const bob = Math.sin(tick * 3.5 + 2) * 2.5;
        ctx.save();
        ctx.translate(ANCIENT_FOSSIL_POS.x, ANCIENT_FOSSIL_POS.y + bob);
        drawGlowStamp(ctx, 0, 0, 22, 'cyan', 0.7);
        ctx.fillStyle = '#e7e5e4';
        ctx.beginPath();
        ctx.arc(0, 0, 9, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#57534e';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, 5, 0, Math.PI * 1.5);
        ctx.stroke();
        ctx.restore();
      },
    });
  }

  for (const crop of PELICAN_CROP_SPOTS) {
    if (state.collectedCrops.has(crop.id) || !isVisible(crop.x, crop.y)) continue;
    items.push({
      ySort: crop.y,
      anchorX: crop.x,
      anchorY: crop.y,
      draw: () => {
        const bob = Math.sin(tick * 4 + crop.x) * 2;
        ctx.save();
        ctx.translate(crop.x, crop.y);
        ctx.fillStyle = '#5c3c24';
        ctx.beginPath();
        ctx.ellipse(0, 4, 15, 6, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#4ade80';
        ctx.fillRect(-5, -18 + bob, 10, 7);
        ctx.fillStyle = crop.id === 'crop2' ? '#f43f5e' : '#fde047';
        ctx.beginPath();
        ctx.arc(0, -6 + bob, 9, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      },
    });
  }

  for (const ore of ORE_NODE_SPOTS) {
    if (state.collectedOres.has(ore.id) || !isVisible(ore.x, ore.y)) continue;
    items.push({
      ySort: ore.y,
      anchorX: ore.x,
      anchorY: ore.y,
      draw: () => {
        ctx.save();
        ctx.translate(ore.x, ore.y);
        ctx.fillStyle = 'rgba(0,0,0,0.34)';
        ctx.beginPath();
        ctx.ellipse(0, 6, 18, 6, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#475569';
        ctx.beginPath();
        ctx.moveTo(-15, 4);
        ctx.lineTo(-10, -14);
        ctx.lineTo(4, -18);
        ctx.lineTo(15, 2);
        ctx.closePath();
        ctx.fill();
        const gleam = 0.6 + 0.4 * Math.sin(tick * 6 + ore.x);
        ctx.fillStyle = ore.id === 'ore1' ? `rgba(192, 132, 252, ${gleam})` : `rgba(251, 146, 60, ${gleam})`;
        ctx.fillRect(-6, -11, 6, 6);
        ctx.fillRect(3, -7, 5, 5);
        ctx.restore();
      },
    });
  }

  // Talking Cat perched on mossy pixel stone
  if (isVisible(CAT_ROCK.x, CAT_ROCK.y)) {
    items.push({
      ySort: CAT_ROCK.y + 8,
      anchorX: CAT_ROCK.x,
      anchorY: CAT_ROCK.y + 8,
      draw: () => {
        if (envSprites) {
          const rock = envSprites.foliage.rock1;
          const rh = 44;
          const rw = (rock.width / rock.height) * rh;
          ctx.drawImage(rock.canvas, Math.round(CAT_ROCK.x - rw / 2), Math.round(CAT_ROCK.y - rh + 16), Math.round(rw), Math.round(rh));
        } else {
          ctx.fillStyle = '#475569';
          ctx.beginPath();
          ctx.ellipse(CAT_ROCK.x, CAT_ROCK.y + 6, 22, 13, 0, 0, Math.PI * 2);
          ctx.fill();
        }
        // Perched black cat watching Beti
        ctx.fillStyle = '#1e293b';
        ctx.beginPath();
        ctx.arc(CAT_ROCK.catX, CAT_ROCK.catY, 10, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(CAT_ROCK.catX - 9, CAT_ROCK.catY - 5);
        ctx.lineTo(CAT_ROCK.catX - 11, CAT_ROCK.catY - 17);
        ctx.lineTo(CAT_ROCK.catX - 2, CAT_ROCK.catY - 10);
        ctx.moveTo(CAT_ROCK.catX + 9, CAT_ROCK.catY - 5);
        ctx.lineTo(CAT_ROCK.catX + 11, CAT_ROCK.catY - 17);
        ctx.lineTo(CAT_ROCK.catX + 2, CAT_ROCK.catY - 10);
        ctx.fill();
        ctx.fillStyle = '#ffd166';
        ctx.fillRect(CAT_ROCK.catX - 5, CAT_ROCK.catY - 3, 3.5, 3.5);
        ctx.fillRect(CAT_ROCK.catX + 1.5, CAT_ROCK.catY - 3, 3.5, 3.5);
      },
    });
  }

  // NPCs
  state.npcs.forEach((npc, i) => {
    if (!isVisible(npc.x, npc.y)) return;
    const drawH = npc.heightPx || 52;
    const shadowRx = 11 + Math.max(0, (drawH - 38) / 24) * 5;
    items.push({
      ySort: npc.y + 10,
      anchorX: npc.x,
      anchorY: npc.y + 10,
      draw: () => {
        const bob = Math.sin(tick * 2.8 + i) * 2;
        ctx.save();
        ctx.translate(npc.x, npc.y);

        ctx.fillStyle = 'rgba(0,0,0,0.4)';
        ctx.beginPath();
        ctx.ellipse(0, 12, shadowRx, 5, 0, 0, Math.PI * 2);
        ctx.fill();

        const shouldDrawOnCanvas =
          state.renderNpcSpritesOnCanvas !== false ||
          (state.canvasFallbackNpcIds?.has(npc.id) ?? false);

        if (shouldDrawOnCanvas) {
          if (state.npcSprites && state.npcSprites[npc.id]) {
            const sp = state.npcSprites[npc.id];
            const drawW = (sp.width / sp.height) * drawH;
            ctx.scale(npc.facingLeft ? -1 : 1, 1);
            ctx.imageSmoothingEnabled = false;
            ctx.drawImage(sp.canvas, -drawW / 2, -drawH + 12 + bob, drawW, drawH);
          } else {
            ctx.fillStyle = '#94a3b8';
            ctx.beginPath();
            ctx.arc(0, -12 + bob, 13, 0, Math.PI * 2);
            ctx.fill();
          }
        }
        ctx.restore();
      },
    });
  });

  // Glowing Mysterious Chest / Box spawned after monster retreats
  if (state.boxSpawned && isVisible(MYSTERY_BOX_POS.x, MYSTERY_BOX_POS.y)) {
    items.push({
      ySort: MYSTERY_BOX_POS.y + 10,
      anchorX: MYSTERY_BOX_POS.x,
      anchorY: MYSTERY_BOX_POS.y + 10,
      draw: () => {
        const glow = 40 + Math.sin(tick * 5) * 6;
        drawGlowStamp(ctx, MYSTERY_BOX_POS.x, MYSTERY_BOX_POS.y, glow, 'boxGold', 0.85);

        const boxSp = interiorSprites?.mysteryBox;
        if (boxSp) {
          const bh = 56;
          const bw = (boxSp.width / boxSp.height) * bh;
          ctx.drawImage(boxSp.canvas, Math.round(MYSTERY_BOX_POS.x - bw / 2), Math.round(MYSTERY_BOX_POS.y - bh + 18), Math.round(bw), Math.round(bh));
        } else {
          ctx.fillStyle = '#db2777';
          ctx.strokeStyle = '#fde047';
          ctx.lineWidth = 2.5;
          ctx.fillRect(MYSTERY_BOX_POS.x - 15, MYSTERY_BOX_POS.y - 11, 30, 22);
          ctx.strokeRect(MYSTERY_BOX_POS.x - 15, MYSTERY_BOX_POS.y - 11, 30, 22);
        }
      },
    });
  }

  // Beti — 16-bit 4-directional pixel sprite
  items.push({
    ySort: player.y + 12,
    anchorX: player.x,
    anchorY: player.y + 12,
    draw: () => {
      const hop = player.isMoving ? Math.abs(Math.sin(player.walkTime * 11)) * 2.5 : Math.sin(tick * 3.0) * 0.8;

      ctx.save();
      ctx.translate(player.x, player.y);
      if (player.hiddenInBush || player.camoActive) ctx.globalAlpha = 0.62;

      if (player.shieldActive) {
        ctx.strokeStyle = `rgba(251, 191, 36, ${0.42 + 0.18 * Math.sin(tick * 5)})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(0, -10, 22, 26, 0, 0, Math.PI * 2);
        ctx.stroke();
      }

      ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
      ctx.beginPath();
      ctx.ellipse(0, 14, 14, 5, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.save();
      ctx.scale(player.squash, 2 - player.squash);

      let frame: ProcessedSprite | null = state.chibiSprite;
      if (betiFrames) {
        const dirSet = betiFrames[player.facing] || betiFrames.down;
        if (player.isMoving) {
          if (dirSet.length >= 3) {
            const seq = [0, 1, 0, 2];
            frame = dirSet[seq[Math.floor(player.walkTime * 7.5) % 4]];
          } else {
            frame = dirSet[Math.floor(player.walkTime * 6.5) % dirSet.length];
          }
        } else {
          frame = dirSet[0];
        }
      }

      if (frame) {
        const drawH = 52;
        const drawW = (frame.width / frame.height) * drawH;
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(frame.canvas, Math.round(-drawW / 2), Math.round(-drawH + 14 - hop), Math.round(drawW), Math.round(drawH));
      } else {
        ctx.fillStyle = '#d92638';
        ctx.beginPath();
        ctx.arc(0, -12 - hop, 12, 0, Math.PI * 2);
        ctx.fill();
      }

      if (player.petalCrownActive) {
        for (let p = 0; p < 3; p++) {
          const ang = tick * 3 + (p * Math.PI * 2) / 3;
          ctx.fillStyle = '#f9a8d4';
          ctx.beginPath();
          ctx.arc(Math.cos(ang) * 15, -40 - hop + Math.sin(ang) * 4, 2.8, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      const lx = player.facingLeft ? -13 : 13;
      const ly = -12 - hop * 0.7;
      ctx.fillStyle = state.lanternUpgraded ? '#fde047' : '#fed7aa';
      ctx.beginPath();
      ctx.arc(lx, ly, 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#78350f';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.restore();

      if (player.fishingPhase !== 'idle') {
        const dir = player.facingLeft ? -1 : 1;
        const tipX = dir * 42;
        const tipY = -28 + (player.fishingPhase === 'biting' ? Math.sin(tick * 28) * 4 : 0);
        const bobX = dir * 74;
        const bobY = 20 + (player.fishingPhase === 'biting' ? Math.sin(tick * 24) * 5 : Math.sin(tick * 3) * 2);

        ctx.strokeStyle = '#92400e';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(dir * 10, -8);
        ctx.lineTo(tipX, tipY);
        ctx.stroke();

        ctx.strokeStyle = 'rgba(226, 232, 240, 0.8)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(tipX, tipY);
        ctx.lineTo(bobX, bobY);
        ctx.stroke();

        if (state.cohesiveEffects?.puddleRipples) {
          const rippleIdx = player.fishingPhase === 'biting' ? Math.floor(tick * 8) % 2 : Math.floor(tick * 2.5) % 2;
          const rSp = state.cohesiveEffects.puddleRipples[rippleIdx];
          if (rSp) {
            const rw = player.fishingPhase === 'biting' ? 32 : 24;
            const rh = (rSp.height / rSp.width) * rw;
            ctx.drawImage(rSp.canvas, Math.round(bobX - rw / 2), Math.round(bobY + 2 - rh / 2), rw, Math.round(rh));
          }
        }

        if (state.cohesiveEffects?.fishingBobber) {
          const bSp = state.cohesiveEffects.fishingBobber;
          const bh = 18;
          const bw = (bSp.width / bSp.height) * bh;
          ctx.drawImage(bSp.canvas, Math.round(bobX - bw / 2), Math.round(bobY - bh / 2), Math.round(bw), bh);
        } else {
          ctx.fillStyle = player.fishingPhase === 'biting' ? '#fde047' : '#ef4444';
          ctx.beginPath();
          ctx.arc(bobX, bobY, 5, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(bobX, bobY + 2, 5, 0, Math.PI);
          ctx.fill();
        }

        if (player.fishingPhase === 'biting') {
          ctx.fillStyle = '#fde047';
          ctx.strokeStyle = '#7f1d1d';
          ctx.lineWidth = 3;
          ctx.font = '700 28px Fredoka, sans-serif';
          ctx.textAlign = 'center';
          ctx.strokeText('!', 0, -64);
          ctx.fillText('!', 0, -64);
        }
      }

      ctx.restore();
    },
  });

  // Distant Uncanny Watcher Silhouette
  if (state.watcher && state.watcher.active && state.watcher.alpha > 0.02 && isVisible(state.watcher.x, state.watcher.y)) {
    const wx = state.watcher.x;
    const wy = state.watcher.y;
    const wa = state.watcher.alpha;
    items.push({
      ySort: wy + 8,
      anchorX: wx,
      anchorY: wy + 8,
      draw: () => {
        ctx.save();
        ctx.globalAlpha = wa;
        ctx.fillStyle = 'rgba(4, 7, 14, 0.55)';
        ctx.beginPath();
        ctx.ellipse(wx + 10, wy + 12, 24, 8, 0.15, 0, Math.PI * 2);
        ctx.fill();

        const sp = monsterFrames && monsterFrames[0];
        if (sp) {
          const mh = 104;
          const mw = (sp.width / sp.height) * mh;
          ctx.imageSmoothingEnabled = false;
          ctx.drawImage(sp.canvas, Math.round(wx - mw / 2), Math.round(wy - mh + 16), Math.round(mw), Math.round(mh));
        } else {
          ctx.fillStyle = '#040509';
          ctx.beginPath();
          ctx.ellipse(wx, wy - 18, 13, 40, 0, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      },
    });
  }

  // Cave Shadow Monster — 4-frame pixel sprite sequence (looming -> hunched -> kneeling -> crouching reach)
  if (state.monsterPhase === 'emerging' || state.monsterPhase === 'patrolling') {
    items.push({
      ySort: state.monster.y + 10,
      anchorX: state.monster.x,
      anchorY: state.monster.y + 10,
      draw: () => {
        const mx = state.monster.x;
        const my = state.monster.y;
        ctx.fillStyle = 'rgba(180, 24, 48, 0.12)';
        ctx.strokeStyle = 'rgba(225, 45, 75, 0.42)';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(mx, my, 145, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = 'rgba(4, 7, 14, 0.65)';
        ctx.beginPath();
        ctx.ellipse(mx + 10, my + 12, 30, 10, 0.15, 0, Math.PI * 2);
        ctx.fill();

        if (monsterFrames && monsterFrames.length >= 4) {
          const seq =
            state.monsterPhase === 'emerging'
              ? [0, 1][Math.floor(tick * 2.4) % 2]
              : [0, 1, 2, 3, 2, 1][Math.floor(tick * 3.1) % 6];
          const msp = monsterFrames[seq];
          const mh = 112;
          const mw = (msp.width / msp.height) * mh;
          ctx.save();
          ctx.translate(mx, my);
          ctx.scale(player.x < mx ? -1 : 1, 1);
          ctx.imageSmoothingEnabled = false;
          ctx.drawImage(msp.canvas, Math.round(-mw / 2), Math.round(-mh + 16), Math.round(mw), Math.round(mh));
          ctx.restore();
        } else {
          ctx.fillStyle = '#040508';
          ctx.beginPath();
          ctx.ellipse(mx, my - 12, 22, 46, 0, 0, Math.PI * 2);
          ctx.fill();
        }
      },
    });
  }

  // Sort by Y coordinate & apply horizon 2.5D depth scaling
  items.sort((a, b) => a.ySort - b.ySort);
  const { perspectiveEnabled } = state;
  for (const it of items) {
    const dScale = computeDepthScale(it.anchorY, camera.y, camera.viewH, perspectiveEnabled);
    if (dScale !== 1) {
      ctx.save();
      ctx.translate(it.anchorX, it.anchorY);
      ctx.scale(dScale, dScale);
      ctx.translate(-it.anchorX, -it.anchorY);
      it.draw();
      ctx.restore();
    } else {
      it.draw();
    }
  }

  // Chimney smoke drifts above cabin roofs
  for (const sm of state.chimneySmoke) {
    if (!isVisible(sm.x, sm.y)) continue;
    const a = Math.max(0, (sm.life / sm.maxLife) * 0.24);
    ctx.fillStyle = `rgba(180, 195, 210, ${a})`;
    ctx.beginPath();
    ctx.arc(sm.x, sm.y, sm.r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Drifting low ground fog wisps across Vila da Névoa & Northern Cave
  if (camera.x < RIVER.x2 + 200) {
    ctx.save();
    for (let i = 0; i < 16; i++) {
      const fx = 180 + ((i * 237 + tick * (14 + (i % 4) * 4)) % 1540);
      const fy = 320 + ((i * 193) % 2100);
      if (!isVisible(fx, fy)) continue;
      const fogAlpha = fy < 880 ? 0.14 : 0.08;
      ctx.fillStyle = `rgba(180, 200, 216, ${fogAlpha})`;
      ctx.beginPath();
      ctx.ellipse(fx, fy, 115 + (i % 3) * 35, 24 + (i % 2) * 10, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // Warm lantern glow overlay ("islands of safety" in the dark)
  const glowScale = state.lanternUpgraded ? 1.45 : 1.0;
  for (const l of LANTERNS) {
    if (!isVisible(l.x, l.y)) continue;
    const dScale = computeDepthScale(l.y, camera.y, camera.viewH, perspectiveEnabled);
    const rad = (l.village === 'brisa' ? 120 : 112) * glowScale * dScale;
    const ly = l.y - 44 * dScale;
    drawGlowStamp(
      ctx,
      l.x,
      ly,
      rad,
      l.village === 'brisa' ? 'lanternGold' : 'lanternWarm',
      l.village === 'brisa' ? 0.26 : 0.24
    );
  }

  // Floating proximity speech bubbles
  for (const npc of state.npcs) {
    const b = state.npcBubbles[npc.id];
    if (b && b.alpha > 0.02 && isVisible(npc.x, npc.y)) {
      const dScale = computeDepthScale(npc.y + 10, camera.y, camera.viewH, perspectiveEnabled);
      const quip = npc.proximityQuips[b.quipIndex % npc.proximityQuips.length];
      drawSpeechBubble(ctx, npc.x, npc.y - ((npc.heightPx || 52) - 4) * dScale, npc.name, quip, b.alpha, b.scale * dScale, 'npc');
    }
  }
  if (state.catBubble.alpha > 0.02 && isVisible(CAT_ROCK.x, CAT_ROCK.y)) {
    const dScale = computeDepthScale(CAT_ROCK.y + 8, camera.y, camera.viewH, perspectiveEnabled);
    drawSpeechBubble(
      ctx,
      CAT_ROCK.x,
      CAT_ROCK.catY - 22 * dScale,
      'Gato da Pedra',
      state.catQuipText,
      state.catBubble.alpha,
      state.catBubble.scale * dScale,
      'npc'
    );
  }
  if (state.betiBubble && state.betiBubble.alpha > 0.02 && state.betiBubble.text) {
    const dScale = computeDepthScale(player.y + 12, camera.y, camera.viewH, perspectiveEnabled);
    const header = state.betiBubble.moodLabel ? `Beti · ${state.betiBubble.moodLabel}` : 'Beti';
    drawSpeechBubble(
      ctx,
      player.x,
      player.y - 48 * dScale,
      header,
      state.betiBubble.text,
      state.betiBubble.alpha,
      state.betiBubble.scale * dScale,
      'beti'
    );
  }
}
