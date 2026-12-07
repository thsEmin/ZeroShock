import { useCallback, useEffect, useState } from 'react';
import { rpc, type QueueItem, type Role } from '../supabase';
import { useModActions } from '../actions';
import { Empty, StatusPill } from '../ui';
import { ago, go } from '../util';

const TABS = [
  { id: 'open', label: 'Open' },
  { id: 'actioned', label: 'Actioned' },
  { id: 'dismissed', label: 'Dismissed' },
] as const;

const REASON_LABEL: Record<string, string> = {
  spam: 'Spam', harassment: 'Harassment', hate: 'Hate', sexual: 'Sexual', violence: 'Violence',
  scam: 'Scam', impersonation: 'Impersonation', inappropriate: 'Inappropriate', other: 'Other',
};

export function Reports({ role, onChange }: { role: Role; onChange: () => void }) {
  const [tab, setTab] = useState<(typeof TABS)[number]['id']>('open');
  const [items, setItems] = useState<QueueItem[] | null>(null);
  const [error, setError] = useState('');
  const [selected, setSelected] = useState(0);
  const [reload, setReload] = useState(0);

  useEffect(() => {
    let alive = true;
    rpc<QueueItem[]>('mod_queue', { p_status: tab, p_limit: 100 }).then(
      (rows) => {
        if (!alive) return;
        setItems(rows);
        setError('');
        setSelected((s) => Math.min(s, Math.max(rows.length - 1, 0)));
      },
      (e: Error) => alive && setError(e.message),
    );
    return () => {
      alive = false;
    };
  }, [tab, reload]);

  const refresh = useCallback(() => {
    setReload((n) => n + 1);
    onChange();
  }, [onChange]);
  const act = useModActions(refresh);
  const open = tab === 'open';

  const hideAndClose = useCallback(async (it: QueueItem) => {
    if (it.target_type !== 'post' && it.target_type !== 'comment') return;
    if (!it.is_hidden && it.still_exists) {
      const ok = await act.hide(it.target_type, it.target_id, true, it.reasons.join(', '));
      if (!ok) return;
    }
    await act.resolve(it.target_type, it.target_id, 'actioned', 'hidden');
  }, [act]);

  // j/k move, d dismiss, h hide and close, w warn, c close as handled, u open the user.
  useEffect(() => {
    if (!open || !items?.length) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLElement && /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
      if (document.querySelector('.overlay') || e.metaKey || e.ctrlKey || e.altKey) return;
      const it = items[selected];
      if (e.key === 'j') setSelected((s) => Math.min(s + 1, items.length - 1));
      else if (e.key === 'k') setSelected((s) => Math.max(s - 1, 0));
      else if (!it) return;
      else if (e.key === 'd') void act.resolve(it.target_type, it.target_id, 'dismissed');
      else if (e.key === 'c') void act.resolve(it.target_type, it.target_id, 'actioned');
      else if (e.key === 'h') void hideAndClose(it);
      else if (e.key === 'w' && it.target_user_id) act.warn(it.target_user_id);
      else if (e.key === 'u' && it.target_user_id) go(`user/${it.target_user_id}`);
      else return;
      e.preventDefault();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, items, selected, act, hideAndClose]);

  useEffect(() => {
    document.querySelector('.report.sel')?.scrollIntoView({ block: 'nearest' });
  }, [selected]);

  return (
    <section>
      <div className="row between">
        <h1>Reports</h1>
        <div className="tabs">
          {TABS.map((t) => (
            <button key={t.id} className={`tab ${tab === t.id ? 'on' : ''}`} onClick={() => { setTab(t.id); setSelected(0); setItems(null); }}>
              {t.label}
            </button>
          ))}
        </div>
      </div>
      {open && <p className="muted small keys">Keys: <kbd>j</kbd>/<kbd>k</kbd> move · <kbd>h</kbd> hide &amp; close · <kbd>d</kbd> dismiss · <kbd>c</kbd> close as handled · <kbd>w</kbd> warn · <kbd>u</kbd> open user</p>}
      {error && <div className="error">{error}</div>}
      {!items && !error && <div className="muted">Loading…</div>}
      {items?.length === 0 && <Empty>{open ? 'No open reports. Nice.' : 'Nothing here.'}</Empty>}
      <div className="list">
        {items?.map((it, i) => (
          <article
            key={`${it.target_type}:${it.target_id}`}
            className={`card report ${open && i === selected ? 'sel' : ''}`}
            onClick={() => setSelected(i)}
          >
            <header className="row between">
              <div className="row gap">
                <span className={`type t-${it.target_type}`}>{it.target_type === 'dm' ? 'message' : it.target_type}</span>
                <strong>{it.report_count} {it.report_count === 1 ? 'report' : 'reports'}</strong>
                {it.reasons.map((r) => <span key={r} className="chip static">{REASON_LABEL[r] ?? r}</span>)}
                {it.is_hidden && <span className="pill s-limited">hidden</span>}
                {!it.still_exists && <span className="pill s-banned">deleted</span>}
              </div>
              <span className="muted small" title={it.last_reported}>{ago(it.last_reported)}</span>
            </header>

            <Snapshot item={it} />

            {it.details.length > 0 && (
              <ul className="details">
                {it.details.slice(0, 5).map((d, j) => <li key={j}>“{d}”</li>)}
              </ul>
            )}

            <footer className="row between wrap">
              <div className="row gap small">
                {it.target_user_id ? (
                  <a href={`#/user/${it.target_user_id}`}>@{it.target_username || 'unknown'}</a>
                ) : (
                  <span className="muted">@{it.target_username || 'sample account'}</span>
                )}
                <StatusPill status={it.author_status} />
                <span className="muted">{it.author_strikes} {it.author_strikes === 1 ? 'strike' : 'strikes'}</span>
              </div>
              {open && (
                <div className="row gap wrap">
                  {(it.target_type === 'post' || it.target_type === 'comment') && it.still_exists && (
                    <button className="btn primary" onClick={() => void hideAndClose(it)}>{it.is_hidden ? 'Keep hidden & close' : 'Hide & close'}</button>
                  )}
                  {(it.target_type === 'post' || it.target_type === 'comment') && it.is_hidden && it.still_exists && (
                    <button className="btn" onClick={() => void act.hide(it.target_type as 'post', it.target_id, false)}>Unhide</button>
                  )}
                  {it.target_user_id && <button className="btn" onClick={() => act.warn(it.target_user_id!)}>Warn</button>}
                  {it.target_user_id && <button className="btn" onClick={() => act.limit(it.target_user_id!, 'limited')}>Limit</button>}
                  {it.target_user_id && <button className="btn" onClick={() => act.limit(it.target_user_id!, 'suspended')}>Suspend</button>}
                  {role === 'admin' && it.target_user_id && it.author_status !== 'banned' && (
                    <button className="btn danger ghost" onClick={() => act.ban(it.target_user_id!)}>Ban</button>
                  )}
                  {role === 'admin' && (it.target_type === 'post' || it.target_type === 'comment') && it.still_exists && (
                    <button className="btn danger ghost" onClick={() => act.deleteContent(it.target_type as 'post', it.target_id)}>Delete</button>
                  )}
                  <button className="btn ghost" onClick={() => void act.resolve(it.target_type, it.target_id, 'actioned')}>Close</button>
                  <button className="btn ghost" onClick={() => void act.resolve(it.target_type, it.target_id, 'dismissed')}>Dismiss</button>
                </div>
              )}
            </footer>
          </article>
        ))}
      </div>
    </section>
  );
}

