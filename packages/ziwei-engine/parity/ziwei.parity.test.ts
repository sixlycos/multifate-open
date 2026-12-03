// Parity against the original site engine. This folder is not published
// (package.json "files" ships only dist, README and LICENSE) and the suite is
// skipped when the site repository is not on this machine.
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { describe, it } from 'node:test';
import { Lunar, LunarYear } from 'lunar-javascript';

import { calculateZiweiChart, type ZiweiInput } from '../src/index';

const SITE_ROOT = process.env.MULTIFATE_SITE_ROOT ?? '';
const SITE_ENGINE = SITE_ROOT
  ? `${SITE_ROOT}/src/features/mingli/engine/ziwei.ts`
  : '';
const present = Boolean(SITE_ENGINE) && existsSync(SITE_ENGINE);

const p2 = (n: number) => String(n).padStart(2, '0');
let seed = 20261022;
const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 2 ** 32);
const pick = <T,>(list: readonly T[]): T => list[Math.floor(rnd() * list.length)];

/** Site Member, built independently of the public API. */
function siteMember(input: ZiweiInput & { hour?: number; minute?: number }) {
  const [year, month, day] = input.date.split('-').map(Number);
  const exact = input.time !== undefined;
  const [h, m] = exact ? input.time!.split(':').map(Number) : [0, 0];
  const hourIndex = exact
    ? Math.floor((((h + m / 60 + 1) % 24) + 24) % 24 / 2)
    : (typeof input.hourBranch === 'number'
        ? input.hourBranch
        : '子丑寅卯辰巳午未申酉戌亥'.indexOf(String(input.hourBranch)));
  return {
    id: 1, name: 'x', role: 'self', maritalStatus: '未婚', revision: 1, createdAt: '',
    gender: input.gender === 'male' ? '男' : '女',
    calendarType: input.calendar ?? 'solar',
    year, month, day, hourIndex,
    isLeapMonth: input.leapMonth ?? false,
    birthTimePrecision: exact ? 'exact' : 'shichen',
    birthHour: exact ? h : null,
    birthMinute: exact ? m : null,
    birthTimeZone: input.timeZone ?? null,
    birthTimeOffset: input.utcOffset ?? null,
    birthPlace: input.birthPlace ?? null,
  };
}

/** Maps the site chart shape onto the public shape, key by key. */
function mapSite(c: any) {
  return {
    solarDate: c.solarDate,
    chineseDate: c.chineseDate,
    fiveElementsClass: c.wuxingJuName,
    lifePalaceBranch: c.mingGong,
    bodyPalaceBranch: c.shenGong,
    palaces: c.palaces.map((p: any, i: number) => ({
      name: p.name,
      stem: p.stem,
      branch: p.branch,
      majorStars: p.majorStars,
      majorStarBrightness: p.majorLight,
      minorStars: p.minorStars,
      shaStars: p.shaStars,
      transformations: p.siHua,
      decadeAgeRange: p.daXianRange,
      isLifePalace: p.isSoul,
      isBodyPalace: p.isBody,
      relations: {
        selfPalace: c.palaceRelations[i].target,
        oppositePalace: c.palaceRelations[i].opposite,
        wealthPalace: c.palaceRelations[i].wealth,
        careerPalace: c.palaceRelations[i].career,
        borrowedStars: c.palaceRelations[i].borrowedStars,
      },
    })),
    natalTransformations: c.siHua.map((s: any) => ({
      star: s.star, transformation: s.transform, palace: s.palace, branch: s.branch,
    })),
    layeredTransformations: c.layeredSiHua.map((s: any) => ({
      star: s.star, transformation: s.transform, palace: s.palace, branch: s.branch,
      scope: s.scope, scopePalace: s.scopePalace,
    })),
    currentDecade: c.currentDaXian,
    trueSolarTimeNote: c.solarNote ?? null,
  };
}

function publicCore(chart: ReturnType<typeof calculateZiweiChart>) {
  const {
    calculationVersion, input, lunarDate, asOf, ...rest
  } = chart;
  void calculationVersion; void input; void lunarDate; void asOf;
  return rest;
}

type Case = ZiweiInput;

