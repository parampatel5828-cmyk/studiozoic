import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';

import {
  SessionManager,
  assertSafeNavigationUrl,
  classifySessionError,
} from '../src/session/session-manager.mjs';

function mockPage(initialUrl = 'https://example.com/', title = 'Example') {
  const page = {
    _url: initialUrl, _title: title, _closed: false, fronted: false,
    isClosed: () => page._closed,
    url: () => page._url,
    title: async () => page._title,
    goto: async (url) => { page._url = url; },
    click: async () => { page._clicked = true; },
    fill: async (sel, text) => { page._filled = [sel, text]; },
    type: async (sel, text) => { page._typed = [sel, text]; },
    keyboard: { type: async () => {}, press: async () => {} },
    mouse: { wheel: async () => {} },
    waitForTimeout: async () => {},
    waitForLoadState: async () => {},
    bringToFront: async () => { page.fronted = true; },
    close: async () => { page._closed = true; },
    screenshot: async ({ path: p }) => { await fs.writeFile(p, 'png-bytes'); },
    evaluate: async (fn) => {
      if (typeof fn !== 'function') return null;
      // Don't execute page functions against the mock DOM; return safe defaults.
      return '';
    },
    context: () => ({
      pages: () => mockContext.pages(),
      newCDPSession: async () => ({ send: async () => ({ targetInfo: { targetId: page._targetId } }), detach: async () => {} }),
    }),
  };
  page._targetId = `target-${Math.random().toString(36).slice(2, 8)}`;
  return page;
}

const mockContext = {
  _pages: [],
  pages() { return this._pages; },
  newCDPSession: async () => ({ send: async () => ({}), detach: async () => {} }),
};

function mockBrowser(pages) {
  mockContext._pages = pages;
  return {
    contexts: () => [mockContext],
    isConnected: () => true,
    version: () => '159.0.8154.113',
    on: () => {},
    close: async () => {},
    newBrowserCDPSession: async () => ({ send: async () => ({ targetInfos: [] }), detach: async () => {} }),
  };
}

async function managerWithPages(pages, opts = {}) {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'sz-session-test-'));
  const m = new SessionManager({ stateDir: path.join(dir, 'state'), ...opts });
  m.browser = mockBrowser(pages);
  m.state = 'connected';
  m.browserKey = 'chrome';
  await m.refreshTabs({ reason: 'test-setup' });
  return { m, dir };
}

test('assertSafeNavigationUrl allows public http(s), blocks chrome/data/credentials', () => {
  assert.equal(assertSafeNavigationUrl('https://www.google.com/'), 'https://www.google.com/');
  assert.equal(assertSafeNavigationUrl('http://example.com/path?q=1'), 'http://example.com/path?q=1');
  for (const bad of ['chrome://settings', 'about:blank', 'data:text/html,hi', 'file:///etc/passwd', 'javascript:alert(1)', 'https://user:pass@example.com/']) {
    assert.throws(() => assertSafeNavigationUrl(bad), /Blocked|Invalid/, bad);
  }
});

test('tab registry assigns stable ids and detects externally closed tabs', async () => {
  const p1 = mockPage('https://www.youtube.com/', 'YouTube');
  const p2 = mockPage('about:blank', '');
  // about:blank is a fine initial page object; registry must not navigate it.
  const { m, dir } = await managerWithPages([p1, p2]);
  try {
    const tabs1 = m.listTabs();
    assert.equal(tabs1.length, 2);
    assert.equal(tabs1[0].id, 'tab-1');
    assert.equal(tabs1[1].id, 'tab-2');

    const again = await m.refreshTabs({});
    assert.deepEqual(again.added, []);
    assert.deepEqual(m.listTabs().map((t) => t.id), ['tab-1', 'tab-2']);

    p2._closed = true;
    const afterClose = await m.refreshTabs({});
    assert.deepEqual(afterClose.closed, ['tab-2']);
    assert.throws(() => m.getTabOrThrow('tab-2'), /no longer exists/);
    assert.equal(classifySessionError(Object.assign(new Error('x'), { code: 'TAB_GONE' })), 'tab_gone');
  } finally { await fs.rm(dir, { recursive: true, force: true }); }
});

test('inspectTab returns verified title/url and never assumes a dead tab', async () => {
  const p1 = mockPage('https://example.com/a', 'A Page');
  const { m, dir } = await managerWithPages([p1]);
  try {
    const info = await m.inspectTab('tab-1');
    assert.equal(info.url, 'https://example.com/a');
    assert.equal(info.title, 'A Page');
    p1._closed = true;
    await assert.rejects(() => m.inspectTab('tab-1'), /no longer exists/);
  } finally { await fs.rm(dir, { recursive: true, force: true }); }
});

