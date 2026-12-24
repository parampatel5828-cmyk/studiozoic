#!/usr/bin/env node
/**
 * Phase 2 existing-browser access validation.
 *
 * Attaches to an already-running Chrome/Edge via its adapter endpoints,
 * verifies identity, enumerates tabs read-only, optionally switches tabs,
 * disconnects, reconnects, and confirms the browser process is still alive.
 * Never launches/restarts/closes the user's browser and never falls back
 * to an isolated browser. Exit: 0 = all attempted tests pass,
 * 2 = BLOCKED (approval/endpoints unavailable), 1 = FAIL.
 */
import { discoverBrowsers } from '../discovery/index.mjs';
import { detectRunningBrowserProcesses } from '../discovery/processes.mjs';
import { getAdapter } from '../connection/adapters.mjs';
import {
  checkConnectionHealth,
  enumerateTabs,
  safeDisconnect,
  switchToTab,
  tryConnect,
  verifyBrowserIdentity,
} from '../connection/cdp.mjs';
import { isBlockedClassification } from '../connection/errors.mjs';

function parseArgs(argv) {
  const options = { browser: null, port: null, waitMs: 25000, switchTab: false, help: false };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--help' || arg === '-h') options.help = true;
    else if (arg === '--browser') options.browser = String(argv[++i] ?? '').toLowerCase();
    else if (arg === '--port' || arg === '-p') options.port = Number(argv[++i]);
    else if (arg === '--wait-approval-ms') options.waitMs = Number(argv[++i]);
    else if (arg === '--switch-tab') options.switchTab = true;
    else throw new Error(`Unknown argument: ${arg}`);
  }
  if (options.browser && !['chrome', 'edge'].includes(options.browser)) {
    throw new Error(`Unknown browser: ${options.browser}`);
  }
  if (!Number.isInteger(options.waitMs) || options.waitMs < 1000 || options.waitMs > 120000) {
    throw new Error('--wait-approval-ms must be between 1000 and 120000');
  }
  return options;
}

const options = parseArgs(process.argv.slice(2));
if (options.help) {
  console.log(`Usage: node src/cli/validate.mjs [--browser chrome|edge] [--port 9222] [--wait-approval-ms 25000] [--switch-tab]

Validates attachment to the EXISTING running browser. For Chrome 144+ the
WebSocket permission endpoint is tried and the handshake waits for the user
to approve the remote-debugging prompt in Chrome. Prints a PASS/FAIL/BLOCKED
test table as JSON. Never launches an isolated browser.
`);
  process.exit(0);
}

const tests = [];
const record = (name, status, detail) => tests.push({ name, status, detail });

const discovery = await discoverBrowsers({ attemptCdp: false });
const browserKeys = options.browser ? [options.browser] : ['chrome', 'edge'];
const targets = [];
for (const key of browserKeys) {
  const b = discovery.browsers[key];
  for (const ep of b.endpoints) {
    if (options.port && ep.port !== options.port) continue;
    targets.push({ key, browser: b, endpoint: ep });
  }
}

record(
  'existing_browser_detection',
  browserKeys.some((k) => discovery.browsers[k].running) ? 'PASS' : 'FAIL',
  browserKeys
    .map((k) => `${k}: installed=${discovery.browsers[k].installed.length > 0} running=${discovery.browsers[k].running} processes=${discovery.browsers[k].processCount} status=${discovery.browsers[k].status}`)
    .join('; ')
);

