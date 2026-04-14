<!--
  Dashboard.vue — Main analytics dashboard (landing page)
  
  Role: The home page of the application. Displays entry statistics,
        ticket analytics, category breakdowns, recent activity, and
        trending tags. Reads domain config for dynamic category colors/icons.
  
  Route: / (home)
  
  Features:
    - Entry stats: total count, category breakdown, priority distribution
    - Ticket analytics: open/resolved/closed counts, agent workload
    - Recent activity feed with real-time Socket.IO updates
    - Trending tags section
    - Domain-aware: colors and icons adapt to active preset (helpdesk/clinic)
-->
<template>
    <div class="dashboard">
        <!-- Header -->
        <div class="dash-header">
            <div>
                <h1 class="dash-title"><i class="chart bar icon"></i> Dashboard</h1>
                <p class="dash-subtitle">{{ domainConfig.brand.name }} Analytics Overview</p>
            </div>
        </div>

        <!-- ENTRY STATS                      -->
        <!-- Stats Cards -->
        <div class="stat-grid">
            <div class="stat-card">
                <div class="stat-icon">📊</div>
                <!--Instead of document.querySelector('.stat-value').textContent = newValue. we use {{  }}-->
                <div class="stat-value">{{ stats.total || 0 }}</div>
                <div class="stat-label">Total Entries</div>
            </div>
            <div class="stat-card" v-for="(count, category) in stats.byCategory" :key="category">
                <div class="stat-icon">{{ categoryIcons[category] || '📁' }}</div>
                <div class="stat-value" :style="{ color: categoryColors[category] }">{{ count }}</div>
                <div class="stat-label">{{ category }}</div>
            </div>
        </div>

        <!-- Charts Row -->
        <div class="charts-row">
            <div class="chart-card">
                <h3 class="card-title"><i class="tags icon"></i> Entries by Category</h3>
                <div class="chart-container">
                    <!--Using imported Vue component (Bar) -->
                    <!-- : is shorthand for v-bind: . This mean passing the JV categoryChartData as properties named data to <bar> component -->
                    <Bar v-if="categoryChartReady" :data="categoryChartData" :options="barOptions" />
                </div>
            </div>
            <div class="chart-card">
                <h3 class="card-title"><i class="flag icon"></i> Priority Distribution</h3>
                <div class="chart-container">
                    <Doughnut v-if="priorityChartReady" :data="priorityChartData" :options="doughnutOptions" />
                </div>
            </div>
        </div>

        <!-- Recent Activity -->
        <div class="content-card">
            <h3 class="card-title"><i class="clock icon"></i> Recent Activity</h3>
            <div class="activity-list">
                <!--key is special attribute that are not properties -->
                <div class="activity-row" v-for="entry in stats.recent" :key="entry.id">
                    <!-- :to="'/entries/' + entry.id" Dynamic build URL. If entry.id is "abd" it navigate to /entries/abd-->
                    <!--<router-link> renders as an <a> tag in client-side navigation (no full page reload)-->
                    <!-- because it uses <a> tag, {{ entry.category }} will be clickable-->
                    <router-link :to="'/entries/' + entry.id" class="activity-key">{{ entry.key }}</router-link>
                    <span class="activity-cat" :style="{ color: categoryColors[entry.category] }">{{ entry.category }}</span>
                    <span class="priority-pill" :class="'priority-' + (entry.priority || '').toLowerCase()">{{ entry.priority }}</span>
                    <span class="activity-date">{{ formatDate(entry.createdAt) }}</span>
                </div>
                <div v-if="!stats.recent || stats.recent.length === 0" class="empty-state">
                    No entries yet
                </div>
            </div>
        </div>

        <!-- TICKET ANALYTICS   -->
        <div class="section-divider">
            <h2 class="section-heading"><i class="ticket icon"></i> Ticket Analytics</h2>
            <p class="section-sub">Support ticket insights & agent performance</p>
        </div>

        <!-- Ticket Summary Cards -->
        <div class="stat-grid">
            <div class="stat-card">
                <div class="stat-icon">🎫</div>
                <div class="stat-value">{{ ticketStats.total || 0 }}</div>
                <div class="stat-label">Total Tickets</div>
            </div>
            <div class="stat-card">
                <div class="stat-icon">📬</div>
                <div class="stat-value" style="color: #60a5fa;">{{ ticketStats.openThisWeek || 0 }}</div>
                <div class="stat-label">Opened This Week</div>
            </div>
            <div class="stat-card">
                <div class="stat-icon">✅</div>
                <div class="stat-value" style="color: #4ade80;">{{ ticketStats.resolvedThisWeek || 0 }}</div>
                <div class="stat-label">Resolved This Week</div>
            </div>
            <div class="stat-card">
                <div class="stat-icon">⏱️</div>
                <div class="stat-value" style="color: #c084fc;">{{ ticketStats.avgResolutionHours || 0 }}h</div>
                <div class="stat-label">Avg Resolution</div>
            </div>
        </div>

        <!-- Ticket Charts Row -->
        <div class="charts-row">
            <div class="chart-card">
                <h3 class="card-title"><i class="circle notch icon"></i> Ticket Status</h3>
                <div class="chart-container">
                    <Doughnut v-if="ticketStatusReady" :data="ticketStatusChartData" :options="doughnutOptions" />
                </div>
            </div>
            <div class="chart-card">
                <h3 class="card-title"><i class="folder icon"></i> Tickets by Category</h3>
                <div class="chart-container">
                    <Bar v-if="ticketCategoryReady" :data="ticketCategoryChartData" :options="barOptions" />
                </div>
            </div>
        </div>

        <!-- Trending Tags + Agent Leaderboard -->
        <div class="charts-row">
            <!-- Trending Tags -->
            <div class="content-card">
                <h3 class="card-title"><i class="fire icon"></i> Trending Tags</h3>
                <div v-if="ticketStats.trendingTags && ticketStats.trendingTags.length > 0">
                    <div v-for="tag in ticketStats.trendingTags" :key="tag.tag" class="tag-bar-row">
                        <span class="tag-label">{{ tag.tag }}</span>
                        <div class="tag-bar-track">
                            <div class="tag-bar-fill" :style="{ width: tagBarWidth(tag.count) }"></div>
                        </div>
                        <span class="tag-count">{{ tag.count }}</span>
                    </div>
                </div>
                <div v-else class="empty-state">No tags yet</div>
            </div>

            <!-- Agent Leaderboard -->
            <div class="content-card">
                <h3 class="card-title"><i class="trophy icon"></i> Agent Leaderboard</h3>
                <div v-if="ticketStats.agentLeaderboard && ticketStats.agentLeaderboard.length > 0">
                    <div v-for="(agent, idx) in ticketStats.agentLeaderboard" :key="agent.name" class="leader-row">
                        <span class="leader-rank">
                            <span v-if="idx === 0">🥇</span>
                            <span v-else-if="idx === 1">🥈</span>
                            <span v-else-if="idx === 2">🥉</span>
                            <span v-else class="rank-num">{{ idx + 1 }}</span>
                        </span>
                        <span class="leader-name">{{ agent.name }}</span>
                        <span class="leader-stat resolved">{{ agent.resolved }} resolved</span>
                        <span class="leader-stat active">{{ agent.activeTickets }} active</span>
                    </div>
                </div>
                <div v-else class="empty-state">No agents yet</div>
            </div>
        </div>
    </div>
