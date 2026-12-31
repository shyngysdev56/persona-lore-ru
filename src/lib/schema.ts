/** Форма всех данных сайта. Сборка и тесты падают, если файл в src/content ей не соответствует. */
import { z } from 'astro/zod';

const text = z.string().trim().min(1);
const spoiler = z.literal(true).optional();
const note = z.strictObject({ text, spoiler });

export const partId = z.enum(['p5x', 'p3', 'p4', 'p5']);

const gift = z.strictObject({
  name: text,
  /** Название в английской версии: по нему ищется цена. */
  en: text,
  points: z.number().optional(),
  price: z.number().optional(),
});

const answer = z.strictObject({ text, en: z.string() });

const rank = z.strictObject({
  rank: z.number().int().min(1).max(20),
  title: text,
  text,
  /** Нужный уровень черты. */
  need: z.number().optional(),
  q: text.optional(),
  opts: z.array(z.strictObject({ text, en: z.string(), points: z.number() })).min(1).optional(),
  /** Чего не хватает в источниках. */
  gap: text.optional(),
  /** Развилка «дружба или роман». */
  route: z
    .strictObject({ q: text, friend: answer.optional(), soul: answer.optional(), friendText: text.optional(), soulText: text.optional() })
    .optional(),
});

const synergy = z.strictObject({
  unlock: text,
  when: text,
  stat: text,
  arc: text,
  note: text.optional(),
  thin: z.boolean().optional(),
  bonus: text.optional(),
  ranks: z.array(rank),
  dates: z.array(z.strictObject({ place: text, text, best: text, bestPts: text.optional(), other: text, soul: z.boolean().optional() })),
  gifts: z.array(gift),
  perks: z.strictObject({ friend: text, soul: text }),
});

const bond = z.strictObject({
  title: text.optional(),
  text: z.array(text).min(1),
  spoiler: z.array(text).optional(),
  spoilerLabel: text.optional(),
  how: text,
  when: text.optional(),
  stat: text.optional(),
  gifts: z.array(gift).optional(),
});

/** Когда показывать сцену: был ли романтический ответ (flag) и чем закончился выбор. */
const when = z.enum(['flag', 'noflag', 'soul', 'friend']).optional();
const opts = z.array(
  z.strictObject({
    text,
    en: text,
    /** Очки с Персоной нужной арканы и без неё. */
    points: z.tuple([z.number(), z.number()]),
    mark: z.enum(['flag', 'soul', 'friend', 'break']).optional(),
  }),
);
const talk = z.strictObject({ q: text, when, opts: opts.min(2) });
/** Встреча вне рангов: иногда источники приводят только лучший ответ. */
const call = talk.extend({ opts: opts.min(1) });
/** Роман по связи арканы (Persona 3, 4, 5): десять рангов, романтический ответ заранее открывает признание. */
const link = z.strictObject({
  unlock: text,
  when: text,
  stat: text.optional(),
  arc: text,
  /** Что сделать, чтобы дружба стала романом. */
  opens: text,
  warning: text.optional(),
  note: text.optional(),
  keepsake: z.strictObject({ name: text, text }),
  ranks: z.array(z.strictObject({ rank: z.number().int().min(1).max(10), title: text, text, when, talks: z.array(talk).min(1).optional() })),
  dates: z.array(z.strictObject({ title: text, talk: call })),
  outings: z.array(z.strictObject({ place: text, en: text, request: z.number(), need: text, text, reward: text })).optional(),
  endings: z.strictObject({ friend: text, soul: text }),
});

export const source = z.strictObject({ title: text, url: z.url() });

export const hero = z.strictObject({
  /** Имя в оригинале. */
  native: text,
  /** Подписи двух обликов. false — облик один, нет поля — «В жизни» и кодовое имя. */
  alt: z.union([z.literal(false), z.tuple([text, text])]).optional(),
  /** Есть лента со взглядом (img/cut). */
  eyes: z.boolean().optional(),
  tagline: text,
  facts: z.array(z.strictObject({ label: text, value: text })).min(1),
  likes: z.array(text),
  character: z.array(text).min(1),
  look: text,
  bio: z.array(z.strictObject({ title: text, text: z.array(text).min(1), spoiler })).min(1),
  bond: bond.optional(),
  synergy: synergy.optional(),
  link: link.optional(),
  trivia: z.array(text),
  album: z.array(z.strictObject({ file: text, caption: text, category: text, spoiler })),
  sources: z.array(source).min(1),
});

