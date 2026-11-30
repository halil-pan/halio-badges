import { access, cp, mkdir } from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';
const source = fileURLToPath(new URL('../skills/halio-badges/', import.meta.url));
const target = path.join(process.env.CODEX_HOME || path.join(os.homedir(), '.codex'), 'skills', 'halio-badges');
try { await access(target); console.error(`Skill already exists at ${target}. Review your existing version before replacing it.`); process.exitCode = 1; }
catch (error) {
  if (error.code !== 'ENOENT') throw error;
  await mkdir(path.dirname(target), { recursive: true }); await cp(source, target, { recursive: true, errorOnExist: true, force: false });
  console.log(`Installed $halio-badges at ${target}. Start a new Codex chat to discover it.`);
}
