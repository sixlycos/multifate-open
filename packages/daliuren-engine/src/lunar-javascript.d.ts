// Minimal declarations for lunar-javascript, which does not publish TypeScript types.
declare module 'lunar-javascript' {
  export class Solar {
    static fromYmdHms(
      year: number,
      month: number,
      day: number,
      hour: number,
      minute: number,
      second: number
    ): Solar;
    getYear(): number;
    getMonth(): number;
    getDay(): number;
    getHour(): number;
    getMinute(): number;
    toYmdHms(): string;
    getLunar(): Lunar;
  }

  export class LunarMonth {
    getYear(): number;
    /** Negative for a leap month. */
    getMonth(): number;
    getDayCount(): number;
  }

  export class LunarYear {
    static fromYear(year: number): LunarYear;
    /** The leap month number, or 0 when the year has none. */
    getLeapMonth(): number;
    getMonths(): LunarMonth[];
  }

  export class Lunar {
    static fromYmd(year: number, month: number, day: number): Lunar;
    getPrevQi(wholeDay?: boolean): { getName(): string };
    getMonthZhi(): string;
    static fromYmdHms(
      year: number,
      month: number,
      day: number,
      hour: number,
      minute: number,
      second: number
    ): Lunar;
    getYear(): number;
    getMonth(): number;
    getDay(): number;
    getYearInGanZhi(): string;
    getYearInGanZhiExact(): string;
    getMonthInGanZhi(): string;
    getMonthInGanZhiExact(): string;
    getDayYi(): string[];
    getDayJi(): string[];
    getDayChongDesc(): string;
    getDaySha(): string;
    getPengZuGan(): string;
    getPengZuZhi(): string;
    getJieQi(): string;
    getJieQiTable(): Record<string, Solar>;
    getYearZhi(): string;
    getTimeZhi(): string;
    getMonthInChinese(): string;
    getDayInChinese(): string;
    getSolar(): Solar;
    getEightChar(): EightChar;
  }

  export class EightChar {
    toString(): string;
    getYear(): string;
    getMonth(): string;
    getDay(): string;
    getTime(): string;
    getYearGan(): string;
    getYearZhi(): string;
    getMonthGan(): string;
    getMonthZhi(): string;
    getDayGan(): string;
    getDayZhi(): string;
    getTimeGan(): string;
    getTimeZhi(): string;
    getYearShiShenGan(): string;
    getMonthShiShenGan(): string;
    getDayShiShenGan(): string;
    getTimeShiShenGan(): string;
    getYearShiShenZhi(): string[];
    getMonthShiShenZhi(): string[];
    getDayShiShenZhi(): string[];
    getTimeShiShenZhi(): string[];
    getYearNaYin(): string;
    getMonthNaYin(): string;
    getDayNaYin(): string;
    getTimeNaYin(): string;
    getYun(gender: number): Yun;
  }

  export class Yun {
    getStartYear(): number;
    getStartMonth(): number;
    getStartDay(): number;
    getStartSolar(): Solar;
    getDaYun(): DaYun[];
  }

  export class DaYun {
    getStartYear(): number;
    getEndYear(): number;
    getStartAge(): number;
    getEndAge(): number;
    getGanZhi(): string;
    getIndex(): number;
    getLiuNian(): unknown[];
  }
}
