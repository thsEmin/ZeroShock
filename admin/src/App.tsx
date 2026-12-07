import { useEffect, useState } from 'react';
import type { Session } from '@supabase/supabase-js';
import { configured, rpc, supabase, type Role, type Stats } from './supabase';
import { DialogHost, ToastHost } from './ui';
import { go, readRoute } from './util';
import { Login } from './pages/Login';
import { Reports } from './pages/Reports';
import { Users } from './pages/Users';
import { UserPage } from './pages/UserPage';
import { Content } from './pages/Content';
import { Audit } from './pages/Audit';

export function App() {
  const [session, setSession] = useState<Session | null | undefined>(undefined);
  const [role, setRole] = useState<Role | null | undefined>(undefined);

  useEffect(() => {
    void supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSession(s));
    return () => data.subscription.unsubscribe();
  }, []);

  const userId = session?.user.id;
  useEffect(() => {
    if (!userId) return;
    let alive = true;
    rpc<Role | null>('my_staff_role').then((r) => alive && setRole(r ?? null), () => alive && setRole(null));
    return () => {
      alive = false;
    };
  }, [userId]);

  if (!configured) {
    return <div className="center"><div className="card narrow"><h2>Not configured</h2><p className="muted">Put EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_ANON_KEY in mobile/.env (or VITE_ ones in admin/.env).</p></div></div>;
  }
  if (session === undefined || (session && role === undefined)) return <div className="center muted">Loading…</div>;
  if (!session) return <ToastHost><Login /></ToastHost>;
  if (!role) {
    return (
      <div className="center">
        <div className="card narrow">
          <h2>No access</h2>
          <p className="muted">{session.user.email} is not on the staff list. An admin adds people in the <code>staff_members</code> table.</p>
          <button className="btn" onClick={() => void supabase.auth.signOut()}>Sign out</button>
        </div>
      </div>
    );
  }
  return (
    <ToastHost>
      <DialogHost>
        <Shell role={role} email={session.user.email ?? ''} />
      </DialogHost>
    </ToastHost>
  );
}

const NAV = [
  { path: 'reports', label: 'Reports' },
  { path: 'users', label: 'Users' },
  { path: 'content', label: 'Content' },
  { path: 'audit', label: 'Audit log' },
];

function Shell({ role, email }: { role: Role; email: string }) {
  const [route, setRoute] = useState(readRoute);
  const [stats, setStats] = useState<Stats | null>(null);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    const onHash = () => setRoute(readRoute());
    window.addEventListener('hashchange', onHash);
    if (!location.hash) go('reports');
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  useEffect(() => {
    let alive = true;
    rpc<Stats>('mod_stats').then((s) => alive && setStats(s), () => {});
    return () => {
      alive = false;
    };
  }, [tick, route]);
  const refreshStats = () => setTick((n) => n + 1);

  const [page, arg] = route;
  return (
    <div className="shell">
      <aside className="side">
        <div className="brand">ZeroShock <span>admin</span></div>
        <nav>
          {NAV.map((n) => (
            <a key={n.path} href={`#/${n.path}`} className={page === n.path || (page === 'user' && n.path === 'users') ? 'on' : ''}>
              {n.label}
              {n.path === 'reports' && !!stats?.open_items && <span className="count">{stats.open_items}</span>}
            </a>
          ))}
        </nav>
        <div className="me">
          <div className="muted small">{email}</div>
          <div className="small"><span className={`pill role-${role}`}>{role}</span></div>
          <button className="btn ghost small" onClick={() => void supabase.auth.signOut()}>Sign out</button>
        </div>
      </aside>
      <main className="main">
        {stats && (
          <div className="stats">
            <Stat label="Open reports" value={stats.open_reports} sub={`${stats.open_items} items`} />
            <Stat label="Hidden items" value={stats.hidden_items} />
            <Stat label="Users" value={stats.users} sub={`+${stats.signups_7d} in 7 days`} />
            <Stat label="Limited / suspended" value={`${stats.limited} / ${stats.suspended}`} />
            <Stat label="Banned" value={stats.banned} />
          </div>
        )}
        {page === 'users' && <Users />}
        {page === 'user' && arg && <UserPage id={arg} role={role} onChange={refreshStats} />}
        {page === 'content' && <Content role={role} onChange={refreshStats} />}
        {page === 'audit' && <Audit />}
        {(!page || page === 'reports') && <Reports role={role} onChange={refreshStats} />}
      </main>
    </div>
  );
}

function Stat({ label, value, sub }: { label: string; value: number | string; sub?: string }) {
  return (
    <div className="stat">
      <div className="muted small">{label}</div>
      <div className="big">{value}</div>
      {sub && <div className="muted small">{sub}</div>}
    </div>
  );
}
