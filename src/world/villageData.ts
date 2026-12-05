import { FishId, FishSpecies, HouseDef, NpcDef, SideQuestId, TreeKind } from '../types/game';

export const WORLD_W = 4800;
export const WORLD_H = 3200;
export const INTERIOR_W = 720;
export const INTERIOR_H = 500;

// River separating Vila da Névoa (West) and Vila Pelicano (East)
export const RIVER = {
  x1: 1750,
  x2: 1960,
};

// Grand bridge crossing from Vila da Névoa into Vila Pelicano
export const BRIDGE = {
  x1: 1710,
  y1: 1415,
  x2: 2000,
  y2: 1595,
};

// Eastern Pelican River running north-south through eastern Vila Pelicano
export const PELICAN_RIVER = {
  x1: 3760,
  x2: 3920,
};

export const EAST_BRIDGES = [
  { id: 'eb_north', x1: 3720, y1: 990, x2: 3960, y2: 1125 },
  { id: 'eb_mid', x1: 3720, y1: 1475, x2: 3960, y2: 1620 },
  { id: 'eb_south', x1: 3720, y1: 2060, x2: 3960, y2: 2200 },
];

// Vila Pelicano southern bay / Lago Sereno & wooden fishing pier
export const LAGO_SERENO = {
  cx: 3220,
  cy: 2780,
  rx: 455,
  ry: 260,
};

export const PIER_RECT = {
  x1: 2690,
  y1: 2720,
  x2: 2995,
  y2: 2840,
};

export const TOWN_FOUNTAIN = { x: 2835, y: 1465, r: 54 };
export const BULLETIN_BOARD = { x: 3005, y: 1110 };
export const CEMETERY_RECT = { x: 2860, y: 1845, w: 260, h: 185 };
export const PLAYGROUND_POS = { x: 2220, y: 740 };

export const CAT_ROCK = { x: 710, y: 2235, r: 28, catX: 710, catY: 2217 };
export const CAVE = { x: 870, y: 295, radius: 75, altarX: 870, altarY: 395 };
export const HIDING_BUSH = { x: 595, y: 430, radius: 50 };
export const MYSTERY_BOX_POS = { x: 870, y: 440 };

// Collectible quest items across both villages
export const DWARF_HAMMER_POS = { x: 3560, y: 690 };
export const LEWIS_SHORTS_POS = { x: 3565, y: 1410 };
export const ANCIENT_FOSSIL_POS = { x: 3015, y: 1935 };

export const PELICAN_CROP_SPOTS = [
  { id: 'crop1', x: 2330, y: 585, label: 'Nabo Dourado' },
  { id: 'crop2', x: 3120, y: 1145, label: 'Morango Silvestre' },
  { id: 'crop3', x: 2450, y: 2365, label: 'Chirívia Fresca' },
];

export const ORE_NODE_SPOTS = [
  { id: 'ore1', x: 1125, y: 465, label: 'Ametista da Névoa' },
  { id: 'ore2', x: 3630, y: 805, label: 'Cobre do Pomar' },
  { id: 'ore3', x: 4445, y: 1475, label: 'Minério de Ferro' },
];

export interface PropDef {
  id: string;
  kind:
    | 'well'
    | 'barrels'
    | 'crate'
    | 'sign'
    | 'bench'
    | 'mailbox'
    | 'tombstone'
    | 'fence'
    | 'wagon'
    | 'campfire'
    | 'totem'
    | 'buriedChest';
  variant?: number;
  x: number;
  y: number;
  label?: string;
}

export interface FoliageDef {
  x: number;
  y: number;
  kind: 'bush' | 'berrybush' | 'brambles' | 'mushrooms' | 'bioMushrooms' | 'reeds' | 'rock' | 'log';
  scale: number;
  tint?: number;
}

export interface TreeDef {
  x: number;
  y: number;
  kind: TreeKind;
  scale: number;
}

export interface AmbientHouseDef {
  x: number;
  y: number;
  w: number;
  h: number;
  spriteKind: HouseDef['spriteKind'];
  light: boolean;
}

export interface LanternDef {
  x: number;
  y: number;
  village: 'nevoa' | 'brisa';
}

