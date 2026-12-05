import assert from 'node:assert/strict';
import { HOUSES, NPCS } from '../src/world/villageData';
import {
  createGameSave,
  decodeGameSave,
  GAME_SAVE_KEY,
  GAME_SAVE_VERSION,
  loadGameSave,
  validateGameSave,
  writeGameSave,
} from '../src/features/save-system/saveSystem';
import type { GameSaveDraft } from '../src/features/save-system/saveSystem';
import type { SocialCharacterId } from '../src/features/social-life/socialLife';

const socialIds = [...NPCS.map((npc) => npc.id), 'cat'] as SocialCharacterId[];
const draft: GameSaveDraft = {
  player: {
    x: 870, y: 2420, facing: 'down', currentMap: 'forest',
    interiorX: 240, interiorY: 305, activeHouseId: null, interiorRoom: 'bedroom',
  },
  world: {
    inventory: { papel: true, sino: false, graveto: false },
    caughtFish: { peixinho: 3, carpa: 1, truta: 0, enguia: 0, estrela: 0, lotus: 0 },
    sideQuests: {
      cat_fish: 'done', witch_lotus: 'active', dwarf_hammer: 'has_hammer', master_angler: 'done',
      pierre_crops: 'ready', lewis_shorts: 'locked', clint_ore: 'active', gunther_museum: 'locked',
    },
    collectedCrops: ['crop1'], collectedOres: ['ore2'], hasLewisShorts: false,
    hasAncientFossil: false, metCat: true, offeredAtCave: false, monsterPhase: 'idle',
    monsterX: 100, monsterY: 400, stealthProgress: 0, boxSpawned: false,
    visitedHouses: [HOUSES[0].id], discoveredVillageEchoes: ['well_main'],
    homeProgress: { [HOUSES[0].id]: { cooked: true, eaten: false, bathed: true, rested: false, action: 'cook', actionTime: 1.2 } },
  },
  social: {
    day: 3, daySeconds: 58, phase: 'midday',
    affinity: Object.fromEntries(socialIds.map((id) => [id, id === 'witch' ? 42 : 0])) as Record<SocialCharacterId, number>,
    lastTalkDay: { witch: 3, cat: 2 }, rewardedQuests: ['cat_fish'],
  },
};

const save = createGameSave(draft, new Date('2026-12-03T12:00:00.000Z'));
assert.ok(save, 'deve criar save válido');
assert.equal(save.version, GAME_SAVE_VERSION);

const roundTrip = decodeGameSave(JSON.stringify(save));
assert.deepEqual(roundTrip, save, 'round-trip mantém relíquias, missões, relações e rituais');
assert.equal(decodeGameSave('{broken json'), null, 'JSON truncado é rejeitado');
assert.equal(decodeGameSave('x'.repeat(256_001)), null, 'payload excessivo é rejeitado');
assert.equal(validateGameSave({ ...save, version: 99 }), null, 'versão futura/desconhecida não é aplicada');
assert.equal(validateGameSave({ ...save, player: { ...save.player, x: -1 } }), null, 'coordenada fora do mundo é rejeitada');
assert.equal(validateGameSave({ ...save, world: { ...save.world, sideQuests: { ...save.world.sideQuests, cat_fish: 'inventada' } } }), null, 'estado de missão inválido é rejeitado');
assert.equal(validateGameSave({ ...save, social: { ...save.social, affinity: { ...save.social.affinity, witch: 101 } } }), null, 'afinidade fora do intervalo é rejeitada');
assert.equal(validateGameSave({ ...save, social: { ...save.social, lastTalkDay: { witch: 4 } } }), null, 'data social futura é rejeitada');
assert.equal(validateGameSave({ ...save, world: { ...save.world, visitedHouses: ['casa-inventada'] } }), null, 'id de casa desconhecido é rejeitado');
assert.equal(validateGameSave({ ...save, player: { ...save.player, currentMap: 'interior', activeHouseId: null } }), null, 'interior sem casa ativa é rejeitado');

const storageMap = new Map<string, string>();
const localStorageMock = {
  getItem: (key: string) => storageMap.get(key) ?? null,
  setItem: (key: string, value: string) => { storageMap.set(key, value); },
  removeItem: (key: string) => { storageMap.delete(key); },
  clear: () => storageMap.clear(),
  key: (index: number) => [...storageMap.keys()][index] ?? null,
  get length() { return storageMap.size; },
};
Object.defineProperty(globalThis, 'window', { configurable: true, value: { localStorage: localStorageMock } });
assert.deepEqual(loadGameSave(), { status: 'empty' });
assert.deepEqual(writeGameSave(save!), { ok: true });
assert.equal(storageMap.has(GAME_SAVE_KEY), true);
assert.deepEqual(loadGameSave(), { status: 'available', data: save });
storageMap.set(GAME_SAVE_KEY, '{corrupted');
assert.deepEqual(loadGameSave(), { status: 'invalid' });
storageMap.delete(GAME_SAVE_KEY);
Object.defineProperty(globalThis, 'window', { configurable: true, value: {} });
assert.deepEqual(loadGameSave(), { status: 'unavailable' });

console.log('Save system checks passed: versioning, validation, campaign/social round-trip, corruption and local storage.');
