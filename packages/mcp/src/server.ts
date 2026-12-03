import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { calculateDaliurenChart } from '@multifate/daliuren-engine';
import { calculateZiweiChart } from '@multifate/ziwei-engine';
import { z } from 'zod';

export const SERVER_NAME = 'multifate-mcp';
export const SERVER_VERSION = '1.0.0';

const ziweiShape = {
  date: z
    .string()
    .regex(/^\d{4}-\d{1,2}-\d{1,2}$/, 'Use YYYY-MM-DD')
    .describe(
      'Birth date, YYYY-MM-DD, years 1900 to 2100. Gregorian unless calendar is "lunar".'
    ),
  gender: z.enum(['male', 'female']).describe('Gender used by the chart: male or female.'),
  calendar: z
    .enum(['solar', 'lunar'])
    .optional()
    .describe('Calendar of "date". Default "solar".'),
  leapMonth: z
    .boolean()
    .optional()
    .describe('Lunar input only: true when the date is in a leap month (闰月).'),
  hourBranch: z
    .union([z.string(), z.number().int().min(0).max(11)])
    .optional()
    .describe(
      'Double-hour of birth: a branch character 子 丑 寅 卯 辰 巳 午 未 申 酉 戌 亥, its pinyin (zi, chou, ...), or an index 0 to 11 (0 = 子, 23:00-00:59). Give either hourBranch or time.'
    ),
  time: z
    .string()
    .regex(/^\d{1,2}:\d{2}$/, 'Use HH:mm')
    .optional()
    .describe('Exact local birth time HH:mm (24-hour). Give either time or hourBranch.'),
  timeZone: z
    .string()
    .optional()
    .describe('IANA time zone of the birth clock. Default Asia/Shanghai.'),
  birthPlace: z
    .string()
    .optional()
    .describe(
      'Optional birthplace for true solar time: a Chinese city name from the built-in list or "latitude,longitude". It can move the double-hour or the day.'
    ),
  asOf: z
    .string()
    .optional()
    .describe(
      'Date YYYY-MM-DD used to find the current decade and yearly transformations. Default today (UTC). Set it for reproducible results.'
    ),
};

const daliurenShape = {
  dateTime: z
    .string()
    .optional()
    .describe(
      'Local wall clock of the casting, "YYYY-MM-DD HH:mm" (24-hour), years 1900 to 2100. Day and hour pillars follow this clock. Give either dateTime or instant.'
    ),
  instant: z
    .string()
    .optional()
    .describe(
      'Absolute moment as ISO 8601 with Z or an offset, e.g. 2026-02-18T15:52:00Z. It is converted to the wall clock of timeZone (UTC+8 when timeZone is absent). Give either instant or dateTime.'
    ),
  timeZone: z
    .string()
    .optional()
    .describe(
      'IANA time zone of the clock, e.g. America/New_York. It only affects the month general (月将), which switches at the zhongqi instant. Without it the clock is read as fixed UTC+8.'
    ),
};

function ok(result: unknown) {
  return { content: [{ type: 'text' as const, text: JSON.stringify(result, null, 2) }] };
}

function fail(error: unknown) {
  const message = error instanceof Error ? error.message : String(error);
  return { isError: true, content: [{ type: 'text' as const, text: message }] };
}

export function createServer(): McpServer {
  const server = new McpServer({ name: SERVER_NAME, version: SERVER_VERSION });

  server.registerTool(
    'ziwei_chart',
    {
      title: 'Zi Wei Dou Shu chart',
      description:
        'Cast a Zi Wei Dou Shu (紫微斗数, Purple Star Astrology) natal chart with a deterministic engine. ' +
        'Call this tool instead of computing a chart from memory: palace placement, star positions, brightness and the four transformations are easy to get wrong without a calculation. ' +
        'Returns JSON: twelve palaces (name, stem, branch, major, minor and sha stars, brightness, transformations, decade age range, three-and-four relations), life and body palace, five-element bureau, four pillars, natal and layered transformations, and the current decade. ' +
        'Needs a birth date, gender, and either a double-hour (hourBranch) or an exact time. Calculation only; it gives no interpretation.',
      inputSchema: ziweiShape,
      annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
    },
    async (args) => {
      try {
        return ok(calculateZiweiChart(args));
      } catch (error) {
        return fail(error);
      }
    }
  );

  server.registerTool(
    'daliuren_chart',
    {
      title: 'Da Liu Ren chart',
      description:
        'Cast a Da Liu Ren (大六壬) plate for a moment with a deterministic engine. ' +
        'Call this tool instead of computing a plate from memory: the month general (月将) changes at the zhongqi instant, and the heaven plate, twelve generals, four lessons (四课), three transmissions (三传) and lesson pattern (课体) depend on it. ' +
        'Returns JSON: day and hour ganzhi, month general and name, heaven and earth plates with generals, noble person direction, four lessons, three transmissions, lesson pattern, plate type (伏吟 or 反吟), xun-kong and day marks. ' +
        'Give a local date-time (dateTime) or an absolute instant, and the time zone when the clock is not UTC+8. Calculation only; it gives no interpretation.',
      inputSchema: daliurenShape,
      annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
    },
    async (args) => {
      try {
        return ok(calculateDaliurenChart(args));
      } catch (error) {
        return fail(error);
      }
    }
  );

  return server;
}
