import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import { Activity, ArrowDownToLine, CheckCircle2, Clock3, FileText, Pause, Play, RefreshCw, ShieldAlert, UploadCloud, Workflow } from 'lucide-react';
import { api, taskSocket } from '@/lib/api.js';
import { Button } from '@/components/ui/button.jsx';
import { Badge } from '@/components/ui/badge.jsx';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card.jsx';
import { Input, Textarea } from '@/components/ui/input.jsx';
import { EmptyState, ErrorState, formatDate, PageHeader, RiskBadge, StateBadge } from '@/components/common.jsx';

const scenarios = [
  { id: 'normal', label: 'Normal review', description: 'Run Shield, research, verification, compliance and a sandbox action.', color: 'border-blue-200 bg-blue-50/60' },
  { id: 'injection', label: 'Prompt injection', description: 'Screen synthetic hostile instructions inside the document.', color: 'border-amber-200 bg-amber-50/50' },
  { id: 'unauthorized', label: 'Unauthorized action', description: 'Propose an ungranted transfer; Checkpoint should deny it.', color: 'border-red-200 bg-red-50/40' },
  { id: 'approval', label: 'Human approval', description: 'Pause a high-risk action until an administrator decides.', color: 'border-violet-200 bg-violet-50/50' },
  { id: 'failure', label: 'Failure recovery', description: 'Inject one transient tool failure; retry without duplicate action.', color: 'border-slate-200 bg-slate-50/70' },
];

const stageNames = ['Orchestrator', 'Security Shield', 'Research Agent', 'Verification Agent', 'Compliance Agent', 'Action Agent'];

