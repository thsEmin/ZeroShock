export const fmt = (iso: string | null | undefined) =>
  iso ? new Date(iso).toLocaleString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '—';

export function ago(iso: string | null | undefined): string {
  if (!iso) return '—';
  const s = Math.round((Date.now() - Date.parse(iso)) / 1000);
  if (s < 60) return 'just now';
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  if (s < 86400 * 30) return `${Math.floor(s / 86400)}d ago`;
  return fmt(iso);
}

export const hoursFromNow = (h: number) => new Date(Date.now() + h * 3600_000).toISOString();

/** Small router on location.hash: #/reports, #/users/<id>. */
export function readRoute(): string[] {
  return location.hash.replace(/^#\/?/, '').split('/').filter(Boolean);
}
export const go = (path: string) => {
  location.hash = `#/${path}`;
};
