/**
 * Validação determinística do layout V2 da Vila da Névoa.
 *
 * Uso:
 *   npx tsx scripts/check_vila_nevoa_v2.ts --candidate-only  # geometria proposta, antes de editar dados
 *   npx tsx scripts/check_vila_nevoa_v2.ts                  # geometria + runtime (isBlockedInWorld, A*, save)
 *
 * A seção "candidato" usa apenas as constantes V2_FOOTPRINTS e réplicas das
 * fórmulas de colisão de villageData.ts, para detectar conflitos antes de
 * alterar HOUSES. A seção "runtime" usa isBlockedInWorld, as rotas A* de
 * socialLife.ts e a recuperação de save de saveSystem.ts.
 */
import assert from 'node:assert/strict';
import {
  AMBIENT_HOUSES,
  HOUSES,
  NPCS,
  PROPS,
  TREES,
  WORLD_H,
  WORLD_W,
  isBlockedInWorld,
  type PropDef,
} from '../src/world/villageData';
import {
  findNpcPath,
  getNpcRoutine,
  validateSocialData,
  type SocialDayPhase,
} from '../src/features/social-life/socialLife';
import {
  createGameSave,
  findSafeForestPosition,
  validateGameSave,
  type GameSaveDraft,
} from '../src/features/save-system/saveSystem';
import type { SocialCharacterId } from '../src/features/social-life/socialLife';

interface Footprint {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
}

// Masterplan técnico, seção 3 — footprints-alvo da V2 (ainda propostos no documento).
const V2_FOOTPRINTS: Footprint[] = [
  { id: 'house5', x: 260, y: 700, w: 205, h: 180 },
  { id: 'house2', x: 540, y: 735, w: 235, h: 165 },
  { id: 'house6', x: 1110, y: 760, w: 200, h: 175 },
  { id: 'house3', x: 230, y: 1230, w: 245, h: 165 },
  { id: 'house4', x: 1050, y: 1230, w: 225, h: 170 },
  { id: 'house1', x: 280, y: 1740, w: 225, h: 170 },
];

const SOLID_PROP_KINDS = new Set<PropDef['kind']>([
  'well', 'barrels', 'crate', 'campfire', 'totem', 'wagon', 'buriedChest', 'fence', 'tombstone',
]);
// Corredor R1 (proposto): faixa que liga as portas de H5/H2 à espinha central.
// Nenhum NPC deve estacionar dentro dela.
const R1_CORRIDOR = { x1: 300, y1: 895, x2: 835, y2: 1045 };
const PHASES: SocialDayPhase[] = ['morning', 'midday', 'evening', 'night'];
const errors: string[] = [];
const warnings: string[] = [];

function check(condition: boolean, message: string): void {
  if (!condition) errors.push(message);
}

function doorFor(h: Footprint): { x: number; y: number } {
  return { x: Math.round(h.x + h.w / 2), y: h.y + h.h + 15 };
}

function insideActiveHouse(h: { x: number; y: number; w: number; h: number }, x: number, y: number, top = 42): boolean {
  return x + 14 > h.x + 8 && x - 14 < h.x + h.w - 8 && y + 6 > h.y + top && y - 10 < h.y + h.h;
}

function propExtent(p: PropDef): { rx: number; ry: number } {
  switch (p.kind) {
    case 'well': return { rx: 34, ry: 34 };
    case 'barrels':
    case 'crate':
    case 'campfire': return { rx: 24, ry: 24 };
    case 'totem': return { rx: 22, ry: 22 };
    case 'wagon': return { rx: 42, ry: 24 };
    case 'buriedChest': return { rx: 26, ry: 16 };
    case 'fence': return { rx: 34, ry: 12 };
    case 'tombstone': return { rx: 18, ry: 18 };
    default: return { rx: 0, ry: 0 };
  }
}

function blockedByProp(p: PropDef, x: number, y: number): boolean {
  const dx = x - p.x;
  const dy = y - p.y;
  const { rx, ry } = propExtent(p);
  if (p.kind === 'wagon' || p.kind === 'buriedChest' || p.kind === 'fence') {
    return Math.abs(dx) < rx && Math.abs(dy) < ry;
  }
  const radius = p.kind === 'well' ? 34 : p.kind === 'totem' ? 22 : p.kind === 'tombstone' ? 18 : 24;
  return dx * dx + dy * dy < radius * radius;
}

