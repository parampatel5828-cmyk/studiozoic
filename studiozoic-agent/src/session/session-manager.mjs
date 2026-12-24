import fs from 'node:fs';
import path from 'node:path';
import { safeDisconnect, tryConnect, checkConnectionHealth, sanitizeErrorMessage } from '../connection/cdp.mjs';
import { classifyConnectionError } from '../connection/errors.mjs';

export const SESSION_STATES = {
  DISCONNECTED: 'disconnected',
  CONNECTING: 'connecting',
  CONNECTED: 'connected',
  LOST: 'lost',
  RECOVERING: 'recovering',
  PAUSED_APPROVAL: 'paused_approval',
  FAILED: 'failed',
};

export class TabGoneError extends Error {
  constructor(tabId) {
    super(`Tab ${tabId} no longer exists (never assumed without verification)`);
    this.name = 'TabGoneError';
    this.code = 'TAB_GONE';
    this.tabId = tabId;
  }
}

export class NavigationTimeoutError extends Error {
  constructor(message) {
    super(message);
    this.name = 'NavigationTimeoutError';
    this.code = 'NAVIGATION_TIMEOUT';
  }
}

export class UnsafeActionError extends Error {
  constructor(message) {
    super(message);
    this.name = 'UnsafeActionError';
    this.code = 'UNSAFE_ACTION';
  }
}

/** Only ordinary public http(s) navigation is permitted. */
export function assertSafeNavigationUrl(url) {
  let parsed;
  try {
    parsed = new URL(String(url));
  } catch {
    throw new UnsafeActionError(`Invalid navigation URL: ${url}`);
  }
  if (!['http:', 'https:'].includes(parsed.protocol)) {
    throw new UnsafeActionError(`Blocked navigation protocol: ${parsed.protocol} (only http/https public websites are allowed)`);
  }
  if (parsed.username || parsed.password) {
    throw new UnsafeActionError('Blocked navigation URL containing embedded credentials');
  }
  return parsed.toString();
}

function isConnectionLostError(error) {
  const msg = String(error?.message ?? '').toLowerCase();
  return /target closed|browser has been closed|connection.*closed|disconnected|protocol error|session closed|target page, context or browser/i.test(msg);
}

export class SessionManager {
  constructor({ stateDir = null, log = null } = {}) {
    this.state = SESSION_STATES.DISCONNECTED;
    this.browser = null;
    this.endpointSpec = null;
    this.browserKey = null;
    this.identity = null;
    this.tabs = new Map(); // stableId -> entry {id,page,contextIndex,pageIndex,url,title,closed,agentCreated,targetId}
    this.pageIds = new WeakMap(); // Page object -> stableId (same connection)
    this.nextTabSerial = 1;
    this.activeTabId = null;
    this.task = {
      taskId: null,
      stepIndex: 0,
      actions: {}, // key -> {status: started|completed|uncertain, result?, error?}
      createdAt: null,
      updatedAt: null,
    };
    this.stateDir = stateDir;
    this.logFn = log ?? (() => {});
    this.connectStartedAt = null;
    this.lastConnectionError = null;
    if (this.stateDir) this.loadState();
  }

  log(event, data = {}) {
    const entry = { ts: new Date().toISOString(), event, state: this.state, ...data };
    try { this.logFn(entry); } catch { /* logging must never break session */ }
    return entry;
  }

  // ---------- persistence (small JSON state on D: in tests/production) ----------
  stateFile() { return this.stateDir ? path.join(this.stateDir, 'session-state.json') : null; }

  saveState() {
    const file = this.stateFile();
    if (!file) return;
    try {
      fs.mkdirSync(this.stateDir, { recursive: true });
      const snapshot = {
        task: this.task,
        nextTabSerial: this.nextTabSerial,
        activeTabId: this.activeTabId,
        tabs: [...this.tabs.values()].map((t) => ({
          id: t.id, url: t.url, title: t.title, agentCreated: t.agentCreated, targetId: t.targetId ?? null,
        })),
        savedAt: new Date().toISOString(),
      };
      fs.writeFileSync(file, JSON.stringify(snapshot, null, 2), 'utf8');
    } catch (e) {
      this.log('state_save_failed', { error: sanitizeErrorMessage(e.message) });
    }
  }

