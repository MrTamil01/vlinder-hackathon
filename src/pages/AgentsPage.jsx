import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Activity, Bot, Check, Fingerprint, Plus, Shield, ShieldCheck, UserRound } from 'lucide-react';
import { api } from '@/lib/api.js';
import { Button } from '@/components/ui/button.jsx';
import { Badge } from '@/components/ui/badge.jsx';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card.jsx';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog.jsx';
import { Input, Textarea } from '@/components/ui/input.jsx';
import { EmptyState, ErrorState, LoadingState, PageHeader, StateBadge } from '@/components/common.jsx';

const grantOptions = [
  ['documents', 'read', 'Read screened documents'], ['documents', 'scan', 'Scan untrusted documents'],
  ['evidence', 'verify', 'Verify claims against evidence'], ['tool-responses', 'validate', 'Validate tool responses'],
  ['policies', 'evaluate', 'Evaluate compliance policy'], ['memory', 'read', 'Read authorized scoped memory'],
  ['sandbox-actions', 'prepare', 'Prepare sandbox action'], ['sandbox-actions', 'execute', 'Execute sandbox action'],
];

export default function AgentsPage({ user }) {
  const [agents, setAgents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState({ name: '', description: '', version: '1.0.0', grants: ['documents:read'] });
  const admin = user.role === 'admin';
  async function load() {
    setLoading(true); setError('');
    try { setAgents((await api('/agents')).items || []); } catch (e) { setError(e.message); } finally { setLoading(false); }
  }
  useEffect(() => { load(); }, []);

  async function toggle(agent) {
    try {
      await api(`/agents/${agent.id}/status`, { method: 'POST', body: JSON.stringify({ status: agent.status === 'enabled' ? 'disabled' : 'enabled' }) });
      toast.success(`${agent.name} ${agent.status === 'enabled' ? 'disabled' : 'enabled'}.`); load();
    } catch (e) { toast.error(e.message); }
  }
  async function create(event) {
    event.preventDefault();
    if (!form.grants.length) { toast.error('Select at least one least-privilege grant.'); return; }
    setBusy(true);
    try {
      const grants = form.grants.map(value => { const [resource, action] = value.split(':'); return { resource, action }; });
      await api('/agents/register', { method: 'POST', body: JSON.stringify({
        name: form.name, description: form.description, version: form.version,
        capabilities: grants.map(grant => `${grant.resource}.${grant.action}`), grants,
      }) });
      toast.success('Agent identity registered.'); setOpen(false); setForm({ name: '', description: '', version: '1.0.0', grants: ['documents:read'] }); load();
    } catch (e) { toast.error(e.message); } finally { setBusy(false); }
  }
  function toggleGrant(value) {
    setForm(current => ({ ...current, grants: current.grants.includes(value) ? current.grants.filter(g => g !== value) : [...current.grants, value] }));
  }

  return <>
    <PageHeader eyebrow="Identity registry" title="Agent directory" description="Every agent has a distinct badge, an owner, a version, and an explicit set of permitted capabilities."
      action={admin && <Dialog open={open} onOpenChange={setOpen}><DialogTrigger asChild><Button><Plus className="h-4 w-4" /> Register agent</Button></DialogTrigger><DialogContent><DialogHeader><DialogTitle>Register agent identity</DialogTitle><DialogDescription>Create a unique badge and choose the smallest useful grant set.</DialogDescription></DialogHeader><form onSubmit={create} className="space-y-4">
        <label className="block space-y-1.5"><span className="text-xs font-semibold text-slate-700">Agent name</span><Input value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} maxLength={140} required /></label>
        <label className="block space-y-1.5"><span className="text-xs font-semibold text-slate-700">Description</span><Textarea value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} maxLength={700} required /></label>
        <label className="block space-y-1.5"><span className="text-xs font-semibold text-slate-700">Version</span><Input value={form.version} onChange={e => setForm({ ...form, version: e.target.value })} pattern="[0-9]+\.[0-9]+\.[0-9]+" required /></label>
        <div><div className="mb-2 text-xs font-semibold text-slate-700">Permission grants</div><div className="grid gap-2 rounded-lg border border-slate-200 p-3 sm:grid-cols-2">{grantOptions.map(([resource, action, description]) => { const value = `${resource}:${action}`; const checked = form.grants.includes(value); return <label key={value} className={`flex cursor-pointer items-start gap-2 rounded-md p-2 text-xs ${checked ? 'bg-blue-50' : 'hover:bg-slate-50'}`}><input type="checkbox" checked={checked} onChange={() => toggleGrant(value)} className="mt-0.5 accent-blue-600" /><span><span className="block font-medium text-slate-700">{description}</span><span className="mt-0.5 block font-mono text-[10px] text-slate-400">{value}</span></span></label>; })}</div></div>
        <div className="flex justify-end gap-2 pt-2"><Button type="button" variant="secondary" onClick={() => setOpen(false)}>Cancel</Button><Button type="submit" disabled={busy}>{busy ? 'Registering…' : 'Create identity'}</Button></div>
      </form></DialogContent></Dialog>} />
    <div className="mb-5 grid gap-4 sm:grid-cols-3">
      <InfoCard icon={Fingerprint} title="Unique agent badges" text="Separate identity for every registered agent." />
      <InfoCard icon={Shield} title="Least privilege" text="Exact resource and action grants are checked centrally." />
      <InfoCard icon={Activity} title="Directory discovery" text="Orchestrator selects enabled specialists from this registry." />
    </div>
    {error && <div className="mb-5"><ErrorState message={error} retry={load} /></div>}
    {loading ? <LoadingState label="Loading agent registry" /> : agents.length === 0 ? <EmptyState icon={Bot} title="No agents registered" detail="Create an agent identity to make it discoverable to the Orchestrator." /> :
      <div className="grid gap-4 xl:grid-cols-2">{agents.map(agent => <AgentCard key={agent.id} agent={agent} admin={admin} onToggle={() => toggle(agent)} />)}</div>}
    <div className="mt-5 flex items-start gap-2 rounded-lg border border-blue-100 bg-blue-50/70 p-3.5 text-xs leading-5 text-blue-900"><ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" /><span>Agent capabilities are metadata, not authorization. Each invocation still passes through the Spring Checkpoint, which verifies the stored grant and current agent status.</span></div>
  </>;
}

