#!/usr/bin/env node
/**
 * Phase 3 live test against the EXISTING Chrome session.
 * Steps A-J plus: tab closure, navigation timeout, connection interruption
 * + recovery without duplicate actions, approval-pending handling.
 * Opens its own agent-created tab (closed again at cleanup); user tabs are
 * only inspected (title/url) and switched to/from — never navigated, typed
 * into, closed, or otherwise modified. Never restarts/closes Chrome.
 * Usage: node scripts/test-session-manager.mjs [--wait-approval-ms 60000] [--no-recovery]
 */
import fs from 'node:fs';
import path from 'node:path';
import { discoverBrowsers } from '../src/discovery/index.mjs';
import { getAdapter } from '../src/connection/adapters.mjs';
import { SessionManager } from '../src/session/session-manager.mjs';
import { runPowerShell } from '../src/util/exec.mjs';

const args = process.argv.slice(2);
const opt = (name, def) => {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : def;
};
const approvalWaitMs = Number(opt('--wait-approval-ms', '60000'));
const doRecovery = !args.includes('--no-recovery');

const TMP_ROOT = 'D:\\studiozoic-agent-tmp';
const STATE_DIR = path.join(TMP_ROOT, 'phase3-state');
const SHOT_DIR = path.join(TMP_ROOT, 'phase3-screenshots');
const LOG_DIR = path.join(TMP_ROOT, 'phase3-logs');
for (const d of [STATE_DIR, SHOT_DIR, LOG_DIR]) fs.mkdirSync(d, { recursive: true });
const logFile = path.join(LOG_DIR, `session-${new Date().toISOString().replace(/[:.]/g, '-')}.jsonl`);
const appendLog = (entry) => { try { fs.appendFileSync(logFile, JSON.stringify(entry) + '\n'); } catch {} };

const tests = [];
const record = (name, status, detail, extra = {}) => {
  tests.push({ name, status, detail, ...extra });
  process.stdout.write(`[${status}] ${name}: ${detail}\n`);
};

async function chromeMemoryMb() {
  try {
    const { stdout } = await runPowerShell(
      `$p = Get-Process chrome -ErrorAction SilentlyContinue; if ($p) { [math]::Round(($p | Measure-Object WorkingSet64 -Sum).Sum / 1MB) } else { 0 }`,
      { timeoutMs: 10000 }
    );
    return Number(stdout) || null;
  } catch { return null; }
}
const nodeMemory = () => {
  const m = process.memoryUsage();
  return { rssMb: Math.round(m.rss / 1048576), heapUsedMb: Math.round(m.heapUsed / 1048576) };
};

const startedAt = Date.now();
const timings = {};
const memBefore = { node: nodeMemory(), chromeMb: await chromeMemoryMb() };

const manager = new SessionManager({ stateDir: STATE_DIR, log: appendLog });
manager.beginTask('phase3-live-test');

let agentTabId = null;
let previousTabId = null;
let originalTabIds = [];
let mainPid = null;
let discoverySummary = null;

