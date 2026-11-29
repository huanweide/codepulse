'use strict';

const path = require('path');
const { spawnSync } = require('child_process');
const { AXES } = require('./axes');
const { normalize, summarize } = require('./normalize');

const ENGINES_DIR = path.join(__dirname, '..', 'engines');

function runAxis(axis, root) {
  const bin = path.join(ENGINES_DIR, axis.bin);
  const args = axis.args.map(a => a === '.' ? root : a).concat(['--json']);
  const r = spawnSync(process.execPath, [bin, ...args], {
    encoding: 'utf8', maxBuffer: 16 * 1024 * 1024, cwd: root,
  });
  if (r.error) return { stdout: '', stderr: '', exitCode: -1, error: r.error.message };
  return { stdout: r.stdout || '', stderr: r.stderr || '', exitCode: r.status == null ? -1 : r.status, error: null };
}

function scan(root) {
  const records = [];
  for (const axis of AXES) {
    const raw = runAxis(axis, root);
    records.push(normalize(axis, raw));
  }
  return { root, records, summary: summarize(records), scannedAt: new Date().toISOString() };
}

module.exports = { scan, runAxis };