  loadState() {
    const file = this.stateFile();
    if (!file || !fs.existsSync(file)) return false;
    try {
      const parsed = JSON.parse(fs.readFileSync(file, 'utf8'));
      if (parsed.task) this.task = parsed.task;
      if (Number.isInteger(parsed.nextTabSerial)) this.nextTabSerial = parsed.nextTabSerial;
      if (parsed.activeTabId) this.activeTabId = parsed.activeTabId;
      this.log('state_loaded', { taskId: this.task.taskId, completedActions: Object.keys(this.task.actions ?? {}).length });
      return true;
    } catch {
      return false;
    }
  }

  beginTask(taskId) {
    this.task.taskId = taskId;
    this.task.createdAt = this.task.createdAt ?? new Date().toISOString();
    this.task.updatedAt = new Date().toISOString();
    this.saveState();
    return this.task;
  }

  // ---------- lifecycle ----------
  get connected() { return this.state === SESSION_STATES.CONNECTED && !!this.browser; }

  async connect(browserKey, specs, { approvalWaitMs = 30000, httpTimeoutMs = 8000 } = {}) {
    if (this.connected) return { ok: true, reused: true, state: this.state };
    this.state = SESSION_STATES.CONNECTING;
    this.connectStartedAt = Date.now();
    const attempts = [];
    for (const spec of specs) {
      if (spec.kind === 'ws-permission') {
        process.stderr.write('Waiting for Chrome remote-debugging approval — click Allow in Chrome if prompted...\n');
      }
      const timeoutMs = spec.kind === 'ws-permission' ? approvalWaitMs : httpTimeoutMs;
      const attempt = await tryConnect(spec, { timeoutMs });
      attempts.push({ kind: spec.kind, url: spec.url, ok: attempt.ok, classification: attempt.classification?.code ?? null, durationMs: attempt.durationMs });
      if (attempt.ok) {
        this.browser = attempt.browser;
        this.endpointSpec = spec;
        this.browserKey = browserKey;
        this.state = SESSION_STATES.CONNECTED;
        this.identity = checkConnectionHealth(this.browser);
        this.attachDisconnectListener();
        this.pageIds = new WeakMap();
        // Keep the previous tab registry so refreshTabs can re-match tabs
        // (by CDP targetId, then URL) after a reconnect instead of renumbering.
        await this.refreshTabs({ reason: 'connect' });
        this.log('connected', { browserKey, via: spec.kind, durationMs: attempt.durationMs, tabCount: this.tabs.size });
        this.saveState();
        return { ok: true, reused: false, via: spec.kind, durationMs: attempt.durationMs, attempts, health: this.identity };
      }
      this.lastConnectionError = attempt.classification;
      if (attempt.classification?.code === 'approval_pending') {
        this.state = SESSION_STATES.PAUSED_APPROVAL;
        this.log('approval_pending', { attempts });
        return { ok: false, blocked: true, classification: attempt.classification, attempts, userAction: attempt.classification.userAction };
      }
    }
    this.state = SESSION_STATES.FAILED;
    this.log('connect_failed', { attempts });
    return { ok: false, blocked: attempts.some((a) => ['approval_pending', 'http_not_ready', 'origin_forbidden'].includes(a.classification)), attempts, classification: this.lastConnectionError };
  }

  attachDisconnectListener() {
    if (!this.browser?.on) return;
    this.browser.on('disconnected', () => {
      if (this.state === SESSION_STATES.CONNECTED) {
        this.state = SESSION_STATES.LOST;
        this.log('browser_disconnected_event', {});
      }
    });
  }

  /** Test/maintenance hook: drop the transport without touching the user browser. */
  async debugDisconnectTransport() {
    const res = await safeDisconnect(this.browser);
    this.browser = null;
    if (this.state === SESSION_STATES.CONNECTED) this.state = SESSION_STATES.LOST;
    this.log('transport_disconnected', res);
    return res;
  }

