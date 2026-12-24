import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);

export async function runPowerShell(script, { timeoutMs = 15000 } = {}) {
  const wrapped = `[Console]::OutputEncoding = [System.Text.Encoding]::UTF8\n${script}`;
  const { stdout, stderr } = await execFileAsync(
    'powershell.exe',
    ['-NoLogo', '-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-Command', wrapped],
    { timeout: timeoutMs, maxBuffer: 8 * 1024 * 1024, windowsHide: true }
  );
  return { stdout: stdout.trim(), stderr: stderr.trim() };
}

export async function runCommand(command, args = [], { timeoutMs = 10000 } = {}) {
  const { stdout, stderr } = await execFileAsync(command, args, {
    timeout: timeoutMs,
    maxBuffer: 4 * 1024 * 1024,
    windowsHide: true,
  });
  return { stdout: stdout.trim(), stderr: stderr.trim() };
}

export function escapePowerShellSingleQuoted(value) {
  return String(value).replace(/'/g, "''");
}
