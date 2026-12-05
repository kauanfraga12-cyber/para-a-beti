import { DialogueLine, Mood } from '../types/game';
import {
  BRIDGE,
  CAVE,
  CEMETERY_RECT,
  EAST_BRIDGES,
  LAGO_SERENO,
  PELICAN_RIVER,
  PLAYGROUND_POS,
  PropDef,
  RIVER,
  TOWN_FOUNTAIN,
} from './villageData';

export interface BetiZoneThought {
  id: string;
  text: string;
  moodLabel?: string;
}

export function detectBetiZone(x: number, y: number): BetiZoneThought | null {
  // 1. Vila da Névoa — Northern Cave Corridor
  if (x < RIVER.x1 && y < 650 && Math.abs(x - CAVE.x) < 420) {
    return {
      id: 'cave_approach',
      moodLabel: 'Arrepiada',
      text: 'Essa névoa perto do arco tá gelada... Kyo, juro que se pular algo daí eu te dou um soco!',
    };
  }

  // 2. Vila da Névoa — Southern Fog Plaza
  if (x < RIVER.x1 && y > 1850 && x > 420 && x < 1300) {
    return {
      id: 'mist_plaza',
      moodLabel: 'Pensativa',
      text: 'Chuva, lanternas e madeira molhada... Bem a cara do Kyo fazer um lugar assustador mas meio fofo.',
    };
  }

  // 3. Approaching the Grand Bridge
  if (x >= BRIDGE.x1 - 90 && x <= BRIDGE.x2 + 90 && y >= BRIDGE.y1 - 60 && y <= BRIDGE.y2 + 60) {
    return {
      id: 'bridge_crossing',
      moodLabel: 'Curiosa',
      text: 'Olha o tamanho dessa ponte de madeira! Será que o Kyo colocou algo legal do outro lado?',
    };
  }

  // 4. First arrival in Vila Pelicano (West park & plaza entrance)
  if (x >= RIVER.x2 + 20 && x < 2450 && y > 1250 && y < 1750) {
    return {
      id: 'pelican_welcome',
      moodLabel: 'Encantada',
      text: 'Pétalas rosas e vaga-lumes?! Tá bom, Kyo... eu admito, essa vila tem seu charme.',
    };
  }

  // 5. Town Square Fountain
  if (Math.hypot(x - TOWN_FOUNTAIN.x, y - TOWN_FOUNTAIN.y) < 230) {
    return {
      id: 'town_square',
      moodLabel: 'Observadora',
      text: 'Uma fonte bem no meio da praça... Se eu jogar uma moeda, será que o Kyo realiza um desejo meu?',
    };
  }

  // 6. Cemetery
  if (
    x >= CEMETERY_RECT.x - 95 &&
    x <= CEMETERY_RECT.x + CEMETERY_RECT.w + 95 &&
    y >= CEMETERY_RECT.y - 95 &&
    y <= CEMETERY_RECT.y + CEMETERY_RECT.h + 95
  ) {
    return {
      id: 'cemetery',
      moodLabel: 'Tensa',
      text: 'Um cemitério silencioso no meio da vila... Kyo, você tem um senso de humor bem suspeito!',
    };
  }

  // 7. Lago Sereno & Pier
  if (
    Math.hypot(x - LAGO_SERENO.cx, y - LAGO_SERENO.cy) < LAGO_SERENO.rx + 150 &&
    y > 2450
  ) {
    return {
      id: 'lago_sereno',
      moodLabel: 'Calma',
      text: 'A água do Lago Sereno reflete as lanternas tão bonitinho... Dá até vontade de pescar em paz.',
    };
  }

  // 8. Willow Lane / Pumpkin Cottage
  if (x > 2120 && x < 3180 && y > 2180 && y < 2480) {
    return {
      id: 'willow_lane',
      moodLabel: 'Aconchegante',
      text: 'Essas abóboras tortinhas na varanda parecem até piscar pra mim... que cheirinho bom de canela!',
    };
  }

  // 9. Bosque Norte / Cabana do Caçador & Playground
  if (x >= 2140 && x <= 3680 && y < 880) {
    if (Math.hypot(x - PLAYGROUND_POS.x, y - PLAYGROUND_POS.y) < 240) {
      return {
        id: 'playground_park',
        moodLabel: 'Nostálgica',
        text: 'Uma fogueira acesa perto do parquinho... Parece cenário daquelas histórias que o Kyo inventa.',
      };
    }
    return {
      id: 'orchard_north',
      moodLabel: 'Animada',
      text: 'Folhas de outono e árvores douradas! Meus laços rosas até combinam com essa paleta.',
    };
  }

  // 10. Eastern River Bridges & Bank
  if (x >= PELICAN_RIVER.x2 + 10) {
    return {
      id: 'east_bank',
      moodLabel: 'Exploradora',
      text: 'Bigorna batendo no ferro e uma capela antiga em ruínas... Essa vila é maior do que parecia!',
    };
  }

  // Check if crossing any eastern bridge
  for (const eb of EAST_BRIDGES) {
    if (x >= eb.x1 - 30 && x <= eb.x2 + 30 && y >= eb.y1 - 30 && y <= eb.y2 + 30) {
      return {
        id: 'east_bridge',
        moodLabel: 'Curiosa',
        text: 'Mais uma ponte sobre o rio escuro! Adoro o barulhinho das tábuas nos meus sapatos.',
      };
    }
  }

  return null;
}