  async disconnect() {
    const res = await safeDisconnect(this.browser);
    this.browser = null;
    this.state = SESSION_STATES.DISCONNECTED;
    this.log('disconnected_safely', res);
    this.saveState();
    return res;
  }

  health() {
    if (!this.browser) return { state: this.state, connected: false };
    const h = checkConnectionHealth(this.browser);
    if (!h.connected && this.state === SESSION_STATES.CONNECTED) this.state = SESSION_STATES.LOST;
    return { state: this.state, ...h };
  }

  // ---------- tab registry ----------
  async resolveTargetId(page) {
    try {
      if (!this.browser?.newBrowserCDPSession) return null;
      const session = await page.context().newCDPSession(page);
      try {
        const info = await Promise.race([
          session.send('Target.getTargetInfo').catch(() => null),
          new Promise((r) => setTimeout(() => r(null), 2000)),
        ]);
        return info?.targetInfo?.targetId ?? null;
      } finally { await session.detach().catch(() => {}); }
    } catch { return null; }
  }

  async refreshTabs({ reason = 'manual' } = {}) {
    if (!this.browser) throw new Error('No browser connection');
    const previous = new Map(this.tabs);
    const next = new Map();
    let serialPageIndex = 0;
    for (let ci = 0; ci < this.browser.contexts().length; ci++) {
      const pages = this.browser.contexts()[ci].pages();
      for (let pi = 0; pi < pages.length; pi++) {
        const page = pages[pi];
        let id = this.pageIds.get(page);
        let matchedBy = id ? 'page-object' : null;
        let prior = id ? previous.get(id) : null;
        let url = null; let title = null; let closed = false;
        try { closed = page.isClosed(); } catch { closed = false; }
        if (closed) {
          // Playwright's context.pages() normally drops closed pages; if a
          // closed page object is still listed, treat it as closed/removed.
          continue;
        }
        try { url = page.url(); } catch { url = prior?.url ?? null; }
        if (!id) {
          // Reconnect matching: prefer CDP targetId, fall back to url+title.
          const targetId = await this.resolveTargetId(page).catch(() => null);
          if (targetId) {
            prior = [...previous.values()].find((t) => t.targetId === targetId) ?? null;
            if (prior) matchedBy = 'targetId';
          }
          if (!prior && url && previous.size) {
            prior = [...previous.values()].find((t) => !next.has(t.id) && t.url === url) ?? null;
            if (prior) matchedBy = 'url';
          }
          if (prior) {
            id = prior.id;
            next.set(id, { ...prior, page, contextIndex: ci, pageIndex: pi, url, title: prior.title, closed: false, matchedBy });
            this.pageIds.set(page, id);
            continue;
          }
          id = `tab-${this.nextTabSerial++}`;
          matchedBy = 'new';
          next.set(id, {
            id, page, contextIndex: ci, pageIndex: pi, url, title: null, closed,
            agentCreated: false, targetId: targetId ?? null, matchedBy,
            firstSeenAt: new Date().toISOString(),
          });
          this.pageIds.set(page, id);
          continue;
        }
        next.set(id, { ...prior, page, contextIndex: ci, pageIndex: pi, url, closed: false });
      }
    }
    const added = [...next.keys()].filter((id) => !previous.has(id));
    const closedIds = [...previous.keys()].filter((id) => !next.has(id));
    this.tabs = next;
    if (this.activeTabId && !this.tabs.has(this.activeTabId)) this.activeTabId = [...this.tabs.keys()][0] ?? null;
    if (!this.activeTabId && this.tabs.size) this.activeTabId = [...this.tabs.keys()][0];
    this.log('tabs_refreshed', { reason, added, closed: closedIds, total: this.tabs.size });
    return { tabs: [...this.tabs.values()].map(({ page, ...rest }) => rest), added, closed: closedIds, activeTabId: this.activeTabId };
  }

