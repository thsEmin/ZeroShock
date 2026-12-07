import { useEffect, useState } from 'react';
import { supabase, type AuditRow } from '../supabase';
import { Empty } from '../ui';
import { fmt } from '../util';

const LABELS: Record<string, string> = {
  hide: 'Hid', unhide: 'Unhid', delete: 'Deleted', auto_hide: 'Auto-hid (reports)', warn: 'Warned',
  status_limited: 'Limited', status_suspended: 'Suspended', status_active: 'Lifted limit',
  ban: 'Banned', unban: 'Unbanned', delete_account: 'Deleted account', reset_username: 'Reset username',
  note: 'Note', resolve_actioned: 'Closed reports', resolve_dismissed: 'Dismissed reports',
};

export function ActionLabel({ action }: { action: string }) {
  return <span className={`act a-${action}`}>{LABELS[action] ?? action}</span>;
}

const PAGE = 100;

export function Audit() {
  const [rows, setRows] = useState<AuditRow[] | null>(null);
  const [names, setNames] = useState<Record<string, string>>({});
  const [page, setPage] = useState(0);

  useEffect(() => {
    let alive = true;
    void supabase.from('admin_audit_log').select('*').order('id', { ascending: false }).range(page * PAGE, page * PAGE + PAGE - 1)
      .then(async ({ data }) => {
        const list = (data ?? []) as AuditRow[];
        const ids = [...new Set(list.flatMap((r) => [r.actor_id, r.target_user_id]).filter((x): x is string => !!x))];
        const { data: profiles } = ids.length
          ? await supabase.from('public_profiles').select('id, username').in('id', ids)
          : { data: [] };
        if (!alive) return;
        setNames(Object.fromEntries((profiles ?? []).map((p: { id: string; username: string }) => [p.id, p.username])));
        setRows(list);
      });
    return () => {
      alive = false;
    };
  }, [page]);

  const who = (id: string | null) => (id ? `@${names[id] ?? id.slice(0, 8)}` : 'system');

  return (
    <section>
      <h1>Audit log</h1>
      {rows?.length === 0 && <Empty>No actions yet.</Empty>}
      {!!rows?.length && (
        <table className="table">
          <thead><tr><th>When</th><th>Who</th><th>Action</th><th>On</th><th>Reason</th></tr></thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id}>
                <td className="small nowrap">{fmt(r.created_at)}</td>
                <td className="small">{who(r.actor_id)}</td>
                <td><ActionLabel action={r.action} /></td>
                <td className="small">
                  {r.target_user_id ? <a href={`#/user/${r.target_user_id}`}>{who(r.target_user_id)}</a> : '—'}
                  {r.target_type && r.target_type !== 'user' && <span className="muted"> · {r.target_type}</span>}
                </td>
                <td className="small">{r.reason}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      <div className="row gap pager">
        <button className="btn ghost" disabled={page === 0} onClick={() => setPage((p) => p - 1)}>← Newer</button>
        <button className="btn ghost" disabled={(rows?.length ?? 0) < PAGE} onClick={() => setPage((p) => p + 1)}>Older →</button>
      </div>
    </section>
  );
}