export const BETI_LIGHTNING_QUIPS = [
  'AAAH!! Que trovão alto!! Kyo, abaixa o volume desse céu!',
  'Iek! Quase derrubei minha lanterna com esse relâmpago!',
  'M-meu cabelo até arrepiou! Não gosto nada de tempestade...',
];

export const BETI_IDLE_QUIPS = [
  'Kyo? Você tá aí olhando ou foi pegar alguma coisa pra comer?',
  'Se eu ficar parada aqui na chuva, meus laços rosas vão ficar todos encharcados...',
  'Ei... por que eu sinto que tem alguém rindo da minha cara enquanto eu não ando?',
  'Hmm... o Kyo realmente caprichou nos detalhes dessa floresta, né? Não que eu vá elogiar na cara dele!',
];

export const BETI_HIDING_QUIPS = [
  'Shhh... nem respira, Beti... finge que você é uma folha...',
  'Se o Kyo estiver vendo eu encolhida nesse mato, nunca mais olho na cara dele!',
  'Coração, para de bater tão alto! A criatura tá ali perto!',
];

export const BETI_AMBIENT_MIST_QUIPS = [
  'Por que todo mundo nessa vila fala por enigmas? Típico do Kyo...',
  'Minha lanterna até que deixa o escuro menos assustador. Só um pouquinho!',
  'Se aparecer mais um espelho estranho, eu passo reto fingindo que não vi.',
  'Será que o Kyo pensou em mim quando escolheu esses laços rosas...?',
];

export const BETI_AMBIENT_PELICAN_QUIPS = [
  'Os moradores daqui têm cada mania esquisita... mas eu gosto dessa calma.',
  'Olha as borboletas! Quase dá pra esquecer que há um vulto lá do outro lado do rio.',
  'Aposto que o Kyo acha que eu não consigo completar todas as missões dessa vila. Hmph!',
  'Esse cheirinho de chuva limpa com flores é tão gostoso...',
];

export function pickRandomQuip(list: string[], lastText?: string): string {
  if (list.length === 0) return '';
  if (list.length === 1) return list[0];
  const filtered = lastText ? list.filter((t) => t !== lastText) : list;
  const pool = filtered.length > 0 ? filtered : list;
  return pool[Math.floor(Math.random() * pool.length)];
}