  listTabs() {
    return [...this.tabs.values()].map((t) => ({
      id: t.id, url: t.url, title: t.title, closed: t.closed,
      agentCreated: Boolean(t.agentCreated), contextIndex: t.contextIndex, pageIndex: t.pageIndex,
      targetId: t.targetId ?? null, matchedBy: t.matchedBy ?? null,
    }));
  }

  getTabOrThrow(tabId) {
    const entry = this.tabs.get(tabId);
    if (!entry) throw new TabGoneError(tabId);
    let closed = entry.closed;
    try { closed = entry.page.isClosed(); } catch { closed = true; }
    if (closed) { this.tabs.delete(tabId); throw new TabGoneError(tabId); }
    return entry;
  }

  async inspectTab(tabId, { includeText = false, textLimit = 500, titleTimeoutMs = 3000 } = {}) {
    const entry = this.getTabOrThrow(tabId ?? this.activeTabId);
    let title = entry.title;
    try { title = await Promise.race([entry.page.title(), new Promise((_, rej) => setTimeout(() => rej(new Error('title timeout')), titleTimeoutMs))]); }
    catch { title = entry.title ?? null; }
    let url = entry.url;
    try { url = entry.page.url(); } catch { /* keep last */ }
    let readyState = null; let textSample = null;
    if (includeText && entry.agentCreated) {
      try { readyState = await entry.page.evaluate(() => document.readyState); } catch { readyState = null; }
      try { textSample = (await entry.page.evaluate(() => document.body?.innerText ?? '')).slice(0, textLimit); } catch { textSample = null; }
    }
    entry.url = url; entry.title = title;
    this.saveState();
    return { tabId: entry.id, url, title, readyState, textSample, agentCreated: Boolean(entry.agentCreated) };
  }

  async switchTab(tabId) {
    const entry = this.getTabOrThrow(tabId);
    await entry.page.bringToFront();
    this.activeTabId = tabId;
    this.log('tab_switched', { tabId });
    this.saveState();
    return this.inspectTab(tabId);
  }

  async openTab(url = null) {
    if (!this.connected) throw new Error('No browser connection');
    const context = this.browser.contexts()[0];
    if (!context) throw new Error('Browser has no context');
    const page = await context.newPage();
    const id = `tab-${this.nextTabSerial++}`;
    const entry = { id, page, contextIndex: 0, pageIndex: -1, url: null, title: null, closed: false, agentCreated: true, targetId: null, matchedBy: 'agent-created', firstSeenAt: new Date().toISOString() };
    this.tabs.set(id, entry);
    this.pageIds.set(page, id);
    this.activeTabId = id;
    this.log('tab_opened', { tabId: id });
    if (url) await this.navigate(id, url);
    this.saveState();
    return id;
  }

  async closeTab(tabId) {
    const entry = this.tabs.get(tabId);
    if (!entry) throw new TabGoneError(tabId);
    if (!entry.agentCreated) throw new UnsafeActionError('Only agent-created tabs may be closed by the session manager (user tabs are never closed)');
    await entry.page.close().catch(() => {});
    this.tabs.delete(tabId);
    const refreshed = await this.refreshTabs({ reason: 'closeTab' });
    this.saveState();
    return { closed: tabId, ...refreshed };
  }

  // ---------- controlled actions ----------
  assertUsableTab(tabId) {
    if (!this.connected) {
      const err = new Error(`Session not connected (state=${this.state})`);
      err.code = 'CONNECTION_LOST';
      throw err;
    }
    return this.getTabOrThrow(tabId ?? this.activeTabId);
  }

  assertAgentTab(entry, op) {
    if (!entry.agentCreated) {
      throw new UnsafeActionError(`${op} is only permitted on agent-created test tabs in Phase 3 (tab ${entry.id} belongs to the user)`);
    }
  }

