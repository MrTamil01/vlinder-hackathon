import { spawnSync, spawn } from 'node:child_process';
import { mkdir, readFile, writeFile, stat, unlink } from 'node:fs/promises';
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
const outputBase = path.join(outputDir, 'trustgrid-track3-demo-detailed');
const tempDir = path.join(root, '.tmp', 'track3-video');
const downloadName = 'trustgrid-track3-demo-detailed';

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
  for (const extension of ['mp4', 'webm']) {
    const priorVideo = `${outputBase}.${extension}`;
    if (!existsSync(priorVideo)) continue;
    if (!process.argv.includes('--overwrite')) throw new Error(`Refusing to overwrite ${priorVideo}; pass --overwrite to replace it.`);
    await unlink(priorVideo);
  }
  for (const url of [`${baseUrl}/actuator/health`, 'http://127.0.0.1:8090/health']) {
    const response = await fetch(url);
    if (!response.ok) throw new Error(`Required demo service is not healthy: ${url}`);
  }

  await mkdir(outputDir, { recursive: true });
  await mkdir(tempDir, { recursive: true });

  console.log('Running the live acceptance scenarios to provide fresh, real task evidenceâ€¦');
  const smoke = spawnSync(python, [path.join(root, 'scripts', 'live-smoke.py')], {
    cwd: root, env: { ...process.env, TRUSTGRID_BASE_URL: baseUrl, TRUSTGRID_ADMIN_EMAIL: email, TRUSTGRID_ADMIN_PASSWORD: password },
    encoding: 'utf8', timeout: 180000,
  });
  if (smoke.status !== 0) throw new Error(`Live smoke run failed:\n${smoke.stderr || smoke.stdout}`);
  const evidence = JSON.parse(smoke.stdout);

  const profile = path.join(tempDir, `browser-profile-${Date.now()}`);
  const browser = spawn(browserPath, [
    '--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check', '--disable-extensions',
    '--no-sandbox', '--disable-features=RendererCodeIntegrity', '--remote-allow-origins=*',
    '--allow-file-access-from-files', `--remote-debugging-port=${port}`,
    `--user-data-dir=${profile}`, `${baseUrl}/`,
  ], { windowsHide: true, stdio: 'ignore' });
  let browserCdp;
  let cdp;
  try {
    const page = await waitForBrowser();
    const browserInfo = await (await fetch(`http://127.0.0.1:${port}/json/version`)).json();
    browserCdp = await cdpConnection(browserInfo.webSocketDebuggerUrl);
    const attached = await browserCdp.send('Target.attachToTarget', { targetId: page.id, flatten: true });
    const sessionId = attached.sessionId;
    cdp = { send: (method, params = {}, timeout = 30000) => browserCdp.send(method, params, timeout, sessionId) };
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

    const controlTasks = JSON.parse(await evaluate(cdp, `(async()=>{
      const csrf=await fetch('/api/auth/csrf',{credentials:'same-origin'}).then(r=>r.json());
      const call=async(path,method='GET',body)=>{const headers={};if(method!=='GET')headers['X-XSRF-TOKEN']=csrf.token;if(body&&!(body instanceof FormData)){headers['Content-Type']='application/json';body=JSON.stringify(body)}const response=await fetch(path,{method,headers,body,credentials:'same-origin'});const raw=await response.text();if(!response.ok)throw new Error(method+' '+path+' failed: HTTP '+response.status+' '+raw);return raw?JSON.parse(raw):{}};
      const create=async(scenario,title)=>{const form=new FormData();form.append('title',title);form.append('request','Review the synthetic retention policy, cite evidence, and prepare a controlled action.');form.append('scenario',scenario);return call('/api/tasks','POST',form)};
      const approval=await create('approval','Recorded demo: approval checkpoint');let approvalDetail;
      for(let i=0;i<120;i++){approvalDetail=await call('/api/tasks/'+encodeURIComponent(approval.id));if(approvalDetail.status==='waiting_approval')break;if(['failed','completed'].includes(approvalDetail.status))throw new Error('Approval task skipped its waiting state: '+approvalDetail.status);await new Promise(r=>setTimeout(r,250))}
      if(approvalDetail?.status!=='waiting_approval'||!approvalDetail.approvals?.length)throw new Error('Approval task did not reach the pending human checkpoint.');
      const queued=await create('normal','Recorded demo: queued pause and resume');const paused=await call('/api/tasks/'+encodeURIComponent(queued.id)+'/pause','POST');
      if(paused.status!=='paused')throw new Error('Queue pause did not succeed: '+paused.status);
      return JSON.stringify({approvalTaskId:approval.id,approvalId:approvalDetail.approvals[0].id,queuedTaskId:queued.id});
    })()`,120000));

    const runIds = Object.fromEntries(evidence.scenarios.map((item) => [item.scenario, item.taskId]));
    const workflowRoute = (taskId) => `/workflows?task=${encodeURIComponent(taskId)}`;
    const scenes = [
      { id: 'overview', route: '/', title: 'TrustGrid: governed work at a glance', caption: 'The control tower shows agent health, background runs, human approvals, security events, and audit integrity.' },
      { id: 'agents', route: '/agents', title: '1. Every agent has a bounded identity', caption: 'Six specialists have separate badges and explicit grants. Spring Checkpoint verifies each grant before protected reads or actions.' },
      { id: 'normal-start', route: workflowRoute(runIds.normal), scrollY: 0, title: '2. A policy task enters the queue', caption: 'The Orchestrator discovers enabled specialists, then Shield, Research, Verification, Compliance, and Action handle typed steps.' },
      { id: 'normal-evidence', route: workflowRoute(runIds.normal), scrollY: 620, title: '3. Evidence is screened and checked', caption: 'Shield scans the synthetic document. Research links claims to source passages; Verification checks each claim against that evidence.' },
      { id: 'normal-action', route: workflowRoute(runIds.normal), scrollY: 1260, title: '4. Checkpoint gates the tool call', caption: 'Compliance classifies risk. Checkpoint authorizes the typed proposal; only then does the local sandbox record its synthetic action.' },
      { id: 'injection-shield', route: workflowRoute(runIds.injection), scrollY: 650, title: '5. Shield contains prompt injection', caption: 'The hostile instruction is detected and isolated as untrusted document text. It cannot change system policy or agent permissions.' },
      { id: 'checkpoint-deny', route: workflowRoute(runIds.unauthorized), scrollY: 1040, title: '6. Unauthorized actions are denied', caption: 'The requested transfer has no matching grant. Checkpoint records DENY, and the task result confirms no sandbox action executed.' },
      { id: 'approval-waiting', route: workflowRoute(controlTasks.approvalTaskId), scrollY: 0, title: '7. High-risk work pauses for a person', caption: 'The task reaches waiting approval before the tool runs. Its typed proposal and policy rationale are presented for review.' },
      { id: 'approval-center', route: '/approvals', scrollY: 0, title: '8. An administrator reviews the proposal', caption: 'The Approval Center displays the requested action, risk, and Checkpoint rationale, with explicit approve and reject controls.' },
      { id: 'approval-resumed', route: workflowRoute(controlTasks.approvalTaskId), scrollY: 1220, title: '9. Approval resumes the same workflow', caption: 'The administrator records a decision. The task resumes, logs that decision, and completes the approved synthetic action.' },
      { id: 'failure-retry', route: workflowRoute(runIds.failure), scrollY: 1280, title: '10. Failure recovery is bounded', caption: 'The first tool attempt fails and is recorded. A bounded retry with the same idempotency key succeeds without a duplicate action.' },
      { id: 'queue-paused', route: workflowRoute(controlTasks.queuedTaskId), scrollY: 0, title: '11. Queued work can be paused', caption: 'Before a worker claims it, an administrator pauses the queued task. Its state persists and its agent steps have not started.' },
      { id: 'queue-resumed', route: workflowRoute(controlTasks.queuedTaskId), scrollY: 1180, title: '12. Resume continues background execution', caption: 'The task returns to the Redis queue, runs its governed steps, and records one successful local sandbox action.' },
      { id: 'security', route: '/security', scrollY: 0, title: '13. Security events stay reviewable', caption: 'Shield findings and blocked calls are listed with severity, resolution, task reference, and evidence hash.' },
      { id: 'audit-verified', route: '/audit', scrollY: 0, title: '14. The Black Box verifies its chain', caption: 'Each event links to the previous hash. The administrator verifies integrity and inspects the selected task timeline.' },
      { id: 'audit-readonly', route: '/audit', scrollY: 0, title: '15. Replay never reruns a tool', caption: 'Read-only replay returns stored events and reports reexecuted: false, so reviewing history cannot trigger another action.' },
      { id: 'memory', route: '/memory', scrollY: 0, title: '16. Memory follows access scope', caption: 'User, team, and organization records stay separated. The current user only sees records their scope permits.' },
      { id: 'closing', route: '/', scrollY: 0, title: 'Governance is visible at every step', caption: 'The agent graph is deterministic; documents and actions are synthetic; the sandbox is local-only. No external tool is called.' },
    ];

    const captured = [];
    let currentRoute = '';
    async function capture(scene) {
      if (scene.route !== currentRoute) {
        await evaluate(cdp, `(()=>{history.pushState({},'',${JSON.stringify(scene.route)});window.dispatchEvent(new PopStateEvent('popstate'));window.scrollTo(0,0)})()`);
        currentRoute = scene.route;
        await sleep(1900);
      }
      await evaluate(cdp, `window.scrollTo(0,${scene.scrollY || 0})`);
      await sleep(450);
      const sessionCheck = JSON.parse(await evaluate(cdp, "(async()=>JSON.stringify({status:await fetch('/api/auth/session',{credentials:'same-origin'}).then(response=>response.status),signInError:(document.querySelector('main')?.innerText||'').includes('Sign in to continue.')}))()"));
      console.log(`Authenticated app session at ${scene.id}: HTTP ${sessionCheck.status}; sign-in error visible: ${sessionCheck.signInError}`);
      if (sessionCheck.status !== 200 || sessionCheck.signInError) throw new Error(`Authentication failed in the ${scene.id} view.`);
      const shot = await cdp.send('Page.captureScreenshot', { format: 'png', fromSurface: true, captureBeyondViewport: false });
      const file = path.join(tempDir, `${scene.id}.png`);
      await writeFile(file, Buffer.from(shot.data, 'base64'));
      captured.push({ ...scene, data: `data:image/png;base64,${shot.data}` });
      console.log(`Captured live view: ${scene.id}`);
    }

    for (const scene of scenes.slice(0, 9)) await capture(scene);

    const approve = JSON.parse(await evaluate(cdp, `(async()=>{
      const csrf=await fetch('/api/auth/csrf',{credentials:'same-origin'}).then(r=>r.json());
      const response=await fetch('/api/approvals/${encodeURIComponent(controlTasks.approvalId)}/decision',{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json','X-XSRF-TOKEN':csrf.token},body:JSON.stringify({decision:'approved',note:'Recorded demonstration approval'})});
      if(!response.ok)throw new Error('Could not approve recorded demo task: HTTP '+response.status);
      let task;for(let i=0;i<120;i++){task=await fetch('/api/tasks/${encodeURIComponent(controlTasks.approvalTaskId)}',{credentials:'same-origin'}).then(r=>r.json());if(task.status==='completed')break;await new Promise(r=>setTimeout(r,250))}
      if(task?.status!=='completed')throw new Error('Approved task did not resume and complete.');return JSON.stringify({status:task.status});
    })()`,120000));
    if (approve.status !== 'completed') throw new Error('The approval demonstration did not complete.');
    await capture(scenes[9]);
    await capture(scenes[10]);
    await capture(scenes[11]);

    const resumeQueue = JSON.parse(await evaluate(cdp, `(async()=>{
      const csrf=await fetch('/api/auth/csrf',{credentials:'same-origin'}).then(r=>r.json());
      const response=await fetch('/api/tasks/${encodeURIComponent(controlTasks.queuedTaskId)}/resume',{method:'POST',credentials:'same-origin',headers:{'X-XSRF-TOKEN':csrf.token}});
      if(!response.ok)throw new Error('Could not resume recorded queue task: HTTP '+response.status);
      let task;for(let i=0;i<120;i++){task=await fetch('/api/tasks/${encodeURIComponent(controlTasks.queuedTaskId)}',{credentials:'same-origin'}).then(r=>r.json());if(task.status==='completed')break;await new Promise(r=>setTimeout(r,250))}
      if(task?.status!=='completed'||task.result?.actionExecuted!==true)throw new Error('Resumed task did not complete with one sandbox action.');return JSON.stringify({status:task.status,actionExecuted:task.result.actionExecuted});
    })()`,120000));
    if (resumeQueue.status !== 'completed' || !resumeQueue.actionExecuted) throw new Error('The queue pause/resume demonstration did not complete.');
    await capture(scenes[12]);
    await capture(scenes[13]);

    await evaluate(cdp, `(()=>{history.pushState({},'',${JSON.stringify(scenes[14].route)});window.dispatchEvent(new PopStateEvent('popstate'));window.scrollTo(0,0)})()`);
    currentRoute = scenes[14].route;
    await sleep(1900);
    await evaluate(cdp, `(()=>{const select=[...document.querySelectorAll('main select')].find(item=>[...item.options].some(option=>option.textContent.toLowerCase().includes('live smoke: failure')));if(select){const option=[...select.options].find(item=>item.textContent.toLowerCase().includes('live smoke: failure'));const setter=Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype,'value').set;setter.call(select,option.value);select.dispatchEvent(new Event('change',{bubbles:true}))}const button=[...document.querySelectorAll('button')].find(item=>item.innerText.includes('Verify chain'));button?.click()})()`);
    await sleep(1000);
    await capture(scenes[14]);
    await evaluate(cdp, `(()=>[...document.querySelectorAll('button')].find(item=>item.innerText.includes('Read-only replay'))?.click())()`);
    await sleep(850);
    await capture(scenes[15]);
    await capture(scenes[16]);
    await capture(scenes[17]);

    const template = await readFile(path.join(root, 'scripts', 'demo-composer.html'), 'utf8');
    const captureInfo = JSON.parse(await evaluate(cdp, `JSON.stringify({mp4:MediaRecorder.isTypeSupported("video/mp4;codecs=avc1.42E01E"),webm:MediaRecorder.isTypeSupported("video/webm;codecs=vp9")})`));
    const mime = captureInfo.mp4 ? 'video/mp4;codecs=avc1.42E01E' : captureInfo.webm ? 'video/webm;codecs=vp9' : 'video/webm';
    const extension = mime.startsWith('video/mp4') ? 'mp4' : 'webm';
    const output = `${outputBase}.${extension}`;
    if (existsSync(output)) throw new Error(`Refusing to overwrite an existing video: ${output}`);

    const html = template.replace('__SCENES__', JSON.stringify(captured))
      .replace('__MIME__', JSON.stringify(mime)).replace('__FILENAME__', JSON.stringify(`${downloadName}.${extension}`))
      .replace('__DURATION__', '8500');
    const composerFile = path.join(tempDir, 'composer.html');
    await writeFile(composerFile, html, 'utf8');
    await browserCdp.send('Browser.setDownloadBehavior', { behavior: 'allow', downloadPath: outputDir, eventsEnabled: true });
    await cdp.send('Page.navigate', { url: pathToFileURL(composerFile).href });
    await sleep(800);
    const recording = JSON.parse(await evaluate(cdp, 'startRecording()', 210000));
    const expected = path.join(outputDir, `${downloadName}.${recording.extension}`);
    for (let attempt = 0; attempt < 80 && !existsSync(expected); attempt += 1) await sleep(250);
    if (!existsSync(expected)) throw new Error('Edge finished rendering but the video download was not written.');
    const info = await stat(expected);
    console.log(JSON.stringify({ video: expected, bytes: info.size, durationSeconds: recording.durationSeconds,
      format: recording.mimeType, capturedScreens: captured.length, smokeAuditEvents: evidence.auditIntegrity.checked }, null, 2));
  } finally {
    try { await browserCdp?.send('Browser.close', {}, 3000); } catch { /* Browser may already be closing. */ }
    browserCdp?.close();
    if (browser.exitCode === null) browser.kill();
  }
}

main().catch((error) => {
  console.error(`DEMO VIDEO FAILED: ${error.stack || error.message}`);
  process.exitCode = 1;
});
