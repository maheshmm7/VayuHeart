import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { spawnSync, execFileSync } from 'node:child_process';

const root = process.cwd();
const outputDir = path.join(root, '.verification');
fs.mkdirSync(outputDir, { recursive: true });
const previousTests = path.join(outputDir, 'tests.json');
if (fs.existsSync(previousTests)) fs.unlinkSync(previousTests);
const checks = [];
const commands = [
  ['typecheck', 'npm run typecheck'],
  ['lint', 'npm run lint'],
  ['tests', 'npm test -- --reporter=default --reporter=json --outputFile=.verification/tests.json'],
  ['build', 'npm run build'],
];
for (const [name, command] of commands) {
  console.log(`Running ${name}...`);
  const run = spawnSync(command, { cwd: root, shell: true, encoding: 'utf8', timeout: 240000 });
  const output = `${run.stdout ?? ''}\n${run.stderr ?? ''}${run.error ? `\n${run.error.message}` : ''}`;
  fs.writeFileSync(path.join(outputDir, `${name}.log`), output);
  checks.push({ name, passed: run.status === 0, exitCode: run.status, log: `.verification/${name}.log` });
  console.log(`${name}: ${run.status === 0 ? 'PASS' : 'FAIL'}`);
}
const git = (...args) => execFileSync('git', args, { cwd: root, encoding: 'utf8' }).trim();
const tracked = git('ls-files', '-z').split('\0').filter(Boolean);
const candidate = [...new Set([...tracked, ...git('ls-files', '--others', '--exclude-standard', '-z').split('\0').filter(Boolean)])]
  .filter(file => fs.existsSync(path.join(root, file)));
const totalBytes = candidate.reduce((sum, file) => sum + fs.statSync(path.join(root, file)).size, 0);
const inventory = candidate.map(file => ({ path: file, bytes: fs.statSync(path.join(root, file)).size,
  sha256: createHash('sha256').update(fs.readFileSync(path.join(root, file))).digest('hex') }));
fs.writeFileSync(path.join(outputDir, 'file-hashes.json'), JSON.stringify(inventory, null, 2));
checks.push({ name: 'candidate-files-below-10MB', passed: totalBytes < 10000000, totalBytes });
const testsPath = path.join(outputDir, 'tests.json');
const tests = fs.existsSync(testsPath) ? JSON.parse(fs.readFileSync(testsPath, 'utf8')) : null;
const report = {
  generatedAt: new Date().toISOString(), baselineCommit: git('rev-parse', 'HEAD'),
  workingTreeModified: Boolean(git('status', '--porcelain')),
  scope: 'Local working tree. This is a verification report, not an official hackathon score or a ranking prediction.',
  checks, tests: tests ? { passed: tests.numPassedTests, failed: tests.numFailedTests, pending: tests.numPendingTests } : null,
  candidate: { files: candidate.length, bytes: totalBytes, trackedDevelopmentFiles: tracked.filter(file => file.startsWith('.agents/')).length,
    note: 'Working-tree files, including tracked development assets; excludes Git history, ignored build output and dependencies. Organiser archive measurement may differ.' },
  officialScore: null,
  scoringNote: 'Local checks cannot calculate the organiser score. No numerical score or ranking is inferred from passing tests.',
  limitations: ['No official re-evaluation or new submission performed.', 'Live Gemini and air-provider verification require network access.',
    'jsdom accessibility checks exclude contrast and do not verify browser layout or native keyboard behaviour.',
    'Dependency audit and real-browser checks must be recorded separately.'],
};
fs.writeFileSync(path.join(outputDir, 'verification.json'), JSON.stringify(report, null, 2));
console.log(JSON.stringify(report, null, 2));
if (checks.some(check => !check.passed)) process.exitCode = 1;
