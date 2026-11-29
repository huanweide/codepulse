'use strict';

// codepulse 的 21 个轴定义。每个轴 = 一个真引擎（复用 doctors 21 包源码），
// 这里只描述「怎么调用它」和「怎么读它的分数」——把碎片化封装成一个产品。
//
// 判据（为什么这样设计）：
// 1. 引擎输出格式各异（score 在顶层 / summary.score / health / overviewScore / 无分数），
//    归一层用 pickScore 逐个承认差异，而不是假装它们统一 —— 承认差异才不会静默失效。
// 2. 6 个引擎默认调用不出 JSON（需子命令），args 里显式写死调用方式，
//    这样「扫全部」才真的扫全部，不会漏 6 个还报成功。
// 3. inconclusive（未配门禁 / 基线不完整）是有效状态，不等于 pass，也不等于 fail。

const AXES = [
  { key: 'sec',    name: '安全反模式',      group: '源码', bin: 'secscan/index.js',        args: ['.'] },
  { key: 'type',   name: '类型纪律',        group: '源码', bin: 'typedoctor/typedoctor.js', args: ['.'] },
  { key: 'cyc',    name: '结构复杂度',      group: '源码', bin: 'cycscan/index.js',        args: ['scan', '--root', '.'] },
  { key: 'dup',    name: '重复代码',        group: '源码', bin: 'dupscan/index.js',        args: ['.'] },
  { key: 'lit',    name: '魔法值卫生',      group: '源码', bin: 'litdoctor/index.js',      args: ['.'] },
  { key: 'debug',  name: '调试残留',        group: '源码', bin: 'debugdoctor/index.js',    args: ['.'] },
  { key: 'debt',   name: '技术债密度',      group: '源码', bin: 'debtlens/index.js',       args: ['doctor', '--root', '.'] },
  { key: 'await',  name: '异步性能',        group: '源码', bin: 'awaitscan/index.js',      args: ['scan', '--root', '.'] },
  { key: 'a11y',   name: '可访问性',        group: '源码', bin: 'a11ydoctor/index.js',     args: ['.'] },
  { key: 'dev',    name: '四维项目体检',    group: '依赖/架构', bin: 'devdoctor/index.js', args: ['doctor', '.'] },
  { key: 'pkg',    name: '配置卫生',        group: '依赖/架构', bin: 'pkgdoctor/index.js', args: ['.'] },
  { key: 'lic',    name: '许可证合规',      group: '依赖/架构', bin: 'licguard/index.js',  args: ['.', '--allow-missing'] },
  { key: 'idiot',  name: '白痴指数',        group: '依赖/架构', bin: 'idiot-index/index.js', args: ['.'] },
  { key: 'chain',  name: '依赖影响面',      group: '依赖/架构', bin: 'chaineye/index.js',  args: ['.'] },
  { key: 'repo',   name: '仓库卫生',        group: 'git/CI', bin: 'repodoctor/index.js',   args: ['.'] },
  { key: 'commit', name: '提交规范',        group: 'git/CI', bin: 'commitdoctor/index.js', args: ['.'] },
  { key: 'rel',    name: '发布一致性',      group: 'git/CI', bin: 'reldoctor/index.js',    args: ['.'] },
  { key: 'gha',    name: 'Actions 卫生',    group: 'git/CI', bin: 'ghadoctor/index.js',    args: ['.'] },
  { key: 'doc',    name: '文档健康',        group: '文档/测试', bin: 'docdoctor/index.js', args: ['.'] },
  { key: 'test',   name: '测试卫生',        group: '文档/测试', bin: 'testlite/index.js',   args: ['doctor', '--root', '.'] },
  { key: 'eng',    name: '家族元仪表盘',    group: '元层', bin: 'enghealth/index.js',      args: ['.'] },
];

const GROUPS = ['源码', '依赖/架构', 'git/CI', '文档/测试', '元层'];

module.exports = { AXES, GROUPS };
