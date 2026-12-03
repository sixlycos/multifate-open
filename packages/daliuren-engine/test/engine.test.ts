import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { Lunar, Solar } from 'lunar-javascript';

import { buildDaliurenChart } from '../src/engine';
import { ZHI } from '../src/ganzhi';

describe('Da Liu Ren integration fixtures', () => {
  it('uses the installed lunar methods declared by this integration', () => {
    const lunar = Solar.fromYmdHms(2026, 3, 21, 12, 0, 0).getLunar();
    assert.equal(typeof lunar.getPrevQi(true).getName(), 'string');
    assert.equal(typeof lunar.getMonthZhi(), 'string');
    assert.equal(Lunar.fromYmd(2026, 1, 1).getDay(), 1);
  });
  it('preserves the vernal equinox three transmissions', () => {
    const chart = buildDaliurenChart({
      year: 2026,
      month: 3,
      day: 21,
      hour: 12,
      minute: 0,
    });
    assert.deepEqual(
      chart.transmissions.map((item) => item.zhi),
      ['寅', '午', '戌']
    );
    assert.equal(chart.palaces.length, 12);
    assert.equal(new Set(chart.palaces.map((item) => item.heaven)).size, 12);
  });

  // External three-transmission fixtures, indexed by day and first upper god:
  // https://github.com/look-fate/liuren-ts-lib/blob/bc733f73f0a8baeb1a4e1f1f763277f22136783e/src/sanchuan.json
  // Its siKe.ts records lesson one as upper god + day stem, while wuXing.ts
  // distinguishes the stem's element from the lodging branch's element.
  it('uses the day stem for first-lesson relations and the resulting transmissions', () => {
    const fixtures = [
      {
        day: 11,
        hour: 16,
        date: '戊子',
        upper: '寅',
        relation: '上克下',
        transmissions: '寅亥申',
        method: '涉害',
      },
      {
        day: 8,
        hour: 2,
        date: '乙酉',
        upper: '申',
        relation: '上克下',
        transmissions: '申子辰',
        method: '贼克',
      },
      {
        day: 10,
        hour: 6,
        date: '丁亥',
        upper: '酉',
        relation: '下贼上',
        transmissions: '酉亥丑',
        method: '贼克',
      },
      {
        day: 4,
        hour: 18,
        date: '辛巳',
        upper: '午',
        relation: '上克下',
        transmissions: '午寅戌',
        method: '贼克',
      },
      {
        day: 6,
        hour: 4,
        date: '癸未',
        upper: '辰',
        relation: '上克下',
        transmissions: '辰未戌',
        method: '贼克',
      },
    ];
    for (const fixture of fixtures) {
      const chart = buildDaliurenChart({
        year: 2026,
        month: 9,
        day: fixture.day,
        hour: fixture.hour,
        minute: 0,
      });
      assert.equal(chart.dayGan + chart.dayZhi, fixture.date);
      assert.deepEqual(chart.lessons[0], {
        name: '干阳',
        lower: fixture.date[0],
        upper: fixture.upper,
        relation: fixture.relation,
      });
      assert.equal(
        chart.transmissions.map((item) => item.zhi).join(''),
        fixture.transmissions,
        fixture.date
      );
      assert.equal(chart.transmissionMethod, fixture.method, fixture.date);
    }
  });

  it('still counts the same lodging position when detecting incomplete lessons', () => {
    // 丁寄未: lesson one and lesson four occupy the same lower position.
    // Changing its displayed lower character to 丁 must not invent a fourth
    // distinct lesson and send this chart through the 昴星 branch.
    const chart = buildDaliurenChart({
      year: 2026,
      month: 9,
      day: 20,
      hour: 14,
      minute: 0,
    });
    assert.equal(chart.dayGan + chart.dayZhi, '丁酉');
    assert.equal(chart.lessons[0].lower, '丁');
    assert.equal(chart.lessons[0].upper, '巳');
    assert.equal(chart.lessons[3].lower, '未');
    assert.equal(chart.lessons[3].upper, '巳');
    assert.equal(chart.transmissionMethod, '别责');
  });

  it('counts successive branch and lodged-stem encounters when lesson one enters shehai', () => {
    // Same external reference as above, independently cross-checked with
    // bazi-tool's Rust/TS 寄干计重 implementation. 巳临丑 meets one controlling
    // stem; 酉临巳 meets four branch/stem controls, so distance alone is wrong.
    const fixtures = [
      { month: 9, day: 16, hour: 2, date: '癸巳', expected: '酉丑巳' },
      { month: 10, day: 6, hour: 0, date: '癸丑', expected: '酉丑巳' },
      { month: 10, day: 14, hour: 22, date: '辛酉', expected: '未子巳' },
      { month: 10, day: 26, hour: 22, date: '癸酉', expected: '酉丑巳' },
      // 六壬大全·涉害课: 丁卯日亥将丑时 -> 亥酉未. 辰将午时 has
      // the same plate offset (-2), so this calendar date reproduces that case.
      // https://www.shidianguji.com/book/SK1599/chapter/1m1g2evjvmoez
      { month: 10, day: 20, hour: 12, date: '丁卯', expected: '亥酉未' },
    ];
    for (const fixture of fixtures) {
      const chart = buildDaliurenChart({
        year: 2026,
        month: fixture.month,
        day: fixture.day,
        hour: fixture.hour,
        minute: 0,
      });
      assert.equal(chart.dayGan + chart.dayZhi, fixture.date);
      assert.equal(chart.transmissionMethod, '涉害');
      assert.equal(
        chart.transmissions.map((item) => item.zhi).join(''),
        fixture.expected
      );
    }
  });

  // Hand-derived steps from the classical rules. Calendar inputs were
  // cross-checked against the pinned external table cited above; they are
  // independent expected values, not values recalculated by this engine.
  const ruleFixtures = [
    {
      rule: '伏吟柔日、子卯互刑',
      month: 9,
      day: 2,
      hour: 10,
      date: '己卯',
      expected: '卯子午',
      method: '伏吟',
    },
    {
      rule: '伏吟有克、初中皆自刑',
      month: 9,
      day: 8,
      hour: 10,
      date: '乙酉',
      expected: '辰酉卯',
      method: '贼克',
    },
    {
      rule: '伏吟刚日沿三刑',
      month: 9,
      day: 1,
      hour: 10,
      date: '戊寅',
      expected: '巳申寅',
      method: '伏吟',
    },
    {
      rule: '阴昴逆查天盘酉下',
      month: 9,
      day: 6,
      hour: 8,
      date: '癸未',
      expected: '申寅申',
      method: '昴星',
    },
    {
      rule: '阳昴仍取地盘酉上',
      month: 9,
      day: 1,
      hour: 2,
      date: '戊寅',
      expected: '丑午酉',
      method: '昴星',
    },
    {
      rule: '遥克先取神克日',
      month: 9,
      day: 8,
      hour: 12,
      date: '乙酉',
      expected: '申未午',
      method: '遥克',
    },
    {
      rule: '无神克日才取日克神',
      month: 9,
      day: 2,
      hour: 6,
      date: '己卯',
      expected: '亥丑卯',
      method: '遥克',
    },
    {
      rule: '反吟无克中支末干',
      month: 9,
      day: 12,
      hour: 22,
      date: '己丑',
      expected: '亥未丑',
      method: '反吟',
    },
    {
      rule: '阴别责直接取三合前支',
      month: 9,
      day: 20,
      hour: 14,
      date: '丁酉',
      expected: '丑巳巳',
      method: '别责',
    },
    {
      rule: '阳别责中末同干上',
      month: 10,
      day: 9,
      hour: 6,
      date: '丙辰',
      expected: '亥午午',
      method: '别责',
    },
    {
      rule: '阴八专逆数含起点三位',
      month: 9,
      day: 30,
      hour: 2,
      date: '丁未',
      expected: '亥戌戌',
      method: '八专',
    },
    {
      rule: '阳八专先于遥克并顺数三位',
      month: 10,
      day: 7,
      hour: 0,
      date: '甲寅',
      expected: '申午午',
      method: '八专',
    },
  ];
  for (const fixture of ruleFixtures) {
    it(fixture.rule, () => {
      const chart = buildDaliurenChart({
        year: 2026,
        month: fixture.month,
        day: fixture.day,
        hour: fixture.hour,
        minute: 0,
      });
      assert.equal(chart.dayGan + chart.dayZhi, fixture.date);
      assert.equal(chart.transmissionMethod, fixture.method);
      assert.equal(
        chart.transmissions.map((item) => item.zhi).join(''),
        fixture.expected
      );
    });
  }

  it('keeps the personal report 15:20 and 16:00 inputs in the same recorded hour branch', () => {
    const original = buildDaliurenChart({
      year: 2026,
      month: 9,
      day: 11,
      hour: 15,
      minute: 20,
    });
    const hourlyFixture = buildDaliurenChart({
      year: 2026,
      month: 9,
      day: 11,
      hour: 16,
      minute: 0,
    });
    assert.equal(original.hourZhi, '申');
    assert.equal(original.yueJiang, '巳');
    assert.equal(original.dayGan + original.dayZhi, '戊子');
    for (const key of [
      'hourZhi',
      'yueJiang',
      'palaces',
      'lessons',
      'transmissions',
      'transmissionMethod',
    ] as const) {
      assert.deepEqual(original[key], hourlyFixture[key], key);
    }
    assert.equal(original.transmissionMethod, '涉害');
    assert.equal(
      original.transmissions.map((item) => item.zhi).join(''),
      '寅亥申'
    );
  });

  // CN1218923A: place 贵人 on its heaven branch, then use the earth
  // branch underneath to select direction (亥 through 辰 forward).
  // https://patents.google.com/patent/CN1218923A/zh
  // These 戊-day examples also agree with bazi-tool's independent
  // buildDaLiuRenGenerals; its nobleman table otherwise uses another school.
  it('places the original report nobleman on heaven 丑 over earth 辰', () => {
    const chart = buildDaliurenChart({
      year: 2026,
      month: 9,
      day: 11,
      hour: 15,
      minute: 20,
    });
    assert.equal(chart.noblePalace, '丑');
    assert.equal(chart.noblePath, '顺');
    assert.deepEqual(
      chart.palaces.find((palace) => palace.general === '贵人'),
      { earth: '辰', heaven: '丑', general: '贵人' }
    );
    assert.deepEqual(
      chart.transmissions.map((item) => item.general),
      ['腾蛇', '太阴', '白虎']
    );
  });

  it('reverses the generals when heaven 丑 sits over earth 巳', () => {
    const chart = buildDaliurenChart({
      year: 2026,
      month: 10,
      day: 1,
      hour: 16,
      minute: 0,
    });
    assert.equal(chart.dayGan, '戊');
    assert.equal(chart.noblePalace, '丑');
    assert.equal(chart.noblePath, '逆');
    assert.deepEqual(
      chart.palaces.find((palace) => palace.general === '贵人'),
      { earth: '巳', heaven: '丑', general: '贵人' }
    );
    assert.equal(
      chart.palaces.find((palace) => palace.heaven === '子')?.general,
      '腾蛇'
    );
  });
});

