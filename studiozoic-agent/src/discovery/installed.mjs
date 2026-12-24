import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { escapePowerShellSingleQuoted, runPowerShell } from '../util/exec.mjs';

export function browserExecutableCandidates(env = process.env) {
  const programFiles = env.ProgramFiles || 'C:\\Program Files';
  const programFilesX86 = env['ProgramFiles(x86)'] || 'C:\\Program Files (x86)';
  const localAppData = env.LOCALAPPDATA || path.join(os.homedir(), 'AppData', 'Local');

  return {
    chrome: [
      path.join(programFiles, 'Google', 'Chrome', 'Application', 'chrome.exe'),
      path.join(programFilesX86, 'Google', 'Chrome', 'Application', 'chrome.exe'),
      path.join(localAppData, 'Google', 'Chrome', 'Application', 'chrome.exe'),
    ],
    edge: [
      path.join(programFilesX86, 'Microsoft', 'Edge', 'Application', 'msedge.exe'),
      path.join(programFiles, 'Microsoft', 'Edge', 'Application', 'msedge.exe'),
      path.join(localAppData, 'Microsoft', 'Edge', 'Application', 'msedge.exe'),
    ],
  };
}

function uniqueExisting(paths) {
  const seen = new Set();
  const found = [];
  for (const candidate of paths) {
    const key = candidate.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    if (fs.existsSync(candidate)) found.push(candidate);
  }
  return found;
}

export async function detectInstalledBrowsers({ env = process.env, timeoutMs = 10000 } = {}) {
  const candidates = browserExecutableCandidates(env);
  const existing = {
    chrome: uniqueExisting(candidates.chrome),
    edge: uniqueExisting(candidates.edge),
  };
  const allPaths = [...existing.chrome, ...existing.edge];

  let versions = new Map();
  if (allPaths.length > 0) {
    const quoted = allPaths.map((p) => `'${escapePowerShellSingleQuoted(p)}'`).join(',');
    const script = `
$paths = @(${quoted})
$out = @()
foreach ($p in $paths) {
  if (Test-Path -LiteralPath $p) {
    $out += [pscustomobject]@{
      Path = $p
      Version = (Get-Item -LiteralPath $p).VersionInfo.ProductVersion
    }
  }
}
if ($out.Count -eq 0) { '[]' } else { ConvertTo-Json -InputObject $out -Compress }
`;
    try {
      const { stdout } = await runPowerShell(script, { timeoutMs });
      const rows = stdout ? JSON.parse(stdout) : [];
      const list = Array.isArray(rows) ? rows : [rows];
      versions = new Map(list.map((r) => [String(r.Path).toLowerCase(), r.Version || null]));
    } catch {
      // Version lookup is optional; installation existence is still useful.
    }
  }

  const build = (paths) =>
    paths.map((p) => ({
      path: p,
      version: versions.get(p.toLowerCase()) ?? null,
    }));

  return {
    chrome: build(existing.chrome),
    edge: build(existing.edge),
  };
}
