// 大六壬：月将加时起天地盘，推四课、三传、十二天将。
// 与六爻铜钱装卦无关。月将以中气过宫为准，月支六合仅作回退。

import { Temporal } from '@js-temporal/polyfill';
import { Solar } from 'lunar-javascript';

import {
  GAN,
  GAN_WUXING,
  GAN_YINYANG,
  kongWangOf,
  WUXING_KE,
  WUXING_SHENG,
  ZHI,
  ZHI_WUXING,
} from './ganzhi';

/**
 * The same instant as a UTC+8 wall clock. lunar-javascript publishes solar-term
 * instants in China Standard Time, so the month general goes through this one
 * conversion. A fixed offset is deliberate: Asia/Shanghai observed daylight
 * saving between 1986 and 1991.
 */
function toChinaStandardWall(
  moment: Temporal.ZonedDateTime
): Temporal.ZonedDateTime {
  return moment.withTimeZone('+08:00');
}

export interface DaliurenTime {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  /**
   * IANA zone of the typed clock. Only the month general uses it: the typed
   * minute is placed in this zone and compared with the 中气 instant as one
   * absolute moment. Absent or unresolvable means the typed clock is UTC+8.
   */
  timeZone?: string;
}

export const YUE_JIANG_NAME: Record<string, string> = {
  亥: '登明',
  戌: '河魁',
  酉: '从魁',
  申: '传送',
  未: '小吉',
  午: '胜光',
  巳: '太乙',
  辰: '天罡',
  卯: '太冲',
  寅: '功曹',
  丑: '大吉',
  子: '神后',
};

const ZHONG_QI_JIANG: Record<string, string> = {
  雨水: '亥',
  春分: '戌',
  谷雨: '酉',
  小满: '申',
  夏至: '未',
  大暑: '午',
  处暑: '巳',
  秋分: '辰',
  霜降: '卯',
  小雪: '寅',
  冬至: '丑',
  大寒: '子',
};

const YUE_ZHI_HE: Record<string, string> = {
  子: '丑',
  丑: '子',
  寅: '亥',
  卯: '戌',
  辰: '酉',
  巳: '申',
  午: '未',
  未: '午',
  申: '巳',
  酉: '辰',
  戌: '卯',
  亥: '寅',
};

/** 干寄宫: the palace a stem is lodged at on the earth plate (four lessons, 涉害). Not 日禄. */
export const GAN_JI_GONG: Record<string, string> = {
  甲: '寅',
  乙: '辰',
  丙: '巳',
  丁: '未',
  戊: '巳',
  己: '未',
  庚: '申',
  辛: '戌',
  壬: '亥',
  癸: '丑',
};

/** 日禄: the branch where the day stem's 建禄 falls (三命通会; 六壬大全 卷一). */
export const GAN_LU: Record<string, string> = {
  甲: '寅',
  乙: '卯',
  丙: '巳',
  丁: '午',
  戊: '巳',
  己: '午',
  庚: '申',
  辛: '酉',
  壬: '亥',
  癸: '子',
};

export const TIAN_JIANG = [
  '贵人',
  '腾蛇',
  '朱雀',
  '六合',
  '勾陈',
  '青龙',
  '天空',
  '白虎',
  '太常',
  '玄武',
  '太阴',
  '天后',
] as const;

export type TianJiang = (typeof TIAN_JIANG)[number];

/** 贵人 by day stem: the day and night noble's heaven branch. */
export const GUI_REN: Record<string, { day: string; night: string }> = {
  甲: { day: '丑', night: '未' },
  戊: { day: '丑', night: '未' },
  庚: { day: '丑', night: '未' },
  乙: { day: '子', night: '申' },
  己: { day: '子', night: '申' },
  丙: { day: '亥', night: '酉' },
  丁: { day: '亥', night: '酉' },
  壬: { day: '巳', night: '卯' },
  癸: { day: '巳', night: '卯' },
  辛: { day: '午', night: '寅' },
};

