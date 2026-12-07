import { useEffect, useState } from 'react';
import { rpc, type UserRow } from '../supabase';
import { Avatar, Empty, StatusPill } from '../ui';
import { ago, go } from '../util';

const FILTERS = ['all', 'reported', 'limited', 'suspended', 'banned', 'staff'] as const;
const PAGE = 50;

export function Users() {
  const [q, setQ] = useState('');
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>('all');
  const [page, setPage] = useState(0);
  const [rows, setRows] = useState<UserRow[] | null>(null);
  const [error, setError] = useState('');

  // Search after typing stops for a moment.
  useEffect(() => {
    const t = setTimeout(() => {
      setQuery(q.trim());
      setPage(0);
    }, 300);
    return () => clearTimeout(t);
  }, [q]);

  useEffect(() => {
    let alive = true;
    rpc<UserRow[]>('mod_users', { p_search: query, p_filter: filter, p_limit: PAGE, p_offset: page * PAGE }).then(
      (r) => alive && (setRows(r), setError('')),
      (e: Error) => alive && setError(e.message),
    );
    return () => {
      alive = false;
    };
  }, [query, filter, page]);

  return (
    <section>
      <h1>Users</h1>
      <div className="row gap wrap">
        <input className="search" placeholder="Search username, name, email or id" value={q} onChange={(e) => setQ(e.target.value)} autoFocus />
        <div className="tabs">
          {FILTERS.map((f) => (
            <button key={f} className={`tab ${filter === f ? 'on' : ''}`} onClick={() => { setFilter(f); setPage(0); }}>{f}</button>
          ))}
        </div>
      </div>
      {error && <div className="error">{error}</div>}
      {rows?.length === 0 && <Empty>No one matches.</Empty>}
      {!!rows?.length && (
        <table className="table">
          <thead>
            <tr><th>Person</th><th>Email</th><th>Joined</th><th>Last sign-in</th><th>Posts</th><th>Reports</th><th>Strikes</th><th>Status</th></tr>
          </thead>
          <tbody>
            {rows.map((u) => (
              <tr key={u.id} onClick={() => go(`user/${u.id}`)} className="click">
                <td>
                  <div className="row gap">
                    <Avatar url={u.avatar_url} name={u.full_name || u.username} />
                    <div>
                      <div><strong>{u.full_name || '—'}</strong> {u.staff_role && <span className={`pill role-${u.staff_role}`}>{u.staff_role}</span>}</div>
                      <div className="muted small">@{u.username ?? '—'}</div>
                    </div>
                  </div>
                </td>
                <td className="small">{u.email ?? '—'}</td>
                <td className="small">{ago(u.created_at)}</td>
                <td className="small">{ago(u.last_sign_in_at)}</td>
                <td>{u.posts + u.comments}</td>
                <td className={u.reports_against ? 'warn' : ''}>{u.reports_against}</td>
                <td className={u.strikes ? 'warn' : ''}>{u.strikes}</td>
                <td><StatusPill status={u.status} until={u.status_until} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      <div className="row gap pager">
        <button className="btn ghost" disabled={page === 0} onClick={() => setPage((p) => p - 1)}>← Newer</button>
        <span className="muted small">Page {page + 1}</span>
        <button className="btn ghost" disabled={(rows?.length ?? 0) < PAGE} onClick={() => setPage((p) => p + 1)}>Older →</button>
      </div>
    </section>
  );
}
