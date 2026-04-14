<!--
  Tickets.vue — Support ticket listing page
  
  Role: Displays all support tickets with filtering, sorting, and pagination.
        Each ticket card shows title, status, priority, category, author,
        answer count, vote score, and timestamps. Links to TicketShow on click.
  
  Route: /tickets
  
  Features:
    - Status filter tabs: All, Open, In-Progress, Resolved, Closed
    - Category and priority dropdown filters
    - Sort options: newest, oldest, most votes, most answers
    - Pagination with configurable per-page count
    - "New Ticket" button linking to /tickets/new
    - Domain-aware: category colors adapt to active preset
-->
<template>
    <div class="tickets-page">
        <!-- Header -->
        <div class="page-header">
            <h1 class="page-title"><i class="ticket icon"></i> {{ domainConfig.labels.tickets }}</h1>
            <div class="header-actions">
                <button class="export-btn" @click="exportTickets('csv')">
                    <i class="file excel icon"></i> CSV
                </button>
                <button class="export-btn" @click="exportTickets('json')">
                    <i class="file code icon"></i> JSON
                </button>
                <!-- <router-links> convert to <a> tag. 
                but no server request, only the view component swaps instead of entire page relads,
                 more smooth, app state is preserved-->
                 <!-- register router /tickets/new for router.js to navigate. Throw a signal"-->
                <router-link to="/tickets/new" class="new-ticket-btn">
                    <i class="plus icon"></i> New {{ domainConfig.labels.ticket }}
                </router-link>
            </div>
        </div>

        <!-- Keyboard hint -->
        <div class="keyboard-hint">
            <span class="kbd">J</span>/<span class="kbd">K</span> navigate
            <span class="kbd">Enter</span> open
        </div>

        <!-- Status Filter Pills -->
        <div class="filter-pills">
            <!-- Dynamic class conditional. active if filterStatus === ''-->
             <!-- @click is shorthand for v-on:click. When being clicked, call setStatus-->
            <button class="pill" :class="{ active: filterStatus === '' }" @click="setStatus('')">
                All <span class="pill-count">{{ total }}</span>
            </button>
            <!-- Phase 18: Dynamic status pills from config -->
            <button
                v-for="status in domainConfig.statuses"
                :key="status"
                class="pill"
                :class="{ active: filterStatus === status }"
                @click="setStatus(status)"
            >
                <span class="pill-dot" :style="{ background: domainConfig.statusColors[status] || '#9ca3af' }"></span>
                {{ domainConfig.statusLabels[status] || status }}
            </button>
        </div>

        <!-- Filters -->
        <div class="filter-bar">
            <div class="filter-item">
                <label>Category</label>
                <select v-model="filterCategory" @change="fetchTickets">
                    <option value="">All</option>
                    <option v-for="cat in domainConfig.categories" :key="cat" :value="cat">{{ cat }}</option>
                </select>
            </div>
            <div class="filter-item">
                <label>Priority</label>
                <select v-model="filterPriority" @change="fetchTickets">
                    <option value="">All</option>
                    <option v-for="p in domainConfig.priorities" :key="p" :value="p">{{ p }}</option>
                </select>
            </div>
            <div class="filter-item">
                <label>Per Page</label>
                <select v-model="limit" @change="fetchTickets">
                    <option :value="5">5</option>
                    <option :value="10">10</option>
                    <option :value="25">25</option>
                </select>
            </div>
        </div>

        <!-- Ticket Cards -->
        <div class="ticket-list">
            <!-- idx 0 -> 0 === 1  is false -> no 'selected' class-->
             <!-- we use [] inside {} to make [these as variable instead of literal string]-->
            <div
                v-for="(ticket, idx) in tickets"
                :key="ticket.id"
                class="ticket-row"
                :class="{
                    'selected': idx === selectedIndex,
                    ['priority-border-' + (ticket.priority || '').toLowerCase()]: true
                }"
                @click="viewTicket(ticket.id)"
            >
                <div class="ticket-main">
                    <div class="ticket-title-row">
                        <span class="ticket-name">{{ ticket.title }}</span>
                        <span class="status-pill" :class="'status-' + ticket.status" :style="{ background: 'rgba(0,0,0,0.15)', color: domainConfig.statusColors[ticket.status] || '#9ca3af' }">
                            {{ domainConfig.statusLabels[ticket.status] || ticket.status }}
                        </span>
                    </div>
                    <div class="ticket-meta-row">
                        <!-- ticket from data() {}-->
                        <span class="meta-tag">📁 {{ ticket.category }}</span>
                        <span class="meta-tag">
                            <span class="priority-dot" :class="'dot-' + (ticket.priority || '').toLowerCase()"></span>
                            {{ ticket.priority }}
                        </span>
                        <span class="meta-tag">📅 {{ formatDate(ticket.createdAt) }}</span>
                        <span class="meta-tag">👁 {{ ticket.viewCount || 0 }}</span>
                        <span class="meta-tag">💬 {{ ticket.answerCount || 0 }}</span>
                    </div>
                    <div class="ticket-tags" v-if="ticket.tags && ticket.tags.length">
                        <span class="tag-chip" v-for="tag in ticket.tags" :key="tag">{{ tag }}</span>
                    </div>
                </div>
                <div class="ticket-arrow">→</div>
            </div>

            <!-- Empty state -->
            <div v-if="tickets.length === 0" class="empty-state">
                <i class="inbox icon" style="font-size: 2.5em; opacity: 0.2;"></i>
                <p>No tickets found</p>
            </div>
        </div>

        <!-- Pagination -->
        <div class="pagination">
            <button class="page-btn" :disabled="page <= 1" @click="changePage(-1)">
                ← Prev
            </button>
            <span class="page-info">
                Page {{ page }} of {{ totalPages }} ({{ total }} {{ domainConfig.labels.tickets.toLowerCase() }})
            </span>
            <button class="page-btn" :disabled="page >= totalPages" @click="changePage(1)">
                Next →
            </button>
        </div>
    </div>