export const HOUSES: HouseDef[] = [
  // === VILA DA NÉVOA (West) ===
  {
    id: 'house1',
    name: 'Cabana 1 • Relógio Parado',
    shortName: 'Cabana 1',
    x: 280,
    y: 1740,
    w: 225,
    h: 170,
    doorX: 393,
    doorY: 1925,
    roofColor: '#4c323e',
    roofTrim: '#94a3b8',
    wallColor: '#3a302a',
    theme: 'clock',
    archStyle: 'cottage',
    spriteKind: 'cabinMedLitLeft',
    item: 'papel',
    itemLabel: 'Papel de 3000 Anos',
    riddle: 'Entre os ponteiros gastos pelo tempo, você encontra um pergaminho antigo dobrado com cuidado.',
    hasChimney: true,
    village: 'nevoa',
  },
  {
    id: 'house2',
    name: 'Loja 2 • Varanda dos Sinos',
    shortName: 'Loja dos Sinos',
    x: 540,
    y: 735,
    w: 235,
    h: 165,
    doorX: 658,
    doorY: 915,
    roofColor: '#432e38',
    roofTrim: '#cbd5e1',
    wallColor: '#362d27',
    theme: 'bells',
    archStyle: 'cottage',
    spriteKind: 'cabinWidePorch',
    item: 'sino',
    itemLabel: 'Sino Antigo',
    riddle: 'Um sino de bronze frio repousa sob o balcão da loja. Ao tocá-lo, um som cristalino ecoa pela névoa.',
    hasChimney: true,
    village: 'nevoa',
  },
  {
    id: 'house3',
    name: 'Forja 3 • Poço & Brasa',
    shortName: 'Forja do Poço',
    x: 230,
    y: 1230,
    w: 245,
    h: 165,
    doorX: 353,
    doorY: 1410,
    roofColor: '#4a3038',
    roofTrim: '#fbbf24',
    wallColor: '#3a2f28',
    theme: 'hearth',
    archStyle: 'cottage',
    spriteKind: 'cabinWideUnlit',
    item: 'graveto',
    itemLabel: 'Graveto Encantado',
    riddle: 'Junto às cinzas da forja ao lado do poço, um graveto entalhado com runas ainda guarda um calor suave.',
    hasChimney: true,
    village: 'nevoa',
  },
  {
    id: 'house4',
    name: 'Cabana 4 • Ervas & Poções',
    shortName: 'Cabana das Ervas',
    x: 1050,
    y: 1230,
    w: 225,
    h: 170,
    doorX: 1163,
    doorY: 1415,
    roofColor: '#3e2d35',
    roofTrim: '#86efac',
    wallColor: '#322924',
    theme: 'botany',
    archStyle: 'cottage',
    spriteKind: 'cabinMedLitRight',
    item: null,
    riddle: 'Apenas ervas secas e frascos escuros... Um bilhete rabiscado diz: "O arbusto denso no beco à esquerda do arco esconde quem fica imóvel."',
    hasChimney: true,
    village: 'nevoa',
  },
  {
    id: 'house5',
    name: 'Casarão 5 • Biblioteca Úmida',
    shortName: 'Biblioteca',
    x: 260,
    y: 700,
    w: 205,
    h: 180,
    doorX: 363,
    doorY: 895,
    roofColor: '#3d2a3a',
    roofTrim: '#cbd5e1',
    wallColor: '#2f2622',
    theme: 'library',
    archStyle: 'cottage',
    spriteKind: 'cabinTallDoor',
    item: null,
    riddle: 'Páginas rasgadas sussurram: "Três relíquias despertam o altar no arco de pedra ao norte. Quando ele sair, não fique no meio da rua!"',
    hasChimney: true,
    village: 'nevoa',
  },
  {
    id: 'house6',
    name: 'Galpão 6 • Oficina dos Espelhos',
    shortName: 'Oficina',
    x: 1110,
    y: 760,
    w: 200,
    h: 175,
    doorX: 1210,
    doorY: 950,
    roofColor: '#3a2a33',
    roofTrim: '#94a3b8',
    wallColor: '#29201a',
    theme: 'mirrors',
    archStyle: 'cottage',
    spriteKind: 'cabinTallPorch',
    item: null,
    riddle: 'Um espelho rachado encostado na parede mostra uma sombra alta atrás de você mesmo com a sala vazia... Que arrepio!',
    village: 'nevoa',
  },

  // === VILA PELICANO (East — Subverted Cozy-Horror Village) ===
  {
    id: 'watchtower_bridge',
    name: 'Torre de Vigia • Ponte Oeste',
    shortName: 'Torre de Vigia',
    x: 2075,
    y: 1085,
    w: 165,
    h: 175,
    doorX: 2158,
    doorY: 1272,
    roofColor: '#362d26',
    roofTrim: '#cbd5e1',
    wallColor: '#2b231d',
    theme: 'library',
    archStyle: 'cottage',
    spriteKind: 'watchtower',
    item: null,
    riddle: 'Do alto da torre de madeira rangente, vê-se a névoa espessa engolindo o rio e uma figura quieta lá longe perto das lápides...',
    village: 'brisa',
  },
  {
    id: 'community',
    name: 'Salão Antigo • Vila Pelicano',
    shortName: 'Salão Antigo',
    x: 2470,
    y: 380,
    w: 290,
    h: 175,
    doorX: 2615,
    doorY: 570,
    roofColor: '#48313b',
    roofTrim: '#fde047',
    wallColor: '#382f2a',
    theme: 'communityCenter',
    archStyle: 'community',
    spriteKind: 'cabinWidePorch',
    item: null,
    riddle: 'Velas derretidas iluminam mesas antigas de carvalho. Um recado diz: "Traga colheitas e peixes ao lago se quiser manter as luzes acesas."',
    hasChimney: true,
    village: 'brisa',
  },
  {
    id: 'house8',
    name: 'Cabana do Caçador • Bosque Norte',
    shortName: 'Cabana do Caçador',
    x: 3200,
    y: 420,
    w: 255,
    h: 170,
    doorX: 3328,
    doorY: 605,
    roofColor: '#412e25',
    roofTrim: '#cbd5e1',
    wallColor: '#322820',
    theme: 'teaGazebo',
    archStyle: 'teaGazebo',
    spriteKind: 'huntingCabin',
    item: null,
    riddle: 'Peles penduradas junto à porta balançam no vento frio. Sobre a mesa há uma nota: "O ferreiro anão perdeu seu martelo entre as árvores daqui fora."',
    hasChimney: true,
    village: 'brisa',
  },
  {
    id: 'clinic',
    name: 'Botica do Harvey • Vila Pelicano',
    shortName: 'Botica do Harvey',
    x: 2515,
    y: 920,
    w: 195,
    h: 170,
    doorX: 2612,
    doorY: 1105,
    roofColor: '#472f38',
    roofTrim: '#fecaca',
    wallColor: '#352b26',
    theme: 'clinic',
    archStyle: 'clinic',
    spriteKind: 'cabinTallDoor',
    item: null,
    riddle: 'Frascos de tônico escuro e ervas secas repousam na estante empoeirada. O relógio de parede parou faz tempo.',
    hasChimney: true,
    village: 'brisa',
  },
  {
    id: 'pierre',
    name: 'Armazém do Pierre • Praça Central',
    shortName: 'Armazém do Pierre',
    x: 2735,
    y: 905,
    w: 280,
    h: 175,
    doorX: 2875,
    doorY: 1095,
    roofColor: '#432f3a',
    roofTrim: '#bbf7d0',
    wallColor: '#362c25',
    theme: 'pierreStore',
    archStyle: 'pierre',
    spriteKind: 'cabinWideUnlit',
    item: null,
    riddle: 'Sacas de sementes e potes empoeirados! Pierre deixou um pedido: "Quem colher 3 colheitas silvestres para a feira da praça ganha Botas de Campo!"',
    hasChimney: true,
    village: 'brisa',
  },
  {
    id: 'joja',
    name: 'Depósito Antigo • Margem Leste',
    shortName: 'Depósito Leste',
    x: 4110,
    y: 740,
    w: 225,
    h: 175,
    doorX: 4222,
    doorY: 930,
    roofColor: '#362933',
    roofTrim: '#93c5fd',
    wallColor: '#2d2624',
    theme: 'joja',
    archStyle: 'joja',
    spriteKind: 'cabinTallPorch',
    item: null,
    riddle: 'Caixotes lacrados e prateleiras frias cobertas de teias de aranha... Ninguém entra neste depósito há meses.',
    village: 'brisa',
  },
  {
    id: 'trailer',
    name: 'Cabana da Pam & Penny',
    shortName: 'Cabana da Pam',
    x: 3270,
    y: 1200,
    w: 225,
    h: 155,
    doorX: 3382,
    doorY: 1370,
    roofColor: '#45323b',
    roofTrim: '#e0f2fe',
    wallColor: '#342b26',
    theme: 'trailer',
    archStyle: 'trailer',
    spriteKind: 'cabinMedLitLeft',
    item: null,
    riddle: 'Livros didáticos da Penny estão empilhados perto de uma vela. Há um bilhete na mesa: "Vi algo roxo caído perto dos arbustos aqui atrás..."',
    hasChimney: true,
    village: 'brisa',
  },
  {
    id: 'saloon',
    name: 'Taberna Fruta Estrelar',
    shortName: 'Taberna Estrelar',
    x: 2335,
    y: 1625,
    w: 265,
    h: 175,
    doorX: 2468,
    doorY: 1815,
    roofColor: '#493139',
    roofTrim: '#fde68a',
    wallColor: '#362a23',
    theme: 'saloon',
    archStyle: 'saloon',
    spriteKind: 'cabinWidePorch',
    item: null,
    riddle: 'A lareira crepita fraco enquanto copos vazios reluzem no balcão escuro. Gus deixou uma nota: "Não ande perto do cemitério sem lanterna."',
    hasChimney: true,
    village: 'brisa',
  },
  {
    id: 'lewis',
    name: 'Casa do Prefeito Lewis',
    shortName: 'Casa do Prefeito',
    x: 3250,
    y: 1625,
    w: 255,
    h: 165,
    doorX: 3378,
    doorY: 1805,
    roofColor: '#473038',
    roofTrim: '#fde047',
    wallColor: '#382e28',
    theme: 'mayorManor',
    archStyle: 'mayor',
    spriteKind: 'cabinWideUnlit',
    item: null,
    riddle: 'Um livro de registros antigo da Vila Pelicano e uma vela quase no fim enfeitam a mesa do Prefeito Lewis.',
    hasChimney: true,
    village: 'brisa',
  },
  {
    id: 'clint',
    name: 'Ferreiro do Clint • Leste do Rio',
    shortName: 'Ferreiro Clint',
    x: 4095,
    y: 1355,
    w: 245,
    h: 165,
    doorX: 4218,
    doorY: 1535,
    roofColor: '#3e2c26',
    roofTrim: '#fb923c',
    wallColor: '#302722',
    theme: 'smithy',
    archStyle: 'smithy',
    spriteKind: 'huntingCabin',
    item: null,
    riddle: 'O calor da forja estala forte aqui dentro! Clint precisa de 3 minérios brilhantes para temperar um novo talismã.',
    hasChimney: true,
    village: 'brisa',
  },
  {
    id: 'museum',
    name: 'Capela & Arquivo do Gunther',
    shortName: 'Capela Gunther',
    x: 4095,
    y: 1965,
    w: 235,
    h: 180,
    doorX: 4212,
    doorY: 2160,
    roofColor: '#3a3e47',
    roofTrim: '#fef08a',
    wallColor: '#343840',
    theme: 'museum',
    archStyle: 'museum',
    spriteKind: 'ruinedChapel',
    item: null,
    riddle: 'Paredes de pedra em ruínas abrigam vitrines antigas! Há um espaço vazio reservado para o Fóssil Antigo do Cemitério.',
    village: 'brisa',
  },
  {
    id: 'willow1',
    name: '1 Rua do Salgueiro • Casa das Abóboras',
    shortName: 'Casa das Abóboras',
    x: 2180,
    y: 2145,
    w: 245,
    h: 165,
    doorX: 2302,
    doorY: 2325,
    roofColor: '#44322b',
    roofTrim: '#fb923c',
    wallColor: '#332922',
    theme: 'willowHouse',
    archStyle: 'willow',
    spriteKind: 'pumpkinCottage',
    item: null,
    riddle: 'Abóboras tortas iluminam a varanda sombria. Lá dentro, um cheiro leve de canela contrasta com os rangidos da madeira.',
    hasChimney: true,
    village: 'brisa',
  },
  {
    id: 'willow2',
    name: '2 Rua do Salgueiro • Jodi & Sam',
    shortName: 'Casa da Jodi',
    x: 2545,
    y: 2155,
    w: 225,
    h: 165,
    doorX: 2658,
    doorY: 2335,
    roofColor: '#442f39',
    roofTrim: '#fde68a',
    wallColor: '#332924',
    theme: 'willowHouse',
    archStyle: 'willow',
    spriteKind: 'cabinMedLitRight',
    item: null,
    riddle: 'Uma janela amarelada brilha tímida na chuva enquanto um relógio quebrado marca sempre a mesma hora.',
    hasChimney: true,
    village: 'brisa',
  },
  {
    id: 'willow3',
    name: '3 Rua do Salgueiro • Emily & Haley',
    shortName: 'Casa da Emily',
    x: 2915,
    y: 2155,
    w: 205,
    h: 170,
    doorX: 3018,
    doorY: 2340,
    roofColor: '#3f2c36',
    roofTrim: '#bae6fd',
    wallColor: '#2f2723',
    theme: 'willowHouse',
    archStyle: 'willow',
    spriteKind: 'cabinTallDoor',
    item: null,
    riddle: 'Cristais escuros e panos antigos descansam no quarto silencioso. Alguém deixou uma lanterna apagada na mesa.',
    hasChimney: true,
    village: 'brisa',
  },
  {
    id: 'house7',
    name: 'Cabana do Pescador • Píer do Lago',
    shortName: 'Cabana do Píer',
    x: 2515,
    y: 2545,
    w: 225,
    h: 165,
    doorX: 2628,
    doorY: 2725,
    roofColor: '#3c2e35',
    roofTrim: '#7dd3fc',
    wallColor: '#2e2622',
    theme: 'fishShack',
    archStyle: 'fishShack',
    spriteKind: 'cabinMedLitLeft',
    item: null,
    riddle: 'Redes úmidas e um diário manchado de chuva: "6 espécies nadam nessas águas escuras — inclusive a Lótus de Cristal."',
    hasChimney: true,
    village: 'brisa',
  },
];

