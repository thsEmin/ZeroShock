import { Linking, Platform } from 'react-native';
import { useDialogStore, type DialogOptions, type DialogTone } from '../state/useDialogStore';

/** Opens a custom ZeroShock modal dialog. */
export function showDialog(options: DialogOptions) {
  useDialogStore.getState().open(options);
}

/** Closes the currently active dialog, if any. */
export function closeDialog() {
  useDialogStore.getState().close();
}

/** An informational modal with a single button. */
export function showMessage(text: string, title = 'ZeroShock', tone: DialogTone = 'info') {
  showDialog({ tone, title, message: text });
}

/** Asks for confirmation before an action (e.g. deleting an account or signing out). */
export function confirmAction(
  title: string,
  body: string,
  cancel: string,
  ok: string,
  onOk: () => void | Promise<void>,
  tone: DialogTone = 'danger'
) {
  showDialog({
    tone,
    title,
    message: body,
    cancelLabel: cancel,
    confirmLabel: ok,
    onConfirm: onOk,
    dismissible: true,
  });
}

/** Asks before leaving the app for an external site (official ticket platforms, restaurants). */
export function confirmOpenUrl(url: string, title: string, body: string, cancel: string, ok: string) {
  showDialog({
    tone: 'info',
    title,
    message: body,
    cancelLabel: cancel,
    confirmLabel: ok,
    onConfirm: () => {
      if (Platform.OS === 'web') window.open(url, '_blank', 'noopener,noreferrer');
      else void Linking.openURL(url);
    },
    dismissible: true,
  });
}
