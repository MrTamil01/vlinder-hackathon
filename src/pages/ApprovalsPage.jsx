import { useEffect, useState } from 'react';
import { Check, Clock3, RefreshCw, ShieldCheck, X } from 'lucide-react';
import { toast } from 'sonner';
import { api } from '@/lib/api.js';
import { Button } from '@/components/ui/button.jsx';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card.jsx';
import { Textarea } from '@/components/ui/input.jsx';
import { EmptyState, ErrorState, formatDate, LoadingState, PageHeader, StateBadge } from '@/components/common.jsx';

export default function ApprovalsPage({ user }) {
  const [items, setItems] = useState([]);
  const [notes, setNotes] = useState({});
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  async function load() {
    try { setItems((await api('/approvals')).items || []); setError(''); }
    catch (e) { setError(e.message); }
    finally { setLoading(false); }
  }
  useEffect(() => { load(); }, []);
  async function decide(item, decision) {
    setBusy(item.id);
    try {
      await api(`/approvals/${encodeURIComponent(item.id)}/decision`, { method: 'POST', body: JSON.stringify({ decision, note: notes[item.id] || '' }) });
      toast.success(decision === 'approved' ? 'Approval recorded. The workflow has resumed.' : 'Request rejected. No sandbox action was executed.');
      await load();
    } catch (e) { toast.error(e.message); }
    finally { setBusy(''); }
  }
  const pending = items.filter((item) => item.status === 'pending');
  return <>
    <PageHeader eyebrow="Human control" title="Approval center" description="Sensitive proposals pause the workflow until an administrator records a decision." action={<Button variant="secondary" size="sm" onClick={load}><RefreshCw className="h-3.5 w-3.5" /> Refresh</Button>} />
    {error && <div className="mb-5"><ErrorState message={error} retry={load} /></div>}
    {!user || loading && !items.length ? <LoadingState /> : <>
      <div className="mb-5 grid gap-4 sm:grid-cols-2"><Card><CardContent className="flex items-center gap-3 p-4"><span className="grid h-10 w-10 place-items-center rounded-xl bg-amber-50 text-amber-700"><Clock3 className="h-5 w-5" /></span><div><div className="text-2xl font-semibold">{pending.length}</div><div className="text-xs text-slate-500">Awaiting decision</div></div></CardContent></Card><Card><CardContent className="flex items-center gap-3 p-4"><span className="grid h-10 w-10 place-items-center rounded-xl bg-emerald-50 text-emerald-700"><ShieldCheck className="h-5 w-5" /></span><div><div className="text-2xl font-semibold">{items.filter((item) => item.status !== 'pending').length}</div><div className="text-xs text-slate-500">Recorded decisions</div></div></CardContent></Card></div>
      {items.length ? <div className="space-y-4">{items.map((item) => <Card key={item.id}><CardHeader className="flex-row items-start justify-between gap-4"><div><CardTitle>{item.action?.description || 'Sensitive action proposal'}</CardTitle><p className="mt-1 text-xs text-slate-500">Task {item.taskId} · agent {item.agentId} · requested {formatDate(item.createdAt)}</p></div><StateBadge status={item.status} /></CardHeader><CardContent><div className="grid gap-4 md:grid-cols-[1fr_1fr]"><div className="rounded-lg border border-slate-100 bg-slate-50 p-3"><div className="mb-2 flex items-center gap-2 text-[10px] font-bold uppercase tracking-wide text-slate-500">Proposal <StateBadge status={item.risk} /></div><pre className="whitespace-pre-wrap break-words font-mono text-[10px] leading-5 text-slate-700">{JSON.stringify(item.action, null, 2)}</pre></div><div><div className="text-xs font-semibold text-slate-700">Checkpoint rationale</div><p className="mt-1 text-xs leading-5 text-slate-600">{item.rationale}</p>{item.status === 'pending' && user.role === 'admin' ? <><label className="mt-4 block space-y-1.5"><span className="text-xs font-semibold text-slate-700">Decision note</span><Textarea value={notes[item.id] || ''} onChange={(e) => setNotes((value) => ({ ...value, [item.id]: e.target.value }))} maxLength={500} placeholder="Explain this decision for the audit record" className="min-h-16" /></label><div className="mt-3 flex gap-2"><Button size="sm" disabled={busy === item.id} onClick={() => decide(item, 'approved')}><Check className="h-3.5 w-3.5" /> Approve and resume</Button><Button size="sm" variant="destructive" disabled={busy === item.id} onClick={() => decide(item, 'rejected')}><X className="h-3.5 w-3.5" /> Reject</Button></div></> : <div className="mt-3 rounded-md bg-slate-50 px-3 py-2 text-[10px] text-slate-500">{item.status === 'pending' ? 'An administrator must decide this request.' : `${item.status} ${item.decidedAt ? `· ${formatDate(item.decidedAt)}` : ''}${item.decisionNote ? ` · ${item.decisionNote}` : ''}`}</div>}</div></div></CardContent></Card>)}</div> : <EmptyState icon={ShieldCheck} title="No approval requests" detail="Select the human approval scenario in Workflow Center to create a high-risk request." link="/workflows" />}
    </>}
  </>;
}