// Lesson pattern fixtures from the nine-method worked examples of an open-source
// Da Liu Ren engine. They are expressed as day pillar + month general + hour
// branch, so each case scans the calendar for a day that carries exactly that
// combination.
function findChart(dayGanZhi: string, yueJiang: string, hourZhi: string) {
  const hour = ZHI.indexOf(hourZhi) * 2;
  for (let offset = 0; offset < 36500; offset++) {
    const date = new Date(2000, 0, 1 + offset);
    const chart = buildDaliurenChart({
      year: date.getFullYear(),
      month: date.getMonth() + 1,
      day: date.getDate(),
      hour,
      minute: 0,
    });
    if (
      chart.dayGan + chart.dayZhi === dayGanZhi &&
      chart.yueJiang === yueJiang &&
      chart.hourZhi === hourZhi
    ) {
      return chart;
    }
  }
  throw new Error(`no date carries ${dayGanZhi} ${yueJiang} ${hourZhi}`);
}

describe('Da Liu Ren lesson pattern', () => {
  const fixtures: [string, string, string, string, string][] = [
    ['丙戌', '申', '巳', '重审', '申亥寅'],
    ['戊寅', '巳', '子', '知一', '子巳戌'],
    ['壬辰', '辰', '巳', '知一', '戌酉申'],
    ['甲子', '未', '子', '知一', '寅酉辰'],
    ['丁卯', '亥', '丑', '涉害', '亥酉未'],
    ['甲寅', '亥', '寅', '八专', '丑亥亥'],
    ['辛丑', '亥', '巳', '反吟', '亥未辰'],
    ['癸亥', '亥', '午', '重审', '午亥辰'],
    ['丁丑', '申', '子', '元首', '巳丑酉'],
    ['壬辰', '巳', '寅', '遥克·蒿矢', '戌丑辰'],
    ['壬申', '亥', '申', '遥克·弹射', '巳申亥'],
    ['戊辰', '亥', '戌', '别责', '寅午午'],
    ['戊寅', '辰', '子', '昴星·虎视', '丑午酉'],
    ['丁亥', '巳', '寅', '昴星·冬蛇掩目', '午戌寅'],
  ];
  for (const [day, jiang, hour, pattern, branches] of fixtures) {
    it(`names ${pattern} for ${day} ${jiang}将 ${hour}时`, () => {
      const chart = findChart(day, jiang, hour);
      assert.equal(chart.lessonPattern, pattern);
      assert.equal(
        chart.transmissions.map((item) => item.zhi).join(''),
        branches
      );
    });
  }

  it('records 伏吟 as the lesson pattern even when a control picks the initial', () => {
    // 乙酉 伏吟 with 克: transmissionMethod stays 贼克.
    const chart = buildDaliurenChart({
      year: 2026,
      month: 9,
      day: 8,
      hour: 10,
      minute: 0,
    });
    assert.equal(chart.platePattern, '伏吟');
    assert.equal(chart.transmissionMethod, '贼克');
    assert.equal(chart.lessonPattern, '伏吟');
  });

  it('keeps the plate pattern and transmissions of the first fixture chart', () => {
    const chart = buildDaliurenChart({
      year: 2026,
      month: 3,
      day: 21,
      hour: 12,
      minute: 0,
    });
    assert.equal(chart.platePattern, '普通');
    assert.deepEqual(
      chart.transmissions.map((item) => item.zhi),
      ['寅', '午', '戌']
    );
  });
});

