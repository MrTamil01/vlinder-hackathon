import { useEffect, useState } from 'react';
import { BadgeCheck, ClipboardList, FileClock, RefreshCw, ShieldAlert } from 'lucide-react';
import { toast } from 'sonner';
import { api } from '@/lib/api.js';
import { Button } from '@/components/ui/button.jsx';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card.jsx';
import { Select } from '@/components/ui/input.jsx';
import { EmptyState, ErrorState, formatDate, LoadingState, PageHeader, StateBadge } from '@/components/common.jsx';

export default function AuditPage({ user }) {
  const [tasks, setTasks] = useState([]);
  const [taskId, setTaskId] = useState('');
  const [events, setEvents] = useState([]);
  const [integrity, setIntegrity] = useState(null);
  const [replay, setReplay] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  async function loadTasks() {
    try {
      const list = (await api('/tasks')).items || [];
      setTasks(list);
      if (!taskId && list.length) setTaskId(list[0].id);
      setError('');
    } catch (e) { setError(e.message); }
    finally { setLoading(false); }
  }
  useEffect(() => { loadTasks(); }, []);
  useEffect(() => {
    if (!taskId) { setEvents([]); setIntegrity(null); return; }
    Promise.all([api(`/audit?taskId=${encodeURIComponent(taskId)}`), api(`/audit/${encodeURIComponent(taskId)}/verify`)]).then(([log, check]) => {
      setEvents(log.items || []); setIntegrity(check); setReplay(null); setError('');
    }).catch((e) => setError(e.message));
  }, [taskId]);
  async function verify() {
    try { setIntegrity(await api(`/audit/${encodeURIComponent(taskId)}/verify`)); toast.success('Audit chain verification finished.'); }
    catch (e) { toast.error(e.message); }
  }
  async function replayReadOnly() {
    try { setReplay(await api(`/audit/${encodeURIComponent(taskId)}/replay`)); }
    catch (e) { toast.error(e.message); }
  }
  return <>
    <PageHeader eyebrow="Black Box Recorder" title="Audit and replay" description="Review the persisted event sequence and policy decisions. Replay returns recorded events in a read-only simulation; it never runs tools again." action={<Button variant="secondary" size="sm" onClick={loadTasks}><RefreshCw className="h-3.5 w-3.5" /> Refresh</Button>} />
    {user?.role !== 'admin' && <div className="mb-5"><ErrorState message="Audit inspection is restricted to administrators." /></div>}
    {error && <div className="mb-5"><ErrorState message={error} retry={loadTasks} /></div>}
    {loading ? <LoadingState /> : <>
      <Card className="mb-5"><CardContent className="flex flex-wrap items-end gap-3 p-4"><label className="min-w-[260px] flex-1 space-y-1.5"><span className="text-xs font-semibold text-slate-700">Workflow run</span><Select value={taskId} onChange={(e) => setTaskId(e.target.value)}><option value="">Select a recorded task</option>{tasks.map((task) => <option key={task.id} value={task.id}>{task.title} · {task.status}</option>)}</Select></label><Button variant="secondary" onClick={verify} disabled={!taskId}><BadgeCheck className="h-4 w-4" /> Verify chain</Button><Button variant="secondary" onClick={replayReadOnly} disabled={!taskId}><ClipboardList className="h-4 w-4" /> Read-only replay</Button></CardContent></Card>
      {integrity && <div className={`mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border p-4 ${integrity.valid ? 'border-emerald-200 bg-emerald-50/60' : 'border-red-200 bg-red-50/60'}`}><div className="flex items-center gap-3"><span className={`grid h-9 w-9 place-items-center rounded-full ${integrity.valid ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-700'}`}>{integrity.valid ? <BadgeCheck className="h-5 w-5" /> : <ShieldAlert className="h-5 w-5" />}</span><div><div className="text-sm font-semibold">{integrity.valid ? 'Hash chain verified' : `Integrity mismatch at sequence ${integrity.firstMismatchSequence}`}</div><div className="mt-0.5 text-xs text-slate-600">{integrity.checked} organization entries checked · {integrity.taskEvents} events for this task</div></div></div>{replay && <StateBadge status={replay.mode} />}</div>}
      {replay && <div className="mb-5 rounded-lg border border-blue-200 bg-blue-50 p-3 text-xs text-blue-900">Replay mode: <strong>{replay.mode.replaceAll('_', ' ')}</strong> · reexecuted: <strong>{String(replay.reexecuted)}</strong> · {replay.events.length} stored events returned.</div>}
      <Card><CardHeader><CardTitle>Recorded timeline</CardTitle><p className="mt-1 text-xs text-slate-500">Inputs and outputs are concise summaries, never hidden reasoning.</p></CardHeader><CardContent>
        {events.length ? <div className="space-y-0">{events.map((event, index) => <div key={event.id} className="relative flex gap-3 pb-4 last:pb-0"><div className="relative flex w-7 shrink-0 justify-center"><span className="z-10 grid h-7 w-7 place-items-center rounded-full border border-slate-200 bg-white text-[9px] font-bold text-slate-500">{event.sequence}</span>{index !== events.length - 1 && <span className="absolute top-7 h-full w-px bg-slate-200" />}</div><div className="min-w-0 flex-1 rounded-lg border border-slate-100 p-3"><div className="flex flex-wrap items-start justify-between gap-2"><div><div className="text-xs font-semibold capitalize text-slate-800">{event.eventType.replaceAll('_', ' ')} · {event.action}</div><div className="mt-1 text-[10px] text-slate-500">{event.agentId || event.userId || 'System'} · {event.policyId || 'No policy reference'}</div></div><div className="flex items-center gap-2"><StateBadge status={event.decision} /><span className="text-[10px] text-slate-400">{formatDate(event.createdAt)}</span></div></div><p className="mt-2 text-xs leading-5 text-slate-600">{event.rationale}</p><div className="mt-2 grid gap-2 sm:grid-cols-2">{event.input && <Summary label="Input summary" value={event.input} />}{event.output && <Summary label="Output summary" value={event.output} />}</div><details className="mt-2"><summary className="cursor-pointer text-[10px] font-semibold text-slate-500">Hash metadata</summary><div className="mt-2 break-all font-mono text-[9px] leading-4 text-slate-400">Previous: {event.previousHash}<br />Entry: {event.entryHash}</div></details></div></div>)}</div> : <EmptyState icon={FileClock} title="No events for this run" detail="Run a workflow in the Workflow Center. Each step, decision, and action attempt is persisted." link="/workflows" />}
      </CardContent></Card>
    </>}
  </>;
}

function Summary({ label, value }) { return <div className="rounded-md bg-slate-50 p-2"><div className="text-[9px] font-bold uppercase tracking-wide text-slate-400">{label}</div><div className="mt-1 break-words font-mono text-[9px] leading-4 text-slate-600">{value}</div></div>; }
