import { Temporal } from '@js-temporal/polyfill';

import {
  buildDaliurenChart,
  type DaliurenChart,
  type DaliurenDayMark,
  type DaliurenLesson,
  type DaliurenLessonPattern,
  type DaliurenPalace,
  type DaliurenTransmission,
  type DaliurenXunKong,
  type LessonName,
  type LessonRelation,
  type TianJiang,
} from './engine';

export { DALIUREN_LESSON_PATTERNS, TIAN_JIANG, YUE_JIANG_NAME } from './engine';
export type {
  DaliurenDayMark,
  DaliurenLesson,
  DaliurenLessonPattern,
  DaliurenPalace,
  DaliurenTransmission,
  DaliurenXunKong,
  LessonName,
  LessonRelation,
  TianJiang,
};

/**
 * Version of the calculation rules in this package. It changes only when the
 * output for some input changes. It matches the Multifate site engine v13.
 */
export const CALCULATION_VERSION = '1.0.0';

/** Version of the Multifate site engine whose output this package reproduces. */
export const MATCHES_SITE_ENGINE = 'v13';

export interface DaliurenInput {
  /**
   * Local wall clock of the casting, `YYYY-MM-DD HH:mm` or `YYYY-MM-DDTHH:mm`
   * (seconds are accepted and ignored). Day and hour pillars always follow
   * this clock. Give either `dateTime` or `instant`, not both.
   */
  dateTime?: string;
  /**
   * An absolute moment: a `Date`, or an ISO 8601 string with `Z` or an offset.
   * It is converted to the wall clock of `timeZone` (UTC+8 when `timeZone` is
   * absent) and then treated like `dateTime`.
   */
  instant?: string | Date;
  /**
   * IANA zone of the clock (for example `America/New_York`). It only moves the
   * month general: the typed minute is placed in this zone and compared with
   * the zhongqi instant as one absolute moment. Absent means the clock is
   * read as a fixed UTC+8 clock, the frame of the solar-term table.
   */
  timeZone?: string;
}

export interface DaliurenResult {
  calculationVersion: string;
  /** The wall clock actually used, `YYYY-MM-DD HH:mm`. */
  dateTime: string;
  /** The zone applied to the month general, or null for the fixed UTC+8 rule. */
  timeZone: string | null;
  /** Gregorian text of the clock, `YYYY-MM-DD HH:mm` (same as dateTime). */
  solarText: string;
  /** Chinese calendar text with the hour branch, e.g. `丙午年二月初四 午时`. */
  lunarText: string;
  /** Day stem (日干). */
  dayGan: string;
  /** Day branch (日支). */
  dayZhi: string;
  /** Hour branch (时支) of the typed clock. */
  hourZhi: string;
  /** Month general (月将) as an earthly branch. */
  yueJiang: string;
  /** Month general name, e.g. 登明, 神后. */
  yueJiangName: string;
  /** `zhongqi` normally; `yuezhi-he` only if the term table is unavailable. */
  yueJiangSource: 'zhongqi' | 'yuezhi-he';
  /** 伏吟 when the general equals the hour branch, 反吟 when it is opposite. */
  platePattern: '普通' | '伏吟' | '反吟';
  /** How the first transmission was chosen (贼克, 比用, 涉害, 遥克, ...). */
  transmissionMethod: string;
  /** Twelve earth-plate seats in branch order 子..亥 with heaven plate and general. */
  palaces: DaliurenPalace[];
  /** The four lessons (四课). */
  lessons: DaliurenLesson[];
  /** The three transmissions (三传) with their generals. */
  transmissions: DaliurenTransmission[];
  /** Heaven-plate branch of the nobleman (贵人). */
  noblePalace: string;
  /** Direction the twelve generals run: 顺 (forward) or 逆 (backward). */
  noblePath: '顺' | '逆';
  /** Lesson pattern (课体). */
  lessonPattern: DaliurenLessonPattern;
  /** Day xun, its empty branches, and which lessons and transmissions are empty. */
  xunKong: DaliurenXunKong;
  /** Day marks: 日禄 and 驿马 placed on the plate. */
  dayMarks: DaliurenDayMark[];
}

const DATE_TIME =
  /^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})(?::(\d{2})(?:\.\d+)?)?$/;
export const MIN_YEAR = 1900;
export const MAX_YEAR = 2100;

function assertZone(timeZone: string): void {
  try {
    Temporal.ZonedDateTime.from({
      year: 2000,
      month: 1,
      day: 1,
      timeZone,
    });
  } catch {
    throw new Error(`Unknown time zone: ${JSON.stringify(timeZone)}`);
  }
}

function parseWall(text: string) {
  const m = DATE_TIME.exec(text.trim());
  if (!m) {
    throw new Error(
      `dateTime must look like "YYYY-MM-DD HH:mm" or "YYYY-MM-DDTHH:mm", got ${JSON.stringify(text)}`
    );
  }
  const [year, month, day, hour, minute] = m.slice(1, 6).map(Number);
  if (year < MIN_YEAR || year > MAX_YEAR) {
    throw new Error(`Year must be between ${MIN_YEAR} and ${MAX_YEAR}`);
  }
  if (hour > 23 || minute > 59) throw new Error('Time is out of range');
  try {
    Temporal.PlainDate.from({ year, month, day }, { overflow: 'reject' });
  } catch {
    throw new Error(`Not a real calendar date: ${text}`);
  }
  return { year, month, day, hour, minute };
}

function pad(n: number, w = 2): string {
  return String(n).padStart(w, '0');
}

export function calculateDaliurenChart(input: DaliurenInput): DaliurenResult {
  const hasWall = input.dateTime !== undefined;
  const hasInstant = input.instant !== undefined;
  if (hasWall === hasInstant) {
    throw new Error('Give exactly one of dateTime or instant');
  }
  const timeZone = input.timeZone?.trim() ? input.timeZone.trim() : undefined;
  if (timeZone) assertZone(timeZone);

  let wall: ReturnType<typeof parseWall>;
  if (hasWall) {
    wall = parseWall(input.dateTime!);
  } else {
    let instant: Temporal.Instant;
    try {
      instant =
        input.instant instanceof Date
          ? Temporal.Instant.fromEpochMilliseconds(input.instant.getTime())
          : Temporal.Instant.from(String(input.instant));
    } catch {
      throw new Error(
        'instant must be a Date or an ISO 8601 string with Z or a UTC offset'
      );
    }
    const zoned = instant.toZonedDateTimeISO(timeZone ?? '+08:00');
    wall = parseWall(
      `${pad(zoned.year, 4)}-${pad(zoned.month)}-${pad(zoned.day)} ${pad(zoned.hour)}:${pad(zoned.minute)}`
    );
  }

  const chart: DaliurenChart = buildDaliurenChart({ ...wall, timeZone });
  const dateTime = `${pad(wall.year, 4)}-${pad(wall.month)}-${pad(wall.day)} ${pad(wall.hour)}:${pad(wall.minute)}`;
  return {
    calculationVersion: CALCULATION_VERSION,
    dateTime,
    timeZone: timeZone ?? null,
    ...chart,
  };
}