function buildGrid(): Case[] {
  const cases: Case[] = [];
  const asOfs = ['2026-10-22', '2008-02-05', '1999-12-31', '2045-07-01'];
  // A. 120 solar dates across 1930-2030, each with all twelve double-hours.
  //    Gender alternates by date, asOf rotates.
  for (let i = 0; i < 120; i++) {
    const year = 1930 + Math.floor(rnd() * 101);
    const month = 1 + Math.floor(rnd() * 12);
    const day = 1 + Math.floor(rnd() * 28);
    for (let h = 0; h < 12; h++) {
      cases.push({
        date: `${year}-${p2(month)}-${p2(day)}`,
        hourBranch: h,
        gender: i % 2 ? 'male' : 'female',
        asOf: asOfs[(i + h) % asOfs.length],
      });
    }
  }
  // B. Every leap month of 1930-2030: solar dates inside it and lunar input.
  for (let year = 1930; year <= 2030; year++) {
    const leap = LunarYear.fromYear(year).getLeapMonth();
    if (!leap) continue;
    for (const d of [1, 8, 15, 16, 22, 29]) {
      let solar;
      try {
        solar = Lunar.fromYmd(year, -leap, d).getSolar();
      } catch { continue; }
      const date = `${year}-${p2(leap)}-${p2(d)}`;
      for (const gender of ['male', 'female'] as const) {
        const h = Math.floor(rnd() * 12);
        cases.push({ date, calendar: 'lunar', leapMonth: true, hourBranch: h, gender, asOf: pick(asOfs) });
        cases.push({
          date: `${solar.getYear()}-${p2(solar.getMonth())}-${p2(solar.getDay())}`,
          hourBranch: (h + 5) % 12, gender, asOf: pick(asOfs),
        });
      }
    }
  }
  // C. Ordinary lunar input, both genders.
  for (let i = 0; i < 120; i++) {
    const year = 1930 + Math.floor(rnd() * 101);
    cases.push({
      date: `${year}-${p2(1 + Math.floor(rnd() * 12))}-${p2(1 + Math.floor(rnd() * 28))}`,
      calendar: 'lunar', hourBranch: Math.floor(rnd() * 12),
      gender: pick(['male', 'female'] as const), asOf: pick(asOfs),
    });
  }
  // D. Exact times with zones and birthplaces, around midnight and 2-hour edges.
  const places = ['北京', '上海', '乌鲁木齐', '拉萨', '哈尔滨', '30.6,104.1', '43.8,87.6', '35.68,139.69', 'Nowhere'];
  const zones = [undefined, 'Asia/Shanghai', 'Asia/Tokyo', 'Asia/Kolkata', 'America/New_York', 'Europe/London', 'Pacific/Auckland'];
  const edges = ['00:00', '00:59', '01:00', '22:59', '23:00', '23:30', '23:59', '12:00', '11:00', '13:00'];
  for (let i = 0; i < 300; i++) {
    const year = 1931 + Math.floor(rnd() * 99);
    const time = rnd() < 0.5 ? pick(edges) : `${p2(Math.floor(rnd() * 24))}:${p2(Math.floor(rnd() * 60))}`;
    cases.push({
      date: `${year}-${p2(1 + Math.floor(rnd() * 12))}-${p2(1 + Math.floor(rnd() * 28))}`,
      time, gender: pick(['male', 'female'] as const),
      timeZone: pick(zones), birthPlace: rnd() < 0.7 ? pick(places) : undefined,
      asOf: pick(asOfs),
    });
  }
  return cases;
}

describe('Zi Wei parity with the site engine', { skip: !present }, () => {
  it('matches the site engine on a deterministic grid', async () => {
    const site = await import(SITE_ENGINE);
    const grid = buildGrid();
    let compared = 0;
    let bothThrew = 0;
    let mismatches = 0;
    let leapCases = 0;
    let shifted = 0;
    const hours = new Set<number>();
    const years = new Set<number>();
    for (const input of grid) {
      const asOf = new Date(`${input.asOf}T12:00:00Z`);
      let theirs: any;
      let mine: any;
      let theirError: unknown;
      let myError: unknown;
      try { theirs = site.buildZiweiChart(siteMember(input), asOf); } catch (e) { theirError = e; }
      try { mine = calculateZiweiChart(input); } catch (e) { myError = e; }
      if (theirError || myError) {
        if (theirError && myError) { bothThrew++; continue; }
        mismatches++;
        if (mismatches <= 3) console.error('one side threw', input, theirError ?? myError);
        continue;
      }
      compared++;
      try {
        assert.deepEqual(publicCore(mine), mapSite(theirs));
      } catch (error) {
        mismatches++;
        if (mismatches <= 3) console.error('mismatch', input, error);
      }
      if (input.leapMonth) leapCases++;
      if (mine.trueSolarTimeNote) shifted++;
      hours.add(['子','丑','寅','卯','辰','巳','午','未','申','酉','戌','亥'].indexOf(mine.input.hourBranch));
      years.add(Number(mine.solarDate.slice(0, 4)));
    }
    console.log(
      `ziwei parity: ${compared} charts compared (${leapCases} lunar leap-month inputs, ${shifted} with true solar time), ` +
      `${bothThrew} rejected by both, ${mismatches} mismatches, ${hours.size} double-hours, years ${Math.min(...years)}-${Math.max(...years)}`
    );
    assert.ok(compared >= 500, `only ${compared} compared`);
    assert.equal(hours.size, 12);
    assert.ok(leapCases >= 50);
    assert.equal(mismatches, 0);
    assert.equal(bothThrew, 0);
  });
});