  async navigate(tabId, url, { timeoutMs = 20000, waitUntil = 'load' } = {}) {
    const entry = this.assertUsableTab(tabId);
    const safe = assertSafeNavigationUrl(url);
    try {
      await entry.page.goto(safe, { timeout: timeoutMs, waitUntil });
    } catch (e) {
      if (/timeout/i.test(e.message)) throw new NavigationTimeoutError(`Navigation to ${safe} timed out after ${timeoutMs}ms: ${sanitizeErrorMessage(e.message)}`);
      throw e;
    }
    entry.url = entry.page.url();
    try { entry.title = await entry.page.title(); } catch { /* keep */ }
    this.activeTabId = entry.id;
    this.saveState();
    return this.inspectTab(entry.id, { includeText: entry.agentCreated });
  }

  async click(tabId, selector, { timeoutMs = 10000 } = {}) {
    const entry = this.assertUsableTab(tabId);
    this.assertAgentTab(entry, 'click');
    await entry.page.click(selector, { timeout: timeoutMs });
    await this.waitForLoad(tabId, { timeoutMs }).catch(() => {});
    return this.inspectTab(tabId);
  }

  async type(tabId, selector, text, { submit = false, timeoutMs = 10000 } = {}) {
    const entry = this.assertUsableTab(tabId);
    this.assertAgentTab(entry, 'type');
    if (typeof entry.page.fill === 'function' && !submit) {
      await entry.page.fill(selector, String(text), { timeout: timeoutMs });
    } else {
      await entry.page.click(selector, { timeout: timeoutMs }).catch(() => {});
      await entry.page.type(selector, String(text), { timeout: timeoutMs }).catch(async () => {
        await entry.page.keyboard.type(String(text));
      });
      if (submit) await entry.page.keyboard.press('Enter');
    }
    if (submit) await this.waitForLoad(tabId, { timeoutMs: 15000 }).catch(() => {});
    return this.inspectTab(tabId);
  }

  async scroll(tabId, { x = 0, y = 600 } = {}) {
    const entry = this.assertUsableTab(tabId);
    this.assertAgentTab(entry, 'scroll');
    try { await entry.page.mouse.wheel(x, y); }
    catch { await entry.page.evaluate(({ x, y }) => window.scrollBy(x, y), { x, y }); }
    return this.inspectTab(tabId);
  }

  async wait(tabId, ms = 500) {
    const entry = this.assertUsableTab(tabId);
    await entry.page.waitForTimeout(ms);
    return { waitedMs: ms, tabId: entry.id };
  }

  async waitForLoad(tabId, { timeoutMs = 15000 } = {}) {
    const entry = this.assertUsableTab(tabId);
    try { await entry.page.waitForLoadState('load', { timeout: timeoutMs }); }
    catch (e) { throw new NavigationTimeoutError(`waitForLoad timed out after ${timeoutMs}ms`); }
    return this.inspectTab(tabId);
  }

  async screenshot(tabId, filePath) {
    const entry = this.assertUsableTab(tabId);
    this.assertAgentTab(entry, 'screenshot');
    fs.mkdirSync(path.dirname(filePath), { recursive: true });
    await entry.page.screenshot({ path: filePath, fullPage: false });
    const stat = fs.statSync(filePath);
    return { tabId: entry.id, path: filePath, bytes: stat.size };
  }

