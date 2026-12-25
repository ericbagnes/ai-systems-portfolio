#!/usr/bin/env node
'use strict';

// Keep this standalone: it must run before app dependencies or lifecycle scripts.
const { spawnSync } = require('node:child_process');
const path = require('node:path');
const fs = require('node:fs');

function assess(result) {
  if (result.error || result.signal || ![0, 1].includes(result.status)) {
    return { allowed: false, reason: 'Dependency audit could not complete.' };
  }
  let report;
  try { report = JSON.parse(result.stdout); } catch {
    return { allowed: false, reason: 'Dependency audit returned invalid data.' };
  }
  const counts = report.metadata?.vulnerabilities;
  if (report.error || !counts || !['critical', 'high', 'moderate', 'low', 'info'].every(
    level => Number.isSafeInteger(counts[level]) && counts[level] >= 0
  )) {
    return { allowed: false, reason: 'Dependency audit did not provide valid vulnerability counts.' };
  }
  if (counts.critical || counts.high) {
    return { allowed: false, reason: `Blocked: ${counts.critical} critical and ${counts.high} high dependency entries. Fix and retest before starting or building this app.` };
  }
  if (result.status !== 0) {
    return { allowed: false, reason: 'Dependency audit failed without a confirmed clean result.' };
  }
  return { allowed: true, reason: `Dependency gate passed; ${counts.moderate} moderate and ${counts.low} low entries remain.` };
}

function main() {
  // Defaults to this app; pass another app directory to audit its lockfile with the same rules.
const root = path.resolve(process.argv[2] || path.join(__dirname, '..'));
  if (!fs.existsSync(path.join(root, 'package-lock.json'))) {
    console.error('Blocked: package-lock.json is required.');
    return 1;
  }
  const result = spawnSync(process.platform === 'win32' ? 'npm.cmd' : 'npm', [
    'audit', '--json', '--package-lock-only', '--ignore-scripts', '--audit-level=high',
    '--registry=https://registry.npmjs.org',
  ], { cwd: root, encoding: 'utf8', timeout: 120000, maxBuffer: 10 * 1024 * 1024 });
  const decision = assess(result);
  // Do not print raw registry errors, environment values or npm configuration.
  console[decision.allowed ? 'log' : 'error'](decision.reason);
  return decision.allowed ? 0 : 1;
}

module.exports = { assess, main };
if (require.main === module) process.exitCode = main();
