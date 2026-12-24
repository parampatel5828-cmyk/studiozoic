# STUDIOZOIC — PHASE 2: EXISTING BROWSER ACCESS REPORT

**Date:** 2026-12-24  
**Workspace:** `C:\Users\param\studiozoic\studiozoic-agent`  
**Objective:** Establish reliable, secure access to the user's existing browser sessions without restarting/terminating the browser, without substituting another browser, and without accessing credentials/profile secrets.

> **Bottom line: Chrome existing-session access is VALIDATED (PASS) via Chrome's permission-based WebSocket endpoint, after the user enabled remote debugging and clicked Allow. Edge remains BLOCKED (no debugging endpoint; no settings were changed). No browser was restarted, closed, or killed; no cookies/passwords/tokens/profile secrets were accessed; no isolated browser was used as a substitute for the existing-session tests.**

---

## 1. Why port 9222 returns HTTP 404 (Chrome 159 investigation)

### Live evidence gathered

| Observation | Evidence |
|---|---|
| Chrome main process | PID **19536**, started 2026-12-24 12:41:15, parent `explorer.exe`, command line: `"chrome.exe" --source-shortcut-location=taskbar` — **no** `--remote-debugging-port` flag and **no** custom `--user-data-dir` (default profile) |
| Listening socket | `127.0.0.1:9222` LISTENING, owner PID 19536, created the same second as the process |
| `DevToolsActivePort` | Exists in the default profile (`%LOCALAPPDATA%\Google\Chrome\User Data\DevToolsActivePort`), modified 12:41:15, contains `9222` + `/devtools/browser/c2d0cb38-4336-481e-b757-b980eea2b921` |
| HTTP probes (repeated, 127.0.0.1 and localhost) | `/`, `/json/version`, `/json/list`, `/json`, `/json/`, `/json/new?about:blank`, and the `/devtools/browser/<id>` path over HTTP **all return 404** with an empty body |
| WebSocket to `ws://127.0.0.1:9222/devtools/browser/<id>` before approval | Playwright `connectOverCDP` stays in `<ws connecting>` and times out (25s, then 30s, then 60s attempts); raw Node WebSocket handshake with no Origin also pends with no response |
| WebSocket with a web `Origin` (earlier diagnostic) | HTTP 403: *"Rejected an incoming WebSocket connection from the … origin. Use the command line flag --remote-allow-origins=…"* — classic DevTools origin rejection |

### Documented Chrome behavior that explains it

1. **Chrome 136+ ignores `--remote-debugging-port`/`--remote-debugging-pipe` for the default data directory** (official Chrome blog, Will Harris, 2025-03-17, *“from Chrome 136… These switches will no longer be respected if attempting to debug the default Chrome data directory. These switches must now be accompanied by the `--user-data-dir` switch to point to a non-standard directory”* — a security hardening against cookie-theft via the debugging port). The running Chrome here uses the **default** profile, so classic HTTP CDP discovery on the default profile is intentionally not exposed.
2. **Chrome 144+ permission-based attachment for the default profile** (documented in the `agent-browser` CDP-mode guide, fetched live): *“Auto-connect discovers Chrome by reading Chrome's `DevToolsActivePort` file … and connecting to its WebSocket endpoint, then HTTP discovery for older Chrome versions. Chrome 144+ shows a remote-debugging permission prompt on the first connection. Auto-connect waits up to 20 seconds for approval… `--auto-connect` … when Chrome 144+ has remote debugging enabled via `chrome://inspect/#remote-debugging` (which uses a dynamic port)”.*

### Conclusion (not an assumption)

The 404s are **expected pre-permission behavior**, not a broken browser and not a stale port. The socket owner, `DevToolsActivePort`, and process identity all agree (PID 19536). HTTP-based `connectOverCDP('http://127.0.0.1:9222')` can never work against this default-profile Chrome 159 instance. The supported path is:

1. Enable remote debugging for this browser instance at **`chrome://inspect/#remote-debugging`** (user action), then
2. Connect a WebSocket client directly to **`ws://127.0.0.1:9222/devtools/browser/c2d0cb38-4336-481e-b757-b980eea2b921`** (from `DevToolsActivePort`), which triggers Chrome's permission prompt, and
3. The user clicks **Allow**; the handshake then completes and Playwright attaches to the existing session.

