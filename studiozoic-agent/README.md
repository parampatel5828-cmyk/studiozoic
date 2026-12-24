# Studiozoic Autonomous Browser Agent

Phase 1 workspace: **browser discovery and existing-session connection**.
Phase 2: existing-browser access validation.
Phase 3: persistent session manager (`src/session/session-manager.mjs`) — implemented and unit-tested; live existing-Chrome validation currently BLOCKED on Chrome's approval handshake (see `PHASE_3_SESSION_MANAGER_REPORT.md`).

This is a separate project from the marketing website at `C:\Users\param\studiozoic`.
Never place agent files in or modify the marketing website unless explicitly asked.

## Scope of Phase 1

- Detect installed and running Google Chrome / Microsoft Edge processes.
- Extract only relevant debugging/profile flags; full command lines are not emitted.
- Discover `DevToolsActivePort` files and browser-owned listening TCP ports.
- Probe local DevTools HTTP endpoints (`/json/version`) read-only.
- Attempt Playwright `connectOverCDP` and tab enumeration only when an endpoint responds.
- Report exact blockers when an existing browser cannot be attached.
- Never read cookies, passwords, tokens, localStorage, or profile secrets.
- Never launch, restart, close, or kill the user's browser.
- Never fall back to an isolated browser as if it were the existing session.

Out of scope for Phase 1: autonomous planning/execution, social interactions,
message sending, approvals UI, task persistence/recovery, chat/dashboard, and voice.
Voice is permanently out of scope.

## Commands

```powershell
# Run unit/integration tests (no real browser required)
npm test

# Detect browsers, endpoints, and existing-session accessibility (read-only)
npm run discover

# Same, but skip the Playwright connect check and only probe HTTP
node src/cli/discover.mjs --no-cdp-connect

# Enumerate tabs in an authorized existing browser session
npm run tabs
node src/cli/tabs.mjs --port 9222
node src/cli/tabs.mjs --endpoint http://127.0.0.1:9222

# Phase 2: validate existing-browser access end-to-end (Chrome may prompt
# "Allow remote debugging" — click Allow during the wait; --switch-tab
# opts into bringing a tab to front)
npm run validate
node src/cli/validate.mjs --browser chrome --switch-tab --wait-approval-ms 60000
node src/cli/validate.mjs --browser edge

# Phase 3: live session-manager test against existing Chrome (A-J + recovery).
# WARNING: click Allow immediately when prompted; timed-out attempts leave
# stale prompts queued in Chrome. State/logs/screenshots go to D:\studiozoic-agent-tmp\
npm run session-test

# Explicitly isolated smoke test (launches its OWN temporary headless browser)
npm run smoke:isolated
```

## Exit codes for `tabs`

- `0`: connected over CDP and tab list printed.
- `2`: no authorized existing-session endpoint, or connection failed.
- `1`: unexpected failure.

## Current expected state on this machine (Phase 2 validated 2026-12-24)

Chrome 159 (PID 19536) listens on `127.0.0.1:9222` and writes
`DevToolsActivePort`, but HTTP DevTools discovery (`/json/*`) returns **404
by design** for the default profile. Chrome 144+ instead gates access behind
permission: after enabling remote debugging at `chrome://inspect/#remote-debugging`,
a WebSocket connect to `ws://127.0.0.1:9222/devtools/browser/<id>` shows an
Allow prompt in Chrome; approving it attaches Playwright to the existing
session (identity, tab enumeration, disconnect/reconnect all verified).
Fresh connections may prompt again — approve during the wait window.
Edge is running with no debug endpoint and remains inaccessible until you
approve launching it with a debugging port + dedicated profile.

## Approval required to enable existing-session access

Option A (preferred): approve Chrome's remote-debugging prompt in the browser
window, then re-run `npm run discover` and `npm run tabs`.

Option B (only with explicit user approval): relaunch Chrome with a dedicated
automation profile, for example:

```powershell
& 'C:\Program Files\Google\Chrome\Application\chrome.exe' `
  --remote-debugging-port=9222 `
  --user-data-dir="$env:LOCALAPPDATA\StudiozoicAgentProfile"
```

The agent will not execute Option B automatically.
