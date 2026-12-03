// Zi Wei Dou Shu chart calculation on top of iztro.

import { astro } from 'iztro';
import { Lunar, Solar } from 'lunar-javascript';

import { resolvedTraditionalBirth } from './birth-time';
import type { Member } from './member';

export type Transformation = '禄' | '权' | '科' | '忌';

export interface ZiweiTransformation {
  star: string;
  transformation: Transformation;
  /** Palace name the star sits in (natal chart). */
  palace: string;
  /** Earthly branch of that palace. */
  branch: string;
}

export interface ZiweiLayeredTransformation extends ZiweiTransformation {
  scope: 'origin' | 'decadal' | 'yearly';
  /** Name of the palace in the scope's own palace ring. */
  scopePalace: string;
}

export interface ZiweiPalaceRelation {
  selfPalace: string;
  oppositePalace: string;
  wealthPalace: string;
  careerPalace: string;
  /** Opposite palace major stars when this palace has none, else empty. */
  borrowedStars: string[];
}

export interface ZiweiPalace {
  name: string;
  stem: string;
  branch: string;
  majorStars: string[];
  majorStarBrightness: Record<string, string>;
  minorStars: string[];
  shaStars: string[];
  transformations: Transformation[];
  decadeAgeRange: [number, number] | null;
  isLifePalace: boolean;
  isBodyPalace: boolean;
  relations: ZiweiPalaceRelation;
}

export interface ZiweiCore {
  solarDate: string;
  lunarDate: string;
  chineseDate: string;
  fiveElementsClass: string;
  lifePalaceBranch: string;
  bodyPalaceBranch: string;
  palaces: ZiweiPalace[];
  natalTransformations: ZiweiTransformation[];
  layeredTransformations: ZiweiLayeredTransformation[];
  currentDecade: {
    startAge: number;
    endAge: number;
    palaceName: string;
    ganzhi: string;
  } | null;
  trueSolarTimeNote: string | null;
}

const SHA_STARS = new Set(['擎羊', '陀罗', '火星', '铃星', '地空', '地劫']);
const TRANSFORMS = ['禄', '权', '科', '忌'] as const;
const normalizePalaceName = (name: string) => (name === '仆役' ? '交友' : name);

const pad2 = (n: number) => String(n).padStart(2, '0');

function solarDateOf(m: Member): string {
  const birth = resolvedTraditionalBirth(m);
  const dt = new Date(
    Date.UTC(birth.year, birth.month - 1, birth.day + birth.dayShift, 12, 0, 0)
  );
  return `${dt.getUTCFullYear()}-${pad2(dt.getUTCMonth() + 1)}-${pad2(dt.getUTCDate())}`;
}

/** The wall clock of the birth carried as UTC. */
function toLunar(m: Member): Lunar {
  const birth = resolvedTraditionalBirth(m);
  const dt = new Date(
    Date.UTC(
      birth.year,
      birth.month - 1,
      birth.day + birth.dayShift,
      birth.correctedHour,
      birth.correctedMinute,
      0
    )
  );
  return Solar.fromYmdHms(
    dt.getUTCFullYear(),
    dt.getUTCMonth() + 1,
    dt.getUTCDate(),
    dt.getUTCHours(),
    dt.getUTCMinutes(),
    0
  ).getLunar();
}