This was proven live (Section 3). Approving a prompt *without* first enabling remote debugging at `chrome://inspect/#remote-debugging` does not help — earlier attempts timed out with no prompt approved; the successful run followed the user's enable step. No credentials, cookies, tokens, or profile secret files were read at any point — discovery reads only `DevToolsActivePort` (port + WebSocket path) and parsed command-line flags.

**Caveat observed:** fresh connections may prompt again (a later unattended `tabs` attempt timed out after 30s in `<ws connecting>` with no Allow click). The agent should therefore hold one connection rather than reconnecting repeatedly.

---

## 2. Edge investigation

| Item | Finding |
|---|---|
| Installed/running | Edge 159.0.4402.78 at `C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe`; running, 11–12 processes, main PID **16792** |
| Debugging endpoint | **None.** No `DevToolsActivePort` file in the Edge default profile, no browser-owned listening debug port, main command line has no remote-debugging flag |
| Supported debugging options | As a Chromium browser, Edge supports CDP when **launched** with `--remote-debugging-port=<port>` together with a **non-default** `--user-data-dir` (same Chrome 136+ restriction applies to Chromium derivatives). There is no supported way to retroactively open a debugging port on the already-running Edge instance from outside. |
| Agent behavior | **No Edge settings were modified and Edge was not relaunched.** Existing Edge session access is therefore **BLOCKED** pending explicit user approval to relaunch Edge with a dedicated automation profile + debugging port. |

Edge validation run (`node src/cli/validate.mjs --browser edge`) result: detection **PASS**, connection/identity/tabs/switch/disconnect/alive **BLOCKED** (“No candidate DevTools endpoint”), exit code 2, Edge PID 16792 alive throughout.

---

## 3. Existing-session attachment test (Chrome — actual process preserved)

Commands run against the **already-running** Chrome PID 19536. The browser was never restarted, closed, terminated, or replaced; no substitute browser was launched for these tests (`isolatedBrowserLaunched: false`).

Failed pre-approval attempts (honest record):

- Playwright `connectOverCDP(ws://…9222/devtools/browser/…)` with 25s timeout → `Timeout 25000ms exceeded. <ws connecting> …` (classified `approval_pending` by the new error classifier).
- `validate.mjs --browser chrome --switch-tab` (25s) → detection PASS, all connection-dependent tests **BLOCKED**, exit 2.

Successful supervised attempt, after the user enabled remote debugging at `chrome://inspect/#remote-debugging` and reported no prompt had appeared previously:

```powershell
node src/cli/validate.mjs --browser chrome --switch-tab --wait-approval-ms 60000
# exit 0
```

