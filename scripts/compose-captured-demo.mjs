import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdir, readFile, stat, unlink, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const tempDir = path.join(root, '.tmp', 'track3-video');
const sourceDir = path.join(root, 'submission', 'demo-source');
const outputDir = path.join(root, 'submission');
const outputBase = path.join(outputDir, 'trustgrid-track3-demo-detailed');
const edgeCandidates = [
  process.env.TRUSTGRID_BROWSER,
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
].filter(Boolean);
const browserPath = edgeCandidates.find((candidate) => existsSync(candidate));
const port = Number(process.env.TRUSTGRID_COMPOSER_CDP_PORT || 9446);
const durationMs = 8500;

function wait(ms) { return new Promise((resolve) => setTimeout(resolve, ms)); }

async function connect(wsUrl) {
  const socket = new WebSocket(wsUrl);
  const pending = new Map();
  let nextId = 0;
  await new Promise((resolve, reject) => {
    socket.addEventListener('open', resolve, { once: true });
    socket.addEventListener('error', reject, { once: true });
  });
  socket.addEventListener('message', async (event) => {
    const raw = typeof event.data === 'string' ? event.data : Buffer.isBuffer(event.data) ? event.data.toString('utf8') : await event.data.text();
    const message = JSON.parse(raw);
    const call = pending.get(message.id);
    if (!call) return;
    pending.delete(message.id);
    clearTimeout(call.timer);
    if (message.error) call.reject(new Error(message.error.message));
    else call.resolve(message.result || {});
  });
  return {
    send(method, params = {}, timeout = 30000, sessionId) {
      return new Promise((resolve, reject) => {
        const id = ++nextId;
        const timer = setTimeout(() => { pending.delete(id); reject(new Error(`CDP timeout: ${method}`)); }, timeout);
        pending.set(id, { resolve, reject, timer });
        socket.send(JSON.stringify({ id, method, params, ...(sessionId ? { sessionId } : {}) }));
      });
    },
    close() { socket.close(); },
  };
}

async function evaluate(cdp, expression, timeout = 30000, sessionId) {
  const result = await cdp.send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true }, timeout, sessionId);
  if (result.exceptionDetails) throw new Error(result.exceptionDetails.text || 'Browser evaluation failed');
  return result.result?.value;
}

async function waitForBrowser() {
  for (let attempt = 0; attempt < 60; attempt += 1) {
    try {
      const pages = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
      const page = pages.find((item) => item.type === 'page' && item.url.includes('detailed-composer.html'));
      if (page) return page;
    } catch { /* The local browser is starting. */ }
    await wait(250);
  }
  throw new Error('Headless browser did not start its DevTools endpoint.');
}

const scenes = [
  { image: 'overview.png', title: 'TrustGrid: governed work beyond the chat box', caption: 'A policy task moves through specialist agents, evidence checks, approval rules, and a controlled local action.' },
  { image: 'overview.png', focus: { x: .18, y: .16, w: .78, h: .48 }, title: 'Operations at a glance', caption: 'This captured run shows six registered agents, 101 completed workflows, and 17 blocked calls.' },
  { image: 'agents.png', title: 'Distinct agents, explicit grants', caption: 'Each specialist has a unique identity, owner, version, runtime, and a bounded permission set.' },
  { image: 'agents.png', focus: { x: .18, y: .20, w: .78, h: .70 }, title: 'Least privilege is visible', caption: 'The directory exposes exact capabilities; the Action Agent prepares and executes only sandbox actions.' },
  { image: 'normal.png', title: 'A policy task begins', caption: 'The form accepts a synthetic policy review and shows the scenario before it enters background execution.' },
  { image: 'normal.png', focus: { x: .53, y: .30, w: .44, h: .47 }, title: 'Follow the execution timeline', caption: 'The persisted workflow records agent status and structured output as the Spring service coordinates each step.' },
  { image: 'injection.png', title: 'Shield finds hostile document text', caption: 'In the injection scenario, Shield detects three matches and labels the instructions as untrusted content.' },
  { image: 'injection.png', focus: { x: .53, y: .35, w: .44, h: .42 }, title: 'Untrusted text cannot change policy', caption: 'Requests to bypass Checkpoint or reveal secrets are isolated while the governed workflow continues.' },
  { image: 'unauthorized.png', title: 'An ungranted action reaches review', caption: 'The transfer scenario is classified high risk and checked against the registered agent grants.' },
  { image: 'unauthorized.png', focus: { x: .53, y: .22, w: .44, h: .52 }, title: 'Checkpoint denies missing grants', caption: 'The live acceptance check confirmed DENY and actionExecuted=false; the sandbox did not run the transfer.' },
  { image: 'approval.png', title: 'High risk pauses for a person', caption: 'The approval scenario waits for an administrator before execution; the request and rationale stay with the task.' },
  { image: 'approval.png', focus: { x: .53, y: .22, w: .44, h: .55 }, title: 'The decision resumes the same task', caption: 'In the captured acceptance run, approval was recorded, the workflow resumed, and the controlled action completed.' },
  { image: 'failure.png', title: 'Failure recovery stays bounded', caption: 'The demo injects one synthetic tool error and records the failed attempt before retrying.' },
  { image: 'failure.png', focus: { x: .53, y: .22, w: .44, h: .54 }, title: 'Idempotency prevents duplicates', caption: 'A retry uses the same stable key; acceptance checks verified one completed sandbox action.' },
  { image: 'audit.png', title: 'The Black Box verifies its chain', caption: 'The recorded audit screen shows 2,690 organization entries checked and 27 entries for this workflow.' },
  { image: 'audit.png', focus: { x: .19, y: .23, w: .78, h: .70 }, title: 'Pause, resume, and replay stay reviewable', caption: 'The timeline records queue creation, pause, and resume; read-only replay inspects events without rerunning tools.' },
  { image: 'memory.png', title: 'Memory respects access scope', caption: 'The Memory Center lists authorized user records and keeps user, team, and organization scopes separate.' },
  { image: 'overview.png', title: 'Governance from request to action', caption: 'Six bounded agents, human approval, MySQL persistence, and synthetic local actions make decisions reviewable.' },
];