</template>

<script>
import { api } from '../../api/helpers';
import { connectSocket } from '../services/socket';
import { auth } from '../../api/auth';
import { getConfig } from '../services/config'; // Phase 18: Domain config

export default {
    name: 'Tickets', // Name for display in component tree
    data() { // a fucntion return an object, fresh data
        return {
            tickets: [],
            page: 1,
            totalPages: 1,
            total: 0,
            limit: 10,
            sortField: 'createdAt',
            sortOrder: 'desc',
            filterStatus: '',
            filterCategory: '',
            filterPriority: '',
            socket: null,
            selectedIndex: -1,
            domainConfig: getConfig() // Phase 18: Domain config
        };
    },
    methods: { // A method can called from other or template
        async fetchTickets() {
            const result = await api.getTickets({
                page: this.page,
                limit: this.limit,
                status: this.filterStatus || undefined,
                category: this.filterCategory || undefined,
                priority: this.filterPriority || undefined,
                sort: this.sortField,
                order: this.sortOrder
            });
            if (result) {
                this.tickets = result.data;
                this.page = result.page;
                this.totalPages = result.totalPages;
                this.total = result.total;
            }
        },
        setStatus(status) {
            this.filterStatus = status;
            this.page = 1;
            this.fetchTickets();
        },
        sortBy(field) {
            if (this.sortField === field) {
                this.sortOrder = this.sortOrder === 'asc' ? 'desc' : 'asc';
            } else {
                this.sortField = field;
                this.sortOrder = 'asc';
            }
            this.page = 1;
            this.fetchTickets();
        },
        sortIcon(field) {
            if (this.sortField !== field) return 'sort icon';
            return this.sortOrder === 'asc' ? 'sort up icon' : 'sort down icon';
        },
        changePage(delta) {
            this.page += delta;
            this.fetchTickets();
        },
        viewTicket(id) {
            this.$router.push('/tickets/' + id);
        },
        statusLabel(status) {
            const labels = { 'open': 'Open', 'in-progress': 'In Progress', 'resolved': 'Resolved', 'closed': 'Closed' };
            return labels[status] || status;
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
        },
        // Keyboard shortcuts (Phase 17)
        handleKeyboard(e) {
            if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA' || e.target.tagName === 'SELECT') return;

            if (e.key === 'j' || e.key === 'J') {
                e.preventDefault();
                this.selectedIndex = Math.min(this.selectedIndex + 1, this.tickets.length - 1);
            } else if (e.key === 'k' || e.key === 'K') {
                e.preventDefault();
                this.selectedIndex = Math.max(this.selectedIndex - 1, 0);
            } else if (e.key === 'Enter' && this.selectedIndex >= 0) {
                e.preventDefault();
                this.viewTicket(this.tickets[this.selectedIndex].id);
            }
        },
        // Export (Phase 17)
        exportTickets(format) {
            const token = auth.getToken();
            const url = `http://localhost:5000/api/export/tickets?format=${format}`;
            fetch(url, { headers: { Authorization: `Bearer ${token}` } })
                .then(res => res.blob())
                .then(blob => {
                    const a = document.createElement('a');
                    a.href = URL.createObjectURL(blob);
                    a.download = `tickets.${format}`;
                    a.click();
                    URL.revokeObjectURL(a.href);
                });
        }
    },
    async mounted() {
        this.fetchTickets();

        // Real-time updates via Socket.IO
        this.socket = connectSocket();
        if (this.socket) {
            this.socket.on('ticket:changed', () => {
                this.fetchTickets();
            });
        }

        // Keyboard shortcuts
        document.addEventListener('keydown', this.handleKeyboard);
    },
    beforeUnmount() {
        if (this.socket) {
            this.socket.off('ticket:changed');
        }
        document.removeEventListener('keydown', this.handleKeyboard);
    }
};
</script>

