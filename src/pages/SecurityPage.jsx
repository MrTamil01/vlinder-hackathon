import { useEffect, useState } from 'react';
import { Activity, Fingerprint, RefreshCw, ShieldAlert, ShieldCheck } from 'lucide-react';
import { api } from '@/lib/api.js';
import { Button } from '@/components/ui/button.jsx';
import { Badge } from '@/components/ui/badge.jsx';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card.jsx';
import { EmptyState, ErrorState, formatDate, LoadingState, PageHeader, StateBadge } from '@/components/common.jsx';

export default function SecurityPage() {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  async function load() {
    try { setData(await api('/security')); setError(''); }
    catch (e) { setError(e.message); }
    finally { setLoading(false); }
  }
  useEffect(() => { load(); }, []);
  return <>
    <PageHeader eyebrow="Shield + Checkpoint" title="Security center" description="Inspect detected untrusted content, blocked calls, and persisted security events. Pattern detection is layered and cannot identify every attack." action={<Button variant="secondary" size="sm" onClick={load}><RefreshCw className="h-3.5 w-3.5" /> Refresh</Button>} />
    {error && <div className="mb-5"><ErrorState message={error} retry={load} /></div>}
    {loading && !data ? <LoadingState /> : <>
      <div className="mb-5 grid gap-4 sm:grid-cols-3">
        <Metric icon={ShieldAlert} label="Security incidents" value={data?.incidents?.length ?? 0} tone="amber" />
        <Metric icon={Fingerprint} label="Blocked calls" value={data?.denialCount ?? 0} tone="red" />
        <Metric icon={ShieldCheck} label="Shield events" value={data?.promptInjectionFindings ?? 0} tone="blue" />
      </div>
      <div className="mb-5 rounded-xl border border-amber-200 bg-amber-50/70 p-4 text-xs leading-5 text-amber-900">{data?.note || 'All uploaded files are treated as untrusted and screened before agent use.'}</div>
      <div className="grid gap-5 xl:grid-cols-2">
        <Card><CardHeader><CardTitle>Shield event history</CardTitle><p className="mt-1 text-xs text-slate-500">Evidence is stored as a hash and a concise resolution record.</p></CardHeader><CardContent className="space-y-2">
          {data?.incidents?.length ? data.incidents.map((item) => <div key={item.id} className="rounded-lg border border-slate-100 p-3"><div className="flex flex-wrap items-center justify-between gap-2"><div className="text-xs font-semibold capitalize text-slate-800">{item.category.replaceAll('_', ' ')}</div><StateBadge status={item.severity} /></div><p className="mt-2 text-xs leading-5 text-slate-600">{item.summary}</p><div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[10px] text-slate-400"><span>{item.taskId ? `Task ${item.taskId}` : 'Platform event'} · {formatDate(item.createdAt)}</span><span className="font-mono">SHA-256 {item.evidenceHash?.slice(0, 16)}…</span></div><div className="mt-2 border-t border-slate-100 pt-2 text-[10px] text-slate-500">Resolution: {item.resolution}</div></div>) : <EmptyState icon={ShieldCheck} title="No Shield events recorded" detail="Run the prompt injection scenario from Workflow Center to inspect a synthetic event." link="/workflows" />}
        </CardContent></Card>
        <Card><CardHeader><CardTitle>Checkpoint denials</CardTitle><p className="mt-1 text-xs text-slate-500">Denied actions are stopped before the sandbox tool is invoked.</p></CardHeader><CardContent className="space-y-2">
          {data?.blockedCalls?.length ? data.blockedCalls.map((item) => <div key={item.id} className="rounded-lg border border-red-100 bg-red-50/40 p-3"><div className="flex items-center justify-between gap-2"><span className="text-xs font-semibold text-red-900">{item.resource} · {item.action}</span><Badge variant="danger">DENY</Badge></div><div className="mt-2 text-xs leading-5 text-slate-600">{item.rationale}</div><div className="mt-2 flex justify-between gap-2 text-[10px] text-slate-400"><span>{item.agentId || item.userId || 'System'} · {item.policyId}</span><span>{formatDate(item.createdAt)}</span></div></div>) : <EmptyState icon={Activity} title="No denied calls yet" detail="The unauthorized action scenario demonstrates a default-deny checkpoint decision." link="/workflows" />}
        </CardContent></Card>
      </div>
    </>}
  </>;
}

function Metric({ icon: Icon, label, value, tone }) {
  const tones = { amber: 'bg-amber-50 text-amber-700', red: 'bg-red-50 text-red-700', blue: 'bg-blue-50 text-blue-700' };
  return <Card><CardContent className="flex items-center justify-between p-4"><div><div className="text-xs text-slate-500">{label}</div><div className="mt-1 text-2xl font-semibold text-slate-900">{value}</div></div><span className={`grid h-10 w-10 place-items-center rounded-xl ${tones[tone]}`}><Icon className="h-5 w-5" /></span></CardContent></Card>;
}
