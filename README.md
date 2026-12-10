# Multifate Open

Open-source calculation engines for Zi Wei Dou Shu (紫微斗数) and Da Liu Ren (大六壬), plus an MCP server that lets AI agents call them instead of guessing charts from memory. By [Multifate](https://multifate.com).

These packages calculate only. They do not interpret. The same input always returns the same output, so an agent or app can call deterministic calendrical code first and let a language model explain the result.

## Hosted Remote MCP Server (Zero Install)

Multifate hosts a free, stateless, no-auth Streamable HTTP MCP endpoint backed by these engines and listed in the official MCP Registry as `com.multifate/mcp`:

- **Endpoint**: `https://multifate.com/mcp` (POST-only Streamable HTTP, no API key, no cookies, zero request-body logging)
- **Server Card**: `https://multifate.com/.well-known/mcp/server-card.json`
- **Tools**: `bazi_chart` (hosted remote, with solar-term & longitude True Solar Time), `ziwei_chart`, and `daliuren_chart`

### Claude Code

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

## Agent Skill (`SKILL.md`)

This repository ships an agent skill manifest at [`skills/multifate-astrology/SKILL.md`](skills/multifate-astrology/SKILL.md) (compatible with Claude Code, OpenClaw, Cursor, and SkillsMP) plus root [`.mcp.json`](.mcp.json) so AI agents automatically route Zi Wei Dou Shu and Da Liu Ren requests to deterministic calculation tools instead of guessing from memory.

## Packages in This Repository

| Package | What it is |
| --- | --- |
| [`@multifate/ziwei-engine`](packages/ziwei-engine) | Zi Wei Dou Shu chart: twelve palaces, stars, brightness, four transformations, life and body palace, decade periods. |
| [`@multifate/daliuren-engine`](packages/daliuren-engine) | Da Liu Ren plate: month general at the zhongqi instant, heaven and earth plates, twelve generals, four lessons, three transmissions, lesson pattern. |
| [`@multifate/mcp`](packages/mcp) | Local stdio MCP server exposing `ziwei_chart` and `daliuren_chart` from source. |

The engines are the calculation core of the free web calculators at [multifate.com/tools/ziwei](https://multifate.com/tools/ziwei) and [multifate.com/tools/daliuren](https://multifate.com/tools/daliuren). To learn the terms, see [the twelve palaces](https://multifate.com/guides/ziwei/ziwei-twelve-palaces) and the [Da Liu Ren guides](https://multifate.com/guides/daliuren). Agents can read [multifate.com/llms.txt](https://multifate.com/llms.txt) for a project overview.

## Run Locally From Source

Requires Node.js 18 or newer:

```sh
git clone https://github.com/sixlycos/multifate-open.git
cd multifate-open
npm install
npm run build
npm test
npm run typecheck
```

After building, run the local stdio MCP server with:

```sh
node packages/mcp/dist/bin.js
```

More client configuration examples and full tool argument schemas are in [`packages/mcp/README.md`](packages/mcp/README.md).

## Why an Engine Instead of an LLM

Both systems are calendar conversion, table lookup, and rule-ordered selection. A language model doing that from memory can be one step off around solar-term cutoffs or lunar leap months and still produce an answer that looks like a chart. A deterministic engine follows the same rules each time, returns the same output for the same input, and can be verified against reference grids.

## Correctness

Both engines are checked field by field against the Multifate site engine (v13) with large deterministic grids; see `parity/` in each engine package (skipped automatically when `MULTIFATE_SITE_ROOT` is not set). Each package also ships standalone unit tests that run anywhere. Versions and dependency notices are in [NOTICE.md](NOTICE.md); changes are in [CHANGELOG.md](CHANGELOG.md).

## License

MIT, Copyright (c) 2026 Multifate. See [LICENSE](LICENSE).

---

# 简体中文

紫微斗数和大六壬的开源排盘引擎，以及让 AI 智能体直接调用它们的 MCP 服务。由 [Multifate](https://multifate.com) 发布。

这些包只计算、不解读。同样的输入永远得到同样的输出，方便智能体或应用先用确定性历法代码锁定原盘，再由大模型负责解释。

## 托管远程 MCP 服务（免安装直连）

Multifate 提供免费、无状态、免鉴权的远程 Streamable HTTP MCP 接口，已在官方 MCP Registry 注册为 `com.multifate/mcp`：

- **接口地址**：`https://multifate.com/mcp`（仅支持 POST Streamable HTTP，无需 API Key，不记录请求体）
- **服务描述卡**：`https://multifate.com/.well-known/mcp/server-card.json`
- **提供工具**：`ziwei_chart`（紫微斗数排盘）与 `daliuren_chart`（大六壬起课式盘）

```sh
claude mcp add --transport http multifate https://multifate.com/mcp
```

## 智能体技能包（`SKILL.md`）

本仓库内置了标准智能体技能说明 [`skills/multifate-astrology/SKILL.md`](skills/multifate-astrology/SKILL.md)（兼容 Claude Code、OpenClaw、Cursor 与 SkillsMP）及根目录 [`.mcp.json`](.mcp.json)，引导 AI 智能体在遇到紫微斗数和大六壬需求时优先调用确定性算盘接口，避免凭记忆算错盘。

## 仓库包含的包

| 包 | 说明 |
| --- | --- |
| [`@multifate/ziwei-engine`](packages/ziwei-engine) | 紫微斗数命盘：十二宫、星曜、亮度、四化、命宫身宫、大限。 |
| [`@multifate/daliuren-engine`](packages/daliuren-engine) | 大六壬式盘：按中气交气时刻取月将，天地盘、十二天将、四课、三传、课体。 |
| [`@multifate/mcp`](packages/mcp) | 本地 stdio MCP 服务源码，提供 `ziwei_chart` 和 `daliuren_chart` 两个工具。 |

引擎与 [multifate.com 免费紫微排盘](https://multifate.com/tools/ziwei) 和 [免费大六壬排盘](https://multifate.com/tools/daliuren) 为同一套计算核心。术语说明见 [紫微十二宫指南](https://multifate.com/guides/ziwei/ziwei-twelve-palaces) 与 [大六壬指南](https://multifate.com/guides/daliuren)，项目概览见 [multifate.com/llms.txt](https://multifate.com/llms.txt)。

## 本地从源码构建运行

需要 Node.js 18 或更高版本：

```sh
git clone https://github.com/sixlycos/multifate-open.git
cd multifate-open
npm install
npm run build
npm test
node packages/mcp/dist/bin.js
```

## 许可证

MIT，Copyright (c) 2026 Multifate，见 [LICENSE](LICENSE)。
