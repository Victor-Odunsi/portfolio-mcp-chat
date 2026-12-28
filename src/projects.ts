// Reads content/projects.md into the records the page and the MCP server use, and searches them.

export interface ProjectLink { label: string; url: string }
export interface Project {
  id: string;
  title: string;
  status: 'done' | 'in progress';
  summary: string;
  stack: string[];
  built: string[];
  results: string[];
  links: ProjectLink[];
}
export interface Portfolio { about: string | null; projects: Project[]; unfinished: string[] }

const TODO = /\bTODO\b/;
export const PROJECT_ID = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

const items = (text = '') => text.split('\n').map((line) => line.replace(/^[-*]\s+/, '').trim())
  .filter((line) => line && !TODO.test(line));

function parseLink(id: string, line: string): ProjectLink {
  const match = /^(.+?):\s+(https:\/\/\S+)$/.exec(line);
  if (!match || !URL.canParse(match[2])) {
    throw new Error(`${id}: a link must read "Label: https://...", not "${line}"`);
  }
  return { label: match[1], url: match[2] };
}

function parseProject(id: string, body: string): Project | null {
  const fields = new Map<string, string>();
  for (const section of body.split(/^## /m).slice(1)) {
    const [name, ...rest] = section.split('\n');
    fields.set(name.trim().toLowerCase(), rest.join('\n').trim());
  }
  const required = ['title', 'status', 'summary', 'stack', 'what i built'];
  if (required.some((name) => !fields.get(name) || TODO.test(fields.get(name)!))) {
    return null;
  }
  const status = fields.get('status')!.toLowerCase();
  if (status !== 'done' && status !== 'in progress') {
    throw new Error(`${id}: status must be "done" or "in progress", not "${status}"`);
  }
  return {
    id,
    title: fields.get('title')!,
    status,
    summary: fields.get('summary')!,
    stack: items(fields.get('stack')),
    built: items(fields.get('what i built')),
    results: items(fields.get('verified results')),
    links: items(fields.get('links')).map((line) => parseLink(id, line)),
  };
}

export function parsePortfolio(markdown: string): Portfolio {
  const portfolio: Portfolio = { about: null, projects: [], unfinished: [] };
  const seen = new Set<string>();
  const text = markdown.replace(/\r\n/g, '\n').replace(/<!--[\s\S]*?-->/g, '');
  for (const part of text.split(/^# /m).slice(1)) {
    const [heading, ...rest] = part.split('\n');
    const body = rest.join('\n').trim();
    if (heading.trim() === 'About') {
      portfolio.about = body && !TODO.test(body) ? body : null;
      continue;
    }
    const id = /^Project:\s*(.+)$/.exec(heading.trim())?.[1] ?? '';
    if (!PROJECT_ID.test(id) || seen.has(id)) {
      throw new Error(`"# ${heading}" must be "# About" or "# Project: some-unique-id"`);
    }
    seen.add(id);
    const project = parseProject(id, body);
    if (project) {
      portfolio.projects.push(project);
    } else {
      portfolio.unfinished.push(id);
    }
  }
  return portfolio;
}

const STOP_WORDS = new Set(('a about an and any are at built can did do does for from had has have he her his how i in is '
  + 'it me my of on or project projects she tell that the their they this to use used uses using victor was were what '
  + 'which who with work you your').split(' '));
const words = (text: string) => text.toLowerCase().match(/[\p{L}\p{N}][\p{L}\p{N}+#.]*/gu)
  ?.map((word) => word.replace(/\.+$/, '')) ?? [];

// Ranks projects by the query words they hold. A title or stack match counts more than one in the prose.
export function searchProjects(projects: Project[], query: string, limit: number): Project[] {
  const wanted = [...new Set(words(query))].filter((word) => !STOP_WORDS.has(word));
  const matches = (field: string, word: string) => words(field)
    .some((have) => have === word || (word.length >= 4 && have.startsWith(word)));
  return projects.map((project) => {
    const strong = [project.title, project.id.replaceAll('-', ' '), project.status, ...project.stack].join(' ');
    const weak = [project.summary, ...project.built, ...project.results].join(' ');
    const score = wanted.reduce((sum, word) => (
      sum + (matches(strong, word) ? 3 : 0) + (matches(weak, word) ? 1 : 0)), 0);
    return { project, score };
  }).filter(({ score }) => score > 0).sort((a, b) => b.score - a.score).slice(0, limit)
    .map(({ project }) => project);
}
