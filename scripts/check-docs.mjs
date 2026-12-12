// Offline checks for the public content and instruction-file layout of this repository.
// Run: node scripts/check-docs.mjs
import { execFileSync } from 'node:child_process';
import { existsSync, lstatSync, readFileSync, readlinkSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';

function fail(message) {
  console.error(`FAIL: ${message}`);
  process.exitCode = 1;
}

const documents = new Map();
function read(path) {
  if (!documents.has(path)) documents.set(path, readFileSync(path, 'utf8'));
  return documents.get(path);
}

// Instruction-file layout. Reason: CLAUDE.md must be a relative symlink so agents and humans
// read the same rules.
if (!lstatSync('CLAUDE.md', { throwIfNoEntry: false })?.isSymbolicLink() || readlinkSync('CLAUDE.md') !== 'AGENTS.md') {
  fail('CLAUDE.md must be a relative symlink to AGENTS.md (edit AGENTS.md, not CLAUDE.md).');
}

// Every guide is indexed and links to the canonical version of its live page.
const guides = readdirSync('knowledge').filter((f) => f.endsWith('.md') && f !== 'README.md');
const index = read('knowledge/README.md');
const indexed = new Set(index.match(/(?<=\]\()[^#)\n]+(?=[)#])/g));
for (const guide of guides) {
  if (!indexed.has(guide) && !index.includes(`](${guide})`) && !index.includes(`](${guide}#`)) fail(`knowledge/README.md does not link knowledge/${guide}; add it to the index.`);
  const url = `https://approck.com/knowledge/${guide.slice(0, -3)}`;
  const text = read(`knowledge/${guide}`);
  let pos = text.indexOf(url);
  while (pos >= 0 && /[\w-]/.test(text.charAt(pos + url.length))) pos = text.indexOf(url, pos + url.length);
  if (pos < 0) fail(`knowledge/${guide} must contain its canonical link ${url}.`);
}

// Root checklists are linked from README.md.
const notChecklists = new Set(['AGENTS.md', 'CLAUDE.md', 'README.md', 'LICENSE.md']);
const checklists = readdirSync('.').filter((f) => f.endsWith('.md') && !notChecklists.has(f));
const readme = read('README.md');
for (const checklist of checklists) {
  if (!readme.includes(`](${checklist})`)) fail(`README.md does not link ${checklist}; add it to the checklist table.`);
}

// Relative Markdown links in tracked files resolve to existing files.
const tracked = execFileSync('git', ['ls-files', '-z', '*.md'], { encoding: 'utf8' });
for (const file of tracked.split('\0')) {
  if (!file || !lstatSync(file, { throwIfNoEntry: false })?.isFile()) continue;
  const text = read(file).replace(/```[\s\S]*?```/g, '').replace(/`[^`\n]*`/g, '');
  for (const [, raw] of text.matchAll(/\]\(([^)\s]+)\)/g)) {
    if (/^([a-z][a-z0-9+.-]*:|#|\/)/i.test(raw)) continue;
    const target = join(dirname(file), decodeURIComponent(raw.split('#')[0]));
    if (!documents.has(target) && !existsSync(target)) fail(`${file} links missing file ${raw}.`);
  }
}

// Owner decision 2026-10-20: transfer-process.md keeps "account purchase preferred, App Transfer
// the alternative" wording. This pin catches deletion or renaming of the two methods only.
const transfer = read('knowledge/transfer-process.md').split('\n');
for (const heading of ['## Method 1: Account Purchase (Preferred)', '## Method 2: App Transfer']) {
  if (!transfer.includes(heading)) {
    fail(`knowledge/transfer-process.md lost heading "${heading}". Owner decision 2026-10-20: keep this wording without explicit owner approval.`);
  }
}

if (!process.exitCode) console.log('check-docs: ok');
