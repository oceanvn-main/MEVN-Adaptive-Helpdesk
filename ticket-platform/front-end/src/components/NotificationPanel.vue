<!--
  NotificationPanel.vue — Dropdown panel listing all notifications
  
  Role: Renders the notification dropdown when the bell icon is clicked.
        Shows notification type icons, messages, timestamps, and unread dots.
        Supports "Mark all read" and click-to-navigate to related tickets.
  
  Used by: NotificationBell.vue (child component, rendered inside the bell)
  
  Props:
    - notifications (Array) : List of notification objects from the API
  
  Emits:
    - close            : When panel should close
    - mark-read(id)    : When a single notification is clicked (marks as read)
    - mark-all-read    : When "Mark all read" button is clicked
    - navigate(ticketId) : When user clicks a notification to view the ticket
-->
<template>
    <div class="notification-panel" @click.stop>
        <div class="panel-header">
            <h4>Notifications</h4>
            <button class="mark-all-btn" @click="$emit('mark-all-read')">Mark all read</button>
        </div>
        <div class="panel-body">
            <div v-if="notifications.length === 0" class="empty-state">
                No notifications yet
            </div>
            <div
                v-for="notif in notifications"
                :key="notif.id"
                class="notif-item"
                :class="{ unread: !notif.read }"
                @click="handleClick(notif)"
            >
                <div class="notif-icon">{{ typeIcon(notif.type) }}</div>
                <div class="notif-content">
                    <p class="notif-message">{{ notif.message }}</p>
                    <span class="notif-time">{{ timeAgo(notif.createdAt) }}</span>
                </div>
                <div v-if="!notif.read" class="unread-dot"></div>
            </div>
        </div>
    </div>
</template>

<script>
export default {
    name: 'NotificationPanel',
    props: {
        notifications: {
            type: Array,
            default: () => []
        }
    },
    methods: {
        typeIcon(type) {
            const icons = {
                'ticket:created': '🎫',
                'ticket:assigned': '📋',
                'ticket:answered': '💬',
                'answer:accepted': '✅',
                'ticket:resolved': '🎉'
            };
            return icons[type] || '🔔';
        },
        timeAgo(dateStr) {
            if (!dateStr) return '';
            const seconds = Math.floor((Date.now() - new Date(dateStr)) / 1000);
            if (seconds < 60) return 'just now';
            if (seconds < 3600) return Math.floor(seconds / 60) + 'm ago';
            if (seconds < 86400) return Math.floor(seconds / 3600) + 'h ago';
            return Math.floor(seconds / 86400) + 'd ago';
        },
        handleClick(notif) {
            if (!notif.read) {
                this.$emit('mark-read', notif.id);
            }
            if (notif.ticketId) {
                this.$emit('navigate', notif.ticketId);
            }
        }
    }
};
</script>

<style scoped>
.notification-panel {
    position: absolute;
    top: 100%;
    right: 0;
    width: 320px;
    max-height: 400px;
    background: #1e1e2e;
    border: 1px solid rgba(255,255,255,0.1);
    border-radius: 12px;
    box-shadow: 0 8px 32px rgba(0,0,0,0.4);
    z-index: 1000;
    overflow: hidden;
}
.panel-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 12px 16px;
    border-bottom: 1px solid rgba(255,255,255,0.1);
}
.panel-header h4 {
    margin: 0;
    color: #e0e0e0;
    font-size: 0.95em;
}
.mark-all-btn {
    background: none;
    border: none;
    color: #64b5f6;
    cursor: pointer;
    font-size: 0.8em;
}
.mark-all-btn:hover {
    text-decoration: underline;
}
.panel-body {
    max-height: 340px;
    overflow-y: auto;
}
.empty-state {
    padding: 24px;
    text-align: center;
    color: #888;
    font-size: 0.9em;
}
.notif-item {
    display: flex;
    align-items: flex-start;
    gap: 10px;
    padding: 10px 16px;
    cursor: pointer;
    transition: background 0.2s;
    border-bottom: 1px solid rgba(255,255,255,0.05);
}
.notif-item:hover {
    background: rgba(255,255,255,0.05);
}
.notif-item.unread {
    background: rgba(100,181,246,0.08);
}
.notif-icon {
    font-size: 1.2em;
    flex-shrink: 0;
    margin-top: 2px;
}
.notif-content {
    flex: 1;
    min-width: 0;
}
.notif-message {
    margin: 0;
    font-size: 0.85em;
    color: #e0e0e0;
    line-height: 1.4;
}
.notif-time {
    font-size: 0.75em;
    color: #888;
}
.unread-dot {
    width: 8px;
    height: 8px;
    border-radius: 50%;
    background: #64b5f6;
    flex-shrink: 0;
    margin-top: 6px;
}
</style>