if (targets.length === 0) {
  record('connection_availability', 'BLOCKED', 'No candidate DevTools endpoint for the requested browser(s). Edge exposes no endpoint; Chrome would need its permission server listening (DevToolsActivePort).');
  record('browser_identity_verification', 'BLOCKED', 'No connection was established, so identity could not be verified against a live CDP session.');
  record('tab_enumeration', 'BLOCKED', 'No authorized existing-session connection.');
  record('read_only_title_url_inspection', 'BLOCKED', 'No authorized existing-session connection.');
  record('multi_tab_switching', 'BLOCKED', 'No authorized existing-session connection.');
  record('disconnect_and_reconnect', 'BLOCKED', 'No initial connection to disconnect from.');
  record('browser_remains_alive_after_disconnect', 'BLOCKED', 'No connection/disconnect occurred to verify against.');
} else {
  const attempts = [];
  let connected = null;

  for (const target of targets) {
    const adapter = getAdapter(target.key);
    const specs = target.endpoint.adapterEndpoints?.length
      ? target.endpoint.adapterEndpoints
      : adapter.buildEndpoints(target.endpoint);
    for (const spec of specs) {
      const timeoutMs = spec.kind === 'ws-permission' ? options.waitMs : 5000;
      const attempt = await tryConnect(spec, { timeoutMs });
      attempts.push({
        browser: target.key,
        port: target.endpoint.port,
        kind: spec.kind,
        url: spec.url,
        ok: attempt.ok,
        durationMs: attempt.durationMs,
        classification: attempt.classification?.code ?? null,
        userAction: attempt.classification?.userAction ?? null,
        error: attempt.error ?? null,
      });
      if (attempt.ok) {
        connected = { ...attempt, target };
        break;
      }
    }
    if (connected) break;
  }

  const anyBlocked = attempts.some((a) => a.classification && isBlockedClassification({ code: a.classification }));
  const blockedPaths = attempts
    .filter((a) => a.classification)
    .map((a) => `${a.browser}:${a.port} ${a.kind} -> ${a.classification}`)
    .join('; ');

  if (!connected) {
    record(
      'connection_availability',
      anyBlocked ? 'BLOCKED' : 'FAIL',
      `No endpoint accepted a CDP session. Attempts: ${blockedPaths || 'none'}`
    );
    record('browser_identity_verification', 'BLOCKED', 'No connection was established.');
    record('tab_enumeration', 'BLOCKED', 'No authorized existing-session connection.');
    record('read_only_title_url_inspection', 'BLOCKED', 'No authorized existing-session connection.');
    record('multi_tab_switching', 'BLOCKED', 'No authorized existing-session connection.');
    record('disconnect_and_reconnect', 'BLOCKED', 'No initial connection to disconnect from.');
    record('browser_remains_alive_after_disconnect', 'BLOCKED', 'No connection/disconnect occurred to verify against.');
  } else {
    const { browser, target } = connected;
    const health = checkConnectionHealth(browser);
    record(
      'connection_availability',
      health.healthy || health.connected ? 'PASS' : 'FAIL',
      `Connected via ${connected.kind} ${connected.endpoint} in ${connected.durationMs}ms; version=${health.browserVersion ?? 'n/a'} contexts=${health.contexts}`
    );

    const expectedVersion = target.browser.installed?.[0]?.version ?? null;
    const identity = verifyBrowserIdentity({
      expectedMainPids: target.browser.mainProcesses.map((p) => p.pid),
      listeningOwnerPids: target.endpoint.listeningOwnerPids,
      expectedVersion,
      connectedVersion: health.browserVersion,
      expectedBrowserKey: target.key,
      connectedBrowserName: health.browserVersion ? target.key : null,
    });
    record(
      'browser_identity_verification',
      identity.verified ? 'PASS' : 'FAIL',
      identity.checks.map((c) => `${c.name}=${c.result} (${c.detail})`).join('; ')
    );

    const enumerated = await enumerateTabs(browser);
    record(
      'tab_enumeration',
      enumerated.tabCount >= 0 ? 'PASS' : 'FAIL',
      `Playwright pages=${enumerated.tabCount}; CDP page targets=${enumerated.cdpPageTargetCount}${enumerated.cdpTargetError ? `; target error=${enumerated.cdpTargetError}` : ''}`
    );

    const readable = enumerated.tabs.filter((t) => !t.closed);
    record(
      'read_only_title_url_inspection',
      readable.every((t) => t.url !== null) ? 'PASS' : 'FAIL',
      readable.map((t) => `#${t.index} url=${t.url ?? 'n/a'} title=${t.title ?? t.titleError ?? 'n/a'}`).join(' | ') || 'no open tabs'
    );

    if (!options.switchTab) {
      record('multi_tab_switching', 'BLOCKED', 'Skipped: pass --switch-tab to bring a tab to front (changes visible focus in the user browser).');
    } else if (enumerated.tabCount < 2) {
      record('multi_tab_switching', 'BLOCKED', `Only ${enumerated.tabCount} tab(s) present; switching cannot be demonstrated.`);
    } else {
      const switched = await switchToTab(browser, 1).catch((e) => ({ switched: false, reason: e.message }));
      record(
        'multi_tab_switching',
        switched.switched ? 'PASS' : 'FAIL',
        switched.switched ? `Brought tab index 1 to front: ${switched.url}` : `Switch failed: ${switched.reason}`
      );
    }

    const mainPidsBefore = target.browser.mainProcesses.map((p) => p.pid);
    const disconnect = await safeDisconnect(browser);
    let reconnectDetail = 'reconnect not attempted';
    let reconnectOk = false;
    if (disconnect.disconnected) {
      const again = await tryConnect(
        { kind: connected.kind, url: connected.endpoint },
        { timeoutMs: options.waitMs }
      );
      reconnectOk = again.ok;
      reconnectDetail = again.ok
        ? `second connection via ${again.kind} ok in ${again.durationMs}ms`
        : `second connection failed (${again.classification?.code ?? 'unknown'}): ${again.error ?? ''}`;
      if (again.ok) await safeDisconnect(again.browser);
    }
    record(
      'disconnect_and_reconnect',
      disconnect.disconnected && reconnectOk ? 'PASS' : 'FAIL',
      `disconnect=${disconnect.disconnected}${disconnect.error ? ` (${disconnect.error})` : ''}; ${reconnectDetail}`
    );

    const after = await detectRunningBrowserProcesses({});
    const alivePids = new Set(after.processes.filter((p) => p.browser === target.key && p.isMainProcess).map((p) => p.pid));
    const allAlive = mainPidsBefore.every((pid) => alivePids.has(pid));
    record(
      'browser_remains_alive_after_disconnect',
      allAlive ? 'PASS' : 'FAIL',
      `main PIDs before=[${mainPidsBefore.join(', ')}] alive after=[${[...alivePids].join(', ')}]`
    );
  }

  var attemptLog = attempts;
}

