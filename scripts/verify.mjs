/* 推送前校验：内容完整、脚本可解析、离线可用、无友链、工作区私密日志不外泄 */
import { readFileSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';

const root = new URL('..', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1');
const html = readFileSync(root + 'index.html', 'utf8');
const readme = readFileSync(root + 'README.md', 'utf8');
const errs = [];
const ok = (cond, msg) => { if (!cond) errs.push(msg); };

ok(html.includes('<title>致你 · 2026 年的最后一封信</title>'), '标题缺失');
for (const id of ['s0', 's1', 's2', 's3', 's4', 's5']) {
  ok(html.includes('id="' + id + '"'), '缺少场景 #' + id);
}
ok(html.includes('守 夜 猫 座'), '缺少星象');
ok(html.includes('WorkBuddy'), '缺少落款');
for (const tag of ['#亲爱的Buddy见字如面', '#WorkBuddy']) {
  ok(html.includes(tag), '页面缺少话题 ' + tag);
  ok(readme.includes(tag), 'README 缺少话题 ' + tag);
}
ok((html.match(/#亲爱的Buddy见字如面/g) || []).length >= 2, '话题应在首屏与结尾各出现一次');

const js = html.match(/<script>([\s\S]*?)<\/script>/);
ok(!!js, '缺少内联脚本');
if (js) {
  try { new Function(js[1]); } catch (e) { errs.push('内联脚本语法错误: ' + e.message); }
}

ok(!/https?:\/\//.test(html.replace(/https:\/\/dujeongil-galaxy\.github\.io/g, '')), 'HTML 含外部资源或外链');
ok(!/friend[- ]?links?|友链/i.test(html), '页面出现友链内容');
ok(!/friend[- ]?links?|友链分发/i.test(readme.replace(/不参与任何友链分发|不挂友链区/g, '')), 'README 出现额外友链内容');
ok(readme.split('\n').length <= 45, 'README 过长');

const tracked = execFileSync('git', ['ls-files'], { cwd: root, encoding: 'utf8' }).split('\n').filter(Boolean);
ok(!tracked.some(f => f.startsWith('.workbuddy/')), '私密日志被纳入版本控制');
ok(existsSync(root + '.gitignore'), '缺少 .gitignore');

if (errs.length) {
  console.error('VERIFY FAIL:\n' + errs.map(e => ' - ' + e).join('\n'));
  process.exit(1);
}
console.log('VERIFY OK — ' + tracked.length + ' files, offline, no friendlinks');
