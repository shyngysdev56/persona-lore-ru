/** Чем части серии отличаются друг от друга. Новая часть начинается с записи здесь. */
import type { PartId } from './schema';

export interface Orbit {
  r: number;
  /** Угол первого героя. */
  from: number;
  /** Радиус портрета. */
  size: number;
  ids: string[];
}

export interface Part {
  id: PartId;
  base: string;
  site: string;
  logo: string;
  /** Полное название игры: для поиска и соцсетей. */
  game: string;
  /** Папка картинок. */
  img: string;
  /** Хвост файла со вторым обликом. */
  alt: string;
  nav: { id: string; label: string; href: string }[];
  /** Главная команда: с неё начинается карта. */
  core: string;
  first: string;
  find: string;
  bond: string;
  pairs: boolean;
  /** Каталог из карточек с портретом по пояс. */
  bust: boolean;
  orbits?: Orbit[];
  theme: string;
  icon: string;
  rights: string;
}

const nav = (base: string, items: [string, string][]) => items.map(([id, label]) => ({ id, label, href: id === 'map' ? base : `${base}${id}/` }));

export const PARTS: Record<PartId, Part> = {
  p5x: {
    id: 'p5x',
    base: '/p5x/',
    site: 'P5X на русском',
    logo: 'P5X',
    game: 'Persona 5: The Phantom X',
    img: '/img/',
    alt: '-thief',
    nav: nav('/p5x/', [
      ['map', 'Карта связей'],
      ['heroes', 'Персонажи'],
      ['story', 'Сюжет'],
      ['romance', 'Романы'],
      ['fun', 'Развлечения'],
      ['about', 'О сайте'],
    ]),
    core: 'thieves',
    first: 'motoha',
    find: 'Имя или кодовое имя',
    bond: 'Дружба с Нагисой',
    pairs: true,
    bust: false,
    theme: '#0a0a0a',
    icon: '/img/face/lufel.webp',
    rights: 'Atlus, Sega и Perfect World',
  },
  p3: {
    id: 'p3',
    base: '/p3/',
    site: 'Persona 3 на русском',
    logo: 'P3',
    game: 'Persona 3',
    img: '/img/p3/',
    alt: '-alt',
    nav: nav('/p3/', [
      ['map', 'Карта связей'],
      ['heroes', 'Персонажи'],
      ['story', 'Сюжет'],
      ['romance', 'Романы'],
      ['about', 'О Persona 3'],
    ]),
    core: 'sees',
    first: 'makoto',
    find: 'Имя или аркана',
    bond: 'Дружба',
    pairs: false,
    bust: true,
    orbits: [
      { r: 262, from: -90, size: 37, ids: ['makoto', 'yukari', 'mitsuru', 'akihiko', 'shinjiro', 'ken', 'koromaru', 'aigis', 'fuuka', 'junpei'] },
      { r: 420, from: -72, size: 33, ids: ['eiichiro', 'takeharu', 'ikutsuki', 'jin', 'takaya', 'chidori', 'elizabeth', 'igor', 'ryoji', 'pharos', 'yuko', 'chihiro'] },
    ],
    theme: '#04102f',
    icon: '/img/p3/face/makoto.webp',
    rights: 'Atlus и Sega',
  },
  p4: {
    id: 'p4',
    base: '/p4/',
    site: 'Persona 4 на русском',
    logo: 'P4',
    game: 'Persona 4 Golden',
    img: '/img/p4/',
    alt: '-alt',
    nav: nav('/p4/', [
      ['map', 'Карта связей'],
      ['heroes', 'Персонажи'],
      ['story', 'Сюжет'],
      ['romance', 'Романы'],
      ['about', 'О Persona 4'],
    ]),
    core: 'team',
    first: 'yu',
    find: 'Имя или аркана',
    bond: 'Дружба',
    pairs: false,
    bust: true,
    orbits: [
      { r: 258, from: -90, size: 40, ids: ['yu', 'yosuke', 'chie', 'yukiko', 'kanji', 'rise', 'naoto', 'teddie'] },
      { r: 415, from: -77, size: 33, ids: ['nanako', 'dojima', 'adachi', 'saki', 'namatame', 'kou', 'daisuke', 'ai', 'yumi', 'ayane', 'fox', 'marie', 'margaret', 'igor'] },
    ],
    theme: '#ffd900',
    icon: '/img/p4/face/teddie.webp',
    rights: 'Atlus и Sega',
  },
  p5: {
    id: 'p5',
    base: '/p5/',
    site: 'Persona 5 на русском',
    logo: 'P5',
    game: 'Persona 5 Royal',
    img: '/img/p5/',
    alt: '-alt',
    nav: nav('/p5/', [
      ['map', 'Карта связей'],
      ['heroes', 'Персонажи'],
      ['story', 'Сюжет'],
      ['romance', 'Романы'],
      ['about', 'О Persona 5'],
    ]),
    core: 'core',
    first: 'joker',
    find: 'Имя или аркана',
    bond: 'Доверие',
    pairs: false,
    bust: true,
    orbits: [
      { r: 258, from: -90, size: 38, ids: ['joker', 'ryuji', 'ann', 'morgana', 'yusuke', 'makoto', 'futaba', 'haru', 'akechi', 'kasumi'] },
      { r: 412, from: -90, size: 33, ids: ['sojiro', 'mishima', 'takemi', 'iwai', 'ohya', 'kawakami', 'chihaya', 'yoshida', 'shinya', 'hifumi', 'sae', 'maruki', 'igor', 'twins'] },
    ],
    theme: '#d4001a',
    icon: '/img/p5/face/morgana.webp',
    rights: 'Atlus и Sega',
  },
};