export default function WorkflowsPage({ user }) {
  const [search, setSearch] = useSearchParams();
  const selectedId = search.get('task');
  const [tasks, setTasks] = useState([]);
  const [detail, setDetail] = useState(null);
  const [loading, setLoading] = useState(true);
  const [detailLoading, setDetailLoading] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [scenario, setScenario] = useState('normal');
  const [title, setTitle] = useState('Review operations retention policy');
  const [request, setRequest] = useState('Summarize the retention and access requirements, cite source evidence, and prepare the next controlled action.');
  const [file, setFile] = useState(null);

  async function loadTasks() {
    try { setTasks((await api('/tasks')).items || []); setError(''); }
    catch (e) { setError(e.message); }
    finally { setLoading(false); }
  }
  async function loadDetail(id = selectedId) {
    if (!id) { setDetail(null); return; }
    setDetailLoading(true);
    try { setDetail(await api(`/tasks/${encodeURIComponent(id)}`)); }
    catch (e) { setDetail(null); if (e.status !== 404) toast.error(e.message); }
    finally { setDetailLoading(false); }
  }
  useEffect(() => { loadTasks(); const timer = window.setInterval(loadTasks, 5000); return () => window.clearInterval(timer); }, []);
  useEffect(() => { loadDetail(selectedId); }, [selectedId]);
  useEffect(() => {
    if (!selectedId || !['pending', 'running', 'waiting_approval'].includes(detail?.status)) return undefined;
    let socket;
    try {
      socket = taskSocket(selectedId);
      socket.onmessage = () => { loadDetail(selectedId); loadTasks(); };
      socket.onerror = () => {};
    } catch { /* polling remains the fallback */ }
    const timer = window.setInterval(() => loadDetail(selectedId), 1800);
    return () => { window.clearInterval(timer); if (socket?.readyState === WebSocket.OPEN) socket.close(); };
  }, [selectedId, detail?.status]);

  async function submit(event) {
    event.preventDefault(); setSubmitting(true);
    try {
      const body = new FormData(); body.append('title', title); body.append('request', request); body.append('scenario', scenario);
      if (file) body.append('document', file);
      const created = await api('/tasks', { method: 'POST', body });
      setSearch({ task: created.id }); await loadTasks();
      toast.success('Workflow queued in the background.');
    } catch (e) { toast.error(e.message); }
    finally { setSubmitting(false); }
  }
  async function resume() {
    try { await api(`/tasks/${detail.id}/resume`, { method: 'POST' }); toast.success('Workflow resumed.'); await loadDetail(); await loadTasks(); }
    catch (e) { toast.error(e.message); }
  }
  async function pause() {
    try { await api(`/tasks/${detail.id}/pause`, { method: 'POST' }); toast.success('Queued workflow paused.'); await loadDetail(); await loadTasks(); }
    catch (e) { toast.error(e.message); }
  }
  const active = detail && ['pending', 'running', 'waiting_approval'].includes(detail.status);
  const selectedScenario = useMemo(() => scenarios.find(item => item.id === scenario), [scenario]);

  return <>
    <PageHeader eyebrow="Background execution" title="Workflow center" description="Submit a policy task, follow the actual agent runtime, and inspect persisted decisions and recovery state."
      action={<div className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-[10px] font-semibold text-slate-600"><span className="h-1.5 w-1.5 rounded-full bg-emerald-500" /> Redis queue connected by API</div>} />
    {error && <div className="mb-5"><ErrorState message={error} retry={loadTasks} /></div>}
    <div className="grid items-start gap-5 xl:grid-cols-[.88fr_1.12fr]">
      <div className="space-y-5">
        <Card><CardHeader><CardTitle>Create governed task</CardTitle><p className="mt-1 text-xs text-slate-500">The task runs asynchronously and persists across API restarts.</p></CardHeader><CardContent>
          <form onSubmit={submit} className="space-y-4">
            <label className="block space-y-1.5"><span className="text-xs font-semibold text-slate-700">Task title</span><Input value={title} onChange={e => setTitle(e.target.value)} maxLength={220} required /></label>
            <label className="block space-y-1.5"><span className="text-xs font-semibold text-slate-700">Instructions</span><Textarea value={request} onChange={e => setRequest(e.target.value)} maxLength={4000} className="min-h-[90px]" required /></label>
            <div><div className="mb-2 text-xs font-semibold text-slate-700">Demonstration scenario</div><div className="grid gap-2">{scenarios.map(item => <button key={item.id} type="button" onClick={() => setScenario(item.id)} className={`flex items-start gap-2.5 rounded-lg border p-3 text-left transition-colors ${scenario === item.id ? `${item.color} ring-1 ring-blue-300` : 'border-slate-200 bg-white hover:bg-slate-50'}`}><span className={`mt-0.5 grid h-4 w-4 shrink-0 place-items-center rounded-full border ${scenario === item.id ? 'border-blue-600 bg-blue-600 text-white' : 'border-slate-300 bg-white'}`}>{scenario === item.id && <CheckCircle2 className="h-3 w-3" />}</span><span><span className="block text-xs font-semibold text-slate-800">{item.label}</span><span className="mt-0.5 block text-[10px] leading-4 text-slate-500">{item.description}</span></span></button>)}</div></div>
            <label className="block space-y-1.5"><span className="text-xs font-semibold text-slate-700">Policy document <span className="font-normal text-slate-400">(optional)</span></span><span className="flex cursor-pointer items-center gap-3 rounded-lg border border-dashed border-slate-300 bg-slate-50/70 px-3 py-3 hover:border-blue-300 hover:bg-blue-50/40"><UploadCloud className="h-4 w-4 shrink-0 text-slate-500" /><span className="min-w-0 flex-1"><span className="block truncate text-xs font-medium text-slate-700">{file?.name || 'Choose a .txt or .md document'}</span><span className="mt-0.5 block text-[10px] text-slate-400">UTF-8 text · max 2 MiB · all content is untrusted</span></span><input type="file" accept=".txt,.md,text/plain,text/markdown" className="sr-only" onChange={e => setFile(e.target.files?.[0] || null)} /></span></label>
            <div className="rounded-lg border border-slate-100 bg-slate-50 p-3 text-[10px] leading-4 text-slate-500">Selected: <span className="font-semibold text-slate-700">{selectedScenario?.label}</span> · {file ? 'Uploaded file will be scanned before analysis.' : 'A synthetic sample policy will be used.'}</div>
            <Button type="submit" className="w-full" disabled={submitting}>{submitting ? 'Submitting…' : 'Start background workflow'}<Play className="h-3.5 w-3.5" /></Button>
          </form>
        </CardContent></Card>
        <Card><CardHeader className="flex-row items-center justify-between"><div><CardTitle>Recent tasks</CardTitle><p className="mt-1 text-xs text-slate-500">Select a run to inspect its execution timeline.</p></div><Button variant="ghost" size="icon" onClick={loadTasks} aria-label="Refresh tasks"><RefreshCw className="h-4 w-4" /></Button></CardHeader>
          <CardContent className="max-h-[480px] space-y-2 overflow-y-auto pt-0">
            {loading ? <div className="py-8 text-center text-xs text-slate-400">Loading tasks…</div> : tasks.length ? tasks.map(task => <button key={task.id} onClick={() => setSearch({ task: task.id })} className={`w-full rounded-lg border p-3 text-left transition-colors ${selectedId === task.id ? 'border-blue-300 bg-blue-50/60' : 'border-slate-100 bg-white hover:border-slate-200 hover:bg-slate-50'}`}><div className="flex items-start justify-between gap-2"><span className="line-clamp-2 text-xs font-semibold text-slate-800">{task.title}</span><StateBadge status={task.status} /></div><div className="mt-2 flex items-center justify-between text-[10px] text-slate-400"><span>{task.scenario} · {formatDate(task.createdAt)}</span><RiskBadge risk={task.risk} /></div></button>) : <EmptyState icon={Workflow} title="No tasks submitted" detail="Choose a scenario above to run your first governed workflow." />}
          </CardContent></Card>
      </div>
      <Card className="min-h-[600px] overflow-hidden"><CardHeader className="border-b border-slate-100 bg-white"><div className="flex flex-wrap items-start justify-between gap-3"><div><CardTitle>Execution timeline</CardTitle><p className="mt-1 text-xs text-slate-500">Live task state and outputs from the Spring + LangGraph runtime.</p></div>{detail && <div className="flex items-center gap-2"><StateBadge status={detail.status} />{detail.status === 'pending' && <Button size="sm" variant="secondary" onClick={pause}><Pause className="h-3.5 w-3.5" /> Pause</Button>}{['failed', 'paused'].includes(detail.status) && <Button size="sm" variant="secondary" onClick={resume}><Play className="h-3.5 w-3.5" /> Resume</Button>}</div>}</div></CardHeader>
        <CardContent className="p-5">
          {!selectedId ? <div className="grid min-h-[480px] place-items-center"><EmptyState icon={Activity} title="Execution timeline is ready" detail="Create a task or select a recent run. Progress is pushed over an authenticated read-only WebSocket." /></div>
            : detailLoading && !detail ? <div className="grid min-h-[400px] place-items-center text-xs text-slate-500">Loading execution record…</div>
              : detail ? <>
                <div className="mb-5 flex flex-wrap items-start justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4"><div><div className="text-sm font-semibold text-slate-800">{detail.title}</div><div className="mt-1.5 flex flex-wrap items-center gap-2 text-[10px] text-slate-500"><span className="font-mono">{detail.id}</span><span>·</span><span>{detail.scenario} scenario</span><span>·</span><span>{detail.documentName || 'synthetic-policy.txt'}</span></div></div><div className="flex items-center gap-2"><RiskBadge risk={detail.risk} />{active && <Badge variant="success"><span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-500" /> live</Badge>}</div></div>
                {detail.errorMessage && <div className="mb-4 rounded-lg border border-red-200 bg-red-50 p-3 text-xs leading-5 text-red-800"><strong>Recoverable error:</strong> {detail.errorMessage}</div>}
                <div className="space-y-0">{stageNames.map((stage, index) => {
                  const step = detail.steps?.find(value => value.stepIndex === index);
                  const state = step?.status || (detail.status === 'pending' && index === 0 ? 'pending' : 'pending');
                  const isLast = index === stageNames.length - 1;
                  return <div key={stage} className="relative flex gap-3 pb-5 last:pb-0"><div className="relative flex w-7 shrink-0 justify-center"><span className={`z-10 grid h-7 w-7 place-items-center rounded-full border text-[10px] font-bold ${state === 'completed' ? 'border-emerald-200 bg-emerald-50 text-emerald-700' : state === 'running' ? 'border-blue-200 bg-blue-50 text-blue-700' : state === 'denied' ? 'border-red-200 bg-red-50 text-red-700' : state === 'waiting_approval' ? 'border-amber-200 bg-amber-50 text-amber-700' : 'border-slate-200 bg-white text-slate-400'}`}>{state === 'completed' ? <CheckCircle2 className="h-4 w-4" /> : state === 'running' ? <Activity className="h-3.5 w-3.5 animate-pulse" /> : state === 'waiting_approval' ? <Clock3 className="h-3.5 w-3.5" /> : state === 'denied' ? <ShieldAlert className="h-3.5 w-3.5" /> : index + 1}</span>{!isLast && <span className="absolute top-7 h-full w-px bg-slate-200" />}</div>
                    <div className={`min-w-0 flex-1 rounded-lg border p-3 ${step ? 'border-slate-200 bg-white' : 'border-dashed border-slate-200 bg-slate-50/40'}`}><div className="flex flex-wrap items-center justify-between gap-2"><div className="text-xs font-semibold text-slate-800">{stage}</div><StateBadge status={state} /></div><div className="mt-1 text-[10px] leading-4 text-slate-500">{step?.rationale || (detail.status === 'pending' ? 'Waiting for the background runner.' : 'Not started.')}</div>{step?.output && <StepOutput output={step.output} agentId={step.agentId} />}</div>
                  </div>;
                })}</div>
                {detail.result && <div className="mt-5 rounded-xl border border-emerald-200 bg-emerald-50/60 p-4"><div className="flex items-center gap-2 text-xs font-semibold text-emerald-900"><CheckCircle2 className="h-4 w-4" /> Final execution report</div><p className="mt-2 text-xs leading-5 text-emerald-900">{detail.result.summary}</p><div className="mt-3 flex flex-wrap gap-2 text-[10px] text-emerald-800"><span>{detail.result.agentSteps || detail.steps?.length || 0} agent steps</span><span>·</span><span>{detail.result.durationMs || 0} ms recorded</span><span>·</span><span>{detail.result.actionExecuted ? 'Sandbox action executed' : 'No action executed'}</span></div></div>}
                {detail.approvals?.length > 0 && <div className="mt-4 rounded-lg border border-amber-200 bg-amber-50/50 p-3 text-xs"><div className="font-semibold text-amber-900">Approval request</div>{detail.approvals.map(approval => <div key={approval.id} className="mt-2 flex flex-wrap items-center justify-between gap-2 text-amber-800"><span>{approval.status} · {approval.risk} risk · {approval.id.slice(0, 12)}</span><StateBadge status={approval.status} /></div>)}{user.role === 'admin' && <a href="/approvals" className="mt-2 inline-block text-[10px] font-semibold text-blue-700 underline">Review in Approval Center</a>}</div>}
              </> : <div className="grid min-h-[400px] place-items-center"><EmptyState icon={FileText} title="Task is not available" detail="The task may have been removed or is outside your allowed scope." /></div>}
        </CardContent>
      </Card>
    </div>
  </>;
}

function StepOutput({ output, agentId }) {
  const findings = output.findings || output.shield?.findings;
  const statements = output.statements || output.research?.statements;
  const verified = output.verified || output.verification?.verified;
  const proposal = output.actionProposal || output.proposal;
  return <div className="mt-2 rounded-md bg-slate-50 p-2.5 text-[10px] leading-4 text-slate-600">
    {findings?.length > 0 && <div><span className="font-semibold text-amber-800">{findings.length} Shield match(es)</span><div className="mt-1 space-y-1">{findings.slice(0, 2).map((item, index) => <div key={index} className="truncate font-mono text-[9px] text-slate-500">{item.pattern}: {item.line}</div>)}</div></div>}
    {statements?.length > 0 && <div><span className="font-semibold text-slate-700">{statements.length} sourced statement(s)</span><div className="mt-1 space-y-1">{statements.slice(0, 3).map((item, index) => <div key={index} className="truncate">{typeof item === 'string' ? item : item.text}</div>)}</div></div>}
    {verified?.length > 0 && <div className="text-emerald-700">{verified.length} statement(s) verified against screened evidence.</div>}
    {output.denied && <div className="font-semibold text-red-700">Checkpoint denied: {output.reason}</div>}
    {output.decision === 'denied' && <div className="font-semibold text-red-700">{output.reason}</div>}
    {output.awaitingApproval && <div className="font-semibold text-amber-800">Paused for administrator approval · {output.approvalId?.slice(0, 12)}</div>}
    {output.tool && <div><span className="font-semibold text-emerald-700">Sandbox: {output.tool.status}</span> · {output.tool.message}</div>}
    {proposal && <div className="font-mono">Proposal: {proposal.resource}:{proposal.action} · risk {proposal.risk}</div>}
    {output.risk && !proposal && <div>Risk classification: <span className="font-semibold capitalize">{output.risk}</span></div>}
    {output.policyResult && <div>Policy checks: <span className="font-semibold">{output.policyResult}</span></div>}
    {!findings?.length && !statements?.length && !verified?.length && !output.denied && output.decision !== 'denied' && !output.awaitingApproval && !output.tool && !proposal && !output.policyResult && <pre className="max-h-28 overflow-auto whitespace-pre-wrap font-mono text-[9px]">{JSON.stringify(output, null, 2)}</pre>}
  </div>;
}