describe('Da Liu Ren 旬空 and day marks', () => {
  // The 2026-10-02 order chart: 己酉日 酉时 辰将. 己酉 belongs to the 甲辰
  // xun, whose empty branches are 寅卯.
  const chart = findChart('己酉', '辰', '酉');
  const EMPTY = ['寅', '卯'];

  it('computes the xun head and the empty branches', () => {
    assert.equal(chart.dayGan + chart.dayZhi, '己酉');
    assert.equal(chart.xunKong?.xunHead, '甲辰');
    assert.deepEqual(chart.xunKong?.emptyBranches, ['寅', '卯']);
    // 己酉日酉时辰将: transmissions 亥午丑, no empty branch in the lessons or
    // transmissions that the doc's reading recorded.
    assert.deepEqual(
      chart.transmissions.map((item) => item.zhi),
      ['亥', '午', '丑']
    );
    assert.deepEqual(chart.xunKong?.emptyTransmissions, []);
    const emptyLessons = chart.lessons
      .filter((lesson) => EMPTY.includes(lesson.upper))
      .map((lesson) => lesson.name);
    assert.deepEqual(chart.xunKong?.emptyLessons, emptyLessons);
  });

  it('places 日禄 and 驿马 on the plate', () => {
    const marks = chart.dayMarks ?? [];
    assert.deepEqual(
      marks.map((mark) => [mark.name, mark.branch]),
      [
        ['日禄', '午'],
        ['驿马', '亥'],
      ]
    );
    for (const mark of marks) {
      const palace = chart.palaces.find((item) => item.heaven === mark.branch)!;
      assert.equal(mark.palace, palace.earth);
      assert.equal(mark.general, palace.general);
    }
  });

});

