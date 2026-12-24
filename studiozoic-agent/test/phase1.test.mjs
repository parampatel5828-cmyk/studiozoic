import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';

import { normalizeEndpoint } from '../src/connection/cdp.mjs';
import {
  classifyHttpProbe,
  parseDevToolsActivePortContent,
  parseListenerRows,
  parseNetstatOutput,
  probeDevToolsHttp,
  readDevToolsActivePort,
} from '../src/discovery/endpoints.mjs';
import {
  normalizeProcessRows,
  parseBrowserFlags,
} from '../src/discovery/processes.mjs';

test('parseBrowserFlags extracts only debugging/profile flags', () => {
  const flags = parseBrowserFlags(
    '"C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe" --remote-debugging-port=9222 --remote-debugging-address=127.0.0.1 --remote-allow-origins=http://localhost:9222 --user-data-dir="C:\\Temp\\Chrome Profile" --profile-directory="Profile 1" --headless=new --type=renderer'
  );
  assert.equal(flags.childType, 'renderer');
  assert.equal(flags.remoteDebuggingPort, 9222);
  assert.equal(flags.remoteDebuggingAddress, '127.0.0.1');
  assert.equal(flags.remoteAllowOrigins, 'http://localhost:9222');
  assert.equal(flags.userDataDir, 'C:\\Temp\\Chrome Profile');
  assert.equal(flags.profileDirectory, 'Profile 1');
  assert.equal(flags.headless, true);
});

test('parseBrowserFlags returns nulls for normal command line', () => {
  const flags = parseBrowserFlags('"C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe" --source-shortcut-location=taskbar');
  assert.equal(flags.childType, null);
  assert.equal(flags.remoteDebuggingPort, null);
  assert.equal(flags.userDataDir, null);
  assert.equal(flags.headless, false);
});

test('normalizeProcessRows keeps browser processes and discards command lines', () => {
  const rows = normalizeProcessRows([
    {
      ProcessId: 100,
      ParentProcessId: 1,
      Name: 'chrome.exe',
      ExecutablePath: 'C:\\Chrome\\chrome.exe',
      CommandLine: '"C:\\Chrome\\chrome.exe" --remote-debugging-port=9333',
    },
    {
      ProcessId: 101,
      ParentProcessId: 100,
      Name: 'chrome.exe',
      ExecutablePath: 'C:\\Chrome\\chrome.exe',
      CommandLine: '"C:\\Chrome\\chrome.exe" --type=renderer',
    },
    { ProcessId: 2, ParentProcessId: 1, Name: 'notepad.exe', CommandLine: 'notepad' },
  ]);
  assert.equal(rows.length, 2);
  assert.equal(rows[0].isMainProcess, true);
  assert.equal(rows[0].flags.remoteDebuggingPort, 9333);
  assert.equal(rows[1].isMainProcess, false);
  assert.equal('commandLine' in rows[0], false);
});

test('parseDevToolsActivePortContent parses valid content and rejects invalid ports', () => {
  assert.deepEqual(parseDevToolsActivePortContent('9222\n/devtools/browser/abc\n'), {
    valid: true,
    port: 9222,
    browserPath: '/devtools/browser/abc',
    reason: null,
  });
  assert.equal(parseDevToolsActivePortContent('').valid, false);
  assert.equal(parseDevToolsActivePortContent('not-a-port').valid, false);
  assert.equal(parseDevToolsActivePortContent('99999').reason, 'invalid_port');
});

test('readDevToolsActivePort reads only DevToolsActivePort from a directory', async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'studiozoic-agent-test-'));
  try {
    const missing = readDevToolsActivePort(dir);
    assert.equal(missing.exists, false);
    await fs.writeFile(path.join(dir, 'DevToolsActivePort'), '9223\n/devtools/browser/test\n', 'utf8');
    const found = readDevToolsActivePort(dir);
    assert.equal(found.exists, true);
    assert.equal(found.port, 9223);
    assert.equal(found.browserPath, '/devtools/browser/test');
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
  }
});

test('parseListenerRows accepts arrays, single objects, and null', () => {
  assert.deepEqual(
    parseListenerRows({ LocalAddress: '127.0.0.1', LocalPort: 9222, OwningProcess: 123 }),
    [{ localAddress: '127.0.0.1', port: 9222, pid: 123 }]
  );
  assert.deepEqual(parseListenerRows(null), []);
  assert.deepEqual(
    parseListenerRows([
      { LocalAddress: '::', LocalPort: '3000', OwningProcess: '456' },
      { LocalAddress: '127.0.0.1', LocalPort: 'bad', OwningProcess: '1' },
    ]),
    [{ localAddress: '::', port: 3000, pid: 456 }]
  );
});

