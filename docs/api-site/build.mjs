// Builds the static API documentation site into _site/ (CD-29). Swagger UI comes from the
// pinned swagger-ui-dist package and is copied into the site, so the page loads nothing from a
// CDN. Run from docs/api-site: npm ci && npm run build. The spec is copied unchanged.
import { execFileSync } from 'node:child_process';
import { copyFileSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildCaseStudy } from './build-case-study.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const out = join(here, '_site');
const specPath = join(here, '..', 'openapi.yaml');
const require = createRequire(import.meta.url);
const swaggerDir = dirname(require.resolve('swagger-ui-dist/package.json'));

const spec = readFileSync(specPath, 'utf8');
// info.version: the first "  version:" line inside the top-level info block.
const info = /^info:\n((?: {2}.*\n|\n)*)/m.exec(spec)?.[1] ?? '';
const version = /^ {2}version: *['"]?([^'"\s]+)/m.exec(info)?.[1];
if (!version) throw new Error('Could not read info.version from docs/openapi.yaml');

function commit() {
  if (process.env.GITHUB_SHA) return process.env.GITHUB_SHA.slice(0, 7);
  try {
    return execFileSync('git', ['rev-parse', '--short=7', 'HEAD'], { encoding: 'utf8' }).trim();
  } catch {
    return 'local';
  }
}

rmSync(out, { recursive: true, force: true });
mkdirSync(out);

for (const file of [
  'swagger-ui-bundle.js',
  'swagger-ui.css',
  'favicon-32x32.png',
  'LICENSE',
  'NOTICE',
]) {
  copyFileSync(
    join(swaggerDir, file),
    join(out, file === 'LICENSE' || file === 'NOTICE' ? `swagger-ui-${file}.txt` : file),
  );
}
copyFileSync(join(here, 'src', 'init.js'), join(out, 'init.js'));
copyFileSync(join(here, 'src', 'site.css'), join(out, 'site.css'));
copyFileSync(specPath, join(out, 'openapi.yaml'));

const html = readFileSync(join(here, 'src', 'index.html'), 'utf8')
  .replaceAll('__API_VERSION__', version)
  .replaceAll('__COMMIT__', commit());
writeFileSync(join(out, 'index.html'), html);
// GitHub Pages: serve the files as they are (no Jekyll processing).
writeFileSync(join(out, '.nojekyll'), '');

const { version: swaggerVersion } = JSON.parse(
  readFileSync(join(swaggerDir, 'package.json'), 'utf8'),
);
console.log(`Built _site/: ClinicDesk API v${version}, swagger-ui-dist ${swaggerVersion}`);

// The case study (CD-32) at /case-study/.
const caseStudy = buildCaseStudy(out);
console.log(`Built _site/case-study/: ${caseStudy.words} words`);
