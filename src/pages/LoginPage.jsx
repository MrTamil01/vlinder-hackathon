import { useState } from 'react';
import { toast } from 'sonner';
import { ArrowRight, BadgeCheck, LockKeyhole, ShieldCheck } from 'lucide-react';
import { Button } from '@/components/ui/button.jsx';
import { Input } from '@/components/ui/input.jsx';

export default function LoginPage({ onSignIn }) {
  const [email, setEmail] = useState('admin@trustgrid.local');
  const [password, setPassword] = useState('TrustGridDemo!2026');
  const [loading, setLoading] = useState(false);
  async function submit(event) {
    event.preventDefault(); setLoading(true);
    try { await onSignIn({ email, password }); }
    catch (error) { toast.error(error.message || 'Sign-in failed.'); }
    finally { setLoading(false); }
  }
  return (
    <div className="grid min-h-screen bg-white lg:grid-cols-[1fr_1fr]">
      <div className="relative hidden flex-col justify-between overflow-hidden bg-rail p-12 text-white lg:flex">
        <div className="absolute -right-40 -top-32 h-[480px] w-[480px] rounded-full border border-white/[.07]" />
        <div className="absolute -right-20 -top-12 h-[360px] w-[360px] rounded-full border border-white/[.08]" />
        <div className="relative flex items-center gap-3"><div className="grid h-10 w-10 place-items-center rounded-xl bg-blue-600"><LockKeyhole className="h-5 w-5" /></div><span className="text-lg font-bold tracking-wide">TrustGrid</span></div>
        <div className="relative max-w-lg">
          <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-blue-400/20 bg-blue-500/10 px-3 py-1.5 text-[11px] font-semibold text-blue-200"><ShieldCheck className="h-3.5 w-3.5" /> GOVERNED MULTI-AGENT PLATFORM</div>
          <h1 className="text-4xl font-semibold leading-[1.15] tracking-tight">Make autonomous work accountable.</h1>
          <p className="mt-5 max-w-md text-[15px] leading-7 text-slate-300">Coordinate specialist agents with scoped identities, an authorization checkpoint, human approval, and an execution record you can verify.</p>
          <div className="mt-9 grid grid-cols-2 gap-3">
            {[['Agent Badges', 'Separate identities and grants'], ['Checkpoint', 'Centralized allow or deny'], ['Shield', 'Untrusted input isolation'], ['Black Box', 'Tamper-evident history']].map(([name, detail]) => <div key={name} className="rounded-xl border border-white/10 bg-white/[.04] p-3.5"><div className="text-xs font-semibold">{name}</div><div className="mt-1 text-[10px] text-slate-400">{detail}</div></div>)}
          </div>
        </div>
        <div className="relative flex items-center gap-2 text-[11px] text-slate-400"><BadgeCheck className="h-4 w-4 text-emerald-400" /> Deterministic local demo · synthetic records only</div>
      </div>
      <div className="flex items-center justify-center px-6 py-12">
        <div className="w-full max-w-[390px]">
          <div className="mb-8 flex items-center gap-3 lg:hidden"><div className="grid h-9 w-9 place-items-center rounded-xl bg-rail text-white"><LockKeyhole className="h-4 w-4" /></div><span className="font-bold">TrustGrid</span></div>
          <div className="mb-8"><div className="text-2xl font-semibold tracking-tight text-slate-900">Sign in to TrustGrid</div><div className="mt-2 text-sm text-slate-500">Use your organization account to continue.</div></div>
          <form onSubmit={submit} className="space-y-5">
            <label className="block space-y-1.5"><span className="text-xs font-semibold text-slate-700">Email address</span><Input type="email" autoComplete="username" value={email} onChange={e => setEmail(e.target.value)} required /></label>
            <label className="block space-y-1.5"><span className="text-xs font-semibold text-slate-700">Password</span><Input type="password" autoComplete="current-password" value={password} onChange={e => setPassword(e.target.value)} required minLength={8} /></label>
            <Button type="submit" disabled={loading} className="w-full">{loading ? 'Signing in…' : 'Sign in'}{!loading && <ArrowRight className="h-4 w-4" />}</Button>
          </form>
          <div className="mt-6 rounded-xl border border-blue-100 bg-blue-50/70 p-4 text-xs leading-5 text-blue-900"><div className="font-semibold">Local demo account</div><div className="mt-1 text-blue-800">admin@trustgrid.local · password from <code className="rounded bg-white px-1">TRUSTGRID_ADMIN_PASSWORD</code> in `.env`</div><div className="mt-2 text-[10px] text-blue-700">Analyst: analyst@trustgrid.local / AnalystDemo!2026</div></div>
          <p className="mt-8 text-center text-[11px] leading-5 text-slate-400">Sessions are server-managed. Uploaded documents are untrusted input and are screened before agent use.</p>
        </div>
      </div>
    </div>
  );
}