export const cast = z
  .strictObject({
    groups: z.record(z.string(), z.strictObject({ name: text, color: text })),
    linkTypes: z.record(z.string(), z.strictObject({ name: text, color: text })),
    people: z.array(
      z.strictObject({ id: z.string().regex(/^[a-z]+$/), short: text, name: text, en: text, code: z.string(), group: text, age: z.string(), about: text }),
    ),
    /** roleB — кто второй для первого, roleA — кто первый для второго. */
    links: z.array(z.strictObject({ a: text, b: text, type: text, roleB: text, roleA: text, text, spoiler })),
    romance: z.array(z.strictObject({ id: text, quest: text.optional() })),
  })
  .superRefine((c, ctx) => {
    const ids = new Set(c.people.map((p) => p.id));
    const bad = (message: string) => ctx.addIssue({ code: 'custom', message });
    if (ids.size !== c.people.length) bad('Повторяется id персонажа');
    for (const p of c.people) if (!c.groups[p.group]) bad(`${p.id}: нет группы ${p.group}`);
    for (const l of c.links) {
      if (!ids.has(l.a) || !ids.has(l.b) || l.a === l.b) bad(`Связь ${l.a}–${l.b}: нет такого персонажа`);
      if (!c.linkTypes[l.type]) bad(`Связь ${l.a}–${l.b}: нет типа ${l.type}`);
    }
    for (const r of c.romance) if (!ids.has(r.id)) bad(`Роман: нет персонажа ${r.id}`);
  });

export const story = z.strictObject({
  chapters: z.array(
    z.strictObject({
      n: text,
      title: text,
      en: z.string().optional(),
      /** Чей портрет стоит рядом. */
      pic: text,
      zone: text,
      hook: text,
      facts: z.array(z.strictObject({ label: text, people: z.array(text).optional(), text: text.optional(), spoiler }).refine((f) => !f.people !== !f.text, 'Нужно либо people, либо text')),
      steps: z.array(note).min(1),
      who: z.array(text),
    }),
  ),
  sources: z.array(source).min(1),
});

export const pairs = z.array(
  z.strictObject({
    a: text,
    b: text,
    viewA: note.optional(),
    viewB: note.optional(),
    when: z.array(z.strictObject({ chapter: z.number().int().optional(), place: text.optional(), text, spoiler })),
  }),
);

export const shops = z.strictObject({
  shops: z.record(z.string(), z.strictObject({ city: z.string(), name: text })),
  goods: z.record(z.string(), z.strictObject({ price: z.number(), shops: z.array(text), weekly: z.number(), arcade: z.number().optional() })),
  craft: z.record(z.string(), z.strictObject({ price: z.number(), recipe: text })),
  alias: z.record(z.string(), z.string()),
});

export type PartId = z.infer<typeof partId>;
export type Hero = z.infer<typeof hero>;
export type Synergy = z.infer<typeof synergy>;
export type Rank = z.infer<typeof rank>;
export type Gift = z.infer<typeof gift>;
export type Bond = z.infer<typeof bond>;
export type Source = z.infer<typeof source>;
export type Cast = z.infer<typeof cast>;
export type Person = Cast['people'][number];
export type Link = Cast['links'][number];
export type SocialLink = z.infer<typeof link>;
export type LinkTalk = z.infer<typeof talk>;
export type Story = z.infer<typeof story>;
export type Pairs = z.infer<typeof pairs>;
export type Shops = z.infer<typeof shops>;

/** Песни сайта: файл лежит в public/music/<id>.mp3, его собирает scripts/lofi.ts. */
export const music = z.strictObject({
  parts: z.array(z.strictObject({ id: text, name: text, tracks: z.array(z.strictObject({ id: z.string().regex(/^[\w-]+$/), title: text, scene: text, sec: z.number().int().positive() })).length(3) })),
});

/** Сцены LOFI: герой, чем занят, картинка public/img/lofi/<id>. at — какая точка картинки остаётся в кадре. */
export const lofi = z.strictObject({
  scenes: z.array(z.strictObject({
    id: z.string().regex(/^(p3|p4|p5|p5x)-[a-z]+$/),
    part: z.enum(['p3', 'p4', 'p5', 'p5x']),
    hero: text, name: text, en: text, act: text, life: text,
    at: z.string().regex(/^\d+% \d+%$/),
    fx: z.enum(['leaves', 'steam', 'dust', 'sparks', 'lights', 'glow', 'rain']),
    sound: z.enum(['rain', 'wind', 'fire', 'waves', 'train', 'crickets']),
    song: text,
    /** Откуда идёт пар или свет: доли ширины и высоты картинки и размер пятна. */
    from: z.tuple([z.number(), z.number(), z.number()]).optional(),
  })),
});

export const quiz = z
  .strictObject({
    questions: z.array(z.strictObject({ text, answers: z.array(z.strictObject({ text, points: z.record(text, z.number().int().positive()) })).min(2) })).min(1),
    who: z.record(text, text),
  })
  .refine((q) => q.questions.every((x) => x.answers.every((a) => Object.keys(a.points).every((id) => id in q.who))), 'Очки начислены герою, которого нет в итогах теста');
export type Scene = z.infer<typeof lofi>['scenes'][number];
