// Toast Service — lightweight event bus for pop-up notifications
// Usage: toast.success('Ticket created!'), toast.error('Failed!')

import { reactive } from 'vue';

const state = reactive({
    toasts: []
});

let nextId = 1;

function addToast(type, message, duration = 3000) {
    const id = nextId++;
    state.toasts.push({ id, type, message });

    // Auto-dismiss
    setTimeout(() => {
        const idx = state.toasts.findIndex(t => t.id === id);
        if (idx !== -1) state.toasts.splice(idx, 1);
    }, duration);
}

export const toast = {
    success: (msg) => addToast('success', msg),
    error: (msg) => addToast('error', msg),
    info: (msg) => addToast('info', msg),
    warning: (msg) => addToast('warning', msg)
};

export const toastState = state;
