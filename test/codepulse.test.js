'use strict';

const test = require('node:test');
const assert = require('node:assert');
const path = require('path');
const { scan } = require('../lib/scan');
const { normalize, summarize } = require('../lib/normalize');
const { renderHtml } = require('../lib/report');
const { AXES } = require('../lib/axes');

const ROOT = path.join(__dirname, '..');

test('21 个轴全部登记，无遗漏', () => {
  assert.equal(AXES.length, 21);
  const keys = new Set(AXES.map(a => a.key));
  assert.equal(keys.size, 21, '轴名不可重复');
});

test('归一层承认分数口径差异：三种来源都能读到', () => {
  const axis = { key: 'sec', name: '安全', group: '源码' };
  assert.equal(normalize(axis, { stdout: JSON.stringify({ score: 42 }) }).score, 42);
  const axis2 = { key: 'doc', name: '文档', group: '文档/测试' };
  assert.equal(normalize(axis2, { stdout: JSON.stringify({ summary: { score: 77 } }) }).score, 77);
  const axis3 = { key: 'await', name: '异步', group: '源码' };
  assert.equal(normalize(axis3, { stdout: JSON.stringify({ healthScore: 88 }) }).score, 88);
});

test('无 JSON 标记 inconclusive，不冒充通过', () => {
  const r = normalize({ key: 'dev', name: '四维', group: '源码' }, { stdout: '', exitCode: 0, error: null });
  assert.equal(r.status, 'inconclusive');
  assert.equal(r.score, null);
  assert.match(r.note, /无 JSON/);
});

test('总分只平均已测轴，不把 inconclusive 当 0 分', () => {
  const s = summarize([
    { score: 80, status: 'pass' }, { score: 60, status: 'issues' }, { score: null, status: 'inconclusive' },
  ]);
  assert.equal(s.overall, 70);
  assert.equal(s.measured, 2);
  assert.equal(s.counts.inconclusive, 1);
});

test('HTML 报告自包含且诚实标注无法判定', () => {
  const html = renderHtml({
    root: '/tmp/x', scannedAt: new Date().toISOString(),
    records: [{ key: 'dev', name: '四维', group: '源码', score: null, issues: 0, status: 'inconclusive', note: '无 JSON' }],
    summary: { overall: null, grade: '?', measured: 0, total: 21, counts: { pass: 0, issues: 0, inconclusive: 21 } },
  });
  assert.match(html, /<!DOCTYPE html>/);
  assert.match(html, /无法判定/);
  assert.doesNotMatch(html, /https?:\/\//, '报告不得有外部请求');
});

test('全仓真扫：至少 15 轴产出可信结果', () => {
  const r = scan(ROOT);
  assert.ok(r.summary.measured >= 15, `实测轴数 ${r.summary.measured} < 15`);
  assert.equal(r.records.length, 21);
});
