/** Internal normalized birth record. The public API builds this from its input. */
export interface Member {
  gender: '男' | '女';
  calendarType: 'solar' | 'lunar';
  year: number;
  month: number;
  day: number;
  /** Earthly branch index of the double-hour: 0 = 子, 1 = 丑, ... 11 = 亥. */
  hourIndex: number;
  birthTimePrecision?: 'shichen' | 'exact';
  birthHour?: number | null;
  birthMinute?: number | null;
  birthTimeZone?: string | null;
  birthTimeOffset?: string | null;
  isLeapMonth?: boolean;
  birthPlace?: string | null;
}
