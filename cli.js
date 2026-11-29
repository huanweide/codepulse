#!/usr/bin/env node
'use strict';

// codepulse —— 给代码做一次全身体检。一个命令，21 个轴，一张表看完。
// 不假装 21 个引擎统一：归一层承认每个引擎的差异，把不可信的标成 inconclusive。

const fs = require('fs');
const path = require('path');
const { scan } = require('./lib/scan');
const { renderHtml } = require('./lib/report');

const VERSION = require('./package.json').version;

function parseArgs(argv) {
  const o = { root: '.', json: false, html: null, minScore: null, quiet: false, help: false, version: false };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--json') o.json = true;
    else if (a === '--quiet') o.quiet = true;
    else if (a === '--help' || a === '-h') o.help = true;
    else if (a === '--version' || a === '-V') o.version = true;
    else if (a === '--html') { o.html = argv[++i] || 'codepulse-report.html'; }
    else if (a === '--min-score') {
      const v = Number(argv[++i]);
      if (!Number.isFinite(v)) { console.error('[错误] --min-score 需要数字'); process.exit(2); }
      o.minScore = v;
    } else if (!a.startsWith('-')) o.root = a;
    else { console.error('[错误] 未知选项：' + a); process.exit(2); }
  }
  return o;
}

function help() {
  console.log(`
codepulse v${VERSION} —— 给代码做一次全身体检

用法:
  codepulse [目录] [选项]

选项:
  --json              机器可读输出（CI 消费）
  --html [文件]       生成可分享的 HTML 体检报告（默认 codepulse-report.html）
  --min-score N       健康分低于 N 则退出码 1（CI 门禁）
  --quiet             只输出结论行
  -V, --version       版本
  -h, --help          帮助

示例:
  codepulse .                          # 体检当前项目，一张表看完
  codepulse ./src --min-score 70       # CI 门禁：健康分不低于 70
  codepulse . --html report.html       # 出一份可分享的体检报告

退出码:
  0  体检完成且门禁通过
  1  门禁未通过（健康分低于 --min-score）
  2  参数错误 / 目录无效

关于分数:
  21 个引擎各有各的分数口径。codepulse 把它们归一化到 0-100，
  读不到可靠结论的轴标为 inconclusive —— 不拿"没数据"冒充"通过"。
`);
}

function bar(score) {
  if (score == null) return '  -  ';
  const n = Math.max(0, Math.min(10, Math.round(score / 10)));
  return '█'.repeat(n) + '░'.repeat(10 - n);
}

function printTable(result) {
  const { records, summary } = result;
  const ICON = { pass: '✓', issues: '!', inconclusive: '?' };
  console.log('\n  codepulse · 代码体检报告');
  console.log('  ' + '─'.repeat(64));
  let lastGroup = null;
  for (const r of records) {
    if (r.group !== lastGroup) { console.log('  [' + r.group + ']'); lastGroup = r.group; }
    const sc = r.score == null ? ' n/a' : String(r.score).padStart(3);
    console.log('   ' + ICON[r.status] + ' ' + r.key.padEnd(8) + sc + ' ' + bar(r.score).padEnd(12) + ' ' + r.name);
  }
  console.log('  ' + '─'.repeat(64));
  console.log('  总评 ' + (summary.overall == null ? 'n/a' : summary.overall + '/100 (' + summary.grade + ')')
    + '  ·  已测 ' + summary.measured + '/' + summary.total
    + '  ·  通过 ' + summary.counts.pass + ' / 有问题 ' + summary.counts.issues
    + ' / 无法判定 ' + summary.counts.inconclusive);
  console.log('');
}

function main() {
  const o = parseArgs(process.argv.slice(2));
  if (o.version) { console.log('codepulse v' + VERSION); process.exit(0); }
  if (o.help) { help(); process.exit(0); }
  const root = path.resolve(o.root);
  if (!fs.existsSync(root) || !fs.statSync(root).isDirectory()) {
    console.error('[错误] 目录不存在：' + root); process.exit(2);
  }

  const result = scan(root);

  if (o.html) {
    const out = path.isAbsolute(o.html) ? o.html : path.join(process.cwd(), o.html);
    fs.writeFileSync(out, renderHtml(result), 'utf8');
    if (!o.quiet) console.log('  报告已生成：' + out);
  }

  if (o.json) {
    console.log(JSON.stringify(result, null, 2));
  } else if (o.quiet) {
    console.log('codepulse: ' + (result.summary.overall == null ? 'n/a' : result.summary.overall + '/100 ' + result.summary.grade)
      + ' · ' + result.summary.measured + '/' + result.summary.total + ' 轴已测');
  } else {
    printTable(result);
  }

  if (o.minScore != null) {
    if (result.summary.overall == null || result.summary.overall < o.minScore) process.exit(1);
  }
}

main();
