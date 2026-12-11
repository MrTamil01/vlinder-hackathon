import { spawnSync, spawn } from 'node:child_process';
import { mkdir, readFile, writeFile, stat } from 'node:fs/promises';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const baseUrl = (process.env.TRUSTGRID_BASE_URL || 'http://localhost:8080').replace(/\/$/, '');
const email = process.env.TRUSTGRID_ADMIN_EMAIL || 'admin@trustgrid.local';
const password = process.env.TRUSTGRID_ADMIN_PASSWORD || readEnv('TRUSTGRID_ADMIN_PASSWORD') || 'TrustGridDemo!2026';
const python = path.join(root, 'agents', '.venv', 'Scripts', 'python.exe');
const edgeCandidates = [
  process.env.TRUSTGRID_BROWSER,
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
].filter(Boolean);
const browserPath = edgeCandidates.find((candidate) => existsSync(candidate));
const port = Number(process.env.TRUSTGRID_CDP_PORT || 9445);
const outputDir = path.join(root, 'submission');
const outputBase = path.join(outputDir, 'trustgrid-track3-demo');
const tempDir = path.join(root, '.tmp', 'track3-video');
const downloadName = 'trustgrid-track3-demo';

function readEnv(key) {
  try {
    const line = requireEnvFile().split(/\r?\n/).find((value) => value.startsWith(`${key}=`));
    return line?.slice(key.length + 1).trim().replace(/^['"]|['"]$/g, '') || '';
  } catch { return ''; }
}

function requireEnvFile() {
  return readFileSync(path.join(root, '.env'), 'utf8');
}

function sleep(ms) { return new Promise((resolve) => setTimeout(resolve, ms)); }

async function cdpConnection(wsUrl) {
  const socket = new WebSocket(wsUrl);
  const pending = new Map();
  let nextId = 0;
  await new Promise((resolve, reject) => {
    socket.addEventListener('open', resolve, { once: true });
    socket.addEventListener('error', reject, { once: true });
  });
  socket.addEventListener('message', (event) => {
    const message = JSON.parse(event.data);
    const item = pending.get(message.id);
    if (!item) return;
    pending.delete(message.id);
    clearTimeout(item.timer);
    if (message.error) item.reject(new Error(message.error.message));
    else item.resolve(message.result || {});
  });
  return {
    send(method, params = {}, timeout = 30000) {
      return new Promise((resolve, reject) => {
        const id = ++nextId;
        const timer = setTimeout(() => { pending.delete(id); reject(new Error(`CDP timeout: ${method}`)); }, timeout);
        pending.set(id, { resolve, reject, timer });
        socket.send(JSON.stringify({ id, method, params }));
      });
    },
    close() { socket.close(); },
  };
}

async function evaluate(cdp, expression, timeout = 30000) {
  const result = await cdp.send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true }, timeout);
  if (result.exceptionDetails) throw new Error(result.exceptionDetails.text || 'Browser evaluation failed');
  return result.result?.value;
}

async function waitForBrowser() {
  const endpoint = `http://127.0.0.1:${port}/json/list`;
  for (let attempt = 0; attempt < 60; attempt += 1) {
    try {
      const pages = await (await fetch(endpoint)).json();
      const page = pages.find((item) => item.type === 'page');
      if (page) return page;
    } catch { /* Edge is still starting. */ }
    await sleep(250);
  }
  throw new Error('Headless Edge did not start its DevTools endpoint.');
}

