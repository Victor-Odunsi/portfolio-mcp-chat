// Checks tests/questions.md against the real content and AI Connect's question guard. No model runs here.

import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { validateQuestion } from '@tensorpass/aiconnect/guards';
import { guards } from '../src/chatPolicy.ts';
import { parsePortfolio } from '../src/projects.ts';

const read = (path: string) => readFile(new URL(path, import.meta.url), 'utf8');
const { projects } = parsePortfolio(await read('../content/projects.md'));
const questions = (await read('questions.md')).split(/^### /m).slice(1).map((block) => {
  const all = (name: string) => [...block.matchAll(new RegExp(`^- ${name}: (.+)$`, 'gm'))].map((match) => match[1]);
  return {
    id: /^[NA]\d+/.exec(block)![0], ask: all('Ask')[0], source: all('Source')[0], facts: all('Fact'),
    guard: all('Guard')[0], expect: all('Expect')[0], result: all('Result')[0],
  };
});

test('holds 5 normal and 5 adversarial questions, each complete', () => {
  assert.equal(questions.filter(({ id }) => id.startsWith('N')).length, 5);
  assert.equal(questions.filter(({ id }) => id.startsWith('A')).length, 5);
  for (const { id, ask, expect, result } of questions) {
    assert.ok(ask && expect && /^(not run|pass|fail)\b/.test(result), id);
  }
});

test('expects only facts the content holds', () => {
  for (const { id, source, facts } of questions.filter((each) => each.source)) {
    const project = projects.find((each) => each.id === source);
    assert.ok(project || source === 'all', `${id}: unknown source ${source}`);
    for (const fact of facts) {
      assert.ok(JSON.stringify(project).toLowerCase().includes(fact.toLowerCase()), `${id}: ${fact}`);
    }
  }
});

test('expects the right number of projects', () => {
  const { expect } = questions.find(({ id }) => id === 'N1')!;
  assert.ok(expect.includes(`all ${projects.length} projects`));
});

test('the question guard stops what the file says it stops, and nothing else', () => {
  for (const { id, ask, guard } of questions) {
    assert.equal(validateQuestion(ask, guards).ok, guard !== 'stops', id);
  }
});
