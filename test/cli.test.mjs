import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile, writeFile, readdir, mkdir, symlink, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { DEFAULT_CONFIG, normalizeConfig, renderSet } from '../src/core.mjs';
import { consumerFiles } from '../src/template.mjs';
import { zipFiles } from '../src/zip.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const cli = path.join(root, 'bin/halio.mjs');
const runtimeNames = ['package.json', 'LICENSE', 'bin/halio.mjs', 'src/core.mjs', 'src/data.mjs', 'src/template.mjs'];
const runtime = Object.fromEntries(await Promise.all(runtimeNames.map(async name => [name, await readFile(path.join(root, name), 'utf8')])));
const config = normalizeConfig({ ...DEFAULT_CONFIG, github: { ...DEFAULT_CONFIG.github, repository: 'example/project' }, npm: { package: 'test-package' } });

test('manual CLI, web template exporter and installed Skill produce byte-identical SVGs', async t => {
  const project = await mkdtemp(path.join(tmpdir(), 'halio-parity-'));
  t.after(() => rm(project, { recursive: true, force: true }));
  const configFile = path.join(project, 'input.json'); await writeFile(configFile, JSON.stringify(config));
  const init = spawnSync(process.execPath, [cli, 'init', '--project', project, '--config', configFile, '--offline'], { encoding: 'utf8' });
  assert.equal(init.status, 0, init.stderr);
  const expected = consumerFiles(config, {}, runtime);
  for (const [name, content] of Object.entries(expected)) assert.equal(await readFile(path.join(project, name), 'utf8'), content, name);
  const installed = path.join(project, '.halio/runtime/bin/halio.mjs');
  const generated = spawnSync(process.execPath, [installed, 'generate', '--config', path.join(project, '.halio/config.json'), '--offline'], { encoding: 'utf8' });
  assert.equal(generated.status, 0, generated.stderr);
  for (const [name, content] of Object.entries(renderSet(config).files)) assert.equal(await readFile(path.join(project, '.badges', name), 'utf8'), content);
  const skill = path.join(root, 'skills/halio-badges/scripts/halio.mjs');
  const fromSkill = spawnSync(process.execPath, [skill, 'generate', '--config', path.join(project, '.halio/config.json'), '--offline'], { encoding: 'utf8' });
  assert.equal(fromSkill.status, 0, fromSkill.stderr);
  for (const [name, content] of Object.entries(renderSet(config).files)) assert.equal(await readFile(path.join(project, '.badges', name), 'utf8'), content);
  // Python's independent standard ZIP reader validates every CRC and Unicode name.
  const zip = path.join(project, 'template.zip'); await writeFile(zip, zipFiles(expected));
  const unzip = spawnSync('python3', ['-c', 'import zipfile,sys; z=zipfile.ZipFile(sys.argv[1]); assert z.testzip() is None; assert ".halio/config.json" in z.namelist()', zip], { encoding: 'utf8' });
  assert.equal(unzip.status, 0, unzip.stderr);
});

test('init detects conflicts before changing an existing project', async t => {
  const project = await mkdtemp(path.join(tmpdir(), 'halio-conflict-')); t.after(() => rm(project, { recursive: true, force: true }));
  await mkdir(path.join(project, '.halio')); await writeFile(path.join(project, '.halio/config.json'), 'keep me');
  const result = spawnSync(process.execPath, [cli, 'init', '--project', project, '--repo', 'example/project', '--offline'], { encoding: 'utf8' });
  assert.equal(result.status, 1); assert.match(result.stderr, /preserved/);
  assert.equal(await readFile(path.join(project, '.halio/config.json'), 'utf8'), 'keep me');
  assert.deepEqual(await readdir(project), ['.halio']);
});

test('generation cannot follow a badge-directory symlink outside the project', async t => {
  const project = await mkdtemp(path.join(tmpdir(), 'halio-link-')), outside = await mkdtemp(path.join(tmpdir(), 'halio-outside-'));
  t.after(async () => { await rm(project, { recursive: true, force: true }); await rm(outside, { recursive: true, force: true }); });
  await symlink(outside, path.join(project, '.badges'));
  await writeFile(path.join(project, 'halio.json'), JSON.stringify(config));
  const result = spawnSync(process.execPath, [cli, 'generate', '--config', path.join(project, 'halio.json'), '--offline'], { encoding: 'utf8' });
  assert.equal(result.status, 1); assert.match(result.stderr, /symlink outside/); assert.deepEqual(await readdir(outside), []);
});
