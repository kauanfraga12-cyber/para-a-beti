import { NpcId, SideQuestId, SideQuestProgress } from '../../types/game';
import { isBlockedInWorld, NPCS, WORLD_H, WORLD_W } from '../../world/villageData';

export type SocialCharacterId = NpcId | 'cat';
export type SocialDayPhase = 'morning' | 'midday' | 'evening' | 'night';
export interface Point { x: number; y: number }
export interface SocialLifeState {
  day: number;
  daySeconds: number;
  phase: SocialDayPhase;
  affinity: Record<SocialCharacterId, number>;
  lastTalkDay: Partial<Record<SocialCharacterId, number>>;
  rewardedQuests: Set<SideQuestId>;
}
export interface SocialRelationshipView {
  id: SocialCharacterId;
  name: string;
  village: string;
  location: string;
  activity: string;
  affinity: number;
  hearts: number;
  talkedToday: boolean;
}
export interface SocialSnapshot {
  day: number;
  phase: SocialDayPhase;
  phaseLabel: string;
  relationships: SocialRelationshipView[];
}
export interface NpcRoutine {
  id: string;
  destination: Point;
  activity: string;
  location: string;
}

export const SOCIAL_DAY_SECONDS = 180;
export const SOCIAL_PHASE_SECONDS = SOCIAL_DAY_SECONDS / 4;
export const NAV_CELL_SIZE = 24;
const MAX_AFFINITY = 100;
const CHARACTER_IDS: SocialCharacterId[] = [...NPCS.map((npc) => npc.id), 'cat'];
const PHASE_LABELS: Record<SocialDayPhase, string> = {
  morning: 'Manhã',
  midday: 'Tarde',
  evening: 'Entardecer',
  night: 'Noite',
};
const QUEST_BOND: Record<SideQuestId, SocialCharacterId> = {
  cat_fish: 'cat',
  witch_lotus: 'witch',
  dwarf_hammer: 'dwarf',
  master_angler: 'ranger',
  pierre_crops: 'pierre',
  lewis_shorts: 'mayor',
  clint_ore: 'clint',
  gunther_museum: 'gunther',
};

// Slots são destinos sociais próprios de Para a Beti e foram escolhidos em áreas livres do mapa.
const EVENING_STOPS: Record<NpcId, NpcRoutine> = {
  knight: { id: 'evening-lantern', destination: { x: 700, y: 1940 }, activity: 'descansa depois da ronda', location: 'Fogueira da Névoa' },
  torchVillager: { id: 'evening-mist-square', destination: { x: 700, y: 1490 }, activity: 'conversa na praça', location: 'Praça da Névoa' },
  witch: { id: 'evening-bridge', destination: { x: 970, y: 1480 }, activity: 'observa o movimento da ponte', location: 'Passagem da Ponte' },
  dwarf: { id: 'evening-lantern', destination: { x: 760, y: 1940 }, activity: 'cuida das ferramentas perto do fogo', location: 'Fogueira da Névoa' },
  wizard: { id: 'evening-mist-square', destination: { x: 760, y: 1490 }, activity: 'observa a praça', location: 'Praça da Névoa' },
  elder: { id: 'evening-mist-square', destination: { x: 820, y: 1490 }, activity: 'troca notícias com a vila', location: 'Praça da Névoa' },
  goblin: { id: 'evening-alley', destination: { x: 590, y: 560 }, activity: 'vigia o beco de seu esconderijo', location: 'Beco do Goblin' },
  warrior: { id: 'evening-bridge-guard', destination: { x: 2100, y: 1470 }, activity: 'faz a última ronda da ponte', location: 'Ponte de Vila Pelicano' },
  pierre: { id: 'evening-pelican-square', destination: { x: 2835, y: 1560 }, activity: 'fecha a barraca e conversa', location: 'Praça da Fonte' },
  mayor: { id: 'evening-pelican-square', destination: { x: 2895, y: 1560 }, activity: 'cumprimenta os moradores', location: 'Praça da Fonte' },
  clint: { id: 'evening-orchard', destination: { x: 3500, y: 675 }, activity: 'caminha entre as árvores do pomar', location: 'Pomar Dourado' },
  gunther: { id: 'evening-pelican-square', destination: { x: 2775, y: 1560 }, activity: 'dá uma volta pela praça', location: 'Praça da Fonte' },
  ranger: { id: 'evening-lake', destination: { x: 2635, y: 2820 }, activity: 'observa a superfície do lago', location: 'Lago Sereno' },
};

const NPC_BY_ID = new Map(NPCS.map((npc) => [npc.id, npc]));