/** Hour branches that take the day noble; every other hour takes the night one. */
export const DAY_HOURS = new Set(['卯', '辰', '巳', '午', '未', '申']);
/** Earth seats under the noble from which the generals run forward (顺). */
export const NOBLE_SHUN = new Set(['亥', '子', '丑', '寅', '卯', '辰']);
const MENG = new Set(['寅', '巳', '申', '亥']);
const ZHONG = new Set(['子', '午', '卯', '酉']);

const XING: Record<string, string> = {
  子: '卯',
  卯: '子',
  寅: '巳',
  巳: '申',
  申: '寅',
  丑: '戌',
  戌: '未',
  未: '丑',
  辰: '辰',
  午: '午',
  酉: '酉',
  亥: '亥',
};

const BA_ZHUAN_DAYS = new Set(['甲寅', '丁未', '己未', '庚申']);

export type LessonName = '干阳' | '干阴' | '支阳' | '支阴';
export type LessonRelation = '下贼上' | '上克下' | '上生下' | '下生上' | '比和';

export interface DaliurenLesson {
  name: LessonName;
  /** The day stem for lesson one; the supplied lower branch for lessons 2–4. */
  lower: string;
  upper: string;
  relation: LessonRelation;
}

export interface DaliurenTransmission {
  role: '初传' | '中传' | '末传';
  zhi: string;
  general: TianJiang;
}

export interface DaliurenPalace {
  earth: string;
  heaven: string;
  general: TianJiang;
}

/**
 * Lesson pattern names (课体), the machine enum. Naming follows the usual
 * nine-method split: a single lower-overcomes-upper lesson is 重审, a single
 * upper-overcomes-lower lesson is 元首, several candidates resolved by yin/yang
 * match are 知一 (比用), distant overcoming splits into 蒿矢 and 弹射, and 昴星
 * splits into 虎视 and 冬蛇掩目. Fu-yin and fan-yin plates are always named
 * 伏吟 or 反吟 whether or not a lesson overcomes; the way the first
 * transmission was chosen stays in `transmissionMethod`.
 */
export const DALIUREN_LESSON_PATTERNS = [
  '元首',
  '重审',
  '知一',
  '涉害',
  '遥克·蒿矢',
  '遥克·弹射',
  '昴星·虎视',
  '昴星·冬蛇掩目',
  '别责',
  '八专',
  '伏吟',
  '反吟',
] as const;

export type DaliurenLessonPattern = (typeof DALIUREN_LESSON_PATTERNS)[number];

export interface DaliurenXunKong {
  /** 旬首干支，如日柱己酉属甲午旬。 */
  xunHead: string;
  /** 旬空两支。 */
  emptyBranches: [string, string];
  /** 上神落空的课（第几课按名称）。 */
  emptyLessons: LessonName[];
  /** 落空的传。 */
  emptyTransmissions: DaliurenTransmission['role'][];
}

export interface DaliurenDayMark {
  name: '日禄' | '驿马';
  branch: string;
  /** 该支作为天盘神时所加临的地盘宫。 */
  palace: string;
  /** 天盘该支所乘天将。 */
  general: TianJiang;
}

export interface DaliurenChart {
  solarText: string;
  lunarText: string;
  dayGan: string;
  dayZhi: string;
  hourZhi: string;
  yueJiang: string;
  yueJiangName: string;
  yueJiangSource: 'zhongqi' | 'yuezhi-he';
  platePattern: '普通' | '伏吟' | '反吟';
  transmissionMethod: string;
  palaces: DaliurenPalace[];
  lessons: DaliurenLesson[];
  transmissions: DaliurenTransmission[];
  /** Nobleman's heaven branch; its earth position is resolved from palaces. */
  noblePalace: string;
  noblePath: '顺' | '逆';
  lessonPattern: DaliurenLessonPattern;
  xunKong: DaliurenXunKong;
  dayMarks: DaliurenDayMark[];
}

export function zhiIndex(zhi: string): number {
  return ZHI.indexOf(zhi);
}