function AgentCard({ agent, admin, onToggle }) {
  return <Card className="overflow-hidden"><CardHeader className="flex-row items-start justify-between gap-3 pb-4"><div className="flex min-w-0 items-start gap-3"><div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-slate-100 text-slate-700"><Bot className="h-5 w-5" /></div><div className="min-w-0"><CardTitle className="truncate">{agent.name}</CardTitle><p className="mt-1 text-xs leading-5 text-slate-500">{agent.description}</p></div></div><StateBadge status={agent.status} /></CardHeader><CardContent>
    <div className="mb-4 grid grid-cols-2 gap-2 rounded-lg bg-slate-50 p-3"><KeyValue label="Agent ID" value={agent.id} mono /><KeyValue label="Version" value={`v${agent.version}`} /><KeyValue label="Owner ID" value={agent.ownerId} mono /><KeyValue label="Runtime" value={agent.isDemo ? 'Deterministic demo' : 'Registered agent'} /></div>
    <div className="mb-2 flex items-center justify-between"><div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">Granted permissions</div><Badge variant="outline">{agent.permissions?.length || 0} grants</Badge></div>
    <div className="flex flex-wrap gap-1.5">{agent.permissions?.length ? agent.permissions.map((grant) => <span key={`${grant.resource}:${grant.action}`} className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-1 font-mono text-[10px] text-slate-600"><Check className="h-3 w-3 text-emerald-600" />{grant.resource}:{grant.action}</span>) : <span className="text-xs text-slate-400">No tool or data grants</span>}</div>
    <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3"><div className="flex items-center gap-1.5 text-[10px] text-slate-400"><UserRound className="h-3 w-3" /> Organization scoped</div>{admin && <Button size="sm" variant={agent.status === 'enabled' ? 'secondary' : 'default'} onClick={onToggle}>{agent.status === 'enabled' ? 'Disable agent' : 'Enable agent'}</Button>}</div>
  </CardContent></Card>;
}

function InfoCard({ icon: Icon, title, text }) { return <Card><CardContent className="flex items-start gap-3 p-4"><span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-blue-50 text-blue-700"><Icon className="h-4 w-4" /></span><div><div className="text-xs font-semibold text-slate-800">{title}</div><div className="mt-1 text-[11px] leading-4 text-slate-500">{text}</div></div></CardContent></Card>; }
function KeyValue({ label, value, mono = false }) { return <div className="min-w-0"><div className="text-[9px] font-bold uppercase tracking-wide text-slate-400">{label}</div><div className={`mt-1 truncate text-[10px] text-slate-600 ${mono ? 'font-mono' : 'font-medium'}`}>{value || '—'}</div></div>; }