try {
  // A. Connect
  const t0 = Date.now();
  const discovery = await discoverBrowsers({ attemptCdp: false });
  discoverySummary = discovery.summary;
  const chrome = discovery.browsers.chrome;
  mainPid = chrome.mainProcesses?.[0]?.pid ?? null;
  const candidate = chrome.endpoints?.[0];
  const specs = candidate?.adapterEndpoints?.length ? candidate.adapterEndpoints : getAdapter('chrome').buildEndpoints(candidate ?? {});
  const connectResult = await manager.connect('chrome', specs, { approvalWaitMs, httpTimeoutMs: 8000 });
  timings.connectMs = Date.now() - t0;
  if (!connectResult.ok) {
    record('A_connect_to_existing_chrome', connectResult.blocked ? 'BLOCKED' : 'FAIL', JSON.stringify(connectResult.attempts ?? connectResult.classification ?? connectResult), { classification: connectResult.classification?.code ?? null });
    throw Object.assign(new Error('connect failed'), { __recorded: true });
  }
  record('A_connect_to_existing_chrome', 'PASS', `via ${connectResult.via} in ${connectResult.durationMs}ms (total ${timings.connectMs}ms), version=${manager.identity?.browserVersion}`, { mainPid });

  // B. Enumerate tabs
  const refreshB = await manager.refreshTabs({ reason: 'live-B' });
  originalTabIds = manager.listTabs().map((t) => t.id);
  record('B_enumerate_tabs', 'PASS', `${refreshB.tabs.length} tab(s): ${manager.listTabs().map((t) => `${t.id}=${t.url}`).join(' | ')}`);

  // C. Inspect current active tab (read-only title/url only for user tabs)
  previousTabId = manager.activeTabId;
  const activeBefore = await manager.inspectTab(previousTabId, { includeText: false });
  record('C_inspect_active_tab', 'PASS', `${activeBefore.tabId} url=${activeBefore.url} title=${activeBefore.title}`);

  // D. Open a new (agent-created) tab
  agentTabId = await manager.openTab();
  record('D_open_new_tab', 'PASS', `agent tab ${agentTabId} created; registry now ${manager.listTabs().length} tab(s)`);

  // E. Navigate to Google
  const navGoogle = await manager.executeAction('p3-navigate-google', () => manager.navigate(agentTabId, 'https://www.google.com/', { timeoutMs: 30000 }), { idempotent: true, description: 'navigate google homepage' });
  if (navGoogle.status !== 'completed') throw Object.assign(new Error(`navigate failed: ${navGoogle.status}`), { __recorded: true });
  record('E_navigate_to_google', 'PASS', `url=${navGoogle.result.url} title=${navGoogle.result.title}`);

  // Type + click search (agent tab only)
  const typed = await manager.executeAction('p3-type-query', () => manager.type(agentTabId, "textarea[name='q'], input[name='q']", 'Studiozoic', { timeoutMs: 15000 }), { idempotent: true, description: 'type Studiozoic into Google search box' });
  const clicked = await manager.executeAction('p3-click-search', () => manager.click(agentTabId, "input[value='Google Search'], input[name='btnK']", { timeoutMs: 15000 }), { idempotent: false, description: 'click Google Search' });
  await manager.wait(agentTabId, 800).catch(() => {});
  const afterSearch = await manager.inspectTab(agentTabId, { includeText: true, textLimit: 300 });
  const searchOk = /google\.com\/search/.test(afterSearch.url ?? '') && /Studiozoic/i.test(afterSearch.url ?? '');
  record(searchOk ? 'E2_type_and_search' : 'E2_type_and_search', searchOk ? 'PASS' : 'FAIL', `typed=${typed.status} clicked=${clicked.status} url=${afterSearch.url} title=${afterSearch.title}`);

  // F. Verify resulting page (+ scroll + screenshot)
  await manager.scroll(agentTabId, { y: 400 }).catch(() => {});
  const shotPath = path.join(SHOT_DIR, `google-${Date.now()}.png`);
  let shotInfo = null;
  try { shotInfo = await manager.screenshot(agentTabId, shotPath); } catch (e) { shotInfo = { error: e.message }; }
  record('F_verify_resulting_page', searchOk && afterSearch.title ? 'PASS' : 'FAIL', `title=${afterSearch.title} readyState=${afterSearch.readyState} screenshot=${shotInfo?.path ? `${shotInfo.bytes} bytes -> ${shotInfo.path}` : JSON.stringify(shotInfo)}`);

  // Navigation timeout (on agent tab, before closing it): unroutable host, short timeout.
  let navTimeoutStatus = 'FAIL'; let navTimeoutDetail = '';
  try {
    await manager.navigate(agentTabId, 'https://10.255.255.1/', { timeoutMs: 4000 });
    navTimeoutDetail = 'navigation unexpectedly succeeded';
  } catch (e) {
    navTimeoutStatus = e.code === 'NAVIGATION_TIMEOUT' ? 'PASS' : 'FAIL';
    navTimeoutDetail = `${e.code ?? e.name}: ${e.message}`;
  }
  const afterTimeout = await manager.inspectTab(agentTabId).catch(() => null);
  record('nav_timeout_handling', navTimeoutStatus, `${navTimeoutDetail}; tab still usable, url now=${afterTimeout?.url}`);

  // G. Switch back to previous tab
  const switchedBack = await manager.switchTab(previousTabId);
  record('G_switch_back_to_previous_tab', 'PASS', `active=${manager.activeTabId} url=${switchedBack.url} title=${switchedBack.title}`);

  // H. Inspect it again
  const reinspected = await manager.inspectTab(previousTabId);
  record('H_inspect_previous_tab_again', reinspected.url === activeBefore.url ? 'PASS' : 'FAIL', `url=${reinspected.url} (was ${activeBefore.url}) title=${reinspected.title}`);

  // Connection interruption + recovery without duplicate actions
  if (doRecovery) {
    const beforeIds = manager.listTabs().map((t) => t.id);
    await manager.simulateInterruption();
    record('interruption_simulated', 'PASS', `transport dropped; manager state=${manager.state}; task actions preserved=${Object.keys(manager.task.actions).length}`);
    const recoverResult = await manager.executeAction('p3-inspect-after-recovery', async () => {
      const entry = manager.getTabOrThrow(previousTabId);
      return manager.inspectTab(entry.id);
    }, { idempotent: true, description: 'inspect previous tab after recovery' });
    if (recoverResult.status === 'completed' || recoverResult.status === 'completed_after_recovery') {
      const afterIds = manager.listTabs().map((t) => t.id);
      const stable = beforeIds.every((id) => afterIds.includes(id));
      record('recovery_reconnect_and_tab_stability', stable ? 'PASS' : 'FAIL', `status=${recoverResult.status} tabs before=[${beforeIds}] after=[${afterIds}] active=${manager.activeTabId}`);
    } else if (recoverResult.status === 'paused_approval') {
      record('recovery_reconnect_and_tab_stability', 'BLOCKED', `paused for Chrome approval (no replay performed): ${JSON.stringify(recoverResult.recovery?.userAction ?? recoverResult.recovery)}`);
    } else {
      record('recovery_reconnect_and_tab_stability', 'FAIL', `status=${recoverResult.status} error=${recoverResult.error ?? ''}`);
    }
    // Duplicate prevention: re-running a completed key must not re-execute.
    let dupCalls = 0;
    const dup = await manager.executeAction('p3-navigate-google', async () => { dupCalls += 1; }, { idempotent: true });
    record('recovery_without_duplicate_actions', dup.status === 'skipped_completed' && dupCalls === 0 ? 'PASS' : 'FAIL', `re-run of completed navigate key -> ${dup.status}, fn executions=${dupCalls}`);

    // Tab closure: close agent tab, verify registry detects it and inspect refuses.
    await manager.switchTab(agentTabId).catch(() => {});
    await manager.closeTab(agentTabId);
    let closureDetail = '';
    let closureOk = false;
    try { await manager.inspectTab(agentTabId); closureDetail = 'inspect unexpectedly succeeded'; }
    catch (e) { closureOk = e.code === 'TAB_GONE'; closureDetail = `${e.code}: ${e.message}`; }
    const remaining = manager.listTabs().map((t) => t.id);
    record('tab_closure_detection', closureOk ? 'PASS' : 'FAIL', `${closureDetail}; remaining tabs=[${remaining}]`);
    agentTabId = null;
  } else {
    record('interruption_simulated', 'BLOCKED', 'skipped via --no-recovery');
    record('tab_closure_detection', 'BLOCKED', 'skipped (recovery section disabled)');
  }
} catch (error) {
  if (!error.__recorded) record('live_test_error', 'FAIL', error.message);
} finally {
  // Cleanup: close leftover agent-created tab (never user tabs), disconnect safely.
  if (agentTabId) {
    await manager.closeTab(agentTabId).catch(() => {});
  }
  const everConnected = tests.some((t) => t.name === 'A_connect_to_existing_chrome' && t.status === 'PASS');
  const disconnectResult = manager.browser || manager.state !== 'disconnected' ? await manager.disconnect() : { disconnected: true };
  if (everConnected) {
    record('I_disconnect_safely', disconnectResult.disconnected ? 'PASS' : 'FAIL', JSON.stringify(disconnectResult));
  } else {
    record('I_disconnect_safely', 'BLOCKED', 'No connection was established, so there was nothing to disconnect (no browser handle; browser untouched)');
  }
}

