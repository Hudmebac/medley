// Reads simple KEY=VALUE lines from electron-builder.env (ignored by Git).
// Existing environment variables win over the file.
import fs from 'node:fs';
import path from 'node:path';

export function loadEnvFile(root, env = process.env) {
  const envPath = path.join(root, 'electron-builder.env');
  if (!fs.existsSync(envPath)) return [];
  const loaded = [];
  for (const line of fs.readFileSync(envPath, 'utf8').split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eq = trimmed.indexOf('=');
    if (eq <= 0) continue;
    const key = trimmed.slice(0, eq).trim();
    let value = trimmed.slice(eq + 1).trim();
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
      value = value.slice(1, -1);
    }
    if (env[key] === undefined) {
      env[key] = value;
      loaded.push(key);
    }
  }
  return loaded;
}
