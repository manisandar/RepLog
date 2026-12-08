// App-wide UI services: toasts (with undo) and promise-based confirm dialogs.
// Replaces the native alert()/confirm() popups.

export const ui = $state({
  toasts: [],
  confirm: null // { title, message, confirmLabel, danger, resolve }
});

let toastId = 0;

export function toast(message, { action, onAction, duration = 3500 } = {}) {
  const id = ++toastId;
  ui.toasts.push({ id, message, action, onAction });
  setTimeout(() => dismissToast(id), duration);
  return id;
}

export function dismissToast(id) {
  ui.toasts = ui.toasts.filter((t) => t.id !== id);
}

export function confirmDialog({ title, message = '', confirmLabel = 'Confirm', cancelLabel = 'Cancel', danger = false }) {
  return new Promise((resolve) => {
    ui.confirm = { title, message, confirmLabel, cancelLabel, danger, resolve };
  });
}

export function closeConfirm(result) {
  const c = ui.confirm;
  ui.confirm = null;
  c?.resolve(result);
}

export function haptic(ms = 10) {
  try { navigator.vibrate?.(ms); } catch { /* ignore */ }
}