// Small non-enterable cottages make the Willow Lane neighborhood feel lived-in.
export const AMBIENT_HOUSES: AmbientHouseDef[] = [
  { x: 2585, y: 1910, w: 142, h: 112, spriteKind: 'cabinMedLitLeft', light: true },
  { x: 2735, y: 1910, w: 125, h: 106, spriteKind: 'cabinTallPorch', light: false },
  { x: 1125, y: 1730, w: 138, h: 112, spriteKind: 'cabinMedLitRight', light: true },
  { x: 3060, y: 1645, w: 132, h: 110, spriteKind: 'cabinTallPorch', light: false },
];

export const PROPS: PropDef[] = [
  // === Vila da Névoa ===
  { id: 'well_main', kind: 'well', x: 540, y: 1575 },
  { id: 'barrels_1', kind: 'barrels', x: 1110, y: 1980 },
  { id: 'barrels_2', kind: 'barrels', x: 1275, y: 1475 },
  { id: 'crate_1', kind: 'crate', x: 505, y: 2040 },
  { id: 'crate_2', kind: 'crate', x: 520, y: 1300 },
  { id: 'bench_plaza', kind: 'bench', x: 1035, y: 1710 },
  { id: 'bench_north', kind: 'bench', x: 695, y: 1160 },
  { id: 'wagon_nevoa', kind: 'wagon', x: 1165, y: 2225 },
  { id: 'campfire_nevoa', kind: 'campfire', x: 625, y: 1945 },
  { id: 'totem_north', kind: 'totem', x: 1115, y: 545 },
  { id: 'fence_nevoa1', kind: 'fence', variant: 0, x: 500, y: 1935 },
  { id: 'fence_nevoa2', kind: 'fence', variant: 1, x: 650, y: 695 },
  { id: 'mailbox_nevoa1', kind: 'mailbox', variant: 0, x: 435, y: 2120 },
  { id: 'sign_bridge', kind: 'sign', variant: 0, x: 1625, y: 1425, label: '→ Vila Pelicano' },
  { id: 'sign_arch', kind: 'sign', variant: 1, x: 750, y: 545, label: '↑ Arco do Norte' },

  // === Vila Pelicano ===
  { id: 'sign_square', kind: 'sign', variant: 0, x: 2075, y: 1410, label: 'Praça Pelicano →' },
  { id: 'sign_community', kind: 'sign', variant: 2, x: 2420, y: 615, label: 'Salão Antigo' },
  { id: 'sign_orchard', kind: 'sign', variant: 0, x: 3110, y: 630, label: '→ Bosque Norte' },
  { id: 'sign_lake', kind: 'sign', variant: 1, x: 2515, y: 2745, label: 'Lago Sereno • Pesca' },
  { id: 'sign_clint', kind: 'sign', variant: 2, x: 4030, y: 1500, label: 'Ferreiro & Capela' },

  { id: 'campfire_park', kind: 'campfire', x: 2235, y: 760 },
  { id: 'bench_playground', kind: 'bench', x: 2345, y: 810 },
  { id: 'wagon_pelican', kind: 'wagon', x: 2210, y: 1905 },
  { id: 'totem_orchard', kind: 'totem', x: 3560, y: 510 },

  // Town Square benches & produce crates outside Pierre's & Saloon
  { id: 'bench_sq_w', kind: 'bench', x: 2665, y: 1465 },
  { id: 'bench_sq_e', kind: 'bench', x: 3005, y: 1465 },
  { id: 'crate_pierre', kind: 'crate', x: 2755, y: 1100 },
  { id: 'barrels_pierre', kind: 'barrels', x: 2995, y: 1125 },
  { id: 'barrels_saloon', kind: 'barrels', x: 2645, y: 1785 },
  { id: 'bench_saloon', kind: 'bench', x: 2405, y: 1855 },

  // Mayor Lewis Manor crates, fences & mailbox
  { id: 'wagon_lewis', kind: 'wagon', x: 3570, y: 1740 },
  { id: 'fence_lewis', kind: 'fence', variant: 0, x: 3250, y: 1835 },
  { id: 'mailbox_lewis', kind: 'mailbox', variant: 1, x: 3440, y: 1810 },

  // Willow Lane mailboxes & fences
  { id: 'mailbox_w1', kind: 'mailbox', variant: 0, x: 2410, y: 2335 },
  { id: 'mailbox_w2', kind: 'mailbox', variant: 1, x: 2745, y: 2335 },
  { id: 'mailbox_w3', kind: 'mailbox', variant: 0, x: 3115, y: 2335 },
  { id: 'fence_w1', kind: 'fence', variant: 1, x: 2205, y: 2335 },
  { id: 'fence_w3', kind: 'fence', variant: 0, x: 2925, y: 2345 },

  // Cemetery Tombstones & Buried Ancient Chest (south of Town Square)
  { id: 'tomb_1', kind: 'tombstone', variant: 0, x: 2915, y: 1900 },
  { id: 'tomb_2', kind: 'tombstone', variant: 1, x: 2990, y: 1890 },
  { id: 'tomb_3', kind: 'tombstone', variant: 2, x: 3065, y: 1905 },
  { id: 'tomb_4', kind: 'tombstone', variant: 3, x: 2945, y: 1975 },
  { id: 'buried_chest_cem', kind: 'buriedChest', x: 3055, y: 1985 },

  // Clint's Blacksmith & Gunther's Ruined Chapel props
  { id: 'crate_clint', kind: 'crate', x: 4375, y: 1525 },
  { id: 'barrels_clint', kind: 'barrels', x: 4065, y: 1525 },
  { id: 'bench_museum', kind: 'bench', x: 4145, y: 2180 },
  { id: 'tomb_museum1', kind: 'tombstone', variant: 0, x: 4355, y: 2150 },
  { id: 'tomb_museum2', kind: 'tombstone', variant: 2, x: 4415, y: 2170 },

  // Lakeside & Orchard
  { id: 'well_brisa', kind: 'well', x: 3115, y: 1320 },
  { id: 'barrels_lake', kind: 'barrels', x: 2780, y: 2690 },
  { id: 'campfire_lake', kind: 'campfire', x: 2565, y: 2845 },
  { id: 'bench_lake', kind: 'bench', x: 2655, y: 2820 },
  { id: 'bench_orchard', kind: 'bench', x: 3480, y: 635 },
];

