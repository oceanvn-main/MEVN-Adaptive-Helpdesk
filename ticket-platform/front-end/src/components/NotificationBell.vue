<!--
  NotificationBell.vue — Navbar notification icon with real-time updates
  
  Role: Displays a bell icon with an unread count badge in the navbar.
        Listens for real-time Socket.IO events ('notification:new') to 
        instantly update the count without page refresh.
        Clicking toggles the NotificationPanel dropdown.
  
  Used by: App.vue (embedded in the navbar, always visible when logged in)
  
  Child components:
    - NotificationPanel : The dropdown list that appears on click
  
  Key behaviour:
    - Real-time: Socket.IO pushes new notification events instantly
    - Polling fallback: Refreshes count every 30 seconds via API
    - User-filtered: Only reacts to notifications targeted at the current user
-->
<template>
    <div class="notification-bell" @click="togglePanel">
        <span class="bell-icon">🔔</span>
        <span v-if="unreadCount > 0" class="badge">{{ unreadCount > 99 ? '99+' : unreadCount }}</span>
        <notification-panel
            v-if="showPanel"
            :notifications="notifications"
            @close="showPanel = false"
            @mark-read="onMarkRead"
            @mark-all-read="onMarkAllRead"
            @navigate="onNavigate"
        ></notification-panel>
    </div>
</template>

<script>
import { api } from '../../api/helpers';
import { connectSocket } from '../services/socket';
import NotificationPanel from './NotificationPanel.vue';

export default {
    name: 'NotificationBell',
    components: {
        'notification-panel': NotificationPanel
    },
    data() {
        return {
            unreadCount: 0,
            notifications: [],
            showPanel: false
        };
    },
    created() { // Runs when reactive data is ready but before DOM exists
        this.fetchUnreadCount();

        // Listen for real-time notifications via Socket.IO
        this.socket = connectSocket();
        if (this.socket) {
            this.socket.on('notification:new', (data) => {
                // Only react if THIS user is the notification target
                const { auth } = require('../../api/auth');
                const me = auth.getUser();
                const targetUserId = data.userId || (data.id ? data.userId : null);
                if (me && targetUserId && String(targetUserId) !== String(me.id)) {
                    return; // Not for us — ignore
                }
                // It's for us (or no userId filter available) — refresh from API
                this.fetchUnreadCount();
            });
        }

        // Refresh count every 30 seconds as fallback
        this.interval = setInterval(() => this.fetchUnreadCount(), 30000);
    },
    beforeUnmount() {
        if (this.interval) clearInterval(this.interval);
        if (this.socket) this.socket.off('notification:new');
    },
    methods: {
        async fetchUnreadCount() {
            const result = await api.getUnreadCount();
            if (result) this.unreadCount = result.count;
        },
        async togglePanel() {
            this.showPanel = !this.showPanel;
            if (this.showPanel) {
                const result = await api.getNotifications();
                if (result) this.notifications = result;
            }
        },
        async onMarkRead(notifId) {
            await api.markNotificationRead(notifId);
            const notif = this.notifications.find(n => n.id === notifId);
            if (notif) notif.read = true;
            this.unreadCount = Math.max(0, this.unreadCount - 1);
        },
        async onMarkAllRead() {
            await api.markAllNotificationsRead();
            this.notifications.forEach(n => n.read = true);
            this.unreadCount = 0;
        },
        onNavigate(ticketId) {
            this.showPanel = false;
            this.$router.push('/tickets/' + ticketId);
        }
    }
};
</script>

<style scoped>
.notification-bell {
    position: relative;
    cursor: pointer;
    display: inline-block;
    padding: 4px 8px;
}
.bell-icon {
    font-size: 1.3em;
}
.badge {
    position: absolute;
    top: -2px;
    right: 0;
    background: #e74c3c;
    color: white;
    border-radius: 50%;
    min-width: 18px;
    height: 18px;
    font-size: 0.7em;
    font-weight: bold;
    display: flex;
    align-items: center;
    justify-content: center;
    line-height: 1;
}
</style>
