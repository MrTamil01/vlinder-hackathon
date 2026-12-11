import { useEffect, useState } from 'react';
import { Building2, LockKeyhole, RefreshCw, ShieldCheck, UsersRound } from 'lucide-react';
import { toast } from 'sonner';
import { api } from '@/lib/api.js';
import { Button } from '@/components/ui/button.jsx';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card.jsx';
import { Select } from '@/components/ui/input.jsx';
import { EmptyState, ErrorState, PageHeader, StateBadge } from '@/components/common.jsx';

export default function SettingsPage({ user }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState('');
  async function load() {
    try { setData(await api('/settings')); setError(''); }
    catch (e) { setError(e.message); }
  }
  useEffect(() => { load(); }, []);
  async function updateRole(account, role) {
    if (role === account.role) return;
    setBusy(account.id);
    try { await api(`/settings/users/${encodeURIComponent(account.id)}/role`, { method: 'PATCH', body: JSON.stringify({ role }) }); toast.success('User role updated.'); await load(); }
    catch (e) { toast.error(e.message); await load(); }
    finally { setBusy(''); }
  }
  async function updateActive(account, active) {
    setBusy(account.id);
    try { await api(`/settings/users/${encodeURIComponent(account.id)}/active`, { method: 'PATCH', body: JSON.stringify({ active }) }); toast.success(active ? 'Account enabled.' : 'Account disabled.'); await load(); }
    catch (e) { toast.error(e.message); await load(); }
    finally { setBusy(''); }
  }
  return <>
    <PageHeader eyebrow="Organization controls" title="Settings" description="Manage seeded organization accounts and inspect the active security configuration." action={<Button variant="secondary" size="sm" onClick={load}><RefreshCw className="h-3.5 w-3.5" /> Refresh</Button>} />
    {error && <div className="mb-5"><ErrorState message={error} retry={load} /></div>}
    <div className="mb-5 grid gap-4 md:grid-cols-3"><Info icon={Building2} label="Organization" value="Northstar · synthetic demo" /><Info icon={ShieldCheck} label="Default checkpoint" value={data?.security?.defaultDecision || 'deny'} /><Info icon={LockKeyhole} label="Upload limit" value={data ? `${Math.round(data.security.uploadMaxBytes / 1024 / 1024)} MiB · UTF-8 text` : 'Loading'} /></div>
    <Card className="mb-5"><CardHeader><CardTitle>Organization users</CardTitle><p className="mt-1 text-xs text-slate-500">Role changes are audited. The final active administrator and your current administrator account are protected.</p></CardHeader><CardContent>
      {data?.users?.length ? <div className="overflow-x-auto"><table className="w-full min-w-[660px] text-left"><thead><tr className="border-b border-slate-100 text-[10px] uppercase tracking-wide text-slate-400"><th className="px-3 py-2">Account</th><th className="px-3 py-2">Team</th><th className="px-3 py-2">Role</th><th className="px-3 py-2">Status</th><th className="px-3 py-2">Access</th></tr></thead><tbody>{data.users.map((account) => <tr key={account.id} className="border-b border-slate-50"><td className="px-3 py-3"><div className="text-xs font-semibold text-slate-800">{account.name}{account.id === user.id && <span className="ml-2 text-[9px] font-medium text-blue-600">YOU</span>}</div><div className="mt-0.5 text-[10px] text-slate-500">{account.email}</div></td><td className="px-3 py-3 font-mono text-[10px] text-slate-500">{account.teamId || '—'}</td><td className="px-3 py-3"><Select className="h-8 w-28 text-xs" value={account.role} disabled={busy === account.id || account.id === user.id} onChange={(e) => updateRole(account, e.target.value)}><option value="admin">Admin</option><option value="analyst">Analyst</option><option value="viewer">Viewer</option></Select></td><td className="px-3 py-3"><StateBadge status={account.active ? 'enabled' : 'disabled'} /></td><td className="px-3 py-3"><Button size="sm" variant={account.active ? 'outline' : 'secondary'} disabled={busy === account.id || account.id === user.id} onClick={() => updateActive(account, !account.active)}>{account.active ? 'Disable' : 'Enable'}</Button></td></tr>)}</tbody></table></div> : <EmptyState icon={UsersRound} title="No organization accounts" detail="Seeded demo users appear here after backend startup." />}
    </CardContent></Card>
    <div className="grid gap-5 lg:grid-cols-2"><Card><CardHeader><CardTitle>Workflows</CardTitle><p className="mt-1 text-xs text-slate-500">Registered workflow definitions.</p></CardHeader><CardContent className="space-y-2">{data?.workflows?.map((item) => <div key={item.id} className="rounded-lg border border-slate-100 p-3"><div className="flex items-center justify-between gap-2"><span className="text-xs font-semibold">{item.name}</span><StateBadge status={item.isDemo ? 'demo' : 'registered'} /></div><p className="mt-1 text-[10px] leading-4 text-slate-500">{item.description}</p></div>)}</CardContent></Card><Card><CardHeader><CardTitle>Tool registry</CardTitle><p className="mt-1 text-xs text-slate-500">Demo tools write only to the local synthetic-action table.</p></CardHeader><CardContent className="space-y-2">{data?.tools?.map((item) => <div key={item.id} className="rounded-lg border border-slate-100 p-3"><div className="flex items-center justify-between gap-2"><span className="text-xs font-semibold">{item.name}</span><StateBadge status={item.enabled ? 'enabled' : 'disabled'} /></div><div className="mt-1 flex items-center justify-between text-[10px] text-slate-500"><span>{item.description}</span><StateBadge status={item.risk} /></div></div>)}</CardContent></Card></div>
  </>;
}

function Info({ icon: Icon, label, value }) { return <Card><CardContent className="flex items-center gap-3 p-4"><span className="grid h-10 w-10 place-items-center rounded-xl bg-slate-100 text-slate-600"><Icon className="h-5 w-5" /></span><div className="min-w-0"><div className="text-[10px] text-slate-500">{label}</div><div className="mt-1 truncate text-xs font-semibold capitalize text-slate-800">{value}</div></div></CardContent></Card>; }