export const TREES: TreeDef[] = [
  // === Vila da Névoa — Floresta Sombria & Alamedas ===
  { x: 115, y: 310, kind: 'pine', scale: 1.25 },
  { x: 315, y: 265, kind: 'dead', scale: 1.15 },
  { x: 515, y: 255, kind: 'oak', scale: 1.15 },
  { x: 1140, y: 270, kind: 'pine', scale: 1.2 },
  { x: 1365, y: 310, kind: 'willow', scale: 1.22 },
  { x: 1595, y: 360, kind: 'dead', scale: 1.2 },
  { x: 105, y: 1070, kind: 'oak', scale: 1.16 },
  { x: 115, y: 1680, kind: 'pine', scale: 1.18 },
  { x: 125, y: 2350, kind: 'willow', scale: 1.25 },
  { x: 465, y: 2475, kind: 'pine', scale: 1.14 },
  { x: 1220, y: 2385, kind: 'oak', scale: 1.22 },
  { x: 1455, y: 2210, kind: 'dead', scale: 1.15 },
  { x: 1605, y: 1930, kind: 'willow', scale: 1.18 },
  { x: 1615, y: 1020, kind: 'pine', scale: 1.14 },
  { x: 1625, y: 690, kind: 'oak', scale: 1.1 },
  { x: 540, y: 1120, kind: 'dead', scale: 1.06 },
  { x: 1140, y: 1100, kind: 'oak', scale: 1.08 },
  { x: 1520, y: 2640, kind: 'pine', scale: 1.22 },
  { x: 960, y: 2740, kind: 'willow', scale: 1.2 },
  { x: 340, y: 2720, kind: 'pine', scale: 1.15 },

  // === Vila Pelicano — North Ridge, Community Center & Bosque Outono ===
  { x: 2050, y: 360, kind: 'oak', scale: 1.22 },
  { x: 2260, y: 315, kind: 'autumn', scale: 1.2 },
  { x: 2890, y: 360, kind: 'autumn', scale: 1.24 },
  { x: 3035, y: 525, kind: 'oak', scale: 1.15 },
  { x: 3495, y: 345, kind: 'autumn', scale: 1.24 },
  { x: 3620, y: 520, kind: 'pine', scale: 1.2 },
  { x: 3640, y: 715, kind: 'autumn', scale: 1.16 },
  { x: 3410, y: 840, kind: 'willow', scale: 1.16 },
  { x: 3145, y: 880, kind: 'autumn', scale: 1.12 },

  // === Vila Pelicano — West Park & Central Square Borders ===
  { x: 2055, y: 640, kind: 'oak', scale: 1.2 },
  { x: 2060, y: 950, kind: 'pine', scale: 1.18 },
  { x: 2285, y: 1185, kind: 'oak', scale: 1.14 },
  { x: 2075, y: 1320, kind: 'autumn', scale: 1.12 },
  { x: 2115, y: 1735, kind: 'oak', scale: 1.16 },
  { x: 3165, y: 1385, kind: 'oak', scale: 1.1 },
  { x: 3630, y: 1215, kind: 'autumn', scale: 1.16 },
  { x: 3635, y: 1860, kind: 'willow', scale: 1.18 },

  // === Vila Pelicano — Cemetery & Willow Lane ===
  { x: 2770, y: 1765, kind: 'dead', scale: 1.15 },
  { x: 3155, y: 1965, kind: 'dead', scale: 1.14 },
  { x: 2045, y: 2180, kind: 'willow', scale: 1.22 },
  { x: 2065, y: 2485, kind: 'pine', scale: 1.18 },
  { x: 2465, y: 2120, kind: 'oak', scale: 1.08 },
  { x: 2835, y: 2125, kind: 'autumn', scale: 1.1 },
  { x: 3325, y: 2150, kind: 'willow', scale: 1.18 },
  { x: 3610, y: 2265, kind: 'oak', scale: 1.15 },

  // === East River Bank (Depósito, Clint & Gunther's Chapel) ===
  { x: 4015, y: 540, kind: 'pine', scale: 1.22 },
  { x: 4480, y: 580, kind: 'autumn', scale: 1.22 },
  { x: 4580, y: 940, kind: 'oak', scale: 1.2 },
  { x: 4545, y: 1295, kind: 'autumn', scale: 1.16 },
  { x: 4570, y: 1715, kind: 'oak', scale: 1.22 },
  { x: 4555, y: 2085, kind: 'willow', scale: 1.2 },
  { x: 4460, y: 2480, kind: 'dead', scale: 1.2 },
  { x: 4120, y: 2560, kind: 'oak', scale: 1.16 },
  { x: 4080, y: 2880, kind: 'pine', scale: 1.22 },

  // === Southern Coast & Lago Sereno ===
  { x: 2150, y: 2840, kind: 'willow', scale: 1.22 },
  { x: 2375, y: 2945, kind: 'pine', scale: 1.16 },
  { x: 3560, y: 2390, kind: 'willow', scale: 1.15 },
];

// Shared path footprints keep the ground artwork and procedural foliage in agreement.
export const VILLAGE_GROUND_PATHS: Array<{
  kind: 'dirt' | 'cobble';
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}> = [
  // Dirt trails
  { kind: 'dirt', x1: 835, y1: 420, x2: 905, y2: 2560 },
  { kind: 'dirt', x1: 295, y1: 2085, x2: 860, y2: 2135 },
  { kind: 'dirt', x1: 295, y1: 1465, x2: 860, y2: 1525 },
  // V2: travessas H5/H2 e H6 descem para o lado sul das novas fachadas.
  { kind: 'dirt', x1: 295, y1: 900, x2: 860, y2: 960 },
  { kind: 'dirt', x1: 870, y1: 945, x2: 1365, y2: 1005 },
  { kind: 'dirt', x1: 575, y1: 415, x2: 835, y2: 555 },
  { kind: 'dirt', x1: 2545, y1: 575, x2: 2765, y2: 1110 },
  { kind: 'dirt', x1: 2745, y1: 575, x2: 3590, y2: 665 },
  { kind: 'dirt', x1: 2145, y1: 705, x2: 2560, y2: 815 },
  { kind: 'dirt', x1: 3050, y1: 1365, x2: 3720, y2: 1525 },
  { kind: 'dirt', x1: 2245, y1: 1795, x2: 2565, y2: 2310 },
  { kind: 'dirt', x1: 2550, y1: 2060, x2: 2940, y2: 2110 },
  { kind: 'dirt', x1: 3600, y1: 995, x2: 3720, y2: 2190 },
  { kind: 'dirt', x1: 3925, y1: 935, x2: 4420, y2: 1085 },
  { kind: 'dirt', x1: 3925, y1: 1485, x2: 4420, y2: 1620 },
  { kind: 'dirt', x1: 3925, y1: 2065, x2: 4405, y2: 2210 },
  { kind: 'dirt', x1: 2525, y1: 2415, x2: 2690, y2: 2785 },
  // Cobblestone streets and plazas
  { kind: 'cobble', x1: 760, y1: 745, x2: 975, y2: 2420 },
  { kind: 'cobble', x1: 715, y1: 330, x2: 1020, y2: 520 },
  { kind: 'cobble', x1: 1020, y1: 1445, x2: 1735, y2: 1565 },
  { kind: 'cobble', x1: 1970, y1: 1445, x2: 2540, y2: 1565 },
  { kind: 'cobble', x1: 2540, y1: 1100, x2: 3120, y2: 1620 },
  { kind: 'cobble', x1: 2180, y1: 2305, x2: 3240, y2: 2420 },
  // Shared social spaces and short spurs join existing streets without moving structures or quest anchors.
  { kind: 'cobble', x1: 650, y1: 1435, x2: 825, y2: 1555 },
  // V2: spurs de pedra até as portas sul de H5, H3, H4 e H1. Apenas arte do chão.
  { kind: 'cobble', x1: 333, y1: 895, x2: 393, y2: 985 },
  { kind: 'cobble', x1: 323, y1: 1410, x2: 383, y2: 1490 },
  { kind: 'cobble', x1: 1133, y1: 1415, x2: 1193, y2: 1475 },
  { kind: 'cobble', x1: 363, y1: 1925, x2: 423, y2: 2100 },
  { kind: 'dirt', x1: 688, y1: 1918, x2: 830, y2: 1962 },
  { kind: 'dirt', x1: 2598, y1: 2750, x2: 2668, y2: 2830 },
];

