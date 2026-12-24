import { chromium } from 'playwright-core';
import { classifyConnectionError } from './errors.mjs';

/**
 * Connection layer for attaching to an ALREADY-RUNNING browser.
 * Never launches, restarts, closes, or kills a user browser, and never
 * falls back to an isolated browser. Disconnecting a connectOverCDP
 * browser closes only the CDP transport (verified in Phase 1 smoke test).
 */

export function sanitizeErrorMessage(message) {
  return String(message ?? '')
    .replace(/\u001b\[[0-9;]*m/g, '')
    .trim();
}

export function normalizeEndpoint(input) {
  if (typeof input === 'number') {
    if (!Number.isInteger(input) || input < 1 || input > 65535) {
      throw new Error(`Invalid CDP port: ${input}`);
    }
    return `http://127.0.0.1:${input}`;
  }
  const text = String(input ?? '').trim();
  if (!text) throw new Error('CDP endpoint is required');
  if (/^\d+$/.test(text)) {
    const port = Number(text);
    if (port < 1 || port > 65535) throw new Error(`Invalid CDP port: ${text}`);
    return `http://127.0.0.1:${port}`;
  }
  if (/^(https?|wss?):\/\//i.test(text)) return text;
  throw new Error(`Unsupported CDP endpoint format: ${text}`);
}

function withTimeout(promise, ms, fallback = null) {
  let timer;
  const timeout = new Promise((resolve) => {
    timer = setTimeout(() => resolve(fallback), ms);
  });
  return Promise.race([Promise.resolve(promise).catch(() => fallback), timeout]).finally(() => {
    clearTimeout(timer);
  });
}

export async function connectToExistingBrowser(endpoint, { timeoutMs = 5000 } = {}) {
  const normalized = normalizeEndpoint(endpoint);
  const browser = await chromium.connectOverCDP(normalized, { timeout: timeoutMs });
  return { browser, endpoint: normalized };
}

/**
 * Attach via one candidate endpoint produced by a browser adapter.
 * Returns a structured result instead of throwing for expected failures.
 */
export async function tryConnect(endpointSpec, { timeoutMs = 5000 } = {}) {
  const startedAt = Date.now();
  try {
    const { browser, endpoint } = await connectToExistingBrowser(endpointSpec.url, { timeoutMs });
    return {
      ok: true,
      browser,
      endpoint,
      kind: endpointSpec.kind,
      durationMs: Date.now() - startedAt,
      classification: null,
    };
  } catch (error) {
    const classified = classifyConnectionError(error, { endpointKind: endpointSpec.kind });
    return {
      ok: false,
      browser: null,
      endpoint: endpointSpec.url,
      kind: endpointSpec.kind,
      durationMs: Date.now() - startedAt,
      classification: classified,
      error: sanitizeErrorMessage(error.message),
    };
  }
}

/** Disconnect-only close. Never throws. */
export async function safeDisconnect(browser) {
  if (!browser) return { disconnected: false, error: 'no browser handle' };
  try {
    await browser.close();
    return { disconnected: true, error: null };
  } catch (error) {
    return { disconnected: false, error: sanitizeErrorMessage(error.message) };
  }
}

export function checkConnectionHealth(browser) {
  if (!browser) {
    return { healthy: false, connected: false, browserVersion: null, contexts: 0 };
  }
  let connected = false;
  try {
    connected = typeof browser.isConnected === 'function' ? browser.isConnected() : true;
  } catch {
    connected = false;
  }
  let browserVersion = null;
  try {
    browserVersion = browser.version();
  } catch {
    browserVersion = null;
  }
  let contexts = 0;
  try {
    contexts = browser.contexts().length;
  } catch {
    contexts = 0;
  }
  return { healthy: Boolean(connected), connected: Boolean(connected), browserVersion, contexts };
}

function versionCore(version) {
  if (!version) return null;
  const match = String(version).match(/(\d+\.\d+\.\d+\.\d+)/);
  return match ? match[1] : String(version);
}

/**
 * Verify (without secrets) that the connected browser is the expected one:
 * the listening socket owner must be the expected main PID, and the CDP
 * browser version must match the installed executable version when known.
 * Pure function — unit-testable with plain objects.
 */
export function verifyBrowserIdentity({
  expectedMainPids = [],
  listeningOwnerPids = [],
  expectedVersion = null,
  connectedVersion = null,
  expectedBrowserKey = null,
  connectedBrowserName = null,
} = {}) {
  const checks = [];
  const ownerSet = new Set(listeningOwnerPids.map(Number));
  const mainSet = new Set(expectedMainPids.map(Number).filter(Number.isInteger));
  const ownerMatchesMain = mainSet.size > 0 && [...ownerSet].some((pid) => mainSet.has(pid));
  checks.push({
    name: 'socket_owner_is_browser_main',
    result: mainSet.size === 0 ? 'unknown' : ownerMatchesMain ? 'pass' : 'fail',
    detail: `listening owners [${[...ownerSet].join(', ')}] vs browser main PIDs [${[...mainSet].join(', ')}]`,
  });

  const expectedCore = versionCore(expectedVersion);
  const connectedCore = versionCore(connectedVersion);
  let versionResult = 'unknown';
  if (expectedCore && connectedCore) {
    versionResult = expectedCore === connectedCore ? 'pass' : 'fail';
  }
  checks.push({
    name: 'version_matches_installed_executable',
    result: versionResult,
    detail: `connected=${connectedCore ?? 'n/a'} installed=${expectedCore ?? 'n/a'}`,
  });

  let nameResult = 'unknown';
  if (expectedBrowserKey && connectedBrowserName) {
    const name = String(connectedBrowserName).toLowerCase();
    const expectedToken = expectedBrowserKey === 'edge' ? 'edge' : 'chrome';
    nameResult = name.includes(expectedToken) || name.includes('chromium') ? 'pass' : 'fail';
  }
  checks.push({
    name: 'browser_name_matches_adapter',
    result: nameResult,
    detail: `expected=${expectedBrowserKey ?? 'n/a'} connected=${connectedBrowserName ?? 'n/a'}`,
  });

  const verified = checks.every((c) => c.result !== 'fail');
  return { verified, checks };
}

export async function enumerateTabs(browser, { titleTimeoutMs = 2000 } = {}) {
  const tabs = [];
  const contexts = browser.contexts();
  let tabIndex = 0;

  for (let contextIndex = 0; contextIndex < contexts.length; contextIndex++) {
    const context = contexts[contextIndex];
    const pages = context.pages();
    for (let pageIndex = 0; pageIndex < pages.length; pageIndex++) {
      const page = pages[pageIndex];
      let url = null;
      let title = null;
      let closed = false;
      let titleError = null;
      try {
        closed = page.isClosed();
      } catch {
        closed = false;
      }
      if (!closed) {
        try {
          url = page.url();
        } catch {
          url = null;
        }
        try {
          title = await withTimeout(page.title(), titleTimeoutMs, null);
          if (title === null) titleError = 'title_lookup_timed_out';
        } catch (error) {
          titleError = sanitizeErrorMessage(error.message);
        }
      }
      tabs.push({
        index: tabIndex++,
        contextIndex,
        pageIndex,
        url,
        title,
        closed,
        titleError,
      });
    }
  }

  let cdpPageTargets = [];
  let cdpTargetError = null;
  try {
    const session = await browser.newBrowserCDPSession();
    try {
      const { targetInfos } = await session.send('Target.getTargets');
      cdpPageTargets = (targetInfos || [])
        .filter((target) => target.type === 'page')
        .map((target) => ({
          targetId: target.targetId,
          type: target.type,
          title: target.title ?? null,
          url: target.url ?? null,
          attached: Boolean(target.attached),
        }));
    } finally {
      await session.detach().catch(() => {});
    }
  } catch (error) {
    cdpTargetError = sanitizeErrorMessage(error.message);
  }

  return {
    tabCount: tabs.length,
    tabs,
    cdpPageTargetCount: cdpPageTargets.length,
    cdpPageTargets,
    cdpTargetError,
  };
}

/** Bring an existing tab to front (read-only visibility switch, no navigation). */
export async function switchToTab(browser, index) {
  const allPages = [];
  for (const context of browser.contexts()) {
    for (const page of context.pages()) allPages.push(page);
  }
  const page = allPages[index];
  if (!page) {
    return { switched: false, reason: `no tab at index ${index}`, tabCount: allPages.length };
  }
  if (typeof page.bringToFront !== 'function') {
    return { switched: false, reason: 'bringToFront unavailable', tabCount: allPages.length };
  }
  await page.bringToFront();
  return { switched: true, index, url: page.url(), tabCount: allPages.length };
}

export async function inspectExistingSession(endpoint, { timeoutMs = 5000, titleTimeoutMs = 2000 } = {}) {
  const { browser, endpoint: normalized } = await connectToExistingBrowser(endpoint, { timeoutMs });
  try {
    const health = checkConnectionHealth(browser);
    const enumerated = await enumerateTabs(browser, { titleTimeoutMs });
    return {
      connected: true,
      mode: 'existing-browser-cdp',
      isolatedBrowserLaunched: false,
      endpoint: normalized,
      browserVersion: health.browserVersion,
      contexts: health.contexts,
      ...enumerated,
    };
  } finally {
    await safeDisconnect(browser);
  }
}
