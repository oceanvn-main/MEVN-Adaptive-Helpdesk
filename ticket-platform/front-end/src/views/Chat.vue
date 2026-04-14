<!--
  Chat.vue — Real-time messaging page using Socket.IO
  
  Role: Provides a real-time chat interface for support communication.
        Uses WebSockets (Socket.IO) for instant message delivery without
        page refresh. Supports user-to-user messaging with timestamps.
  
  Route: /chat
  
  Features:
    - Real-time message send/receive via Socket.IO WebSockets
    - Sidebar with conversation list
    - Message history loaded from API on mount
    - Auto-scroll to newest messages
-->
<template>
    <div class="chat-page">
        <!-- Sidebar -->
        <aside class="chat-sidebar">
            <!-- Rooms -->
            <div class="sidebar-section">
                <h4 class="sidebar-title">💬 Rooms</h4>
                <div class="room-list">
                    <button
                        v-for="r in rooms" :key="r"
                        class="room-item"
                        :class="{ active: currentRoom === r }"
                        @click="joinRoom(r)"
                    >
                        <span class="room-hash">#</span>
                        <span class="room-name">{{ r }}</span>
                        <span v-if="currentRoom === r" class="room-active-dot"></span>
                    </button>
                </div>
            </div>

            <!-- Online Users -->
            <div class="sidebar-section">
                <h4 class="sidebar-title">
                    🟢 Online
                    <span class="online-count">{{ onlineUsers.length }}</span>
                </h4>
                <div class="user-list">
                    <div v-for="(u, i) in onlineUsers" :key="i" class="user-item">
                        <div class="user-dot"></div>
                        <span class="user-label">{{ u.name }}</span>
                        <span v-if="u.room" class="user-room">{{ u.room }}</span>
                    </div>
                    <div v-if="onlineUsers.length === 0" class="user-item empty">
                        No users online
                    </div>
                </div>
            </div>
        </aside>

        <!-- Main Chat Area -->
        <main class="chat-main">
            <!-- Room Header -->
            <div class="chat-header">
                <div class="header-info">
                    <span class="header-hash">#</span>
                    <span class="header-room">{{ currentRoom }}</span>
                </div>
                <span class="header-members">{{ usersInCurrentRoom.length }} in room</span>
            </div>

            <!-- Messages -->
            <div class="messages-area" ref="messagesContainer">
                <div v-if="messages.length === 0" class="empty-chat">
                    <div class="empty-icon">💬</div>
                    <p>No messages yet</p>
                    <span>Start the conversation in <strong>#{{ currentRoom }}</strong></span>
                </div>
                <!--use template v-for instead of div v-for to avoid nested div-->
                <template v-for="(msg, i) in messages" :key="i">
                    <!-- Date separator (optional) -->
                    <div v-if="showDateSep(i)" class="date-separator">
                        <span>{{ formatDateSep(msg.createdAt) }}</span>
                    </div>

                    <div class="message-row" :class="{ own: msg.fromName === userName }">
                        <!-- Avatar -->
                        <div v-if="!msg.fromAvatar" class="msg-avatar" :style="avatarColor(msg.fromName)">
                            {{ initial(msg.fromName) }}
                        </div>
                        <img v-else :src="msg.fromAvatar.startsWith('/') ? 'http://localhost:5000' + msg.fromAvatar : msg.fromAvatar" class="msg-avatar msg-avatar-img" />

                        <div class="msg-content">
                            <div class="msg-meta" v-if="msg.fromName !== userName">
                                <span class="msg-author">{{ msg.fromName }}</span>
                                <span class="msg-time">{{ formatTime(msg.createdAt) }}</span>
                            </div>
                            <div class="msg-bubble" :class="{ own: msg.fromName === userName }">
                                {{ msg.text }}
                            </div>
                            <span v-if="msg.fromName === userName" class="msg-time own-time">{{ formatTime(msg.createdAt) }}</span>
                        </div>
                    </div>
                </template>
            </div>

            <!-- Input -->
            <div class="chat-input-area">
                <!-- v-mode for two way data binding, sync-->
                <input
                    type="text"
                    v-model="newMessage"
                    placeholder="Type a message..."
                    @keyup.enter="sendMessage"
                    :disabled="!currentRoom"
                    class="chat-input"
                />
                <button class="send-btn" @click="sendMessage" :disabled="!currentRoom || !newMessage.trim()">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <line x1="22" y1="2" x2="11" y2="13"></line>
                        <polygon points="22 2 15 22 11 13 2 9 22 2"></polygon>
                    </svg>
                </button>
            </div>
        </main>
    </div>
