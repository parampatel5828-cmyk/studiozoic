import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const AGENT_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

export function loadConfig(configPath = process.env.STUDIOZOIC_AGENT_CONFIG) {
  const resolved = configPath
    ? path.resolve(configPath)
    : path.join(AGENT_ROOT, 'config', 'default.json');
  const parsed = JSON.parse(fs.readFileSync(resolved, 'utf8'));
  return { ...parsed, _configPath: resolved };
}
