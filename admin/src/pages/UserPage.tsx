import { useCallback, useEffect, useState } from 'react';
import { rpc, supabase, type AuditRow, type Role, type UserRow } from '../supabase';
import { useModActions } from '../actions';
import { Avatar, Empty, StatusPill } from '../ui';
import { ago, fmt } from '../util';
import { ActionLabel } from './Audit';

type Post = { id: string; content: string; image_url: string | null; created_at: string; hidden_at: string | null; hidden_reason: string };
type Comment = Post & { post_id: string };
type Report = { id: string; target_type: string; reason: string; details: string; status: string; created_at: string; reporter_id: string | null };

export function UserPage({ id, role, onChange }: { id: string; role: Role; onChange: () => void }) {
  const [user, setUser] = useState<UserRow | null | undefined>(undefined);
  const [posts, setPosts] = useState<Post[]>([]);
  const [comments, setComments] = useState<Comment[]>([]);
  const [reports, setReports] = useState<Report[]>([]);
  const [history, setHistory] = useState<AuditRow[]>([]);
  const [reload, setReload] = useState(0);

  useEffect(() => {
    let alive = true;
    void Promise.all([
      rpc<UserRow[]>('mod_users', { p_search: id, p_filter: 'all', p_limit: 1 }),
      supabase.from('community_posts').select('id, content, image_url, created_at, hidden_at, hidden_reason').eq('author_id', id).order('created_at', { ascending: false }).limit(50),
      supabase.from('post_comments').select('id, post_id, content, created_at, hidden_at, hidden_reason').eq('author_id', id).order('created_at', { ascending: false }).limit(50),
      supabase.from('reports').select('id, target_type, reason, details, status, created_at, reporter_id').eq('target_user_id', id).order('created_at', { ascending: false }).limit(100),
      supabase.from('admin_audit_log').select('*').eq('target_user_id', id).order('created_at', { ascending: false }).limit(100),
    ]).then(([u, p, c, r, h]) => {
      if (!alive) return;
      setUser(u[0] ?? null);
      setPosts((p.data ?? []) as Post[]);
      setComments((c.data ?? []) as Comment[]);
      setReports((r.data ?? []) as Report[]);
      setHistory((h.data ?? []) as AuditRow[]);
    }, () => alive && setUser(null));
    return () => {
      alive = false;
    };
  }, [id, reload]);

  const refresh = useCallback(() => {
    setReload((n) => n + 1);
    onChange();
  }, [onChange]);
  const act = useModActions(refresh);

  if (user === undefined) return <div className="muted">Loading…</div>;
  if (user === null) return <Empty>This account does not exist (it may have been deleted).</Empty>;

  const isStaff = !!user.staff_role;
  const limited = user.status === 'limited' || user.status === 'suspended';
  const notes = history.filter((h) => h.action === 'note');

  return (
    <section>
      <a href="#/users" className="small">← Users</a>
      <div className="card profile">
        <div className="row gap">
          <Avatar url={user.avatar_url} name={user.full_name || user.username} />
          <div style={{ flex: 1 }}>
            <h1 className="tight">{user.full_name || '—'} {user.staff_role && <span className={`pill role-${user.staff_role}`}>{user.staff_role}</span>}</h1>
            <div className="muted">@{user.username} · {user.email ?? 'no email'}</div>
            <div className="muted small">Joined {fmt(user.created_at)} · last sign-in {ago(user.last_sign_in_at)} · <code>{user.id}</code></div>
          </div>
          <div className="right">
            <StatusPill status={user.status} until={user.status_until} />
            {user.status_until && <div className="muted small">until {fmt(user.status_until)}</div>}
          </div>
        </div>
        <div className="row gap counts">
          <span><strong>{user.posts}</strong> posts</span>
          <span><strong>{user.comments}</strong> comments</span>
          <span className={user.reports_against ? 'warn' : ''}><strong>{user.reports_against}</strong> reports against</span>
          <span className={user.strikes ? 'warn' : ''}><strong>{user.strikes}</strong> strikes</span>
        </div>
        {isStaff && role !== 'admin' ? (
          <p className="muted small">Staff accounts can only be handled by an admin.</p>
        ) : (
          <div className="row gap wrap">
            <button className="btn" onClick={() => act.warn(user.id)}>Warn</button>
            {user.status !== 'banned' && <button className="btn" onClick={() => act.limit(user.id, 'limited')}>Limit</button>}
            {user.status !== 'banned' && <button className="btn" onClick={() => act.limit(user.id, 'suspended')}>Suspend</button>}
            {limited && <button className="btn" onClick={() => void act.lift(user.id)}>Lift limit</button>}
            <button className="btn" onClick={() => act.resetUsername(user.id)}>Reset username</button>
            <button className="btn ghost" onClick={() => act.note(user.id)}>Add note</button>
            {role === 'admin' && !isStaff && (user.status === 'banned'
              ? <button className="btn" onClick={() => act.unban(user.id)}>Unban</button>
              : <button className="btn danger ghost" onClick={() => act.ban(user.id)}>Ban</button>)}
            {role === 'admin' && !isStaff && <button className="btn danger ghost" onClick={() => act.deleteAccount(user.id)}>Delete account</button>}
          </div>
        )}
      </div>

      {notes.length > 0 && (
        <div className="card">
          <h3>Staff notes</h3>
          {notes.map((n) => <p key={n.id}><span className="muted small">{fmt(n.created_at)}</span><br />{n.reason}</p>)}
        </div>
      )}

      <div className="grid2">
        <div className="card">
          <h3>Posts</h3>
          {posts.length === 0 && <p className="muted">None.</p>}
          {posts.map((p) => (
            <ContentRow key={p.id} type="post" row={p} role={role} act={act} />
          ))}
          <h3>Comments</h3>
          {comments.length === 0 && <p className="muted">None.</p>}
          {comments.map((c) => (
            <ContentRow key={c.id} type="comment" row={c} role={role} act={act} />
          ))}
        </div>
        <div>
          <div className="card">
            <h3>Reports against them</h3>
            {reports.length === 0 && <p className="muted">None.</p>}
            {reports.map((r) => (
              <div key={r.id} className="line">
                <span className={`type t-${r.target_type}`}>{r.target_type}</span> <strong>{r.reason}</strong>{' '}
                <span className={`pill r-${r.status}`}>{r.status}</span> <span className="muted small">{ago(r.created_at)}</span>
                {r.details && <div className="muted small">“{r.details}”</div>}
              </div>
            ))}
          </div>
          <div className="card">
            <h3>History</h3>
            {history.length === 0 && <p className="muted">Nothing yet.</p>}
            {history.map((h) => (
              <div key={h.id} className="line">
                <ActionLabel action={h.action} /> <span className="muted small">{fmt(h.created_at)}</span>
                {h.reason && <div className="small">{h.reason}</div>}
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

export function ContentRow({ type, row, role, act }: {
  type: 'post' | 'comment';
  row: Post;
  role: Role;
  act: ReturnType<typeof useModActions>;
}) {
  return (
    <div className={`line content-row ${row.hidden_at ? 'is-hidden' : ''}`}>
      <div className="content">{row.content}</div>
      {row.image_url && <img className="snap-img small" src={row.image_url} alt="" />}
      <div className="row between">
        <span className="muted small">
          {ago(row.created_at)}
          {row.hidden_at && <> · <span className="pill s-limited">hidden</span> {row.hidden_reason}</>}
        </span>
        <span className="row gap">
          {row.hidden_at
            ? <button className="btn small" onClick={() => void act.hide(type, row.id, false)}>Unhide</button>
            : <button className="btn small" onClick={() => void act.hide(type, row.id, true, 'by staff')}>Hide</button>}
          {role === 'admin' && <button className="btn small danger ghost" onClick={() => act.deleteContent(type, row.id)}>Delete</button>}
        </span>
      </div>
    </div>
  );
}