// Rich dark-nature pixel foliage scattered across both districts (reeds, brambles, bushes, bio-mushrooms, mossy rocks, logs)
export const FOLIAGE: FoliageDef[] = (() => {
  const list: FoliageDef[] = [];
  const hash = (a: number, b: number) => {
    const n = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
    return n - Math.floor(n);
  };

  // Swamp reeds lining both rivers & pond shore
  for (let y = 320; y < 3060; y += 120) {
    if (Math.abs(y - 1505) > 135) {
      list.push({ x: RIVER.x1 - 26, y, kind: 'reeds', scale: 0.95 });
      list.push({ x: RIVER.x2 + 26, y: y + 40, kind: 'reeds', scale: 0.95 });
    }
    if (Math.abs(y - 1060) > 105 && Math.abs(y - 1550) > 110 && Math.abs(y - 2130) > 105) {
      list.push({ x: PELICAN_RIVER.x1 - 24, y: y + 20, kind: 'reeds', scale: 0.95 });
      list.push({ x: PELICAN_RIVER.x2 + 24, y: y + 58, kind: 'reeds', scale: 0.9 });
    }
  }

  // Thorny brambles & berry bushes framing Cemetery & Northern Forest
  for (let hx = 2875; hx <= 3105; hx += 64) {
    if (Math.abs(hx - 2990) > 35) {
      list.push({ x: hx, y: 1848, kind: 'brambles', scale: 0.9 });
    }
  }
  list.push({ x: 760, y: 425, kind: 'bioMushrooms', scale: 1.05, tint: 0 });
  list.push({ x: 980, y: 430, kind: 'bioMushrooms', scale: 0.95, tint: 1 });
  list.push({ x: 525, y: 390, kind: 'brambles', scale: 1.0 });
  list.push({ x: 1095, y: 410, kind: 'log', scale: 1.0 });

  // Scattered dark forest & village edge flora (avoiding roads, water, houses)
  const kinds: FoliageDef['kind'][] = [
    'bush',
    'berrybush',
    'brambles',
    'mushrooms',
    'bioMushrooms',
    'rock',
    'log',
  ];
  const foliageAvoidHouses = [...HOUSES, ...AMBIENT_HOUSES];
  for (let gx = 140; gx < WORLD_W - 140; gx += 185) {
    for (let gy = 340; gy < WORLD_H - 160; gy += 175) {
      const r = hash(gx, gy);
      if (r < 0.64) continue;
      const fx = gx + (r * 95 - 45);
      const fy = gy + (hash(gy, gx) * 85 - 42);
      if (fx > RIVER.x1 - 65 && fx < RIVER.x2 + 65) continue;
      if (fx > PELICAN_RIVER.x1 - 65 && fx < PELICAN_RIVER.x2 + 65) continue;
      const dxLake = (fx - LAGO_SERENO.cx) / (LAGO_SERENO.rx + 55);
      const dyLake = (fy - LAGO_SERENO.cy) / (LAGO_SERENO.ry + 55);
      if (dxLake * dxLake + dyLake * dyLake <= 1.0) continue;

      const nearVillagePath = VILLAGE_GROUND_PATHS.some(
        (path) =>
          fx > path.x1 - 56 &&
          fx < path.x2 + 56 &&
          fy > path.y1 - 56 &&
          fy < path.y2 + 56
      );
      if (nearVillagePath) continue;

      let insideHouse = false;
      for (const h of foliageAvoidHouses) {
        if (fx > h.x - 40 && fx < h.x + h.w + 40 && fy > h.y - 30 && fy < h.y + h.h + 50) {
          insideHouse = true;
          break;
        }
      }
      if (insideHouse) continue;

      const kind = kinds[Math.floor(hash(fx, fy) * kinds.length)];
      list.push({
        x: Math.round(fx),
        y: Math.round(fy),
        kind,
        scale: 0.85 + hash(fy, fx) * 0.3,
        tint: Math.floor(r * 3),
      });
    }
  }

  // Quiet garden pockets around the new homes, kept outside the main paths.
  list.push(
    { x: 2550, y: 2055, kind: 'berrybush', scale: 0.82, tint: 1 },
    { x: 2740, y: 2058, kind: 'mushrooms', scale: 0.86, tint: 2 },
    { x: 2845, y: 2058, kind: 'bush', scale: 0.78, tint: 0 },
    { x: 2570, y: 2090, kind: 'mushrooms', scale: 0.72, tint: 1 }
  );

  return list;
})();

export const LANTERNS: LanternDef[] = [
  // Vila da Névoa
  { x: 695, y: 2320, village: 'nevoa' },
  { x: 1045, y: 2320, village: 'nevoa' },
  { x: 695, y: 1830, village: 'nevoa' },
  { x: 1055, y: 1435, village: 'nevoa' },
  { x: 1645, y: 1415, village: 'nevoa' },
  { x: 695, y: 970, village: 'nevoa' },
  { x: 1045, y: 970, village: 'nevoa' },
  { x: 715, y: 465, village: 'nevoa' },
  { x: 1020, y: 465, village: 'nevoa' },
  // Vila Pelicano
  { x: 2040, y: 1430, village: 'brisa' },
  { x: 2495, y: 1365, village: 'brisa' },
  { x: 2685, y: 1135, village: 'brisa' },
  { x: 3045, y: 1135, village: 'brisa' },
  { x: 2690, y: 1585, village: 'brisa' },
  { x: 3040, y: 1585, village: 'brisa' },
  { x: 3560, y: 1445, village: 'brisa' },
  { x: 2515, y: 605, village: 'brisa' },
  { x: 3155, y: 605, village: 'brisa' },
  { x: 2480, y: 2350, village: 'brisa' },
  { x: 2850, y: 2350, village: 'brisa' },
  { x: 2770, y: 2720, village: 'brisa' },
  { x: 4035, y: 1560, village: 'brisa' },
  { x: 4045, y: 2145, village: 'brisa' },
  { x: 4050, y: 965, village: 'brisa' },
];

export const CAT_PROXIMITY_QUIPS = [
  'Miau... já achou as três relíquias?',
  'Tô com fome de peixinho fresco do Lago Sereno...',
  'O arbusto do beco é seu melhor amigo, baixinha.',
  'Já atravessou a ponte para a Vila Pelicano?',
];

