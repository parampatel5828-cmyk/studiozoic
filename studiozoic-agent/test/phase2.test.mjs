import assert from 'node:assert/strict';
import test from 'node:test';

import { buildChromeEndpoints, buildEdgeEndpoints, getAdapter } from '../src/connection/adapters.mjs';
import {
  checkConnectionHealth,
  safeDisconnect,
  switchToTab,
  verifyBrowserIdentity,
} from '../src/connection/cdp.mjs';
import {
  classifyConnectionError,
  CONNECTION_ERROR_CODES,
  isApprovalPendingClassification,
  isBlockedClassification,
} from '../src/connection/errors.mjs';

test('chrome adapter prefers ready HTTP then permission WebSocket', () => {
  const ready = buildChromeEndpoints({
    port: 9222,
    browserPath: '/devtools/browser/abc',
    http: { ok: true, url: 'http://127.0.0.1:9222' },
  });
  assert.deepEqual(
    ready.map((e) => e.kind),
    ['http', 'ws-permission']
  );
  assert.equal(ready[1].url, 'ws://127.0.0.1:9222/devtools/browser/abc');
});

test('chrome adapter still exposes permission WS when HTTP is 404', () => {
  const endpoints = buildChromeEndpoints({
    port: 9222,
    browserPath: '/devtools/browser/abc',
    http: { ok: false, classification: 'approval_or_not_exposed' },
  });
  assert.ok(endpoints.some((e) => e.kind === 'ws-permission'));
  assert.ok(endpoints.some((e) => e.kind === 'http'));
});

test('edge adapter never invents a permission WebSocket', () => {
  const endpoints = buildEdgeEndpoints({
    port: 9333,
    browserPath: '/devtools/browser/should-not-be-used',
    http: { ok: false },
  });
  assert.equal(endpoints.length, 1);
  assert.equal(endpoints[0].kind, 'http');
  assert.equal(getAdapter('edge').supportsPermissionWebSocket, false);
  assert.equal(getAdapter('chrome').supportsPermissionWebSocket, true);
  assert.equal(getAdapter('firefox'), null);
});

test('classifyConnectionError maps approval timeout to approval_pending', () => {
  const classified = classifyConnectionError(new Error('Timeout 25000ms exceeded. <ws connecting>'), {
    endpointKind: 'ws-permission',
  });
  assert.equal(classified.code, CONNECTION_ERROR_CODES.APPROVAL_PENDING);
  assert.equal(isApprovalPendingClassification(classified), true);
  assert.equal(isBlockedClassification(classified), true);
  assert.match(classified.userAction, /chrome:\/\/inspect/);
});

test('classifyConnectionError maps plain timeout to timeout (not blocked)', () => {
  const classified = classifyConnectionError(new Error('Timeout 5000ms exceeded'), { endpointKind: 'http' });
  assert.equal(classified.code, CONNECTION_ERROR_CODES.TIMEOUT);
  assert.equal(isBlockedClassification(classified), false);
});

test('classifyConnectionError maps 404, 403, refused and invalid inputs', () => {
  assert.equal(
    classifyConnectionError(new Error('Unexpected status 404 when connecting')).code,
    CONNECTION_ERROR_CODES.HTTP_NOT_READY
  );
  assert.equal(
    classifyConnectionError(new Error('Rejected ... Use --remote-allow-origins=*')).code,
    CONNECTION_ERROR_CODES.ORIGIN_FORBIDDEN
  );
  assert.equal(
    classifyConnectionError(Object.assign(new Error('connect ECONNREFUSED 127.0.0.1:9222'), {})).code,
    CONNECTION_ERROR_CODES.CONNECTION_REFUSED
  );
  assert.equal(
    classifyConnectionError(new Error('Invalid CDP port: 70000')).code,
    CONNECTION_ERROR_CODES.INVALID_ENDPOINT
  );
  assert.equal(
    classifyConnectionError(new Error('something totally different')).code,
    CONNECTION_ERROR_CODES.UNKNOWN
  );
});

test('verifyBrowserIdentity passes when owner PID and version match', () => {
  const result = verifyBrowserIdentity({
    expectedMainPids: [19536],
    listeningOwnerPids: [19536],
    expectedVersion: '159.0.8154.113',
    connectedVersion: '159.0.8154.113',
    expectedBrowserKey: 'chrome',
    connectedBrowserName: 'chrome',
  });
  assert.equal(result.verified, true);
  assert.ok(result.checks.every((c) => c.result === 'pass'));
});

test('verifyBrowserIdentity fails on wrong owner or version, unknown when inputs missing', () => {
  const wrongOwner = verifyBrowserIdentity({
    expectedMainPids: [19536],
    listeningOwnerPids: [9999],
    expectedVersion: '159.0.8154.113',
    connectedVersion: '159.0.8154.113',
  });
  assert.equal(wrongOwner.verified, false);

  const wrongVersion = verifyBrowserIdentity({
    expectedMainPids: [19536],
    listeningOwnerPids: [19536],
    expectedVersion: '159.0.8154.113',
    connectedVersion: '131.0.6778.33',
  });
  assert.equal(wrongVersion.verified, false);

  const unknown = verifyBrowserIdentity({});
  assert.equal(unknown.verified, true); // no failing checks; all unknown
  assert.ok(unknown.checks.every((c) => c.result === 'unknown'));
});

test('checkConnectionHealth and safeDisconnect work with mock browsers', async () => {
  let closed = false;
  const mock = {
    isConnected: () => true,
    version: () => '159.0.8154.113',
    contexts: () => [{}],
    close: async () => {
      closed = true;
    },
  };
  const health = checkConnectionHealth(mock);
  assert.equal(health.healthy, true);
  assert.equal(health.browserVersion, '159.0.8154.113');
  assert.equal(health.contexts, 1);

  const disconnected = await safeDisconnect(mock);
  assert.equal(disconnected.disconnected, true);
  assert.equal(closed, true);

  const throwing = {
    isConnected: () => {
      throw new Error('gone');
    },
    version: () => {
      throw new Error('gone');
    },
    contexts: () => {
      throw new Error('gone');
    },
    close: async () => {
      throw new Error('already disconnected');
    },
  };
  assert.equal(checkConnectionHealth(throwing).healthy, false);
  const swallowed = await safeDisconnect(throwing);
  assert.equal(swallowed.disconnected, false);
  assert.match(swallowed.error, /already disconnected/);
  assert.deepEqual(await safeDisconnect(null), { disconnected: false, error: 'no browser handle' });
});

test('switchToTab uses bringToFront and reports missing tabs', async () => {
  let fronted = false;
  const pages = [
    { url: () => 'https://example.com/1', bringToFront: async () => {} },
    {
      url: () => 'https://example.com/2',
      bringToFront: async () => {
        fronted = true;
      },
    },
  ];
  const mockBrowser = { contexts: () => [{ pages: () => pages }] };
  const ok = await switchToTab(mockBrowser, 1);
  assert.equal(ok.switched, true);
  assert.equal(fronted, true);
  assert.equal(ok.url, 'https://example.com/2');

  const missing = await switchToTab(mockBrowser, 9);
  assert.equal(missing.switched, false);
});