export function chongZhi(zhi: string): string {
  return ZHI[(zhiIndex(zhi) + 6) % 12];
}

export function yiMaOf(zhi: string): string {
  const idx = zhiIndex(zhi);
  if ([8, 0, 4].includes(idx)) return '寅';
  if ([2, 6, 10].includes(idx)) return '申';
  if ([11, 3, 7].includes(idx)) return '巳';
  return '亥';
}

export function heavenOn(
  earth: string,
  yueJiang: string,
  hourZhi: string
): string {
  const earthIdx = zhiIndex(earth);
  const hourIdx = zhiIndex(hourZhi);
  const jiangIdx = zhiIndex(yueJiang);
  return ZHI[(jiangIdx + (earthIdx - hourIdx) + 12) % 12];
}

function isYangZhi(zhi: string): boolean {
  return zhiIndex(zhi) % 2 === 0;
}

function lessonRelation(upper: string, lower: string): LessonRelation {
  const up = ZHI_WUXING[upper];
  const down = GAN_WUXING[lower] ?? ZHI_WUXING[lower];
  if (WUXING_KE[down] === up) return '下贼上';
  if (WUXING_KE[up] === down) return '上克下';
  if (WUXING_SHENG[up] === down) return '上生下';
  if (WUXING_SHENG[down] === up) return '下生上';
  return '比和';
}

/** A stem is lodged at a branch for plate positions, but keeps its own element. */
function lessonEarthPosition(lower: string): string {
  return GAN_JI_GONG[lower] ?? lower;
}

function uniqueUppers(
  lessons: DaliurenLesson[],
  relation: '下贼上' | '上克下'
): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const lesson of lessons) {
    if (lesson.relation !== relation) continue;
    if (seen.has(lesson.upper)) continue;
    seen.add(lesson.upper);
    result.push(lesson.upper);
  }
  return result;
}

function biYong(candidates: string[], dayGan: string): string[] {
  const yangDay = GAN_YINYANG[dayGan] === '阳';
  const matched = candidates.filter((zhi) => isYangZhi(zhi) === yangDay);
  return matched.length > 0 ? matched : candidates;
}

function sheHaiDepth(
  upper: string,
  lower: string,
  relation: '下贼上' | '上克下'
): number {
  const upperWx = ZHI_WUXING[upper];
  let depth = 0;
  let idx = zhiIndex(lessonEarthPosition(lower));
  const home = zhiIndex(upper);
  const counts = (element: string) =>
    relation === '下贼上'
      ? WUXING_KE[element] === upperWx
      : WUXING_KE[upperWx] === element;
  // Count each controlling encounter, including lodged stems, along the
  // earth plate back to the upper god's home. Distance to the first encounter
  // is not 涉害 depth. This matches bazi-tool's recorded 寄干计重 convention.
  for (let step = 0; step < 12 && idx !== home; step++) {
    const earth = ZHI[idx];
    if (counts(ZHI_WUXING[earth])) depth++;
    for (const [stem, palace] of Object.entries(GAN_JI_GONG)) {
      if (palace === earth && counts(GAN_WUXING[stem])) depth++;
    }
    idx = (idx + 1) % 12;
  }
  return depth;
}

function mengRank(zhi: string): number {
  if (MENG.has(zhi)) return 3;
  if (ZHONG.has(zhi)) return 2;
  return 1;
}

function sheHaiPick(
  candidates: string[],
  lessons: DaliurenLesson[],
  dayGan: string,
  relation: '下贼上' | '上克下'
): string {
  const scored = candidates.map((zhi) => {
    const lesson =
      lessons.find(
        (item) => item.upper === zhi && item.relation === relation
      ) ?? lessons.find((item) => item.upper === zhi)!;
    return {
      zhi,
      depth: sheHaiDepth(zhi, lesson.lower, relation),
      meng: mengRank(lessonEarthPosition(lesson.lower)),
      order: lessons.findIndex((item) => item.upper === zhi),
    };
  });
  scored.sort((a, b) => {
    if (b.depth !== a.depth) return b.depth - a.depth;
    if (b.meng !== a.meng) return b.meng - a.meng;
    return a.order - b.order;
  });
  const tied = scored.filter(
    (item) => item.depth === scored[0].depth && item.meng === scored[0].meng
  );
  const preferred = GAN_YINYANG[dayGan] === '阳' ? lessons[0] : lessons[2];
  return tied.find((item) => item.zhi === preferred.upper)?.zhi ?? tied[0].zhi;
}

