import type { SideQuestProgress } from '../../types/game';
import type { SocialSnapshot } from '../social-life/socialLife';

export type EndingTone = 'quiet' | 'woven' | 'rooted';

export interface ChapterEndingContext {
  tone: EndingTone;
  communityScore: number;
  completedQuests: number;
  totalQuests: number;
  villageEchoes: number;
  visitedHouses: number;
  totalHouses: number;
  homeRituals: number;
  strongestBond: string | null;
  strongestBondAffinity: number;
  memoryLine: string;
  bondLine: string;
  revealLine: string;
  postCreditLine: string;
  journeyRecap: string;
}

export interface ChapterEndingInput {
  sideQuests: SideQuestProgress;
  social: SocialSnapshot;
  visitedHouses: number;
  totalHouses: number;
  homeRituals: number;
  villageEchoes: number;
}

export function createChapterEndingContext(input: ChapterEndingInput): ChapterEndingContext {
  const completedQuests = Object.values(input.sideQuests).filter((status) => status === 'done').length;
  const relationships = input.social.relationships;
  const strongest = relationships.reduce<(typeof relationships)[number] | null>((best, current) => {
    if (!best || current.affinity > best.affinity) return current;
    return best;
  }, null);
  const establishedBonds = relationships.filter((relationship) => relationship.affinity >= 18).length;
  const knownCharacters = relationships.filter((relationship) => relationship.affinity >= 8).length;
  const communityScore =
    completedQuests * 3 +
    Math.min(8, input.visitedHouses) * 2 +
    Math.min(3, input.villageEchoes) * 5 +
    Math.min(4, input.homeRituals) * 7 +
    Math.min(18, establishedBonds * 2 + knownCharacters);
  const tone: EndingTone = communityScore >= 72 ? 'rooted' : communityScore >= 44 ? 'woven' : 'quiet';
  const strongestBond = strongest && strongest.affinity > 0 ? strongest.name : null;
  const strongestBondAffinity = strongestBond ? strongest!.affinity : 0;

  const memoryLine = input.homeRituals > 0
    ? 'Um cheiro de comida quente e chuva atravessa o brilho — a casa que você cuidou também deixou uma lembrança.'
    : input.villageEchoes >= 3
      ? 'O poço, a fogueira e o banco respondem juntos, como se a vila inteira lembrasse de você.'
      : `Os ${input.villageEchoes} ecos que você encontrou voltam em sussurros, incompletos, dentro da caixa.`;

  const bondLine = strongestBond
    ? strongestBondAffinity >= 40
      ? `${strongestBond} reconhece sua voz através do chiado. O vínculo de vocês não parece um detalhe do jogo.`
      : `${strongestBond} aparece por um instante na lembrança — alguém da vila ainda está com você.`
    : 'A caixa devolve apenas o som da chuva. Nenhuma voz conhecida atravessa a névoa.';

  const revealLine = tone === 'rooted'
    ? 'As lembranças se acendem atrás de Beti. A sombra continua ali — mas não consegue apagar tudo o que vocês construíram.'
    : tone === 'woven'
      ? 'No relâmpago, a sombra aparece atrás dela. O brilho da caixa oscila com as vozes que Beti conseguiu guardar.'
      : 'O relâmpago revela algo atrás de Beti. A caixa se fecha, e por um instante ninguém responde.';

  const postCreditLine = tone === 'rooted'
    ? 'A vila permanece acesa na memória de Beti. Então o registro do sistema escreve sozinho: “ela não está sozinha — mas aquilo também se lembra de vocês”.'
    : tone === 'woven'
      ? 'Algumas vozes ainda ecoam na caixa. No último quadro, uma segunda sombra surge ao lado da primeira.'
      : 'A caixa fica em silêncio. O registro do sistema acrescenta uma frase que não estava no script: “ela percebeu você”.';

  const journeyRecap = `${completedQuests}/${Object.keys(input.sideQuests).length} favores · ${input.villageEchoes}/3 lembranças · ${input.visitedHouses}/${input.totalHouses} casas · ${input.homeRituals} rituais completos.`;

  return {
    tone,
    communityScore,
    completedQuests,
    totalQuests: Object.keys(input.sideQuests).length,
    villageEchoes: Math.min(3, input.villageEchoes),
    visitedHouses: input.visitedHouses,
    totalHouses: input.totalHouses,
    homeRituals: input.homeRituals,
    strongestBond,
    strongestBondAffinity,
    memoryLine,
    bondLine,
    revealLine,
    postCreditLine,
    journeyRecap,
  };
}
