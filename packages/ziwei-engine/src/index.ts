import { Temporal } from '@js-temporal/polyfill';
import { Lunar } from 'lunar-javascript';

import {
  buildZiweiCore,
  type Transformation,
  type ZiweiLayeredTransformation,
  type ZiweiPalace,
  type ZiweiPalaceRelation,
  type ZiweiTransformation,
} from './engine';
import type { Member } from './member';

export type {
  Transformation,
  ZiweiLayeredTransformation,
  ZiweiPalace,
  ZiweiPalaceRelation,
  ZiweiTransformation,
};

/**
 * Version of the calculation rules in this package. It changes only when the
 * output for some input changes. It matches the Multifate site engine v13.
 */
export const CALCULATION_VERSION = '1.0.0';

/** Version of the Multifate site engine whose output this package reproduces. */
export const MATCHES_SITE_ENGINE = 'v13';

export const MIN_YEAR = 1900;
export const MAX_YEAR = 2100;

/** The twelve earthly branches in double-hour order. Index = hour branch index. */
export const HOUR_BRANCHES = [
  '子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥',
] as const;

const PINYIN = [
  'zi', 'chou', 'yin', 'mao', 'chen', 'si', 'wu', 'wei', 'shen', 'you', 'xu', 'hai',
];

export interface ZiweiInput {
  /**
   * Birth date `YYYY-MM-DD`. Read as a Gregorian date unless
   * `calendar` is `'lunar'`.
   */
  date: string;
  /** `'solar'` (default) or `'lunar'`. */
  calendar?: 'solar' | 'lunar';
  /** Lunar input only: the date is in a leap month (闰月). */
  leapMonth?: boolean;
  /**
   * The double-hour (时辰) of birth: a branch character (`'子'`..`'亥'`), its
   * pinyin (`'zi'`..`'hai'`) or its index 0..11 (0 = 子). Give either
   * `hourBranch` or `time`.
   */
  hourBranch?: string | number;
  /** Exact local birth time `HH:mm`; the double-hour is derived from it. */
  time?: string;
  /** `'male'` or `'female'` (also `'男'` / `'女'`). */
  gender: 'male' | 'female' | '男' | '女';
  /** IANA zone of the birth clock; default `Asia/Shanghai`. */
  timeZone?: string;
  /**
   * UTC offset such as `+09:00`, only to pick one of two repeated local times
   * at a daylight-saving change.
   */
  utcOffset?: string;
  /**
   * Birthplace for true solar time correction: one of the built-in Chinese
   * city names (see the README) or `"latitude,longitude"`. When it resolves,
   * the correction can move the double-hour or even the day.
   */
  birthPlace?: string;
  /**
   * Moment used to find the current decade and the yearly transformations:
   * `YYYY-MM-DD` (read as noon UTC), an ISO string, or a Date. Defaults to
   * the current time. Pass it for reproducible output.
   */
  asOf?: string | Date;
}

export interface ZiweiResult {
  calculationVersion: string;
  /** The input after normalization. */
  input: {
    calendar: 'solar' | 'lunar';
    date: string;
    leapMonth: boolean;
    hourBranch: string;
    time: string | null;
    gender: 'male' | 'female';
    timeZone: string;
    birthPlace: string | null;
  };
  /** The Gregorian date the chart was cast for, after any solar time shift. */
  solarDate: string;
  /** Chinese calendar date text from iztro, e.g. 二〇〇〇年七月初七. */
  lunarDate: string;
  /** Four pillars text, e.g. `庚辰 癸未 丁酉 丙午`. */
  chineseDate: string;
  /** Five-element bureau (五行局), e.g. 水二局, 木三局. */
  fiveElementsClass: string;
  /** Earthly branch of the life palace (命宫). */
  lifePalaceBranch: string;
  /** Earthly branch of the body palace (身宫). */
  bodyPalaceBranch: string;
  /** Twelve palaces in iztro order, starting from the 寅 seat. */
  palaces: ZiweiPalace[];
  /** Natal four transformations (四化): 禄 权 科 忌. */
  natalTransformations: ZiweiTransformation[];
  /** Natal, decade and yearly transformations in one list. */
  layeredTransformations: ZiweiLayeredTransformation[];
  /** The decade (大限) that contains `asOf`, by nominal age. */
  currentDecade: {
    startAge: number;
    endAge: number;
    palaceName: string;
    ganzhi: string;
  } | null;
  /** Explanation of the true solar time shift, or null when none applied. */
  trueSolarTimeNote: string | null;
  /** The `asOf` day used, `YYYY-MM-DD` (UTC). */
  asOf: string;
}

