<!--
  App.vue — Root application component (loaded once at startup)
  
  Role: The top-level shell that wraps the entire application. Contains:
        1. Animated gradient mesh background
        2. Navbar with dynamic links based on auth state and user role
        3. <router-view> slot where all page views are rendered
        4. ToastContainer for global toast notifications
        5. Theme toggle (dark/light) and domain-aware branding
  
  Loaded by: main.js → mounted into #app in index.html
  
  Child components:
    - NotificationBell : Real-time notification icon in the navbar
    - ToastContainer   : Global floating toast messages
  
  Key behaviour:
    - Auth-aware: shows Login/Register when logged out, user menu when logged in
    - Role-aware: "Admin" link only visible to admin role
    - Domain-aware: navbar title and logo adapt to active preset (helpdesk/clinic)
    - Theme: persists dark/light mode preference via theme.js service
    - Responsive: mobile hamburger menu for small screens
-->
<template>
    <div id="app">

        <!-- Animated gradient mesh background 
        App.vue is loaded, once, at startup-->
        <div class="bg-mesh"></div>

        <!-- Modern Navbar -->
        <nav class="app-navbar">
            <div class="nav-inner">
                <!-- Brand -->
                <router-link to="/dashboard" class="nav-brand">
                <span class="brand-icon">{{ domainConfig.brand.icon }}</span>
                    <span class="brand-text">{{ domainConfig.brand.name }}</span>
                </router-link>

                <!-- Nav links -->
                <!-- If logged in: Show main links-->
                <div class="nav-links" v-if="isAuthenticated">
                    <router-link to="/dashboard" class="nav-link">
                        <i class="chart bar icon"></i><span>Dashboard</span>
                    </router-link>
                    <router-link to="/entries" class="nav-link" v-if="domainConfig.features.knowledgeBase">
                        <i class="book icon"></i><span>{{ domainConfig.labels.entries }}</span>
                    </router-link>
                    <router-link to="/tickets" class="nav-link">
                        <i class="ticket icon"></i><span>{{ domainConfig.labels.tickets }}</span>
                    </router-link>
                    <router-link v-if="userRole === 'admin'" to="/entries/new" class="nav-link">
                        <i class="plus icon"></i><span>New</span>
                    </router-link>
                    <router-link to="/chat" class="nav-link" v-if="domainConfig.features.chat">
                        <i class="comments icon"></i><span>Chat</span>
                    </router-link>
                    <router-link v-if="userRole === 'admin'" to="/admin" class="nav-link nav-admin">
                        <i class="shield icon"></i><span>Admin</span>
                    </router-link>
                </div>
                <!-- If NOT logged in: show login/register -->
                <div class="nav-links" v-else>
                    <router-link to="/login" class="nav-link">
                        <i class="sign in icon"></i><span>Login</span>
                    </router-link>
                    <router-link to="/register" class="nav-link">
                        <i class="user plus icon"></i><span>Register</span>
                    </router-link>
                </div>

                <!-- Right side -->
                <div class="nav-right" v-if="isAuthenticated">
                    <notification-bell />

                    <!-- User info -->
                    <router-link to="/profile" class="nav-user" title="View Profile">
                        <img v-if="userAvatar" :src="avatarFullUrl" class="user-avatar-img" />
                        <div v-else class="user-avatar">{{ userInitials }}</div>
                        <span class="user-name">{{ userName }}</span>
                        <span class="user-role-badge" :class="'role-' + userRole">{{ userRole }}</span>
                    </router-link>

                    <!-- Theme picker -->
                    <select v-model="currentTheme" @change="switchTheme" class="theme-select">
                        <option v-for="name in themeNames" :key="name" :value="name">
                            {{ name }}
                        </option>
                    </select>

                    <button class="nav-logout" @click="logout" title="Logout">
                        <i class="sign out icon"></i>
                    </button>
                </div>
            </div>
        </nav>

        <!-- WHERE THING WILL BE SWAPPED-->
        <!-- Main content with fade transition -->
        <main class="app-main">
            <router-view v-slot="{ Component }"> <!-- Get matched component -->
                <transition name="page-fade" mode="out-in"> <!-- Fade transition. out-in mean old pages fades out first, then new page fades in -->
                    <component :is="Component" /> <!-- Render whaterver componente the router mathced-->
                </transition>
            </router-view>
        </main>

        <!-- Toast notifications -->
        <toast-container />
    </div>
