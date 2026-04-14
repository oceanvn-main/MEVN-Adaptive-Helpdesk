<template>
    <div class="entries-page">
        <div class="page-header">
            <h1 class="page-title"><i class="book icon"></i> {{ domainConfig.labels.entries }}</h1>
        </div>

        <!-- Search Bar -->
        <search-bar @searchResults="onSearchResults" @clear="clearSearch"></search-bar>

        <!-- Filters -->
        <div class="filter-bar">
            <div class="filter-item">
                <label>Category</label>
                <select v-model="filterCategory" @change="fetchEntries">
                    <option value="">All</option>
                    <option v-for="cat in domainConfig.categories" :key="cat" :value="cat">{{ cat }}</option>
                </select>
            </div>
            <div class="filter-item">
                <label>Priority</label>
                <select v-model="filterPriority" @change="fetchEntries">
                    <option value="">All</option>
                    <option v-for="p in domainConfig.priorities" :key="p" :value="p">{{ p }}</option>
                </select>
            </div>
            <div class="filter-item">
                <label>Per Page</label>
                <select v-model="limit" @change="fetchEntries">
                    <option :value="5">5</option>
                    <option :value="10">10</option>
                    <option :value="25">25</option>
                </select>
            </div>
        </div>

        <!-- Entry List -->
        <div class="entry-list">
            <div class="entry-row" v-for="(entry, i) in displayEntries" :key="i">
                <div class="entry-main">
                    <div class="entry-title-row">
                        <span class="entry-key">{{ entry.key }}</span>
                        <span class="entry-cat">{{ entry.category }}</span>
                        <span class="priority-pill" :class="'priority-' + (entry.priority || '').toLowerCase()">{{ entry.priority }}</span>
                    </div>
                    <div class="entry-value">{{ entry.value }}</div>
                </div>
                <div class="entry-actions">
                    <router-link :to="{name: 'show', params: {id: entry.id}}" class="action-link">Show</router-link>
                    <router-link v-if="isAdmin" :to="{name: 'edit', params: {id: entry.id}}" class="action-link">Edit</router-link>
                    <a v-if="isAdmin" class="action-link danger" @click.prevent="onDestroy(entry.id)">Destroy</a>
                </div>
            </div>
            <div v-if="displayEntries.length === 0" class="empty-state">
                <i class="inbox icon" style="font-size: 2em; opacity: 0.2;"></i>
                <p>No entries found</p>
            </div>
        </div>

        <!-- Pagination -->
        <div v-if="!isSearchMode" class="pagination">
            <button class="page-btn" :disabled="page <= 1" @click="changePage(-1)">
                ← Prev
            </button>
            <span class="page-info">
                Page {{ page }} of {{ totalPages }} ({{ total }} entries)
            </span>
            <button class="page-btn" :disabled="page >= totalPages" @click="changePage(1)">
                Next →
            </button>
        </div>
    </div>
</template>

<script>
import { api } from '../../api/helpers';
import { auth } from '../../api/auth';
import SearchBar from '../components/SearchBar.vue';
import { connectSocket } from '../services/socket';
import { getConfig } from '../services/config'; //Domain config

export default { //  key names are hardcoded into Vue's source code.
    name: 'entries',
    components: {
        'search-bar': SearchBar // Register search-bar tag
    },

    //export default {
//     name: 'entries',           // key: string
//     components: { ... },       // key: object
//     data() { return { ... } }, // key: function
//     computed: { ... },         // key: object of functions
//     methods: { ... },          // key: object of functions
//     mounted() { ... },         // key: function
//     beforeUnmount() { ... },   // key: function
//     watch: { ... }             // key: object of functions
// };
    data() {
        return {
            entries: [],
            searchResults: null,         // null = not searching, [] = no results
            page: 1,
            totalPages: 1,
            total: 0,
            limit: 5,
            sortField: 'createdAt',
            sortOrder: 'desc',
            filterCategory: '',
            filterPriority: '',
            socket: null,
            domainConfig: getConfig() // Phase 18: Domain config
        };
    },
    computed: {// Created cached getters, recalculate only when dependencies change
        displayEntries() {
            return this.isSearchMode ? this.searchResults : this.entries;
        },
        isSearchMode() {
            return this.searchResults !== null;
        },
        isAdmin() {
            const user = auth.getUser();
            return user && user.role === 'admin';
        }
    },
    methods: { // Attach these functions to 'this' -- callable from template
        async fetchEntries() {
            this.searchResults = null;   // Exit search mode
            const result = await api.getEntries({
                page: this.page,
                limit: this.limit,
                category: this.filterCategory || undefined,
                priority: this.filterPriority || undefined,
                sort: this.sortField,
                order: this.sortOrder
            });
            if (result) {
                this.entries = result.data;
                this.page = result.page;
                this.totalPages = result.totalPages;
                this.total = result.total;
            }
        },
        sortBy(field) {
            if (this.sortField === field) {
                this.sortOrder = this.sortOrder === 'asc' ? 'desc' : 'asc';
            } else {
                this.sortField = field;
                this.sortOrder = 'asc';
            }
            this.page = 1;
            this.fetchEntries();
        },
        sortIcon(field) {
            if (this.sortField !== field) return 'sort icon';
            return this.sortOrder === 'asc' ? 'sort up icon' : 'sort down icon';
        },
        changePage(delta) {
            this.page += delta;
            this.fetchEntries();
        },
        onSearchResults(results) {
            this.searchResults = results;
        },
        clearSearch() {
            this.searchResults = null;
            this.fetchEntries();
        },
        async onDestroy(id) {
            const sure = window.confirm('Are you sure?');
            if (!sure) return;
            await api.deleteEntry(id);
            alert('Entry deleted successfully!');
            this.fetchEntries();    // Re-fetch to update pagination
        },
        priorityClass(priority) {
            const classes = {
                Low: 'ui green label',
                Medium: 'ui yellow label',
                High: 'ui orange label',
                Critical: 'ui red label'
            };
            return classes[priority] || 'ui label';
        }
    },
    async mounted() {
        this.fetchEntries(); // Load entries from server immediately

        // Connect to Socket.IO for live entry updates
        this.socket = connectSocket(); // Open a WebSocket connection
        if (this.socket) {
            this.socket.on('entry:changed', () => { // Listen for 'entry:changed'
                this.fetchEntries(); //re-fetch
            });
        }
    },
    beforeUnmount() {
        if (this.socket) {
            this.socket.off('entry:changed'); // Stop listening when leaving
        }
    }
};
</script>

