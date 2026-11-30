import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_CONFIG, normalizeConfig, renderSet, renderSignature, renderBadge } from '../src/core.mjs';
import { workflowState, fetchState } from '../src/data.mjs';
import { updateWorkflow } from '../src/template.mjs';
import { zipFiles } from '../src/zip.mjs';

const config = () => normalizeConfig({ ...DEFAULT_CONFIG, github: { ...DEFAULT_CONFIG.github, repository: 'example/project' }, npm: { package: '@example/package', tag: 'next', label: 'npm' } });

test('approved signature remains text-only in both themes', () => {
  for (const theme of ['light', 'dark']) {
    const svg = renderSignature(config(), theme);
    assert.match(svg, /width="132" height="26"/);
    assert.match(svg, /rx="13"/);
    assert.doesNotMatch(svg, /<circle|<image|<g\b/);
    assert.match(svg, />HL<\/text>/);
    assert.match(svg, />open source<\/text>/);
  }
});

test('Unicode and XML-special text stays data instead of becoming SVG markup', () => {
  const c = config(); c.signature.name = '<潘&海>'; c.signature.message = '中文 "说明"';
  const result = renderSignature(c, 'light');
  assert.match(result, /&lt;潘&amp;海&gt;/);
  assert.match(result, /&quot;说明&quot;/);
  assert.doesNotMatch(result, /<潘/);
});

test('latest workflow failures never turn into passing badges', () => {
  assert.deepEqual(workflowState({ status: 'completed', conclusion: 'failure' }), { value: 'failing', status: 'failure' });
  assert.equal(workflowState({ status: 'completed', conclusion: 'success' }).value, 'passing');
  assert.equal(workflowState({ status: 'completed', conclusion: null }).value, 'unknown');
  assert.equal(workflowState({ status: 'in_progress' }).value, 'running');
  assert.equal(workflowState({ status: 'queued' }).value, 'queued');
  assert.equal(workflowState({ status: 'completed', conclusion: 'cancelled' }).status, 'warning');
  assert.equal(workflowState({ status: 'completed', conclusion: 'timed_out' }).status, 'failure');
  assert.equal(workflowState(null).value, 'no runs');
  assert.match(renderBadge(config(), 'light', 'build', 'failing', 'failure'), /#B91C1C/);
});

test('GitHub and npm are fetched independently, scoped names/tags encoded, token only sent to GitHub', async () => {
  const requests = [];
  const result = await fetchState(config(), { token: 'test-token', fetchImpl: async (url, options) => {
    requests.push({ url, options });
    return { ok: true, json: async () => url.includes('api.github.com') ? { workflow_runs: [{ status: 'completed', conclusion: 'failure', html_url: 'https://github.com/example/project/actions/runs/42' }] } : { version: '2.1.0-beta.3' } };
  } });
  assert.equal(result.build.value, 'failing'); assert.equal(result.npm.value, 'v2.1.0-beta.3');
  const registry = requests.find(r => r.url.includes('registry.npmjs.org'));
  assert.match(registry.url, /%40example%2Fpackage\/next/);
  assert.equal(registry.options.headers.Authorization, undefined);
  assert.equal(requests.find(r => r.url.includes('api.github.com')).options.headers.Authorization, 'Bearer test-token');
});

test('rate limits, missing packages, timeouts and invalid payloads remain unavailable', async () => {
  for (const failure of ['http', 'timeout', 'invalid']) {
    const result = await fetchState(config(), { fetchImpl: async url => {
      if (failure === 'timeout') throw new Error('Timed out');
      if (failure === 'invalid') return { ok: true, json: async () => ({}) };
      return { ok: false, status: url.includes('github') ? 403 : 404 };
    } });
    assert.equal(result.build.status, 'unavailable'); assert.equal(result.npm.status, 'unavailable');
    assert.notEqual(result.build.value, 'passing'); assert.equal(result.warnings.length, 2);
  }
});

test('GitHub theme markup and portable picture markup select the same SVG pair', () => {
  const c = config(); const github = renderSet(c);
  assert.match(github.markdown, /#gh-light-mode-only/); assert.match(github.markdown, /#gh-dark-mode-only/);
  assert.match(github.files['light/build.svg'], /unavailable/);
  c.markdownStyle = 'picture'; const picture = renderSet(c);
  assert.match(picture.markdown, /prefers-color-scheme: dark/);
  assert.equal(picture.files['dark/signature.svg'], github.files['dark/signature.svg']);
  c.markdownStyle = 'github';
  assert.equal(renderSet(c, { build: { value: 'passing', status: 'success' }, npm: { value: 'v2.0.0', status: 'neutral' } }).markdown, github.markdown);
});

test('optional npm, custom static badges, validation and output paths', () => {
  const c = config(); c.npm.package = ''; c.extra = [{ id: 'docs', label: 'docs', value: 'guide', url: 'https://example.com' }];
  const result = renderSet(c); assert.equal(result.files['light/npm.svg'], undefined); assert.ok(result.files['dark/docs.svg']);
  for (const dir of ['../outside', '/tmp/out', '.git/assets', 'a/../../out']) assert.throws(() => normalizeConfig({ ...c, outputDir: dir }));
  assert.throws(() => normalizeConfig({ ...c, signature: { ...c.signature, url: 'javascript:alert(1)' } }));
  assert.throws(() => normalizeConfig({ ...c, extra: [{ id: 'build', label: 'x', value: 'x' }] }));
  assert.throws(() => normalizeConfig({ ...c, github: { ...c.github, workflow: 'halio-badges.yml' } }));
});

test('updater monitors the chosen workflow, writes only generated assets and avoids the triggering code checkout', () => {
  const result = updateWorkflow(config());
  assert.match(result, /workflows: \["CI"\]/);
  assert.match(result, /types: \[requested, in_progress, completed\]/);
  assert.match(result, /ref: "main"/);
  assert.doesNotMatch(result, /head_sha|pull_request_target/);
  assert.match(result, /git add -- "\$BADGE_DIRECTORY"/);
  assert.match(result, /\[skip ci\]/);
  assert.match(result, /actions: read/);
});

test('ZIP exports contain deterministic UTF-8 entries and reject path traversal', () => {
  const files = { '配置.json': '{"name":"海"}', 'light/signature.svg': renderSignature(config(), 'light') };
  const a = zipFiles(files), b = zipFiles(files);
  assert.deepEqual(a, b); assert.equal(new DataView(a.buffer).getUint32(0, true), 0x04034b50);
  assert.throws(() => zipFiles({ '../escape': 'x' }));
});
