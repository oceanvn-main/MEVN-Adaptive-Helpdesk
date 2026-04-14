<!--
  SimilarTickets.vue — Duplicate detection panel
  
  Role: Shows a list of existing tickets/entries that are similar to what
        the user is about to create. Helps prevent duplicate tickets.
        Displays type icon (ticket/entry), title, category, status, and
        TF-IDF similarity score.
  
  Used by: TicketForm.vue (appears below the title field while typing)
  
  Props:
    - results (Array) : Array of similar items { id, title, type, score, category, status }
  
  Emits:
    - select(item) : When user clicks a similar item to view it
  
  Key behaviour:
    - Dismissible: user can click "None of these help — continue creating"
    - Auto-resets dismissed state when new results arrive
-->
<template>
    <div class="similar-panel" v-if="results.length > 0 && !dismissed">
        <div class="panel-header">
            <i class="lightbulb outline icon"></i>
            <strong>Similar items found</strong> — check if your question has already been answered:
        </div>

        <div class="similar-list">
            <div
                class="similar-item"
                v-for="item in results"
                :key="item.id"
                @click="handleClick(item)"
            >
                <div class="item-left">
                    <span class="item-type" :class="item.type">
                        {{ item.type === 'ticket' ? '🎫' : '📚' }}
                    </span>
                    <div class="item-info">
                        <div class="item-title">{{ item.title }}</div>
                        <div class="item-meta">
                            <span class="item-category">{{ item.category }}</span>
                            <span v-if="item.status" class="item-status" :class="item.status">
                                {{ item.status }}
                            </span>
                            <span class="item-tags" v-if="item.tags && item.tags.length > 0">
                                {{ item.tags.slice(0, 3).join(', ') }}
                            </span>
                        </div>
                    </div>
                </div>
                <div class="item-score">
                    {{ Math.round(item.score * 10) / 10 }}
                </div>
            </div>
        </div>

        <div class="panel-footer">
            <button class="ui mini basic button" @click="dismissed = true">
                <i class="x icon"></i> None of these help — continue creating
            </button>
        </div>
    </div>
</template>

<script>
export default {
    name: 'SimilarTickets',
    props: {
        results: { type: Array, default: () => [] }
    },
    emits: ['select'],
    data() {
        return {
            dismissed: false
        };
    },
    watch: {
        // Reset dismissed when new results come in
        results() {
            this.dismissed = false;
        }
    },
    methods: {
        handleClick(item) {
            this.$emit('select', item);
        }
    }
};
</script>

<style scoped>
.similar-panel {
    margin-top: 10px;
    border: 1px solid var(--border, #d4e5f7);
    border-radius: 6px;
    background: var(--card-bg, #f0f7ff);
    overflow: hidden;
}
.panel-header {
    padding: 10px 14px;
    background: rgba(var(--primary-values, 33,133,208), 0.15);
    font-size: 0.93em;
    color: var(--text, #2c5282);
    border-bottom: 1px solid var(--border, #d4e5f7);
}
.similar-list {
    max-height: 240px;
    overflow-y: auto;
}
.similar-item {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 10px 14px;
    cursor: pointer;
    border-bottom: 1px solid var(--border, #e8f0fe);
    transition: background 0.15s;
}
.similar-item:hover {
    background: var(--hover, rgba(0,0,0,0.05));
}
.similar-item:last-child {
    border-bottom: none;
}
.item-left {
    display: flex;
    align-items: flex-start;
    gap: 10px;
    flex: 1;
}
.item-type {
    font-size: 1.3em;
    flex-shrink: 0;
}
.item-info {
    flex: 1;
}
.item-title {
    font-weight: 600;
    color: var(--text, #1a365d);
    font-size: 0.95em;
}
.item-meta {
    display: flex;
    gap: 8px;
    margin-top: 3px;
    font-size: 0.82em;
    color: var(--text, #666);
    opacity: 0.8;
}
.item-category {
    background: rgba(var(--primary-values, 33,133,208), 0.15);
    color: var(--text, #333);
    padding: 1px 6px;
    border-radius: 3px;
}
.item-status {
    padding: 1px 6px;
    border-radius: 3px;
    font-weight: 600;
}
.item-status.resolved {
    background: #c6f6d5;
    color: #276749;
}
.item-status.open {
    background: #fefcbf;
    color: #975a16;
}
.item-status.closed {
    background: #e2e8f0;
    color: #4a5568;
}
.item-tags {
    color: var(--primary, #805ad5);
}
.item-score {
    font-size: 0.85em;
    color: var(--text, #999);
    opacity: 0.6;
    font-weight: bold;
    min-width: 30px;
    text-align: right;
}
.panel-footer {
    padding: 8px 14px;
    background: rgba(var(--primary-values, 33,133,208), 0.08);
    border-top: 1px solid var(--border, #d4e5f7);
    text-align: center;
}
[data-theme-mode="dark"] .panel-footer button.ui.basic.button {
    color: #ffd54f !important;
    background: rgba(255, 255, 255, 0.05) !important;
    box-shadow: 0 0 0 1px #ffd54f inset !important;
}
[data-theme-mode="dark"] .panel-footer button.ui.basic.button:hover {
    background: rgba(255, 255, 255, 0.1) !important;
    color: #ffe082 !important;
    box-shadow: 0 0 0 1px #ffe082 inset !important;
}
</style>
