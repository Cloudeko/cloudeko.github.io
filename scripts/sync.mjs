// Copies the documentation of each project into src/content/docs/docs/<slug>/, and writes the sidebar and the versions
// to src/generated/. It reads the latest release of each repository, or `main` when it has none.
//
//   npm run sync                 clones the repositories from GitHub
//   npm run sync -- --local ..   reads the working copies in a folder instead
import { execFile } from 'node:child_process';
import { access, mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { promisify } from 'node:util';
import { groups, projects } from '../src/projects.js';

const run = promisify(execFile);
const root = path.resolve(import.meta.dirname, '..');
const content = path.join(root, 'src/content/docs/docs');
const generated = path.join(root, 'src/generated');
const cache = path.join(root, '.cache/repositories');
const localFlag = process.argv.indexOf('--local');
const local = localFlag > 0 ? path.resolve(process.argv[localFlag + 1] ?? '..') : undefined;

/** Sections of a README for people who work on the project, or that the sidebar replaces. */
const skippedSections = ['Documentation', 'Run the tests', 'License'];
const asides = { NOTE: 'note', TIP: 'tip', IMPORTANT: 'note', WARNING: 'caution', CAUTION: 'danger' };
const commonFolders = ['concepts', 'how-to', 'examples', 'reference'];
const folderLabels = { 'how-to': 'How-to guides' };
const warnings = [];

const exists = (file) => access(file).then(() => true, () => false);
const compare = (a, b) => (a < b ? -1 : a > b ? 1 : 0);
const capitalize = (text) => text[0].toUpperCase() + text.slice(1);

async function latestRelease(repo) {
  const { stdout } = await run('git', ['ls-remote', '--tags', '--refs', `https://github.com/Cloudeko/${repo}.git`]);
  return stdout.split('\n')
    .map((line) => line.match(/refs\/tags\/(v(\d+)\.(\d+)\.(\d+))$/))
    .filter(Boolean)
    .sort((a, b) => a[2] - b[2] || a[3] - b[3] || a[4] - b[4])
    .at(-1)?.[1];
}

async function checkout(project) {
  const version = await latestRelease(project.repo);
  const ref = version ?? 'main';
  if (local) return { folder: path.join(local, project.repo), ref, version };
  const folder = path.join(cache, project.repo);
  await rm(folder, { recursive: true, force: true });
  await run('git', ['-c', 'advice.detachedHead=false', 'clone', '--quiet', '--depth', '1', '--branch', ref,
    `https://github.com/Cloudeko/${project.repo}.git`, folder]);
  return { folder, ref, version };
}

/** Splits Markdown into lines, each with whether it is code. */
function markLines(markdown) {
  let fence;
  return markdown.split('\n').map((text) => {
    const marker = text.match(/^\s*(`{3,}|~{3,})/)?.[1];
    if (fence) {
      if (marker?.startsWith(fence) && text.trim() === marker) fence = undefined;
      return { text, code: true };
    }
    if (marker) fence = marker;
    return { text, code: Boolean(marker) };
  });
}

function parse(source) {
  const frontmatter = source.match(/^---\n([\s\S]*?)\n---\n/);
  const lines = markLines(source.slice(frontmatter?.[0].length ?? 0));
  const heading = lines.findIndex((line) => !line.code && line.text.startsWith('# '));
  if (heading < 0) throw new Error('the page has no "# " heading');
  const title = lines[heading].text.slice(2).replaceAll('`', '').trim();
  lines.splice(heading, 1);
  return { title, lines, description: frontmatter?.[1].match(/^description:\s*(.+)$/m)?.[1] ?? firstSentence(lines) };
}

function firstSentence(lines) {
  const start = lines.findIndex((line) => !line.code && /^[A-Z`[]/.test(line.text));
  if (start < 0) return undefined;
  const paragraph = [];
  for (const line of lines.slice(start)) {
    if (line.code || !line.text.trim()) break;
    paragraph.push(line.text.trim());
  }
  const text = paragraph.join(' ').replace(/\[([^\]]+)\]\([^)]*\)/g, '$1').replace(/[`*]/g, '');
  return text.match(/^.*?[.:](?=\s|$)/)?.[0].replace(/:$/, '.') ?? text;
}

function dropSections(lines) {
  let skipped = false;
  return lines.filter((line) => {
    if (!line.code && /^##? /.test(line.text)) skipped = skippedSections.includes(line.text.replace(/^#+ /, '').trim());
    return !skipped;
  });
}

/** Turns the alerts of GitHub into the asides of Starlight. */
function convertAlerts(lines) {
  const converted = [];
  let open = false;
  for (const line of lines) {
    const alert = !line.code && line.text.match(/^> \[!(\w+)\]\s*$/)?.[1];
    if (alert) {
      converted.push({ text: `:::${asides[alert]}`, code: false });
      open = true;
    } else if (open && line.text.startsWith('>')) {
      converted.push({ text: line.text.replace(/^> ?/, ''), code: line.code });
    } else {
      if (open) converted.push({ text: ':::', code: false });
      open = false;
      converted.push(line);
    }
  }
  if (open) converted.push({ text: ':::', code: false });
  return converted;
}

async function listPages(folder) {
  const docs = path.join(folder, 'docs');
  const files = (await exists(docs))
    ? (await readdir(docs, { recursive: true })).filter((file) => file.endsWith('.md')).map((file) => `docs/${file}`)
    : [];
  return files.includes('docs/README.md') ? files : ['README.md', ...files];
}

/** The path of a page below the folder of its project, where "" is the overview. */
function routeOf(file) {
  return file.replace(/^docs\//, '').replace(/(^|\/)README\.md$/, '').replace(/\.md$/, '').toLowerCase();
}

const repositories = new Map(await Promise.all(projects.map(async (project) => {
  const source = await checkout(project);
  const files = await listPages(source.folder);
  const routes = new Map(files.map((file) => [file, routeOf(file)]));
  if (!routes.has('README.md')) routes.set('README.md', '');
  return [project.repo, { project, ...source, files, routes }];
})));

const urlOf = (repository, route) => `/docs/${repository.project.slug}/${route ? `${route}/` : ''}`;

async function resolveLink(target, repository, file) {
  if (/^(#|mailto:)/.test(target)) return target;
  const [location, hash] = target.split('#');
  const anchor = hash ? `#${hash}` : '';
  const github = location.match(/^https:\/\/github\.com\/cloudeko\/([\w.-]+?)(?:\/(?:blob|tree)\/main\/(.+?))?\/?$/i);
  if (github) {
    const other = repositories.get(github[1].toLowerCase());
    const route = other?.routes.get(github[2] ?? 'README.md');
    return route === undefined ? target : urlOf(other, route) + anchor;
  }
  if (/^[a-z]+:/.test(location)) return target;
  const resolved = path.posix.normalize(path.posix.join(path.posix.dirname(file), location)).replace(/\/$/, '');
  const route = repository.routes.get(resolved);
  if (route !== undefined) return urlOf(repository, route) + anchor;
  if (!(await exists(path.join(repository.folder, resolved)))) {
    warnings.push(`${repository.project.repo}/${file} links to ${target}, which does not exist`);
  }
  return `https://github.com/Cloudeko/${repository.project.repo}/blob/${repository.ref}/${resolved}${anchor}`;
}

async function rewriteLinks(lines, repository, file) {
  const texts = await Promise.all(lines.map(async ({ text, code }) => {
    if (code) return text;
    const inlineCode = [...text.matchAll(/(`+)[^`].*?\1/g)].map((span) => [span.index, span.index + span[0].length]);
    const links = [...text.matchAll(/(\]\()([^)\s]+)(\))/g)]
      .filter((link) => !inlineCode.some(([start, end]) => link.index > start && link.index < end));
    const targets = await Promise.all(links.map((link) => resolveLink(link[2], repository, file)));
    return links.reduceRight((line, link, index) => {
      const start = link.index + link[1].length;
      return line.slice(0, start) + targets[index] + line.slice(start + link[2].length);
    }, text);
  }));
  return texts.join('\n');
}

async function writePages(repository) {
  const { project, folder, ref, version, files, routes } = repository;
  const destination = path.join(content, project.slug);
  await rm(destination, { recursive: true, force: true });
  const pages = await Promise.all(files.map(async (file) => {
    const source = await readFile(path.join(folder, file), 'utf8').then((text) => text.replaceAll('\r\n', '\n'));
    const page = parse(source);
    const lines = convertAlerts(file === 'README.md' ? dropSections(page.lines) : page.lines)
      .filter((line) => line.code || !/^\s*<!--.*-->\s*$/.test(line.text));
    const route = routes.get(file);
    const isFolder = file.endsWith('README.md');
    const target = path.join(destination, isFolder ? path.join(route, 'index.md') : `${route}.md`);
    const data = {
      title: page.title,
      description: page.description,
      editUrl: `https://github.com/Cloudeko/${project.repo}/edit/main/${file}`,
      project: { slug: project.slug, name: project.name, repo: project.repo, version: version ?? null },
    };
    // JSON is YAML, so each value needs no quoting rules of its own.
    const frontmatter = Object.entries(data).filter(([, value]) => value !== undefined)
      .map(([key, value]) => `${key}: ${JSON.stringify(value)}`).join('\n');
    await mkdir(path.dirname(target), { recursive: true });
    await writeFile(target, `---\n${frontmatter}\n---\n${await rewriteLinks(lines, repository, file)}\n`);
    return { file, route, isFolder, title: page.title, source };
  }));
  return { repository, ref, pages };
}

/**
 * Sorts pages in the order that the overviews link to them. Pages that no overview links to come after them, by title,
 * and troubleshooting comes last.
 */
function sortPages(pages, overviews) {
  const position = (page) => {
    if (/(^|\/)troubleshooting/.test(page.route)) return Infinity;
    for (const [index, overview] of overviews.entries()) {
      const relative = path.posix.relative(path.posix.dirname(overview.file), page.file);
      const found = overview.source.indexOf(`(${relative}`);
      if (found >= 0) return index * 1e6 + found;
    }
    return Number.MAX_SAFE_INTEGER;
  };
  return pages.toSorted((a, b) => compare(position(a), position(b)) || a.title.localeCompare(b.title));
}

function sidebarOf({ repository: { project }, pages }, rootReadme) {
  const slugOf = (page) => (page.route ? `docs/${project.slug}/${page.route}` : `docs/${project.slug}`);
  const overview = pages.find((page) => page.route === '');
  const overviews = [overview, { file: 'README.md', source: rootReadme }];
  const link = (page) => ({ slug: slugOf(page), label: page.isFolder ? 'Overview' : page.title });
  const topLevel = sortPages(pages.filter((page) => page !== overview && !page.isFolder && !page.route.includes('/')), overviews);
  const folders = Map.groupBy(pages.filter((page) => page.isFolder ? page.route : page.route.includes('/')),
    (page) => page.route.split('/')[0]);
  const folderOrder = [...new Set(sortPages([...folders.values()].flat(), overviews).map((page) => page.route.split('/')[0]))]
    .sort((a, b) => commonFolders.indexOf(a) - commonFolders.indexOf(b));
  const groupsOfPages = folderOrder.map((name) => {
    const members = folders.get(name);
    const index = members.find((page) => page.route === name);
    const rest = sortPages(members.filter((page) => page !== index), index ? [index, ...overviews] : overviews);
    return {
      label: index?.title ?? folderLabels[name] ?? capitalize(name),
      collapsed: pages.length > 20,
      items: [...(index ? [index] : []), ...rest].map(link),
    };
  });
  const isStart = (page) => page.route === 'get-started';
  return [link(overview), ...topLevel.filter(isStart).map(link), ...groupsOfPages, ...topLevel.filter((page) => !isStart(page)).map(link)];
}

const results = await Promise.all([...repositories.values()].map(writePages));
const sidebars = new Map(await Promise.all(results.map(async (result) => {
  const readme = await readFile(path.join(result.repository.folder, 'README.md'), 'utf8');
  return [result.repository.project.slug, sidebarOf(result, readme)];
})));

await mkdir(generated, { recursive: true });
await writeFile(path.join(generated, 'sidebar.json'), JSON.stringify(groups.map((group) => ({
  label: group.label,
  items: group.projects.map((project) => ({ label: project.name, items: sidebars.get(project.slug) })),
})), null, 2));
await writeFile(path.join(generated, 'versions.json'), JSON.stringify(Object.fromEntries(
  [...repositories.values()].map(({ project, version }) => [project.slug, version ?? null])), null, 2));

for (const { repository, ref, pages } of results) {
  console.log(`${repository.project.repo.padEnd(20)} ${(local ? 'local' : ref).padEnd(8)} ${pages.length} pages`);
}
warnings.forEach((warning) => console.warn(`warning: ${warning}`));
