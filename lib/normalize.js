'use strict';

// 归一化层：把 21 个引擎各异的 JSON 输出，收敛成一套统一结构。
// 关键纪律：不猜、不假装统一。每个引擎的分数来源显式登记，读不到就标 inconclusive。

// 分数提取表。按引擎 key 登记「去哪读分数」；没有分数轴的引擎（chain/idiot 等
// 只有计数没有百分制）返回 null，由上层按问题数折算，不伪造一个百分制分数。
const SCORE_READERS = {
  sec:     o => num(o.score),
  type:    o => num(o.score),
  cyc:     o => num(o.score) != null ? num(o.score)
              : (o.bySeverity ? Math.max(0, 100 - (num(o.bySeverity.high) || 0) * 15 - (num(o.bySeverity.medium) || 0) * 8 - (num(o.bySeverity.low) || 0) * 3) : null),
  debt:    o => num(o.score) != null ? num(o.score)
              : (num(o.totalTags) === 0 ? 100 : null),
  test:    o => num(o.score) != null ? num(o.score)
              : (num(o.estTestFns) > 0 && o.coverageConfigured ? 90 : null),
  dup:     o => num(o.health && (o.health.score != null ? o.health.score : o.health)),
  lit:     o => num(o.summary && o.summary.score),
  debug:   o => num(o.score),
  debt:    o => num(o.score),
  await:   o => num(o.healthScore),
  a11y:    o => num(o.score),
  dev:     o => num(o.score),
  pkg:     o => num(o.score),
  lic:     o => num(o.summary && o.summary.score),
  idiot:   o => num(o.score),
  repo:    o => num(o.score),
  commit:  o => num(o.score),
  rel:     o => num(o.score),
  gha:     o => num(o.summary && o.summary.score),
  doc:     o => num(o.summary && o.summary.score),
  test:    o => num(o.score),
  eng:     o => num(o.overallScore != null ? o.overallScore : o.overviewScore),
  chain:   o => null, // 只有 cycleCount/orphanCount，无百分制
};

// 问题计数提取：各引擎的 high/medium/low 字段名也不同，逐个登记。
const COUNT_READERS = {
  sec:     o => sev(o.counts),
  commit:  o => sev(o.counts),
  pkg:     o => sev(o.counts),
  rel:     o => sev(o.counts),
  a11y:    o => sev(o.totals),
  doc:     o => sev(o.summary),
  gha:     o => sev(o.summary),
  repo:    o => ({ high: num(o.high), medium: num(o.med), low: num(o.low) }),
  lit:     o => sev(o.summary),
  lic:     o => sev(o.summary),
  chain:   o => ({ high: num(o.cycleCount), medium: num(o.orphanCount), low: 0 }),
  cyc:     o => sev(o.bySeverity),
  debt:    o => ({ high: 0, medium: 0, low: num(o.totalTags) || 0 }),
  test:    o => ({ high: 0, medium: num(o.testFiles) === 0 ? 1 : 0, low: 0 }),
  dup:     o => ({ high: num(o.high), medium: num(o.medium), low: num(o.low) }),
};

function num(v) {
  return typeof v === 'number' && Number.isFinite(v) ? v : null;
}
function sev(o) {
  if (!o) return null;
  const h = num(o.high), m = num(o.medium), l = num(o.low);
  return (h == null && m == null && l == null) ? null
    : { high: h || 0, medium: m || 0, low: l || 0 };
}

// 把原始 stdout + exitCode 归一化成统一记录。
// 状态三态：pass / issues（有分数有问题）/ inconclusive（读不到可靠结论）。
function normalize(axis, raw) {
  const out = {
    key: axis.key, name: axis.name, group: axis.group,
    status: 'inconclusive', score: null, counts: null,
    issues: 0, note: '',
  };

  if (raw.error) {
    out.note = '引擎调用失败：' + raw.error;
    return out;
  }
  // exit 2/3 在 doctors 家族里常表示「命中门禁/基线不完整」，不是崩溃。
  // 有 JSON 就照读，不因为退出码丢掉真实数据（这是旧版静默失效的常见坑）。
  let parsed = null;
  try { parsed = JSON.parse(raw.stdout); }
  catch (_) {
    out.note = '无 JSON 输出（exit=' + raw.exitCode + '）';
    return out;
  }
  if (!parsed || typeof parsed !== 'object') {
    out.note = 'JSON 结构异常';
    return out;
  }

  const scoreReader = SCORE_READERS[axis.key];
  const countReader = COUNT_READERS[axis.key];
  out.score = scoreReader ? scoreReader(parsed) : null;
  out.counts = countReader ? countReader(parsed) : null;

  if (out.counts) out.issues = out.counts.high + out.counts.medium + out.counts.low;
  else if (Array.isArray(parsed.issues)) out.issues = parsed.issues.length;
  else if (Array.isArray(parsed.blocks)) out.issues = parsed.blocks.length;
  else if (Array.isArray(parsed.files)) out.issues = parsed.files.filter(f => f && f.issues && f.issues.length).length;

  // 状态判定：有分数按分数；无分数按问题数折算；读不到就 inconclusive。
  if (out.score != null) {
    out.status = out.score >= 90 ? 'pass' : 'issues';
  } else if (out.counts) {
    const weighted = out.counts.high * 15 + out.counts.medium * 8 + out.counts.low * 3;
    out.score = Math.max(0, Math.min(100, 100 - weighted));
    out.status = weighted === 0 ? 'pass' : 'issues';
  } else {
    out.note = '无可识别的分数或问题计数（字段未登记）';
  }
  return out;
}

function summarize(records) {
  const withScore = records.filter(r => r.score != null);
  const overall = withScore.length
    ? Math.round(withScore.reduce((a, r) => a + r.score, 0) / withScore.length)
    : null;
  const counts = { pass: 0, issues: 0, inconclusive: 0 };
  for (const r of records) counts[r.status]++;
  return {
    overall, counts,
    measured: withScore.length, total: records.length,
    grade: overall == null ? '?' : overall >= 90 ? 'A' : overall >= 75 ? 'B' : overall >= 60 ? 'C' : 'D',
  };
}

module.exports = { normalize, summarize, num, sev, SCORE_READERS, COUNT_READERS };
