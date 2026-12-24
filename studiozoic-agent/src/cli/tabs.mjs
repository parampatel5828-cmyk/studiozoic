#!/usr/bin/env node
import {
  checkConnectionHealth,
  enumerateTabs,
  normalizeEndpoint,
  safeDisconnect,
  sanitizeErrorMessage,
  tryConnect,
} from '../connection/cdp.mjs';
import { discoverBrowsers } from '../discovery/index.mjs';

function parseArgs(argv) {
  const options = { port: null, endpoint: null, browser: null };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--help' || arg === '-h') {
      options.help = true;
    } else if (arg === '--port' || arg === '-p') {
      options.port = argv[++i];
    } else if (arg === '--endpoint') {
      options.endpoint = argv[++i];
    } else if (arg === '--browser') {
      options.browser = argv[++i];
    } else {
      throw new Error(`Unknown argument: ${arg}`);
    }
  }
  return options;
}

function printFailure(fields) {
  process.stdout.write(
    `${JSON.stringify(
      {
        connected: false,
        mode: 'existing-browser-cdp',
        isolatedBrowserLaunched: false,
        ...fields,
      },
      null,
      2
    )}\n`
  );
}

const options = parseArgs(process.argv.slice(2));
if (options.help) {
  console.log(`Usage: node src/cli/tabs.mjs [--port 9222 | --endpoint http://127.0.0.1:9222] [--browser chrome|edge]

Enumerates tabs in an already-running authorized browser over CDP.
Never launches an isolated browser as a fallback. Exits 2 when no authorized
existing-session endpoint is available.
`);
  process.exit(0);
}

let endpoint = null;
let discovery = null;

try {
  if (options.endpoint) {
    endpoint = normalizeEndpoint(options.endpoint);
  } else if (options.port) {
    endpoint = normalizeEndpoint(Number(options.port));
  } else {
    discovery = await discoverBrowsers({ attemptCdp: false });
    const requested = options.browser?.toLowerCase() ?? null;
    if (requested && !['chrome', 'edge'].includes(requested)) {
      throw new Error(`Unknown browser: ${options.browser}`);
    }
    const candidates = [];
    for (const [key, browser] of Object.entries(discovery.browsers)) {
      if (requested && key !== requested) continue;
      for (const ep of browser.endpoints) {
        const specs = ep.adapterEndpoints?.length ? ep.adapterEndpoints : [];
        for (const spec of specs) {
          candidates.push({ browser: key, port: ep.port, kind: spec.kind, url: spec.url });
        }
      }
    }
    if (candidates.length === 0) {
      printFailure({
        error: 'No accessible existing-browser CDP endpoint was found.',
        isolatedBrowserLaunched: false,
        discoverySummary: discovery.summary,
        endpoints: Object.fromEntries(
          Object.entries(discovery.browsers).map(([key, b]) => [
            key,
            {
              running: b.running,
              status: b.status,
              endpoints: b.endpoints.map((e) => ({
                port: e.port,
                http: e.http,
                sources: e.sources,
              })),
              userActionRequired: b.userActionRequired,
            },
          ])
        ),
      });
      process.exit(2);
    }
    endpoint = candidates[0].url;
    var candidateSpecs = candidates;
  }

  const specs = typeof candidateSpecs !== 'undefined' && candidateSpecs.length
    ? candidateSpecs.map((c) => ({ kind: c.kind, url: c.url }))
    : [{ kind: endpoint?.startsWith('ws') ? 'ws-permission' : 'http', url: endpoint }];
  let lastError = null;
  let lastClassification = null;
  let inspection = null;
  for (const spec of specs) {
    if (spec.kind === 'ws-permission') {
      process.stderr.write('Waiting for Chrome remote-debugging approval — click Allow in Chrome if prompted...\n');
    }
    const attempt = await tryConnect(spec, { timeoutMs: spec.kind === 'ws-permission' ? 30000 : 8000 });
    if (!attempt.ok) {
      // Prefer the permission-WebSocket result: an HTTP 404 after it is expected noise.
      if (!lastError || spec.kind === 'ws-permission') {
        lastError = attempt.error;
        lastClassification = attempt.classification?.code ?? null;
      }
      if (spec.kind === 'ws-permission') break;
      continue;
    }
    try {
      const health = checkConnectionHealth(attempt.browser);
      const enumerated = await enumerateTabs(attempt.browser);
      inspection = {
        connected: true,
        endpoint: attempt.endpoint,
        via: attempt.kind,
        browserVersion: health.browserVersion,
        contexts: health.contexts,
        ...enumerated,
      };
    } finally {
      await safeDisconnect(attempt.browser);
    }
    break;
  }
  if (!inspection) throw new Error(lastError ?? 'No endpoint accepted a CDP session');
  process.stdout.write(
    `${JSON.stringify(
      {
        ...inspection,
        mode: 'existing-browser-cdp',
        isolatedBrowserLaunched: false,
      },
      null,
      2
    )}\n`
  );
} catch (error) {
  printFailure({
    endpoint,
    error: sanitizeErrorMessage(error.message),
    userActionRequired:
      'Existing-session attachment failed. For Chrome 144+: enable remote debugging at chrome://inspect/#remote-debugging, then approve the permission prompt during the (up to 30s) connection wait. This tool never restarts or closes the browser and never falls back to an isolated browser.',
    ...(discovery ? { discoverySummary: discovery.summary } : {}),
  });
  process.exitCode = 2;
}
