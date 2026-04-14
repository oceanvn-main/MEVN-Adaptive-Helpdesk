<!--
  AdminPanel.vue — Admin-only user management page
  
  Role: Provides admin users with a full user management dashboard.
        Displays total users, agent/admin count, and a user list with 
        role selectors and delete buttons. Only accessible to admin role.
  
  Route: /admin
  
  Features:
    - User list with avatar, name, email, join date
    - Role dropdown to change user roles (viewer/agent/admin)
    - Delete user with confirmation dialog
    - Access denied screen for non-admin users
    - Role permissions legend
-->
<template>
    <div class="admin-page">
        <!-- Header -->
        <div class="page-header">
            <div>
                <h1 class="page-title"><i class="shield icon"></i> Admin Panel</h1>
                <p class="page-subtitle">Manage user accounts and assign roles</p>
            </div>
        </div>

        <!-- Access denied -->
        <div v-if="!isAdmin" class="access-denied">
            <i class="lock icon" style="font-size: 2em; opacity: 0.3; display: block; margin-bottom: 8px;"></i>
            <strong>Admin access required</strong>
            <p>Your role: <span class="role-badge">{{ currentUser?.role }}</span></p>
        </div>

        <template v-if="isAdmin">
            <!-- Stats -->
            <div class="stat-row">
                <div class="stat-card">
                    <div class="stat-icon">👥</div>
                    <div class="stat-value">{{ users.length }}</div>
                    <div class="stat-label">Total Users</div>
                </div>
                <div class="stat-card">
                    <div class="stat-icon">🛠️</div>
                    <div class="stat-value" style="color: #4ade80;">{{ agentCount }}</div>
                    <div class="stat-label">Agents / Admins</div>
                </div>
            </div>

            <!-- User List -->
            <div class="user-list">
                <div v-for="user in users" :key="user.id" class="user-row" :class="{ 'is-admin': user.role === 'admin' }">
                    <img
                        v-if="user.avatar"
                        :src="avatarUrl(user.avatar)"
                        class="user-avatar-img"
                    />
                    <div v-else class="user-avatar" :class="'role-' + user.role">
                        {{ userInitials(user.name) }}
                    </div>
                    <div class="user-info">
                        <div class="user-name-row">
                            <span class="user-name">{{ user.name }}</span>
                            <span v-if="user.id === currentUser.id || user.id === currentUser.id" class="you-badge">YOU</span>
                        </div>
                        <span class="user-email">{{ user.email }}</span>
                    </div>
                    <div class="user-joined">
                        <span class="joined-label">Joined</span>
                        {{ formatDate(user.createdAt) }}
                    </div>
                    <select
                        :value="user.role"
                        @change="changeRole(user, $event.target.value)"
                        :disabled="user.id === currentUser.id || user.id === currentUser.id"
                        class="role-select"
                    >
                        <option value="viewer">👁️ Viewer</option>
                        <option value="agent">🛠️ Agent</option>
                        <option value="admin">🛡️ Admin</option>
                    </select>
                    <button
                        class="delete-btn"
                        @click="onDelete(user)"
                        :disabled="user.id === currentUser.id || user.id === currentUser.id"
                        title="Delete user"
                    >
                        <i class="trash icon"></i>
                    </button>
                </div>
                <div v-if="users.length === 0" class="empty-state">No users found</div>
            </div>

            <!-- Role Legend -->
            <div class="legend-card">
                <h4 class="legend-title">Role Permissions</h4>
                <div class="legend-items">
                    <div class="legend-item">
                        <span class="legend-icon">🛡️</span>
                        <div><strong>Admin</strong> — Full access. Manage users, assign roles, delete tickets.</div>
                    </div>
                    <div class="legend-item">
                        <span class="legend-icon">🛠️</span>
                        <div><strong>Agent</strong> — Answer tickets, get assigned, receive notifications.</div>
                    </div>
                    <div class="legend-item">
                        <span class="legend-icon">👁️</span>
                        <div><strong>Viewer</strong> — Create tickets, view entries. Default for new accounts.</div>
                    </div>
                </div>
            </div>
        </template>
    </div>
</template>

<script>
import { api } from '../../api/helpers';
import { auth } from '../../api/auth';
import { toast } from '../services/toast';

export default {
    name: 'AdminPanel',
    data() {
        return {
            users: [],
            currentUser: auth.getUser()
        };
    },
    computed: {
        isAdmin() {
            return this.currentUser && this.currentUser.role === 'admin';
        },
        agentCount() {
            return this.users.filter(u => u.role === 'agent' || u.role === 'admin').length;
        }
    },
    async mounted() {
        if (this.isAdmin) {
            await this.loadUsers();
        }
    },
    methods: {
        async loadUsers() {
            const data = await api.getUsers();
            if (data) this.users = data;
        },
        async changeRole(user, newRole) {
            const result = await api.updateUserRole(user.id, newRole);
            if (result) {
                user.role = result.role;
                toast.success(`${user.name} → ${newRole}`);
            } else {
                toast.error('Failed to update role');
            }
        },
        async onDelete(user) {
            if (!confirm(`Delete user "${user.name}"? This cannot be undone.`)) return;

            const result = await api.deleteUser(user.id);
            if (result) {
                this.users = this.users.filter(u => u.id !== user.id);
                toast.success(`${user.name} deleted`);
            } else {
                toast.error('Failed to delete user');
            }
        },
        userInitials(name) {
            if (!name) return '?';
            return name.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2);
        },
        formatDate(dateStr) {
            if (!dateStr) return '';
            return new Date(dateStr).toLocaleDateString();
        },
        //Convert into full URL brower can load
        avatarUrl(path) {
            if (!path) return '';
            if (path.startsWith('http')) return path;
            return `http://localhost:5000${path}`;
        }
    }
};
</script>

