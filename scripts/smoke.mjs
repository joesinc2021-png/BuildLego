import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { setTimeout as delay } from 'node:timers/promises';

const port = 4399;
const base = `http://127.0.0.1:${port}`;

if (!existsSync('dist/index.html')) {
  console.error('dist/index.html is missing. Run "npm run build" first.');
  process.exit(1);
}

function assert(condition, message) {
  if (!condition) throw new Error(`Smoke check failed: ${message}`);
}

const server = spawn(process.execPath, ['server.js'], {
  env: { ...process.env, PORT: String(port) },
  stdio: ['ignore', 'pipe', 'pipe'],
});
let serverLog = '';
server.stdout.on('data', (chunk) => { serverLog += chunk; });
server.stderr.on('data', (chunk) => { serverLog += chunk; });

async function waitForServer() {
  for (let attempt = 0; attempt < 50; attempt += 1) {
    if (server.exitCode !== null) {
      throw new Error(`Server exited early (${server.exitCode}): ${serverLog}`);
    }
    try {
      const res = await fetch(`${base}/api/health`);
      if (res.ok) return res.json();
    } catch {
      // server still starting
    }
    await delay(120);
  }
  throw new Error(`Server did not become ready: ${serverLog}`);
}

try {
  const health = await waitForServer();
  assert(health.ok === true, 'health.ok should be true');
  assert(health.app === 'BuildLego', 'health.app should be BuildLego');
  assert(health.storage === 'browser-local', 'health.storage should be browser-local');

  const metaRes = await fetch(`${base}/api/meta`);
  assert(metaRes.ok, '/api/meta should return 200');
  const meta = await metaRes.json();
  assert(String(meta.sampleDisclosure).includes('not official LEGO'), 'sample disclosure must disclaim official LEGO parts');
  assert(String(meta.privacy).includes('never sent to the server'), 'privacy note should describe local portrait processing');

  const htmlRes = await fetch(`${base}/`);
  assert(htmlRes.ok, 'app shell should return 200');
  const html = await htmlRes.text();
  assert(html.includes('id="root"'), 'served HTML should include the React root');
  assert(html.includes('/assets/'), 'served HTML should reference built assets');

  const mediaRes = await fetch(`${base}/media/brick-basics.mp4`, {
    headers: { Range: 'bytes=0-4095' },
  });
  assert(mediaRes.status === 206 || mediaRes.status === 200, 'tutorial video should be served');
  assert((mediaRes.headers.get('content-type') || '').includes('video/mp4'), 'tutorial video should be video/mp4');
  const contentRange = mediaRes.headers.get('content-range') || '';
  const total = Number(contentRange.split('/')[1] || mediaRes.headers.get('content-length') || 0);
  assert(total > 50000, 'tutorial video should be a non-trivial MP4');

  const spaRes = await fetch(`${base}/minifig-creator`);
  assert(spaRes.ok, 'SPA fallback route should return 200');
  assert((await spaRes.text()).includes('id="root"'), 'SPA fallback should serve index.html');

  const missingRes = await fetch(`${base}/api/not-found`);
  assert(missingRes.status === 404, 'unknown API route should return 404');

  console.log('BuildLego smoke check passed: API health/meta, SPA shell, fallback route, and tutorial video streaming.');
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  if (serverLog) console.error(serverLog);
  process.exitCode = 1;
} finally {
  if (server.exitCode === null) {
    server.kill('SIGTERM');
    await Promise.race([
      new Promise((resolve) => server.once('exit', resolve)),
      delay(1500).then(() => server.kill('SIGKILL')),
    ]);
  }
}
