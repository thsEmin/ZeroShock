// Every moderation action the panel offers, with the dialog that asks for its reason.
import { adminAction, rpc } from './supabase';
import { useDialog, useRun } from './ui';
import { hoursFromNow } from './util';

export type ContentType = 'post' | 'comment';

export function useModActions(after: () => void) {
  const ask = useDialog();
  const run = useRun();
  const done = async (fn: () => Promise<unknown>, msg: string) => {
    const ok = await run(fn, msg);
    if (ok) after();
    return ok;
  };

  return {
    resolve: (type: string, id: string, status: 'actioned' | 'dismissed', note = '') =>
      done(() => rpc('mod_resolve_target', { p_type: type, p_id: id, p_status: status, p_note: note }),
        status === 'dismissed' ? 'Reports dismissed' : 'Reports closed'),

    hide: (type: ContentType, id: string, hidden: boolean, reason = '') =>
      done(() => rpc('mod_set_hidden', { p_type: type, p_id: id, p_hidden: hidden, p_reason: reason }),
        hidden ? 'Hidden' : 'Visible again'),

    deleteContent: (type: ContentType, id: string) => ask({
      title: `Delete this ${type} for good?`,
      body: 'It cannot be brought back. The text stays in the audit log.',
      fields: ['reason'], confirm: 'Delete', danger: true,
      onConfirm: ({ text }) => done(() => rpc('mod_delete_content', { p_type: type, p_id: id, p_reason: text }), 'Deleted'),
    }),

    warn: (userId: string, initial = '') => ask({
      title: 'Send a warning',
      body: 'They get it as a notification from ZeroShock. It counts as a strike.',
      fields: ['message'], confirm: 'Send warning', initial,
      onConfirm: ({ text }) => done(() => rpc('mod_warn', { p_user: userId, p_message: text }), 'Warning sent'),
    }),

    limit: (userId: string, status: 'limited' | 'suspended') => ask({
      title: status === 'limited' ? 'Limit account' : 'Suspend account',
      body: status === 'limited'
        ? 'They cannot post, comment or send messages, but can still like and follow.'
        : 'They cannot post, comment, message, like or follow.',
      fields: ['duration', 'reason'], confirm: status === 'limited' ? 'Limit' : 'Suspend', danger: status === 'suspended',
      onConfirm: ({ text, hours }) => done(() => rpc('mod_set_status', {
        p_user: userId, p_status: status, p_until: hours === null ? null : hoursFromNow(hours), p_reason: text,
      }), status === 'limited' ? 'Account limited' : 'Account suspended'),
    }),

    lift: (userId: string) => done(() => rpc('mod_set_status', { p_user: userId, p_status: 'active', p_until: null, p_reason: 'lifted' }), 'Limit lifted'),

    resetUsername: (userId: string) => ask({
      title: 'Reset username',
      body: 'Replaces it with a generated one (user_…). They can pick a new one in the app.',
      fields: ['reason'], confirm: 'Reset',
      onConfirm: ({ text }) => done(() => rpc('mod_reset_username', { p_user: userId, p_reason: text }), 'Username reset'),
    }),

    note: (userId: string) => ask({
      title: 'Add a private note',
      body: 'Only staff see notes.',
      fields: ['reason'], confirm: 'Save note',
      onConfirm: ({ text }) => done(() => rpc('mod_note', { p_user: userId, p_note: text }), 'Note saved'),
    }),

    ban: (userId: string) => ask({
      title: 'Ban account',
      body: 'Blocks sign-in and hides all their posts and comments. You can unban later.',
      fields: ['reason'], confirm: 'Ban', danger: true,
      onConfirm: ({ text }) => done(() => adminAction('ban', userId, text), 'Account banned'),
    }),

    unban: (userId: string) => ask({
      title: 'Unban account',
      body: 'Restores sign-in and shows the posts and comments hidden by the ban.',
      fields: ['reason'], confirm: 'Unban',
      onConfirm: ({ text }) => done(() => adminAction('unban', userId, text), 'Account unbanned'),
    }),

    deleteAccount: (userId: string) => ask({
      title: 'Delete account for good?',
      body: 'Removes the account and everything stored for it. This cannot be undone.',
      fields: ['reason'], confirm: 'Delete account', danger: true,
      onConfirm: ({ text }) => done(() => adminAction('delete_account', userId, text), 'Account deleted'),
    }),
  };
}
