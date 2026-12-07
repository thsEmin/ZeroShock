import { useCallback, useEffect, useState } from 'react';
import { supabase, type Role } from '../supabase';
import { useModActions } from '../actions';
import { Empty } from '../ui';
import { ContentRow } from './UserPage';

type Row = { id: string; author_id: string | null; author_username: string; content: string; image_url: string | null; created_at: string; hidden_at: string | null; hidden_reason: string };

export function Content({ role, onChange }: { role: Role; onChange: () => void }) {
  const [kind, setKind] = useState<'post' | 'comment'>('post');
  const [onlyHidden, setOnlyHidden] = useState(false);
  const [q, setQ] = useState('');
  const [rows, setRows] = useState<Row[] | null>(null);
  const [reload, setReload] = useState(0);

  useEffect(() => {
    let alive = true;
    const t = setTimeout(() => {
      let query = supabase
        .from(kind === 'post' ? 'community_posts' : 'post_comments')
        .select(kind === 'post'
          ? 'id, author_id, author_username, content, image_url, created_at, hidden_at, hidden_reason'
          : 'id, author_id, author_username, content, created_at, hidden_at, hidden_reason')
        .order('created_at', { ascending: false })
        .limit(100);
      if (onlyHidden) query = query.not('hidden_at', 'is', null);
      const term = q.trim().replace(/[%,()]/g, ' ');
      if (term) query = query.or(`content.ilike.%${term}%,author_username.ilike.%${term}%`);
      void query.then(({ data }) => alive && setRows(((data ?? []) as unknown as Row[]).map((r) => ({ ...r, image_url: r.image_url ?? null }))));
    }, 250);
    return () => {
      alive = false;
      clearTimeout(t);
    };
  }, [kind, onlyHidden, q, reload]);

  const refresh = useCallback(() => {
    setReload((n) => n + 1);
    onChange();
  }, [onChange]);
  const act = useModActions(refresh);

  return (
    <section>
      <h1>Content</h1>
      <div className="row gap wrap">
        <div className="tabs">
          <button className={`tab ${kind === 'post' ? 'on' : ''}`} onClick={() => setKind('post')}>Posts</button>
          <button className={`tab ${kind === 'comment' ? 'on' : ''}`} onClick={() => setKind('comment')}>Comments</button>
        </div>
        <label className="row gap small"><input type="checkbox" checked={onlyHidden} onChange={(e) => setOnlyHidden(e.target.checked)} /> Hidden only</label>
        <input className="search" placeholder="Search text or @username" value={q} onChange={(e) => setQ(e.target.value)} />
      </div>
      {rows?.length === 0 && <Empty>Nothing found.</Empty>}
      <div className="card">
        {rows?.map((r) => (
          <div key={r.id}>
            <div className="small">
              {r.author_id ? <a href={`#/user/${r.author_id}`}>@{r.author_username}</a> : <span className="muted">@{r.author_username} (sample)</span>}
            </div>
            <ContentRow type={kind} row={r} role={role} act={act} />
          </div>
        ))}
      </div>
    </section>
  );
}
