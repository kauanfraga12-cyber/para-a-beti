import assert from 'node:assert/strict';
import { SideQuestProgress } from '../src/types/game';
import {
  advanceSocialClock,
  createSocialLifeState,
  findNpcPath,
  getSocialSnapshot,
  recordCompletedQuestBonds,
  recordNpcConversation,
  validateSocialData,
} from '../src/features/social-life/socialLife';

const routeErrors = validateSocialData();
assert.deepEqual(routeErrors, [], routeErrors.join('\n'));

const social = createSocialLifeState();
assert.equal(social.day, 1);
assert.equal(social.phase, 'morning');
assert.equal(recordNpcConversation(social, 'pierre'), true);
assert.equal(recordNpcConversation(social, 'pierre'), false, 'a conversa deve contar apenas uma vez por dia');
assert.equal(social.affinity.pierre, 8);
const morningView = getSocialSnapshot(social);
assert.equal(morningView.relationships.length, 14);
assert.equal(morningView.relationships.find((person) => person.id === 'pierre')?.location, 'Seu posto habitual');
const eveningSocial = createSocialLifeState();
eveningSocial.phase = 'evening';
assert.equal(getSocialSnapshot(eveningSocial).relationships.find((person) => person.id === 'pierre')?.location, 'Praça da Fonte');
eveningSocial.affinity.pierre = 99;
recordNpcConversation(eveningSocial, 'pierre');
assert.equal(eveningSocial.affinity.pierre, 100, 'afinidade deve respeitar o teto de 100');

for (let i = 0; i < 180; i++) advanceSocialClock(social, 0.25);
assert.equal(social.phase, 'midday', 'a primeira mudança deve ocorrer após um quarto do dia');
for (let i = 0; i < 540; i++) advanceSocialClock(social, 0.25);
assert.equal(social.day, 2, 'o relógio deve avançar exatamente um dia');
assert.equal(social.phase, 'morning');
assert.equal(recordNpcConversation(social, 'pierre'), true, 'a conversa diária reinicia no novo dia');
assert.equal(social.affinity.pierre, 16);
assert.equal(advanceSocialClock(social, Number.NaN), false, 'delta inválido não pode alterar o relógio');

const quests: SideQuestProgress = {
  cat_fish: 'active',
  witch_lotus: 'locked',
  dwarf_hammer: 'locked',
  master_angler: 'active',
  pierre_crops: 'locked',
  lewis_shorts: 'locked',
  clint_ore: 'locked',
  gunther_museum: 'locked',
};
const questSocial = createSocialLifeState();
quests.clint_ore = 'done';
assert.deepEqual(recordCompletedQuestBonds(questSocial, quests), ['clint']);
assert.equal(questSocial.affinity.clint, 18);
assert.deepEqual(recordCompletedQuestBonds(questSocial, quests), [], 'recompensa de missão não pode repetir em sync');
assert.equal(questSocial.affinity.clint, 18);

assert.equal(findNpcPath({ x: 700, y: 1490 }, { x: 20, y: 20 }), null, 'destino fora da área caminhável deve falhar com segurança');
console.log('Vida social: agendas, caminhos, transições e recompensas validados.');
