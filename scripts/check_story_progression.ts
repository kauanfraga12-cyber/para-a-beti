import assert from 'node:assert/strict';
import { createSocialLifeState, getSocialSnapshot, recordCompletedQuestBonds } from '../src/features/social-life/socialLife';
import { createChapterEndingContext } from '../src/features/story-progression/storyProgression';
import { getNextVillageEchoTarget, MIN_VILLAGE_ECHOES_FOR_ALTAR } from '../src/features/village-echoes/echoes';
import type { SideQuestProgress } from '../src/types/game';

assert.equal(MIN_VILLAGE_ECHOES_FOR_ALTAR, 2);
const discoveredEchoes = new Set<string>();
const firstEcho = getNextVillageEchoTarget(discoveredEchoes);
assert.ok(firstEcho, 'deve haver um próximo ponto de memória');
discoveredEchoes.add(firstEcho.id);
const secondEcho = getNextVillageEchoTarget(discoveredEchoes);
assert.ok(secondEcho && secondEcho.id !== firstEcho.id, 'cada ponto deve ser encontrado uma vez');
discoveredEchoes.add(secondEcho.id);
const thirdEcho = getNextVillageEchoTarget(discoveredEchoes);
assert.ok(thirdEcho && thirdEcho.id !== firstEcho.id && thirdEcho.id !== secondEcho.id);
discoveredEchoes.add(thirdEcho.id);
assert.equal(getNextVillageEchoTarget(discoveredEchoes), null, 'não deve haver alvo depois dos três ecos');

const sixQuests: SideQuestProgress = {
  cat_fish: 'done',
  witch_lotus: 'done',
  dwarf_hammer: 'done',
  master_angler: 'done',
  pierre_crops: 'done',
  lewis_shorts: 'done',
  clint_ore: 'locked',
  gunther_museum: 'locked',
};
const social = createSocialLifeState();
recordCompletedQuestBonds(social, sixQuests);
const minimumJourney = createChapterEndingContext({
  sideQuests: sixQuests,
  social: getSocialSnapshot(social),
  visitedHouses: 3,
  totalHouses: 12,
  homeRituals: 0,
  villageEchoes: 2,
});
assert.equal(minimumJourney.tone, 'woven');
assert.equal(minimumJourney.completedQuests, 6);
assert.equal(minimumJourney.villageEchoes, 2);
assert.match(minimumJourney.journeyRecap, /6\/8 favores/);
assert.ok(minimumJourney.strongestBond, 'missões concluídas devem aparecer como vínculo na lembrança');

const completeQuests: SideQuestProgress = {
  cat_fish: 'done',
  witch_lotus: 'done',
  dwarf_hammer: 'done',
  master_angler: 'done',
  pierre_crops: 'done',
  lewis_shorts: 'done',
  clint_ore: 'done',
  gunther_museum: 'done',
};
const deeplyConnected = createSocialLifeState();
recordCompletedQuestBonds(deeplyConnected, completeQuests);
const rootedJourney = createChapterEndingContext({
  sideQuests: completeQuests,
  social: getSocialSnapshot(deeplyConnected),
  visitedHouses: 8,
  totalHouses: 12,
  homeRituals: 1,
  villageEchoes: 3,
});
assert.equal(rootedJourney.tone, 'rooted');
assert.match(rootedJourney.memoryLine, /casa/);
assert.match(rootedJourney.postCreditLine, /não está sozinha/);
assert.ok(rootedJourney.communityScore > minimumJourney.communityScore);

const solitary = createChapterEndingContext({
  sideQuests: sixQuests,
  social: getSocialSnapshot(createSocialLifeState()),
  visitedHouses: 0,
  totalHouses: 12,
  homeRituals: 0,
  villageEchoes: 0,
});
assert.equal(solitary.tone, 'quiet');
assert.equal(solitary.strongestBond, null);
assert.notEqual(solitary.revealLine, minimumJourney.revealLine);
console.log('Progressão narrativa: requisitos de lembranças e finais adaptativos validados.');
