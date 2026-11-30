import { readFile, writeFile, mkdir, rm, cp } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { normalizeConfig, renderSet } from '../src/core.mjs';
import { updateWorkflow } from '../src/template.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const check = process.argv.includes('--check');
const runtimeNames = ['package.json', 'LICENSE', 'bin/halio.mjs', 'src/core.mjs', 'src/data.mjs', 'src/template.mjs'];
const runtime = Object.fromEntries(await Promise.all(runtimeNames.map(async name => [name, await readFile(path.join(root, name), 'utf8')])));
const config = normalizeConfig(JSON.parse(await readFile(path.join(root, 'halio.config.json'), 'utf8')));
const generated = Object.fromEntries(Object.entries(runtime).map(([name, content]) => [`skills/halio-badges/assets/runtime/${name}`, content]));
generated['.github/workflows/halio-badges.yml'] = updateWorkflow(config, { command: 'node bin/halio.mjs generate --config halio.config.json' });
const readme = await readFile(path.join(root, 'README.md'), 'utf8');
generated['README.md'] = readme.replace(/<!-- halio:start -->[\s\S]*?<!-- halio:end -->/, `<!-- halio:start -->\n${renderSet(config).markdown}\n<!-- halio:end -->`);
let mismatch = false;
for (const [name, content] of Object.entries(generated)) {
  const destination = path.join(root, name);
  if (check) {
    let actual;
    try { actual = await readFile(destination, 'utf8'); } catch {}
    if (actual !== content) { console.error(`Out of date: ${name}`); mismatch = true; }
  } else {
    await mkdir(path.dirname(destination), { recursive: true }); await writeFile(destination, content);
  }
}
if (mismatch) { process.exitCode = 1; }
else if (check) console.log('Skill runtime and update workflow match their canonical sources.');
else {
  const dist = path.join(root, 'dist');
  await rm(dist, { recursive: true, force: true }); await mkdir(path.join(dist, 'runtime'), { recursive: true });
  for (const name of ['index.html', 'style.css', 'app.mjs']) await cp(path.join(root, 'web', name), path.join(dist, name));
  for (const name of ['core.mjs', 'data.mjs', 'template.mjs', 'zip.mjs']) await cp(path.join(root, 'src', name), path.join(dist, 'runtime', name));
  await writeFile(path.join(dist, 'runtime.json'), JSON.stringify(runtime));
  await writeFile(path.join(dist, 'default-config.json'), JSON.stringify(config, null, 2) + '\n');
  await writeFile(path.join(dist, '.nojekyll'), '');
  console.log('Built dist/ and synchronized the installable Skill.');
}