</template>

<script>
import { connectSocket } from '../services/socket';
import { auth } from '../../api/auth';
import { getConfig } from '../services/config'; // Phase 18: Domain config

export default { // export defaul for import with any name
    name: 'chat', // name displaying component tree VueDevTools
    data() { // Function Object. Return fresh state per component instance
        const config = getConfig();
        return {
            socket: null,
            rooms: config.categories, // Phase 18: Dynamic rooms from config
            currentRoom: config.categories[0] || 'General',
            messages: [],
            newMessage: '',
            onlineUsers: [],
            userName: auth.getUser()?.name || 'User'
        };
    },
    computed: { // cached getter, only recompute when onlineUsers or currentRoom changes
        usersInCurrentRoom() {
            return this.onlineUsers.filter(u => u.room === this.currentRoom);
        }
    },
    methods: { // Object function. Recalculate every time they're called
        joinRoom(room) {
            if (this.currentRoom === room) return;
            if (this.currentRoom && this.socket) {
                this.socket.emit('chat:leave', { room: this.currentRoom });
            }
            this.currentRoom = room;
            this.messages = [];
            if (this.socket) {
                this.socket.emit('chat:join', { room });
            }
        },
        sendMessage() {
            if (!this.newMessage.trim() || !this.socket) return;
            this.socket.emit('chat:message', {
                room: this.currentRoom,
                text: this.newMessage.trim()
            });
            this.newMessage = '';
        },
        formatTime(timestamp) {
            if (!timestamp) return '';
            return new Date(timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        },
        formatDateSep(timestamp) {
            if (!timestamp) return '';
            const d = new Date(timestamp);
            const today = new Date();
            if (d.toDateString() === today.toDateString()) return 'Today';
            const yesterday = new Date(today);
            yesterday.setDate(yesterday.getDate() - 1);
            if (d.toDateString() === yesterday.toDateString()) return 'Yesterday';
            return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
        },
        showDateSep(index) {
            if (index === 0) return true;
            const curr = new Date(this.messages[index].createdAt).toDateString();
            const prev = new Date(this.messages[index - 1].createdAt).toDateString();
            return curr !== prev;
        },
        initial(name) {
            return name ? name[0].toUpperCase() : '?';
        },
        avatarColor(name) {
            // Deterministic color from name hash
            let hash = 0;
            for (let i = 0; i < name.length; i++) hash = name.charCodeAt(i) + ((hash << 5) - hash);
            const hue = Math.abs(hash % 360);
            return { background: `hsl(${hue}, 55%, 45%)` };
        },
        scrollToBottom() {
            this.$nextTick(() => {
                const c = this.$refs.messagesContainer;
                if (c) c.scrollTop = c.scrollHeight;
            });
        }
    },
    mounted() { // Run when DOM is ready
        this.socket = connectSocket();
        if (!this.socket) return;
        this.socket.emit('chat:join', { room: this.currentRoom });

        this.socket.on('chat:history', (history) => {
            this.messages = history;
            this.scrollToBottom();
        });
        this.socket.on('chat:message', (msg) => {
            this.messages.push(msg);
            this.scrollToBottom();
        });
        this.socket.on('users:online', (users) => {
            this.onlineUsers = users;
        });
    },
    beforeUnmount() { // Run before component is removed from DOM
        if (this.socket && this.currentRoom) {
            this.socket.emit('chat:leave', { room: this.currentRoom });
        }
        if (this.socket) {
            this.socket.off('chat:history');
            this.socket.off('chat:message');
            this.socket.off('users:online');
        }
    }
};
</script>

<style scoped>
/* ── Layout ── */
.chat-page {
    display: flex;
    height: calc(100vh - 80px);
    gap: 0;
    border-radius: 16px;
    overflow: hidden;
    border: 1px solid var(--border, rgba(255,255,255,0.06));
    background: var(--card-bg, rgba(255,255,255,0.02));
}

/* ── Sidebar ── */
.chat-sidebar {
    width: 240px;
    flex-shrink: 0;
    background: rgba(0,0,0,0.15);
    border-right: 1px solid var(--border, rgba(255,255,255,0.06));
    display: flex;
    flex-direction: column;
    overflow-y: auto;
}
.sidebar-section {
    padding: 16px;
    border-bottom: 1px solid var(--border, rgba(255,255,255,0.04));
}
.sidebar-section:last-child { border-bottom: none; }
.sidebar-title {
    font-size: 0.72em;
    text-transform: uppercase;
    letter-spacing: 0.08em;
    font-weight: 700;
    opacity: 0.5;
    margin: 0 0 10px 0;
    display: flex;
    align-items: center;
    gap: 6px;
}
.online-count {
    background: rgba(74,222,128,0.15);
    color: #4ade80;
    font-size: 0.9em;
    padding: 1px 7px;
    border-radius: 8px;
    font-weight: 600;
}

/* Rooms */
.room-list { display: flex; flex-direction: column; gap: 2px; }
.room-item {
    display: flex;
    align-items: center;
    gap: 6px;
    padding: 8px 10px;
    border: none;
    border-radius: 8px;
    background: transparent;
    color: inherit;
    cursor: pointer;
    font-size: 0.88em;
    font-family: inherit;
    transition: all 0.15s;
    text-align: left;
    opacity: 0.6;
}
.room-item:hover { background: rgba(255,255,255,0.05); opacity: 0.9; }
.room-item.active {
    background: rgba(var(--primary-values, 59,130,246), 0.12);
    opacity: 1;
    font-weight: 600;
}
.room-hash {
    font-weight: 700;
    opacity: 0.4;
    font-size: 1.1em;
}
.room-active-dot {
    width: 6px; height: 6px;
    border-radius: 50%;
    background: #4ade80;
    margin-left: auto;
}

/* Users */
.user-list { display: flex; flex-direction: column; gap: 4px; }
.user-item {
    display: flex;
    align-items: center;
    gap: 8px;
    font-size: 0.82em;
    padding: 4px 0;
}
.user-item.empty { opacity: 0.4; font-style: italic; }
.user-dot {
    width: 7px; height: 7px;
    border-radius: 50%;
    background: #4ade80;
    flex-shrink: 0;
}
.user-label { opacity: 0.8; }
.user-room {
    margin-left: auto;
    font-size: 0.85em;
    opacity: 0.35;
}

/* ── Main Chat ── */
.chat-main {
    flex: 1;
    display: flex;
    flex-direction: column;
    min-width: 0;
}

/* Header */
.chat-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 14px 20px;
    border-bottom: 1px solid var(--border, rgba(255,255,255,0.06));
    flex-shrink: 0;
}
.header-info {
    display: flex;
    align-items: center;
    gap: 4px;
}
.header-hash {
    font-size: 1.2em;
    font-weight: 800;
    opacity: 0.3;
}
.header-room {
    font-size: 1.05em;
    font-weight: 700;
}
.header-members {
    font-size: 0.78em;
    opacity: 0.4;
}