Result: connected via `ws-permission` in **17,505 ms** (handshake waited for the user's Allow click), Playwright version `159.0.8154.113`, 1 context. The agent then disconnected, reconnected in 1,945 ms, disconnected again, and Chrome PID 19536 remained alive. A later unattended `tabs` attempt timed out at 30s awaiting a fresh Allow click (classified `approval_pending`, exit 2) — confirming per-connection prompting; the connection code is correct, approval is interactive.

### Test results (existing Chrome session)

| Test | Status | Evidence |
|---|---|---|
| Existing browser detection | **PASS** | Chrome installed 159.0.8154.113, running, 15–16 processes, main PID 19536; Edge installed/running detected likewise |
| Connection availability | **PASS** | `ws-permission` connect succeeded in 17,505 ms after user approval; HTTP attempt correctly classified `http_not_ready` (404) |
| Browser identity verification | **PASS** | Socket owner `[19536]` = main PID `[19536]`; connected version `159.0.8154.113` = installed executable version; adapter name match |
| Tab enumeration | **PASS** | Playwright pages = **2**; CDP `Target.getTargets` page targets = **2** |
| Read-only page title/URL inspection | **PASS** | `#0 url=https://www.youtube.com/ title=(848) YouTube` · `#1 url=chrome://new-tab-page/ title=New Tab` (titles/URLs read only; no navigation, no input, no content extraction beyond title/URL) |
| Multi-tab switching | **PASS** | `--switch-tab`: brought tab index 1 (`chrome://new-tab-page/`) to front via `bringToFront()`; no navigation performed |
| Disconnect and reconnect | **PASS** | Disconnect succeeded; second `ws-permission` connection OK in 1,945 ms; disconnected again cleanly |
| Browser remains alive after agent disconnects | **PASS** | Main PID 19536 alive after every disconnect; Edge PID 16792 also alive throughout; port 9222 listener unchanged |

Unattended standalone `tabs` re-run without an Allow click: **BLOCKED** (`approval_pending`, 30s timeout, exit 2) — expected under Chrome's per-connection permission model, not a code failure. The `tabs`/`validate` CLIs now print *“Waiting for Chrome remote-debugging approval — click Allow in Chrome if prompted...”* to stderr before a permission-WebSocket attempt.

### Explicitly isolated diagnostic (not existing-session evidence)

`npm run smoke:isolated` (own temporary headless Chrome 159, temp profile now under `D:\studiozoic-agent-tmp\`, temporary port) **PASS**: HTTP probe 200, CDP connect, 2 local tabs enumerated, disconnect kept the isolated process alive, temp profile cleaned (0 leftovers on D:). This only proves the CDP client code path; it is never presented as existing-session access.

---

## 4. Connection-layer improvements implemented (Phase 2)

All changes are inside `C:\Users\param\studiozoic\studiozoic-agent`; the marketing website was not modified; no new dependencies were added (still `playwright-core` only).

| File | Change |
|---|---|
| `src/connection/errors.mjs` (new) | Meaningful error classifications: `approval_pending`, `http_not_ready`, `origin_forbidden`, `connection_refused`, `timeout`, `protocol_mismatch`, `invalid_endpoint`, `no_endpoint`, `unknown`, each with a concrete user action. Pure/unit-tested. |
| `src/connection/adapters.mjs` (new) | **Separate browser adapters.** Chrome adapter builds `[http (if ready), ws-permission (from DevToolsActivePort path)]` endpoints; Edge adapter builds HTTP-only endpoints and never invents a permission WebSocket. Each adapter carries its enablement hint. |
| `src/connection/cdp.mjs` (rewritten) | `tryConnect` (structured ok/classification result), `checkConnectionHealth`, `verifyBrowserIdentity` (socket-owner PID + version + adapter checks, pure function), `safeDisconnect` (disconnect-only, never throws), `switchToTab` (`bringToFront`, no navigation), tab enumeration with sanitized errors. Never launches/restarts/closes a user browser; never falls back to isolated. |
| `src/discovery/index.mjs` | Candidates now expose `adapterEndpoints` + `permissionBased`; CDP check tries adapter endpoints in order (HTTP-ready fast path, permission WS with longer timeout) and records attempts; Chrome user-action text now gives the exact `chrome://inspect/#remote-debugging` + Allow steps. |
| `src/cli/validate.mjs` (new) | Phase 2 validation CLI: detection → connection → identity → tab enumeration → read-only title/URL → optional `--switch-tab` → disconnect/reconnect → browser-alive re-check. JSON test table with PASS/FAIL/BLOCKED; exit 0/1/2. |
| `src/cli/tabs.mjs` | Uses adapter endpoints (permission WS first when HTTP is 404), prints a stderr “click Allow” notice, keeps the WS classification instead of overwriting it with HTTP-404 noise, still exits 2 honestly with **no isolated fallback**. |
| `scripts/smoke-isolated-browser.mjs` | Fixed import after the `closeConnection` → `safeDisconnect` rename (caught by running it); temporary profile now prefers **`D:\studiozoic-agent-tmp\`** (C: is nearly full). |
| `test/phase2.test.mjs` (new) | 10 tests: adapter endpoint ordering/Edge separation, error-classification matrix, identity verification pass/fail/unknown, health + safe-disconnect with mock browsers, tab switching with mocks. |
| `README.md`, `PROGRESS.md` | Document Phase 2 validated state, per-connection prompting caveat, and `validate` usage. |

Commands: `npm test` (22/22 pass), `npm run discover`, `npm run validate`, `npm run tabs`, `npm run smoke:isolated`.

### Bugs found/fixed in Phase 2

- Smoke script broke on the renamed disconnect export — fixed (`closeConnection` → `safeDisconnect`) and re-verified live.
- `discover` previously only attempted HTTP CDP, so it would have reported Chrome “not accessible” even after permission was granted — fixed to try the permission WebSocket via the Chrome adapter.
- `tabs` previously overwrote the WebSocket approval-timeout error with the subsequent HTTP 404 — fixed to keep the `approval_pending` result.

---

## 5. Resource management

| Resource | State |
|---|---|
| C: free space | ~0.33–0.50 GB (critically low) — no downloads, no browser installs, no model downloads performed |
| D: free space | ~65.2 GB — temporary smoke profiles now created under `D:\studiozoic-agent-tmp\` and cleaned up (0 leftovers verified) |
| Dependencies | `playwright-core@1.66.1` only (unchanged); no voice, model, or paid-service dependencies added |
| RAM/GPU | Lightweight Node + attachment to the existing browser only; no additional browser instance for existing-session tests |

---

## 6. Security/safety confirmation

PASS: no cookies, passwords, authentication tokens, localStorage, history, or profile secret files were read or emitted (only `DevToolsActivePort` and parsed flags). PASS: Chrome PID 19536 and Edge PID 16792 were alive after every test. PASS: no messages sent, no posts/comments, no navigation, no input, no account changes, no CAPTCHA/MFA bypass, no platform APIs. PASS: no silent isolated-browser fallback anywhere in `discover`/`tabs`/`validate`. The only visible effect on the user's browser was the `--switch-tab` validation step bringing the New Tab page to front during the supervised run.

Out of scope and **not implemented** in Phase 2 (per instructions): Instagram automation, messaging, publishing, autonomous planning/execution, and voice (permanently out of scope).

---

## 7. Exact remaining user actions

1. **Chrome (already enabled once):** keep remote debugging enabled at `chrome://inspect/#remote-debugging`. On each fresh agent connection, click **Allow** on Chrome's permission prompt during the wait window (`validate`/`tabs` print a waiting notice). Prefer one long-held connection in future phases to avoid repeated prompts.
2. **Edge (optional):** to make the existing Edge session attachable, explicitly approve relaunching Edge with a dedicated profile, e.g. `msedge.exe --remote-debugging-port=9222 --user-data-dir=<dedicated-dir>`. The agent will not do this without approval and has not modified Edge.
3. **Caution:** attaching to the default-profile Chrome means the agent operates inside the user's real, logged-in browser. Future phases must keep the approval gate for any consequential action (send/post/comment/delete/purchase/settings) and must never extract session secrets.

---

## 8. Final Phase 2 test table

| Component | Chrome (existing session) | Edge (existing session) |
|---|---|---|
| Application startup (`npm test` / CLIs) | **PASS** (22/22 tests) | **PASS** (same build) |
| Existing browser detection | **PASS** | **PASS** |
| Existing session connection | **PASS** (permission WS, after Allow) | **BLOCKED** (no endpoint) |
| Browser identity verification | **PASS** (PID 19536, v159.0.8154.113) | **BLOCKED** |
| Tab enumeration | **PASS** (2 tabs) | **BLOCKED** |
| Read-only title/URL inspection | **PASS** | **BLOCKED** |
| Multi-tab switching | **PASS** (`--switch-tab`) | **BLOCKED** |
| Disconnect / reconnect | **PASS** | **BLOCKED** |
| Browser remains alive after disconnect | **PASS** (PID 19536) | **PASS** (PID 16792 untouched) |
| HTTP CDP discovery (`/json/*`) | **FAIL by design** (404 — Chrome 136+/144+ permission model; WS is the supported path) | **BLOCKED** (no port) |
| Unattended fresh attach (no Allow click) | **BLOCKED** (`approval_pending` timeout) | **BLOCKED** |

**Conclusion:** Browser access is conclusively validated for the existing Chrome session through Chrome's permission-based WebSocket endpoint, with identity verified against the actual running process, and the exact technical blockers for HTTP discovery (by design), unattended attaches (per-connection prompt), and Edge (no endpoint) identified above. Phase 2 stops here per instructions.

*End of report.*
