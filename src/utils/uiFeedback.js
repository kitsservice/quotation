// Lightweight pub/sub bridge for global toast notifications and confirmation dialogs

const toastListeners = new Set();
const confirmListeners = new Set();

/**
 * Trigger a global toast notification from anywhere in the app.
 * @param {string} message
 * @param {'success'|'error'|'info'|'warning'} [type='success']
 */
export function notify(message, type = 'success') {
  toastListeners.forEach((fn) => fn({ message, type }));
}

export function subscribeToasts(listener) {
  toastListeners.add(listener);
  return () => toastListeners.delete(listener);
}

/**
 * Open a styled confirmation dialog instead of window.confirm.
 * @param {Object} options
 * @param {string} [options.title]
 * @param {string} options.message
 * @param {string} [options.confirmLabel='Confirm']
 * @param {string} [options.cancelLabel='Cancel']
 * @param {'danger'|'primary'|'warning'} [options.variant='danger']
 * @returns {Promise<boolean>}
 */
export function confirmAction(options) {
  const payload = typeof options === 'string' ? { message: options } : (options || {});
  if (confirmListeners.size === 0) {
    return Promise.resolve(typeof window !== 'undefined' ? window.confirm(payload.message || 'Are you sure?') : true);
  }
  return new Promise((resolve) => {
    confirmListeners.forEach((fn) => fn({ ...payload, resolve }));
  });
}

export function subscribeConfirm(listener) {
  confirmListeners.add(listener);
  return () => confirmListeners.delete(listener);
}