// J. Verify Chrome remains alive (independent process check)
let chromeAlive = false;
let chromeCountAfter = null;
try {
  const { stdout } = await runPowerShell(
    `$p = Get-Process -Id ${mainPid ?? 19536} -ErrorAction SilentlyContinue; $all = @(Get-Process chrome -ErrorAction SilentlyContinue); "alive=$([bool]$p) count=$($all.Count)"`,
    { timeoutMs: 15000 }
  );
  chromeAlive = /alive=True/.test(stdout);
  chromeCountAfter = Number((stdout.match(/count=(\d+)/) ?? [])[1] ?? NaN);
} catch {}
record('J_verify_chrome_remains_alive', chromeAlive ? 'PASS' : 'FAIL', `mainPid=${mainPid} alive=${chromeAlive} chromeProcessCountAfter=${chromeCountAfter ?? 'n/a'}`);

// Approval-pending handling (fresh connect, short wait, no click expected)
// Opt-in only (--approval-probe): each timed-out attempt can leave a stale
// Chrome prompt queued, which would poison subsequent connection attempts.
if (args.includes('--approval-probe')) {
  const { tryConnect } = await import('../src/connection/cdp.mjs');
  const spec = { kind: 'ws-permission', url: 'ws://127.0.0.1:9222/devtools/browser/c2d0cb38-4336-481e-b757-b980eea2b921' };
  // Re-read the live DevToolsActivePort path instead of hardcoding:
  try {
    const { readDevToolsActivePort } = await import('../src/discovery/endpoints.mjs');
    const active = readDevToolsActivePort(path.join(process.env.LOCALAPPDATA, 'Google', 'Chrome', 'User Data'));
    if (active.valid) spec.url = `ws://127.0.0.1:${active.port}${active.browserPath}`;
  } catch {}
  const attempt = await tryConnect(spec, { timeoutMs: 5000 });
  if (attempt.ok) {
    await attempt.browser.close().catch(() => {});
    record('approval_pending_handling', 'PASS', 'fresh connect succeeded within 5s without a new prompt (approval currently remembered); disconnected again');
  } else {
    const code = attempt.classification?.code;
    // A 5s unattended attempt that pends is handled correctly iff classified approval_pending.
    record('approval_pending_handling', code === 'approval_pending' ? 'PASS' : 'FAIL', `fresh unattended connect classified as ${code ?? 'unknown'} after ${attempt.durationMs}ms; user action: ${attempt.classification?.userAction ?? ''}`);
  }
} else {
  record('approval_pending_handling', 'BLOCKED', 'Skipped by default (--approval-probe not passed) to avoid leaving stale Chrome prompts queued; classifier covered by unit tests and Phase 2 live evidence.');
}

