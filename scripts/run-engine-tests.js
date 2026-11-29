'use strict';
// 统一跑 codepulse 内嵌的 21 个引擎测试。
// 为什么需要：README 声称「21 个引擎各经独立测试」，但 npm test 原本只跑自己的测试，
// 引擎测试从没被统一入口调用过（声明与行为分叉）。这个 runner 补上入口。
// 纪律：逐个引擎区分子进程，一个失败不掩盖其它；退出码汇总，全绿才 0。

const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

const ROOT = path.join(__dirname, '..');
const ENGINES = path.join(ROOT, 'engines');

function findTestFile(dir) {
  const candidates = ['test.js', 'test.test.js', 'tests/index.js', 'tests/run.js'];
  for (const c of candidates) {
    const p = path.join(dir, c);
    if (fs.existsSync(p)) return p;
  }
  // 兜底：目录下任意 *.test.js
  const testsDir = path.join(dir, 'tests');
  if (fs.existsSync(testsDir)) {
    const f = fs.readdirSync(testsDir).find(x => x.endsWith('.test.js'));
    if (f) return path.join(testsDir, f);
  }
  return null;
}

function main() {
  const dirs = fs.readdirSync(ENGINES)
    .filter(d => fs.statSync(path.join(ENGINES, d)).isDirectory())
    .sort();
  let pass = 0, fail = 0, skip = 0;
  const failed = [];
  for (const d of dirs) {
    const tf = findTestFile(path.join(ENGINES, d));
    if (!tf) {
      console.log(`  -  ${d.padEnd(16)} 无测试文件（跳过）`);
      skip++;
      continue;
    }
    const r = spawnSync(process.execPath, [tf], {
      cwd: path.dirname(tf), encoding: 'utf8',
      maxBuffer: 16 * 1024 * 1024, timeout: 120000,
    });
    const ok = r.status === 0;
    console.log(`  ${ok ? '✓' : '✗'} ${d.padEnd(16)} ${ok ? 'PASS' : 'FAIL'}`);
    if (ok) pass++; else { fail++; failed.push(d); }
  }
  console.log(`\n引擎测试：${pass} 通过 / ${fail} 失败 / ${skip} 无测试`);
  if (failed.length) console.log('失败引擎：' + failed.join(', '));
  process.exit(fail > 0 ? 1 : 0);
}

main();
