import { create } from 'zustand';

export type DialogTone = 'info' | 'success' | 'mail' | 'warning' | 'danger';

export type DialogAction = {
  label: string;
  onPress?: () => void | Promise<void>;
};

export type DialogOptions = {
  tone?: DialogTone;
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  onConfirm?: () => void | Promise<void>;
  onCancel?: () => void;
  secondaryAction?: DialogAction;
  dismissible?: boolean;
};

type DialogState = {
  current: DialogOptions | null;
  open: (options: DialogOptions) => void;
  close: () => void;
};

/** Global queue-free dialog state so any screen or helper can open a themed modal. */
export const useDialogStore = create<DialogState>((set) => ({
  current: null,
  open: (options) => set({ current: options }),
  close: () => set({ current: null }),
}));