const memAfter = { node: nodeMemory(), chromeMb: await chromeMemoryMb() };
const summary = {
  pass: tests.filter((t) => t.status === 'PASS').length,
  fail: tests.filter((t) => t.status === 'FAIL').length,
  blocked: tests.filter((t) => t.status === 'BLOCKED').length,
};
const output = {
  generatedAt: new Date().toISOString(),
  totalMs: Date.now() - startedAt,
  timings,
  tests,
  summary,
  memory: { before: memBefore, after: memAfter },
  session: {
    state: manager.state,
    task: manager.task,
    tabs: manager.listTabs(),
    activeTabId: manager.activeTabId,
    originalTabIds,
    discoverySummary,
  },
  artifacts: { screenshotDir: SHOT_DIR, logFile, stateDir: STATE_DIR },
  isolatedBrowserLaunched: false,
  note: 'Live test ran against the existing Chrome session only. Its agent-created tab was closed before disconnect; user tabs were never navigated/typed into/closed.',
};
const resultPath = path.join(TMP_ROOT, 'phase3-test-result.json');
fs.writeFileSync(resultPath, JSON.stringify(output, null, 2));
process.stdout.write(`\n=== SUMMARY ${JSON.stringify(summary)} totalMs=${output.totalMs} result=${resultPath} log=${logFile} ===\n`);
process.exitCode = summary.fail ? 1 : summary.blocked ? 2 : 0;