export const NPCS: NpcDef[] = [
  {
    id: 'knight',
    name: 'Cavaleiro da Entrada',
    x: 1005,
    y: 2310,
    heightPx: 62,
    facingLeft: true,
    village: 'nevoa',
    patrolPoints: [
      { x: 1005, y: 2310 },
      { x: 910, y: 2310 },
      { x: 955, y: 2375 },
    ],
    proximityQuips: [
      'A Casa 1 à esquerda guarda um segredo antigo!',
      'A ponte ao leste leva direto à Vila Pelicano!',
      'Cuidado com as pedras molhadas da praça!',
    ],
    lines: [
      {
        speaker: 'Cavaleiro da Entrada',
        npcId: 'knight',
        mood: 'normal',
        text: 'Alto lá, garotinha de laços rosas! O portão sul continua selado pelo tal do Kyo.',
      },
      {
        speaker: 'Beti',
        mood: 'angry',
        text: 'Eu NÃO sou garotinha, sou a Beti! E tira esse olhar de quem tá medindo minha altura!',
      },
      {
        speaker: 'Cavaleiro da Entrada',
        npcId: 'knight',
        mood: 'normal',
        text: 'Haha, calma! Entre na Casa 1 aqui à esquerda — e se quiser espairecer, atravesse a ponte para a Vila Pelicano ao leste!',
      },
    ],
  },
  {
    id: 'torchVillager',
    name: 'Aldeão da Tocha',
    x: 635,
    y: 1620,
    heightPx: 52,
    village: 'nevoa',
    patrolPoints: [
      { x: 635, y: 1620 },
      { x: 635, y: 1740 },
      { x: 710, y: 1680 },
    ],
    proximityQuips: [
      'Minha tocha quase apagou nessa chuva...',
      'A forja do poço ainda solta faíscas!',
      'Já espiou dentro da Forja do Poço?',
    ],
    lines: [
      {
        speaker: 'Aldeão da Tocha',
        npcId: 'torchVillager',
        mood: 'normal',
        text: 'A forja aqui perto do poço azul ainda guarda brasa... mas ninguém ousa acender de noite.',
      },
      {
        speaker: 'Beti',
        mood: 'determined',
        text: 'Perfeito! Vou dar uma espiada ali dentro agora mesmo.',
      },
    ],
  },
  {
    id: 'witch',
    name: 'Bruxa da Taverna',
    x: 1410,
    y: 1495,
    heightPx: 55,
    facingLeft: true,
    village: 'nevoa',
    questHandlerId: 'witch',
    patrolPoints: [
      { x: 1410, y: 1495 },
      { x: 1320, y: 1545 },
    ],
    proximityQuips: [
      'Preciso muito de uma Lótus de Cristal do lago...',
      'Hihihi... que laços fofos!',
      'Tem um bilhete escondido na taverna...',
    ],
    lines: [
      {
        speaker: 'Bruxa da Taverna',
        npcId: 'witch',
        mood: 'normal',
        text: 'Hihihi... Adorei seus cachos, pequena! Minhas poções secaram todas porque me falta uma Lótus de Cristal do Lago Sereno, lá em Vila Pelicano.',
      },
      {
        speaker: 'Beti',
        mood: 'curious',
        text: 'Lótus de Cristal? Se eu pescar uma naquela outra vila, o que eu ganho?',
      },
      {
        speaker: 'Bruxa da Taverna',
        npcId: 'witch',
        mood: 'normal',
        text: 'Eu encanto seus laços com o Amuleto de Brisa! Você vai andar bem mais rápido pelas duas vilas!',
      },
    ],
  },
  {
    id: 'dwarf',
    name: 'Ferreiro Anão',
    x: 1030,
    y: 2010,
    heightPx: 42,
    facingLeft: true,
    village: 'nevoa',
    questHandlerId: 'dwarf',
    patrolPoints: [
      { x: 1030, y: 2010 },
      { x: 945, y: 2050 },
    ],
    proximityQuips: [
      'Perdi meu Martelo perto das cerejeiras...',
      'O sino antigo tá na loja lá em cima!',
      'Finalmente alguém do meu tamanho na vila!',
    ],
    lines: [
      {
        speaker: 'Ferreiro Anão',
        npcId: 'dwarf',
        mood: 'normal',
        text: 'Ei, baixinha! Além de procurar o Sino na loja de toldo azul, faz um favor pra mim? Esqueci meu Martelo de Forja lá no Pomar Dourado ao lado do Pavilhão do Chá!',
      },
      {
        speaker: 'Beti',
        mood: 'angry',
        text: 'OLHA QUEM FALA DE ALTURA, SEU ANÃO!! Mas tudo bem... se eu vir um martelo perdido em Vila Pelicano, eu trago.',
      },
    ],
  },
  {
    id: 'wizard',
    name: 'Mago do Casarão',
    x: 350,
    y: 1080,
    heightPx: 60,
    village: 'nevoa',
    patrolPoints: [
      { x: 350, y: 1080 },
      { x: 455, y: 1100 },
    ],
    proximityQuips: [
      'Três relíquias despertam o arco norte...',
      'Já leu os livros do Casarão?',
      'Não enfrente o que mora lá em cima!',
    ],
    lines: [
      {
        speaker: 'Mago do Casarão',
        npcId: 'wizard',
        mood: 'normal',
        text: 'Três relíquias antigas — Papel, Sino e Graveto — respondem ao altar sob o arco de pedra lá no norte.',
      },
      {
        speaker: 'Beti',
        mood: 'curious',
        text: 'E o que acontece quando eu colocar as três lá?',
      },
      {
        speaker: 'Mago do Casarão',
        npcId: 'wizard',
        mood: 'scared',
        text: 'Algo desperta do túnel escuro. Não tente lutar... esconda-se no arbusto do beco!',
      },
    ],
  },
  {
    id: 'elder',
    name: 'Sábio da Loja',
    x: 790,
    y: 1090,
    heightPx: 54,
    village: 'nevoa',
    patrolPoints: [
      { x: 790, y: 1090 },
      { x: 880, y: 1100 },
    ],
    proximityQuips: [
      'Ouve esse som? Vem da loja aqui atrás...',
      'O sino antigo descansa logo ali dentro.',
      'A névoa anda densa perto do arco norte.',
    ],
    lines: [
      {
        speaker: 'Sábio da Loja',
        npcId: 'elder',
        mood: 'normal',
        text: 'A loja com o grande toldo listrado logo atrás de mim guarda o Sino que ecoa pela vila inteira.',
      },
      {
        speaker: 'Beti',
        mood: 'wink',
        text: 'Obrigada pela dica, velhinho!',
      },
    ],
  },
  {
    id: 'goblin',
    name: 'Goblin do Beco',
    x: 545,
    y: 505,
    heightPx: 38,
    village: 'nevoa',
    patrolPoints: [
      { x: 545, y: 505 },
      { x: 615, y: 560 },
    ],
    proximityQuips: [
      'Shhh! Pula pro arbusto quando precisar!',
      'Eu tô escondido primeiro, tá?!',
      'O arco escuro lá em cima dá medo...',
    ],
    lines: [
      {
        speaker: 'Goblin do Beco',
        npcId: 'goblin',
        mood: 'normal',
        text: 'Shhh! Fala baixo! Esse arbusto aqui na minha frente é o melhor esconderijo da vila!',
      },
      {
        speaker: 'Beti',
        mood: 'scared',
        text: 'Um goblin escondido no beco?! Esconderijo pra quê?!',
      },
      {
        speaker: 'Goblin do Beco',
        npcId: 'goblin',
        mood: 'normal',
        text: 'Quando você mexer no altar lá em cima perto do arco escuro, pula aqui pro arbusto e fica paradinha!',
      },
    ],
  },

  // === VILA PELICANO ===
  {
    id: 'warrior',
    name: 'Guardiã da Ponte',
    x: 2055,
    y: 1470,
    heightPx: 56,
    facingLeft: true,
    village: 'brisa',
    patrolPoints: [
      { x: 2055, y: 1470 },
      { x: 2150, y: 1525 },
    ],
    proximityQuips: [
      'Bem-vinda à Vila Pelicano!',
      'A Praça Central fica logo à frente, com o Armazém do Pierre!',
      'Desça pela Rua do Salgueiro até o Lago Sereno para pescar!',
    ],
    lines: [
      {
        speaker: 'Guardiã da Ponte',
        npcId: 'warrior',
        mood: 'normal',
        text: 'Bem-vinda à Vila Pelicano! Aqui tem a Praça da Fonte, o Armazém do Pierre, o Saloon Fruta Estrelar, o Ferreiro Clint, o Museu e o Lago Sereno ao sul!',
      },
      {
        speaker: 'Beti',
        mood: 'blush',
        text: 'Nossa, que vila enorme e cheia de vida! Vou conhecer cada cantinho e falar com todo mundo!',
      },
    ],
  },
  {
    id: 'pierre',
    name: 'Pierre do Armazém',
    x: 2890,
    y: 1145,
    heightPx: 56,
    village: 'brisa',
    questHandlerId: 'pierre',
    patrolPoints: [
      { x: 2890, y: 1145 },
      { x: 2770, y: 1165 },
    ],
    proximityQuips: [
      'Sementes frescas de chirívia e morango todo dia!',
      'Colha 3 frutos da praça para mim e ganhe Botas de Campo!',
      'Melhor atendimento que o Empório Estrela, pode apostar!',
    ],
    lines: [
      {
        speaker: 'Pierre do Armazém',
        npcId: 'pierre',
        mood: 'normal',
        text: 'Olá, mocinha dos laços rosas! Estou preparando a barraca da feira na Praça Pelicano, mas ainda faltam 3 colheitas frescas!',
      },
      {
        speaker: 'Beti',
        mood: 'curious',
        text: 'Colheitas frescas? Tipo nabos e morangos espalhados pelos jardins da vila?',
      },
      {
        speaker: 'Pierre do Armazém',
        npcId: 'pierre',
        mood: 'normal',
        text: 'Isso mesmo! Traga os 3 brotos brilhando nos canteiros perto do Centro Comunitário, aqui da loja e da Rua do Salgueiro que eu te dou Botas de Campo (+18% velocidade)!',
      },
    ],
  },
  {
    id: 'mayor',
    name: 'Prefeito Lewis',
    x: 3320,
    y: 1840,
    heightPx: 54,
    facingLeft: true,
    village: 'brisa',
    questHandlerId: 'mayor',
    patrolPoints: [
      { x: 3320, y: 1840 },
      { x: 3175, y: 1625 },
    ],
    proximityQuips: [
      'Ah... onde foi parar aquele meu calção roxo da sorte?!',
      'Não conte para ninguém o que estou procurando, mocinha!',
      'A Praça de Vila Pelicano nunca esteve tão floridinha!',
    ],
    lines: [
      {
        speaker: 'Prefeito Lewis',
        npcId: 'mayor',
        mood: 'normal',
        text: 'Saudações, jovem visitante! Como Prefeito de Vila Pelicano, fico feliz em ver alguém explorando nossa vila... ei, psiu!',
      },
      {
        speaker: 'Beti',
        mood: 'curious',
        text: 'Que foi, senhor de bigode? Tá cochichando por quê?',
      },
      {
        speaker: 'Prefeito Lewis',
        npcId: 'mayor',
        mood: 'scared',
        text: 'Perdi meu... meu Calção Roxo da Sorte perto da margem do rio atrás do Trailer da Pam! Se você encontrar em segredo e trouxer para mim, eu te recompenso com uma Medalha da Vila!',
      },
    ],
  },
  {
    id: 'clint',
    name: 'Ferreiro Clint',
    x: 4225,
    y: 1585,
    heightPx: 60,
    facingLeft: true,
    village: 'brisa',
    questHandlerId: 'clint',
    patrolPoints: [
      { x: 4225, y: 1585 },
      { x: 4325, y: 1595 },
    ],
    proximityQuips: [
      'A bigorna precisa de cobre, ferro e ametista...',
      'O calor da forja nunca para desse lado do rio!',
      'Se achar minérios brilhantes, traga para mim!',
    ],
    lines: [
      {
        speaker: 'Ferreiro Clint',
        npcId: 'clint',
        mood: 'normal',
        text: 'Hmm... oi. Eu sou o Clint, ferreiro da Vila Pelicano. Minhas encomendas atrasaram porque faltam 3 minérios raros para fundir um amuleto.',
      },
      {
        speaker: 'Beti',
        mood: 'determined',
        text: 'Se eu achar esses 3 minérios brilhando por aí, você forja algo bonito pra mim?',
      },
      {
        speaker: 'Ferreiro Clint',
        npcId: 'clint',
        mood: 'normal',
        text: 'Com certeza! Procure perto das pedras do Arco do Norte, no Pomar Dourado e aqui atrás da minha ferraria — eu te forjo o Talismã de Brasa!',
      },
    ],
  },
  {
    id: 'gunther',
    name: 'Curador Gunther',
    x: 4165,
    y: 2210,
    heightPx: 58,
    facingLeft: true,
    village: 'brisa',
    questHandlerId: 'gunther',
    patrolPoints: [
      { x: 4165, y: 2210 },
      { x: 4285, y: 2225 },
    ],
    proximityQuips: [
      'Nosso Museu precisa de novos artefatos antigos!',
      'Há um Fóssil Antigo escondido no Cemitério da vila...',
      'Já visitou todas as casas históricas de Vila Pelicano?',
    ],
    lines: [
      {
        speaker: 'Curador Gunther',
        npcId: 'gunther',
        mood: 'normal',
        text: 'Ah, uma exploradora! Bem-vinda às escadarias do Museu de Vila Pelicano! Nossa coleção está quase vazia ainda...',
      },
      {
        speaker: 'Beti',
        mood: 'curious',
        text: 'E onde eu acho uma peça digna de museu por aqui?',
      },
      {
        speaker: 'Curador Gunther',
        npcId: 'gunther',
        mood: 'normal',
        text: 'Encontre o Fóssil Antigo no Cemitério da Vila e visite pelo menos 6 construções de Vila Pelicano. Em troca, te dou a Coroa de Pétalas de Cerejeira!',
      },
    ],
  },
  {
    id: 'ranger',
    name: 'Pescadora Hana',
    x: 2635,
    y: 2775,
    heightPx: 52,
    village: 'brisa',
    questHandlerId: 'fisherman',
    patrolPoints: [
      { x: 2635, y: 2775 },
      { x: 2685, y: 2815 },
    ],
    proximityQuips: [
      'Suba no píer e aperte Espaço ou E para pescar!',
      'Quando aparecer "!", puxe a linha rápido!',
      'Tem 6 espécies lendárias no Lago Sereno agora!',
    ],
    lines: [
      {
        speaker: 'Pescadora Hana',
        npcId: 'ranger',
        mood: 'normal',
        text: 'Ei, viajante dos laços rosas! O Lago Sereno de Vila Pelicano tá transbordando de vida! Caminhe até o píer e aperte [E] ou [Espaço] para lançar o anzol!',
      },
      {
        speaker: 'Beti',
        mood: 'curious',
        text: 'Quantos tipos de peixe vivem aqui agora?',
      },
      {
        speaker: 'Pescadora Hana',
        npcId: 'ranger',
        mood: 'normal',
        text: 'São 6 espécies incríveis — incluindo a Truta Arco-Íris, o Bagre da Chuva e a Lótus de Cristal! Pegue todas para ganhar a Boia Dourada!',
      },
    ],
  },
];