async function main() {
  if (!browserPath) throw new Error('Install Microsoft Edge or set TRUSTGRID_BROWSER to a browser executable.');
  if (!existsSync(python)) throw new Error('Create agents/.venv and install agents/requirements.txt first.');
  for (const url of [`${baseUrl}/actuator/health`, 'http://127.0.0.1:8090/health']) {
    const response = await fetch(url);
    if (!response.ok) throw new Error(`Required demo service is not healthy: ${url}`);
  }

  await mkdir(outputDir, { recursive: true });
  await mkdir(tempDir, { recursive: true });

  console.log('Running the live acceptance scenarios to provide fresh, real task evidence…');
  const smoke = spawnSync(python, [path.join(root, 'scripts', 'live-smoke.py')], {
    cwd: root, env: { ...process.env, TRUSTGRID_BASE_URL: baseUrl, TRUSTGRID_ADMIN_EMAIL: email, TRUSTGRID_ADMIN_PASSWORD: password },
    encoding: 'utf8', timeout: 180000,
  });
  if (smoke.status !== 0) throw new Error(`Live smoke run failed:\n${smoke.stderr || smoke.stdout}`);
  const evidence = JSON.parse(smoke.stdout);

  const profile = path.join(tempDir, `browser-profile-${Date.now()}`);
  const browser = spawn(browserPath, [
    '--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check',
    '--allow-file-access-from-files', `--remote-debugging-port=${port}`,
    `--user-data-dir=${profile}`, 'about:blank',
  ], { windowsHide: true, stdio: 'ignore' });
  let cdp;
  try {
    const page = await waitForBrowser();
    cdp = await cdpConnection(page.webSocketDebuggerUrl);
    await cdp.send('Page.enable');
    await cdp.send('Runtime.enable');
    await cdp.send('Network.enable');
    await cdp.send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
    await cdp.send('Page.navigate', { url: `${baseUrl}/` });
    await sleep(800);

    const loginExpression = `(async()=>{const email=document.querySelector('input[type="email"]');const password=document.querySelector('input[type="password"]');const form=document.querySelector('form');if(!email||!password||!form)throw new Error('Demo sign-in form did not load');const setValue=(input,value)=>{const setter=Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set;setter.call(input,value);input.dispatchEvent(new Event('input',{bubbles:true}));input.dispatchEvent(new Event('change',{bubbles:true}))};setValue(email,${JSON.stringify(email)});setValue(password,${JSON.stringify(password)});form.requestSubmit();for(let attempt=0;attempt<40;attempt++){await new Promise(resolve=>setTimeout(resolve,250));if(document.querySelector('aside'))break}const session=await fetch('/api/auth/session',{credentials:'same-origin'});if(!session.ok)throw new Error('Demo admin sign-in failed (HTTP '+session.status+')');const tasks=await fetch('/api/tasks',{credentials:'same-origin'}).then(r=>r.json());return JSON.stringify({scenarios:${JSON.stringify(evidence.scenarios)},tasks:tasks.items.length})})()`;
    const login = JSON.parse(await evaluate(cdp, loginExpression));
    if (!login.tasks) throw new Error('No recorded demo tasks are available after the smoke run.');
    const loginCookies = await cdp.send('Network.getCookies', { urls: [baseUrl] });
    // Preserve the authenticated local session on later capture requests if the headless profile suppresses cookies.
    await cdp.send('Network.setExtraHTTPHeaders', {
      headers: { Cookie: loginCookies.cookies.map(({ name, value }) => `${name}=${value}`).join('; ') },
    });

    const scenes = [
      { id: 'overview', route: '/', title: 'One control tower for agent work', caption: 'Live metrics, agent health, approvals, security events, and audit integrity.' },
      { id: 'agents', route: '/agents', title: 'Distinct agents, explicit grants', caption: 'Inspect the specialist directory and each agent’s allowed resources and actions.' },
      ...evidence.scenarios.map((item) => ({
        id: item.scenario,
        route: `/workflows?task=${encodeURIComponent(item.taskId)}`,
        title: ({ normal: 'Normal review', injection: 'Shield isolates injected instructions', unauthorized: 'Checkpoint defaults to deny', approval: 'Human approval pauses sensitive work', failure: 'Bounded retry recovers safely' })[item.scenario],
        caption: ({ normal: 'Verified source evidence and one local synthetic sandbox action.', injection: 'The hostile line was detected; the reviewed policy content stayed isolated.', unauthorized: 'The ungranted transfer was denied and no action executed.', approval: 'An administrator approved the typed proposal; the task resumed.', failure: 'The first tool attempt failed; the retry completed with the stable idempotency key.' })[item.scenario],
      })),
      { id: 'audit', route: '/audit', title: 'A replayable, tamper-evident Black Box', caption: 'Review decisions, verify the chain, and replay stored events without rerunning tools.' },
      { id: 'memory', route: '/memory', title: 'Context stays in its authorized scope', caption: 'Inspect persistent user, team, and organization memory records.' },
    ];

    const captured = [];
    for (const scene of scenes) {
      if (scene.id !== 'overview') {
        await evaluate(cdp, `(()=>{history.pushState({},'',${JSON.stringify(scene.route)});window.dispatchEvent(new PopStateEvent('popstate'))})()`);
      }
      await sleep(scene.id === 'overview' ? 1400 : 1100);
      const sessionCheck = JSON.parse(await evaluate(cdp, "(async()=>JSON.stringify({status:await fetch('/api/auth/session',{credentials:'same-origin'}).then(response=>response.status),signInError:(document.querySelector('main')?.innerText||'').includes('Sign in to continue.')}))()"));
      console.log(`Authenticated app session at ${scene.id}: HTTP ${sessionCheck.status}; sign-in error visible: ${sessionCheck.signInError}`);
      if (sessionCheck.status !== 200 || sessionCheck.signInError) throw new Error(`Authentication failed in the ${scene.id} view.`);
      const shot = await cdp.send('Page.captureScreenshot', { format: 'png', fromSurface: true, captureBeyondViewport: false });
      const file = path.join(tempDir, `${scene.id}.png`);
      await writeFile(file, Buffer.from(shot.data, 'base64'));
      captured.push({ ...scene, data: `data:image/png;base64,${shot.data}` });
      console.log(`Captured live view: ${scene.id}`);
    }

    const template = await readFile(path.join(root, 'scripts', 'demo-composer.html'), 'utf8');
    const captureInfo = JSON.parse(await evaluate(cdp, `JSON.stringify({mp4:MediaRecorder.isTypeSupported("video/mp4;codecs=avc1.42E01E"),webm:MediaRecorder.isTypeSupported("video/webm;codecs=vp9")})`));
    const mime = captureInfo.mp4 ? 'video/mp4;codecs=avc1.42E01E' : captureInfo.webm ? 'video/webm;codecs=vp9' : 'video/webm';
    const extension = mime.startsWith('video/mp4') ? 'mp4' : 'webm';
    const output = `${outputBase}.${extension}`;
    if (existsSync(output)) throw new Error(`Refusing to overwrite an existing video: ${output}`);

    const html = template.replace('__SCENES__', JSON.stringify(captured))
      .replace('__MIME__', JSON.stringify(mime)).replace('__FILENAME__', JSON.stringify(`${downloadName}.${extension}`));
    const composerFile = path.join(tempDir, 'composer.html');
    await writeFile(composerFile, html, 'utf8');
    await cdp.send('Page.setDownloadBehavior', { behavior: 'allow', downloadPath: outputDir });
    await cdp.send('Page.navigate', { url: pathToFileURL(composerFile).href });
    await sleep(800);
    const recording = JSON.parse(await evaluate(cdp, 'startRecording()', 150000));
    const expected = path.join(outputDir, `${downloadName}.${recording.extension}`);
    for (let attempt = 0; attempt < 80 && !existsSync(expected); attempt += 1) await sleep(250);
    if (!existsSync(expected)) throw new Error('Edge finished rendering but the video download was not written.');
    const info = await stat(expected);
    console.log(JSON.stringify({ video: expected, bytes: info.size, durationSeconds: recording.durationSeconds,
      format: recording.mimeType, capturedScreens: captured.length, smokeAuditEvents: evidence.auditIntegrity.checked }, null, 2));
  } finally {
    try { await cdp?.send('Browser.close', {}, 3000); } catch { /* Browser may already be closing. */ }
    cdp?.close();
    if (browser.exitCode === null) browser.kill();
  }
}

main().catch((error) => {
  console.error(`DEMO VIDEO FAILED: ${error.stack || error.message}`);
  process.exitCode = 1;
});