function resolveAmong(
  candidates: string[],
  dayGan: string,
  lessons: DaliurenLesson[],
  baseMethod: string,
  relation: '下贼上' | '上克下'
): { zhi: string; method: string } {
  if (candidates.length === 1) {
    return { zhi: candidates[0], method: baseMethod };
  }
  const compared = biYong(candidates, dayGan);
  if (compared.length === 1) {
    return { zhi: compared[0], method: '比用' };
  }
  return {
    zhi: sheHaiPick(compared, lessons, dayGan, relation),
    method: '涉害',
  };
}

function yaoKeUppers(
  lessons: DaliurenLesson[],
  dayGanWx: string,
  kind: '蒿矢' | '弹射'
): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const lesson of lessons.slice(1)) {
    const shangWx = ZHI_WUXING[lesson.upper];
    const hit =
      kind === '蒿矢'
        ? WUXING_KE[shangWx] === dayGanWx
        : WUXING_KE[dayGanWx] === shangWx;
    if (!hit || seen.has(lesson.upper)) continue;
    seen.add(lesson.upper);
    result.push(lesson.upper);
  }
  return result;
}

function uniqueLessonCount(lessons: DaliurenLesson[]): number {
  return new Set(
    lessons.map(
      (lesson) => `${lessonEarthPosition(lesson.lower)}:${lesson.upper}`
    )
  ).size;
}

function ganHe(gan: string): string {
  const map: Record<string, string> = {
    甲: '己',
    己: '甲',
    乙: '庚',
    庚: '乙',
    丙: '辛',
    辛: '丙',
    丁: '壬',
    壬: '丁',
    戊: '癸',
    癸: '戊',
  };
  return map[gan];
}

function sanHeAhead(zhi: string): string {
  // 三合前一位: 巳→酉→丑→巳, 亥→卯→未→亥, etc.
  return ZHI[(zhiIndex(zhi) + 4) % 12];
}

function chainTransmissions(
  chu: string,
  heaven: Record<string, string>,
  platePattern: DaliurenChart['platePattern'],
  ganYang: string,
  zhiYang: string
): [string, string, string] {
  if (platePattern === '伏吟') {
    let zhong = XING[chu];
    if (zhong === chu) zhong = chu === ganYang ? zhiYang : ganYang;
    let mo = XING[zhong];
    // 自刑 or 子卯互刑 returning to the initial: take the middle's opposite.
    // 六壬大全·伏吟课 explicitly gives 乙酉 辰酉卯 and 己卯 卯子午.
    if (mo === zhong || mo === chu) mo = chongZhi(zhong);
    return [chu, zhong, mo];
  }
  const zhong = heaven[chu];
  const mo = heaven[zhong];
  return [chu, zhong, mo];
}