export const FISH_POOL: FishSpecies[] = [
  {
    id: 'peixinho',
    name: 'Peixinho do Lago',
    emoji: '🐟',
    rarity: 'Comum',
    minSpeed: 58,
    maxSpeed: 96,
    jitter: 0.04,
    desc: 'Pequeno e saltitante; o Gato da Pedra adora petiscar um desses.',
  },
  {
    id: 'carpa',
    name: 'Carpa da Névoa',
    emoji: '🐠',
    rarity: 'Incomum',
    minSpeed: 84,
    maxSpeed: 132,
    jitter: 0.055,
    desc: 'Escamas prateadas que refletem as lanternas de Vila Pelicano.',
  },
  {
    id: 'truta',
    name: 'Truta Arco-Íris',
    emoji: '🎏',
    rarity: 'Incomum',
    minSpeed: 98,
    maxSpeed: 152,
    jitter: 0.07,
    desc: 'Brilha com as cores da primavera ao saltar junto ao píer.',
  },
  {
    id: 'enguia',
    name: 'Enguia Elétrica',
    emoji: '🐡',
    rarity: 'Raro',
    minSpeed: 118,
    maxSpeed: 175,
    jitter: 0.085,
    desc: 'Ágil e imprevisível nas águas profundas perto do píer.',
  },
  {
    id: 'estrela',
    name: 'Bagre da Chuva',
    emoji: '🐋',
    rarity: 'Raro',
    minSpeed: 126,
    maxSpeed: 184,
    jitter: 0.09,
    desc: 'Clássico peixe forte das correntezas de Vila Pelicano.',
  },
  {
    id: 'lotus',
    name: 'Lótus de Cristal',
    emoji: '🪷',
    rarity: 'Místico',
    minSpeed: 132,
    maxSpeed: 194,
    jitter: 0.095,
    desc: 'Relíquia viva do Lago Sereno desejada pela Bruxa da Taverna.',
  },
];

export interface SideQuestMeta {
  id: SideQuestId;
  title: string;
  giver: string;
  village: string;
  description: string;
  reward: string;
}

export const SIDE_QUESTS_META: SideQuestMeta[] = [
  {
    id: 'cat_fish',
    title: 'O Gato Guloso',
    giver: 'Gato da Pedra · Vila da Névoa',
    village: 'Vila da Névoa',
    description: 'Pesque um Peixinho do Lago ou Carpa no Lago Sereno e entregue ao Gato da Pedra.',
    reward: 'Olhar Felino (furtividade +35% mais rápida)',
  },
  {
    id: 'witch_lotus',
    title: 'Lótus para a Bruxa',
    giver: 'Bruxa da Taverna · Vila da Névoa',
    village: 'Vila da Névoa',
    description: 'Pesque uma Lótus de Cristal no Lago Sereno e leve até a Bruxa da Taverna.',
    reward: 'Amuleto de Brisa (+25% velocidade de movimento)',
  },
  {
    id: 'dwarf_hammer',
    title: 'Ferreiro Sem Martelo',
    giver: 'Ferreiro Anão · Vila da Névoa',
    village: 'Vila da Névoa',
    description: 'Encontre o Martelo Perdido no Pomar Dourado ao lado do Pavilhão do Chá e devolva ao Anão.',
    reward: 'Lanterna Rúnica (aura de luz dourada ampliada)',
  },
  {
    id: 'master_angler',
    title: 'Colecionadora do Lago',
    giver: 'Pescadora Hana · Píer de Vila Pelicano',
    village: 'Vila Pelicano',
    description: 'Capture todas as 6 espécies diferentes no Lago Sereno e fale com a Pescadora Hana.',
    reward: 'Boia Dourada & Título de Mestre Pescadora',
  },
  {
    id: 'pierre_crops',
    title: 'Feira do Armazém',
    giver: 'Pierre · Praça de Vila Pelicano',
    village: 'Vila Pelicano',
    description: 'Colha 3 frutos frescos (Nabo, Morango e Chirívia) nos jardins da Vila Pelicano e entregue a Pierre.',
    reward: 'Botas de Campo (+18% velocidade extra)',
  },
  {
    id: 'lewis_shorts',
    title: 'O Segredo do Prefeito',
    giver: 'Prefeito Lewis · Mansão de Pelicano',
    village: 'Vila Pelicano',
    description: 'Encontre o Calção Roxo perdido perto dos arbustos atrás do Trailer da Pam e devolva ao Prefeito.',
    reward: 'Medalha Dourada da Vila Pelicano',
  },
  {
    id: 'clint_ore',
    title: 'Minérios para a Bigorna',
    giver: 'Ferreiro Clint · Leste do Rio',
    village: 'Vila Pelicano',
    description: 'Colete 3 minérios brilhantes (Arco do Norte, Pomar Dourado e atrás da Ferraria) e leve para Clint.',
    reward: 'Talismã de Brasa (+25% alcance de lanterna)',
  },
  {
    id: 'gunther_museum',
    title: 'Tesouros do Museu',
    giver: 'Curador Gunther · Leste do Rio',
    village: 'Vila Pelicano',
    description: 'Encontre o Fóssil Antigo no Cemitério da vila, visite 6 construções de Pelicano e fale com Gunther.',
    reward: 'Coroa de Cerejeira (rastro mágico de pétalas)',
  },
];

export function isPointInLake(x: number, y: number): boolean {
  const dx = (x - LAGO_SERENO.cx) / LAGO_SERENO.rx;
  const dy = (y - LAGO_SERENO.cy) / LAGO_SERENO.ry;
  return dx * dx + dy * dy <= 1.0;
}

export function isPointOnPier(x: number, y: number): boolean {
  return x >= PIER_RECT.x1 && x <= PIER_RECT.x2 && y >= PIER_RECT.y1 && y <= PIER_RECT.y2;
}

export function isPointOnBridge(x: number, y: number): boolean {
  if (x >= BRIDGE.x1 && x <= BRIDGE.x2 && y >= BRIDGE.y1 && y <= BRIDGE.y2) return true;
  for (const eb of EAST_BRIDGES) {
    if (x >= eb.x1 && x <= eb.x2 && y >= eb.y1 && y <= eb.y2) return true;
  }
  return false;
}

export function isPointInFishingZone(x: number, y: number): boolean {
  if (x >= PIER_RECT.x1 + 26 && x <= PIER_RECT.x2 + 14 && y >= PIER_RECT.y1 - 8 && y <= PIER_RECT.y2 + 8) {
    return true;
  }
  const dx = (x - LAGO_SERENO.cx) / (LAGO_SERENO.rx + 46);
  const dy = (y - LAGO_SERENO.cy) / (LAGO_SERENO.ry + 46);
  return dx * dx + dy * dy <= 1.0 && !isPointInLake(x, y);
}

