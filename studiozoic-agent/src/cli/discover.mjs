#!/usr/bin/env node
import { discoverBrowsers } from '../discovery/index.mjs';

const args = process.argv.slice(2);
if (args.includes('--help') || args.includes('-h')) {
  console.log(`Usage: node src/cli/discover.mjs [--no-cdp-connect]

Detects running Chrome/Edge processes, DevTools endpoints, and whether an
existing browser session can be attached over CDP. Read-only; never launches,
restarts, or closes a browser, and never reads cookies/tokens/profile secrets.
`);
  process.exit(0);
}

const attemptCdp = !args.includes('--no-cdp-connect');

try {
  const result = await discoverBrowsers({ attemptCdp });
  process.stdout.write(`${JSON.stringify(result, null, 2)}\n`);
} catch (error) {
  process.stdout.write(
    `${JSON.stringify(
      {
        error: 'discovery_failed',
        message: error.message,
        isolatedBrowserLaunched: false,
      },
      null,
      2
    )}\n`
  );
  process.exitCode = 1;
}