</template>

<script>
import { api } from '../../api/helpers';
import { connectSocket } from '../services/socket'; //Web Socketconnect for real-time update
import { getConfig } from '../services/config'; // Phase 18: Domain config
import { Bar, Doughnut } from 'vue-chartjs'; // Vue wrapper components for Chart.js
import {
    Chart as ChartJS,
    Title,
    Tooltip,
    Legend,
    BarElement,
    ArcElement,
    CategoryScale,
    LinearScale
} from 'chart.js';

// Register Chart.js components
ChartJS.register(Title, Tooltip, Legend, BarElement, ArcElement, CategoryScale, LinearScale); 

export default {
    name: 'Dashboard',
    components: { Bar, Doughnut },
    data() { //reactive state. Must be a function that return an object (NOT AN OBJECT ITSELF). Each instance gets fresh
        return {
            stats: {
                total: 0,
                byCategory: {},
                byPriority: {},
                recent: []
            },
            ticketStats: {
                total: 0,
                byStatus: {},
                byCategory: {},
                byPriority: {},
                recent: [],
                openThisWeek: 0,
                resolvedThisWeek: 0,
                avgResolutionHours: 0,
                agentLeaderboard: [],
                trendingTags: []
            },
            socket: null,
            //Read colors and icons from domain config
            domainConfig: getConfig(),
            categoryColors: getConfig().categoryColors || {},
            categoryIcons: getConfig().categoryIcons || {},
            priorityColors: getConfig().priorityColors || {},
            statusColors: getConfig().statusColors || {}
        };
    },
    computed: { // derived valued. Automatically reclaulate when dependencies change
        categoryChartReady() {
            return Object.keys(this.stats.byCategory).length > 0;
        },
        priorityChartReady() {
            return Object.keys(this.stats.byPriority).length > 0;
        },
        categoryChartData() {
            const labels = Object.keys(this.stats.byCategory);
            const data = Object.values(this.stats.byCategory);
            return {
                labels,
                datasets: [{
                    label: 'Entries',
                    data,
                    backgroundColor: labels.map(l => this.categoryColors[l] || '#9ca3af'),
                    borderRadius: 8,
                    barThickness: 40
                }]
            };
        },
        priorityChartData() {
            const labels = Object.keys(this.stats.byPriority);
            const data = Object.values(this.stats.byPriority);
            return {
                labels,
                datasets: [{
                    data,
                    backgroundColor: labels.map(l => this.priorityColors[l] || '#9ca3af'),
                    borderWidth: 0
                }]
            };
        },
        ticketStatusReady() {
            return Object.keys(this.ticketStats.byStatus).length > 0;
        },
        ticketCategoryReady() {
            return Object.keys(this.ticketStats.byCategory).length > 0;
        },
        ticketStatusChartData() {
            const labels = Object.keys(this.ticketStats.byStatus);
            const data = Object.values(this.ticketStats.byStatus);
            return {
                labels: labels.map(l => l.charAt(0).toUpperCase() + l.slice(1)),
                datasets: [{
                    data,
                    backgroundColor: labels.map(l => this.statusColors[l] || '#9ca3af'),
                    borderWidth: 0
                }]
            };
        },
        ticketCategoryChartData() {
            const labels = Object.keys(this.ticketStats.byCategory);
            const data = Object.values(this.ticketStats.byCategory);
            return {
                labels,
                datasets: [{
                    label: 'Tickets',
                    data,
                    backgroundColor: labels.map(l => this.categoryColors[l] || '#9ca3af'),
                    borderRadius: 8,
                    barThickness: 40
                }]
            };
        }
    },
    created() { // Call when data is ready, but DOM is not
        this.barOptions = {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { display: false },
                title: { display: false }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    ticks: { stepSize: 1, color: 'rgba(255,255,255,0.4)' },
                    grid: { color: 'rgba(255,255,255,0.04)' }
                },
                x: {
                    ticks: { color: 'rgba(255,255,255,0.5)' },
                    grid: { display: false }
                }
            }
        };
        this.doughnutOptions = {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    position: 'bottom',
                    labels: {
                        padding: 15,
                        usePointStyle: true,
                        color: 'rgba(255,255,255,0.6)',
                        font: { family: 'Inter' }
                    }
                }
            }
        };
    },
    async mounted() { //Call when DOM is ready
        //Fetch data from API
        await this.loadStats();
        await this.loadTicketStats();

        this.socket = connectSocket();
        if (this.socket) {
            this.socket.on('entry:changed', () => { // Refetch stats when entry changes
                this.loadStats();
            });
            this.socket.on('ticket:changed', () => { // Refetch stats when ticket changes
                this.loadTicketStats();
            });
        }
    },
    beforeUnmount() { // Run befeore component is removed from the DOM
        if (this.socket) {
            this.socket.off('entry:changed');
            this.socket.off('ticket:changed');
        }
    },
    methods: { // functions can called from the templaet or from other methods via this.methodName()
        async loadStats() {
            const data = await api.getStats();
            if (data) {
                this.stats = data;
            }
        },
        async loadTicketStats() {
            const data = await api.getTicketStats();
            if (data) {
                this.ticketStats = data;
            }
        },
        tagBarWidth(count) {
            const max = this.ticketStats.trendingTags.length > 0
                ? this.ticketStats.trendingTags[0].count
                : 1;
            return Math.round((count / max) * 100) + '%';
        },
        formatDate(dateStr) {
            if (!dateStr) return '';
            const date = new Date(dateStr);
            const now = new Date();
            const diff = Math.floor((now - date) / 1000);
            if (diff < 60) return `${diff}s ago`;
            if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
            if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
            return date.toLocaleDateString();
        }
    }
};
</script>

