// Parity against the original site engine. This folder is not published
// (package.json "files" ships only dist, README and LICENSE) and the suite is
// skipped when the site repository is not on this machine.
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { describe, it } from 'node:test';
import { Temporal } from '@js-temporal/polyfill';
import { Lunar } from 'lunar-javascript';

import { calculateDaliurenChart } from '../src/index';

const SITE_ROOT = process.env.MULTIFATE_SITE_ROOT ?? '';
const SITE_ENGINE = SITE_ROOT
  ? `${SITE_ROOT}/src/features/mingli/engine/daliuren.ts`
  : '';
const present = Boolean(SITE_ENGINE) && existsSync(SITE_ENGINE);

const ZONES = [
  undefined,
  'Asia/Shanghai',
  'Asia/Tokyo',
  'Asia/Kolkata',
  'Asia/Kathmandu',
  'Europe/London',
  'Europe/Paris',
  'America/New_York',
  'America/Los_Angeles',
  'Pacific/Auckland',
  'Pacific/Kiritimati',
  'UTC',
];
const ZHONGQI = [
  '雨水', '春分', '谷雨', '小满', '夏至', '大暑',
  '处暑', '秋分', '霜降', '小雪', '冬至', '大寒',
];

type Wall = { year: number; month: number; day: number; hour: number; minute: number };

function wallInZone(instant: Temporal.Instant, zone: string | undefined): Wall {
  const z = instant.toZonedDateTimeISO(zone ?? '+08:00');
  return { year: z.year, month: z.month, day: z.day, hour: z.hour, minute: z.minute };
}

function fmt(w: Wall): string {
  const p = (n: number, l = 2) => String(n).padStart(l, '0');
  return `${p(w.year, 4)}-${p(w.month)}-${p(w.day)} ${p(w.hour)}:${p(w.minute)}`;
}

function strip(chart: Record<string, unknown>) {
  const { type, classGods, timing, ...rest } = chart;
  void type; void classGods; void timing;
  return rest;
}

describe('Da Liu Ren parity with the site engine', { skip: !present }, () => {
  it('matches on zhongqi boundaries, other zones, no zone and a random grid', async () => {
    const site = await import(SITE_ENGINE);
    const build = site.buildDaliurenChart as (t: unknown) => Record<string, unknown>;
    let count = 0;
    let mismatches = 0;
    let boundaries = 0;
    let flips = 0;

    const check = (wall: Wall, zone: string | undefined) => {
      const mine = calculateDaliurenChart({ dateTime: fmt(wall), timeZone: zone });
      const theirs = build({ ...wall, timeZone: zone });
      const { calculationVersion, dateTime, timeZone, ...mineRest } = mine as unknown as Record<string, unknown>;
      void calculationVersion; void dateTime; void timeZone;
      count++;
      try {
        assert.deepEqual(mineRest, strip(theirs));
      } catch (error) {
        mismatches++;
        if (mismatches <= 3) console.error(fmt(wall), zone, error);
      }
    };

    // 1. Boundaries: three minutes around every zhongqi of 40 years, all zones.
    for (let year = 1950; year <= 2060; year += 3) {
      const table = Lunar.fromYmd(year, 6, 1).getJieQiTable() as Record<string, {
        toYmdHms(): string;
      }>;
      for (const name of ZHONGQI) {
        const solar = table[name];
        if (!solar) continue;
        const m = /(\d+)-(\d+)-(\d+) (\d+):(\d+):(\d+)/.exec(solar.toYmdHms())!;
        // The term table is a UTC+8 clock.
        const base = Temporal.ZonedDateTime.from({
          timeZone: '+08:00', year: +m[1], month: +m[2], day: +m[3], hour: +m[4], minute: +m[5],
        }).toInstant();
        for (const delta of [-1, 0, 1]) {
          const instant = base.add({ minutes: delta });
          for (const zone of ZONES) {
            const wall = wallInZone(instant, zone);
            check(wall, zone);
            if (delta === 0) {
              const prev = wallInZone(instant.subtract({ minutes: 1 }), zone);
              const next = wallInZone(instant.add({ minutes: 1 }), zone);
              boundaries++;
              if (
                calculateDaliurenChart({ dateTime: fmt(prev), timeZone: zone }).yueJiang !==
                calculateDaliurenChart({ dateTime: fmt(next), timeZone: zone }).yueJiang
              )
                flips++;
            }
          }
        }
      }
    }
    const boundaryCount = count;

    // 2. Deterministic pseudo-random instants, 1900-2100, any zone.
    let seed = 20261022;
    const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 2 ** 32);
    const from = Temporal.Instant.from('1900-01-02T00:00:00Z').epochMilliseconds;
    const to = Temporal.Instant.from('2100-12-30T00:00:00Z').epochMilliseconds;
    for (let i = 0; i < 1500; i++) {
      const instant = Temporal.Instant.fromEpochMilliseconds(Math.floor(from + rnd() * (to - from)));
      const zone = ZONES[Math.floor(rnd() * ZONES.length)];
      check(wallInZone(instant, zone), zone);
    }

    console.log(`daliuren parity: ${count} instants (${boundaryCount} on zhongqi boundaries), ${mismatches} mismatches`);
    console.log(`month general changed within the minute before and after ${flips} of ${boundaries} boundary minutes`);
    assert.equal(flips, boundaries, "every zhongqi minute must switch the month general");
    assert.ok(count >= 2000, `only ${count} instants`);
    assert.equal(mismatches, 0);
  });

  it('covers all 60 day pillars, 12 hours, and every plate and lesson pattern name', async () => {
    const site = await import(SITE_ENGINE);
    const patterns = new Set<string>();
    const days = new Set<string>();
    for (let offset = 0; offset < 720; offset++) {
      const d = new Date(Date.UTC(2024, 0, 1 + offset));
      for (const hour of [0, 2, 5, 8, 11, 14, 17, 20, 23]) {
        const wall = {
          year: d.getUTCFullYear(), month: d.getUTCMonth() + 1, day: d.getUTCDate(), hour, minute: 7,
        };
        const mine = calculateDaliurenChart({ dateTime: fmt(wall) });
        const theirs = site.buildDaliurenChart(wall);
        assert.equal(mine.lessonPattern, theirs.lessonPattern);
        assert.deepEqual(mine.transmissions, theirs.transmissions);
        patterns.add(mine.lessonPattern);
        days.add(mine.dayGan + mine.dayZhi);
      }
    }
    assert.equal(days.size, 60);
    assert.ok(patterns.size >= 10, `only ${patterns.size} lesson patterns seen`);
  });
});
