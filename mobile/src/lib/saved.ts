// Saving places, events and routes needs an account: guests are asked to sign in instead.
import { useCallback } from 'react';
import { openGuestPrompt } from '../components/GuestAuth';
import { useSession } from './session';
import { useAppStore, type Saved } from '../state/useAppStore';

/** Toggles a saved item for signed-in users; for guests, opens the sign-in prompt. */
export function useToggleSaved() {
  const { session, loading } = useSession();
  const toggleSaved = useAppStore((s) => s.toggleSaved);
  return useCallback(
    (kind: keyof Saved, id: string) => {
      if (loading) return; // the stored session is still being read
      if (!session) {
        openGuestPrompt('save');
        return;
      }
      toggleSaved(kind, id);
    },
    [session, loading, toggleSaved]
  );
}
