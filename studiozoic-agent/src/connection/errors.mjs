/**
 * Connection error classification for existing-browser CDP attachment.
 * Pure functions only — safe to unit test without any browser.
 *
 * Chrome 144+ permission model (documented by agent-browser CDP-mode docs and
 * consistent with live probing of Chrome 159 on this machine):
 *  - The browser listens on its DevTools port and writes DevToolsActivePort.
 *  - HTTP discovery (/json/*) returns 404 until remote debugging is allowed.
 *  - A WebSocket connection to ws://127.0.0.1:<port><browserPath> triggers a
 *    user permission prompt in the browser; the handshake stays pending
 *    until the user approves. Timeout while pending => APPROVAL_PENDING.
 */

export const CONNECTION_ERROR_CODES = {
  APPROVAL_PENDING: 'approval_pending',
  HTTP_NOT_READY: 'http_not_ready',
  ORIGIN_FORBIDDEN: 'origin_forbidden',
  CONNECTION_REFUSED: 'connection_refused',
  TIMEOUT: 'timeout',
  PROTOCOL_MISMATCH: 'protocol_mismatch',
  INVALID_ENDPOINT: 'invalid_endpoint',
  NO_ENDPOINT: 'no_endpoint',
  UNKNOWN: 'unknown',
};

export function classifyConnectionError(error, { endpointKind = null, httpClassification = null } = {}) {
  const message = String(error?.message ?? error ?? '');
  const lowered = message.toLowerCase();

  if (httpClassification === 'approval_or_not_exposed' || /unexpected status 404/.test(lowered)) {
    return {
      code: CONNECTION_ERROR_CODES.HTTP_NOT_READY,
      userAction: 'Endpoint answered HTTP 404: remote debugging is not exposed over HTTP. Use the WebSocket permission endpoint from DevToolsActivePort and approve the prompt in the browser.',
    };
  }
  if (/403|forbidden|remote-allow-origins|rejected an incoming websocket/.test(lowered)) {
    return {
      code: CONNECTION_ERROR_CODES.ORIGIN_FORBIDDEN,
      userAction: 'The browser rejected the connection origin. Playwright/CDP clients must not set a web Origin; if rejection persists use a dedicated automation profile launched with an explicit --remote-allow-origins value (requires user approval to relaunch).',
    };
  }
  if (/econnrefused|connection refused|connecterror/.test(lowered)) {
    return {
      code: CONNECTION_ERROR_CODES.CONNECTION_REFUSED,
      userAction: 'Nothing accepted the connection on that port. Confirm the browser is running and the port still belongs to its main process.',
    };
  }
  if (/timeout|timed out/.test(lowered)) {
    if (endpointKind === 'ws-permission') {
      return {
        code: CONNECTION_ERROR_CODES.APPROVAL_PENDING,
        userAction: 'The WebSocket handshake stayed pending until timeout. Chrome 144+ shows a remote-debugging permission prompt on first connection: approve it in the browser window (enable via chrome://inspect/#remote-debugging if no prompt appears), then retry.',
      };
    }
    return {
      code: CONNECTION_ERROR_CODES.TIMEOUT,
      userAction: 'Connection timed out. Check the browser is running and responsive, then retry.',
    };
  }
  if (/this does not look like a devtools server|invalid.*websocket|unexpected status|protocol/.test(lowered)) {
    return {
      code: CONNECTION_ERROR_CODES.PROTOCOL_MISMATCH,
      userAction: 'The endpoint answered but did not speak DevTools HTTP/WebSocket. Verify the port belongs to the expected browser main process.',
    };
  }
  if (/invalid cdp port|unsupported cdp endpoint|cdp endpoint is required/.test(lowered)) {
    return {
      code: CONNECTION_ERROR_CODES.INVALID_ENDPOINT,
      userAction: 'The supplied endpoint is not a valid port or http(s)/ws(s) URL.',
    };
  }
  return {
    code: CONNECTION_ERROR_CODES.UNKNOWN,
    userAction: 'Connection failed for an unclassified reason. See the sanitized error message.',
  };
}

export function isApprovalPendingClassification(classified) {
  return classified?.code === CONNECTION_ERROR_CODES.APPROVAL_PENDING;
}

export function isBlockedClassification(classified) {
  return [
    CONNECTION_ERROR_CODES.APPROVAL_PENDING,
    CONNECTION_ERROR_CODES.HTTP_NOT_READY,
    CONNECTION_ERROR_CODES.ORIGIN_FORBIDDEN,
    CONNECTION_ERROR_CODES.NO_ENDPOINT,
  ].includes(classified?.code);
}
