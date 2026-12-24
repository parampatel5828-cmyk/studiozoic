#!/usr/bin/env node
/**
 * Isolated smoke test for Playwright CDP connection + tab enumeration.
 *
 * IMPORTANT: This script deliberately launches its OWN headless browser with a
 * unique temporary user-data-dir and a temporary debugging port. Its result
 * proves only that the CDP client code works. It is NOT evidence that the
 * user's existing Chrome/Edge session can be accessed, and it never touches
 * any existing browser process or profile.
 */
import { spawn } from 'node:child_process';
import fs from 'node:fs/promises';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import {
  safeDisconnect,
  connectToExistingBrowser,
  enumerateTabs,
} from '../src/connection/cdp.mjs';
import { probeDevToolsHttp } from '../src/discovery/endpoints.mjs';
import { detectInstalledBrowsers } from '../src/discovery/installed.mjs';
import { runCommand } from '../src/util/exec.mjs';

const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function getFreePort() {
  return new Promise((resolve, reject) => {
    const server = net.createServer();
    server.unref();
    server.on('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      server.close(() => resolve(port));
    });
  });
}

async function waitForDevTools(port, child, timeoutMs = 15000) {
  const deadline = Date.now() + timeoutMs;
  let lastProbe = null;
  while (Date.now() < deadline) {
    if (child.exitCode !== null) {
      throw new Error(`Isolated browser exited early with code ${child.exitCode}`);
    }
    lastProbe = await probeDevToolsHttp(port, { timeoutMs: 600 });
    if (lastProbe.ok) return lastProbe;
    await delay(250);
  }
  throw new Error(
    `Isolated browser DevTools endpoint did not become ready: ${lastProbe?.classification ?? 'unknown'}${lastProbe?.error ? ` (${lastProbe.error})` : ''}`
  );
}

async function killOwnedProcessTree(pid) {
  try {
    await runCommand('taskkill', ['/PID', String(pid), '/T', '/F'], { timeoutMs: 10000 });
  } catch {
    // Process may already have exited.
  }
}

async function main() {
  const result = {
    smokeTest: 'isolated-browser-cdp',
    isolated: true,
    existingSessionUsed: false,
    userBrowserTouched: false,
    passed: false,
  };

  let tempDir = null;
  let child = null;
  let browser = null;
  let port = null;

  try {
    const installed = await detectInstalledBrowsers();
    const executable =
      installed.chrome[0]?.path ||
      installed.edge[0]?.path ||
      null;
    if (!executable) {
      throw new Error('No installed Chrome or Edge executable found for isolated smoke test');
    }
    result.executable = executable;

    // Prefer D: for temporary profiles (C: is nearly full on this machine).
    const dTempRoot = 'D:\\studiozoic-agent-tmp';
    let tempBase = os.tmpdir();
    try {
      await fs.mkdir(dTempRoot, { recursive: true });
      tempBase = dTempRoot;
    } catch {
      // Fall back to the system temp directory.
    }
    tempDir = await fs.mkdtemp(path.join(tempBase, 'studiozoic-agent-smoke-'));
    port = await getFreePort();
    result.endpoint = `http://127.0.0.1:${port}`;
    result.temporaryProfile = path.basename(tempDir);

    const args = [
      '--headless=new',
      '--disable-gpu',
      '--no-first-run',
      '--no-default-browser-check',
      '--disable-extensions',
      '--disable-background-networking',
      '--disable-sync',
      '--disable-default-apps',
      '--mute-audio',
      '--hide-scrollbars',
      '--remote-debugging-address=127.0.0.1',
      `--remote-debugging-port=${port}`,
      `--user-data-dir=${tempDir}`,
      'about:blank',
    ];

    child = spawn(executable, args, {
      stdio: 'ignore',
      windowsHide: true,
    });
    result.isolatedProcessPid = child.pid;

    const httpProbe = await waitForDevTools(port, child);
    result.httpProbe = httpProbe;

    const connection = await connectToExistingBrowser(result.endpoint, { timeoutMs: 5000 });
    browser = connection.browser;
    result.browserVersion = browser.version();
    result.contexts = browser.contexts().length;

    const context = browser.contexts()[0];
    if (!context) throw new Error('Isolated browser has no default context');
    const page1 =
      context.pages()[0] ||
      (await context.newPage());
    await page1.goto(
      'data:text/html;charset=utf-8,' +
        encodeURIComponent(
          '<!doctype html><title>Studiozoic isolated smoke 1</title><h1>isolated smoke one</h1>'
        )
    );
    const page2 = await context.newPage();
    await page2.goto(
      'data:text/html;charset=utf-8,' +
        encodeURIComponent(
          '<!doctype html><title>Studiozoic isolated smoke 2</title><h1>isolated smoke two</h1>'
        )
    );

    const enumerated = await enumerateTabs(browser);
    result.tabCount = enumerated.tabCount;
    result.tabs = enumerated.tabs;
    result.cdpPageTargetCount = enumerated.cdpPageTargetCount;
    result.cdpTargetError = enumerated.cdpTargetError;

    await safeDisconnect(browser);
    browser = null;
    await delay(300);
    result.disconnectKeptIsolatedBrowserAlive = child.exitCode === null;

    const titles = result.tabs.map((t) => t.title);
    result.passed =
      result.tabCount === 2 &&
      titles.includes('Studiozoic isolated smoke 1') &&
      titles.includes('Studiozoic isolated smoke 2');
    if (!result.passed) {
      result.error = 'Expected two isolated pages with known titles via CDP';
    }
  } catch (error) {
    result.passed = false;
    result.error = error.message;
  } finally {
    if (browser) {
      await safeDisconnect(browser);
    }
    if (child && child.pid) {
      const alive = child.exitCode === null;
      if (alive) await killOwnedProcessTree(child.pid);
      await delay(400);
    }
    if (tempDir) {
      try {
        await fs.rm(tempDir, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
        result.temporaryProfileCleaned = true;
      } catch (error) {
        result.temporaryProfileCleaned = false;
        result.cleanupWarning = error.message;
      }
    }
    result.cleanedUp = true;
  }

  process.stdout.write(`${JSON.stringify(result, null, 2)}\n`);
  process.exitCode = result.passed ? 0 : 1;
}

await main();
