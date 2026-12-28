// The read-only MCP endpoint: three tools over the portfolio built into the bundle. It reads no file, calls no other
// host and keeps no session. Each POST gets its own server.

import { createMcpHandler as serveMcp, McpServer } from '@modelcontextprotocol/server';
import { z } from 'zod';
import { PROJECT_ID, searchProjects } from './projects.ts';
import type { Portfolio, Project } from './projects.ts';
import { createRateLimit } from './rateLimit.ts';

export const MAX_RESULT_CHARS = 8_000;
const MAX_BODY_BYTES = 16_384;
export const MAX_LISTED = 20;
const READ_ONLY = { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false };

const failed = (message: string) => ({ isError: true, content: [{ type: 'text' as const, text: message }] });
// The same data goes out as text and as structured content, for clients that read only one of them.
function reply(data: Record<string, unknown>) {
  const text = JSON.stringify(data);
  return text.length > MAX_RESULT_CHARS
    ? failed('This result is too large to return.')
    : { content: [{ type: 'text' as const, text }], structuredContent: data };
}

export const brief = ({ id, title, status, summary, stack }: Project) => (
  { id, title, status, summary: summary.slice(0, 240), stack: stack.slice(0, 10) });

function portfolioServer({ about, projects }: Portfolio): McpServer {
  const server = new McpServer({ name: 'portfolio', version: '0.1.0' });
  server.registerTool('list_projects', {
    title: 'List projects',
    description: 'List every published project with its id, title, status, short summary and stack, and the site '
      + 'owner\'s public introduction. "about" is null when no introduction is published.',
    inputSchema: z.strictObject({}),
    annotations: READ_ONLY,
  }, async () => reply({ about, projects: projects.slice(0, MAX_LISTED).map(brief) }));
  server.registerTool('get_project', {
    title: 'Read a project',
    description: 'Read one project in full: summary, stack, what was built, verified results, status and links. '
      + 'An empty "results" list means no result is published, so say it is not known.',
    inputSchema: z.strictObject({
      id: z.string().max(64).regex(PROJECT_ID).describe('A project id from list_projects or search_projects.'),
    }),
    annotations: READ_ONLY,
  }, async ({ id }) => {
    const project = projects.find((each) => each.id === id);
    return project ? reply({ project: { ...project, page: `/#${id}` } }) : failed('No published project has this id.');
  });
  server.registerTool('search_projects', {
    title: 'Search projects',
    description: 'Find projects by keywords such as a technology or a topic, best match first. An empty list means no '
      + 'keyword matched: try other words or call list_projects.',
    inputSchema: z.strictObject({
      query: z.string().trim().min(2).max(120).describe('One to six keywords.'),
      limit: z.number().int().min(1).max(5).default(5).describe('The most projects to return.'),
    }),
    annotations: READ_ONLY,
  }, async ({ query, limit }) => reply({ projects: searchProjects(projects, query, limit).map(brief) }));
  return server;
}

const refuse = (status: number, message: string, headers: Record<string, string> = {}) => Response.json(
  { jsonrpc: '2.0', id: null, error: { code: -32000, message } }, { status, headers });

// Reads the body up to the cap, whatever length the request declares. Returns null past it.
async function readBody(request: Request): Promise<string | null> {
  if (!request.body) {
    return '';
  }
  const reader = request.body.getReader();
  const decoder = new TextDecoder();
  let size = 0;
  let text = '';
  for (;;) {
    const { done, value } = await reader.read();
    if (done) {
      return text + decoder.decode();
    }
    size += value.byteLength;
    if (size > MAX_BODY_BYTES) {
      await reader.cancel();
      return null;
    }
    text += decoder.decode(value, { stream: true });
  }
}

export function createMcpHandler(portfolio: Portfolio) {
  const secondsToWait = createRateLimit();
  // Speaks the 2026-07-28 revision, and still answers clients of the 2025 ones.
  const mcp = serveMcp(() => portfolioServer(portfolio));
  return async (request: Request): Promise<Response> => {
    if (request.method !== 'POST') {
      return refuse(405, 'Method not allowed', { Allow: 'POST' });
    }
    // Pages of other sites are refused. A client that is no browser sends no Origin.
    const origin = request.headers.get('origin');
    if (origin && origin !== new URL(request.url).origin) {
      return refuse(403, 'Origin not allowed');
    }
    const wait = secondsToWait(request.headers.get('cf-connecting-ip') ?? 'unknown');
    if (wait > 0) {
      return refuse(429, 'Too many requests, retry later.', { 'Retry-After': String(wait) });
    }
    const body = await readBody(request);
    if (body === null) {
      return refuse(413, 'Request too large');
    }
    // One batch could hold hundreds of calls and count once against the limit.
    if (body.trimStart().startsWith('[')) {
      return refuse(400, 'Batches are not supported');
    }
    const { url, method, headers } = request;
    return mcp.fetch(new Request(url, { method, headers, body }));
  };
}
