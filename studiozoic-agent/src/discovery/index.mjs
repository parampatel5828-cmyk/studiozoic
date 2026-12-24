import { loadConfig } from '../config.mjs';
import { getAdapter } from '../connection/adapters.mjs';
import {
  checkConnectionHealth,
  enumerateTabs,
  safeDisconnect,
  sanitizeErrorMessage,
  tryConnect,
} from '../connection/cdp.mjs';
import {
  collectUserDataDirs,
  getListeningTcpPorts,
  probeDevToolsHttp,
  readDevToolsActivePort,
} from './endpoints.mjs';
import { detectInstalledBrowsers } from './installed.mjs';
import { detectRunningBrowserProcesses } from './processes.mjs';

const BROWSER_DISPLAY_NAMES = {
  chrome: 'Google Chrome',
  edge: 'Microsoft Edge',
};

function safeEndpointView(candidate) {
  return {
    port: candidate.port,
    host: candidate.host,
    endpoint: `http://${candidate.host}:${candidate.port}`,
    sources: candidate.sources,
    sourceDetails: candidate.sourceDetails,
    userDataDirs: candidate.userDataDirs,
    browserPath: candidate.browserPath ?? null,
    listeningOwnerPids: candidate.listeningOwnerPids,
    listeningAddresses: candidate.listeningAddresses,
    socketOwnerConflict: candidate.socketOwnerConflict ?? null,
    http: candidate.http,
    cdpCheck: candidate.cdpCheck,
    accessible: Boolean(candidate.cdpCheck?.accessible),
    adapterEndpoints: candidate.adapterEndpoints ?? [],
    permissionBased: Boolean(candidate.browserPath),
  };
}

function buildUserAction(browserKey, displayName, running, candidates) {
  if (!running) return null;
  if (candidates.some((c) => c.cdpCheck?.accessible)) return null;

  const restricted = candidates.filter((c) =>
    [
      'approval_or_not_exposed',
      'forbidden',
      'authentication_required',
      'http_error',
      'invalid_response',
    ].includes(c.http?.classification)
  );

  if (restricted.length > 0) {
    const details = restricted
      .map((c) => `port ${c.port} returned HTTP ${c.http.statusCode ?? 'n/a'} (${c.http.classification})`)
      .join('; ');
    if (browserKey === 'chrome') {
      return `${displayName} is running and a DevTools port is present (${details}), but HTTP discovery is not exposed. Chrome 144+ gates the default-profile debugging server behind user permission: the HTTP endpoints return 404 and only a WebSocket connection to the DevToolsActivePort path can proceed, which shows a permission prompt in Chrome. Exact action: open chrome://inspect/#remote-debugging in Chrome, enable remote debugging for this browser instance if asked, then approve the permission prompt when the agent connects (validate CLI waits for it). Approving a prompt alone may not help if remote debugging was never enabled there. This agent will not restart, close, or bypass ${displayName}.`;
    }
    return `${displayName} is running and a DevTools port is present, but ${details}. This agent will not restart, close, or bypass ${displayName}.`;
  }

  if (candidates.length === 0) {
    return `${displayName} is running but exposes no remote-debugging endpoint, so its existing tabs cannot be attached. Enabling existing-session access requires explicit user action: approve a browser remote-debugging prompt, or relaunch ${displayName} with a dedicated user-data-dir and --remote-debugging-port=<port> with the user's permission. This agent did not restart or close ${displayName}.`;
  }

  return `${displayName} exposes a DevTools port, but a CDP session could not be established. Check the browser's remote-debugging approval/origin settings; the agent did not restart or close the browser.`;
}

function determineStatus(running, candidates, accessible) {
  if (!running) return 'not_running';
  if (accessible) return 'accessible_existing_session';
  if (candidates.length === 0) return 'running_no_debug_endpoint';
  if (candidates.some((c) => c.http?.ok && c.cdpCheck?.attempted && !c.cdpCheck?.accessible)) {
    return 'endpoint_found_connection_failed';
  }
  if (candidates.some((c) => c.http?.classification !== 'connection_failed')) {
    return 'endpoint_restricted';
  }
  return 'endpoint_stale_or_unavailable';
}