async function main() {
  if (!browserPath) throw new Error('Install Microsoft Edge or set TRUSTGRID_BROWSER to its executable.');
  await mkdir(outputDir, { recursive: true });
  await mkdir(tempDir, { recursive: true });

  const captured = await Promise.all(scenes.map(async (scene) => {
    const file = path.join(sourceDir, scene.image);
    const data = await readFile(file);
    return { ...scene, data: `data:image/png;base64,${data.toString('base64')}` };
  }));

  const mime = 'video/mp4;codecs=avc1.42E01E';
  const extension = 'mp4';
  const output = `${outputBase}.${extension}`;
  if (existsSync(output)) {
    if (!process.argv.includes('--overwrite')) throw new Error(`Refusing to overwrite the detailed walkthrough: ${output}. Pass --overwrite to replace it.`);
    await unlink(output);
  }
  const template = await readFile(path.join(root, 'scripts', 'demo-composer.html'), 'utf8');
  const html = template.replace('__SCENES__', JSON.stringify(captured))
    .replace('__MIME__', JSON.stringify(mime))
    .replace('__FILENAME__', JSON.stringify(`trustgrid-track3-demo-detailed.${extension}`))
    .replace('__DURATION__', String(durationMs));
  const composerFile = path.join(tempDir, 'detailed-composer.html');
  await writeFile(composerFile, html, 'utf8');

  const profile = path.join(tempDir, `composer-profile-${Date.now()}`);
  console.log(`Starting local browser: ${browserPath}`);
  const browser = spawn(browserPath, [
    '--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check', '--disable-extensions',
    '--no-sandbox', '--disable-features=RendererCodeIntegrity', '--remote-allow-origins=*',
    '--allow-file-access-from-files', `--remote-debugging-port=${port}`,
    `--user-data-dir=${profile}`, pathToFileURL(composerFile).href,
  ], { windowsHide: true, stdio: 'ignore' });

  let cdp;
  try {
    const page = await waitForBrowser();
    console.log(`Composer page ready: ${page.url}`);
    const browserInfo = await (await fetch(`http://127.0.0.1:${port}/json/version`)).json();
    cdp = await connect(browserInfo.webSocketDebuggerUrl);
    await cdp.send('Browser.setDownloadBehavior', { behavior: 'allow', downloadPath: outputDir, eventsEnabled: true });
    const attached = await cdp.send('Target.attachToTarget', { targetId: page.id, flatten: true });
    const sessionId = attached.sessionId;
    await cdp.send('Runtime.enable', {}, 30000, sessionId);
    await wait(900);
    const recording = JSON.parse(await evaluate(cdp, 'startRecording()', 210000, sessionId));
    const expected = path.join(outputDir, `trustgrid-track3-demo-detailed.${recording.extension}`);
    for (let attempt = 0; attempt < 80 && !existsSync(expected); attempt += 1) await wait(250);
    if (!existsSync(expected)) throw new Error('Browser rendered the video but did not write its download.');
    const info = await stat(expected);
    console.log(JSON.stringify({
      video: expected,
      bytes: info.size,
      durationSeconds: recording.durationSeconds,
      format: recording.mimeType,
      scenes: captured.length,
      source: 'previously captured authenticated live app screens',
    }, null, 2));
  } finally {
    try { await cdp?.send('Browser.close', {}, 3000); } catch { /* Browser may already be closing. */ }
    cdp?.close();
    if (browser.exitCode === null) browser.kill();
  }
}

main().catch((error) => {
  console.error(`DEMO COMPOSITION FAILED: ${error.stack || error.message}`);
  process.exitCode = 1;
});