test('parseNetstatOutput extracts browser listening sockets', () => {
  const output = [
    '  TCP    0.0.0.0:135            0.0.0.0:0              LISTENING       1976',
    '  TCP    127.0.0.1:9222         0.0.0.0:0              LISTENING       19536',
    '  TCP    [::]:3000              [::]:0                 LISTENING       34844',
  ].join('\r\n');
  assert.deepEqual(parseNetstatOutput(output), [
    { localAddress: '0.0.0.0', port: 135, pid: 1976 },
    { localAddress: '127.0.0.1', port: 9222, pid: 19536 },
    { localAddress: '::', port: 3000, pid: 34844 },
  ]);
});

test('classifyHttpProbe labels expected DevTools endpoint states', () => {
  assert.equal(classifyHttpProbe({ statusCode: 200, ok: true }), 'http_ready');
  assert.equal(classifyHttpProbe({ statusCode: 200, ok: true, parseError: true }), 'invalid_response');
  assert.equal(classifyHttpProbe({ statusCode: 403, ok: false }), 'forbidden');
  assert.equal(classifyHttpProbe({ statusCode: 404, ok: false }), 'approval_or_not_exposed');
  assert.equal(classifyHttpProbe({ statusCode: 401, ok: false }), 'authentication_required');
  assert.equal(
    classifyHttpProbe({ error: Object.assign(new Error('connect ECONNREFUSED'), { code: 'ECONNREFUSED' }) }),
    'connection_failed'
  );
  assert.equal(classifyHttpProbe({ error: { name: 'AbortError', message: 'aborted' } }), 'timeout');
});

test('normalizeEndpoint supports port numbers, port strings, and URLs', () => {
  assert.equal(normalizeEndpoint(9222), 'http://127.0.0.1:9222');
  assert.equal(normalizeEndpoint('9222'), 'http://127.0.0.1:9222');
  assert.equal(normalizeEndpoint('http://127.0.0.1:9222'), 'http://127.0.0.1:9222');
  assert.throws(() => normalizeEndpoint('file:///etc/passwd'), /Unsupported CDP endpoint/);
  assert.throws(() => normalizeEndpoint(70000), /Invalid CDP port/);
});

async function withServer(handler, fn) {
  const server = http.createServer(handler);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  try {
    return await fn(port);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
}

test('probeDevToolsHttp classifies a 200 DevTools version response', async () => {
  await withServer(
    (req, res) => {
      res.setHeader('Content-Type', 'application/json');
      res.end(JSON.stringify({ Browser: 'Chrome/159.0.0.0', 'Protocol-Version': '1.3' }));
    },
    async (port) => {
      const probe = await probeDevToolsHttp(port, { timeoutMs: 1500 });
      assert.equal(probe.ok, true);
      assert.equal(probe.classification, 'http_ready');
      assert.equal(probe.version.browser, 'Chrome/159.0.0.0');
      assert.equal(probe.version.protocolVersion, '1.3');
    }
  );
});

test('probeDevToolsHttp classifies 404 and 403 responses', async () => {
  await withServer(
    (req, res) => {
      res.statusCode = 404;
      res.end('not found');
    },
    async (port) => {
      const probe = await probeDevToolsHttp(port, { timeoutMs: 1500 });
      assert.equal(probe.ok, false);
      assert.equal(probe.classification, 'approval_or_not_exposed');
      assert.equal(probe.statusCode, 404);
    }
  );

  await withServer(
    (req, res) => {
      res.statusCode = 403;
      res.end('forbidden');
    },
    async (port) => {
      const probe = await probeDevToolsHttp(port, { timeoutMs: 1500 });
      assert.equal(probe.ok, false);
      assert.equal(probe.classification, 'forbidden');
      assert.equal(probe.statusCode, 403);
    }
  );
});

test('probeDevToolsHttp reports connection failure for a closed port', async () => {
  const server = http.createServer();
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  await new Promise((resolve) => server.close(resolve));
  const probe = await probeDevToolsHttp(port, { timeoutMs: 1000 });
  assert.equal(probe.ok, false);
  assert.equal(probe.classification, 'connection_failed');
});