/* ── Messages ── */
.messages-area {
    flex: 1;
    overflow-y: auto;
    padding: 16px 20px;
    display: flex;
    flex-direction: column;
    gap: 4px;
}
.empty-chat {
    flex: 1;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    opacity: 0.4;
    text-align: center;
}
.empty-icon { font-size: 2.5em; margin-bottom: 8px; }
.empty-chat p { font-size: 1em; margin: 0 0 4px 0; font-weight: 600; }
.empty-chat span { font-size: 0.85em; }

/* Date separator */
.date-separator {
    text-align: center;
    margin: 12px 0;
}
.date-separator span {
    font-size: 0.7em;
    text-transform: uppercase;
    letter-spacing: 0.06em;
    font-weight: 600;
    opacity: 0.3;
    background: var(--card-bg, rgba(0,0,0,0.2));
    padding: 3px 12px;
    border-radius: 8px;
}

/* Message row */
.message-row {
    display: flex;
    align-items: flex-start;
    gap: 10px;
    max-width: 75%;
    animation: msgIn 0.2s ease;
}
.message-row.own {
    margin-left: auto;
    flex-direction: row-reverse;
}

@keyframes msgIn {
    from { opacity: 0; transform: translateY(6px); }
    to { opacity: 1; transform: translateY(0); }
}

