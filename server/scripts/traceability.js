// Builds the requirements traceability matrix: every PRD acceptance criterion → the automated
// tests whose title names it. Usage: node scripts/traceability.js <output.md>
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..', '..');
const output = process.argv[2];
if (!output) {
  console.error('Usage: node scripts/traceability.js <output.md>');
  process.exit(1);
}

const prd = fs.readFileSync(path.join(root, 'PRD.md'), 'utf8');
const acs = [...new Set(prd.match(/AC-FR\d{2}-\d+/g))].sort((a, b) => a.localeCompare(b, 'en', { numeric: true }));
const acText = (id) => {
  const m = prd.match(new RegExp(`\\*\\*${id}\\*\\*\\s*\\n+([^\\n]+)`));
  return m ? m[1].replace(/\|/g, '/').slice(0, 140) + (m[1].length > 140 ? '…' : '') : '';
};

const testDir = path.join(root, 'server', 'tests');
const tests = [];
for (const file of fs.readdirSync(testDir).filter((f) => f.endsWith('.test.js'))) {
  const src = fs.readFileSync(path.join(testDir, file), 'utf8');
  for (const m of src.matchAll(/\btest(?:\.each\([\s\S]*?\))?\(\s*(['"`])([\s\S]*?)\1/g)) tests.push({ file, title: m[2] });
  for (const m of src.matchAll(/\bdescribe\(\s*(['"`])([\s\S]*?)\1/g)) tests.push({ file, title: m[2], describe: true });
}

const lines = [
  '# Requirements traceability — PRD acceptance criteria → automated tests',
  '',
  `Generated ${new Date().toISOString().slice(0, 10)} by \`server/scripts/traceability.js\` from \`PRD.md\` and \`server/tests/*.test.js\` (a test counts when its title, or its \`describe\` block title, names the criterion).`,
  '',
  '| AC | Criterion (start) | Tests |',
  '|---|---|---|',
];
let covered = 0;
for (const id of acs) {
  const hits = tests.filter((t) => new RegExp(`${id}(?!\\d)`).test(t.title));
  if (hits.length) covered++;
  const refs = hits.map((t) => `\`${t.file}\` ${t.describe ? '(block) ' : ''}${t.title.slice(0, 60)}`).join('<br>');
  lines.push(`| ${id} | ${acText(id)} | ${refs || '**none**'} |`);
}
lines.splice(4, 0, `**${covered} of ${acs.length} acceptance criteria are named by at least one automated test.**`, '');
fs.writeFileSync(output, lines.join('\n') + '\n');
console.log(`${covered}/${acs.length} ACs covered -> ${output}`);