function pickFaYong(input: {
  lessons: DaliurenLesson[];
  dayGan: string;
  dayZhi: string;
  dayGanZhi: string;
  heaven: Record<string, string>;
  platePattern: DaliurenChart['platePattern'];
  ganWx: string;
}): {
  chu: string;
  zhong: string;
  mo: string;
  method: string;
  pattern: DaliurenLessonPattern;
} {
  const { lessons, dayGan, dayZhi, dayGanZhi, heaven, platePattern, ganWx } =
    input;
  const yangDay = GAN_YINYANG[dayGan] === '阳';
  const ganYang = lessons[0].upper;
  const zhiYang = lessons[2].upper;
  const zhiYin = lessons[3].upper;
  const zei = uniqueUppers(lessons, '下贼上');
  const ke = uniqueUppers(lessons, '上克下');

  const finish = (
    zhi: string,
    method: string,
    pattern: DaliurenLessonPattern,
    triple?: [string, string, string]
  ) => {
    const [chu, zhong, mo] =
      triple ?? chainTransmissions(zhi, heaven, platePattern, ganYang, zhiYang);
    return {
      chu,
      zhong,
      mo,
      method,
      // 伏吟、反吟盘有克时仍取克，但课体记盘式，见 DALIUREN_LESSON_PATTERNS。
      pattern: platePattern === '普通' ? pattern : platePattern,
    };
  };

  const controlPattern = (
    method: string,
    relation: '下贼上' | '上克下'
  ): DaliurenLessonPattern =>
    method === '涉害'
      ? '涉害'
      : method === '比用'
        ? '知一'
        : relation === '下贼上'
          ? '重审'
          : '元首';

  if (zei.length > 0) {
    const picked = resolveAmong(zei, dayGan, lessons, '贼克', '下贼上');
    return finish(
      picked.zhi,
      picked.method,
      controlPattern(picked.method, '下贼上')
    );
  }
  if (ke.length > 0) {
    const picked = resolveAmong(ke, dayGan, lessons, '贼克', '上克下');
    return finish(
      picked.zhi,
      picked.method,
      controlPattern(picked.method, '上克下')
    );
  }

  if (platePattern === '伏吟') {
    const chu = yangDay ? ganYang : zhiYang;
    return finish(chu, '伏吟', '伏吟');
  }
  if (platePattern === '反吟') {
    const chu = yiMaOf(dayZhi);
    return finish(chu, '反吟', '反吟', [chu, zhiYang, ganYang]);
  }

  // 八专 only considers direct controls; it must precede 遥克.
  if (BA_ZHUAN_DAYS.has(dayGanZhi) && uniqueLessonCount(lessons) === 2) {
    const chu = yangDay
      ? ZHI[(zhiIndex(ganYang) + 2) % 12]
      : ZHI[(zhiIndex(zhiYin) - 2 + 12) % 12];
    return finish(chu, '八专', '八专', [chu, ganYang, ganYang]);
  }

  const haoShi = yaoKeUppers(lessons, ganWx, '蒿矢');
  if (haoShi.length > 0) {
    const picked = resolveAmong(haoShi, dayGan, lessons, '遥克', '上克下');
    return finish(picked.zhi, '遥克', '遥克·蒿矢');
  }
  const danShe = yaoKeUppers(lessons, ganWx, '弹射');
  if (danShe.length > 0) {
    const picked = resolveAmong(danShe, dayGan, lessons, '遥克', '下贼上');
    return finish(picked.zhi, '遥克', '遥克·弹射');
  }

  if (uniqueLessonCount(lessons) < 4) {
    const chu = yangDay
      ? heaven[GAN_JI_GONG[ganHe(dayGan)]]
      : sanHeAhead(dayZhi);
    return finish(chu, '别责', '别责', [chu, ganYang, ganYang]);
  }

  const chu = yangDay ? heaven['酉'] : ZHI.find((zhi) => heaven[zhi] === '酉')!;
  return finish(
    chu,
    '昴星',
    yangDay ? '昴星·虎视' : '昴星·冬蛇掩目',
    yangDay ? [chu, zhiYang, ganYang] : [chu, ganYang, zhiYang]
  );
}

/**
 * The month general changes at the 中气 instant, not at midnight of its date.
 * `qiLunar` is the typed minute placed in the reader's zone and re-read as a
 * UTC+8 wall clock (lunar-javascript's term table is China Standard Time), so
 * the comparison is between two absolute instants. `wholeDay` false compares
 * the full timestamp; true would compare dates only.
 */