export function createSocialLifeState(): SocialLifeState {
  return {
    day: 1,
    daySeconds: 0,
    phase: 'morning',
    affinity: Object.fromEntries(CHARACTER_IDS.map((id) => [id, 0])) as Record<SocialCharacterId, number>,
    lastTalkDay: {},
    rewardedQuests: new Set<SideQuestId>(),
  };
}

export function getPhaseLabel(phase: SocialDayPhase): string {
  return PHASE_LABELS[phase];
}

export function advanceSocialClock(state: SocialLifeState, deltaSeconds: number): boolean {
  if (!Number.isFinite(deltaSeconds) || deltaSeconds <= 0) return false;
  state.daySeconds += Math.min(deltaSeconds, 0.25);
  while (state.daySeconds >= SOCIAL_DAY_SECONDS) {
    state.daySeconds -= SOCIAL_DAY_SECONDS;
    state.day += 1;
  }
  const phaseIndex = Math.min(3, Math.floor(state.daySeconds / SOCIAL_PHASE_SECONDS));
  const nextPhase = (['morning', 'midday', 'evening', 'night'] as const)[phaseIndex];
  const changed = nextPhase !== state.phase;
  state.phase = nextPhase;
  return changed;
}

function addAffinity(state: SocialLifeState, id: SocialCharacterId, amount: number): void {
  state.affinity[id] = Math.max(0, Math.min(MAX_AFFINITY, (state.affinity[id] || 0) + amount));
}

export function recordNpcConversation(state: SocialLifeState, id: SocialCharacterId): boolean {
  if (state.lastTalkDay[id] === state.day) return false;
  state.lastTalkDay[id] = state.day;
  addAffinity(state, id, 8);
  return true;
}

export function recordCompletedQuestBonds(state: SocialLifeState, sideQuests: SideQuestProgress): SocialCharacterId[] {
  const changed: SocialCharacterId[] = [];
  for (const questId of Object.keys(QUEST_BOND) as SideQuestId[]) {
    if (sideQuests[questId] !== 'done' || state.rewardedQuests.has(questId)) continue;
    state.rewardedQuests.add(questId);
    const characterId = QUEST_BOND[questId];
    addAffinity(state, characterId, 18);
    changed.push(characterId);
  }
  return changed;
}

export function getSocialSnapshot(state: SocialLifeState): SocialSnapshot {
  const relationships = NPCS.map((npc): SocialRelationshipView => {
    const routine = getNpcRoutine(npc.id, state.day, state.phase);
    return {
      id: npc.id,
      name: npc.name,
      village: npc.village === 'nevoa' ? 'Vila da Névoa' : 'Vila Pelicano',
      location: routine.location,
      activity: routine.activity,
      affinity: state.affinity[npc.id] || 0,
      hearts: Math.floor((state.affinity[npc.id] || 0) / 20),
      talkedToday: state.lastTalkDay[npc.id] === state.day,
    };
  });
  relationships.push({
    id: 'cat',
    name: 'Gato da Pedra',
    village: 'Vila da Névoa',
    location: 'Pedra do Gato',
    activity: 'guarda os segredos da vila',
    affinity: state.affinity.cat || 0,
    hearts: Math.floor((state.affinity.cat || 0) / 20),
    talkedToday: state.lastTalkDay.cat === state.day,
  });
  return { day: state.day, phase: state.phase, phaseLabel: getPhaseLabel(state.phase), relationships };
}

export function getNpcRoutine(npcId: NpcId, day: number, phase: SocialDayPhase): NpcRoutine {
  const npc = NPC_BY_ID.get(npcId);
  if (!npc) throw new Error(`NPC sem definição de rotina social: ${npcId}`);
  if (phase === 'evening') return EVENING_STOPS[npcId];
  if (phase === 'midday' && npc.patrolPoints && npc.patrolPoints.length > 1) {
    const patrolCount = npc.patrolPoints.length - 1;
    const patrolIndex = 1 + ((Math.max(1, day) - 1) % patrolCount);
    const point = npc.patrolPoints[patrolIndex];
    return {
      id: `day-${patrolIndex}`,
      destination: { x: point.x, y: point.y },
      activity: 'cuida de seus afazeres',
      location: 'Seu posto habitual',
    };
  }
  if (phase === 'night') {
    return {
      id: 'night-home',
      destination: { x: npc.x, y: npc.y },
      activity: 'volta para casa e descansa',
      location: 'Em casa',
    };
  }
  return {
    id: 'morning-home',
    destination: { x: npc.x, y: npc.y },
    activity: 'começa o dia em seu posto',
    location: 'Seu posto habitual',
  };
}

