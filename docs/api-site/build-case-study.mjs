// Builds docs/case-study.md into _site/case-study/ (CD-32): a static HTML page with no
// script, a CSP that only allows this origin, and Open Graph tags for sharing. Called by
// build.mjs after the Swagger UI page is built. The Markdown is the source; the "Cross-posting"
// note at its end is for the author and is not published.
import { mkdirSync, readFileSync, writeFileSync, copyFileSync } from 'node:fs';
import { dirname, join, posix } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Marked } from 'marked';

const here = dirname(fileURLToPath(import.meta.url));
const REPO = 'https://github.com/soltaniheb23/ClinicDesk';
const PAGE_URL = 'https://soltaniheb23.github.io/ClinicDesk/case-study/';
// Where the Markdown file lives in the repository; relative links resolve from here.
const SOURCE_DIR = 'docs';

function escapeHtml(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

// "title: …" and "description: …" from the YAML front matter (quoted strings only).
function readFrontMatter(markdown) {
  const match = /^---\n([\s\S]*?)\n---\n/.exec(markdown);
  if (!match) throw new Error('docs/case-study.md needs front matter with title and description');
  const field = (name) => {
    const line = new RegExp(`^${name}: *"(.*)"$`, 'm').exec(match[1]);
    if (!line) throw new Error(`docs/case-study.md front matter has no ${name}`);
    return line[1].replaceAll('\\"', '"');
  };
  return {
    title: field('title'),
    description: field('description'),
    body: markdown.slice(match[0].length),
  };
}

// A link into the repository ("architecture.md", "../README.md#roadmap-v2") becomes its GitHub
// URL, so it works on the published page. Absolute URLs and page anchors stay as they are.
export function repoLink(href) {
  if (/^[a-z][a-z0-9+.-]*:/i.test(href) || href.startsWith('#') || href.startsWith('//')) {
    return href;
  }
  const [path, anchor] = href.split('#');
  const resolved = posix.normalize(posix.join(SOURCE_DIR, path));
  if (resolved.startsWith('..')) throw new Error(`Link leaves the repository: ${href}`);
  const kind = path.endsWith('/') ? 'tree' : 'blob';
  return `${REPO}/${kind}/main/${resolved}${anchor ? `#${anchor}` : ''}`;
}

export function buildCaseStudy(out) {
  const markdown = readFileSync(join(here, '..', 'case-study.md'), 'utf8');
  const { title, description, body } = readFrontMatter(markdown);
  const article = body.split(/\n---\n+## Cross-posting/)[0];

  const marked = new Marked({
    gfm: true,
    walkTokens(token) {
      if (token.type === 'link') token.href = repoLink(token.href);
    },
  });
  const content = marked.parse(article);

  const html = readFileSync(join(here, 'src', 'case-study.html'), 'utf8')
    .replaceAll('__TITLE__', escapeHtml(title))
    .replaceAll('__DESCRIPTION__', escapeHtml(description))
    .replaceAll('__URL__', PAGE_URL)
    .replace('__CONTENT__', () => content);

  const dir = join(out, 'case-study');
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, 'index.html'), html);
  copyFileSync(join(here, 'src', 'case-study.css'), join(dir, 'case-study.css'));
  return { words: article.split(/\s+/).filter(Boolean).length };
}