</template>

<script>
import { auth } from '../api/auth'; //Token/session management
import { api } from '../api/helpers'; // Api calls (getMe, ...)
import { getTheme, applyTheme, getThemeNames } from './services/theme'; // Theme management
import { loadConfig, getConfig } from './services/config'; // Phase 18: Domain config
import { disconnectSocket } from './services/socket'; // Clean up socket connection on logout
import ToastContainer from './components/ToastContainer.vue'; // Toast notifications
import NotificationBell from './components/NotificationBell.vue'; // Notification bell

export default {
    name: 'app',
    components: { // Register child components
        'toast-container': ToastContainer,
        'notification-bell': NotificationBell
    },
    data() { // A FUNCTION instead of object because object share the SAME data, we need FRESH data instead
        return {
            isAuthenticated: auth.isAuthenticated(), // !!localStorage.getItem('token') -> true/false
            userName: auth.getUser()?.name || '', // Get user name from localStorage. Access .name safely.
            userRole: auth.getUser()?.role || '', // Get user role from localStorage
            userAvatar: auth.getUser()?.avatar || '', // Get user avatar from localStorage
            currentTheme: getTheme(), // Get current theme from localStorage
            themeNames: getThemeNames(), // Get all theme names from localStorage
            domainConfig: getConfig() // Phase 18: Domain config (sync fallback until API loads)
        };
    },
    computed: {
        userInitials() {
            if (!this.userName) return '?';
            return this.userName.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2); //Take first 2 character as the display name of avatar
        },
        avatarFullUrl() {
            if (!this.userAvatar) return '';
            if (this.userAvatar.startsWith('/uploads')) return 'http://localhost:5000' + this.userAvatar;
            return this.userAvatar;
        }
    },
    async mounted() {
        // Phase 18: Load domain config from API
        this.domainConfig = await loadConfig();

        // Apply saved theme on startup
        applyTheme(this.currentTheme);

        // Sync user data from server (handles promotions / avatar changes without re-login)
        if (this.isAuthenticated) { // Only ask server if token exist
            const me = await api.getMe();
            if (me) {
                const stored = auth.getUser();
                if (stored && (stored.role !== me.role || stored.avatar !== me.avatar)) { // Only write if thing changed
                    auth.setSession({ ...stored, ...me, token: auth.getToken() });
                    this.userName = me.name || stored.name;
                    this.userRole = me.role;
                    this.userAvatar = me.avatar || '';
                }
            }
        }
    },
    watch: { // Every time the URL changes, run this function
        // URL changes -> wath `$route` fires
        // Update navbar when route changes (e.g. after login/logout)
        '$route'() {
            this.isAuthenticated = auth.isAuthenticated();
            this.userName = auth.getUser()?.name || '';
            this.userRole = auth.getUser()?.role || '';
            this.userAvatar = auth.getUser()?.avatar || '';
        }
    },
    methods: { //Actions triggered by user interaction
        logout() {
            auth.logout();
            disconnectSocket(); // Sever the persistent websocket connection
            this.isAuthenticated = false;
            this.userName = '';
            this.userRole = '';
            this.userAvatar = '';
            this.$router.push('/login');
        },
        switchTheme() {
            applyTheme(this.currentTheme);
        }
    }
};
</script>

<style>
/* ==========================================
   GLOBAL DESIGN SYSTEM
   Modern glassmorphism, Inter font, smooth
   transitions, animated background mesh.
   ========================================== */

/* ── Reset & Typography ── */
*, *::before, *::after {
    box-sizing: border-box;
}