test('click/type/scroll/screenshot are refused on user tabs, allowed on agent tabs', async () => {
  const userPage = mockPage('https://example.com/', 'User');
  const { m, dir } = await managerWithPages([userPage]);
  try {
    await assert.rejects(() => m.click('tab-1', '#btn'), /only permitted on agent-created/);
    await assert.rejects(() => m.type('tab-1', '#q', 'hello'), /only permitted on agent-created/);
    await assert.rejects(() => m.scroll('tab-1'), /only permitted on agent-created/);

    mockContext.newPage = async () => mockPage('about:blank', '');
    const agentTab = await m.openTab();
    assert.equal(m.listTabs().find((t) => t.id === agentTab).agentCreated, true);
    await m.type(agentTab, "input[name='q']", 'Studiozoic');
    await m.click(agentTab, '#go');
    await m.scroll(agentTab, { y: 300 });
    const shotPath = path.join(dir, 'shot.png');
    const shot = await m.screenshot(agentTab, shotPath);
    assert.equal(shot.bytes, 9);
    await assert.rejects(() => m.closeTab('tab-1'), /may be closed/);
  } finally { await fs.rm(dir, { recursive: true, force: true }); }
});

test('navigate blocks unsafe protocols and classifies timeouts', async () => {
  const p1 = mockPage('https://example.com/', 'Ex');
  p1.goto = async () => { throw new Error('Timeout 20000ms exceeded'); };
  const { m, dir } = await managerWithPages([p1]);
  try {
    await assert.rejects(() => m.navigate('tab-1', 'chrome://settings'), /Blocked navigation protocol/);
    // User tabs may be navigated only in owner-approved test flows; here just check timeout classification via agent tab path:
    const agentTabPage = mockPage('about:blank', '');
    agentTabPage.goto = async () => { throw new Error('Timeout 5000ms exceeded'); };
    m.pageIds.set(agentTabPage, 'tab-x');
    m.tabs.set('tab-x', { id: 'tab-x', page: agentTabPage, contextIndex: 0, pageIndex: 9, url: 'about:blank', title: null, closed: false, agentCreated: true });
    await assert.rejects(() => m.navigate('tab-x', 'https://10.255.255.1/'), (e) => e.code === 'NAVIGATION_TIMEOUT');
  } finally { await fs.rm(dir, { recursive: true, force: true }); }
});

test('executeAction prevents duplicate replay of completed actions', async () => {
  const { m, dir } = await managerWithPages([mockPage()]);
  try {
    let calls = 0;
    const fn = async () => { calls += 1; return { done: calls }; };
    const first = await m.executeAction('act-1', fn, { idempotent: true });
    const second = await m.executeAction('act-1', fn, { idempotent: true });
    assert.equal(first.status, 'completed');
    assert.equal(second.status, 'skipped_completed');
    assert.equal(calls, 1);
  } finally { await fs.rm(dir, { recursive: true, force: true }); }
});

test('executeAction marks uncertain and refuses replay for non-idempotent actions after loss', async () => {
  const { m, dir } = await managerWithPages([mockPage(), mockPage()]);
  try {
    // Simulate completed recovery path deterministically: stub recover().
    m.recover = async () => ({ ok: true, via: 'ws-permission' });
    let calls = 0;
    const lostFn = async () => { calls += 1; m.state = 'lost'; throw new Error('Target page, context or browser has been closed'); };
    const res = await m.executeAction('act-risky', lostFn, { idempotent: false });
    assert.equal(res.status, 'uncertain_after_recovery');
    assert.equal(m.task.actions['act-risky'].status, 'uncertain');

    const replay = await m.executeAction('act-risky', async () => { calls += 1; }, { idempotent: false });
    assert.equal(replay.status, 'uncertain_refused_replay');
    assert.equal(calls, 1); // never replayed
  } finally { await fs.rm(dir, { recursive: true, force: true }); }
});

test('state persists completed actions and survives a new manager instance', async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'sz-session-persist-'));
  try {
    const stateDir = path.join(dir, 'state');
    const a = new SessionManager({ stateDir });
    a.beginTask('phase3-unit');
    await a.executeAction('persist-1', async () => ({ url: 'https://example.com/' }), { idempotent: true });
    const b = new SessionManager({ stateDir });
    assert.equal(b.task.taskId, 'phase3-unit');
    assert.equal(b.task.actions['persist-1'].status, 'completed');
    let calls = 0;
    const dup = await b.executeAction('persist-1', async () => { calls += 1; }, { idempotent: true });
    assert.equal(dup.status, 'skipped_completed');
    assert.equal(calls, 0);
  } finally { await fs.rm(dir, { recursive: true, force: true }); }
});