<style scoped>
.dashboard { padding-bottom: 2em; }

/* ── Header ── */
.dash-header { margin-bottom: 24px; }
.dash-title {
    font-size: 1.5em;
    font-weight: 700;
    display: flex;
    align-items: center;
    gap: 8px;
    margin: 0 0 4px 0;
}
.dash-title i.icon { opacity: 0.5; margin: 0 !important; }
.dash-subtitle { font-size: 0.88em; opacity: 0.4; margin: 0; }

/* ── Stat Cards ── */
.stat-grid {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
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
    box-shadow: 0 4px 20px rgba(0,0,0,0.12);
}
.stat-icon { font-size: 1.5em; margin-bottom: 8px; }
.stat-value {
    font-size: 2em;
    font-weight: 700;
    letter-spacing: -0.02em;
    line-height: 1.2;
}
.stat-label {
    font-size: 0.75em;
    text-transform: uppercase;
    letter-spacing: 0.06em;
    opacity: 0.4;
    font-weight: 600;
    margin-top: 4px;
}

/* ── Charts Row ── */
.charts-row {
    display: grid;
    grid-template-columns: repeat(2, 1fr);
    gap: 16px;
    margin-bottom: 20px;
}
.chart-card {
    background: var(--card-bg, rgba(255,255,255,0.03));
    border: 1px solid var(--border, rgba(255,255,255,0.06));
    border-radius: 14px;
    padding: 20px;
}
.card-title {
    font-size: 0.95em;
    font-weight: 600;
    margin-bottom: 14px;
    display: flex;
    align-items: center;
    gap: 6px;
}
.card-title i.icon { opacity: 0.4; margin: 0 !important; }