body {
    font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif !important;
    background-color: var(--bg, #0f1117) !important;
    color: var(--text, #e1e4e8) !important;
    margin: 0;
    padding: 0;
    min-height: 100vh;
    transition: background-color 0.4s ease, color 0.4s ease;
    -webkit-font-smoothing: antialiased;
    -moz-osx-font-smoothing: grayscale;
}

code, pre, .mono {
    font-family: 'JetBrains Mono', 'Fira Code', monospace !important;
}

/* ── Animated Background Mesh ── */
.bg-mesh {
    position: fixed;
    top: 0; left: 0; right: 0; bottom: 0;
    z-index: -1;
    background:
        radial-gradient(ellipse at 20% 50%, rgba(var(--primary-values, 33,133,208), 0.08) 0%, transparent 50%),
        radial-gradient(ellipse at 80% 20%, rgba(var(--primary-values, 33,133,208), 0.05) 0%, transparent 50%),
        radial-gradient(ellipse at 60% 80%, rgba(120, 80, 200, 0.04) 0%, transparent 50%);
    animation: mesh-drift 20s ease-in-out infinite alternate;
}

@keyframes mesh-drift {
    0% { transform: translate(0, 0) scale(1); }
    100% { transform: translate(-20px, -10px) scale(1.05); }
}

/* ── Navbar ── */
.app-navbar {
    position: sticky;
    top: 0;
    z-index: 100;
    backdrop-filter: blur(16px) saturate(180%);
    -webkit-backdrop-filter: blur(16px) saturate(180%);
    /* Use dynamic theme variable instead of hardcoded dark background */
    background: rgba(var(--bg-values, 15,17,23), 0.85);
    border-bottom: 1px solid var(--border, rgba(255,255,255,0.06));
    padding: 0 24px;
    transition: background 0.3s ease, border-color 0.3s ease;
}

.nav-inner {
    max-width: 1200px;
    margin: 0 auto;
    display: flex;
    align-items: center;
    height: 56px;
    gap: 8px;
}

/* Brand */
.nav-brand {
    display: flex;
    align-items: center;
    gap: 8px;
    text-decoration: none;
    margin-right: 16px;
    flex-shrink: 0;
}
.brand-icon {
    font-size: 1.4em;
}
.brand-text {
    font-weight: 700;
    font-size: 1.1em;
    color: var(--text, #fff);
    letter-spacing: -0.02em;
}

/* Nav Links */
.nav-links {
    display: flex;
    align-items: center;
    gap: 2px;
    flex: 1;
}
.nav-link {
    display: flex;
    align-items: center;
    gap: 6px;
    padding: 6px 12px;
    border-radius: 8px;
    color: var(--text, rgba(255,255,255,0.6)) !important;
    opacity: 0.7;
    text-decoration: none;
    font-size: 0.87em;
    font-weight: 500;
    transition: all 0.2s ease;
    white-space: nowrap;
}
.nav-link i.icon {
    font-size: 0.95em;
    margin: 0 !important;
}
.nav-link:hover {
    opacity: 1;
    background: var(--hover, rgba(255,255,255,0.08));
}
.nav-link.router-link-active {
    color: var(--primary, #58a6ff) !important;
    background: rgba(var(--primary-values, 33,133,208), 0.12);
}
.nav-admin {
    color: rgba(255,180,100,0.7) !important;
}

/* Right Section */
.nav-right {
    display: flex;
    align-items: center;
    gap: 12px;
    margin-left: auto;
}

/* User Info */
.nav-user {
    display: flex;
    align-items: center;
    gap: 8px;
}
.user-avatar {
    width: 30px;
    height: 30px;
    border-radius: 50%;
    background: linear-gradient(135deg, var(--primary, #2185d0), rgba(var(--primary-values, 33,133,208), 0.6));
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 0.72em;
    font-weight: 700;
    color: #fff;
    letter-spacing: 0.02em;
}
.user-avatar-img {
    width: 30px;
    height: 30px;
    border-radius: 50%;
    object-fit: cover;
    border: 2px solid rgba(255,255,255,0.15);
}
.user-name {
    color: var(--text, rgba(255,255,255,0.8));
    font-size: 0.85em;
    font-weight: 500;
}
.user-role-badge {
    font-size: 0.68em;
    padding: 2px 7px;
    border-radius: 10px;
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 0.04em;
}
.role-admin { background: rgba(220, 50, 50, 0.2); color: #f87171; }
.role-agent { background: rgba(59, 130, 246, 0.2); color: #60a5fa; }
.role-viewer { background: rgba(255,255,255,0.1); color: rgba(255,255,255,0.5); }

/* Theme Picker */
.theme-select {
    background: var(--card-bg, rgba(255,255,255,0.08)) !important;
    color: var(--text, rgba(255,255,255,0.7)) !important;
    border: 1px solid var(--border, rgba(255,255,255,0.12)) !important;
    border-radius: 8px !important;
    padding: 5px 10px !important;
    font-size: 0.78em !important;
    cursor: pointer;
    outline: none;
    font-family: 'Inter', sans-serif;
    width: auto !important;
}
.theme-select option {
    background: #1e2030;
    color: #e1e4e8;
}

/* Logout Button */
.nav-logout {
    background: var(--card-bg, rgba(255,255,255,0.06)) !important;
    border: 1px solid var(--border, rgba(255,255,255,0.1)) !important;
    border-radius: 8px;
    padding: 6px 10px;
    color: var(--text, rgba(255,255,255,0.5)) !important;
    cursor: pointer;
    transition: all 0.2s ease;
    display: flex;
    align-items: center;
}
.nav-logout:hover {
    background: rgba(220, 50, 50, 0.15) !important;
    color: #f87171 !important;
    border-color: rgba(220, 50, 50, 0.3) !important;
}
.nav-logout i.icon {
    margin: 0 !important;
}

/* ── Main Content ── */
.app-main {
    max-width: 1000px;
    margin: 24px auto;
    padding: 0 24px;
}

/* Page transition */
.page-fade-enter-active {
    transition: opacity 0.25s ease, transform 0.25s ease;
}
.page-fade-leave-active {
    transition: opacity 0.15s ease;
}
.page-fade-enter-from {
    opacity: 0;
    transform: translateY(8px);
}
.page-fade-leave-to {
    opacity: 0;
}

/* ── Glassmorphism Card (reusable) ── */
.glass-card {
    backdrop-filter: blur(12px) saturate(160%);
    -webkit-backdrop-filter: blur(12px) saturate(160%);
    background: rgba(var(--card-rgb, 255,255,255), 0.05);
    border: 1px solid rgba(255,255,255,0.06);
    border-radius: 12px;
    padding: 20px;
    transition: all 0.25s ease;
}
.glass-card:hover {
    border-color: rgba(255,255,255,0.1);
    box-shadow: 0 4px 24px rgba(0,0,0,0.15);
}

/* ── Semantic UI Overrides ── */
.ui.segment {
    background: var(--card-bg, rgba(255,255,255,0.05)) !important;
    color: var(--text, #e1e4e8) !important;
    border: 1px solid var(--border, rgba(255,255,255,0.06)) !important;
    border-radius: 12px !important;
    box-shadow: 0 2px 8px rgba(0,0,0,0.08) !important;
    transition: all 0.25s ease;
}
.ui.segment:hover {
    box-shadow: 0 4px 16px rgba(0,0,0,0.12) !important;
}

.ui.table {
    background: var(--card-bg, rgba(255,255,255,0.03)) !important;
    color: var(--text, #e1e4e8) !important;
    border: 1px solid var(--border, rgba(255,255,255,0.06)) !important;
    border-radius: 12px !important;
    overflow: hidden;
}
.ui.table thead th {
    background: rgba(var(--primary-values, 33,133,208), 0.1) !important;
    color: var(--text, #e1e4e8) !important;
    border-color: var(--border, rgba(255,255,255,0.06)) !important;
    font-weight: 600;
    font-size: 0.85em;
    text-transform: uppercase;
    letter-spacing: 0.04em;
}
.ui.table tbody tr {
    background: transparent !important;
    color: var(--text, #e1e4e8) !important;
    transition: background 0.2s ease;
}
.ui.table tbody tr:hover {
    background: var(--hover, rgba(var(--primary-values, 33,133,208), 0.06)) !important;
}
.ui.table td {
    color: var(--text, #e1e4e8) !important;
    border-color: var(--border, rgba(255,255,255,0.04)) !important;
}

/* Headers */
.ui.header, h1, h2, h3, h4, h5 {
    color: var(--text, #e1e4e8) !important;
    font-family: 'Inter', sans-serif !important;
    letter-spacing: -0.01em;
}
h1 { font-weight: 700; }
h2 { font-weight: 600; }
h3, h4, h5 { font-weight: 600; }

.ui.statistics .statistic > .value {
    color: var(--text, #e1e4e8) !important;
    font-family: 'Inter', sans-serif !important;
}
.ui.statistics .statistic > .label {
    color: var(--text, #e1e4e8) !important;
    opacity: 0.6;
    font-weight: 500;
    text-transform: uppercase;
    font-size: 0.75em !important;
    letter-spacing: 0.06em;
}

/* Forms + Inputs */
.ui.form .field > label {
    color: var(--text, #e1e4e8) !important;
    font-weight: 600;
    font-size: 0.88em;
    margin-bottom: 6px;
}

.ui.form input, .ui.form textarea, .ui.form select,
input, textarea, select {
    background: var(--card-bg, rgba(255,255,255,0.04)) !important;
    color: var(--text, #e1e4e8) !important;
    border: 1px solid var(--border, rgba(255,255,255,0.1)) !important;
    border-radius: 8px !important;
    transition: border-color 0.2s ease, box-shadow 0.2s ease;
    font-family: 'Inter', sans-serif !important;
}
.ui.form input:focus, .ui.form textarea:focus, .ui.form select:focus,
input:focus, textarea:focus, select:focus {
    border-color: var(--primary, #58a6ff) !important;
    box-shadow: 0 0 0 3px rgba(var(--primary-values, 33,133,208), 0.15) !important;
    outline: none;
}

/* Messages */
.ui.message {
    background: var(--card-bg, rgba(255,255,255,0.04)) !important;
    color: var(--text, #e1e4e8) !important;
    border-radius: 10px !important;
    border: 1px solid var(--border, rgba(255,255,255,0.06)) !important;
}

/* Links */
a {
    color: var(--primary, #58a6ff);
    transition: color 0.2s ease;
}
a:hover {
    color: var(--primary, #79b8ff);
}

/* Secondary menu / tabs */
.ui.secondary.pointing.menu .item {
    color: var(--text, #e1e4e8) !important;
    font-weight: 500;
    border-radius: 8px 8px 0 0;
    transition: all 0.2s ease;
}
.ui.secondary.pointing.menu .active.item {
    color: var(--primary, #58a6ff) !important;
    border-color: var(--primary, #58a6ff) !important;
    font-weight: 600;
}
.ui.secondary.pointing.menu {
    border-color: var(--border, rgba(255,255,255,0.06)) !important;
}

/* Buttons */
.ui.button {
    color: var(--text, #e1e4e8) !important;
    background: var(--card-bg, rgba(255,255,255,0.06)) !important;
    border: 1px solid var(--border, rgba(255,255,255,0.1)) !important;
    border-radius: 8px !important;
    font-family: 'Inter', sans-serif !important;
    font-weight: 500;
    transition: all 0.2s ease;
}
.ui.button:hover {
    background: var(--hover, rgba(255,255,255,0.1)) !important;
    transform: translateY(-1px);
    box-shadow: 0 2px 8px rgba(0,0,0,0.15);
}

.ui.primary.button {
    color: #fff !important;
    background: linear-gradient(135deg, var(--primary, #2185d0), rgba(var(--primary-values, 33,133,208), 0.8)) !important;
    border: none !important;
    box-shadow: 0 2px 12px rgba(var(--primary-values, 33,133,208), 0.3);
}
.ui.primary.button:hover {
    box-shadow: 0 4px 20px rgba(var(--primary-values, 33,133,208), 0.4);
    transform: translateY(-1px);
}

.ui.button.red, .ui.button.green, .ui.button.blue,
.ui.button.teal, .ui.button.orange, .ui.button.yellow {
    color: #fff !important;
    border: none !important;
}

/* Labels / Badges */
.ui.label {
    border-radius: 8px !important;
    font-weight: 600;
    font-size: 0.78em !important;
    letter-spacing: 0.02em;
}

/* Pagination text */
span, p, div, strong {
    color: var(--text, #e1e4e8);
}

/* Divider */
.ui.divider {
    border-color: var(--border, rgba(255,255,255,0.06)) !important;
}

/* Dropdown */
.ui.dropdown .menu {
    background: var(--card-bg, #1e2030) !important;
    border: 1px solid var(--border, rgba(255,255,255,0.1)) !important;
    border-radius: 10px !important;
}
.ui.dropdown .menu .item {
    color: var(--text, #e1e4e8) !important;
}

/* ── Scrollbar ── */
::-webkit-scrollbar {
    width: 6px;
    height: 6px;
}
::-webkit-scrollbar-track {
    background: transparent;
}
::-webkit-scrollbar-thumb {
    background: rgba(var(--primary-values, 33,133,208), 0.25);
    border-radius: 10px;
}
::-webkit-scrollbar-thumb:hover {
    background: rgba(var(--primary-values, 33,133,208), 0.45);
}

/* ── Utility: fixed-width overrides (remove old) ── */
input {
    width: auto;
}
div.label {
    width: auto;
}
div.input {
    margin-bottom: 10px;
}
button.ui.button {
    margin-top: 0;
    display: inline-flex;
}

/* ── Selection color ── */
::selection {
    background: rgba(var(--primary-values, 33,133,208), 0.3);
    color: #fff;
}
</style>
