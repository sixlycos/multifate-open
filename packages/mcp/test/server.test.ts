import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { InMemoryTransport } from '@modelcontextprotocol/sdk/inMemory.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';

import { createServer } from '../src/server';

async function connect() {
  const [clientSide, serverSide] = InMemoryTransport.createLinkedPair();
  const server = createServer();
  await server.connect(serverSide);
  const client = new Client({ name: 'test', version: '0.0.0' });
  await client.connect(clientSide);
  return client;
}

function textOf(result: any): string {
  return result.content[0].text as string;
}

describe('multifate MCP server (in memory)', () => {
  it('lists both tools with descriptions that point agents to the tool', async () => {
    const client = await connect();
    const { tools } = await client.listTools();
    assert.deepEqual(tools.map((t) => t.name).sort(), ['daliuren_chart', 'ziwei_chart']);
    for (const tool of tools) {
      assert.match(tool.description ?? '', /instead of computing/);
      assert.equal(tool.inputSchema.type, 'object');
    }
    const ziwei = tools.find((t) => t.name === 'ziwei_chart')!;
    assert.deepEqual((ziwei.inputSchema as any).required.sort(), ['date', 'gender']);
    await client.close();
  });

  it('casts a Zi Wei chart as JSON text', async () => {
    const client = await connect();
    const result = await client.callTool({
      name: 'ziwei_chart',
      arguments: { date: '2000-08-16', hourBranch: '寅', gender: 'female', asOf: '2026-10-22' },
    });
    assert.notEqual(result.isError, true);
    const chart = JSON.parse(textOf(result));
    assert.equal(chart.chineseDate, '庚辰 甲申 丙午 庚寅');
    assert.equal(chart.palaces.length, 12);
    await client.close();
  });

  it('casts a Da Liu Ren plate as JSON text', async () => {
    const client = await connect();
    const result = await client.callTool({
      name: 'daliuren_chart',
      arguments: { dateTime: '2026-02-18 10:52', timeZone: 'America/New_York' },
    });
    const chart = JSON.parse(textOf(result));
    assert.equal(chart.yueJiang, '亥');
    assert.equal(chart.transmissions.length, 3);
    await client.close();
  });

  it('reports engine errors as tool errors, not crashes', async () => {
    const client = await connect();
    const result = await client.callTool({
      name: 'daliuren_chart',
      arguments: {},
    });
    assert.equal(result.isError, true);
    assert.match(textOf(result), /exactly one/);
    const bad = await client.callTool({
      name: 'ziwei_chart',
      arguments: { date: '2000-02-30', hourBranch: '子', gender: 'male' },
    });
    assert.equal(bad.isError, true);
    await client.close();
  });
});

const bin = fileURLToPath(new URL('../dist/bin.js', import.meta.url));
describe('multifate-mcp over stdio', { skip: !existsSync(bin) }, () => {
  it('spawns the built bin and answers both tools', async () => {
    const transport = new StdioClientTransport({ command: process.execPath, args: [bin] });
    const client = new Client({ name: 'test', version: '0.0.0' });
    await client.connect(transport);
    const { tools } = await client.listTools();
    assert.equal(tools.length, 2);
    const a = await client.callTool({
      name: 'daliuren_chart',
      arguments: { dateTime: '2026-03-21 12:00' },
    });
    assert.equal(JSON.parse(textOf(a)).dayGan, '甲');
    await client.close();
  });
});
