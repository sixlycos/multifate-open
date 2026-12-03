# @multifate/mcp

An [MCP](https://modelcontextprotocol.io) server that lets AI agents cast Zi Wei Dou Shu (紫微斗数) and Da Liu Ren (大六壬) charts with deterministic engines, instead of computing them from memory.

It exposes two tools over stdio:

| Tool | What it does |
| --- | --- |
| `ziwei_chart` | Casts a Zi Wei Dou Shu natal chart from a birth date, gender and birth hour or time: twelve palaces with stars and brightness, the four transformations, life and body palace, five-element bureau and the current decade. |
| `daliuren_chart` | Casts a Da Liu Ren plate for a moment: day and hour pillars, the month general at the zhongqi instant, heaven and earth plates, twelve generals, four lessons, three transmissions and the lesson pattern. |

Both return JSON text. They calculate only and give no interpretation, so the agent decides how to explain the result. The tool descriptions tell agents to call the tool instead of working a chart out from memory.

The engines are [`@multifate/ziwei-engine`](../ziwei-engine) and [`@multifate/daliuren-engine`](../daliuren-engine). The same engines power the free calculators at [multifate.com/tools/ziwei](https://multifate.com/tools/ziwei) and [multifate.com/tools/daliuren](https://multifate.com/tools/daliuren). For background, see [the twelve palaces](https://multifate.com/guides/ziwei/ziwei-twelve-palaces), [the Da Liu Ren guides](https://multifate.com/guides/daliuren) and [multifate.com/llms.txt](https://multifate.com/llms.txt).

## Option 1: Hosted Remote MCP Server (Zero Install)

Multifate hosts a free, stateless, no-auth Streamable HTTP MCP endpoint registered on the official MCP Registry as `com.multifate/mcp`:

- **Endpoint**: `https://multifate.com/mcp`
- **Server card**: `https://multifate.com/.well-known/mcp/server-card.json`

### Claude Code (Remote HTTP)

```sh
claude mcp add --transport http multifate https://multifate.com/mcp
```

### Cursor / Windsurf / Remote MCP Clients

```json
{
  "mcpServers": {
    "multifate": {
      "url": "https://multifate.com/mcp"
    }
  }
}
```

## Option 2: Run Local stdio Server From Source

Requires Node.js 18 or newer:

```sh
git clone https://github.com/sixlycos/multifate-open.git
cd multifate-open
npm install
npm run build
```

Then point your stdio MCP client to the built binary:

```json
{
  "mcpServers": {
    "multifate": {
      "command": "node",
      "args": ["/path/to/multifate-open/packages/mcp/dist/bin.js"]
    }
  }
}
```

## Tools

### `ziwei_chart`

| Argument | Required | Meaning |
| --- | --- | --- |
| `date` | yes | Birth date `YYYY-MM-DD`, years 1900 to 2100. Gregorian unless `calendar` is `lunar`. |
| `gender` | yes | `male` or `female`. |
| `hourBranch` | one of these two | Double-hour: `子`..`亥`, pinyin `zi`..`hai`, or index `0`..`11`. |
| `time` | one of these two | Exact local time `HH:mm`. |
| `calendar` | no | `solar` (default) or `lunar`. |
| `leapMonth` | no | Lunar input only: the date is in a leap month. |
| `timeZone` | no | IANA zone of the birth clock. Default `Asia/Shanghai`. |
| `birthPlace` | no | City from the built-in Chinese list, or `"latitude,longitude"`, for true solar time. |
| `asOf` | no | `YYYY-MM-DD` for the current decade and yearly transformations. Default today (UTC); set it for repeatable results. |

### `daliuren_chart`

| Argument | Required | Meaning |
| --- | --- | --- |
| `dateTime` | one of these two | Local wall clock `YYYY-MM-DD HH:mm`, years 1900 to 2100. |
| `instant` | one of these two | Absolute moment, ISO 8601 with `Z` or an offset. |
| `timeZone` | no | IANA zone of the clock. It moves only the month general; without it the clock is read as fixed UTC+8. |

Errors, such as an impossible date, come back as a tool error with a plain message, so an agent can correct the call.

### Example call and result

Asking for the plate at 10:52 on 2026-02-18 in New York:

```json
{ "name": "daliuren_chart", "arguments": { "dateTime": "2026-02-18 10:52", "timeZone": "America/New_York" } }
```

The text result starts like this (the full plate follows):

```json
{
  "calculationVersion": "1.0.0",
  "dateTime": "2026-02-18 10:52",
  "timeZone": "America/New_York",
  "lunarText": "丙午年正月初二 巳时",
  "dayGan": "癸",
  "dayZhi": "亥",
  "hourZhi": "巳",
  "yueJiang": "亥",
  "yueJiangName": "登明",
  "yueJiangSource": "zhongqi",
  "platePattern": "反吟"
}
```

Field meanings and rules are in the engine READMEs: [Zi Wei](../ziwei-engine/README.md) and [Da Liu Ren](../daliuren-engine/README.md).

## Why an engine instead of an LLM

Both systems are tables and arithmetic: calendar conversion, solar term instants, leap months, rotating a plate, placing dozens of stars. A language model doing them from memory can be one step off and still produce something that looks right. A tool call returns the same answer for the same input every time and can be tested. Let the engine calculate, and let the model explain.

## Registry metadata

`server.json` (official MCP registry format, name `com.multifate/mcp`, remote endpoint `https://multifate.com/mcp`) is in `packages/mcp/server.json`. The live static server card is published at `https://multifate.com/.well-known/mcp/server-card.json`.

## License

MIT, Copyright (c) 2026 Multifate.

---

# 简体中文

一个 [MCP](https://modelcontextprotocol.io) 服务，让 AI 智能体用确定性引擎排紫微斗数和大六壬，而不是凭记忆推算。

通过远程 Streamable HTTP（`https://multifate.com/mcp`）或本地 stdio 提供两个工具：

| 工具 | 作用 |
| --- | --- |
| `ziwei_chart` | 按出生日期、性别和时辰（或精确时间）排紫微斗数命盘：十二宫、星曜与亮度、四化、命宫身宫、五行局和当前大限。 |
| `daliuren_chart` | 为某一时刻排大六壬式盘：日柱、时支、按中气交气时刻取的月将、天地盘、十二天将、四课、三传和课体。 |

两个工具都返回 JSON 文本，只计算、不解读，怎么解释由智能体决定。底层引擎是 [`@multifate/ziwei-engine`](../ziwei-engine) 和 [`@multifate/daliuren-engine`](../daliuren-engine)，与 multifate.com 免费的 [紫微排盘](https://multifate.com/tools/ziwei) 和 [大六壬排盘](https://multifate.com/tools/daliuren) 为同一套实现。

## 接入方式

- **方式一（免安装直连远程 MCP）**：`claude mcp add --transport http multifate https://multifate.com/mcp`（无需 API Key，无状态）。
- **方式二（本地源码构建 stdio）**：克隆本仓库后运行 `npm install && npm run build`，在客户端配置 `node /path/to/multifate-open/packages/mcp/dist/bin.js`。

## 为什么用引擎而不是让大模型来排

两种术数都是查表和算术:历法换算、节气时刻、闰月、转盘、安星。大模型凭记忆做,可能错一步,结果看上去却仍然像样。工具调用对同样的输入每次返回同样的答案,也能被测试。排盘交给引擎,解释交给模型。

## 许可证

MIT,Copyright (c) 2026 Multifate。
