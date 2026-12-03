import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { Lunar } from 'lunar-javascript';

import {
  CALCULATION_VERSION,
  calculateZiweiChart,
  HOUR_BRANCHES,
  MATCHES_SITE_ENGINE,
} from '../src/index';

const ASOF = '2026-10-22';
const base = {
  date: '2000-08-16',
  hourBranch: '寅',
  gender: 'female' as const,
  asOf: ASOF,
};

const PALACES = [
  '命宫', '兄弟', '夫妻', '子女', '财帛', '疾厄',
  '迁移', '交友', '官禄', '田宅', '福德', '父母',
];

describe('calculateZiweiChart', () => {
  it('reports versions', () => {
    assert.equal(CALCULATION_VERSION, '1.0.0');
    assert.equal(MATCHES_SITE_ENGINE, 'v13');
    assert.equal(calculateZiweiChart(base).calculationVersion, '1.0.0');
  });

  it('casts a fixed reference chart (2000-08-16, 寅 hour, female)', () => {
    const chart = calculateZiweiChart(base);
    assert.equal(chart.chineseDate, '庚辰 甲申 丙午 庚寅');
    assert.equal(chart.fiveElementsClass, '木三局');
    assert.equal(chart.lifePalaceBranch, '午');
    assert.equal(chart.bodyPalaceBranch, '戌');
    assert.equal(chart.solarDate, '2000-08-16');
    assert.equal(chart.input.hourBranch, '寅');
    assert.equal(chart.input.gender, 'female');
    assert.equal(chart.asOf, ASOF);
    assert.deepEqual(
      chart.natalTransformations.map((t) => `${t.star}${t.transformation}@${t.palace}`),
      ['武曲权@财帛', '太阳禄@子女', '太阴科@交友', '天同忌@疾厄']
    );
    assert.deepEqual(chart.currentDecade && {
      startAge: chart.currentDecade.startAge,
      endAge: chart.currentDecade.endAge,
    }, { startAge: 23, endAge: 32 });
  });

  it('returns twelve well-formed palaces', () => {
    for (const gender of ['male', 'female'] as const) {
      for (let h = 0; h < 12; h++) {
        const chart = calculateZiweiChart({ ...base, gender, hourBranch: h });
        assert.equal(chart.palaces.length, 12);
        assert.equal(chart.palaces[0].branch, '寅');
        assert.deepEqual([...chart.palaces.map((p) => p.name)].sort(), [...PALACES].sort());
        assert.equal(new Set(chart.palaces.map((p) => p.branch)).size, 12);
        const life = chart.palaces.filter((p) => p.isLifePalace);
        assert.equal(life.length, 1);
        assert.equal(life[0].name, '命宫');
        assert.equal(life[0].branch, chart.lifePalaceBranch);
        assert.equal(chart.palaces.filter((p) => p.isBodyPalace).length, 1);
        assert.equal(chart.natalTransformations.length, 4);
        const ranges = chart.palaces
          .map((p) => p.decadeAgeRange!)
          .sort((a, b) => a[0] - b[0]);
        for (let i = 0; i < 12; i++) {
          assert.equal(ranges[i][1] - ranges[i][0], 9);
          if (i > 0) assert.equal(ranges[i][0], ranges[i - 1][1] + 1);
        }
        const majors = chart.palaces.flatMap((p) => p.majorStars);
        assert.equal(majors.length, 14);
        assert.equal(new Set(majors).size, 14);
      }
    }
  });

  it('accepts branch characters, pinyin and indexes for the same hour', () => {
    const a = calculateZiweiChart({ ...base, hourBranch: '申' });
    const b = calculateZiweiChart({ ...base, hourBranch: 'shen' });
    const c = calculateZiweiChart({ ...base, hourBranch: 8 });
    assert.deepEqual(a, b);
    assert.deepEqual(a, c);
    assert.equal(HOUR_BRANCHES[8], '申');
  });

  it('derives the double-hour from an exact time, 23:00 to 00:59 being 子', () => {
    const at = (time: string) =>
      calculateZiweiChart({ ...base, hourBranch: undefined, time }).input.hourBranch;
    assert.equal(at('23:00'), '子');
    assert.equal(at('23:59'), '子');
    assert.equal(at('00:00'), '子');
    assert.equal(at('00:59'), '子');
    assert.equal(at('01:00'), '丑');
    assert.equal(at('12:00'), '午');
    assert.equal(at('22:59'), '亥');
    // 子 hour keeps the entered calendar date (no late-Zi day change).
    const late = calculateZiweiChart({ ...base, hourBranch: undefined, time: '23:30' });
    assert.equal(late.solarDate, '2000-08-16');
    assert.equal(late.chineseDate, calculateZiweiChart({ ...base, hourBranch: '子' }).chineseDate);
  });

  it('lunar input equals the matching solar input, leap months included', () => {
    for (const [ly, lm, ld, leap] of [
      [2023, 2, 1, true],
      [2023, 2, 20, true],
      [2020, 4, 10, true],
      [2017, 6, 3, true],
      [1999, 5, 12, false],
    ] as const) {
      const solar = Lunar.fromYmd(ly, leap ? -lm : lm, ld).getSolar();
      const solarText = `${solar.getYear()}-${String(solar.getMonth()).padStart(2, '0')}-${String(solar.getDay()).padStart(2, '0')}`;
      const fromLunar = calculateZiweiChart({
        ...base,
        date: `${ly}-${String(lm).padStart(2, '0')}-${String(ld).padStart(2, '0')}`,
        calendar: 'lunar',
        leapMonth: leap,
      });
      const fromSolar = calculateZiweiChart({ ...base, date: solarText });
      assert.equal(fromLunar.solarDate, solarText);
      const strip = (c: typeof fromLunar) => ({ ...c, input: undefined });
      assert.deepEqual(strip(fromLunar), strip(fromSolar), `${ly}-${lm}-${ld} leap=${leap}`);
      assert.equal(fromLunar.input.leapMonth, leap);
    }
  });

  it('keeps the leap month apart from the ordinary month of the same number', () => {
    const ordinary = calculateZiweiChart({ ...base, date: '2023-02-10', calendar: 'lunar' });
    const leap = calculateZiweiChart({ ...base, date: '2023-02-10', calendar: 'lunar', leapMonth: true });
    assert.notEqual(ordinary.solarDate, leap.solarDate);
    assert.throws(
      () => calculateZiweiChart({ ...base, date: '2022-02-10', calendar: 'lunar', leapMonth: true }),
      /Not a real lunar date/
    );
  });

  it('applies true solar time when a birthplace resolves', () => {
    const plain = calculateZiweiChart({ ...base, hourBranch: undefined, time: '12:00' });
    assert.equal(plain.trueSolarTimeNote, null);
    const urumqi = calculateZiweiChart({
      ...base, hourBranch: undefined, time: '12:00', birthPlace: '乌鲁木齐',
    });
    assert.match(urumqi.trueSolarTimeNote ?? '', /真太阳时修正/);
    const coords = calculateZiweiChart({
      ...base, hourBranch: undefined, time: '12:00', birthPlace: '43.8,87.6',
    });
    assert.ok(coords.trueSolarTimeNote);
    const unknown = calculateZiweiChart({
      ...base, hourBranch: undefined, time: '12:00', birthPlace: 'Nowhereville',
    });
    assert.equal(unknown.trueSolarTimeNote, null);
  });

  it('moves the day when the correction crosses midnight', () => {
    const chart = calculateZiweiChart({
      ...base, hourBranch: undefined, time: '23:50', birthPlace: '乌鲁木齐', timeZone: 'Asia/Shanghai',
    });
    // Urumqi is far west of the UTC+8 meridian: 23:50 civil time is earlier
    // by solar time, so the date stays; 00:10 goes back to the previous day.
    assert.equal(chart.solarDate, '2000-08-16');
    const early = calculateZiweiChart({
      ...base, hourBranch: undefined, time: '00:10', birthPlace: '乌鲁木齐',
    });
    assert.equal(early.solarDate, '2000-08-15');
  });

  it('changes the current decade and yearly transformations with asOf only', () => {
    const a = calculateZiweiChart({ ...base, asOf: '2026-10-22' });
    const b = calculateZiweiChart({ ...base, asOf: '2040-06-01' });
    assert.deepEqual(a.palaces, b.palaces);
    assert.notDeepEqual(a.currentDecade, b.currentDecade);
    assert.notDeepEqual(
      a.layeredTransformations.filter((t) => t.scope === 'yearly'),
      b.layeredTransformations.filter((t) => t.scope === 'yearly')
    );
  });

  it('is deterministic for fixed input', () => {
    assert.deepEqual(calculateZiweiChart(base), calculateZiweiChart(base));
  });

  it('rejects bad input with clear messages', () => {
    assert.throws(() => calculateZiweiChart({ ...base, hourBranch: undefined }), /exactly one/);
    assert.throws(() => calculateZiweiChart({ ...base, time: '10:00' }), /exactly one/);
    assert.throws(() => calculateZiweiChart({ ...base, hourBranch: '龙' }), /hourBranch must be/);
    assert.throws(() => calculateZiweiChart({ ...base, hourBranch: 12 }), /hourBranch must be/);
    assert.throws(() => calculateZiweiChart({ ...base, gender: 'x' as never }), /gender/);
    assert.throws(() => calculateZiweiChart({ ...base, date: '2000-13-01' }), /real calendar date/);
    assert.throws(() => calculateZiweiChart({ ...base, date: '2000-8-16x' }), /YYYY-MM-DD/);
    assert.throws(() => calculateZiweiChart({ ...base, date: '1850-01-01' }), /between 1900 and 2100/);
    assert.throws(() => calculateZiweiChart({ ...base, hourBranch: undefined, time: '25:00' }), /HH:mm/);
    assert.throws(() => calculateZiweiChart({ ...base, asOf: 'never' }), /asOf/);
    assert.throws(
      () => calculateZiweiChart({ ...base, hourBranch: undefined, time: '10:00', timeZone: 'Mars/Base' }),
      /Cannot cast the chart/
    );
  });
});