function parseYmd(text: string) {
  const m = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(String(text).trim());
  if (!m) throw new Error(`date must look like YYYY-MM-DD, got ${JSON.stringify(text)}`);
  const [year, month, day] = [Number(m[1]), Number(m[2]), Number(m[3])];
  if (year < MIN_YEAR || year > MAX_YEAR) {
    throw new Error(`Year must be between ${MIN_YEAR} and ${MAX_YEAR}`);
  }
  return { year, month, day };
}

function parseHourBranch(value: string | number): number {
  if (typeof value === 'number') {
    if (Number.isInteger(value) && value >= 0 && value <= 11) return value;
  } else {
    const text = value.trim();
    const byChar = HOUR_BRANCHES.indexOf(text.replace(/时$/, '') as never);
    if (byChar >= 0) return byChar;
    const byPinyin = PINYIN.indexOf(text.toLowerCase());
    if (byPinyin >= 0) return byPinyin;
  }
  throw new Error(
    `hourBranch must be a branch (子..亥), its pinyin, or an index 0..11, got ${JSON.stringify(value)}`
  );
}

function parseAsOf(value: string | Date | undefined): Date {
  if (value === undefined) return new Date();
  if (value instanceof Date) {
    if (Number.isNaN(value.getTime())) throw new Error('asOf is an invalid Date');
    return value;
  }
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return new Date(`${value}T12:00:00Z`);
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) throw new Error(`asOf is not a valid date: ${value}`);
  return d;
}

export function calculateZiweiChart(input: ZiweiInput): ZiweiResult {
  const calendar = input.calendar ?? 'solar';
  if (calendar !== 'solar' && calendar !== 'lunar') {
    throw new Error("calendar must be 'solar' or 'lunar'");
  }
  const genderCn =
    input.gender === 'male' || input.gender === '男'
      ? '男'
      : input.gender === 'female' || input.gender === '女'
        ? '女'
        : null;
  if (!genderCn) throw new Error("gender must be 'male' or 'female'");

  const hasBranch = input.hourBranch !== undefined;
  const hasTime = input.time !== undefined;
  if (hasBranch === hasTime) {
    throw new Error('Give exactly one of hourBranch or time');
  }

  const ymd = parseYmd(input.date);
  const leap = calendar === 'lunar' && input.leapMonth === true;
  if (calendar === 'solar') {
    try {
      Temporal.PlainDate.from(ymd, { overflow: 'reject' });
    } catch {
      throw new Error(`Not a real calendar date: ${input.date}`);
    }
  } else {
    let real = false;
    try {
      const l = Lunar.fromYmd(ymd.year, leap ? -ymd.month : ymd.month, ymd.day);
      real =
        l.getYear() === ymd.year &&
        l.getMonth() === (leap ? -ymd.month : ymd.month) &&
        l.getDay() === ymd.day;
    } catch {
      real = false;
    }
    if (!real) {
      throw new Error(
        `Not a real lunar date: ${input.date}${leap ? ' (leap month)' : ''}`
      );
    }
  }

  const member: Member = {
    gender: genderCn,
    calendarType: calendar,
    ...ymd,
    hourIndex: 0,
    isLeapMonth: leap,
    birthTimeZone: input.timeZone?.trim() || null,
    birthTimeOffset: input.utcOffset?.trim() || null,
    birthPlace: input.birthPlace?.trim() || null,
  };
  let normalizedTime: string | null = null;
  if (hasBranch) {
    member.hourIndex = parseHourBranch(input.hourBranch!);
    member.birthTimePrecision = 'shichen';
  } else {
    const t = /^(\d{1,2}):(\d{2})$/.exec(String(input.time).trim());
    if (!t || Number(t[1]) > 23 || Number(t[2]) > 59) {
      throw new Error(`time must look like HH:mm, got ${JSON.stringify(input.time)}`);
    }
    member.birthHour = Number(t[1]);
    member.birthMinute = Number(t[2]);
    member.birthTimePrecision = 'exact';
    member.hourIndex = Math.floor((((member.birthHour + member.birthMinute / 60 + 1) % 24) / 2));
    normalizedTime = `${String(member.birthHour).padStart(2, '0')}:${t[2]}`;
  }

  const asOf = parseAsOf(input.asOf);
  let core;
  try {
    core = buildZiweiCore(member, asOf);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    throw new Error(`Cannot cast the chart: ${message}`);
  }
  return {
    calculationVersion: CALCULATION_VERSION,
    input: {
      calendar,
      date: `${String(ymd.year).padStart(4, '0')}-${String(ymd.month).padStart(2, '0')}-${String(ymd.day).padStart(2, '0')}`,
      leapMonth: leap,
      hourBranch: HOUR_BRANCHES[member.hourIndex],
      time: normalizedTime,
      gender: genderCn === '男' ? 'male' : 'female',
      timeZone: member.birthTimeZone ?? 'Asia/Shanghai',
      birthPlace: member.birthPlace ?? null,
    },
    ...core,
    asOf: asOf.toISOString().slice(0, 10),
  };
}
