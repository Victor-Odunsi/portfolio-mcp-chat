// Builds the static site into dist/ and the MCP server's data into src/generated/.
//   node scripts/build.ts                          the real content, with a warning for unfinished projects
//   node scripts/build.ts --release                the same, and fails while anything is unfinished
//   node scripts/build.ts --fixture                the fictional test content, labelled as such on the page

import { cp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { LOCAL_CONNECT_SOURCES } from '@tensorpass/aiconnect/local-connection';
import { guards, instructions } from '../src/chatPolicy.ts';
import { brief, MAX_LISTED, MAX_RESULT_CHARS } from '../src/mcpServer.ts';
import { parsePortfolio } from '../src/projects.ts';
import type { Project } from '../src/projects.ts';
import { SITE_KEY } from '../src/site.ts';

const root = new URL('../', import.meta.url);
const fixture = process.argv.includes('--fixture');
const release = process.argv.includes('--release');
if (fixture && release) {
  throw new Error('The test content cannot be released.');
}

const source = fixture ? 'tests/fixtures/projects.md' : 'content/projects.md';
const portfolio = parsePortfolio(await readFile(new URL(source, root), 'utf8'));
const gaps = [...(portfolio.about ? [] : ['about']), ...portfolio.unfinished];
if (gaps.length > 0) {
  const message = `${source} still has TODOs, left out of the chat: ${gaps.join(', ')}`;
  if (release) {
    throw new Error(message);
  }
  console.warn(message);
}
for (const project of portfolio.projects) {
  if (JSON.stringify({ project }).length > MAX_RESULT_CHARS - 200) {
    throw new Error(`${project.id} is too long for one tool result. Shorten it.`);
  }
}

const listed = JSON.stringify({ about: portfolio.about, projects: portfolio.projects.map(brief) }).length;
if (listed > MAX_RESULT_CHARS || portfolio.projects.length > MAX_LISTED) {
  throw new Error('The project list is too long for one tool result. Shorten summaries or remove a project.');
}

const escape = (text: string) => text.replace(/[&<>"']/g, (char) => `&#${char.charCodeAt(0)};`);
const list = (values: string[]) => values.map((value) => `<li>${escape(value)}</li>`).join('');
const card = (project: Project) => `<article class="card" id="${project.id}">
        <h3>${escape(project.title)}</h3>
        <p class="status">${escape(project.status)}</p>
        <p>${escape(project.summary)}</p>
        <ul class="stack" aria-label="Stack">${list(project.stack)}</ul>
        ${project.links.length ? `<p class="links">${project.links.map(({ label, url }) => `<a href="${escape(url)}">${escape(label)}</a>`).join(' ')}</p>` : ''}
      </article>`;
const blank = (id: string) => `<article class="card blank" id="${id}">
        <h3>Write-up to come</h3>
        <p class="status">not published</p>
        <p>The chat does not know about this project yet.</p>
      </article>`;

if (SITE_KEY && !/^tpk_[\w-]+$/.test(SITE_KEY)) {
  throw new Error('SITE_KEY must be the public key that starts with tpk_.');
}

const values: Record<string, string> = {
  NOTICE: fixture ? '<p class="notice">Test content. Every project on this page is fictional.</p>' : '',
  ABOUT: portfolio.about ? `<p class="intro">${escape(portfolio.about)}</p>` : '',
  CARDS: [...portfolio.projects.map(card), ...portfolio.unfinished.map(blank)].join('\n      '),
  KEY: SITE_KEY ? ` data-site-key="${SITE_KEY}"` : '',
  ACCOUNT: SITE_KEY
    ? 'The chat runs on your own AI account, or on a few free answers. Free answers go through TensorPass to an AI provider that may train on them, so share nothing private.'
    : 'The chat runs on your own AI account.',
  SYSTEM: escape(instructions),
  GUARDS: escape(JSON.stringify(guards)),
};
const template = await readFile(new URL('site/index.html', root), 'utf8');
const page = template.replace(/\{\{([A-Z]+)\}\}/g, (_, name: string) => {
  if (!(name in values)) {
    throw new Error(`site/index.html names an unknown value ${name}`);
  }
  return values[name];
});

const policy = [
  "default-src 'none'", "script-src 'self'", "style-src 'self' 'unsafe-inline'", "img-src 'self' data: blob:",
  "font-src 'self'", `connect-src 'self' https://openrouter.ai ${SITE_KEY ? 'https://plan.tensorpass.app ' : ''}${LOCAL_CONNECT_SOURCES.join(' ')}`,
  "base-uri 'none'", "form-action 'none'", "frame-ancestors 'none'",
].join('; ');
const headers = `/*
  Content-Security-Policy: ${policy}
  X-Content-Type-Options: nosniff
  Referrer-Policy: strict-origin-when-cross-origin
`;

// Served from this site, so the page asks no font service for anything. All three are under the SIL Open Font License.
const FONTS: Record<string, [string, string]> = {
  sora: ['@fontsource-variable/sora', 'sora-latin-wght-normal.woff2'],
  manrope: ['@fontsource-variable/manrope', 'manrope-latin-wght-normal.woff2'],
  'plex-mono': ['@fontsource/ibm-plex-mono', 'ibm-plex-mono-latin-400-normal.woff2'],
};

const dist = new URL('dist/', root);
const generated = new URL('src/generated/', root);
await rm(dist, { recursive: true, force: true });
await mkdir(dist, { recursive: true });
await mkdir(generated, { recursive: true });
const packaged = new URL('node_modules/@tensorpass/aiconnect-elements/', root);
await Promise.all([
  writeFile(new URL('index.html', dist), page),
  writeFile(new URL('_headers', dist), headers),
  writeFile(new URL('portfolio.json', generated), JSON.stringify(portfolio)),
  ...['styles.css', 'background.js', 'avatar.jpg', 'favicon.svg', 'callback.html'].map((name) => cp(new URL(`site/${name}`, root), new URL(name, dist))),
  ...['aiconnect-elements.js', 'aiconnect-callback.js'].map((name) => (
    cp(new URL(`dist/${name}`, packaged), new URL(`vendor/${name}`, dist)))),
  ...Object.entries(FONTS).flatMap(([name, [folder, file]]) => [
    cp(new URL(`node_modules/${folder}/files/${file}`, root), new URL(`fonts/${name}.woff2`, dist)),
    cp(new URL(`node_modules/${folder}/LICENSE`, root), new URL(`fonts/${name}-LICENSE.txt`, dist)),
  ]),
  ...['LICENSE', 'NOTICE'].map((name) => cp(new URL(name, packaged), new URL(`vendor/${name}.txt`, dist))),
]);
console.log(`Built ${portfolio.projects.length} project(s) from ${source}`);
