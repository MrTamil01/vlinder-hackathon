import { AlertTriangle, ArrowRight, Check, Clock3, LoaderCircle } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Badge } from '@/components/ui/badge.jsx';

export function PageHeader({ eyebrow, title, description, action }) {
  return <div className="mb-6 flex flex-wrap items-end justify-between gap-4"><div><div className="mb-1.5 text-[10px] font-bold uppercase tracking-[.14em] text-blue-600">{eyebrow}</div><h1 className="text-[25px] font-semibold tracking-tight text-ink">{title}</h1>{description && <p className="mt-1.5 max-w-3xl text-[13px] leading-5 text-slate-500">{description}</p>}</div>{action}</div>;
}

export function SectionTitle({ title, detail, action }) {
  return <div className="mb-4 flex items-center justify-between gap-3"><div><h2 className="text-sm font-semibold text-slate-800">{title}</h2>{detail && <p className="mt-0.5 text-xs text-slate-500">{detail}</p>}</div>{action}</div>;
}

export function LoadingState({ label = 'Loading records' }) {
  return <div className="flex min-h-40 items-center justify-center gap-2 text-xs font-medium text-slate-500"><LoaderCircle className="h-4 w-4 animate-spin text-blue-600" />{label}</div>;
}

export function ErrorState({ message = 'Could not load this information.', retry }) {
  return <div className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800"><AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" /><div className="flex-1"><div className="font-semibold">Something needs attention</div><div className="mt-1 text-xs leading-5">{message}</div>{retry && <button onClick={retry} className="mt-2 text-xs font-semibold underline underline-offset-2">Try again</button>}</div></div>;
}

export function EmptyState({ icon: Icon = Clock3, title, detail, link, action }) {
  return <div className="flex min-h-48 flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-slate-50/60 px-6 text-center"><span className="mb-3 grid h-10 w-10 place-items-center rounded-full bg-white text-slate-500 shadow-sm"><Icon className="h-4 w-4" /></span><div className="text-sm font-semibold text-slate-800">{title}</div><div className="mt-1 max-w-sm text-xs leading-5 text-slate-500">{detail}</div>{action || (link && <Link to={link} className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-blue-700">Open workflow center <ArrowRight className="h-3 w-3" /></Link>)}</div>;
}

export function StateBadge({ status }) {
  const value = String(status || 'unknown').toLowerCase();
  const variant = ['completed', 'enabled', 'approved', 'succeeded', 'allowed', 'verified', 'recorded'].includes(value) ? 'success'
    : ['running', 'pending', 'waiting_approval', 'paused', 'approval_required', 'medium'].includes(value) ? 'warning'
      : ['failed', 'disabled', 'rejected', 'denied', 'deny', 'high'].includes(value) ? 'danger' : 'neutral';
  const label = value.replaceAll('_', ' ');
  return <Badge variant={variant} className="capitalize">{['completed','enabled','approved','succeeded','allowed','verified'].includes(value) && <Check className="h-3 w-3" />}{label}</Badge>;
}

export function RiskBadge({ risk }) { return <StateBadge status={risk || 'low'} />; }

export function formatDate(value, withTime = true) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return new Intl.DateTimeFormat(undefined, withTime ? { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' } : { month: 'short', day: 'numeric', year: 'numeric' }).format(date);
}

export function MiniBar({ value = 0, max = 100, tone = 'blue' }) {
  const pct = Math.max(2, Math.min(100, Math.round((Number(value) / Math.max(1, Number(max))) * 100)));
  const colors = { blue: 'bg-blue-600', green: 'bg-emerald-500', amber: 'bg-amber-500', red: 'bg-red-500' };
  return <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100"><div className={`h-full rounded-full transition-[width] ${colors[tone] || colors.blue}`} style={{ width: `${pct}%` }} /></div>;
}