<style scoped>
/* ── Header ── */
.page-header { margin-bottom: 16px; }
.page-title {
    font-size: 1.5em;
    font-weight: 700;
    display: flex;
    align-items: center;
    gap: 8px;
    margin: 0;
}
.page-title i.icon { opacity: 0.5; margin: 0 !important; }

/* ── Filter Bar ── */
.filter-bar {
    display: flex;
    gap: 16px;
    margin-bottom: 16px;
}
.filter-item { flex: 1; }
.filter-item label {
    font-size: 0.72em;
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

/* ── Entry List ── */
.entry-list {
    display: flex;
    flex-direction: column;
    gap: 6px;
}
.entry-row {
    display: flex;
    align-items: center;
    padding: 16px 20px;
    background: var(--card-bg, rgba(255,255,255,0.03));
    border: 1px solid var(--border, rgba(255,255,255,0.06));
    border-radius: 12px;
    transition: all 0.2s ease;
    gap: 16px;
}
.entry-row:hover {
    border-color: rgba(255,255,255,0.1);
    background: var(--hover, rgba(var(--primary-values, 33,133,208), 0.03));
}

.entry-main { flex: 1; min-width: 0; }

.entry-title-row {
    display: flex;
    align-items: center;
    gap: 10px;
    margin-bottom: 4px;
}
.entry-key {
    font-weight: 700;
    font-size: 0.92em;
    color: var(--primary, #58a6ff);
}
.entry-cat {
    font-size: 0.78em;
    opacity: 0.4;
    font-weight: 500;
}
.priority-pill {
    font-size: 0.65em;
    padding: 2px 8px;
    border-radius: 10px;
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 0.04em;
}
.priority-low { background: rgba(34,197,94,0.15); color: #4ade80; }
.priority-medium { background: rgba(245,158,11,0.15); color: #fbbf24; }
.priority-high { background: rgba(249,115,22,0.15); color: #f97316; }
.priority-critical { background: rgba(239,68,68,0.15); color: #ef4444; }

.entry-value {
    font-size: 0.85em;
    opacity: 0.5;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    line-height: 1.4;
}

/* Actions */
.entry-actions {
    display: flex;
    gap: 6px;
    flex-shrink: 0;
}
.action-link {
    font-size: 0.8em;
    padding: 4px 12px;
    border-radius: 6px;
    color: var(--text, #e1e4e8) !important;
    opacity: 0.5;
    cursor: pointer;
    transition: all 0.2s ease;
    text-decoration: none;
    font-weight: 500;
    border: 1px solid transparent;
}
.action-link:hover {
    opacity: 1;
    background: rgba(var(--primary-values, 33,133,208), 0.08);
    border-color: rgba(var(--primary-values, 33,133,208), 0.15);
    color: var(--primary, #58a6ff) !important;
}
.action-link.danger:hover {
    background: rgba(239,68,68,0.08);
    border-color: rgba(239,68,68,0.15);
    color: #f87171 !important;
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

/* ── Empty State ── */
.empty-state {
    text-align: center;
    padding: 50px;
    opacity: 0.4;
    background: var(--card-bg, rgba(255,255,255,0.02));
    border: 1px dashed var(--border, rgba(255,255,255,0.08));
    border-radius: 12px;
}

/* ── Responsive ── */
@media (max-width: 768px) {
    .filter-bar { flex-direction: column; gap: 8px; }
    .entry-row { flex-direction: column; align-items: flex-start; }
    .entry-actions { margin-top: 8px; }
}
</style>