function blockedByTree(x: number, y: number): boolean {
  return TREES.some((t) => {
    const dx = x - t.x;
    const dy = y - t.y;
    const r = 18 * t.scale;
    return dx * dx + dy * dy < r * r;
  });
}

/** Réplica local das regras de colisão da Névoa, sem depender do HOUSES atual. */
function candidateBlocked(x: number, y: number): boolean {
  for (const h of V2_FOOTPRINTS) if (insideActiveHouse(h, x, y)) return true;
  for (const h of HOUSES) {
    if (h.village === 'nevoa') continue;
    if (insideActiveHouse(h, x, y)) return true;
  }
  for (const h of AMBIENT_HOUSES) if (insideActiveHouse(h, x, y, 35)) return true;
  for (const p of PROPS) if (blockedByProp(p, x, y)) return true;
  if (blockedByTree(x, y)) return true;
  return false;
}

function inDoorPad(point: { x: number; y: number }, door: { x: number; y: number }): boolean {
  return Math.abs(point.x - door.x) <= 64 && point.y >= door.y - 4 && point.y <= door.y + 124;
}

function padSamples(door: { x: number; y: number }): Array<{ x: number; y: number }> {
  const points: Array<{ x: number; y: number }> = [];
  for (let x = door.x - 64; x <= door.x + 64; x += 8) {
    for (let y = door.y - 4; y <= door.y + 124; y += 8) points.push({ x, y });
  }
  return points;
}

// ---------------------------------------------------------------------------
// Candidato — independe do estado atual de HOUSES.
// ---------------------------------------------------------------------------
for (const h of V2_FOOTPRINTS) {
  for (const p of PROPS) {
    if (!SOLID_PROP_KINDS.has(p.kind)) continue;
    const { rx, ry } = propExtent(p);
    const samples = [
      { x: p.x, y: p.y }, { x: p.x - rx, y: p.y }, { x: p.x + rx, y: p.y },
      { x: p.x, y: p.y - ry }, { x: p.x, y: p.y + ry },
    ];
    if (samples.some((s) => insideActiveHouse(h, s.x, s.y))) {
      errors.push(`${h.id} sobrepõe o prop sólido ${p.id} em ${p.x},${p.y}`);
    }
  }
  for (const t of TREES) {
    if (insideActiveHouse(h, t.x, t.y)) {
      errors.push(`${h.id} sobrepõe a árvore em ${t.x},${t.y}`);
    }
  }

  const door = doorFor(h);
  const blocked = padSamples(door).filter((s) => candidateBlocked(s.x, s.y));
  if (blocked.length) {
    const sample = blocked[0];
    errors.push(`${h.id} pad da porta ${door.x},${door.y} tem ${blocked.length} amostra(s) bloqueada(s); primeira em ${sample.x},${sample.y}`);
  }
}

for (const npc of NPCS.filter((n) => n.village === 'nevoa')) {
  const points = [{ x: npc.x, y: npc.y }, ...(npc.patrolPoints ?? [])];
  for (const point of points) {
    for (const h of V2_FOOTPRINTS) {
      if (inDoorPad(point, doorFor(h))) {
        errors.push(`${npc.id} em ${point.x},${point.y} ocupa o pad da porta de ${h.id}`);
      }
    }
    if (candidateBlocked(point.x, point.y)) {
      errors.push(`${npc.id} em ${point.x},${point.y} fica dentro de colisor candidato`);
    }
    if (point.x >= R1_CORRIDOR.x1 && point.x <= R1_CORRIDOR.x2 &&
        point.y >= R1_CORRIDOR.y1 && point.y <= R1_CORRIDOR.y2) {
      errors.push(`${npc.id} em ${point.x},${point.y} estaciona no corredor R1`);
    }
  }
}