function resolveYueJiang(
  qiLunar: {
    getPrevQi: (wholeDay: boolean) => { getName: () => string };
  },
  lunar: { getMonthZhi: () => string }
): { zhi: string; source: 'zhongqi' | 'yuezhi-he' } {
  try {
    const qiName = String(qiLunar.getPrevQi(false).getName());
    const zhi = ZHONG_QI_JIANG[qiName];
    if (zhi) return { zhi, source: 'zhongqi' };
  } catch {
    // lunar-javascript 在极早日期可能缺中气表
  }
  return {
    zhi: YUE_ZHI_HE[lunar.getMonthZhi()] ?? '亥',
    source: 'yuezhi-he',
  };
}

/**
 * The typed minute as the UTC+8 wall clock the term table is written in. A
 * zone converts the real instant; no zone, or one this runtime cannot resolve,
 * reads the typed digits as UTC+8 already (the fixed offset the term table and
 * the Bazi frame use, not Asia/Shanghai, whose history has +08:05:43 and
 * daylight saving).
 */
function toQiFrameLunar(time: DaliurenTime) {
  let wall = {
    year: time.year,
    month: time.month,
    day: time.day,
    hour: time.hour,
    minute: time.minute,
  };
  if (time.timeZone) {
    try {
      wall = toChinaStandardWall(
        Temporal.ZonedDateTime.from({ ...wall, timeZone: time.timeZone })
      );
    } catch {
      // unknown zone name: keep the typed digits as UTC+8
    }
  }
  return Solar.fromYmdHms(
    wall.year,
    wall.month,
    wall.day,
    wall.hour,
    wall.minute,
    0
  ).getLunar();
}

function nobleOf(dayGan: string, hourZhi: string): string {
  const pair = GUI_REN[dayGan];
  return DAY_HOURS.has(hourZhi) ? pair.day : pair.night;
}

function generalMap(noblePalace: string): Record<string, TianJiang> {
  const start = zhiIndex(noblePalace);
  const shun = NOBLE_SHUN.has(noblePalace);
  const result = {} as Record<string, TianJiang>;
  for (let i = 0; i < 12; i++) {
    const earthIdx = shun ? (start + i) % 12 : (start - i + 12) % 12;
    result[ZHI[earthIdx]] = TIAN_JIANG[i];
  }
  return result;
}

function jiaziIndex(gan: string, zhi: string): number {
  const g = GAN.indexOf(gan);
  const z = ZHI.indexOf(zhi);
  for (let i = 0; i < 60; i++) if (i % 10 === g && i % 12 === z) return i;
  return 0;
}

function jiaziName(index: number): string {
  const i = ((index % 60) + 60) % 60;
  return `${GAN[i % 10]}${ZHI[i % 12]}`;
}