<style scoped>
/* ── Page Header ── */
.page-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 8px;
}
.page-title {
    font-size: 1.5em;
    font-weight: 700;
    display: flex;
    align-items: center;
    gap: 8px;
}
.page-title i.icon { margin: 0 !important; opacity: 0.5; }

.header-actions {
    display: flex;
    gap: 6px;
    align-items: center;
}
.export-btn {
    background: var(--card-bg, rgba(255,255,255,0.05)) !important;
    border: 1px solid var(--border, rgba(255,255,255,0.1)) !important;
    border-radius: 8px;
    padding: 8px 14px;
    color: var(--text, #e1e4e8) !important;
    cursor: pointer;
    font-size: 0.82em;
    font-weight: 500;
    transition: all 0.2s ease;
}
.export-btn:hover {
    background: var(--hover, rgba(255,255,255,0.08)) !important;
    transform: translateY(-1px);
}
.export-btn i.icon { margin-right: 4px !important; }

.new-ticket-btn {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    padding: 8px 18px;
    border-radius: 8px;
    background: linear-gradient(135deg, var(--primary, #2185d0), rgba(var(--primary-values, 33,133,208), 0.8)) !important;
    color: #fff !important;
    text-decoration: none;
    font-weight: 600;
    font-size: 0.88em;
    transition: all 0.2s ease;
    box-shadow: 0 2px 12px rgba(var(--primary-values, 33,133,208), 0.25);
}
.new-ticket-btn:hover {
    transform: translateY(-1px);
    box-shadow: 0 4px 20px rgba(var(--primary-values, 33,133,208), 0.35);
}
.new-ticket-btn i.icon { margin: 0 !important; }

/* ── Keyboard Hint ── */
.keyboard-hint {
    margin-bottom: 12px;
    font-size: 0.78em;
    color: var(--text, #e1e4e8);
    opacity: 0.35;
}
.kbd {
    display: inline-block;
    background: var(--card-bg, rgba(255,255,255,0.06));
    border: 1px solid var(--border, rgba(255,255,255,0.1));
    border-radius: 4px;
    padding: 1px 6px;
    font-family: 'JetBrains Mono', monospace;
    font-size: 0.9em;
    margin: 0 2px;
    color: var(--text, #e1e4e8);
}

/* ── Filter Pills ── */
.filter-pills {
    display: flex;
    gap: 6px;
    margin-bottom: 16px;
    flex-wrap: wrap;
}
.pill {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 6px 16px;
    border-radius: 20px;
    border: 1px solid var(--border, rgba(255,255,255,0.08));
    background: transparent;
    color: var(--text, #e1e4e8);
    opacity: 0.5;
    cursor: pointer;
    font-size: 0.85em;
    font-weight: 500;
    transition: all 0.2s ease;
}
.pill:hover { opacity: 0.8; }
.pill.active {
    opacity: 1;
    background: rgba(var(--primary-values, 33,133,208), 0.12);
    border-color: rgba(var(--primary-values, 33,133,208), 0.25);
    color: var(--primary, #58a6ff);
}
.pill-count {
    background: rgba(var(--primary-values, 33,133,208), 0.15);
    padding: 1px 8px;
    border-radius: 10px;
    font-size: 0.85em;
    font-weight: 600;
}
.pill-dot {
    width: 8px;
    height: 8px;
    border-radius: 50%;
    flex-shrink: 0;
}
.dot-open { background: #60a5fa; }
.dot-progress { background: #fbbf24; }
.dot-resolved { background: #4ade80; }
.dot-closed { background: #9ca3af; }

/* ── Filter Bar ── */
.filter-bar {
    display: flex;
    gap: 16px;
    margin-bottom: 16px;
}
.filter-item {
    flex: 1;
}
.filter-item label {
    font-size: 0.75em;
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 0.06em;
    opacity: 0.4;
    margin-bottom: 4px;
    display: block;
}
.filter-item select {
    width: 100%;
    padding: 8px 12px;
    border-radius: 8px !important;
}

/* ── Ticket List (Card Rows) ── */
.ticket-list {
    display: flex;
    flex-direction: column;
    gap: 6px;
}
.ticket-row {
    display: flex;
    align-items: center;
    padding: 16px 20px;
    background: var(--card-bg, rgba(255,255,255,0.03));
    border: 1px solid var(--border, rgba(255,255,255,0.06));
    border-radius: 12px;
    cursor: pointer;
    transition: all 0.2s ease;
    border-left: 3px solid transparent;
}
.ticket-row:hover {
    background: var(--hover, rgba(var(--primary-values, 33,133,208), 0.04));
    border-color: var(--border, rgba(255,255,255,0.1));
    transform: translateX(2px);
}
.ticket-row.selected {
    background: rgba(var(--primary-values, 33,133,208), 0.08) !important;
    border-color: rgba(var(--primary-values, 33,133,208), 0.25);
    box-shadow: 0 0 0 1px rgba(var(--primary-values, 33,133,208), 0.15);
}

/* Priority left borders */
.priority-border-low { border-left-color: #4ade80; }
.priority-border-medium { border-left-color: #fbbf24; }
.priority-border-high { border-left-color: #f97316; }
.priority-border-critical { border-left-color: #ef4444; box-shadow: inset 3px 0 8px rgba(239,68,68,0.1); }

.ticket-main {
    flex: 1;
    min-width: 0;
}
.ticket-title-row {
    display: flex;
    align-items: center;
    gap: 10px;
    margin-bottom: 6px;
}
.ticket-name {
    font-weight: 600;
    font-size: 0.95em;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
}

/* Status pills */
.status-pill {
    font-size: 0.68em;
    padding: 2px 10px;
    border-radius: 12px;
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 0.04em;
    white-space: nowrap;
    flex-shrink: 0;
}
.status-open { background: rgba(59,130,246,0.15); color: #60a5fa; }
.status-in-progress { background: rgba(245,158,11,0.15); color: #fbbf24; }
.status-resolved { background: rgba(34,197,94,0.15); color: #4ade80; }
.status-closed { background: rgba(107,114,128,0.15); color: #9ca3af; }

/* Meta row */
.ticket-meta-row {
    display: flex;
    gap: 14px;
    flex-wrap: wrap;
}
.meta-tag {
    font-size: 0.78em;
    opacity: 0.5;
    display: flex;
    align-items: center;
    gap: 4px;
    white-space: nowrap;
}
.priority-dot {
    width: 7px;
    height: 7px;
    border-radius: 50%;
    flex-shrink: 0;
}
.dot-low { background: #4ade80; }
.dot-medium { background: #fbbf24; }
.dot-high { background: #f97316; }
.dot-critical { background: #ef4444; }

/* Tags */
.ticket-tags {
    display: flex;
    gap: 4px;
    margin-top: 6px;
    flex-wrap: wrap;
}
.tag-chip {
    background: rgba(var(--primary-values, 33,133,208), 0.1);
    color: var(--primary, #58a6ff);
    padding: 2px 10px;
    border-radius: 12px;
    font-size: 0.72em;
    font-weight: 500;
}

/* Arrow */
.ticket-arrow {
    font-size: 1.2em;
    opacity: 0.15;
    margin-left: 12px;
    transition: all 0.2s ease;
}
.ticket-row:hover .ticket-arrow {
    opacity: 0.5;
    transform: translateX(3px);
}

/* ── Empty State ── */
.empty-state {
    text-align: center;
    padding: 60px 20px;
    opacity: 0.4;
    background: var(--card-bg, rgba(255,255,255,0.02));
    border: 1px dashed var(--border, rgba(255,255,255,0.08));
    border-radius: 12px;
}

/* ── Pagination ── */
.pagination {
    display: flex;
    justify-content: center;
    align-items: center;
    gap: 16px;
    margin-top: 20px;
}
.page-btn {
    padding: 8px 18px;
    border-radius: 8px;
    border: 1px solid var(--border, rgba(255,255,255,0.1));
    background: var(--card-bg, rgba(255,255,255,0.04));
    color: var(--text, #e1e4e8);
    cursor: pointer;
    font-weight: 500;
    font-size: 0.85em;
    transition: all 0.2s ease;
}
.page-btn:hover:not(:disabled) {
    background: rgba(var(--primary-values, 33,133,208), 0.1);
    transform: translateY(-1px);
}
.page-btn:disabled {
    opacity: 0.25;
    cursor: not-allowed;
}
.page-info {
    font-size: 0.85em;
    opacity: 0.5;
}

/* ── Responsive ── */
@media (max-width: 768px) {
    .page-header { flex-direction: column; gap: 12px; }
    .filter-bar { flex-direction: column; gap: 8px; }
    .meta-tag { font-size: 0.72em; }
}
</style>
