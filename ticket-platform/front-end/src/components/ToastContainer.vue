<!--
  ToastContainer.vue — Global toast notification system
  
  Role: Renders floating toast messages (success, error, info, warning) in
        the top-right corner of the screen. Uses Vue's transition-group for
        slide-in/slide-out animations. Reads from a shared reactive state
        (toastState) so any component can trigger a toast via toast.success().
  
  Used by: App.vue (mounted once globally, always visible)
  
  Dependencies:
    - services/toast.js : Shared reactive state + helper functions
                          (toast.success(), toast.error(), etc.)
  
  Key behaviour:
    - Auto-dismisses after a timeout (configured in toast.js)
    - Stacks multiple toasts vertically
    - Animated entry/exit via CSS keyframes
-->
<template>
    <div class="toast-container">
        <transition-group name="toast">
            <div
                v-for="t in toasts"
                :key="t.id"
                class="toast-item"
                :class="'toast-' + t.type"
            >
                <span class="toast-icon">{{ icon(t.type) }}</span>
                <span class="toast-message">{{ t.message }}</span>
            </div>
        </transition-group>
    </div>
</template>

<script>
import { toastState } from '../services/toast';

export default {
    name: 'ToastContainer',
    computed: {
        toasts() {
            return toastState.toasts;
        }
    },
    methods: {
        icon(type) {
            const icons = { success: '✅', error: '❌', info: 'ℹ️', warning: '⚠️' };
            return icons[type] || 'ℹ️';
        }
    }
};
</script>

<style scoped>
.toast-container {
    position: fixed;
    top: 70px;
    right: 20px;
    z-index: 9999;
    display: flex;
    flex-direction: column;
    gap: 8px;
}
.toast-item {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 12px 20px;
    border-radius: 8px;
    color: #fff;
    font-weight: 500;
    font-size: 0.95em;
    box-shadow: 0 4px 16px rgba(0,0,0,0.2);
    min-width: 250px;
    max-width: 400px;
}
.toast-success { background: #21ba45; }
.toast-error   { background: #db2828; }
.toast-info    { background: #2185d0; }
.toast-warning { background: #f2711c; }
.toast-icon    { font-size: 1.1em; }

/* Animations */
.toast-enter-active { animation: slideIn 0.3s ease; }
.toast-leave-active { animation: slideOut 0.3s ease; }
@keyframes slideIn {
    from { transform: translateX(100%); opacity: 0; }
    to   { transform: translateX(0); opacity: 1; }
}
@keyframes slideOut {
    from { transform: translateX(0); opacity: 1; }
    to   { transform: translateX(100%); opacity: 0; }
}
</style>