export async function discoverBrowsers({ config = loadConfig(), attemptCdp = true } = {}) {
  const timeoutMs = config.powershellTimeoutMs ?? 10000;
  const [processResult, installed, listenerResult] = await Promise.all([
    detectRunningBrowserProcesses({ timeoutMs }),
    detectInstalledBrowsers({ timeoutMs }),
    getListeningTcpPorts({ timeoutMs }),
  ]);

  const warnings = [];
  if (processResult.warning) warnings.push(processResult.warning);
  if (listenerResult.warning) warnings.push(listenerResult.warning);

  const userDataDirEntries = collectUserDataDirs({
    config,
    processes: processResult.processes,
  });

  const browsers = {};

  for (const browserKey of ['chrome', 'edge']) {
    const displayName = BROWSER_DISPLAY_NAMES[browserKey];
    const processes = processResult.processes.filter((p) => p.browser === browserKey);
    const mainProcesses = processes.filter((p) => p.isMainProcess);
    const running = processes.length > 0;
    const browserPids = new Set(processes.map((p) => p.pid));
    const browserListeners = listenerResult.listeners.filter((l) => browserPids.has(l.pid));
    const allListenersByPort = new Map();
    for (const listener of listenerResult.listeners) {
      if (!allListenersByPort.has(listener.port)) allListenersByPort.set(listener.port, []);
      allListenersByPort.get(listener.port).push(listener);
    }

    const userDataDirs = userDataDirEntries
      .filter((entry) => entry.browser === browserKey)
      .map((entry) => ({
        path: entry.path,
        source: entry.source,
        devToolsActivePort: readDevToolsActivePort(entry.path),
      }));

    const candidates = new Map();
    const addCandidate = (port, detail = {}) => {
      if (!Number.isInteger(port) || port < 1 || port > 65535) return;
      if (!candidates.has(port)) {
        candidates.set(port, {
          port,
          host: '127.0.0.1',
          sources: [],
          sourceDetails: {},
          userDataDirs: [],
          browserPath: null,
          listeningOwnerPids: [],
          listeningAddresses: [],
          socketOwnerConflict: null,
        });
      }
      const candidate = candidates.get(port);
      if (detail.source) {
        if (!candidate.sources.includes(detail.source)) candidate.sources.push(detail.source);
        candidate.sourceDetails[detail.source] = detail;
      }
      if (detail.userDataDir && !candidate.userDataDirs.includes(detail.userDataDir)) {
        candidate.userDataDirs.push(detail.userDataDir);
      }
      if (detail.browserPath) candidate.browserPath = detail.browserPath;
    };

    for (const dir of userDataDirs) {
      const active = dir.devToolsActivePort;
      if (active.exists && active.valid) {
        const listeningOwner = (allListenersByPort.get(active.port) ?? []).find(
          (l) => !browserPids.has(l.pid)
        );
        if (!running) {
          // Do not probe a stale DevToolsActivePort when the browser is not running.
          continue;
        }
        if (listeningOwner && !browserListeners.some((l) => l.port === active.port)) {
          warnings.push(
            `${displayName} DevToolsActivePort lists port ${active.port}, but that port is owned by PID ${listeningOwner.pid}, not ${displayName}; it was not probed.`
          );
          continue;
        }
        addCandidate(active.port, {
          source: 'DevToolsActivePort',
          userDataDir: dir.path,
          filePath: active.filePath,
          browserPath: active.browserPath,
          modifiedAt: active.modifiedAt,
        });
      }
    }

    for (const proc of mainProcesses) {
      if (proc.flags.remoteDebuggingPort) {
        addCandidate(proc.flags.remoteDebuggingPort, {
          source: `process_flag:${proc.pid}`,
          pid: proc.pid,
        });
      }
    }

    for (const listener of browserListeners) {
      addCandidate(listener.port, {
        source: `listening_socket:${listener.pid}`,
        pid: listener.pid,
        localAddress: listener.localAddress,
      });
      const candidate = candidates.get(listener.port);
      if (!candidate.listeningOwnerPids.includes(listener.pid)) {
        candidate.listeningOwnerPids.push(listener.pid);
      }
      if (listener.localAddress && !candidate.listeningAddresses.includes(listener.localAddress)) {
        candidate.listeningAddresses.push(listener.localAddress);
      }
    }

    const candidateList = [...candidates.values()];
    for (const candidate of candidateList) {
      const otherOwners = (allListenersByPort.get(candidate.port) ?? []).filter(
        (l) => !browserPids.has(l.pid)
      );
      if (otherOwners.length > 0 && candidate.listeningOwnerPids.length === 0) {
        candidate.socketOwnerConflict = otherOwners.map((l) => l.pid);
      }
      candidate.http = await probeDevToolsHttp(candidate.port, {
        timeoutMs: config.probeTimeoutMs ?? 1500,
        host: candidate.host,
      });
    }

    const adapter = getAdapter(browserKey);
    for (const candidate of candidateList) {
      candidate.adapterEndpoints = adapter ? adapter.buildEndpoints(candidate) : [];
    }

    if (attemptCdp) {
      for (const candidate of candidateList) {
        const specs = candidate.adapterEndpoints;
        if (specs.length === 0) {
          candidate.cdpCheck = {
            attempted: false,
            accessible: false,
            error: 'No adapter endpoints for this candidate',
          };
          continue;
        }
        const attemptLog = [];
        let success = null;
        for (const spec of specs) {
          // HTTP-ready endpoints connect fast; permission WebSocket may wait
          // for the user prompt, so give it the longer configured timeout.
          const timeoutMs =
            spec.kind === 'ws-permission'
              ? Math.max(config.playwrightConnectTimeoutMs ?? 5000, 8000)
              : (config.playwrightConnectTimeoutMs ?? 5000);
          const attempt = await tryConnect(spec, { timeoutMs });
          attemptLog.push({
            kind: spec.kind,
            url: spec.url,
            ok: attempt.ok,
            classification: attempt.classification?.code ?? null,
          });
          if (attempt.ok) {
            try {
              const health = checkConnectionHealth(attempt.browser);
              const enumerated = await enumerateTabs(attempt.browser, { titleTimeoutMs: 2000 });
              success = {
                kind: spec.kind,
                browserVersion: health.browserVersion,
                tabCount: enumerated.tabCount,
                cdpPageTargetCount: enumerated.cdpPageTargetCount,
              };
            } finally {
              await safeDisconnect(attempt.browser);
            }
            break;
          }
        }
        candidate.cdpCheck = success
          ? {
              attempted: true,
              accessible: true,
              via: success.kind,
              browserVersion: success.browserVersion,
              tabCount: success.tabCount,
              cdpPageTargetCount: success.cdpPageTargetCount,
              attempts: attemptLog,
              error: null,
            }
          : {
              attempted: true,
              accessible: false,
              attempts: attemptLog,
              error: attemptLog
                .filter((a) => !a.ok)
                .map((a) => `${a.kind}: ${a.classification ?? 'failed'}`)
                .join('; '),
            };
      }
    } else {
      for (const candidate of candidateList) {
        candidate.cdpCheck = {
          attempted: false,
          accessible: false,
          error: 'CDP connection check skipped',
        };
      }
    }

    const endpoints = candidateList.map(safeEndpointView);
    const existingSessionAccessible = endpoints.some((e) => e.accessible);
    const status = determineStatus(running, candidates.size ? candidateList : [], existingSessionAccessible);

    browsers[browserKey] = {
      displayName,
      running,
      processCount: processes.length,
      installed: installed[browserKey] ?? [],
      mainProcesses: mainProcesses.map((p) => ({
        pid: p.pid,
        parentPid: p.parentPid,
        executablePath: p.executablePath,
        flags: p.flags,
      })),
      userDataDirs,
      endpoints,
      existingSessionAccessible,
      status,
      userActionRequired: buildUserAction(
        browserKey,
        displayName,
        running,
        candidateList
      ),
    };
  }

  const runningBrowsers = Object.entries(browsers)
    .filter(([, b]) => b.running)
    .map(([key]) => key);
  const accessibleBrowsers = Object.entries(browsers)
    .filter(([, b]) => b.existingSessionAccessible)
    .map(([key]) => key);
  const allEndpoints = Object.values(browsers).flatMap((b) => b.endpoints);
  const actions = Object.values(browsers)
    .map((b) => b.userActionRequired)
    .filter(Boolean);

  return {
    generatedAt: new Date().toISOString(),
    platform: process.platform,
    configPath: config._configPath ?? null,
    policy: {
      readOnlyDiscovery: true,
      secretsAccessed: false,
      cookiesExtracted: false,
      tokensExtracted: false,
      browserRestartedOrClosed: false,
      isolatedBrowserLaunched: false,
      playwrightConnectDisconnectsOnly: true,
    },
    browsers,
    summary: {
      installedBrowsers: {
        chrome: browsers.chrome.installed.length > 0,
        edge: browsers.edge.installed.length > 0,
      },
      runningBrowsers,
      endpointsDiscovered: allEndpoints.length,
      httpReadyEndpoints: allEndpoints.filter((e) => e.http.ok).length,
      existingSessionAccessible: accessibleBrowsers.length > 0,
      accessibleBrowsers,
      userActionRequired: actions,
      warnings,
      listenerDiscoveryMethod: listenerResult.method,
    },
  };
}