/** `asOf` is read through its UTC fields; it picks the decade and the year. */
export function buildZiweiCore(m: Member, asOf: Date): ZiweiCore {
  const solarDate = solarDateOf(m);
  const resolved = resolvedTraditionalBirth(m);
  const { hourIndex } = resolved;
  astro.config({
    algorithm: 'default',
    yearDivide: 'normal',
    horoscopeDivide: 'normal',
    ageDivide: 'normal',
    dayDivide: 'forward',
  });
  const r = astro.bySolar(solarDate, hourIndex, m.gender, true, 'zh-CN');

  const natal: ZiweiTransformation[] = [];
  const palaces = r.palaces.map((p) => {
    const majors = p.majorStars.map((s) => s.name);
    const majorStarBrightness: Record<string, string> = {};
    for (const s of p.majorStars)
      if (s.brightness) majorStarBrightness[s.name] = s.brightness;
    const minors = p.minorStars.map((s) => s.name);
    for (const s of [...p.majorStars, ...p.minorStars]) {
      if (s.mutagen) {
        const t = (s.mutagen === '기' ? '忌' : s.mutagen) as Transformation;
        natal.push({
          star: s.name,
          transformation: t,
          palace: normalizePalaceName(p.name),
          branch: p.earthlyBranch,
        });
      }
    }
    const sha = [...majors, ...minors].filter((n) => SHA_STARS.has(n));
    return {
      name: normalizePalaceName(p.name),
      stem: p.heavenlyStem,
      branch: p.earthlyBranch,
      majorStars: majors,
      majorStarBrightness,
      minorStars: minors.filter((n) => !SHA_STARS.has(n)),
      shaStars: sha,
      transformations: natal
        .filter((s) => s.palace === normalizePalaceName(p.name))
        .map((s) => s.transformation),
      decadeAgeRange: p.decadal
        ? ([p.decadal.range[0], p.decadal.range[1]] as [number, number])
        : null,
      isLifePalace: p.earthlyBranch === r.earthlyBranchOfSoulPalace,
      isBodyPalace: p.earthlyBranch === r.earthlyBranchOfBodyPalace,
    };
  });

  // Nominal age (虚岁) counted by the Chinese calendar year.
  const nowLunarYear = Solar.fromYmdHms(
    asOf.getUTCFullYear(),
    asOf.getUTCMonth() + 1,
    asOf.getUTCDate(),
    12,
    0,
    0
  )
    .getLunar()
    .getYear();
  const xuSui = nowLunarYear - toLunar(m).getYear() + 1;
  const current = palaces
    .filter((p) => p.decadeAgeRange)
    .find((p) => xuSui >= p.decadeAgeRange![0] && xuSui <= p.decadeAgeRange![1]);

  const withRelations: ZiweiPalace[] = palaces.map((palace, i) => {
    const surrounded = r.surroundedPalaces(r.palaces[i].name);
    const byBranch = (branch: string) =>
      palaces.find((item) => item.branch === branch)!;
    const target = byBranch(surrounded.target.earthlyBranch);
    const opposite = byBranch(surrounded.opposite.earthlyBranch);
    return {
      ...palace,
      relations: {
        selfPalace: target.name,
        oppositePalace: opposite.name,
        wealthPalace: byBranch(surrounded.wealth.earthlyBranch).name,
        careerPalace: byBranch(surrounded.career.earthlyBranch).name,
        borrowedStars: target.majorStars.length ? [] : opposite.majorStars,
      },
    };
  });

  // iztro reads a Date with the machine's local getters; the same wall clock
  // is handed over as text instead, so no zone can move it to another day.
  const horoscope = r.horoscope(
    `${asOf.getUTCFullYear()}-${pad2(asOf.getUTCMonth() + 1)}-${pad2(asOf.getUTCDate())} ${pad2(asOf.getUTCHours())}:${pad2(asOf.getUTCMinutes())}:${pad2(asOf.getUTCSeconds())}`
  );
  const starPalaceIndex = (star: string) =>
    r.palaces.findIndex((palace) =>
      [...palace.majorStars, ...palace.minorStars].some(
        (item) => item.name === star
      )
    );
  const scoped = (
    scope: 'decadal' | 'yearly'
  ): ZiweiLayeredTransformation[] => {
    const item = horoscope[scope];
    return item.mutagen.flatMap((star, index) => {
      const palaceIndex = starPalaceIndex(star);
      if (palaceIndex < 0) return [];
      const home = palaces[palaceIndex];
      return [
        {
          star,
          transformation: TRANSFORMS[index],
          palace: home.name,
          branch: home.branch,
          scope,
          scopePalace: normalizePalaceName(item.palaceNames[palaceIndex]),
        },
      ];
    });
  };

  return {
    solarDate,
    lunarDate: r.lunarDate,
    chineseDate: r.chineseDate,
    fiveElementsClass: r.fiveElementsClass,
    lifePalaceBranch: r.earthlyBranchOfSoulPalace,
    bodyPalaceBranch: r.earthlyBranchOfBodyPalace,
    palaces: withRelations,
    natalTransformations: natal,
    layeredTransformations: [
      ...natal.map((item) => ({
        ...item,
        scope: 'origin' as const,
        scopePalace: item.palace,
      })),
      ...scoped('decadal'),
      ...scoped('yearly'),
    ],
    currentDecade: current
      ? {
          startAge: current.decadeAgeRange![0],
          endAge: current.decadeAgeRange![1],
          palaceName: current.name,
          ganzhi: current.stem + current.branch,
        }
      : null,
    trueSolarTimeNote: resolved.solarNote ?? null,
  };
}