interface GridCell { x: number; y: number; index: number }
interface HeapNode { index: number; priority: number }
const GRID_WIDTH = Math.ceil(WORLD_W / NAV_CELL_SIZE);
const GRID_HEIGHT = Math.ceil(WORLD_H / NAV_CELL_SIZE);
const GRID_SIZE = GRID_WIDTH * GRID_HEIGHT;
let walkableGrid: Uint8Array | null = null;

function ensureWalkableGrid(): Uint8Array {
  if (walkableGrid) return walkableGrid;
  const grid = new Uint8Array(GRID_SIZE);
  for (let y = 0; y < GRID_HEIGHT; y++) {
    for (let x = 0; x < GRID_WIDTH; x++) {
      const worldX = Math.min(WORLD_W - 1, x * NAV_CELL_SIZE + NAV_CELL_SIZE / 2);
      const worldY = Math.min(WORLD_H - 1, y * NAV_CELL_SIZE + NAV_CELL_SIZE / 2);
      grid[y * GRID_WIDTH + x] = isBlockedInWorld(worldX, worldY) ? 0 : 1;
    }
  }
  walkableGrid = grid;
  return grid;
}

function cellForPoint(point: Point): GridCell | null {
  const x = Math.max(0, Math.min(GRID_WIDTH - 1, Math.floor(point.x / NAV_CELL_SIZE)));
  const y = Math.max(0, Math.min(GRID_HEIGHT - 1, Math.floor(point.y / NAV_CELL_SIZE)));
  return { x, y, index: y * GRID_WIDTH + x };
}

function nearestWalkableCell(grid: Uint8Array, origin: GridCell): GridCell | null {
  if (grid[origin.index]) return origin;
  for (let radius = 1; radius <= 8; radius++) {
    for (let y = origin.y - radius; y <= origin.y + radius; y++) {
      for (let x = origin.x - radius; x <= origin.x + radius; x++) {
        if (Math.max(Math.abs(x - origin.x), Math.abs(y - origin.y)) !== radius) continue;
        if (x < 0 || x >= GRID_WIDTH || y < 0 || y >= GRID_HEIGHT) continue;
        const index = y * GRID_WIDTH + x;
        if (grid[index]) return { x, y, index };
      }
    }
  }
  return null;
}

function heuristic(a: GridCell, b: GridCell): number {
  const dx = Math.abs(a.x - b.x);
  const dy = Math.abs(a.y - b.y);
  return Math.max(dx, dy) + (Math.SQRT2 - 1) * Math.min(dx, dy);
}

function heapPush(heap: HeapNode[], node: HeapNode): void {
  let index = heap.length;
  heap.push(node);
  while (index > 0) {
    const parent = Math.floor((index - 1) / 2);
    if (heap[parent].priority <= node.priority) break;
    heap[index] = heap[parent];
    index = parent;
  }
  heap[index] = node;
}

function heapPop(heap: HeapNode[]): HeapNode | undefined {
  if (heap.length === 0) return undefined;
  const root = heap[0];
  const tail = heap.pop();
  if (heap.length > 0 && tail) {
    let index = 0;
    while (true) {
      const left = index * 2 + 1;
      const right = left + 1;
      if (left >= heap.length) break;
      const child = right < heap.length && heap[right].priority < heap[left].priority ? right : left;
      if (heap[child].priority >= tail.priority) break;
      heap[index] = heap[child];
      index = child;
    }
    heap[index] = tail;
  }
  return root;
}

function cellCenter(cell: GridCell): Point {
  return {
    x: Math.min(WORLD_W - 1, cell.x * NAV_CELL_SIZE + NAV_CELL_SIZE / 2),
    y: Math.min(WORLD_H - 1, cell.y * NAV_CELL_SIZE + NAV_CELL_SIZE / 2),
  };
}

