import type { RelicKey, SideQuestProgress } from '../../types/game';

const RELIC_QUEST_REQUIREMENTS: Record<RelicKey, number> = {
  papel: 0,
  sino: 4,
  graveto: 6,
};

export function getCompletedSideQuestCount(progress: SideQuestProgress): number {
  return Object.values(progress).filter((status) => status === 'done').length;
}

export function getRelicQuestRequirement(relic: RelicKey): number {
  return RELIC_QUEST_REQUIREMENTS[relic];
}

export function getRelicGateMessage(relic: RelicKey, completedQuests: number): string {
  const required = getRelicQuestRequirement(relic);
  const relicName = relic === 'sino' ? 'O eco do Sino' : 'O Graveto Encantado';
  return `${relicName} permanece adormecido. Ajude moradores em mais missões para despertá-lo (${Math.min(completedQuests, required)}/${required}).`;
}