function Snapshot({ item }: { item: QueueItem }) {
  const s = item.snapshot;
  const text = (k: string) => (typeof s[k] === 'string' ? (s[k] as string) : '');
  if (item.target_type === 'user') {
    return (
      <div className="snap">
        <div><strong>{text('full_name')}</strong> <span className="muted">@{text('username')}</span></div>
        {text('bio') && <p>{text('bio')}</p>}
        {text('avatar_url') && <img className="snap-img small" src={text('avatar_url')} alt="" />}
      </div>
    );
  }
  if (item.target_type === 'dm') {
    return (
      <div className="snap chat">
        {(s.context ?? []).map((m, i) => (
          <div key={i} className={`bubble ${m.at === text('created_at') && m.content === text('content') ? 'reported' : ''}`}>
            <span className="muted small">@{m.from} · {ago(m.at)}</span>
            <div>{m.content || <em className="muted">(shared a post)</em>}</div>
          </div>
        ))}
        <p className="muted small">Only the reported message and the 10 before it are shown. Staff cannot read other messages.</p>
      </div>
    );
  }
  return (
    <div className="snap">
      <p className="content">{text('content')}</p>
      {text('image_url') && <img className="snap-img" src={text('image_url')} alt="" />}
      <div className="muted small">Posted {ago(text('created_at'))}{item.target_type === 'comment' && text('post_id') ? ` · on post ${text('post_id').slice(0, 8)}` : ''}</div>
    </div>
  );
}