.msg-avatar {
    width: 32px;
    height: 32px;
    border-radius: 50%;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 0.78em;
    font-weight: 700;
    color: #fff;
    flex-shrink: 0;
    margin-top: 4px;
}
img.msg-avatar-img {
    object-fit: cover;
}

.msg-content {
    display: flex;
    flex-direction: column;
    gap: 2px;
}
.msg-meta {
    display: flex;
    align-items: baseline;
    gap: 6px;
}
.msg-author {
    font-size: 0.78em;
    font-weight: 700;
    opacity: 0.7;
}
.msg-time {
    font-size: 0.68em;
    opacity: 0.3;
}
.own-time {
    text-align: right;
}

/* Bubbles */
.msg-bubble {
    padding: 8px 14px;
    border-radius: 14px 14px 14px 4px;
    background: rgba(255,255,255,0.06);
    font-size: 0.9em;
    line-height: 1.45;
    word-break: break-word;
}
.msg-bubble.own {
    background: linear-gradient(135deg, var(--primary, #3b82f6), rgba(var(--primary-values, 59,130,246), 0.7));
    color: #fff;
    border-radius: 14px 14px 4px 14px;
}

/* ── Input ── */
.chat-input-area {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 12px 16px;
    border-top: 1px solid var(--border, rgba(255,255,255,0.06));
    flex-shrink: 0;
}
.chat-input {
    flex: 1;
    padding: 10px 16px;
    border-radius: 20px;
    border: 1px solid var(--border, rgba(255,255,255,0.08));
    background: rgba(255,255,255,0.04);
    color: inherit;
    font-size: 0.9em;
    font-family: inherit;
    outline: none;
    transition: border-color 0.2s, box-shadow 0.2s;
}
.chat-input:focus {
    border-color: var(--primary, #3b82f6);
    box-shadow: 0 0 0 3px rgba(59,130,246,0.12);
}
.send-btn {
    width: 40px;
    height: 40px;
    border-radius: 50%;
    border: none;
    background: var(--primary, #3b82f6);
    color: #fff;
    cursor: pointer;
    display: flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
    transition: transform 0.15s, opacity 0.15s;
}
.send-btn:hover:not(:disabled) { transform: scale(1.08); }
.send-btn:disabled { opacity: 0.3; cursor: not-allowed; }

/* ── Responsive ── */
@media (max-width: 768px) {
    .chat-sidebar { width: 60px; }
    .sidebar-title, .room-name, .user-label, .user-room, .online-count { display: none; }
    .room-item { justify-content: center; padding: 10px; }
    .room-hash { opacity: 0.7; font-size: 1.3em; }
    .message-row { max-width: 90%; }
}
</style>