export function findNpcPath(start: Point, target: Point): Point[] | null {
  if (![start.x, start.y, target.x, target.y].every(Number.isFinite)) return null;
  if (isBlockedInWorld(target.x, target.y)) return null;
  const grid = ensureWalkableGrid();
  const rawStart = cellForPoint(start);
  const rawGoal = cellForPoint(target);
  if (!rawStart || !rawGoal) return null;
  const startCell = nearestWalkableCell(grid, rawStart);
  const goalCell = nearestWalkableCell(grid, rawGoal);
  if (!startCell || !goalCell) return null;
  const startIndex = startCell.index;
  const goalIndex = goalCell.index;
  if (startIndex === goalIndex) {
    return Math.hypot(start.x - target.x, start.y - target.y) < 2 ? [] : [target];
  }
  const open: HeapNode[] = [];
  const cameFrom = new Int32Array(GRID_SIZE);
  cameFrom.fill(-1);
  const gScore = new Float32Array(GRID_SIZE);
  gScore.fill(Number.POSITIVE_INFINITY);
  const closed = new Uint8Array(GRID_SIZE);
  gScore[startIndex] = 0;
  heapPush(open, { index: startIndex, priority: heuristic(startCell, goalCell) });
  const directions = [
    { x: 1, y: 0, cost: 1 }, { x: -1, y: 0, cost: 1 },
    { x: 0, y: 1, cost: 1 }, { x: 0, y: -1, cost: 1 },
    { x: 1, y: 1, cost: Math.SQRT2 }, { x: 1, y: -1, cost: Math.SQRT2 },
    { x: -1, y: 1, cost: Math.SQRT2 }, { x: -1, y: -1, cost: Math.SQRT2 },
  ];
  let reached = false;
  while (open.length > 0) {
    const current = heapPop(open);
    if (!current || closed[current.index]) continue;
    if (current.index === goalIndex) { reached = true; break; }
    closed[current.index] = 1;
    const currentX = current.index % GRID_WIDTH;
    const currentY = Math.floor(current.index / GRID_WIDTH);
    for (const direction of directions) {
      const x = currentX + direction.x;
      const y = currentY + direction.y;
      if (x < 0 || x >= GRID_WIDTH || y < 0 || y >= GRID_HEIGHT) continue;
      const nextIndex = y * GRID_WIDTH + x;
      if (!grid[nextIndex] || closed[nextIndex]) continue;
      if (direction.x !== 0 && direction.y !== 0) {
        const sideA = currentY * GRID_WIDTH + x;
        const sideB = y * GRID_WIDTH + currentX;
        if (!grid[sideA] || !grid[sideB]) continue;
      }
      const tentative = gScore[current.index] + direction.cost;
      if (tentative >= gScore[nextIndex]) continue;
      cameFrom[nextIndex] = current.index;
      gScore[nextIndex] = tentative;
      const cell = { x, y, index: nextIndex };
      heapPush(open, { index: nextIndex, priority: tentative + heuristic(cell, goalCell) });
    }
  }
  if (!reached) return null;
  const reversed: Point[] = [];
  let cursor = goalIndex;
  while (cursor !== startIndex) {
    const cell = { x: cursor % GRID_WIDTH, y: Math.floor(cursor / GRID_WIDTH), index: cursor };
    reversed.push(cellCenter(cell));
    cursor = cameFrom[cursor];
    if (cursor < 0 || reversed.length > GRID_SIZE) return null;
  }
  reversed.reverse();
  const last = reversed[reversed.length - 1];
  if (!last || Math.hypot(last.x - target.x, last.y - target.y) > 1) reversed.push(target);
  return reversed;
}

export function validateSocialData(): string[] {
  const errors: string[] = [];
  for (const npc of NPCS) {
    for (const phase of ['morning', 'midday', 'evening', 'night'] as const) {
      const patrolDays = phase === 'midday' ? Math.max(1, (npc.patrolPoints?.length || 1) - 1) : 1;
      for (let day = 1; day <= patrolDays; day++) {
        const routine = getNpcRoutine(npc.id, day, phase);
        const routeLabel = `${npc.id}/${phase}/dia-${day}`;
        if (isBlockedInWorld(routine.destination.x, routine.destination.y)) {
          errors.push(`${routeLabel} aponta para colisão em ${routine.destination.x},${routine.destination.y}`);
          continue;
        }
        const start = { x: npc.x, y: npc.y };
        const route = findNpcPath(start, routine.destination);
        if (route === null) {
          errors.push(`${routeLabel} sem caminho até ${routine.location}`);
          continue;
        }
        let previous = start;
        for (const point of route) {
          const distance = Math.hypot(point.x - previous.x, point.y - previous.y);
          const samples = Math.max(1, Math.ceil(distance / 8));
          for (let sample = 1; sample <= samples; sample++) {
            const amount = sample / samples;
            const x = previous.x + (point.x - previous.x) * amount;
            const y = previous.y + (point.y - previous.y) * amount;
            if (isBlockedInWorld(x, y)) {
              errors.push(`${routeLabel} cruza colisão perto de ${Math.round(x)},${Math.round(y)}`);
              break;
            }
          }
          previous = point;
          if (errors[errors.length - 1]?.startsWith(routeLabel)) break;
        }
      }
    }
  }
  return errors;
}
