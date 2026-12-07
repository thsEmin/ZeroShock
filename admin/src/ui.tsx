import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';

// ------------------------------------------------------------------ toasts
type Toast = { id: number; text: string; bad?: boolean };
const ToastCtx = createContext<(text: string, bad?: boolean) => void>(() => {});
export const useToast = () => useContext(ToastCtx);

export function ToastHost({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const push = useCallback((text: string, bad?: boolean) => {
    const id = Date.now() + Math.random();
    setToasts((t) => [...t, { id, text, bad }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), bad ? 6000 : 3000);
  }, []);
  return (
    <ToastCtx.Provider value={push}>
      {children}
      <div className="toasts" role="status">
        {toasts.map((t) => <div key={t.id} className={`toast ${t.bad ? 'bad' : ''}`}>{t.text}</div>)}
      </div>
    </ToastCtx.Provider>
  );
}

/** Runs an action, shows success or the error, and reports whether it worked. */
export function useRun() {
  const toast = useToast();
  return useCallback(async (fn: () => Promise<unknown>, done: string) => {
    try {
      await fn();
      toast(done);
      return true;
    } catch (e) {
      toast(e instanceof Error ? e.message : String(e), true);
      return false;
    }
  }, [toast]);
}

// ------------------------------------------------------------------ action dialog
export type DialogField = 'reason' | 'message' | 'duration';
export type DialogRequest = {
  title: string;
  body?: string;
  fields: DialogField[];
  confirm: string;
  danger?: boolean;
  /** Text for the reason/message box when opened. */
  initial?: string;
  onConfirm: (v: { text: string; hours: number | null }) => Promise<boolean | void>;
};
const DialogCtx = createContext<(r: DialogRequest) => void>(() => {});
export const useDialog = () => useContext(DialogCtx);

const DURATIONS: { label: string; hours: number | null }[] = [
  { label: '24 hours', hours: 24 }, { label: '3 days', hours: 72 }, { label: '7 days', hours: 168 },
  { label: '30 days', hours: 720 }, { label: 'Until lifted', hours: null },
];

export function DialogHost({ children }: { children: ReactNode }) {
  const [req, setReq] = useState<DialogRequest | null>(null);
  const [text, setText] = useState('');
  const [hours, setHours] = useState<number | null>(168);
  const [busy, setBusy] = useState(false);
  const open = useCallback((r: DialogRequest) => {
    setReq(r);
    setText(r.initial ?? '');
    setHours(168);
  }, []);

  useEffect(() => {
    if (!req) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setReq(null);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [req]);

  const needsText = !!req && (req.fields.includes('reason') || req.fields.includes('message'));
  const submit = async () => {
    if (!req || busy || (needsText && !text.trim())) return;
    setBusy(true);
    const ok = await req.onConfirm({ text: text.trim(), hours });
    setBusy(false);
    if (ok !== false) setReq(null);
  };

  return (
    <DialogCtx.Provider value={open}>
      {children}
      {req && (
        <div className="overlay" onMouseDown={() => setReq(null)}>
          <form
            className="dialog"
            onMouseDown={(e) => e.stopPropagation()}
            onSubmit={(e) => {
              e.preventDefault();
              void submit();
            }}
          >
            <h3>{req.title}</h3>
            {req.body && <p className="muted">{req.body}</p>}
            {req.fields.includes('duration') && (
              <div className="chips">
                {DURATIONS.map((d) => (
                  <button type="button" key={d.label} className={`chip ${hours === d.hours ? 'on' : ''}`} onClick={() => setHours(d.hours)}>
                    {d.label}
                  </button>
                ))}
              </div>
            )}
            {needsText && (
              <textarea
                autoFocus
                value={text}
                onChange={(e) => setText(e.target.value)}
                maxLength={req.fields.includes('message') ? 300 : 500}
                placeholder={req.fields.includes('message') ? 'Message the person will see' : 'Reason (kept in the audit log)'}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) void submit();
                }}
              />
            )}
            <div className="row end">
              <button type="button" className="btn ghost" onClick={() => setReq(null)}>Cancel</button>
              <button type="submit" className={`btn ${req.danger ? 'danger' : 'primary'}`} disabled={busy || (needsText && !text.trim())}>
                {busy ? 'Working…' : req.confirm}
              </button>
            </div>
          </form>
        </div>
      )}
    </DialogCtx.Provider>
  );
}

// ------------------------------------------------------------------ bits
export function StatusPill({ status, until }: { status: string; until?: string | null }) {
  return (
    <span className={`pill s-${status}`} title={until ? `until ${new Date(until).toLocaleString('en-GB')}` : undefined}>
      {status}
    </span>
  );
}

export function Avatar({ url, name }: { url?: string | null; name?: string | null }) {
  if (url) return <img className="avatar" src={url} alt="" />;
  const initials = (name ?? '?').split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0]?.toUpperCase()).join('') || '?';
  return <span className="avatar">{initials}</span>;
}

export function Empty({ children }: { children: ReactNode }) {
  return <div className="empty">{children}</div>;
}
