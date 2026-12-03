import { Temporal } from '@js-temporal/polyfill';
import { Lunar } from 'lunar-javascript';

import { trueSolarCorrectionAt } from './geo';
import type { Member } from './member';

export interface SolarBirthFields {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  timeZone: string;
  precision: 'shichen' | 'exact';
}

export function solarBirthFields(member: Member): SolarBirthFields {
  const exact =
    member.birthTimePrecision === 'exact' &&
    Number.isInteger(member.birthHour) &&
    Number.isInteger(member.birthMinute);
  const hour = exact ? member.birthHour! : (member.hourIndex * 2) % 24;
  const minute = exact ? member.birthMinute! : 0;
  let year = member.year;
  let month = member.month;
  let day = member.day;
  if (member.calendarType === 'lunar') {
    const solar = Lunar.fromYmdHms(
      member.year,
      member.isLeapMonth ? -member.month : member.month,
      member.day,
      hour,
      minute,
      0
    ).getSolar();
    year = solar.getYear();
    month = solar.getMonth();
    day = solar.getDay();
  }
  return {
    year,
    month,
    day,
    hour,
    minute,
    timeZone: member.birthTimeZone || 'Asia/Shanghai',
    precision: exact ? 'exact' : 'shichen',
  };
}

export function birthZonedDateTime(member: Member): Temporal.ZonedDateTime {
  const birth = solarBirthFields(member);
  const fields = {
    timeZone: birth.timeZone,
    year: birth.year,
    month: birth.month,
    day: birth.day,
    hour: birth.hour,
    minute: birth.minute,
  };
  if (member.birthTimeOffset) {
    return Temporal.ZonedDateTime.from(
      { ...fields, offset: member.birthTimeOffset },
      { disambiguation: 'reject', offset: 'reject' }
    );
  }
  return Temporal.ZonedDateTime.from({
    ...fields,
  });
}

export interface ResolvedTraditionalBirth extends SolarBirthFields {
  correctedHour: number;
  correctedMinute: number;
  hourIndex: number;
  dayShift: number;
  solarNote?: string;
}

/** 八字/紫微使用当地民用时，经出生地与当时区标准经线修正为真太阳时。 */
export function resolvedTraditionalBirth(
  member: Member
): ResolvedTraditionalBirth {
  const birth = solarBirthFields(member);
  const offsetMinutes = Number(
    birthZonedDateTime(member).offsetNanoseconds / 60_000_000_000
  );
  const correction = trueSolarCorrectionAt(
    member.birthPlace,
    birth.year,
    birth.month,
    birth.day,
    birth.hour,
    birth.minute,
    offsetMinutes
  );
  if (!correction) {
    const hourIndex = Math.floor(
      ((((birth.hour + birth.minute / 60 + 1) % 24) + 24) % 24) / 2
    );
    return {
      ...birth,
      correctedHour: birth.hour,
      correctedMinute: birth.minute,
      hourIndex,
      dayShift: 0,
    };
  }
  return {
    ...birth,
    correctedHour: correction.correctedHour,
    correctedMinute: correction.correctedMinute,
    hourIndex: correction.corrected,
    dayShift: correction.dayShift,
    solarNote: correction.note,
  };
}
