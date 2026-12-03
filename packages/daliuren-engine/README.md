# @multifate/daliuren-engine

A deterministic Da Liu Ren (大六壬) engine for Node.js. Give it a moment and it returns the plate: day and hour pillars, the month general (月将), the heaven and earth plates, the twelve heavenly generals (天将) and the noble person's direction, the four lessons (四课), the three transmissions (三传) with the lesson pattern name (课体), and the xun-kong and day marks. Plain JSON.

It calculates. It does not interpret. The same input always gives the same output.

It is the calculation core behind the free [Da Liu Ren calculator on multifate.com](https://multifate.com/tools/daliuren), published separately from the site.

If Da Liu Ren is new to you, these guides explain the parts of the plate this package returns: [the month general](https://multifate.com/guides/daliuren/month-general), [the four lessons](https://multifate.com/guides/daliuren/four-lessons), [the three transmissions](https://multifate.com/guides/daliuren/three-transmissions) and the [Da Liu Ren guide hub](https://multifate.com/guides/daliuren). Agents can read [multifate.com/llms.txt](https://multifate.com/llms.txt) for an overview of the whole project.

## Install

```sh
npm install @multifate/daliuren-engine
```

Node.js 18 or newer. ESM and CommonJS builds and TypeScript types are included.

## Usage

```ts
import { calculateDaliurenChart } from '@multifate/daliuren-engine';

// 10:52 on 2026-02-18 in New York is the same moment as 23:52 in Beijing,
// the minute the sun reaches 330 degrees (雨水) in 2026.
const plate = calculateDaliurenChart({
  dateTime: '2026-02-18 10:52',
  timeZone: 'America/New_York',
});

console.log(plate.dayGan + plate.dayZhi); // 癸亥
console.log(plate.hourZhi);               // 巳
console.log(plate.yueJiang, plate.yueJiangName); // 亥 登明
console.log(plate.lessonPattern);         // 反吟
console.log(plate.transmissions);
// [ { role: '初传', zhi: '巳', general: '贵人' },
//   { role: '中传', zhi: '亥', general: '天空' },
//   { role: '末传', zhi: '巳', general: '贵人' } ]
```

One minute earlier, `10:51`, the month general is still `子` (神后). The general changes at the zhongqi instant, not at midnight.

The result for that plate, trimmed (the real result lists all twelve palaces):

```json
{
  "calculationVersion": "1.0.0",
  "dateTime": "2026-02-18 10:52",
  "timeZone": "America/New_York",
  "lunarText": "丙午年正月初二 巳时",
  "dayGan": "癸", "dayZhi": "亥", "hourZhi": "巳",
  "yueJiang": "亥", "yueJiangName": "登明", "yueJiangSource": "zhongqi",
  "platePattern": "反吟",
  "transmissionMethod": "贼克",
  "palaces": [
    { "earth": "子", "heaven": "午", "general": "腾蛇" },
    { "earth": "丑", "heaven": "未", "general": "朱雀" },
    { "earth": "寅", "heaven": "申", "general": "六合" }
  ],
  "lessons": [
    { "name": "干阳", "lower": "癸", "upper": "未", "relation": "上克下" },
    { "name": "干阴", "lower": "未", "upper": "丑", "relation": "比和" },
    { "name": "支阳", "lower": "亥", "upper": "巳", "relation": "下贼上" },
    { "name": "支阴", "lower": "巳", "upper": "亥", "relation": "上克下" }
  ],
  "noblePalace": "巳", "noblePath": "顺",
  "lessonPattern": "反吟",
  "xunKong": { "xunHead": "甲寅", "emptyBranches": ["子", "丑"], "emptyLessons": ["干阴"], "emptyTransmissions": [] },
  "dayMarks": [
    { "name": "日禄", "branch": "子", "palace": "午", "general": "白虎" },
    { "name": "驿马", "branch": "巳", "palace": "亥", "general": "贵人" }
  ]
}
```

Keys are English. Values keep the original Chinese names, because those are the terms the tradition uses.

### Input

Give exactly one of `dateTime` or `instant`.

| Field | Type | Meaning |
| --- | --- | --- |
| `dateTime` | `'YYYY-MM-DD HH:mm'` (a `T` also works) | The local wall clock of the casting, years 1900 to 2100. Seconds, if given, are ignored. |
| `instant` | ISO 8601 string with `Z` or an offset, or a `Date` | An absolute moment. It is turned into the wall clock of `timeZone` (UTC+8 if `timeZone` is absent) and then used like `dateTime`. |
| `timeZone` | IANA name | Zone of the clock. It only affects the month general. See below. |

Bad input, including an unknown time zone, throws an `Error` that says what is wrong.

### Output

| Field | Meaning |
| --- | --- |
| `calculationVersion` | Version of the calculation rules in this package (`1.0.0`). |
| `dateTime`, `solarText` | The wall clock actually used, `YYYY-MM-DD HH:mm`. |
| `timeZone` | The zone given, or `null` for the fixed UTC+8 rule. |
| `lunarText` | Chinese calendar text with the hour branch. |
| `dayGan`, `dayZhi`, `hourZhi` | Day stem, day branch and hour branch (日干, 日支, 时支). |
| `yueJiang`, `yueJiangName` | Month general as a branch, and its name (for example 亥 and 登明). |
| `yueJiangSource` | `'zhongqi'` normally. `'yuezhi-he'` only if the solar term table has no data for the date; the general is then taken from the month branch's six-harmony partner. |
| `platePattern` | `'伏吟'` when the month general equals the hour branch, `'反吟'` when it is opposite, otherwise `'普通'`. |
| `transmissionMethod` | How the first transmission was chosen: 贼克, 比用, 涉害, 遥克, 昴星, 别责, 八专, 伏吟 or 反吟. |
| `palaces` | The twelve earth seats in branch order 子 to 亥. Each has the heaven plate branch above it and the general (天将) on it. |
| `lessons` | The four lessons (四课): `name` (干阳 干阴 支阳 支阴), `lower`, `upper` and `relation` (下贼上, 上克下, 上生下, 下生上, 比和). |
| `transmissions` | The three transmissions (三传): `role` (初传 中传 末传), `zhi` and the `general` on it. |
| `noblePalace`, `noblePath` | Heaven-plate branch of the noble person (贵人), and the direction the generals run, `'顺'` or `'逆'`. |
| `lessonPattern` | Lesson pattern (课体): 元首 重审 知一 涉害 遥克·蒿矢 遥克·弹射 昴星·虎视 昴星·冬蛇掩目 别责 八专 伏吟 反吟. |
| `xunKong` | The xun head of the day (旬首), its two empty branches, and which lessons and transmissions fall empty. |
| `dayMarks` | 日禄 and 驿马 of the day, each placed on the plate with its general. |

The twelve generals are: 贵人, 腾蛇, 朱雀, 六合, 勾陈, 青龙, 天空, 白虎, 太常, 玄武, 太阴, 天后.

## Rules the engine follows

- **Month general at the zhongqi instant.** The general changes at the exact moment of a zhongqi (中气), not at midnight of its date. Each zhongqi starts one general: 雨水 亥 登明, 春分 戌 河魁, 谷雨 酉 从魁, 小满 申 传送, 夏至 未 小吉, 大暑 午 胜光, 处暑 巳 太乙, 秋分 辰 天罡, 霜降 卯 太冲, 小雪 寅 功曹, 冬至 丑 大吉, 大寒 子 神后. Zhongqi instants come from lunar-javascript's solar term table, which is written in China Standard Time (UTC+8), and are compared with the typed minute (second 0).
- **Time zone.** The typed minute is placed in `timeZone` and converted to the UTC+8 wall clock of the term table, so the comparison is between two absolute instants. With no `timeZone`, the typed digits are read as a fixed UTC+8 clock. It is deliberately fixed UTC+8 and not the Asia/Shanghai zone, because that zone observed daylight saving from 1986 to 1991.
- **Day and hour stay on the typed clock.** The day pillar, hour branch, and lunar text always follow the clock you typed, whatever `timeZone` is. The zone moves only the month general.
- **Zi hour.** The Zi hour is 23:00 to 00:59. Day pillar changes at 00:00: a casting at 23:30 has hour branch 子 and still belongs to that calendar day's pillar, and 00:30 has hour branch 子 on the next day's pillar.
- **Noble person and generals.** The day noble is used for hour branches 卯 辰 巳 午 未 申, the night noble for the others. The generals run forward (顺) when the earth seat under the noble's heaven branch is 亥 子 丑 寅 卯 辰, and backward (逆) otherwise.
- **Four lessons and transmissions.** The day stem is lodged at its seat (干寄宫) for the lessons. The first transmission is chosen in this order: 贼克 (a lesson where the lower overcomes the upper first, then the upper over the lower; several candidates are narrowed by 比用 and then 涉害, which counts each controlling encounter along the earth plate, lodged stems included); if there is none, 伏吟 and 反吟 plates use their own rules, then 八专, 遥克 (蒿矢 before 弹射), 别责 and 昴星.

What it leaves out on purpose: relation-based object categories (类象 and class gods), timing (应期) suggestions and any reading text. The Multifate site has those as interpretation; they are not part of this calculation package.

## Why an engine instead of an LLM

A Da Liu Ren plate depends on exact solar term instants, a day pillar, an hour branch, a twelve-step rotation of the heaven plate, the placement of twelve generals by a direction rule, and a chain of ordered selection rules for the first transmission. A language model writing this from memory tends to get one step slightly wrong, and the result still looks like a plate. An engine runs the same rules the same way every time and can be tested against a reference. Use the engine for the plate. Use a language model for explaining a plate that has already been calculated.

## Correctness

The engine is checked against the original Multifate site engine (engine v13) in the repository's `parity/` tests: 17,484 instants between 1900 and 2100, of which 15,984 sit one minute before, on and one minute after zhongqi boundaries, in twelve time-zone settings including no zone; the output must match field for field. The package's own `test/` suite ports the original unit tests (the nine-method pattern fixtures, shehai counts, the nobleman direction cases and the month-general switching cases). The parity tests are not published and run only where the private site code is present; the unit tests run anywhere.

See the repository `NOTICE.md` and `CHANGELOG.md` for the version mapping.

## Related

- [Da Liu Ren calculator](https://multifate.com/tools/daliuren) on multifate.com
- [@multifate/ziwei-engine](https://www.npmjs.com/package/@multifate/ziwei-engine), the Zi Wei Dou Shu engine
- [@multifate/mcp](https://www.npmjs.com/package/@multifate/mcp), an MCP server that exposes both engines to AI agents

## License

MIT, Copyright (c) 2026 Multifate.

---

# 简体中文

确定性的大六壬排盘引擎(Node.js)。给定一个时刻,返回完整的式盘:日柱、时支、月将、天地盘、十二天将与贵人顺逆、四课、三传及课体名称、旬空和日禄驿马,全部是普通 JSON。

它只计算,不解读。同样的输入永远得到同样的输出。

它是 multifate.com 上免费[大六壬排盘工具](https://multifate.com/tools/daliuren)的计算核心,单独发布。

想了解式盘各部分,可以看这几篇:[月将](https://multifate.com/guides/daliuren/month-general)、[四课](https://multifate.com/guides/daliuren/four-lessons)、[三传](https://multifate.com/guides/daliuren/three-transmissions),以及[大六壬指南总览](https://multifate.com/guides/daliuren)。项目概览见 [multifate.com/llms.txt](https://multifate.com/llms.txt)。

## 安装

```sh
npm install @multifate/daliuren-engine
```

需要 Node.js 18 或更高版本,附带 ESM、CommonJS 两种构建和 TypeScript 类型。

## 用法

```ts
import { calculateDaliurenChart } from '@multifate/daliuren-engine';

// 纽约 2026-02-18 10:52 与北京 23:52 是同一时刻,正是 2026 年雨水交气的那一分钟。
const plate = calculateDaliurenChart({
  dateTime: '2026-02-18 10:52',
  timeZone: 'America/New_York',
});
// plate.yueJiang === '亥',plate.yueJiangName === '登明'
// plate.lessonPattern === '反吟'
```

提前一分钟(`10:51`),月将仍是 `子`(神后)。月将在中气交气的那一刻更换,不是在当天零点。

字段名用英文,取值保留中文原名。字段含义见上面的英文表格,与中文一一对应。

## 规则要点

- **月将按中气交气时刻更换**:雨水亥、春分戌、谷雨酉、小满申、夏至未、大暑午、处暑巳、秋分辰、霜降卯、小雪寅、冬至丑、大寒子。中气时刻取自 lunar-javascript 的节气表(北京标准时间 UTC+8),与输入的那一分钟(秒取 0)比较。
- **时区**:输入的钟点先放进 `timeZone`,再换算成节气表所用的 UTC+8 钟点,所以比较的是两个绝对时刻。不传 `timeZone` 时,输入的数字就按固定 UTC+8 读,有意不用 Asia/Shanghai,因为该时区在 1986 至 1991 年实行过夏令时。
- **日柱、时支始终按输入的钟点**,与 `timeZone` 无关;时区只影响月将。
- **子时**:子时为 23:00 至 00:59,日柱在 00:00 换日。23:30 起盘时支为子,仍属当天日柱;00:30 时支为子,属次日日柱。
- **贵人与天将**:卯辰巳午未申时用昼贵人,其余用夜贵人;贵人落在地盘亥子丑寅卯辰时顺布,否则逆布。
- **有意不包含**:类象、类神、应期等推断,以及任何解读文字。这些属于 multifate.com 的解读部分,不在本计算包内。

## 为什么用引擎而不是让大模型来排

大六壬式盘依赖精确的节气时刻、日柱、时支、天盘十二步轮转、按方向规则布十二天将,以及一串有先后次序的取初传规则。大模型凭记忆写出来,往往在某一步差一点,而结果看上去仍像一张盘。引擎每次按同样的规则计算,也能对照参考实现来测试。式盘交给引擎;大模型适合用来解释已经算好的盘。

## 正确性

本引擎与 Multifate 网站引擎(v13)做了逐字段比对,见仓库的 `parity/` 测试:1900 至 2100 年间 17,484 个时刻,其中 15,984 个落在中气交气前一分钟、当分钟和后一分钟,涵盖 12 种时区设置(含不传时区)。包内 `test/` 移植了原有的单元测试。比对测试需要私有的网站代码,所以不随包发布;单元测试在任何机器上都能跑。

## 许可证

MIT,Copyright (c) 2026 Multifate。
