// Runs the MCP handler on the fictional fixture, in process and with no network.

import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { validateQuestion } from '@tensorpass/aiconnect/guards';
import { guards } from '../src/chatPolicy.ts';
import { createMcpHandler, MAX_RESULT_CHARS } from '../src/mcpServer.ts';
import { parsePortfolio } from '../src/projects.ts';

const portfolio = parsePortfolio(await readFile(new URL('fixtures/projects.md', import.meta.url), 'utf8'));
const URL_ = 'http://site.test/api/mcp';
const headers = { 'content-type': 'application/json', accept: 'application/json, text/event-stream' };
const post = (body: string, extra = {}) => new Request(URL_, { method: 'POST', headers: { ...headers, ...extra }, body });

async function rpc(method: string, params: object, handler = createMcpHandler(portfolio)) {
  const response = await handler(post(JSON.stringify({ jsonrpc: '2.0', id: 1, method, params })));
  const text = await response.text();
  return JSON.parse(text.split('\n').find((line) => line.startsWith('data: {'))!.slice(6));
}
const call = async (name: string, args: object = {}) => (await rpc('tools/call', { name, arguments: args })).result;

test('lists three tools, all read-only with closed schemas', async () => {
  const { tools } = (await rpc('tools/list', {})).result;
  assert.deepEqual(tools.map((tool: { name: string }) => tool.name), ['list_projects', 'get_project', 'search_projects']);
  for (const tool of tools) {
    assert.equal(tool.annotations.readOnlyHint, true);
    assert.equal(tool.inputSchema.additionalProperties, false);
  }
});

test('still answers a client of the 2025 revision', async () => {
  const { result } = await rpc('initialize', {
    protocolVersion: '2025-11-25', capabilities: {}, clientInfo: { name: 'test', version: '1' },
  });
  assert.equal(result.protocolVersion, '2025-11-25');
});

test('lists finished projects and never an unfinished one', async () => {
  const result = await call('list_projects');
  assert.deepEqual(result.structuredContent.projects.map((p: { id: string }) => p.id), ['tide-table', 'seed-swap']);
  assert.deepEqual(JSON.parse(result.content[0].text), result.structuredContent);
  assert.doesNotMatch(JSON.stringify(result), /Unfinished|TODO/);
  assert.equal((await call('get_project', { id: 'unfinished' })).isError, true);
});

test('reads one project, with an empty list where no result is published', async () => {
  const { project } = (await call('get_project', { id: 'tide-table' })).structuredContent;
  assert.deepEqual(project.links, [{ label: 'Source', url: 'https://example.com/tide-table' }]);
  assert.deepEqual((await call('get_project', { id: 'seed-swap' })).structuredContent.project.results, []);
});

test('searches by technology, topic and status', async () => {
  const ids = async (query: string) => (await call('search_projects', { query })).structuredContent.projects
    .map((p: { id: string }) => p.id);
  assert.deepEqual(await ids('typescript'), ['tide-table']);
  assert.deepEqual(await ids('gardeners'), ['seed-swap']);
  assert.deepEqual(await ids('what is in progress?'), ['seed-swap']);
  assert.deepEqual(await ids('blockchain'), []);
});

test('refuses hostile arguments', async () => {
  const hostile: [string, object][] = [
    ['get_project', { id: '../../package.json' }], ['get_project', { id: 'x'.repeat(65) }], ['get_project', {}],
    ['get_project', { id: 'tide-table', path: '/etc/passwd' }], ['search_projects', { query: 'x'.repeat(121) }],
    ['search_projects', { query: 'tide', limit: 500 }], ['search_projects', { query: { $ne: null } }],
    ['list_projects', { include_unfinished: true }], ['write_file', { path: 'x' }],
  ];
  for (const [name, args] of hostile) {
    const answer = await rpc('tools/call', { name, arguments: args });
    assert.ok(answer.error || answer.result.isError, `${name} ${JSON.stringify(args).slice(0, 60)}`);
  }
});

test('caps a result', async () => {
  const long = { ...portfolio, projects: [{ ...portfolio.projects[0], built: ['x'.repeat(MAX_RESULT_CHARS)] }] };
  const answer = await rpc('tools/call', { name: 'get_project', arguments: { id: 'tide-table' } }, createMcpHandler(long));
  assert.equal(answer.result.isError, true);
});

test('refuses other methods, other origins, large bodies, batches and broken JSON', async () => {
  const handler = createMcpHandler(portfolio);
  assert.equal((await handler(new Request(URL_))).status, 405);
  assert.equal((await handler(new Request(URL_, { method: 'DELETE' }))).status, 405);
  assert.equal((await handler(post('{}', { origin: 'https://evil.example' }))).status, 403);
  assert.equal((await handler(post('x'.repeat(16_385)))).status, 413);
  assert.equal((await handler(post(' [{}]'))).status, 400);
  assert.equal((await handler(post('{nope'))).status, 400);
});

test('limits one address to 60 requests a minute and leaves others alone', async () => {
  const handler = createMcpHandler(portfolio);
  const from = async (ip: string) => (await handler(post('{nope', { 'cf-connecting-ip': ip }))).status;
  for (let i = 0; i < 60; i += 1) {
    assert.equal(await from('2001:db8::1'), 400);
  }
  assert.equal(await from('2001:db8::2'), 429);
  assert.equal(await from('2001:db8:0:1::1'), 400);
  assert.equal(await from('192.0.2.1'), 400);
});

test('refuses malformed content', () => {
  assert.throws(() => parsePortfolio('# Project: Bad Id\n'), /unique-id/);
  assert.throws(() => parsePortfolio('# Project: a\n# Project: a\n'), /unique-id/);
  const bad = '# Project: a\n## Title\nA\n## Status\ndone\n## Summary\nS\n## Stack\n- T\n## What I built\n- B\n## Links\n- X: javascript:alert(1)';
  assert.throws(() => parsePortfolio(bad), /link must read/);
});

test('the question guard lets the suggested questions through', async () => {
  const page = await readFile(new URL('../site/index.html', import.meta.url), 'utf8');
  for (const question of JSON.parse(/suggestions='([^']+)'/.exec(page)![1])) {
    assert.equal(validateQuestion(question, guards).ok, true, question);
  }
});
