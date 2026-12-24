import { runPowerShell } from '../util/exec.mjs';

export const BROWSER_PROCESS_MAP = {
  'chrome.exe': { key: 'chrome', displayName: 'Google Chrome' },
  'msedge.exe': { key: 'edge', displayName: 'Microsoft Edge' },
};

function firstCapture(match) {
  if (!match) return null;
  return match[1] ?? match[2] ?? match[3] ?? null;
}

/**
 * Extract only the debugging/profile flags we need from a browser command line.
 * The full command line is intentionally not retained or emitted.
 */
export function parseBrowserFlags(commandLine) {
  if (!commandLine || typeof commandLine !== 'string') {
    return {
      childType: null,
      remoteDebuggingPort: null,
      remoteDebuggingAddress: null,
      remoteAllowOrigins: null,
      userDataDir: null,
      profileDirectory: null,
      headless: false,
    };
  }

  const portMatch = commandLine.match(/--remote-debugging-port(?:=|\s+)(\d+)/i);
  const addressMatch = commandLine.match(
    /--remote-debugging-address=(?:"([^"]+)"|'([^']+)'|([^\s"]+))/i
  );
  const originsMatch = commandLine.match(
    /--remote-allow-origins=(?:"([^"]+)"|'([^']+)'|([^\s"]+))/i
  );
  const userDataDirMatch = commandLine.match(
    /--user-data-dir=(?:"([^"]+)"|'([^']+)'|([^\s"]+))/i
  );
  const profileDirMatch = commandLine.match(
    /--profile-directory=(?:"([^"]+)"|'([^']+)'|([^\s"]+))/i
  );
  const typeMatch = commandLine.match(/--type=([^\s"]+)/i);

  const port = portMatch ? Number(portMatch[1]) : null;

  return {
    childType: typeMatch ? typeMatch[1] : null,
    remoteDebuggingPort: Number.isInteger(port) && port > 0 && port <= 65535 ? port : null,
    remoteDebuggingAddress: firstCapture(addressMatch),
    remoteAllowOrigins: firstCapture(originsMatch),
    userDataDir: firstCapture(userDataDirMatch),
    profileDirectory: firstCapture(profileDirMatch),
    headless: /--headless(?:=|\s|$)/i.test(commandLine),
  };
}

export function normalizeProcessRows(rows) {
  const list = Array.isArray(rows) ? rows : rows ? [rows] : [];
  const processes = [];

  for (const row of list) {
    const name = String(row?.Name ?? '').toLowerCase();
    const meta = BROWSER_PROCESS_MAP[name];
    if (!meta) continue;

    const flags = parseBrowserFlags(row?.CommandLine);
    processes.push({
      pid: Number(row.ProcessId),
      parentPid: Number(row.ParentProcessId),
      name,
      browser: meta.key,
      displayName: meta.displayName,
      executablePath: row?.ExecutablePath || null,
      flags,
      isMainProcess: !flags.childType,
    });
  }

  return processes;
}

export async function detectRunningBrowserProcesses({ timeoutMs = 10000 } = {}) {
  const script = `
$procs = @(Get-CimInstance Win32_Process -Filter "Name='chrome.exe' OR Name='msedge.exe'" -ErrorAction SilentlyContinue | Select-Object ProcessId, ParentProcessId, Name, ExecutablePath, CommandLine)
if ($procs.Count -eq 0) { '[]' } else { ConvertTo-Json -InputObject $procs -Depth 3 -Compress }
`;
  try {
    const { stdout } = await runPowerShell(script, { timeoutMs });
    const parsed = stdout ? JSON.parse(stdout) : [];
    const processes = normalizeProcessRows(parsed);
    return { processes, warning: null };
  } catch (error) {
    return {
      processes: [],
      warning: `Could not enumerate browser processes: ${error.message}`,
    };
  }
}
