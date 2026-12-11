import { useEffect, useState } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { toast } from 'sonner';
import { api, ensureCsrf } from '@/lib/api.js';
import AppLayout from '@/components/AppLayout.jsx';
import LoginPage from '@/pages/LoginPage.jsx';
import OverviewPage from '@/pages/OverviewPage.jsx';
import AgentsPage from '@/pages/AgentsPage.jsx';
import WorkflowsPage from '@/pages/WorkflowsPage.jsx';
import SecurityPage from '@/pages/SecurityPage.jsx';
import ApprovalsPage from '@/pages/ApprovalsPage.jsx';
import AuditPage from '@/pages/AuditPage.jsx';
import MemoryPage from '@/pages/MemoryPage.jsx';
import SettingsPage from '@/pages/SettingsPage.jsx';

export default function App() {
  const [user, setUser] = useState(null);
  const [booting, setBooting] = useState(true);

  useEffect(() => {
    ensureCsrf().catch(() => {});
    api('/auth/session').then(({ user: current }) => setUser(current))
      .catch(() => setUser(null)).finally(() => setBooting(false));
  }, []);

  const signIn = async (credentials) => {
    await ensureCsrf();
    const response = await api('/auth/login', { method: 'POST', body: JSON.stringify(credentials) });
    setUser(response.user);
    toast.success(`Welcome back, ${response.user.name.split(' ')[0]}.`);
  };

  const signOut = async () => {
    try { await api('/auth/logout', { method: 'POST' }); }
    catch (error) { toast.error(error.message); }
    setUser(null);
  };

  if (booting) return <div className="grid min-h-screen place-items-center bg-canvas"><div className="flex items-center gap-3 text-sm font-medium text-slate-500"><span className="h-2 w-2 animate-pulse rounded-full bg-brand" /> Connecting to TrustGrid</div></div>;
  if (!user) return <LoginPage onSignIn={signIn} />;

  return (
    <Routes>
      <Route element={<AppLayout user={user} onSignOut={signOut} />}>
        <Route index element={<OverviewPage user={user} />} />
        <Route path="agents" element={<AgentsPage user={user} />} />
        <Route path="workflows" element={<WorkflowsPage user={user} />} />
        <Route path="security" element={<SecurityPage />} />
        <Route path="approvals" element={<ApprovalsPage user={user} />} />
        <Route path="audit" element={<AuditPage user={user} />} />
        <Route path="memory" element={<MemoryPage user={user} />} />
        <Route path="settings" element={<SettingsPage user={user} />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}