describe('日禄 versus 干寄宫', () => {
  const at = (day: number) =>
    buildDaliurenChart({ year: 2026, month: 3, day, hour: 12, minute: 0 });
  const lessonPairs = (day: number) =>
    at(day).lessons.map((lesson) => [lesson.lower, lesson.upper]);

  it('marks 乙 日禄 at 卯 and 辛 日禄 at 酉', () => {
    const yi = at(2);
    const xin = at(8);
    assert.equal(yi.dayMarks?.find((m) => m.name === '日禄')?.branch, '卯');
    assert.equal(xin.dayMarks?.find((m) => m.name === '日禄')?.branch, '酉');
  });

  it('keeps the four lessons of 乙 and 辛 days on the 寄宫 table', () => {
    assert.deepEqual(lessonPairs(2), [
      ['乙', '酉'],
      ['酉', '寅'],
      ['亥', '辰'],
      ['辰', '酉'],
    ]);
    assert.deepEqual(lessonPairs(8), [
      ['辛', '卯'],
      ['卯', '申'],
      ['巳', '戌'],
      ['戌', '卯'],
    ]);
  });
});

describe('Da Liu Ren month general switches at the 中气 instant', () => {
  // 2026 霜降 is 10-23 17:37:57 China Standard Time; before it 秋分 holds (辰),
  // after it 霜降 holds (卯).
  const at = (
    day: number,
    hour: number,
    minute: number,
    timeZone?: string,
    month = 10
  ) =>
    buildDaliurenChart({ year: 2026, month, day, hour, minute, timeZone })
      .yueJiang;

  it('compares the typed minute with the term in Asia/Shanghai', () => {
    assert.equal(at(23, 17, 37, 'Asia/Shanghai'), '辰');
    assert.equal(at(23, 17, 38, 'Asia/Shanghai'), '卯');
    assert.equal(
      at(23, 0, 0, 'Asia/Shanghai'),
      '辰',
      'midnight no longer switches'
    );
    assert.equal(at(22, 23, 59, 'Asia/Shanghai'), '辰');
  });

  it('compares the same instant for other zones', () => {
    assert.equal(at(23, 18, 37, 'Asia/Tokyo'), '辰');
    assert.equal(at(23, 18, 38, 'Asia/Tokyo'), '卯');
    // New York is on daylight time (UTC-4): 05:37 there is 17:37 Beijing.
    assert.equal(at(23, 5, 37, 'America/New_York'), '辰');
    assert.equal(at(23, 5, 38, 'America/New_York'), '卯');
  });

  it('reads the typed clock as UTC+8 when no zone is sent', () => {
    assert.equal(at(23, 17, 37), '辰');
    assert.equal(at(23, 17, 38), '卯');
  });

  it('switches at the 2026 雨水 minute (02-18 23:52 Beijing)', () => {
    assert.equal(at(18, 23, 51, 'Asia/Shanghai', 2), '子');
    assert.equal(at(18, 23, 52, 'Asia/Shanghai', 2), '亥');
    assert.equal(at(19, 0, 51, 'Asia/Tokyo', 2), '子');
    assert.equal(at(19, 0, 52, 'Asia/Tokyo', 2), '亥');
  });

  it('keeps hour, day and the rest of the plate on the typed clock', () => {
    const typed = { year: 2026, month: 10, day: 21, hour: 10, minute: 30 };
    const tokyo = buildDaliurenChart({ ...typed, timeZone: 'Asia/Tokyo' });
    const bare = buildDaliurenChart(typed);
    assert.equal(tokyo.yueJiang, '辰');
    assert.equal(bare.yueJiang, '辰');
    assert.deepEqual(
      { ...tokyo, timeZone: undefined },
      { ...bare, timeZone: undefined }
    );
    assert.equal(tokyo.hourZhi, bare.hourZhi);
  });

  it('handles half-hour and date-crossing zones', () => {
    // 17:37:57 Beijing = 15:07:57 Kolkata, 05:37:57 Honolulu (same date, 11:37 prior day is not it).
    assert.equal(at(23, 15, 7, 'Asia/Kolkata'), '辰');
    assert.equal(at(23, 15, 8, 'Asia/Kolkata'), '卯');
    // Kiritimati is UTC+14: 17:37 Beijing is 23:37 the same date there.
    assert.equal(at(23, 23, 37, 'Pacific/Kiritimati'), '辰');
    assert.equal(at(23, 23, 38, 'Pacific/Kiritimati'), '卯');
    // Honolulu is UTC-10: 17:37 Beijing on the 23rd is 23:37 on the 22nd.
    assert.equal(at(22, 23, 37, 'Pacific/Honolulu'), '辰');
    assert.equal(at(22, 23, 38, 'Pacific/Honolulu'), '卯');
  });

  it('keeps hour and day on the typed clock across the switch', () => {
    const before = buildDaliurenChart({
      year: 2026,
      month: 10,
      day: 23,
      hour: 23,
      minute: 30,
      timeZone: 'Asia/Tokyo',
    });
    const after = buildDaliurenChart({
      year: 2026,
      month: 10,
      day: 23,
      hour: 23,
      minute: 30,
    });
    // Tokyo 23:30 is 22:30 Beijing (after the switch); the bare clock is 23:30.
    assert.equal(before.yueJiang, '卯');
    assert.equal(after.yueJiang, '卯');
    assert.equal(before.hourZhi, after.hourZhi);
    assert.equal(before.dayGan + before.dayZhi, after.dayGan + after.dayZhi);
    const early = buildDaliurenChart({
      year: 2026,
      month: 10,
      day: 23,
      hour: 18,
      minute: 10,
      timeZone: 'Asia/Tokyo',
    });
    const bare = buildDaliurenChart({
      year: 2026,
      month: 10,
      day: 23,
      hour: 18,
      minute: 10,
    });
    assert.equal(early.yueJiang, '辰');
    assert.equal(bare.yueJiang, '卯');
    assert.equal(early.hourZhi, bare.hourZhi);
    assert.equal(early.dayGan + early.dayZhi, bare.dayGan + bare.dayZhi);
  });

  it('reads no zone as a fixed UTC+8 clock, not Asia/Shanghai history', () => {
    // 1988-06-21 夏至 is 11:56:31 UTC+8; Shanghai kept +09:00 that summer.
    const in1988 = (hour: number, minute: number) =>
      buildDaliurenChart({ year: 1988, month: 6, day: 21, hour, minute })
        .yueJiang;
    assert.equal(in1988(12, 0), '未');
    assert.equal(in1988(11, 55), '申');
  });

  it('treats a zone name it cannot resolve as no zone', () => {
    assert.equal(at(23, 17, 38, 'Mars/Olympus'), '卯');
    assert.equal(at(23, 17, 37, 'Mars/Olympus'), '辰');
  });
});
