<!--
  Profile.vue — User profile and account settings page
  
  Role: Displays the current user's profile info (avatar, name, email, role,
        join date) with edit capabilities. Supports avatar upload with 
        preview/confirm flow, name change, and password change.
  
  Route: /profile (via navbar user name click)
  
  Features:
    - Avatar upload: click-to-browse, preview, confirm/cancel
    - Edit mode: change name and password (requires current password)
    - Activity summary: ticket count, answer count, entries created
    - Logout button
    - Responsive grid layout
-->
<template>
    <div class="profile-page">
        <!-- Header -->
        <div class="page-header">
            <h1 class="page-title"><i class="user icon"></i> My Profile</h1>
            <p class="page-subtitle">Your account information</p>
        </div>

        <!-- Profile Card -->
        <div class="profile-card">
            <div class="avatar-section">
                <div class="avatar-wrapper" @click="$refs.avatarInput.click()" title="Click to change avatar">
                    <img v-if="avatarUrl" :src="avatarUrl" class="profile-avatar-img" />
                    <div v-else class="profile-avatar" :class="'role-' + user.role">
                        {{ userInitials }}
                    </div>
                    <div class="avatar-overlay">📷</div>
                    <input type="file" ref="avatarInput" accept="image/*" style="display:none;" @change="onAvatarPick" />
                </div>
                <div class="avatar-info">
                    <h2 class="user-display-name">{{ user.name }}</h2>
                    <span class="role-pill" :class="'role-pill-' + user.role">{{ roleLabel }}</span>
                </div>
            </div>

            <!-- Avatar Preview Confirmation -->
            <div v-if="avatarPreview" class="avatar-confirm">
                <div class="avatar-confirm-inner">
                    <p class="confirm-title">Change avatar?</p>
                    <img :src="avatarPreview" class="avatar-preview-img" />
                    <div class="confirm-actions">
                        <button class="action-btn save-btn" @click="confirmAvatar" :disabled="avatarUploading">
                            <i :class="avatarUploading ? 'spinner loading icon' : 'check icon'"></i>
                            {{ avatarUploading ? 'Uploading...' : 'Accept' }}
                        </button>
                        <button class="action-btn cancel-btn" @click="cancelAvatar">Cancel</button>
                    </div>
                </div>
            </div>

            <!-- View Mode -->
            <div v-if="!editing" class="info-grid">
                <div class="info-item">
                    <span class="info-icon">📧</span>
                    <div>
                        <span class="info-label">Email</span>
                        <span class="info-value">{{ user.email }}</span>
                    </div>
                </div>
                <div class="info-item">
                    <span class="info-icon">🛡️</span>
                    <div>
                        <span class="info-label">Role</span>
                        <span class="info-value">{{ roleLabel }}</span>
                    </div>
                </div>
                <div class="info-item">
                    <span class="info-icon">🆔</span>
                    <div>
                        <span class="info-label">User ID</span>
                        <span class="info-value mono">{{ user.id }}</span>
                    </div>
                </div>
                <div class="info-item" v-if="user.createdAt">
                    <span class="info-icon">📅</span>
                    <div>
                        <span class="info-label">Joined</span>
                        <span class="info-value">{{ formatDate(user.createdAt) }}</span>
                    </div>
                </div>
            </div>

            <!-- Edit Mode -->
            <div v-else class="edit-form">
                <div class="form-group">
                    <label class="form-label">Display Name</label>
                    <input type="text" v-model="editForm.name" class="form-input" placeholder="Your name" />
                </div>
                <div class="form-divider">
                    <span>Change Password <em style="opacity:0.4;">(optional)</em></span>
                </div>
                <div class="form-group">
                    <label class="form-label">Current Password</label>
                    <input type="password" v-model="editForm.currentPassword" class="form-input" placeholder="Enter current password" />
                </div>
                <div class="form-group">
                    <label class="form-label">New Password</label>
                    <input type="password" v-model="editForm.newPassword" class="form-input" placeholder="Min 6 characters" />
                </div>
                <div v-if="editError" class="edit-error">
                    <i class="exclamation circle icon"></i> {{ editError }}
                </div>
                <div v-if="editSuccess" class="edit-success">
                    <i class="check circle icon"></i> {{ editSuccess }}
                </div>
            </div>

            <!-- Action buttons -->
            <div class="card-actions">
                <button v-if="!editing" class="action-btn edit-btn" @click="startEditing">
                    <i class="pencil icon"></i> Edit Profile
                </button>
                <template v-else>
                    <button class="action-btn save-btn" @click="saveProfile" :disabled="saving">
                        <i :class="saving ? 'spinner loading icon' : 'check icon'"></i>
                        {{ saving ? 'Saving...' : 'Save Changes' }}
                    </button>
                    <button class="action-btn cancel-btn" @click="cancelEditing">
                        Cancel
                    </button>
                </template>
            </div>
        </div>

        <!-- Activity Summary -->
        <div class="activity-card" v-if="activity">
            <h3 class="card-title"><i class="chart line icon"></i> Activity Summary</h3>
            <div class="activity-stats">
                <div class="activity-stat">
                    <div class="activity-number">{{ activity.ticketsCreated }}</div>
                    <div class="activity-label">Total Tickets</div>
                </div>
                <div class="activity-stat">
                    <div class="activity-number" style="color: #4ade80;">{{ activity.answersGiven }}</div>
                    <div class="activity-label">Total Answers</div>
                </div>
                <div class="activity-stat" v-if="user.role === 'admin'">
                    <div class="activity-number" style="color: #fbbf24;">{{ activity.entriesCreated }}</div>
                    <div class="activity-label">Entries Created</div>
                </div>
            </div>
        </div>

        <!-- Actions -->
        <div class="actions-card">
            <button class="action-btn logout-btn" @click="onLogout">
                <i class="sign out icon"></i> Log Out
            </button>
        </div>
    </div>
