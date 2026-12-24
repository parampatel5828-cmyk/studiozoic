/**
 * Per-browser connection adapters.
 *
 * Chrome and Edge are intentionally kept separate:
 *  - Chrome 144+ (this machine: 159) can expose a permission-gated WebSocket
 *    endpoint recorded in DevToolsActivePort. HTTP discovery returns 404
 *    until the user allows remote debugging; the WS handshake triggers the
 *    permission prompt. Chrome < 144 uses plain HTTP CDP discovery.
 *  - Edge (this machine: no DevToolsActivePort, no debug port) is attached
 *    over plain HTTP CDP only, and only if it was launched with
 *    --remote-debugging-port against a non-default --user-data-dir.
 *    The agent never changes Edge settings or relaunches it.
 */

export function buildChromeEndpoints(candidate) {
  const endpoints = [];
  if (candidate?.http?.ok && candidate.http.url) {
    endpoints.push({ kind: 'http', url: candidate.http.url });
  }
  if (candidate?.browserPath && candidate?.port) {
    endpoints.push({
      kind: 'ws-permission',
      url: `ws://127.0.0.1:${candidate.port}${candidate.browserPath}`,
    });
  }
  if (!candidate?.http?.ok && candidate?.port) {
    endpoints.push({ kind: 'http', url: `http://127.0.0.1:${candidate.port}` });
  }
  // De-duplicate by kind+url, keep order: HTTP first when ready, then WS.
  const seen = new Set();
  return endpoints.filter((e) => {
    const key = `${e.kind}|${e.url}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

export function buildEdgeEndpoints(candidate) {
  if (!candidate?.port) return [];
  if (candidate.http?.ok && candidate.http.url) {
    return [{ kind: 'http', url: candidate.http.url }];
  }
  return [{ kind: 'http', url: `http://127.0.0.1:${candidate.port}` }];
}

export const BROWSER_ADAPTERS = {
  chrome: {
    key: 'chrome',
    displayName: 'Google Chrome',
    buildEndpoints: buildChromeEndpoints,
    supportsPermissionWebSocket: true,
    enablementHint:
      'In Chrome open chrome://inspect/#remote-debugging and enable remote debugging for this browser instance if prompted; then approve the permission prompt that appears when the agent connects.',
  },
  edge: {
    key: 'edge',
    displayName: 'Microsoft Edge',
    buildEndpoints: buildEdgeEndpoints,
    supportsPermissionWebSocket: false,
    enablementHint:
      'Edge must be launched with --remote-debugging-port=<port> and a non-default --user-data-dir before CDP attachment is possible. That relaunch requires explicit user approval; the agent never modifies Edge settings.',
  },
};

export function getAdapter(browserKey) {
  return BROWSER_ADAPTERS[String(browserKey ?? '').toLowerCase()] ?? null;
}