const SPATIAL_CELL = 256;
const GRID_COLS = Math.ceil(WORLD_W / SPATIAL_CELL) + 1;

function cellKey(cx: number, cy: number): number {
  return cy * GRID_COLS + cx;
}

const HOUSE_GRID = new Map<number, HouseDef[]>();
for (const h of HOUSES) {
  const minCx = Math.max(0, Math.floor((h.x - 16) / SPATIAL_CELL));
  const maxCx = Math.floor((h.x + h.w + 16) / SPATIAL_CELL);
  const minCy = Math.max(0, Math.floor((h.y + 30) / SPATIAL_CELL));
  const maxCy = Math.floor((h.y + h.h + 16) / SPATIAL_CELL);
  for (let cy = minCy; cy <= maxCy; cy++) {
    for (let cx = minCx; cx <= maxCx; cx++) {
      const k = cellKey(cx, cy);
      const list = HOUSE_GRID.get(k);
      if (list) list.push(h);
      else HOUSE_GRID.set(k, [h]);
    }
  }
}

const SOLID_PROP_GRID = new Map<number, PropDef[]>();
const INSPECTABLE_PROP_GRID = new Map<number, PropDef[]>();

function insertGridRadius(grid: Map<number, PropDef[]>, p: PropDef, pad: number): void {
  const minCx = Math.max(0, Math.floor((p.x - pad) / SPATIAL_CELL));
  const maxCx = Math.floor((p.x + pad) / SPATIAL_CELL);
  const minCy = Math.max(0, Math.floor((p.y - pad) / SPATIAL_CELL));
  const maxCy = Math.floor((p.y + pad) / SPATIAL_CELL);
  for (let cy = minCy; cy <= maxCy; cy++) {
    for (let cx = minCx; cx <= maxCx; cx++) {
      const k = cellKey(cx, cy);
      const list = grid.get(k);
      if (list) list.push(p);
      else grid.set(k, [p]);
    }
  }
}

for (const p of PROPS) {
  if (
    p.kind === 'well' ||
    p.kind === 'barrels' ||
    p.kind === 'crate' ||
    p.kind === 'campfire' ||
    p.kind === 'totem' ||
    p.kind === 'wagon' ||
    p.kind === 'buriedChest' ||
    p.kind === 'fence' ||
    p.kind === 'tombstone'
  ) {
    insertGridRadius(SOLID_PROP_GRID, p, 48);
  }
  if (p.kind !== 'fence') {
    insertGridRadius(INSPECTABLE_PROP_GRID, p, 78);
  }
}

const TREE_GRID = new Map<number, TreeDef[]>();
for (const t of TREES) {
  const pad = 22 * t.scale;
  const minCx = Math.max(0, Math.floor((t.x - pad) / SPATIAL_CELL));
  const maxCx = Math.floor((t.x + pad) / SPATIAL_CELL);
  const minCy = Math.max(0, Math.floor((t.y - pad) / SPATIAL_CELL));
  const maxCy = Math.floor((t.y + pad) / SPATIAL_CELL);
  for (let cy = minCy; cy <= maxCy; cy++) {
    for (let cx = minCx; cx <= maxCx; cx++) {
      const k = cellKey(cx, cy);
      const list = TREE_GRID.get(k);
      if (list) list.push(t);
      else TREE_GRID.set(k, [t]);
    }
  }
}

export function findNearestInspectableProp(x: number, y: number, maxDist = 66): PropDef | null {
  const k = cellKey(Math.max(0, Math.floor(x / SPATIAL_CELL)), Math.max(0, Math.floor(y / SPATIAL_CELL)));
  const candidates = INSPECTABLE_PROP_GRID.get(k);
  if (!candidates) return null;
  let best: PropDef | null = null;
  let bestD2 = maxDist * maxDist;
  for (let i = 0; i < candidates.length; i++) {
    const p = candidates[i];
    const dx = x - p.x;
    const dy = y - p.y;
    const d2 = dx * dx + dy * dy;
    if (d2 < bestD2) {
      bestD2 = d2;
      best = p;
    }
  }
  return best;
}

export function isBlockedInWorld(x: number, y: number): boolean {
  if (x < 55 || x > WORLD_W - 55 || y < 290 || y > WORLD_H - 60) return true;

  // Main West River blocks movement everywhere except on the grand wooden bridge
  if (x > RIVER.x1 - 12 && x < RIVER.x2 + 12) {
    if (!(x >= BRIDGE.x1 && x <= BRIDGE.x2 && y >= BRIDGE.y1 && y <= BRIDGE.y2)) return true;
  }
  if (
    x >= BRIDGE.x1 &&
    x <= BRIDGE.x2 &&
    (y < BRIDGE.y1 + 14 || y > BRIDGE.y2 - 14) &&
    x > RIVER.x1 - 18 &&
    x < RIVER.x2 + 18
  ) {
    return true;
  }

  // Eastern Pelican River blocks movement everywhere except on the 3 Pelican footbridges
  if (x > PELICAN_RIVER.x1 - 12 && x < PELICAN_RIVER.x2 + 12) {
    let onEastBridge = false;
    for (const eb of EAST_BRIDGES) {
      if (y >= eb.y1 + 12 && y <= eb.y2 - 12) {
        onEastBridge = true;
        break;
      }
    }
    if (!onEastBridge) return true;
  }

  // Lake water blocks movement unless walking on the wooden pier
  if (isPointInLake(x, y) && !isPointOnPier(x, y)) {
    return true;
  }

  // Town Square Fountain
  const fdx = x - TOWN_FOUNTAIN.x;
  const fdy = y - TOWN_FOUNTAIN.y;
  const fRad = TOWN_FOUNTAIN.r + 6;
  if (fdx * fdx + fdy * fdy < fRad * fRad) {
    return true;
  }

  // Northern stone archway pillars (leave center open for altar & box)
  if (y < 355 && (x < CAVE.x - 62 || x > CAVE.x + 62) && x > CAVE.x - 145 && x < CAVE.x + 145) {
    return true;
  }

  // Cat rock
  const cdx = x - CAT_ROCK.x;
  const cdy = y - CAT_ROCK.y;
  const cRad = CAT_ROCK.r + 8;
  if (cdx * cdx + cdy * cdy < cRad * cRad) return true;

  const k = cellKey(Math.max(0, Math.floor(x / SPATIAL_CELL)), Math.max(0, Math.floor(y / SPATIAL_CELL)));

  // Decorative cottages are solid but intentionally have no door/interior.
  for (const h of AMBIENT_HOUSES) {
    if (x + 14 > h.x + 8 && x - 14 < h.x + h.w - 8 && y + 6 > h.y + 35 && y - 10 < h.y + h.h) {
      return true;
    }
  }

  // Houses collision (O(1) spatial hash bucket)
  const nearHouses = HOUSE_GRID.get(k);
  if (nearHouses) {
    const r = 14;
    for (let i = 0; i < nearHouses.length; i++) {
      const h = nearHouses[i];
      if (x + r > h.x + 8 && x - r < h.x + h.w - 8 && y + 6 > h.y + 42 && y - 10 < h.y + h.h) {
        return true;
      }
    }
  }

  // Solid props (O(1) spatial hash bucket)
  const nearProps = SOLID_PROP_GRID.get(k);
  if (nearProps) {
    for (let i = 0; i < nearProps.length; i++) {
      const p = nearProps[i];
      const dx = x - p.x;
      const dy = y - p.y;
      if (p.kind === 'well') {
        if (dx * dx + dy * dy < 34 * 34) return true;
      } else if (p.kind === 'barrels' || p.kind === 'crate' || p.kind === 'campfire') {
        if (dx * dx + dy * dy < 24 * 24) return true;
      } else if (p.kind === 'totem') {
        if (dx * dx + dy * dy < 22 * 22) return true;
      } else if (p.kind === 'wagon') {
        if (Math.abs(dx) < 42 && Math.abs(dy) < 24) return true;
      } else if (p.kind === 'buriedChest') {
        if (Math.abs(dx) < 26 && Math.abs(dy) < 16) return true;
      } else if (p.kind === 'fence') {
        if (Math.abs(dx) < 34 && Math.abs(dy) < 12) return true;
      } else if (p.kind === 'tombstone') {
        if (dx * dx + dy * dy < 18 * 18) return true;
      }
    }
  }

  // Tree trunks (O(1) spatial hash bucket)
  const nearTrees = TREE_GRID.get(k);
  if (nearTrees) {
    for (let i = 0; i < nearTrees.length; i++) {
      const t = nearTrees[i];
      const dx = x - t.x;
      const dy = y - t.y;
      const tr = 18 * t.scale;
      if (dx * dx + dy * dy < tr * tr) return true;
    }
  }

  return false;
}
