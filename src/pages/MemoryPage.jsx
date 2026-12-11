import { useEffect, useState } from 'react';
import { Archive, LockKeyhole, Plus, RefreshCw, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { api } from '@/lib/api.js';
import { Button } from '@/components/ui/button.jsx';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card.jsx';
import { Input, Select, Textarea } from '@/components/ui/input.jsx';
import { EmptyState, ErrorState, formatDate, LoadingState, PageHeader, StateBadge } from '@/components/common.jsx';

export default function MemoryPage({ user }) {
  const [items, setItems] = useState([]);
  const [scope, setScope] = useState('user');
  const [content, setContent] = useState('');
  const [sourceTaskId, setSourceTaskId] = useState('');
  const [tasks, setTasks] = useState([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  async function load() {
    try {
      const [memory, taskRows] = await Promise.all([api('/memory'), api('/tasks')]);
      setItems(memory.items || []); setTasks(taskRows.items || []); setError('');
    } catch (e) { setError(e.message); }
    finally { setLoading(false); }
  }
  useEffect(() => { load(); }, []);
  async function create(event) {
    event.preventDefault(); setSaving(true);
    try {
      await api('/memory', { method: 'POST', body: JSON.stringify({ scope, content, sourceTaskId: sourceTaskId || null }) });
      setContent(''); setSourceTaskId(''); toast.success('Scoped memory saved.'); await load();
    } catch (e) { toast.error(e.message); }
    finally { setSaving(false); }
  }
  async function remove(item) {
    if (!window.confirm('Delete this memory record? This cannot be undone.')) return;
    try { await api(`/memory/${encodeURIComponent(item.id)}`, { method: 'DELETE' }); toast.success('Memory record deleted.'); await load(); }
    catch (e) { toast.error(e.message); }
  }
  return <>
    <PageHeader eyebrow="Scoped context" title="Memory center" description="Inspect user, team, and organization memory within your authorized scope. Workflow summaries are stored as user-scoped records." action={<Button variant="secondary" size="sm" onClick={load}><RefreshCw className="h-3.5 w-3.5" /> Refresh</Button>} />
    {error && <div className="mb-5"><ErrorState message={error} retry={load} /></div>}
    {user?.role === 'admin' && <Card className="mb-5"><CardHeader><CardTitle>Add memory record</CardTitle><p className="mt-1 text-xs text-slate-500">Team and organization records are available to administrators. User records remain private to their owner.</p></CardHeader><CardContent><form onSubmit={create} className="grid gap-3 md:grid-cols-[170px_1fr]"><label className="space-y-1.5"><span className="text-xs font-semibold text-slate-700">Scope</span><Select value={scope} onChange={(e) => setScope(e.target.value)}><option value="user">User</option><option value="team">Team</option><option value="organization">Organization</option></Select></label><label className="space-y-1.5"><span className="text-xs font-semibold text-slate-700">Source workflow <span className="font-normal text-slate-400">(optional)</span></span><Select value={sourceTaskId} onChange={(e) => setSourceTaskId(e.target.value)}><option value="">No linked task</option>{tasks.map((task) => <option key={task.id} value={task.id}>{task.title}</option>)}</Select></label><label className="space-y-1.5 md:col-span-2"><span className="text-xs font-semibold text-slate-700">Memory content</span><Textarea value={content} onChange={(e) => setContent(e.target.value)} maxLength={2000} required placeholder="Store a concise, non-sensitive policy fact…" className="min-h-20" /></label><div className="md:col-span-2"><Button type="submit" disabled={saving || !content.trim()}><Plus className="h-4 w-4" /> Save scoped memory</Button></div></form></CardContent></Card>}
    <Card><CardHeader><CardTitle>Authorized records</CardTitle><p className="mt-1 text-xs text-slate-500">{items.length} records visible in your current scope.</p></CardHeader><CardContent className="space-y-3">
      {loading ? <LoadingState /> : items.length ? items.map((item) => <div key={item.id} className="rounded-lg border border-slate-100 p-4"><div className="flex flex-wrap items-center justify-between gap-2"><div className="flex items-center gap-2"><span className="grid h-8 w-8 place-items-center rounded-lg bg-blue-50 text-blue-700"><Archive className="h-4 w-4" /></span><StateBadge status={item.scope} /></div>{user?.role === 'admin' && <Button variant="ghost" size="sm" onClick={() => remove(item)} aria-label="Delete memory record"><Trash2 className="h-3.5 w-3.5 text-red-600" /> Delete</Button>}</div><p className="mt-3 whitespace-pre-wrap text-xs leading-5 text-slate-700">{item.content}</p><div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-slate-100 pt-2 text-[10px] text-slate-400"><span>{formatDate(item.createdAt)}</span>{item.ownerId && <span>Owner {item.ownerId}</span>}{item.teamId && <span>Team {item.teamId}</span>}{item.sourceTaskId && <span>Source {item.sourceTaskId}</span>}</div></div>) : <EmptyState icon={LockKeyhole} title="No scoped memory records" detail="Completed workflows create user-scoped summaries. Administrators can add team or organization policy context." />}
    </CardContent></Card>
  </>;
}
