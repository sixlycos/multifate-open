# @multifate/ziwei-engine

A deterministic Zi Wei Dou Shu (紫微斗数, Purple Star Astrology) chart engine for Node.js. Give it a birth date, a gender and a birth hour. It returns the twelve palaces, the stars in each, star brightness, the four transformations (四化), the life and body palace, the five-element bureau and the decade periods, as plain JSON.

It calculates. It does not interpret. The same input always gives the same output.

It is the calculation core behind the free [Zi Wei Dou Shu calculator on multifate.com](https://multifate.com/tools/ziwei), published separately from the site. Star placement is done by [iztro](https://github.com/SylarLong/iztro); this package adds date, calendar and time handling around it and a flat JSON shape.

New to the twelve palaces? See [the twelve palaces explained](https://multifate.com/guides/ziwei/ziwei-twelve-palaces). Sites and agents can read [multifate.com/llms.txt](https://multifate.com/llms.txt) for an overview of the whole project.

## Install

```sh
npm install @multifate/ziwei-engine
```

Node.js 18 or newer. ESM and CommonJS builds and TypeScript types are included.

## Usage

```ts
import { calculateZiweiChart } from '@multifate/ziwei-engine';

const chart = calculateZiweiChart({
  date: '2000-08-16',
  hourBranch: '寅',
  gender: 'female',
  asOf: '2026-10-22',
});

console.log(chart.chineseDate);        // 庚辰 甲申 丙午 庚寅
console.log(chart.fiveElementsClass);  // 木三局
console.log(chart.lifePalaceBranch);   // 午
console.log(chart.bodyPalaceBranch);   // 戌
console.log(chart.currentDecade);
// { startAge: 23, endAge: 32, palaceName: '夫妻', ganzhi: '庚辰' }
```

Output for that call (shortened to the first palace; the real result has all twelve):

```json
{
  "calculationVersion": "1.0.0",
  "input": {
    "calendar": "solar", "date": "2000-08-16", "leapMonth": false,
    "hourBranch": "寅", "time": null, "gender": "female",
    "timeZone": "Asia/Shanghai", "birthPlace": null
  },
  "solarDate": "2000-08-16",
  "lunarDate": "二〇〇〇年七月十七",
  "chineseDate": "庚辰 甲申 丙午 庚寅",
  "fiveElementsClass": "木三局",
  "lifePalaceBranch": "午",
  "bodyPalaceBranch": "戌",
  "palaces": [
    {
      "name": "财帛", "stem": "戊", "branch": "寅",
      "majorStars": ["武曲", "天相"],
      "majorStarBrightness": { "武曲": "得", "天相": "庙" },
      "minorStars": ["天马"],
      "shaStars": [],
      "transformations": ["权"],
      "decadeAgeRange": [43, 52],
      "isLifePalace": false,
      "isBodyPalace": false,
      "relations": {
        "selfPalace": "财帛", "oppositePalace": "福德",
        "wealthPalace": "官禄", "careerPalace": "命宫",
        "borrowedStars": []
      }
    }
  ],
  "natalTransformations": [
    { "star": "武曲", "transformation": "权", "palace": "财帛", "branch": "寅" },
    { "star": "太阳", "transformation": "禄", "palace": "子女", "branch": "卯" },
    { "star": "太阴", "transformation": "科", "palace": "交友", "branch": "亥" },
    { "star": "天同", "transformation": "忌", "palace": "疾厄", "branch": "丑" }
  ],
  "currentDecade": { "startAge": 23, "endAge": 32, "palaceName": "夫妻", "ganzhi": "庚辰" },
  "asOf": "2026-10-22"
}
```

Keys are English. Values keep the original Chinese names (stars, palaces, stems, branches), because those are the terms the tradition uses and the ones other tools expect.

### Input

| Field | Type | Meaning |
| --- | --- | --- |
| `date` | `'YYYY-MM-DD'` | Birth date, years 1900 to 2100. Gregorian unless `calendar` is `'lunar'`. |
| `gender` | `'male' \| 'female'` | `'男'` and `'女'` are also accepted. |
| `hourBranch` | `'子'..'亥'`, pinyin (`'zi'`..`'hai'`) or `0..11` | The double-hour of birth. Give this or `time`, not both. |
| `time` | `'HH:mm'` | Exact local birth time. The double-hour is derived from it. |
| `calendar` | `'solar' \| 'lunar'` | Default `'solar'`. |
| `leapMonth` | boolean | Lunar input only: the date is in a leap month (闰月). |
| `timeZone` | IANA name | Zone of the birth clock. Default `Asia/Shanghai`. |
| `utcOffset` | `'+09:00'` | Only needed to choose between two repeated local times at a daylight-saving change. |
| `birthPlace` | string | Optional. A city from the built-in list or `"latitude,longitude"`. Turns on true solar time correction. |
| `asOf` | `'YYYY-MM-DD'`, ISO string or `Date` | The moment used for the current decade and the yearly transformations. Default: now. Set it when you need the same output on every run. |

Bad input throws an `Error` with a message that says what is wrong.

### Output

| Field | Meaning |
| --- | --- |
| `calculationVersion` | Version of the calculation rules in this package (`1.0.0`). |
| `input` | The input after normalization. `hourBranch` is the branch as entered, before any true solar time shift. |
| `solarDate` | Gregorian date the chart was cast for. After a true solar time shift it can differ from `input.date`. |
| `lunarDate` | Chinese calendar date text from iztro. |
| `chineseDate` | Four pillars (年柱 月柱 日柱 时柱) as text. |
| `fiveElementsClass` | Five-element bureau (五行局), for example `木三局`. |
| `lifePalaceBranch`, `bodyPalaceBranch` | Earthly branch of the life palace (命宫) and the body palace (身宫). |
| `palaces` | Twelve palaces, in iztro order, which starts at the 寅 seat. See below. |
| `natalTransformations` | The four natal transformations 禄 权 科 忌: the star, the palace it sits in and that palace's branch. |
| `layeredTransformations` | Natal (`scope: 'origin'`), decade (`'decadal'`) and yearly (`'yearly'`) transformations in one list. `scopePalace` is the palace name in that scope's own ring. |
| `currentDecade` | The decade (大限) that contains `asOf`, by nominal age, or `null`. |
| `trueSolarTimeNote` | Text explaining a true solar time shift, or `null`. |
| `asOf` | The day used, `YYYY-MM-DD` (UTC). |

Each entry of `palaces`:

| Field | Meaning |
| --- | --- |
| `name` | Palace name: 命宫 兄弟 夫妻 子女 财帛 疾厄 迁移 交友 官禄 田宅 福德 父母. |
| `stem`, `branch` | Heavenly stem and earthly branch of the seat. |
| `majorStars` | The 14 major stars (主星) in this palace. |
| `majorStarBrightness` | Brightness of each major star: 庙 旺 得 利 平 不 陷. A star with no entry has no brightness. |
| `minorStars` | iztro's minor stars, for example 左辅 右弼 文昌 文曲 天魁 天钺 禄存 天马, without the six sha stars. |
| `shaStars` | The six sha stars (煞星): 擎羊 陀罗 火星 铃星 地空 地劫. |
| `transformations` | Natal transformations whose star is in this palace. |
| `decadeAgeRange` | `[start, end]` nominal age (虚岁) of this palace's decade. |
| `isLifePalace`, `isBodyPalace` | Whether this seat is the life or body palace. |
| `relations` | The palace itself (`selfPalace`), the opposite palace and the two trine palaces (wealth and career seats, 三方四正), plus `borrowedStars`: the opposite palace's major stars when this palace has none. |

Palace names in English: 命宫 Life, 兄弟 Siblings, 夫妻 Spouse, 子女 Children, 财帛 Wealth, 疾厄 Health, 迁移 Travel, 交友 Friends, 官禄 Career, 田宅 Property, 福德 Fortune, 父母 Parents. The engine writes the friends palace as 交友 (the older name 仆役 is normalized to it).

## Rules the engine follows

- **Star placement.** iztro 2.6.0 with `algorithm: 'default'`, `yearDivide: 'normal'` (the year changes at Chinese New Year), `horoscopeDivide: 'normal'`, `ageDivide: 'normal'`. Star placement is iztro's; this package does not change it.
- **Zi hour.** The Zi double-hour is 23:00 to 00:59 and is hour index 0. The engine never uses iztro's separate late-Zi index, so a birth at 23:30 is cast on the date you entered, with the Zi hour. It is not moved to the next day.
- **Leap months.** A lunar date can carry `leapMonth: true`. Lunar input is converted to the Gregorian date first, and a lunar date that does not exist (for example a leap month the year does not have) throws. For a date inside a leap month, iztro's leap-month fix is on (`fixLeap`): the first 15 days of a leap month count with the earlier month and the later days with the following month. Gregorian input needs no flag; the leap month is found from the date.
- **Exact time and the double-hour.** With `time`, the double-hour is `floor(((hour + minute / 60 + 1) mod 24) / 2)`, so 23:00 to 00:59 is 子, 01:00 to 02:59 is 丑, and so on.
- **True solar time.** Only when `birthPlace` resolves to a longitude. The correction is `(longitude - standard meridian of the birth zone at that date) * 4` minutes plus an equation-of-time approximation, rounded to the minute. It can change the double-hour and can move the date a day back or forward; `solarDate` shows the result and `trueSolarTimeNote` explains it. Built-in cities: 北京 上海 广州 深圳 杭州 南京 成都 重庆 武汉 西安 天津 苏州 郑州 长沙 沈阳 青岛 大连 济南 厦门 福州 合肥 昆明 贵阳 南宁 海口 三亚 哈尔滨 长春 石家庄 太原 呼和浩特 兰州 西宁 银川 乌鲁木齐 拉萨 南昌 宁波 无锡 温州 珠海 佛山. Anything else, such as `"35.68,139.69"`, needs coordinates. An unknown place name is ignored, with no correction.
- **Decade and age.** The decade is picked by nominal age (虚岁): the Chinese calendar year of `asOf` minus the birth Chinese calendar year, plus one.
- **Time zone.** `timeZone` only matters for the true solar time offset and for validating the clock; the typed clock is used as the birth clock.

What it leaves out on purpose: pattern names (格局), star keyword summaries and any reading text. The Multifate site has those as interpretation; they are not part of this calculation package.

## Why an engine instead of an LLM

A language model that is asked for a Zi Wei chart has to do calendar conversion, leap-month handling, the bureau lookup and the placement of dozens of stars from memory. These steps are tables and arithmetic, and a small slip in any one of them moves the whole chart. An engine does the same steps the same way each time, returns the same answer for the same input, and can be tested against a reference. Use the engine for the chart. Use a language model for what it is good at, such as explaining a chart you have already calculated.

## Correctness

The engine is checked against the original Multifate site engine (engine v13) in the repository's `parity/` tests: 2,748 charts across 1930 to 2030, with every double-hour, both genders, lunar input (444 of them in leap months), exact times, several time zones and birthplaces (175 with a true solar time shift). Output must match field for field. Those tests are not published; they run only where the private site code is present. The unit tests in `test/` run anywhere.

See the repository `NOTICE.md` and `CHANGELOG.md` for the version mapping.

## Related

- [Zi Wei Dou Shu calculator](https://multifate.com/tools/ziwei) on multifate.com
- [@multifate/daliuren-engine](https://www.npmjs.com/package/@multifate/daliuren-engine), the Da Liu Ren engine
- [@multifate/mcp](https://www.npmjs.com/package/@multifate/mcp), an MCP server that exposes both engines to AI agents

## License

MIT, Copyright (c) 2026 Multifate.

---

# 简体中文

确定性的紫微斗数排盘引擎(Node.js)。输入出生日期、性别和出生时辰,返回十二宫、各宫星曜、星曜亮度、四化、命宫与身宫、五行局和大限,全部是普通 JSON。

它只计算,不解读。同样的输入永远得到同样的输出。

它是 multifate.com 上免费[紫微斗数排盘工具](https://multifate.com/tools/ziwei)的计算核心,单独发布。星曜安放由 [iztro](https://github.com/SylarLong/iztro) 完成;本包负责日期、历法、时间的处理,以及统一的 JSON 结构。

想先了解十二宫,可以看[十二宫说明](https://multifate.com/guides/ziwei/ziwei-twelve-palaces)。项目概览见 [multifate.com/llms.txt](https://multifate.com/llms.txt)。

## 安装

```sh
npm install @multifate/ziwei-engine
```

需要 Node.js 18 或更高版本,附带 ESM、CommonJS 两种构建和 TypeScript 类型。

## 用法

```ts
import { calculateZiweiChart } from '@multifate/ziwei-engine';

const chart = calculateZiweiChart({
  date: '2000-08-16',
  hourBranch: '寅',
  gender: 'female',
  asOf: '2026-10-22',
});
// chart.chineseDate === '庚辰 甲申 丙午 庚寅'
// chart.fiveElementsClass === '木三局'
// chart.lifePalaceBranch === '午',chart.bodyPalaceBranch === '戌'
```

字段名用英文,取值保留中文原名(星名、宫名、天干、地支)。字段含义见上面的英文表格,与中文一一对应。

## 规则要点

- **星曜安放**:iztro 2.6.0,年界为正月初一(`yearDivide: 'normal'`)。星曜位置以 iztro 为准,本包不改。
- **子时**:子时为 23:00 至 00:59,序号 0。引擎不使用 iztro 的"晚子时"序号,所以 23:30 出生按你输入的日期、子时起盘,不会顺延到次日。
- **闰月**:农历输入可加 `leapMonth: true`。农历日期先换算成公历,不存在的农历日期(例如该年没有的闰月)会直接报错。闰月内的日期使用 iztro 的闰月调整:闰月前 15 天按上月,之后按下月。公历输入不需要标记,闰月由日期自动判断。
- **精确时间**:传 `time` 时,23:00 至 00:59 为子时,01:00 至 02:59 为丑时,依此类推。
- **真太阳时**:只有 `birthPlace` 能解析出经度时才修正,可能改变时辰,也可能把日期前移或后移一天;`solarDate` 给出结果,`trueSolarTimeNote` 说明原因。内置城市列表见上文,其他地点请用 `"纬度,经度"`;不认识的地名会被忽略,不做修正。
- **大限**:按虚岁取大限,即 `asOf` 的农历年减出生农历年再加一。
- **有意不包含**:格局名称、星曜关键词摘要和任何解读文字。这些属于 multifate.com 的解读部分,不在本计算包内。

## 为什么用引擎而不是让大模型来排

排紫微盘要做历法换算、闰月处理、五行局查表,还要安放几十颗星,这些都是查表和算术,任何一步出一点小错,整张盘就全错了。引擎每次按同样的步骤算,同样的输入得到同样的结果,也能对照参考实现来测试。排盘交给引擎;大模型适合用来解释已经算好的盘。

## 正确性

本引擎与 Multifate 网站引擎(v13)做了逐字段比对,见仓库的 `parity/` 测试:覆盖 1930 至 2030 年共 2,748 张盘,含十二个时辰、男女、农历输入(其中 444 张在闰月)、精确时间、多个时区和出生地(其中 175 张发生真太阳时偏移)。这些测试需要私有的网站代码,所以不随包发布;`test/` 里的单元测试在任何机器上都能跑。

## 许可证

MIT,Copyright (c) 2026 Multifate。
