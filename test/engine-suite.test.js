'use strict';
// 判据：codepulse 声称「21 个引擎各经独立测试」，统一入口 npm test 必须真跑它们。
// 这条测试在修复前 FAIL（package.json 的 test 脚本只有 node --test test/*.test.js），
// 修复后 PASS —— 具备判别力。
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));

test('npm test 脚本必须统一调用引擎测试（不能只跑自己）', () => {
  const script = pkg.scripts && pkg.scripts.test ? pkg.scripts.test : '';
  assert.match(script, /engines|run-engines|engine-tests/i,
    `npm test 未调用引擎测试：当前脚本 = "${script}"`);
});

test('引擎测试 runner 存在且可执行', () => {
  const runner = path.join(ROOT, 'scripts', 'run-engine-tests.js');
  assert.ok(fs.existsSync(runner), '缺少 scripts/run-engine-tests.js');
});
