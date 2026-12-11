import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { Activity, Archive, BadgeCheck, Bot, Boxes, ChevronDown, CircleHelp, ClipboardCheck, FileClock, LayoutDashboard, LockKeyhole, LogOut, ShieldAlert, UsersRound } from 'lucide-react';
import { Button } from '@/components/ui/button.jsx';

const navigation = [
  { section: 'Workspace', links: [
    { to: '/', label: 'Overview', icon: LayoutDashboard },
    { to: '/agents', label: 'Agent directory', icon: Bot },
    { to: '/workflows', label: 'Workflow center', icon: Boxes },
  ] },
  { section: 'Governance', links: [
    { to: '/security', label: 'Security center', icon: ShieldAlert },
    { to: '/approvals', label: 'Approval center', icon: ClipboardCheck },
    { to: '/audit', label: 'Audit recorder', icon: FileClock },
    { to: '/memory', label: 'Memory center', icon: Archive },
  ] },
  { section: 'Administration', links: [
    { to: '/settings', label: 'Settings', icon: UsersRound },
  ] },
];

const titles = {
  '/': ['Overview', 'Operations overview'],
  '/agents': ['Agent directory', 'Identity registry'],
  '/workflows': ['Workflow center', 'Background execution'],
  '/security': ['Security center', 'Shield and Checkpoint'],
  '/approvals': ['Approval center', 'Human review queue'],
  '/audit': ['Audit recorder', 'Black Box history'],
  '/memory': ['Memory center', 'Scoped organizational memory'],
  '/settings': ['Settings', 'Organization controls'],
};

export default function AppLayout({ user, onSignOut }) {
  const { pathname } = useLocation();
  const title = titles[pathname] || titles['/'];
  const isAdmin = user.role === 'admin';
  return (
    <div className="flex min-h-screen bg-canvas">
      <aside className="app-sidebar sticky top-0 flex h-screen w-[250px] shrink-0 flex-col bg-rail px-3 text-white transition-[width]">
        <div className="sidebar-brand flex h-[72px] items-center gap-3 border-b border-white/10 px-3">
          <div className="grid h-9 w-9 place-items-center rounded-xl bg-blue-500 text-white shadow-sm"><LockKeyhole className="h-[18px] w-[18px]" /></div>
          <div className="brand-copy min-w-0"><div className="text-[15px] font-bold tracking-wide">TrustGrid</div><div className="text-[10px] font-semibold uppercase tracking-[.16em] text-slate-400">Governed AI</div></div>
        </div>
        <div className="scrollbar-thin flex-1 overflow-y-auto py-5">
          {navigation.map((group) => (
            <div className="mb-6" key={group.section}>
              <div className="nav-section mb-2 px-3 text-[10px] font-bold uppercase tracking-[.14em] text-slate-500">{group.section}</div>
              <div className="space-y-1">
                {group.links.filter((link) => (link.to !== '/audit' || isAdmin)).map(({ to, label, icon: Icon }) => {
                  const disabled = !isAdmin && label === 'Settings';
                  return <NavLink key={to} to={to} end={to === '/'} title={label}
                    className={({ isActive }) => `nav-link flex h-10 items-center gap-3 rounded-lg px-3 text-[13px] font-medium transition-colors ${isActive ? 'bg-blue-600 text-white shadow-sm' : 'text-slate-300 hover:bg-white/[.07] hover:text-white'} ${disabled ? 'pointer-events-none opacity-40' : ''}`}>
                    <Icon className="h-[17px] w-[17px] shrink-0" /><span className="nav-label">{label}</span>
                  </NavLink>;
                })}
              </div>
            </div>
          ))}
        </div>
        <div className="border-t border-white/10 py-4">
          <div className="mx-2 mb-4 rounded-lg border border-emerald-500/20 bg-emerald-500/[.08] p-3">
            <div className="flex items-center gap-2 text-[11px] font-semibold text-emerald-300"><span className="h-1.5 w-1.5 rounded-full bg-emerald-400" /> All controls active</div>
            <div className="sidebar-foot-copy mt-1 text-[10px] leading-4 text-slate-400">Demo runtime · local sandbox only</div>
          </div>
          <div className="flex items-center gap-2 rounded-lg px-2 py-2 hover:bg-white/[.05]">
            <div className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-slate-700 text-[11px] font-bold text-slate-100">{initials(user.name)}</div>
            <div className="brand-copy min-w-0 flex-1"><div className="truncate text-xs font-semibold text-white">{user.name}</div><div className="truncate text-[10px] capitalize text-slate-400">{user.role} · Northstar</div></div>
            <Button variant="ghost" size="icon" onClick={onSignOut} className="brand-copy h-8 w-8 text-slate-400 hover:bg-white/10 hover:text-white" aria-label="Sign out"><LogOut className="h-4 w-4" /></Button>
          </div>
        </div>
      </aside>
      <div className="app-main flex min-h-screen min-w-0 flex-1 flex-col">
        <header className="app-topbar flex h-[72px] items-center justify-between border-b border-border bg-white px-8">
          <div className="flex min-w-0 items-center gap-3">
            <div className="hidden text-xs text-slate-400 sm:block">TrustGrid <span className="mx-1.5 text-slate-300">/</span></div>
            <div className="min-w-0"><div className="truncate text-[14px] font-semibold text-slate-800">{title[0]}</div><div className="truncate text-[11px] text-slate-500">{title[1]}</div></div>
          </div>
          <div className="flex items-center gap-3">
            <div className="hidden items-center gap-1.5 rounded-full border border-slate-200 px-2.5 py-1.5 text-[10px] font-semibold text-slate-600 sm:flex"><Activity className="h-3.5 w-3.5 text-emerald-600" /> Platform operational</div>
            <button className="flex items-center gap-2 rounded-lg p-1.5 text-left hover:bg-slate-50" title="Current account">
              <span className="grid h-8 w-8 place-items-center rounded-full bg-blue-50 text-xs font-bold text-blue-700">{initials(user.name)}</span>
              <span className="hidden sm:block"><span className="block max-w-28 truncate text-xs font-semibold text-slate-700">{user.name}</span><span className="block text-[10px] capitalize text-slate-400">{user.role}</span></span>
              <ChevronDown className="hidden h-3.5 w-3.5 text-slate-400 sm:block" />
            </button>
          </div>
        </header>
        <main className="page-content flex-1 px-8 py-7"><Outlet /></main>
        <footer className="flex items-center justify-between border-t border-border bg-white px-8 py-3 text-[10px] text-slate-400">
          <span>TrustGrid · local deterministic agent runtime</span><span className="flex items-center gap-1"><BadgeCheck className="h-3 w-3 text-emerald-600" /> Policy enforcement enabled</span>
        </footer>
      </div>
    </div>
  );
}

function initials(name) { return String(name || '?').split(/\s+/).slice(0, 2).map(part => part[0]?.toUpperCase()).join(''); }
