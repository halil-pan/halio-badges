import { normalizeConfig, renderSet } from './runtime/core.mjs';
import { fetchState } from './runtime/data.mjs';
import { consumerFiles } from './runtime/template.mjs';
import { zipFiles } from './runtime/zip.mjs';

const $ = id => document.getElementById(id);
let config, state = {}, current, valid = true, generation = 0;
const controls = {
  name: ['signature', 'name'], message: ['signature', 'message'], signatureUrl: ['signature', 'url'], repository: ['github', 'repository'], workflow: ['github', 'workflow'], workflowName: ['github', 'workflowName'], branch: ['github', 'branch'], npmPackage: ['npm', 'package'], npmTag: ['npm', 'tag'], npmLabel: ['npm', 'label'], license: ['license', 'text'], outputDir: ['outputDir'], markdownStyle: ['markdownStyle'], lightColor: ['palette', 'light', 'accent'], darkColor: ['palette', 'dark', 'accent'],
};
const runtimePromise = fetch('./runtime.json').then(r => { if (!r.ok) throw new Error('模板资源暂时不可用，请刷新页面。'); return r.json(); });
function sourceKey(c) { return JSON.stringify([c.github, c.npm.package, c.npm.tag]); }
function notice(message) { $('notice').textContent = message; }
function showError(error) {
  valid = !error; $('validation').hidden = !error; $('validation').textContent = error?.message ?? '';
  for (const id of ['download-template', 'download-config', 'copy-markdown', 'refresh']) $(id).disabled = !valid;
  if (error) $('markdown').value = '';
}
function fillForm() {
  for (const [id, keys] of Object.entries(controls)) $(id).value = keys.reduce((v, key) => v[key], config);
  $('json-config').value = JSON.stringify(config, null, 2);
}
function badgeImage(code, label) {
  const img = document.createElement('img');
  img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(code); img.alt = label;
  return img;
}
function render() {
  current = renderSet(config, state);
  for (const theme of ['light', 'dark']) {
    const signature = $(theme + '-signature'), stats = $(theme + '-stats');
    signature.replaceChildren(); stats.replaceChildren();
    for (const b of current.badges) (b.id === 'signature' ? signature : stats).append(badgeImage(b[theme], `${b.label}: ${b.value}`));
  }
  $('markdown').value = current.markdown;
  $('json-config').value = JSON.stringify(config, null, 2);
  $('npm-source').textContent = config.npm.package ? `实时版本来源：${config.npm.package}（${config.npm.tag}）。` : '留空时不显示 npm 徽章。';
  showError(null);
}
function accept(candidate) {
  const normalized = normalizeConfig(candidate);
  if (sourceKey(normalized) !== sourceKey(config)) { state = {}; generation++; $('data-status').textContent = '数据来源已修改，点击“刷新实时数据”读取当前状态。'; }
  config = normalized; render();
}
async function refresh() {
  if (!valid) return;
  const id = ++generation, requested = config;
  $('refresh').disabled = true; $('data-status').textContent = '正在读取 GitHub 和 npm 的实时数据。';
  try {
    const result = await fetchState(requested);
    if (id !== generation) return;
    state = result; render();
    $('data-status').textContent = `${config.github.repository} · ${config.github.workflow}：${state.build.value}${state.npm ? `；${config.npm.package}：${state.npm.value}` : ''}。${result.warnings.length ? '部分数据暂时不可用：' + result.warnings.join('；') : '刚刚更新。'}`;
  } catch (error) { if (id === generation) $('data-status').textContent = '读取失败：' + error.message; }
  finally { $('refresh').disabled = !valid; }
}
function download(content, name, type = 'text/plain') {
  const objectUrl = URL.createObjectURL(new Blob([content], { type }));
  const a = document.createElement('a'); a.href = objectUrl; a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
}
for (const [id, keys] of Object.entries(controls)) $(id).addEventListener('input', () => {
  const candidate = structuredClone(config); let target = candidate;
  for (const [fieldId, fieldKeys] of Object.entries(controls)) {
    target = candidate;
    for (const key of fieldKeys.slice(0, -1)) target = target[key];
    target[fieldKeys.at(-1)] = $(fieldId).value;
  }
  try { accept(candidate); } catch (error) { generation++; showError(error); $('data-status').textContent = '请先修正配置，再刷新实时数据。'; }
});
$('editor').addEventListener('submit', e => e.preventDefault());
$('refresh').addEventListener('click', refresh);
$('download-config').addEventListener('click', () => download(JSON.stringify(config, null, 2) + '\n', 'halio.config.json', 'application/json'));
$('download-template').addEventListener('click', async () => {
  try { const runtime = await runtimePromise; download(zipFiles(consumerFiles(config, state, runtime)), 'halio-badges-template.zip', 'application/zip'); notice('模板已下载。把文件放进仓库，提交后运行一次 Halio badges 工作流。'); }
  catch (error) { notice(error.message); }
});
$('copy-markdown').addEventListener('click', async () => {
  try { await navigator.clipboard.writeText(current.markdown); notice('README 代码已复制。'); }
  catch { $('markdown').focus(); $('markdown').select(); notice('请复制已选中的 README 代码。'); }
});
$('apply-json').addEventListener('click', () => {
  try { accept(JSON.parse($('json-config').value)); fillForm(); notice('JSON 配置已应用。'); }
  catch (error) { notice('JSON 未应用：' + error.message); }
});
$('import-config').addEventListener('click', () => $('import-file').click());
$('import-file').addEventListener('change', async () => {
  try {
    const file = $('import-file').files[0]; if (!file) return;
    if (file.size > 100000) throw new Error('配置文件过大。');
    accept(JSON.parse(await file.text())); fillForm(); notice('配置已导入。');
  } catch (error) { notice('导入失败：' + error.message); }
  finally { $('import-file').value = ''; }
});
try {
  const response = await fetch('./default-config.json'); if (!response.ok) throw new Error('默认配置加载失败。');
  config = normalizeConfig(await response.json()); fillForm(); render(); await refresh();
} catch (error) { showError(error); $('data-status').textContent = '页面未能完成初始化。'; }