export function getPropInteractLabel(p: PropDef): string {
  switch (p.kind) {
    case 'well':
      return '[E / Espaço] Espiar no Poço';
    case 'campfire':
      return '[E / Espaço] Aquecer na Fogueira';
    case 'totem':
      return '[E / Espaço] Observar Totem Rúnico';
    case 'tombstone':
      return '[E / Espaço] Ler Lápide Antiga';
    case 'buriedChest':
      return '[E / Espaço] Examinar Baú Enterrado';
    case 'wagon':
      return '[E / Espaço] Olhar Carroça Quebrada';
    case 'mailbox':
      return '[E / Espaço] Abrir Caixa de Correio';
    case 'bench':
      return '[E / Espaço] Sentar no Banco';
    case 'sign':
      return '[E / Espaço] Ler Placa';
    case 'barrels':
      return '[E / Espaço] Checar Barris';
    case 'crate':
      return '[E / Espaço] Examinar Caixote';
    default:
      return '[E / Espaço] Examinar';
  }
}

export function getAmbientPropDialogue(
  p: PropDef,
  ctxInfo: { village: 'Vila da Névoa' | 'Vila Pelicano'; relicCount: number }
): DialogueLine[] {
  const { id, kind, label } = p;

  if (id === 'well_main') {
    return [
      {
        speaker: 'Beti',
        mood: 'curious',
        text: 'Um poço de pedra coberto de musgo... A água lá embaixo está escura igual um espelho.',
      },
      {
        speaker: 'Beti',
        mood: 'scared',
        text: 'Ué... por um segundo achei ter visto dois olhinhos brilhando no fundo?! Kyo, para com essas brincadeiras!!',
      },
    ];
  }

  if (id === 'well_brisa') {
    return [
      {
        speaker: 'Beti',
        mood: 'playful',
        text: 'Esse poço perto da Cabana da Pam parece bem mais limpinho do que o da Vila da Névoa!',
      },
      {
        speaker: 'Beti',
        mood: 'blush',
        text: 'Se eu pedir bem baixinho para o Kyo aparecer logo... será que funciona? Ah, esquece o que eu disse!!',
      },
    ];
  }

  if (kind === 'campfire') {
    return id === 'campfire_nevoa'
      ? [
          {
            speaker: 'Beti',
            mood: 'happy',
            text: 'Ai, que alívio sentir esse calorzinho no meio da chuva fria! A panela de ferro ainda tá até morna.',
          },
          {
            speaker: 'Beti',
            mood: 'curious',
            text: 'Quem será que acendeu essa fogueira antes de eu chegar? Será que alguém esteve esperando por mim?',
          },
        ]
      : [
          {
            speaker: 'Beti',
            mood: 'normal',
            text: 'As brasas estalam tão gostoso aqui... Quase dá vontade de ficar só olhando pro fogo.',
          },
          {
            speaker: 'Beti',
            mood: 'wink',
            text: 'Ei, Kyo! Se tiver marshmallow aí nos bastidores do jogo, pode ir mandando!',
          },
        ];
  }

  if (kind === 'totem') {
    return [
      {
        speaker: 'Beti',
        mood: 'curious',
        text: 'Um totem entalhado à mão com runas roxas brilhantes... Dá um arrepio só de chegar perto.',
      },
      {
        speaker: 'Beti',
        mood: ctxInfo.relicCount === 3 ? 'determined' : 'blush',
        text:
          ctxInfo.relicCount === 3
            ? 'As runas estão vibrando junto com as três relíquias na minha bolsa! Acho que falta pouco...'
            : 'Kyo colocou símbolos misteriosos até nas árvores! Ele deve achar que eu sou alguma detetive corajosa... hmph, e sou mesmo!',
      },
    ];
  }

  if (kind === 'buriedChest') {
    return [
      {
        speaker: 'Beti',
        mood: 'curious',
        text: 'Um baú de ferro antigo preso na lama entre as lápides... Tá trancado com um cadeado enferrujado!',
      },
      {
        speaker: 'Beti',
        mood: 'angry',
        text: 'Ei!! Não abre?! Kyo, colocar um baú brilhante no cemitério só de enfeite é maldade pura!',
      },
    ];
  }

  if (kind === 'tombstone') {
    const epitaphs: Record<string, { first: string; second: string; mood2: Mood }> = {
      tomb_1: {
        first: '“Aqui repousa quem esqueceu a lanterna antes de cruzar a ponte.” Que frase mais macabra!',
        second: 'Ainda bem que eu tô segurando a minha bem firme!',
        mood2: 'scared',
      },
      tomb_2: {
        first: 'As letras estão quase apagadas pelo musgo... Só dá pra ler “Sussurros sob as raízes de outono”.',
        second: 'Por que todo lugar bonito de jogo indie tem um cemitério escondido no meio?',
        mood2: 'curious',
      },
      tomb_3: {
        first: 'Alguém deixou uma florzinha seca em cima dessa lápide antiga.',
        second: 'Mesmo sendo assustador, dá uma sensação meio melancólica e gentil ao mesmo tempo...',
        mood2: 'sad',
      },
      tomb_4: {
        first: 'Tem uns arranhões perto da base dessa pedra... Espero que seja só coisa do Gato da Pedra!',
        second: 'Kyo, se aparecer uma mão saindo da terra agora, eu desinstalo esse mapa!',
        mood2: 'angry',
      },
    };
    const pick = epitaphs[id] ?? {
      first: 'Uma lápide antiga inclinada pelo tempo. O musgo cobriu quase o nome inteiro.',
      second: 'Melhor não ficar encarando por muito tempo... vai que a pedra responde.',
      mood2: 'scared' as Mood,
    };
    return [
      { speaker: 'Beti', mood: 'curious', text: pick.first },
      { speaker: 'Beti', mood: pick.mood2, text: pick.second },
    ];
  }

  if (kind === 'wagon') {
    return [
      {
        speaker: 'Beti',
        mood: 'curious',
        text: 'Uma carroça de madeira com a roda quebrada no meio da lama. Parece que abandonaram tudo com pressa.',
      },
      {
        speaker: 'Beti',
        mood: 'playful',
        text: 'Se o Kyo fosse o cocheiro, aposto que teria deixado cair todas as maçãs tentando olhar pro mapa!',
      },
    ];
  }

  if (kind === 'mailbox') {
    return id === 'mailbox_lewis'
      ? [
          {
            speaker: 'Beti',
            mood: 'curious',
            text: 'A caixa de correio do Prefeito Lewis está entupida de envelopes... um deles tá até escrito "URGENTE · ROXO".',
          },
          {
            speaker: 'Beti',
            mood: 'playful',
            text: 'Hihihi... esse prefeito guarda cada segredo estranho!',
          },
        ]
      : [
          {
            speaker: 'Beti',
            mood: 'curious',
            text: 'Espiei dentro da caixa de correio... só cartas antigas cheirando a chuva e papel amarelado.',
          },
          {
            speaker: 'Beti',
            mood: 'blush',
            text: 'Por um segundo achei que ia achar um bilhetinho meu ou do Kyo aqui dentro... b-boba!',
          },
        ];
  }

  if (kind === 'bench') {
    return [
      {
        speaker: 'Beti',
        mood: 'happy',
        text: 'Ufa, sentar um segundinho nesse banco faz um bem danado pras pernas...',
      },
      {
        speaker: 'Beti',
        mood: 'blush',
        text: 'Cabe direitinho duas pessoas aqui, né? Quer dizer— só tô conferindo o espaço! Vamos logo!',
      },
    ];
  }

  if (kind === 'sign') {
    return [
      {
        speaker: 'Beti',
        mood: 'curious',
        text: `A placa de madeira diz: "${label || 'Caminho da Floresta'}". Pelo menos aqui alguém sabe dar direção!`,
      },
      {
        speaker: 'Beti',
        mood: 'wink',
        text:
          ctxInfo.village === 'Vila da Névoa'
            ? 'Diferente de certas pessoas que me soltam no meio da neblina sem GPS, né, Kyo?!'
            : 'Vila Pelicano é bem mais organizada! Só falta um quiosque de chocolate quente.',
      },
    ];
  }

  if (kind === 'barrels') {
    return [
      {
        speaker: 'Beti',
        mood: 'curious',
        text: 'Toc, toc! Esses barris de carvalho estão bem pesados... Tem cheiro de maçã fermentada e chuva.',
      },
    ];
  }

  return [
    {
      speaker: 'Beti',
      mood: 'curious',
      text: 'Um caixote pregado bem firme. Balancei um pouquinho, mas só fez barulho de madeira oca.',
    },
  ];
}