  // ---------- recovery + idempotent execution ----------
  /**
   * Execute fn once under an idempotency key.
   * - completed key  -> skipped (duplicate prevented), cached result returned
   * - uncertain key  -> never auto-replayed unless caller marks it idempotent
   * - connection lost mid-action -> reconnect (approval-aware), re-verify tabs,
   *   then refuse-replay as uncertain for non-idempotent actions.
   */
  async executeAction(key, fn, { idempotent = false, description = '' } = {}) {
    if (!key) throw new Error('executeAction requires an idempotency key');
    const prior = this.task.actions[key];
    if (prior?.status === 'completed') {
      this.log('action_skipped_duplicate', { key });
      return { status: 'skipped_completed', key, result: prior.result ?? null };
    }
    if (prior?.status === 'uncertain' && !idempotent) {
      return { status: 'uncertain_refused_replay', key, error: prior.error ?? null };
    }
    this.task.actions[key] = { status: 'started', description, startedAt: new Date().toISOString() };
    this.task.updatedAt = new Date().toISOString();
    this.saveState();
    try {
      const result = await fn();
      this.task.actions[key] = { status: 'completed', description, result: summarizeResult(result), completedAt: new Date().toISOString() };
      this.task.stepIndex += 1;
      this.task.updatedAt = new Date().toISOString();
      this.saveState();
      return { status: 'completed', key, result };
    } catch (error) {
      const lost = isConnectionLostError(error) || !this.connected || this.state === SESSION_STATES.LOST;
      if (lost) {
        this.task.actions[key] = { status: 'uncertain', description, error: sanitizeErrorMessage(error.message), uncertainAt: new Date().toISOString() };
        this.saveState();
        const recovery = await this.recover();
        if (!recovery.ok) {
          return { status: recovery.blocked ? 'paused_approval' : 'lost', key, recovery, error: sanitizeErrorMessage(error.message) };
        }
        // Recovered: verify tab state; only idempotent actions may re-run, exactly once.
        await this.refreshTabs({ reason: 'recovery' }).catch(() => {});
        if (idempotent) {
          try {
            const result = await fn();
            this.task.actions[key] = { status: 'completed', description, result: summarizeResult(result), completedAt: new Date().toISOString(), recovered: true };
            this.saveState();
            return { status: 'completed_after_recovery', key, result, recovery };
          } catch (e2) {
            return { status: 'uncertain', key, recovery, error: sanitizeErrorMessage(e2.message) };
          }
        }
        return { status: 'uncertain_after_recovery', key, recovery, error: 'Action may have taken effect before disconnect; refusing automatic replay. Re-verify manually.' };
      }
      this.task.actions[key] = { status: 'failed', description, error: sanitizeErrorMessage(error.message), failedAt: new Date().toISOString() };
      this.saveState();
      throw error;
    }
  }

  async recover({ approvalWaitMs = 30000 } = {}) {
    if (!this.endpointSpec) return { ok: false, blocked: false, error: 'No previous endpoint to reconnect to' };
    if (this.browser) { await safeDisconnect(this.browser).catch(() => {}); this.browser = null; }
    this.state = SESSION_STATES.RECOVERING;
    this.log('recovery_started', { endpoint: this.endpointSpec.url });
    const result = await this.connect(this.browserKey, [this.endpointSpec], { approvalWaitMs, httpTimeoutMs: 8000 });
    if (result.ok) {
      this.state = SESSION_STATES.CONNECTED;
      this.log('recovery_succeeded', { via: result.via });
      return { ok: true, via: result.via, durationMs: result.durationMs };
    }
    if (result.blocked || result.classification?.code === 'approval_pending') {
      this.state = SESSION_STATES.PAUSED_APPROVAL;
      this.log('recovery_paused_approval', {});
      return { ok: false, blocked: true, classification: result.classification ?? this.lastConnectionError, userAction: 'Chrome approval is required: click Allow on the remote-debugging prompt in Chrome, then resume. The task state/actions are preserved; nothing was replayed.' };
    }
    this.state = SESSION_STATES.FAILED;
    return { ok: false, blocked: false, classification: result.classification ?? this.lastConnectionError, attempts: result.attempts };
  }

  /** Force a transport interrupt (used by Phase 3 tests; never touches the user browser). */
  async simulateInterruption() {
    const res = await this.debugDisconnectTransport();
    this.state = SESSION_STATES.LOST;
    return res;
  }
}

function summarizeResult(result) {
  if (result == null) return null;
  if (typeof result !== 'object') return String(result).slice(0, 500);
  const { tabId, url, title, status, key } = result;
  return { tabId: tabId ?? null, url: url ?? null, title: title ?? null, status: status ?? null, key: key ?? null };
}

export function classifySessionError(error) {
  if (error?.code === 'TAB_GONE') return 'tab_gone';
  if (error?.code === 'NAVIGATION_TIMEOUT') return 'navigation_timeout';
  if (error?.code === 'UNSAFE_ACTION') return 'unsafe_action';
  return classifyConnectionError(error).code;
}