// ---------------------------------------------------------------------------
// Runtime — exige os dados V2 já aplicados.
// ---------------------------------------------------------------------------
const candidateOnly = process.argv.includes('--candidate-only');
if (!candidateOnly) {
  for (const h of V2_FOOTPRINTS) {
    const runtime = HOUSES.find((house) => house.id === h.id);
    if (!runtime) {
      errors.push(`${h.id} ausente de HOUSES`);
      continue;
    }
    const door = doorFor(h);
    check(runtime.x === h.x && runtime.y === h.y && runtime.w === h.w && runtime.h === h.h,
      `${h.id} footprint divergente: ${runtime.x},${runtime.y},${runtime.w},${runtime.h}`);
    check(runtime.doorX === door.x && runtime.doorY === door.y,
      `${h.id} porta divergente: ${runtime.doorX},${runtime.doorY} (esperado ${door.x},${door.y})`);

    if (isBlockedInWorld(door.x, door.y)) {
      errors.push(`${h.id} porta ${door.x},${door.y} bloqueada por isBlockedInWorld`);
    }
    // ForestRpg devolve Beti em doorX, doorY+26 ao sair da casa.
    if (isBlockedInWorld(door.x, door.y + 26)) {
      errors.push(`${h.id} spawn de saída ${door.x},${door.y + 26} bloqueado`);
    }
    const runtimeBlocked = padSamples(door).filter((s) => isBlockedInWorld(s.x, s.y));
    if (runtimeBlocked.length) {
      const sample = runtimeBlocked[0];
      errors.push(`${h.id} pad runtime tem ${runtimeBlocked.length} amostra(s) bloqueada(s); primeira em ${sample.x},${sample.y}`);
    }
  }

  for (const message of validateSocialData()) errors.push(`social: ${message}`);

  for (const npc of NPCS.filter((n) => n.village === 'nevoa')) {
    const start = { x: npc.x, y: npc.y };
    check(!isBlockedInWorld(start.x, start.y), `${npc.id} nasce em colisor`);
    const points = [...(npc.patrolPoints ?? [])];
    for (let i = 1; i < points.length; i++) {
      const route = findNpcPath(points[i - 1], points[i]);
      if (!route) errors.push(`${npc.id} sem A* entre patrulhas ${i - 1} e ${i}`);
      else sampleRoute(npc.id, points[i - 1], route);
    }
    for (const phase of PHASES) {
      const patrolDays = phase === 'midday' ? Math.max(1, (npc.patrolPoints?.length ?? 1) - 1) : 1;
      for (let day = 1; day <= patrolDays; day++) {
        const routine = getNpcRoutine(npc.id, day, phase);
        if (isBlockedInWorld(routine.destination.x, routine.destination.y)) {
          errors.push(`${npc.id}/${phase}/dia-${day} destino bloqueado`);
          continue;
        }
        const route = findNpcPath(start, routine.destination);
        if (!route) errors.push(`${npc.id}/${phase}/dia-${day} sem rota A*`);
        else sampleRoute(npc.id, start, route);
      }
    }
  }

  // Rotas de ida/volta entre portas V2 e marcos da Névoa.
  const anchors: Array<{ label: string; x: number; y: number }> = [
    ...V2_FOOTPRINTS.map((h) => {
      const door = doorFor(h);
      return { label: `porta ${h.id}`, x: door.x, y: door.y + 40 };
    }),
    { label: 'poço', x: 540, y: 1620 },
    { label: 'fogueira', x: 700, y: 1945 },
    { label: 'banco norte', x: 695, y: 1215 },
    { label: 'banco praça', x: 1035, y: 1770 },
    { label: 'ponte', x: 1680, y: 1505 },
    { label: 'esconderijo', x: 595, y: 430 },
  ];
  const spine = { label: 'espinha', x: 870, y: 1500 };
  for (const anchor of anchors) {
    check(!isBlockedInWorld(anchor.x, anchor.y), `marco ${anchor.label} em colisor`);
    for (const [from, to] of [[anchor, spine], [spine, anchor]] as const) {
      const route = findNpcPath({ x: from.x, y: from.y }, { x: to.x, y: to.y });
      if (!route) errors.push(`sem rota ${from.label} -> ${to.label}`);
      else sampleRoute(`${from.label}->${to.label}`, from, route);
    }
  }

  // Saves antigos: posições V1 que hoje caem dentro de uma casa/prop V2.
  const oldDoorSpots = [
    { id: 'house5', x: 288, y: 885 },
    { id: 'house2', x: 882, y: 960 },
    { id: 'house6', x: 1320, y: 840 },
    { id: 'house3', x: 318, y: 1500 },
    { id: 'house4', x: 1422, y: 1445 },
    { id: 'house1', x: 308, y: 2125 },
  ];
  const obstructed: Array<{ id: string; x: number; y: number }> = [];
  for (const spot of oldDoorSpots) {
    const safe = findSafeForestPosition(spot.x, spot.y);
    check(!isBlockedInWorld(safe.x, safe.y), `realocação falhou para save em ${spot.id} (${spot.x},${spot.y})`);
    if (isBlockedInWorld(spot.x, spot.y)) obstructed.push(spot);
  }
  for (const h of V2_FOOTPRINTS) {
    const center = { x: h.x + h.w / 2, y: h.y + h.h / 2 };
    const safe = findSafeForestPosition(center.x, center.y);
    check(!isBlockedInWorld(safe.x, safe.y), `realocação falhou para centro de ${h.id}`);
  }
  warnings.push(`${obstructed.length} porta(s) V1 passaram a ser colisor na V2: ${obstructed.map((s) => s.id).join(', ') || 'nenhuma'}`);

  const socialIds = [...NPCS.map((npc) => npc.id), 'cat'] as SocialCharacterId[];
  const draft: GameSaveDraft = {
    player: {
      x: 870, y: 2420, facing: 'down', currentMap: 'forest',
      interiorX: 240, interiorY: 305, activeHouseId: null, interiorRoom: 'bedroom',
    },
    world: {
      inventory: { papel: true, sino: false, graveto: false },
      caughtFish: { peixinho: 0, carpa: 0, truta: 0, enguia: 0, estrela: 0, lotus: 0 },
      sideQuests: {
        cat_fish: 'active', witch_lotus: 'locked', dwarf_hammer: 'locked', master_angler: 'active',
        pierre_crops: 'locked', lewis_shorts: 'locked', clint_ore: 'locked', gunther_museum: 'locked',
      },
      collectedCrops: [], collectedOres: [], hasLewisShorts: false,
      hasAncientFossil: false, metCat: true, offeredAtCave: false, monsterPhase: 'idle',
      monsterX: 870, monsterY: 395, stealthProgress: 0, boxSpawned: false,
      visitedHouses: [], discoveredVillageEchoes: [], homeProgress: {},
    },
    social: {
      day: 1, daySeconds: 0, phase: 'morning',
      affinity: Object.fromEntries(socialIds.map((id) => [id, 0])) as Record<SocialCharacterId, number>,
      lastTalkDay: {}, rewardedQuests: [],
    },
  };
  const baseSave = createGameSave(draft);
  assert.ok(baseSave, 'save base precisava ser válido');
  for (const spot of obstructed) {
    const loaded = validateGameSave({ ...baseSave, player: { ...baseSave.player, x: spot.x, y: spot.y } });
    check(loaded !== null, `save em ${spot.id} foi rejeitado em vez de realocado`);
    if (loaded) check(!isBlockedInWorld(loaded.player.x, loaded.player.y), `save em ${spot.id} realocado para colisor`);
  }
  check(validateGameSave(baseSave) !== null, 'save válido não pode ser rejeitado pela realocação');
  check(findSafeForestPosition(Number.NaN, Number.NaN).x <= WORLD_W, 'posição inválida precisa de fallback');
  check(findSafeForestPosition(-500, -500).y >= 0 && findSafeForestPosition(-500, -500).y <= WORLD_H, 'fallback fora do mundo');
}

function sampleRoute(label: string, start: { x: number; y: number }, route: Array<{ x: number; y: number }>): void {
  let previous = start;
  for (const point of route) {
    const distance = Math.hypot(point.x - previous.x, point.y - previous.y);
    const samples = Math.max(1, Math.ceil(distance / 8));
    for (let i = 1; i <= samples; i++) {
      const t = i / samples;
      const x = previous.x + (point.x - previous.x) * t;
      const y = previous.y + (point.y - previous.y) * t;
      if (isBlockedInWorld(x, y)) {
        errors.push(`${label} cruza colisor em ${Math.round(x)},${Math.round(y)}`);
        break;
      }
    }
    previous = point;
  }
}

for (const warning of warnings) console.log(`Aviso: ${warning}`);
if (errors.length) {
  console.error(`Vila da Névoa V2: ${errors.length} conflito(s):`);
  for (const error of errors) console.error(` - ${error}`);
  process.exit(1);
}
console.log(candidateOnly
  ? 'Geometria candidata V2: footprints, props, pads e NPCs sem conflito.'
  : 'Vila da Névoa V2: geometria, pads, colisão, A* social, marcos e save sem conflito.');
