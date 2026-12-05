// Offline checks for the public content and instruction-file layout of this repository.
// Run: node scripts/check-docs.mjs
import { execFileSync } from 'node:child_process';
import { existsSync, lstatSync, readFileSync, readlinkSync, readdirSync } from 'node:fs';
import { dirname, join, normalize } from 'node:path';

const errors = [];
const fail = (message) => errors.push(message);
const read = (path) => readFileSync(path, 'utf8');

// 1. Instruction-file layout. Reason: each repository must stay standalone after an independent
// clone, and CLAUDE.md must be a relative symlink so agents and humans read the same rules.
if (!lstatSync('CLAUDE.md', { throwIfNoEntry: false })?.isSymbolicLink() || readlinkSync('CLAUDE.md') !== 'AGENTS.md') {
  fail('CLAUDE.md must be a relative symlink to AGENTS.md (edit AGENTS.md, not CLAUDE.md).');
}

// 2. Every knowledge guide is indexed, and every index entry exists.
const guides = readdirSync('knowledge').filter((f) => f.endsWith('.md') && f !== 'README.md');
const knowledgeIndex = read('knowledge/README.md');
for (const guide of guides) {
  if (!knowledgeIndex.includes(`](${guide})`)) fail(`knowledge/README.md does not link knowledge/${guide}; add it to the index.`);
}
for (const [, target] of knowledgeIndex.matchAll(/\]\(([^)#\s]+\.md)\)/g)) {
  if (!existsSync(join('knowledge', target))) fail(`knowledge/README.md links missing file ${target}.`);
}

// 3. Every guide links back to its live page. Reason: the live pages are the canonical versions.
for (const guide of guides) {
  const url = `https://approck.com/knowledge/${guide.replace(/\.md$/, '')}`;
  if (!new RegExp(`${url.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\w-])`).test(read(`knowledge/${guide}`))) {
    fail(`knowledge/${guide} must contain its canonical link ${url}.`);
  }
}

// 4. Root checklists are linked from README.md.
const notChecklists = new Set(['AGENTS.md', 'CLAUDE.md', 'README.md', 'LICENSE.md']);
const checklists = readdirSync('.').filter((f) => f.endsWith('.md') && !notChecklists.has(f));
const readme = read('README.md');
for (const checklist of checklists) {
  if (!readme.includes(`](${checklist})`)) fail(`README.md does not link ${checklist}; add it to the checklist table.`);
}

// 5. Relative Markdown links in tracked files resolve to existing files.
const tracked = execFileSync('git', ['ls-files', '*.md'], { encoding: 'utf8' }).split('\n').filter((f) => f && existsSync(f));
for (const file of tracked) {
  if (lstatSync(file).isSymbolicLink()) continue;
  const text = read(file).replace(/```[\s\S]*?```/g, '');
  for (const [, raw] of text.matchAll(/\]\(([^)\s]+)\)/g)) {
    if (/^([a-z][a-z0-9+.-]*:|#|\/\/)/i.test(raw)) continue;
    const target = decodeURIComponent(raw.split('#')[0]);
    if (target && !existsSync(normalize(join(dirname(file), target)))) fail(`${file} links missing file ${raw}.`);
  }
}

// 6. Owner decision 2026-10-20: transfer-process.md keeps "account purchase preferred, App Transfer
// the alternative" wording. This pin catches deletion or renaming of the two methods only.
const transfer = read('knowledge/transfer-process.md');
for (const heading of ['## Method 1: Account Purchase (Preferred)', '## Method 2: App Transfer']) {
  if (!transfer.split('\n').includes(heading)) {
    fail(`knowledge/transfer-process.md lost heading "${heading}". Owner decision 2026-10-20: keep this wording without explicit owner approval.`);
  }
}

if (errors.length) {
  console.error(errors.map((e) => `FAIL: ${e}`).join('\n'));
  process.exit(1);
}
console.log('check-docs: ok');