</template>

<script>
import { auth } from '../../api/auth';
import { api } from '../../api/helpers';
import { disconnectSocket } from '../services/socket';

export default {
    name: 'Profile',
    data() {
        return {
            user: auth.getUser() || {},
            activity: null,
            editing: false,
            saving: false,
            editError: '',
            editSuccess: '',
            avatarPreview: null,
            avatarFile: null,
            avatarUploading: false,
            editForm: {
                name: '',
                email: '',
                currentPassword: '',
                newPassword: ''
            }
        };
    },
    computed: {
        userInitials() {
            if (!this.user.name) return '?';
            return this.user.name.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2);
        },
        roleLabel() {
            const labels = { admin: 'Administrator', agent: 'Support Agent', viewer: 'Viewer' };
            return labels[this.user.role] || this.user.role || 'Unknown';
        },
        avatarUrl() {
            if (!this.user.avatar) return '';
            if (this.user.avatar.startsWith('/uploads')) return 'http://localhost:5000' + this.user.avatar;
            return this.user.avatar;
        }
    },
    async mounted() {
        const me = await api.getMe();
        if (me) {
            this.user = { ...this.user, ...me };
        }
        await this.loadActivity();
    },
    methods: {
        startEditing() {
            this.editForm.name = this.user.name;
            this.editForm.email = this.user.email;
            this.editForm.currentPassword = '';
            this.editForm.newPassword = '';
            this.editError = '';
            this.editSuccess = '';
            this.editing = true;
        },
        cancelEditing() {
            this.editing = false;
            this.editError = '';
            this.editSuccess = '';
        },
        async saveProfile() {
            this.editError = '';
            this.editSuccess = '';

            // Validate
            if (!this.editForm.name.trim()) {
                this.editError = 'Name cannot be empty';
                return;
            }
            if (this.editForm.newPassword && !this.editForm.currentPassword) {
                this.editError = 'Enter your current password to change it';
                return;
            }

            this.saving = true;
            try {
                const payload = {
                    name: this.editForm.name.trim()
                };
                if (this.editForm.newPassword) {
                    payload.currentPassword = this.editForm.currentPassword;
                    payload.newPassword = this.editForm.newPassword;
                }

                const result = await api.updateProfile(payload);
                if (result) {
                    // Update local state + localStorage
                    this.user = { ...this.user, ...result };
                    auth.setSession({
                        ...this.user,
                        token: auth.getToken()
                    });
                    this.editSuccess = 'Profile updated successfully!';
                    this.editForm.currentPassword = '';
                    this.editForm.newPassword = '';
                    setTimeout(() => {
                        this.editing = false;
                        this.editSuccess = '';
                    }, 1500);
                }
            } catch (err) {
                this.editError = err?.response?.data?.message || 'Failed to update profile';
            } finally {
                this.saving = false;
            }
        },
        onAvatarPick(event) {
            const file = event.target.files[0];
            if (!file) return;
            this.avatarFile = file;
            this.avatarPreview = URL.createObjectURL(file);
            event.target.value = '';
        },
        cancelAvatar() {
            if (this.avatarPreview) URL.revokeObjectURL(this.avatarPreview);
            this.avatarPreview = null;
            this.avatarFile = null;
        },
        async confirmAvatar() {
            if (!this.avatarFile) return;
            this.avatarUploading = true;
            try {
                const formData = new FormData();
                formData.append('image', this.avatarFile);
                const token = auth.getToken();
                const res = await fetch('http://localhost:5000/api/uploads', {
                    method: 'POST',
                    headers: { Authorization: `Bearer ${token}` },
                    body: formData
                });
                const data = await res.json();
                if (data.url) {
                    const result = await api.updateProfile({ avatar: data.url });
                    if (result) {
                        this.user = { ...this.user, ...result };
                        auth.setSession({ ...this.user, token: auth.getToken() });
                    }
                }
            } catch (err) {
                console.error('Avatar upload failed:', err);
            } finally {
                this.avatarUploading = false;
                this.cancelAvatar();
            }
        },
        async loadActivity() {
            try {
                const [tickets, stats] = await Promise.all([
                    api.getTickets({ limit: 1 }),
                    api.getStats()
                ]);
                this.activity = {
                    ticketsCreated: tickets?.total || 0,
                    answersGiven: 0,
                    entriesCreated: stats?.total || 0
                };
            } catch (e) {
                this.activity = { ticketsCreated: 0, answersGiven: 0, entriesCreated: 0 };
            }
        },
        formatDate(dateStr) {
            if (!dateStr) return 'N/A';
            return new Date(dateStr).toLocaleDateString('en-US', {
                year: 'numeric', month: 'long', day: 'numeric'
            });
        },
        onLogout() {
            auth.logout();
            disconnectSocket();
            this.$router.push('/login');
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

/* ── Profile Card ── */
.profile-card {
    background: var(--card-bg, rgba(255,255,255,0.03));
    border: 1px solid var(--border, rgba(255,255,255,0.06));
    border-radius: 16px;
    padding: 30px;
    margin-bottom: 16px;
}

/* Avatar */
.avatar-section {
    display: flex;
    align-items: center;
    gap: 20px;
    margin-bottom: 28px;
    padding-bottom: 24px;
    border-bottom: 1px solid var(--border, rgba(255,255,255,0.06));
}
.avatar-wrapper {
    position: relative;
    cursor: pointer;
    flex-shrink: 0;
}
.avatar-wrapper:hover .avatar-overlay {
    opacity: 1;
}
.profile-avatar-img {
    width: 72px;
    height: 72px;
    border-radius: 50%;
    object-fit: cover;
    border: 2px solid var(--border, rgba(255,255,255,0.1));
}
.avatar-overlay {
    position: absolute;
    inset: 0;
    width: 72px;
    height: 72px;
    border-radius: 50%;
    background: rgba(0,0,0,0.5);
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 1.3em;
    opacity: 0;
    transition: opacity 0.2s;
}
/* Avatar confirmation */
.avatar-confirm {
    margin-top: 12px;
    padding: 16px;
    background: rgba(255,255,255,0.03);
    border: 1px solid var(--border, rgba(255,255,255,0.08));
    border-radius: 12px;
}
.avatar-confirm-inner { text-align: center; }
.confirm-title {
    font-weight: 600;
    font-size: 0.9em;
    margin: 0 0 12px 0;
    opacity: 0.7;
}
.avatar-preview-img {
    width: 100px;
    height: 100px;
    border-radius: 50%;
    object-fit: cover;
    border: 3px solid var(--primary, #3b82f6);
    margin-bottom: 12px;
}
.confirm-actions {
    display: flex;
    justify-content: center;
    gap: 8px;
}
.profile-avatar {
    width: 72px;
    height: 72px;
    border-radius: 50%;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 1.4em;
    font-weight: 700;
    color: #fff;
    flex-shrink: 0;
}
.profile-avatar.role-admin { background: linear-gradient(135deg, #ef4444, #dc2626); }
.profile-avatar.role-agent { background: linear-gradient(135deg, #3b82f6, #2563eb); }
.profile-avatar.role-viewer { background: linear-gradient(135deg, #6b7280, #4b5563); }
.user-display-name { font-size: 1.4em; font-weight: 700; margin: 0 0 4px 0; }
.role-pill {
    font-size: 0.72em;
    padding: 3px 12px;
    border-radius: 12px;
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 0.06em;
}
.role-pill-admin { background: rgba(239,68,68,0.12); color: #f87171; }
.role-pill-agent { background: rgba(59,130,246,0.12); color: #60a5fa; }
.role-pill-viewer { background: rgba(107,114,128,0.12); color: #9ca3af; }

/* Info Grid */
.info-grid {
    display: grid;
    grid-template-columns: repeat(2, 1fr);
    gap: 16px;
}
.info-item {
    display: flex;
    align-items: flex-start;
    gap: 12px;
    padding: 14px 16px;
    background: rgba(255,255,255,0.02);
    border: 1px solid var(--border, rgba(255,255,255,0.04));
    border-radius: 10px;
}
.info-icon { font-size: 1.2em; flex-shrink: 0; margin-top: 2px; }
.info-label {
    display: block;
    font-size: 0.7em;
    text-transform: uppercase;
    letter-spacing: 0.06em;
    opacity: 0.4;
    font-weight: 600;
    margin-bottom: 2px;
}
.info-value {
    display: block;
    font-size: 0.92em;
    font-weight: 500;
}
.info-value.mono {
    font-family: 'JetBrains Mono', monospace;
    font-size: 0.78em;
    opacity: 0.6;
}

/* ── Edit Form ── */
.edit-form {
    display: flex;
    flex-direction: column;
    gap: 14px;
}
.form-group { display: flex; flex-direction: column; gap: 4px; }
.form-label {
    font-size: 0.72em;
    text-transform: uppercase;
    letter-spacing: 0.06em;
    opacity: 0.5;
    font-weight: 600;
}
.form-input {
    padding: 10px 14px;
    border-radius: 8px;
    border: 1px solid var(--border, rgba(255,255,255,0.1));
    background: rgba(255,255,255,0.04);
    color: inherit;
    font-size: 0.92em;
    font-family: inherit;
    outline: none;
    transition: border-color 0.2s, box-shadow 0.2s;
}
.form-input:focus {
    border-color: var(--primary, #3b82f6);
    box-shadow: 0 0 0 3px rgba(59,130,246,0.15);
}
.form-divider {
    font-size: 0.82em;
    font-weight: 600;
    padding: 10px 0 2px 0;
    border-top: 1px solid var(--border, rgba(255,255,255,0.06));
    margin-top: 4px;
}
.edit-error {
    padding: 10px 14px;
    border-radius: 8px;
    background: rgba(239,68,68,0.1);
    color: #f87171;
    font-size: 0.85em;
    font-weight: 500;
}
.edit-error i.icon { margin: 0 4px 0 0 !important; }
.edit-success {
    padding: 10px 14px;
    border-radius: 8px;
    background: rgba(74,222,128,0.1);
    color: #4ade80;
    font-size: 0.85em;
    font-weight: 500;
}
.edit-success i.icon { margin: 0 4px 0 0 !important; }

/* Card action buttons */
.card-actions {
    display: flex;
    gap: 8px;
    margin-top: 20px;
    padding-top: 16px;
    border-top: 1px solid var(--border, rgba(255,255,255,0.06));
}

/* ── Activity Card ── */
.activity-card {
    background: var(--card-bg, rgba(255,255,255,0.03));
    border: 1px solid var(--border, rgba(255,255,255,0.06));
    border-radius: 16px;
    padding: 24px 30px;
    margin-bottom: 16px;
}
.card-title {
    font-size: 0.95em;
    font-weight: 600;
    margin: 0 0 18px 0;
    display: flex;
    align-items: center;
    gap: 6px;
}
.card-title i.icon { opacity: 0.4; margin: 0 !important; }
.activity-stats {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 16px;
}
.activity-stat { text-align: center; }
.activity-number {
    font-size: 2em;
    font-weight: 700;
    line-height: 1.2;
}
.activity-label {
    font-size: 0.72em;
    text-transform: uppercase;
    letter-spacing: 0.06em;
    opacity: 0.4;
    font-weight: 600;
    margin-top: 4px;
}

/* ── Actions ── */
.actions-card {
    background: var(--card-bg, rgba(255,255,255,0.03));
    border: 1px solid var(--border, rgba(255,255,255,0.06));
    border-radius: 16px;
    padding: 20px 30px;
}
.action-btn {
    padding: 10px 24px;
    border-radius: 10px;
    border: none;
    font-weight: 600;
    font-size: 0.9em;
    cursor: pointer;
    transition: all 0.2s ease;
    display: inline-flex;
    align-items: center;
    gap: 6px;
}
.action-btn i.icon { margin: 0 !important; }
.action-btn:disabled { opacity: 0.5; cursor: not-allowed; }
.edit-btn {
    background: rgba(59,130,246,0.1);
    color: #60a5fa;
    border: 1px solid rgba(59,130,246,0.15);
}
.edit-btn:hover { background: rgba(59,130,246,0.2); transform: translateY(-1px); }
.save-btn {
    background: rgba(74,222,128,0.1);
    color: #4ade80;
    border: 1px solid rgba(74,222,128,0.15);
}
.save-btn:hover:not(:disabled) { background: rgba(74,222,128,0.2); transform: translateY(-1px); }
.cancel-btn {
    background: rgba(107,114,128,0.1);
    color: #9ca3af;
    border: 1px solid rgba(107,114,128,0.15);
}
.cancel-btn:hover { background: rgba(107,114,128,0.2); }
.logout-btn {
    background: rgba(239,68,68,0.1);
    color: #f87171;
    border: 1px solid rgba(239,68,68,0.15);
}
.logout-btn:hover {
    background: rgba(239,68,68,0.2);
    transform: translateY(-1px);
}

/* ── Responsive ── */
@media (max-width: 768px) {
    .info-grid { grid-template-columns: 1fr; }
    .activity-stats { grid-template-columns: 1fr; gap: 12px; }
}
</style>
