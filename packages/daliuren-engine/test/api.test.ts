import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  CALCULATION_VERSION,
  calculateDaliurenChart,
  MATCHES_SITE_ENGINE,
} from '../src/index';

describe('calculateDaliurenChart', () => {
  it('reports versions', () => {
    assert.equal(CALCULATION_VERSION, '1.0.0');
    assert.equal(MATCHES_SITE_ENGINE, 'v13');
    assert.equal(
      calculateDaliurenChart({ dateTime: '2026-03-21 12:00' })
        .calculationVersion,
      '1.0.0'
    );
  });

  it('computes the documented vernal equinox plate', () => {
    const chart = calculateDaliurenChart({ dateTime: '2026-03-21T12:00' });
    assert.equal(chart.dayGan + chart.dayZhi, '甲午');
    assert.equal(chart.hourZhi, '午');
    assert.equal(chart.yueJiang, '戌');
    assert.equal(chart.yueJiangName, '河魁');
    assert.equal(chart.timeZone, null);
    assert.deepEqual(
      chart.transmissions.map((t) => t.zhi),
      ['寅', '午', '戌']
    );
    assert.equal(chart.lessonPattern, '元首');
    assert.equal(chart.palaces.length, 12);
    assert.equal(chart.lessons.length, 4);
    assert.equal('type' in chart, false);
    assert.equal('classGods' in chart, false);
    assert.equal('timing' in chart, false);
  });

  it('switches the month general at the 2026 雨水 minute, 02-18 23:52 UTC+8', () => {
    const before = calculateDaliurenChart({ dateTime: '2026-02-18 23:51' });
    const after = calculateDaliurenChart({ dateTime: '2026-02-18 23:52' });
    assert.notEqual(before.yueJiang, after.yueJiang);
    assert.equal(after.yueJiang, '亥');
    assert.equal(after.yueJiangName, '登明');
  });

  it('places the typed minute in the given zone before comparing', () => {
    // 2026-02-18 23:52 in Beijing is 10:52 in New York the same day.
    const ny = (time: string) =>
      calculateDaliurenChart({
        dateTime: `2026-02-18 ${time}`,
        timeZone: 'America/New_York',
      });
    assert.equal(ny('10:51').yueJiang, '子');
    assert.equal(ny('10:52').yueJiang, '亥');
    assert.equal(ny('10:52').timeZone, 'America/New_York');
    // Without a zone the same digits are a UTC+8 clock, so the general differs.
    assert.equal(
      calculateDaliurenChart({ dateTime: '2026-02-18 10:52' }).yueJiang,
      '子'
    );
  });

  it('keeps day and hour pillars on the typed clock whatever the zone', () => {
    const a = calculateDaliurenChart({ dateTime: '2026-06-01 09:30' });
    const b = calculateDaliurenChart({
      dateTime: '2026-06-01 09:30',
      timeZone: 'Pacific/Auckland',
    });
    assert.equal(a.dayGan + a.dayZhi, b.dayGan + b.dayZhi);
    assert.equal(a.hourZhi, b.hourZhi);
  });

  it('turns an instant into the wall clock of the zone (UTC+8 when absent)', () => {
    const viaInstant = calculateDaliurenChart({
      instant: '2026-02-18T15:52:00Z',
    });
    assert.equal(viaInstant.dateTime, '2026-02-18 23:52');
    assert.deepEqual(
      viaInstant,
      calculateDaliurenChart({ dateTime: '2026-02-18 23:52' })
    );
    const ny = calculateDaliurenChart({
      instant: new Date('2026-02-18T15:52:00Z'),
      timeZone: 'America/New_York',
    });
    assert.equal(ny.dateTime, '2026-02-18 10:52');
    assert.equal(ny.yueJiang, '亥');
  });

  it('rejects bad input with clear messages', () => {
    assert.throws(() => calculateDaliurenChart({}), /exactly one/);
    assert.throws(
      () =>
        calculateDaliurenChart({
          dateTime: '2026-01-01 00:00',
          instant: '2026-01-01T00:00:00Z',
        }),
      /exactly one/
    );
    assert.throws(
      () => calculateDaliurenChart({ dateTime: '2026-02-30 10:00' }),
      /real calendar date/
    );
    assert.throws(
      () => calculateDaliurenChart({ dateTime: '2026/01/01 10:00' }),
      /dateTime must look like/
    );
    assert.throws(
      () => calculateDaliurenChart({ dateTime: '2026-01-01 24:00' }),
      /out of range/
    );
    assert.throws(
      () => calculateDaliurenChart({ dateTime: '1800-01-01 10:00' }),
      /between 1900 and 2100/
    );
    assert.throws(
      () =>
        calculateDaliurenChart({
          dateTime: '2026-01-01 10:00',
          timeZone: 'Mars/Olympus',
        }),
      /Unknown time zone/
    );
    assert.throws(
      () => calculateDaliurenChart({ instant: 'yesterday' }),
      /instant must be/
    );
  });

  it('is deterministic', () => {
    const input = { dateTime: '2031-07-04 18:45', timeZone: 'Europe/Paris' };
    assert.deepEqual(
      calculateDaliurenChart(input),
      calculateDaliurenChart(input)
    );
  });
});