export function buildDaliurenChart(time: DaliurenTime): DaliurenChart {
  const solar = Solar.fromYmdHms(
    time.year,
    time.month,
    time.day,
    time.hour,
    time.minute,
    0
  );
  const lunar = solar.getLunar();
  const eight = lunar.getEightChar();
  const dayGan = String(eight.getDayGan());
  const dayZhi = String(eight.getDayZhi());
  const hourZhi = String(lunar.getTimeZhi());
  let qiLunar = lunar;
  try {
    qiLunar = toQiFrameLunar(time);
  } catch {
    // a conversion fault must not fail the chart; the typed clock stands
  }
  const { zhi: yueJiang, source } = resolveYueJiang(qiLunar, lunar);
  const platePattern: DaliurenChart['platePattern'] =
    yueJiang === hourZhi
      ? '伏吟'
      : chongZhi(yueJiang) === hourZhi
        ? '反吟'
        : '普通';

  const heaven: Record<string, string> = {};
  for (const earth of ZHI) {
    heaven[earth] = heavenOn(earth, yueJiang, hourZhi);
  }

  const ganJiGong = GAN_JI_GONG[dayGan];
  const ganYangUpper = heaven[ganJiGong];
  const ganYinUpper = heaven[ganYangUpper];
  const zhiYangUpper = heaven[dayZhi];
  const zhiYinUpper = heaven[zhiYangUpper];

  const lessons: DaliurenLesson[] = [
    {
      name: '干阳',
      lower: dayGan,
      upper: ganYangUpper,
      relation: lessonRelation(ganYangUpper, dayGan),
    },
    {
      name: '干阴',
      lower: ganYangUpper,
      upper: ganYinUpper,
      relation: lessonRelation(ganYinUpper, ganYangUpper),
    },
    {
      name: '支阳',
      lower: dayZhi,
      upper: zhiYangUpper,
      relation: lessonRelation(zhiYangUpper, dayZhi),
    },
    {
      name: '支阴',
      lower: zhiYangUpper,
      upper: zhiYinUpper,
      relation: lessonRelation(zhiYinUpper, zhiYangUpper),
    },
  ];

  const ganWx = GAN_WUXING[dayGan];

  const picked = pickFaYong({
    lessons,
    dayGan,
    dayZhi,
    dayGanZhi: `${dayGan}${dayZhi}`,
    heaven,
    platePattern,
    ganWx,
  });

  const noblePalace = nobleOf(dayGan, hourZhi);
  // The nobleman rides its heaven branch; the earth position determines
  // placement and direction. See CN1218923A's 六壬转盘 example (丑临戌逆布).
  const nobleEarth = ZHI.find((earth) => heaven[earth] === noblePalace)!;
  const generals = generalMap(nobleEarth);
  const palaces: DaliurenPalace[] = ZHI.map((earth) => ({
    earth,
    heaven: heaven[earth],
    general: generals[earth],
  }));

  const generalOnGod = (god: string) =>
    palaces.find((palace) => palace.heaven === god)?.general ?? generals[god];

  const transmissions: DaliurenTransmission[] = [
    {
      role: '初传',
      zhi: picked.chu,
      general: generalOnGod(picked.chu),
    },
    {
      role: '中传',
      zhi: picked.zhong,
      general: generalOnGod(picked.zhong),
    },
    {
      role: '末传',
      zhi: picked.mo,
      general: generalOnGod(picked.mo),
    },
  ];

  const xunBranches = kongWangOf(`${dayGan}${dayZhi}`).split(/\s+/);
  const emptyBranches = [xunBranches[0], xunBranches[1]] as [string, string];
  const dayIdx = jiaziIndex(dayGan, dayZhi);
  const xunHead = jiaziName(dayIdx - (dayIdx % 10));
  const xunKong: DaliurenXunKong = {
    xunHead,
    emptyBranches,
    emptyLessons: lessons
      .filter((lesson) => emptyBranches.includes(lesson.upper))
      .map((lesson) => lesson.name),
    emptyTransmissions: transmissions
      .filter((item) => emptyBranches.includes(item.zhi))
      .map((item) => item.role),
  };
  const markOf = (name: DaliurenDayMark['name'], branch: string) => ({
    name,
    branch,
    palace: palaces.find((palace) => palace.heaven === branch)!.earth,
    general: generalOnGod(branch),
  });
  const dayMarks: DaliurenDayMark[] = [
    markOf('日禄', GAN_LU[dayGan]),
    markOf('驿马', yiMaOf(dayZhi)),
  ];

  return {
    solarText: `${time.year}-${String(time.month).padStart(2, '0')}-${String(
      time.day
    ).padStart(2, '0')} ${String(time.hour).padStart(2, '0')}:${String(
      time.minute
    ).padStart(2, '0')}`,
    lunarText: `${lunar.getYearInGanZhi()}年${lunar.getMonthInChinese()}月${lunar.getDayInChinese()} ${hourZhi}时`,
    dayGan,
    dayZhi,
    hourZhi,
    yueJiang,
    yueJiangName: YUE_JIANG_NAME[yueJiang],
    yueJiangSource: source,
    platePattern,
    transmissionMethod: picked.method,
    palaces,
    lessons,
    transmissions,
    noblePalace,
    noblePath: NOBLE_SHUN.has(nobleEarth) ? '顺' : '逆',
    lessonPattern: picked.pattern,
    xunKong,
    dayMarks,
  };
}