.chart-container {
    height: 260px;
    position: relative;
}

/* ── Content Card ── */
.content-card {
    background: var(--card-bg, rgba(255,255,255,0.03));
    border: 1px solid var(--border, rgba(255,255,255,0.06));
    border-radius: 14px;
    padding: 20px;
    margin-bottom: 20px;
}

/* ── Activity List ── */
.activity-list {
    display: flex;
    flex-direction: column;
    gap: 4px;
}
.activity-row {
    display: flex;
    align-items: center;
    gap: 14px;
    padding: 10px 14px;
    border-radius: 8px;
    transition: background 0.2s ease;
}
.activity-row:hover {
    background: rgba(var(--primary-values, 33,133,208), 0.04);
}
.activity-key {
    font-weight: 600;
    font-size: 0.9em;
    min-width: 160px;
}
.activity-cat {
    font-size: 0.82em;
    font-weight: 500;
    min-width: 80px;
}
.priority-pill {
    font-size: 0.7em;
    padding: 2px 10px;
    border-radius: 12px;
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 0.04em;
}
.priority-low { background: rgba(34,197,94,0.15); color: #4ade80; }
.priority-medium { background: rgba(245,158,11,0.15); color: #fbbf24; }
.priority-high { background: rgba(249,115,22,0.15); color: #f97316; }
.priority-critical { background: rgba(239,68,68,0.15); color: #ef4444; }
.activity-date {
    margin-left: auto;
    font-size: 0.78em;
    opacity: 0.4;
}

/* ── Section Divider ── */
.section-divider {
    margin: 32px 0 24px 0;
    padding-top: 24px;
    border-top: 1px solid var(--border, rgba(255,255,255,0.06));
}
.section-heading {
    font-size: 1.3em;
    font-weight: 700;
    display: flex;
    align-items: center;
    gap: 8px;
    margin: 0 0 4px 0;
}
.section-heading i.icon { opacity: 0.5; margin: 0 !important; }
.section-sub { font-size: 0.85em; opacity: 0.4; margin: 0; }

/* ── Tag Bars ── */
.tag-bar-row {
    display: flex;
    align-items: center;
    gap: 10px;
    margin-bottom: 10px;
}
.tag-label {
    font-size: 0.82em;
    font-weight: 600;
    min-width: 100px;
    text-align: right;
    opacity: 0.6;
}
.tag-bar-track {
    flex: 1;
    height: 22px;
    background: rgba(255,255,255,0.04);
    border-radius: 6px;
    overflow: hidden;
}
.tag-bar-fill {
    height: 100%;
    background: linear-gradient(90deg, #60a5fa, #c084fc);
    border-radius: 6px;
    transition: width 0.6s ease;
}
.tag-count {
    font-size: 0.82em;
    font-weight: 700;
    min-width: 24px;
    opacity: 0.5;
}

/* ── Leaderboard ── */
.leader-row {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 10px 14px;
    border-radius: 8px;
    transition: background 0.2s ease;
    margin-bottom: 4px;
}
.leader-row:hover {
    background: rgba(var(--primary-values, 33,133,208), 0.04);
}
.leader-rank { font-size: 1.1em; min-width: 28px; text-align: center; }
.rank-num { opacity: 0.4; font-weight: 600; }
.leader-name { font-weight: 600; font-size: 0.92em; flex: 1; }
.leader-stat {
    font-size: 0.75em;
    padding: 2px 10px;
    border-radius: 12px;
    font-weight: 600;
}
.leader-stat.resolved { background: rgba(34,197,94,0.12); color: #4ade80; }
.leader-stat.active { background: rgba(59,130,246,0.12); color: #60a5fa; }

/* ── Empty State ── */
.empty-state {
    text-align: center;
    padding: 28px;
    opacity: 0.3;
    font-size: 0.9em;
}

/* ── Responsive ── */
@media (max-width: 768px) {
    .stat-grid { grid-template-columns: repeat(2, 1fr); }
    .charts-row { grid-template-columns: 1fr; }
}
</style>