<style scoped>
/* ── Header ── */
.page-header { margin-bottom: 24px; }
.page-title {
    font-size: 1.5em;
    font-weight: 700;
    display: flex;
    align-items: center;
    gap: 8px;
    margin: 0 0 4px 0;
}
.page-title i.icon { opacity: 0.5; margin: 0 !important; }
.page-subtitle { font-size: 0.88em; opacity: 0.4; margin: 0; }

/* Access Denied */
.access-denied {
    text-align: center;
    padding: 60px;
    background: rgba(239,68,68,0.05);
    border: 1px solid rgba(239,68,68,0.15);
    border-radius: 14px;
    color: #f87171;
}
.role-badge {
    padding: 2px 10px;
    border-radius: 8px;
    background: rgba(255,255,255,0.08);
    font-weight: 600;
}

/* ── Stat Row ── */
.stat-row {
    display: grid;
    grid-template-columns: repeat(2, 1fr);
    gap: 12px;
    margin-bottom: 20px;
}
.stat-card {
    background: var(--card-bg, rgba(255,255,255,0.03));
    border: 1px solid var(--border, rgba(255,255,255,0.06));
    border-radius: 14px;
    padding: 20px;
    text-align: center;
    transition: all 0.25s ease;
}
.stat-card:hover {
    border-color: rgba(255,255,255,0.12);
    transform: translateY(-2px);
}
.stat-icon { font-size: 1.4em; margin-bottom: 6px; }
.stat-value { font-size: 2em; font-weight: 700; line-height: 1.2; }
.stat-label { font-size: 0.72em; text-transform: uppercase; letter-spacing: 0.06em; opacity: 0.4; font-weight: 600; margin-top: 4px; }

/* ── User List ── */
.user-list {
    display: flex;
    flex-direction: column;
    gap: 6px;
    margin-bottom: 20px;
}
.user-row {
    display: flex;
    align-items: center;
    gap: 14px;
    padding: 14px 18px;
    background: var(--card-bg, rgba(255,255,255,0.03));
    border: 1px solid var(--border, rgba(255,255,255,0.06));
    border-radius: 12px;
    transition: all 0.2s ease;
}
.user-row:hover {
    border-color: rgba(255,255,255,0.1);
}
.user-row.is-admin {
    border-left: 3px solid #f87171;
}

/* Avatar */
.user-avatar {
    width: 36px;
    height: 36px;
    border-radius: 50%;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 0.7em;
    font-weight: 700;
    color: #fff;
    flex-shrink: 0;
}
.user-avatar.role-admin { background: linear-gradient(135deg, #ef4444, #dc2626); }
.user-avatar.role-agent { background: linear-gradient(135deg, #3b82f6, #2563eb); }
.user-avatar.role-viewer { background: linear-gradient(135deg, #6b7280, #4b5563); }
.user-avatar-img {
    width: 36px;
    height: 36px;
    border-radius: 50%;
    object-fit: cover;
    flex-shrink: 0;
    border: 2px solid rgba(255,255,255,0.1);
}

/* Info */
.user-info { flex: 1; min-width: 0; }
.user-name-row { display: flex; align-items: center; gap: 6px; }
.user-name { font-weight: 600; font-size: 0.95em; }
.you-badge {
    font-size: 0.6em;
    padding: 1px 6px;
    border-radius: 6px;
    background: rgba(var(--primary-values, 33,133,208), 0.15);
    color: var(--primary, #58a6ff);
    font-weight: 700;
    letter-spacing: 0.04em;
}
.user-email {
    font-size: 0.8em;
    opacity: 0.4;
}

/* Joined */
.user-joined {
    font-size: 0.8em;
    opacity: 0.4;
    text-align: right;
    min-width: 80px;
}
.joined-label {
    display: block;
    font-size: 0.7em;
    text-transform: uppercase;
    letter-spacing: 0.06em;
    opacity: 0.6;
}

/* Role Select */
.role-select {
    padding: 6px 10px !important;
    border-radius: 8px !important;
    border: 1px solid var(--border, rgba(255,255,255,0.1)) !important;
    background: rgba(255,255,255,0.04) !important;
    color: var(--text, #e1e4e8) !important;
    font-size: 0.85em !important;
    cursor: pointer;
    width: 130px !important;
}
.role-select:disabled {
    opacity: 0.3;
    cursor: not-allowed;
}

/* Delete Button */
.delete-btn {
    background: rgba(239,68,68,0.08) !important;
    border: 1px solid rgba(239,68,68,0.15) !important;
    border-radius: 8px;
    padding: 6px 10px;
    color: #f87171 !important;
    cursor: pointer;
    transition: all 0.2s ease;
}
.delete-btn:hover:not(:disabled) {
    background: rgba(239,68,68,0.2) !important;
}
.delete-btn:disabled {
    opacity: 0.2;
    cursor: not-allowed;
}
.delete-btn i.icon { margin: 0 !important; }

/* ── Legend Card ── */
.legend-card {
    background: var(--card-bg, rgba(255,255,255,0.03));
    border: 1px solid var(--border, rgba(255,255,255,0.06));
    border-radius: 14px;
    padding: 20px;
}
.legend-title {
    font-size: 0.95em;
    font-weight: 600;
    margin: 0 0 14px 0;
}
.legend-items { display: flex; flex-direction: column; gap: 10px; }
.legend-item {
    display: flex;
    align-items: flex-start;
    gap: 10px;
    font-size: 0.88em;
    opacity: 0.6;
    line-height: 1.5;
}
.legend-icon { font-size: 1.2em; flex-shrink: 0; }

/* ── Empty ── */
.empty-state {
    text-align: center;
    padding: 40px;
    opacity: 0.3;
}
</style>
