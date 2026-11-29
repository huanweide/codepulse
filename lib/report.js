'use strict';

// HTML 报告：可分享的一页纸体检单。零外部请求、零依赖、单文件。
// 判据：报告是给人看的，必须一眼说出「多少分 / 哪几处红 / 哪些没测出来」。

function esc(s) {
  return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function gradeColor(g) {
  return { A: '#1D9E75', B: '#378ADD', C: '#BA7517', D: '#D85A30', '?': '#888780' }[g] || '#888780';
}

function renderHtml(result) {
  const { records, summary, root, scannedAt } = result;
  const gc = gradeColor(summary.grade);
  const rows = records.map(r => {
    const tone = r.status === 'pass' ? '#1D9E75' : r.status === 'issues' ? '#D85A30' : '#888780';
    const icon = r.status === 'pass' ? '✓' : r.status === 'issues' ? '!' : '?';
    const status = r.status === 'pass' ? '通过' : r.status === 'issues' ? '有问题' : '无法判定';
    return `<tr>
      <td style="padding:9px 12px;border-bottom:1px solid #eee">
        <span style="color:${tone};font-weight:700">${icon}</span>
        <span style="font-family:monospace;color:#444">${esc(r.key)}</span></td>
      <td style="padding:9px 12px;border-bottom:1px solid #eee">${esc(r.name)}</td>
      <td style="padding:9px 12px;border-bottom:1px solid #eee;color:#888">${esc(r.group)}</td>
      <td style="padding:9px 12px;border-bottom:1px solid #eee;text-align:right;font-family:monospace">${r.score == null ? 'n/a' : r.score}</td>
      <td style="padding:9px 12px;border-bottom:1px solid #eee;text-align:right;font-family:monospace">${r.issues}</td>
      <td style="padding:9px 12px;border-bottom:1px solid #eee;color:${tone}">${status}</td>
      <td style="padding:9px 12px;border-bottom:1px solid #eee;color:#888;font-size:12px">${esc(r.note)}</td>
    </tr>`;
  }).join('');

  return `<!DOCTYPE html>
<html lang="zh-CN"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>codepulse 体检报告</title>
<style>
  body{font-family:system-ui,-apple-system,"Segoe UI",sans-serif;max-width:960px;margin:40px auto;padding:0 20px;color:#1F1B15;background:#FAFAF8}
  h1{font-size:22px;font-weight:600;margin:0 0 4px}
  h2{font-size:15px;font-weight:600;margin:28px 0 10px}
  .sub{color:#888;font-size:13px;margin-bottom:24px}
  .hero{display:flex;align-items:center;gap:24px;background:#fff;border:1px solid #e8e8e4;padding:24px 28px;border-radius:10px}
  .score{font-size:64px;font-weight:700;line-height:1;color:${gc}}
  .grade{display:inline-block;background:${gc};color:#fff;padding:2px 10px;border-radius:6px;font-size:14px;margin-left:8px}
  .stats{color:#555;font-size:14px;line-height:1.9}
  table{width:100%;border-collapse:collapse;background:#fff;border:1px solid #e8e8e4;border-radius:10px;overflow:hidden;font-size:14px}
  th{background:#f4f4f0;text-align:left;padding:10px 12px;font-weight:600;color:#555}
  .note{margin-top:20px;padding:14px 18px;background:#F2EAD9;border-left:3px solid #9B3A2C;font-size:13px;line-height:1.8;color:#443}
  footer{margin-top:30px;color:#aaa;font-size:12px;text-align:center}
</style></head><body>
<h1>codepulse 代码体检报告</h1>
<div class="sub">${esc(root)} · ${esc(new Date(scannedAt).toLocaleString('zh-CN'))}</div>

<div class="hero">
  <div><span class="score">${summary.overall == null ? '?' : summary.overall}</span><span class="grade">${esc(summary.grade)}</span></div>
  <div class="stats">
    21 轴体检：已测 <b>${summary.measured}</b> · 通过 <b>${summary.counts.pass}</b> · 有问题 <b>${summary.counts.issues}</b> · 无法判定 <b>${summary.counts.inconclusive}</b><br>
    健康分 = 已测各轴归一化分数的平均；无法判定的轴不参与平均，也不冒充通过。
  </div>
</div>

<h2>各轴明细</h2>
<table>
  <thead><tr><th>轴</th><th>名称</th><th>层</th><th style="text-align:right">分数</th><th style="text-align:right">问题</th><th>状态</th><th>说明</th></tr></thead>
  <tbody>${rows}</tbody>
</table>

<div class="note">
  <b>怎么读这份报告</b><br>
  ✓ 通过 = 该轴健康分 ≥ 90；! 有问题 = 有可定位的改进点；? 无法判定 = 引擎当前条件下拿不到可信结论（例如缺 node_modules、非 git 仓库），<b>这不是通过</b>。
  分数口径由各引擎自身定义，codepulse 负责归一化和诚实标注，不伪造数据。
</div>
<footer>由 codepulse 生成 · 零外部请求 · 可离线分享</footer>
</body></html>`;
}

module.exports = { renderHtml };
