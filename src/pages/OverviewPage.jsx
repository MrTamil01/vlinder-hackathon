import { useEffect, useState } from 'react';
import { Activity, ArrowRight, Bot, CheckCircle2, Clock3, ShieldAlert, Workflow } from 'lucide-react';
import { Link } from 'react-router-dom';
import { api } from '@/lib/api.js';
import { Button } from '@/components/ui/button.jsx';
import { Badge } from '@/components/ui/badge.jsx';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card.jsx';
import { EmptyState, ErrorState, formatDate, LoadingState, PageHeader, RiskBadge, StateBadge } from '@/components/common.jsx';

export default function OverviewPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  async function load() {
    setLoading(true); setError('');
    try { setData(await api('/overview')); } catch (e) { setError(e.message); } finally { setLoading(false); }
  }
  useEffect(() => { load(); }, []);
  const metrics = data?.metrics || {};
  const cards = [
    { label: 'Registered agents', value: metrics.agents, meta: `${metrics.enabledAgents ?? 0} enabled`, icon: Bot, tone: 'blue' },
    { label: 'Running workflows', value: metrics.runningWorkflows, meta: `${metrics.completedWorkflows ?? 0} completed`, icon: Workflow, tone: 'green' },
    { label: 'Pending approvals', value: metrics.pendingApprovals, meta: 'Human review required', icon: Clock3, tone: 'amber' },
    { label: 'Security incidents', value: metrics.securityIncidents, meta: `${metrics.blockedActions ?? 0} calls denied`, icon: ShieldAlert, tone: 'red' },
  ];
  return <>
    <PageHeader eyebrow="TrustGrid / Operations" title="Overview" description="Live view of governed agent execution, authorization decisions, and organization controls."
      action={<Button asChild><Link to="/workflows">New workflow <ArrowRight className="h-4 w-4" /></Link></Button>} />
    {error && <div className="mb-5"><ErrorState message={error} retry={load} /></div>}
    {loading && !data ? <LoadingState /> : <>
      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map(({ label, value, meta, icon: Icon, tone }) => <MetricCard key={label} label={label} value={value ?? '—'} meta={meta} icon={Icon} tone={tone} />)}
      </div>
      <div className="grid gap-5 xl:grid-cols-[1.55fr_1fr]">
        <Card>
          <CardHeader className="flex-row items-center justify-between"><div><CardTitle>Recent executions</CardTitle><p className="mt-1 text-xs text-slate-500">Persisted tasks across the organization.</p></div><Button variant="ghost" size="sm" asChild><Link to="/workflows">View all <ArrowRight className="h-3.5 w-3.5" /></Link></Button></CardHeader>
          <CardContent className="px-0 pb-0">
            {data?.recentExecutions?.length ? <div className="overflow-x-auto"><table className="w-full min-w-[620px] text-left text-xs"><thead className="border-y border-slate-100 bg-slate-50/70 text-[10px] uppercase tracking-wide text-slate-500"><tr><th className="px-5 py-3 font-semibold">Workflow</th><th className="px-4 py-3 font-semibold">Status</th><th className="px-4 py-3 font-semibold">Risk</th><th className="px-4 py-3 font-semibold">Steps</th><th className="px-5 py-3 font-semibold">Started</th></tr></thead><tbody className="divide-y divide-slate-100">{data.recentExecutions.map((task) => <tr key={task.id} className="hover:bg-slate-50/70"><td className="px-5 py-3.5"><Link to={`/workflows?task=${task.id}`} className="font-semibold text-slate-800 hover:text-blue-700">{task.title}</Link><div className="mt-1 font-mono text-[10px] text-slate-400">{task.id.slice(0, 12)}</div></td><td className="px-4 py-3.5"><StateBadge status={task.status} /></td><td className="px-4 py-3.5"><RiskBadge risk={task.risk} /></td><td className="px-4 py-3.5 text-slate-600">{task.stepCount}</td><td className="px-5 py-3.5 text-slate-500">{formatDate(task.createdAt)}</td></tr>)}</tbody></table></div>
              : <div className="p-5"><EmptyState icon={Workflow} title="No workflows yet" detail="Create a policy review to see real background execution events here." link="/workflows" /></div>}
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex-row items-center justify-between"><div><CardTitle>Agent health</CardTitle><p className="mt-1 text-xs text-slate-500">Registered identities and execution status.</p></div><Badge variant="success"><Activity className="h-3 w-3" /> {metrics.enabledAgents ?? 0} active</Badge></CardHeader>
          <CardContent className="space-y-1 pb-3">
            {data?.agentHealth?.length ? data.agentHealth.map((agent) => <div key={agent.id} className="flex items-center gap-3 rounded-lg px-2 py-2.5 hover:bg-slate-50"><div className="grid h-8 w-8 place-items-center rounded-lg bg-slate-100 text-slate-600"><Bot className="h-4 w-4" /></div><div className="min-w-0 flex-1"><div className="truncate text-xs font-semibold text-slate-800">{agent.name}</div><div className="mt-0.5 text-[10px] text-slate-400">v{agent.version} · {agent.isDemo ? 'demo runtime' : 'registered'}</div></div><StateBadge status={agent.status} /></div>)
              : <EmptyState icon={Bot} title="Agent directory is empty" detail="Register an agent identity to begin orchestrating workflows." link="/agents" />}
          </CardContent>
        </Card>
      </div>
      <div className="mt-5 grid gap-5 xl:grid-cols-[1.15fr_.85fr]">
        <Card><CardHeader className="flex-row items-center justify-between"><div><CardTitle>Recent security events</CardTitle><p className="mt-1 text-xs text-slate-500">Shield findings and authorization blocks.</p></div><Button variant="ghost" size="sm" asChild><Link to="/security">Security center <ArrowRight className="h-3.5 w-3.5" /></Link></Button></CardHeader>
          <CardContent className="space-y-3">{data?.recentSecurityEvents?.length ? data.recentSecurityEvents.map((event) => <div key={event.id} className="flex gap-3 rounded-lg border border-slate-100 p-3"><span className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-amber-50 text-amber-700"><ShieldAlert className="h-3.5 w-3.5" /></span><div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><span className="text-xs font-semibold text-slate-800">{event.category.replaceAll('_', ' ')}</span><StateBadge status={event.severity} /></div><div className="mt-1 text-xs leading-5 text-slate-500">{event.summary}</div><div className="mt-1.5 text-[10px] text-slate-400">{formatDate(event.createdAt)}</div></div></div>) : <div className="rounded-lg bg-slate-50 p-4 text-xs text-slate-500">No security incidents have been recorded.</div>}</CardContent>
        </Card>
        <Card><CardHeader><CardTitle>Audit integrity</CardTitle><p className="mt-1 text-xs text-slate-500">Organization audit chain status.</p></CardHeader><CardContent><div className="flex items-center gap-3"><div className={`grid h-10 w-10 place-items-center rounded-full ${data?.auditIntegrity?.valid ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'}`}><CheckCircle2 className="h-5 w-5" /></div><div><div className="text-sm font-semibold text-slate-800">{data?.auditIntegrity?.valid ? 'Chain verified' : 'Integrity issue detected'}</div><div className="mt-0.5 text-xs text-slate-500">{data?.auditIntegrity?.checked ?? 0} entries checked</div></div></div><div className="mt-5 rounded-lg border border-slate-100 bg-slate-50 p-3 text-[11px] leading-5 text-slate-500">Audit events include concise decisions and policy references. Replay runs in read-only simulation mode.</div><Button asChild variant="secondary" className="mt-4 w-full"><Link to="/audit">Open Black Box recorder <ArrowRight className="h-3.5 w-3.5" /></Link></Button></CardContent></Card>
      </div>
    </>}
  </>;
}

function MetricCard({ label, value, meta, icon: Icon, tone }) {
  const colors = { blue: 'bg-blue-50 text-blue-700', green: 'bg-emerald-50 text-emerald-700', amber: 'bg-amber-50 text-amber-700', red: 'bg-red-50 text-red-700' };
  return <Card><CardContent className="flex items-start justify-between p-5"><div><div className="text-xs font-medium text-slate-500">{label}</div><div className="mt-2 text-[28px] font-semibold leading-8 tracking-tight text-slate-900">{value}</div><div className="mt-2 text-[10px] text-slate-400">{meta}</div></div><span className={`grid h-10 w-10 place-items-center rounded-xl ${colors[tone]}`}><Icon className="h-[18px] w-[18px]" /></span></CardContent></Card>;
}
