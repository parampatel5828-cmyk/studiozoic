import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { runCommand, runPowerShell } from '../util/exec.mjs';

export function parseDevToolsActivePortContent(content) {
  const lines = String(content ?? '')
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
  if (lines.length === 0) {
    return { valid: false, reason: 'empty_file', port: null, browserPath: null };
  }
  const port = Number(lines[0]);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    return { valid: false, reason: 'invalid_port', port: null, browserPath: null };
  }
  const browserPath = lines[1]?.startsWith('/devtools/') ? lines[1] : null;
  return { valid: true, port, browserPath, reason: null };
}

export function readDevToolsActivePort(userDataDir) {
  const filePath = path.join(userDataDir, 'DevToolsActivePort');
  try {
    const content = fs.readFileSync(filePath, 'utf8');
    const parsed = parseDevToolsActivePortContent(content);
    const stat = fs.statSync(filePath);
    return {
      exists: true,
      filePath,
      modifiedAt: stat.mtime.toISOString(),
      ...parsed,
    };
  } catch (error) {
    return {
      exists: false,
      filePath,
      modifiedAt: null,
      valid: false,
      port: null,
      browserPath: null,
      reason: error.code === 'ENOENT' ? 'not_found' : error.message,
    };
  }
}

export function defaultUserDataDirs(config, env = process.env) {
  const localAppData = env.LOCALAPPDATA || path.join(os.homedir(), 'AppData', 'Local');
  const result = [];
  for (const [processName, definition] of Object.entries(config.browsers ?? {})) {
    const key = processName.toLowerCase().startsWith('msedge') ? 'edge' : 'chrome';
    for (const relativePath of definition.userDataRelativePaths ?? []) {
      result.push({
        browser: key,
        path: path.join(localAppData, ...relativePath.split('/')),
        source: 'default_profile_path',
      });
    }
  }
  return result;
}

export function collectUserDataDirs({ config, processes = [], env = process.env }) {
  const entries = defaultUserDataDirs(config, env);
  for (const proc of processes) {
    if (!proc.isMainProcess || !proc.flags.userDataDir) continue;
    entries.push({
      browser: proc.browser,
      path: path.resolve(proc.flags.userDataDir),
      source: `process_flag:${proc.pid}`,
    });
  }
  const seen = new Set();
  return entries.filter((entry) => {
    const key = path.resolve(entry.path).toLowerCase();
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

export function parseListenerRows(raw) {
  const list = Array.isArray(raw) ? raw : raw ? [raw] : [];
  return list
    .map((row) => ({
      localAddress: row?.LocalAddress ?? null,
      port: Number(row?.LocalPort),
      pid: Number(row?.OwningProcess),
    }))
    .filter(
      (row) =>
        Number.isInteger(row.port) && row.port > 0 && row.port <= 65535 && Number.isInteger(row.pid)
    );
}

export function parseNetstatOutput(text) {
  const listeners = [];
  for (const line of String(text ?? '').split(/\r?\n/)) {
    const parts = line.trim().split(/\s+/);
    if (parts.length < 5) continue;
    if (parts[0].toUpperCase() !== 'TCP') continue;
    if (!/LISTEN/i.test(parts[3])) continue;
    const local = parts[1];
    const port = Number(local.slice(local.lastIndexOf(':') + 1));
    const pid = Number(parts[4]);
    if (!Number.isInteger(port) || port < 1 || port > 65535 || !Number.isInteger(pid)) continue;
    const address = local.slice(0, local.lastIndexOf(':')).replace(/^\[|\]$/g, '');
    listeners.push({ localAddress: address, port, pid });
  }
  return listeners;
}

export async function getListeningTcpPorts({ timeoutMs = 10000 } = {}) {
  const script = `
$c = @(Get-NetTCPConnection -State Listen -ErrorAction SilentlyContinue | Select-Object LocalAddress, LocalPort, OwningProcess)
if ($c.Count -eq 0) { '[]' } else { ConvertTo-Json -InputObject $c -Compress }
`;
  try {
    const { stdout } = await runPowerShell(script, { timeoutMs });
    const parsed = stdout ? JSON.parse(stdout) : [];
    const listeners = parseListenerRows(parsed);
    return { listeners, method: 'Get-NetTCPConnection', warning: null };
  } catch {
    try {
      const { stdout } = await runCommand('netstat', ['-ano', '-p', 'tcp'], { timeoutMs });
      return { listeners: parseNetstatOutput(stdout), method: 'netstat', warning: null };
    } catch (error) {
      return {
        listeners: [],
        method: 'none',
        warning: `Could not enumerate listening TCP ports: ${error.message}`,
      };
    }
  }
}

export function classifyHttpProbe({ statusCode = null, ok = false, parseError = false, error = null }) {
  if (error) {
    const code = error.code || error.name || '';
    if (/abort|timeout/i.test(String(code)) || /timed out/i.test(String(error.message || ''))) {
      return 'timeout';
    }
    return 'connection_failed';
  }
  if (ok && !parseError) return 'http_ready';
  if (statusCode === 200 && parseError) return 'invalid_response';
  if (statusCode === 401) return 'authentication_required';
  if (statusCode === 403) return 'forbidden';
  if (statusCode === 404) return 'approval_or_not_exposed';
  return 'http_error';
}

function formatProbeError(error) {
  const causeCode = error?.cause?.code || error?.cause?.errno;
  const code = causeCode || error?.code || error?.name || 'UNKNOWN';
  const message = error?.cause?.message || error?.message || String(error);
  return `${code}: ${message}`;
}

export async function probeDevToolsHttp(port, { timeoutMs = 1500, host = '127.0.0.1' } = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  const url = `http://${host}:${port}/json/version`;
  try {
    const response = await fetch(url, {
      method: 'GET',
      headers: { Accept: 'application/json' },
      signal: controller.signal,
    });
    const body = await response.text();
    let version = null;
    let parseError = false;
    if (response.ok) {
      try {
        const parsed = JSON.parse(body);
        version = {
          browser: parsed.Browser ?? null,
          protocolVersion: parsed['Protocol-Version'] ?? null,
        };
      } catch {
        parseError = true;
      }
    }
    const classification = classifyHttpProbe({
      statusCode: response.status,
      ok: response.ok,
      parseError,
    });
    return {
      port,
      host,
      url,
      attempted: true,
      statusCode: response.status,
      ok: classification === 'http_ready',
      classification,
      version: classification === 'http_ready' ? version : null,
      error: null,
    };
  } catch (error) {
    const classification = classifyHttpProbe({ error });
    return {
      port,
      host,
      url,
      attempted: true,
      statusCode: null,
      ok: false,
      classification,
      version: null,
      error: formatProbeError(error),
    };
  } finally {
    clearTimeout(timer);
  }
}