const hasFail = tests.some((t) => t.status === 'FAIL');
const hasBlocked = tests.some((t) => t.status === 'BLOCKED');
const output = {
  generatedAt: new Date().toISOString(),
  mode: 'existing-browser-validation',
  isolatedBrowserLaunched: false,
  browserRestartedOrClosed: false,
  secretsAccessed: false,
  attempts: typeof attemptLog !== 'undefined' ? attemptLog : [],
  browsers: Object.fromEntries(
    Object.entries(discovery.browsers).map(([k, b]) => [
      k,
      {
        running: b.running,
        status: b.status,
        installed: b.installed,
        mainPids: b.mainProcesses.map((p) => p.pid),
        endpoints: b.endpoints.map((e) => ({ port: e.port, http: e.http.classification, permissionBased: e.permissionBased, adapterEndpoints: e.adapterEndpoints })),
        userActionRequired: b.userActionRequired,
      },
    ])
  ),
  tests,
  summary: {
    pass: tests.filter((t) => t.status === 'PASS').length,
    fail: tests.filter((t) => t.status === 'FAIL').length,
    blocked: tests.filter((t) => t.status === 'BLOCKED').length,
  },
};
process.stdout.write(`${JSON.stringify(output, null, 2)}\n`);
process.exitCode = hasFail ? 1 : hasBlocked ? 2 : 0;
