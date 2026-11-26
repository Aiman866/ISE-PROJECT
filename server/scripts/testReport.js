// Turns Jest's JSON report into a readable per-test list for evidence/slices/*/test-output.
// Usage: npm run test:report -- <output.md>
// (Jest's verbose console output is not reliable when redirected to a file on Windows,
// so evidence is generated from the machine-readable report instead.)
const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const output = process.argv[2];
if (!output) {
  console.error('Usage: npm run test:report -- <output.md>');
  process.exit(1);
}

const jsonFile = path.join(__dirname, '..', '.jest-report.json');
try {
  execSync(`npx jest --runInBand --json --outputFile="${jsonFile}"`, { stdio: 'ignore', cwd: path.join(__dirname, '..') });
} catch {
  // Jest exits non-zero when a test fails; the report is still written.
}

const report = JSON.parse(fs.readFileSync(jsonFile, 'utf8'));
fs.unlinkSync(jsonFile);

const lines = [
  `# Test run — ${new Date().toISOString()}`,
  '',
  `**${report.numPassedTests} passed, ${report.numFailedTests} failed, ${report.numTotalTests} total** ` +
    `(${report.numTotalTestSuites} suites, ${Math.round((Date.now() - report.startTime) / 1000)} s)`,
  '',
];
for (const suite of report.testResults.sort((a, b) => a.name.localeCompare(b.name))) {
  lines.push(`## ${path.basename(suite.name)}`, '');
  for (const test of suite.assertionResults) {
    const mark = test.status === 'passed' ? 'PASS' : test.status.toUpperCase();
    lines.push(`- ${mark} — ${[...test.ancestorTitles, test.title].join(' › ')} (${test.duration ?? 0} ms)`);
    // Keep the first line of a failure so a failed run can be diagnosed from the evidence file.
    const reason = (test.failureMessages ?? [])[0];
    if (reason) lines.push(`  - Reason: ${reason.replace(/\u001b\[[0-9;]*m/g, '').split('\n').find((l) => l.trim()) ?? ''}`);
  }
  if (suite.status === 'failed' && suite.message && suite.assertionResults.every((t) => t.status !== 'failed')) {
    lines.push(`- Suite error: ${suite.message.replace(/\u001b\[[0-9;]*m/g, '').split('\n').find((l) => l.trim())}`);
  }
  lines.push('');
}

fs.mkdirSync(path.dirname(path.resolve(output)), { recursive: true });
fs.writeFileSync(output, lines.join('\n'));
console.log(`${report.numPassedTests}/${report.numTotalTests} passed -> ${output}`);
process.exitCode = report.numFailedTests > 0 ? 1 : 0;
