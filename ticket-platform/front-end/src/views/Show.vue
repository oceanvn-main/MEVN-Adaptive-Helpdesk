<!--
  Show.vue — Detail page for a single knowledge-base entry (CRUD Read)
  
  Role: Displays the full details of one entry: issue code, response text,
        category, priority, and creation date. Includes an AI suggestion
        panel showing related entries. Admin users see an "Edit" link.
  
  Route: /entries/:id
  
  Child components:
    - AiSuggestion : Shows related entries based on the current entry's text
-->
<template>
    <div class="entry-detail" v-if="entry.key">
        <!-- Back link -->
        <router-link to="/entries" class="back-link">
            ← Back to Library
        </router-link>

        <!-- Entry Card -->
        <div class="detail-card">
            <!-- Header -->
            <div class="detail-header">
                <div class="header-badges">
                    <span class="cat-badge" :class="'cat-' + (entry.category || '').toLowerCase()">{{ entry.category }}</span>
                    <span class="priority-badge" :class="'pri-' + (entry.priority || '').toLowerCase()">{{ entry.priority }}</span>
                </div>
                <router-link v-if="isAdmin" :to="{ name: 'edit', params: { id: this.$route.params.id }}" class="edit-link">
                    <i class="pencil icon"></i> Edit
                </router-link>
            </div>

            <!-- Issue Code -->
            <div class="detail-section">
                <span class="section-label">Issue Code</span>
                <h2 class="issue-code">{{ entry.key }}</h2>
            </div>

            <!-- Response -->
            <div class="detail-section">
                <span class="section-label">Response</span>
                <p class="response-text">{{ entry.value }}</p>
            </div>

            <!-- Metadata grid -->
            <div class="meta-row">
                <div class="meta-chip">
                    <span class="meta-icon">📁</span>
                    <div>
                        <span class="meta-label">Category</span>
                        <span class="meta-val">{{ entry.category }}</span>
                    </div>
                </div>
                <div class="meta-chip">
                    <span class="meta-icon">🔥</span>
                    <div>
                        <span class="meta-label">Priority</span>
                        <span class="meta-val">{{ entry.priority }}</span>
                    </div>
                </div>
                <div class="meta-chip" v-if="entry.createdAt">
                    <span class="meta-icon">📅</span>
                    <div>
                        <span class="meta-label">Created</span>
                        <span class="meta-val">{{ formatDate(entry.createdAt) }}</span>
                    </div>
                </div>
            </div>
        </div>

        <!-- AI Assistant -->
        <ai-suggestion
            :text="entry.key + ' ' + entry.value"
            :showUseButton="false"
        ></ai-suggestion>
    </div>
</template>

<script>
import { api } from '../../api/helpers';
import { auth } from '../../api/auth';
import AiSuggestion from '../components/AiSuggestion.vue';

export default {
    name: 'show-entry',
    components: {
        'ai-suggestion': AiSuggestion
    },
    data() { // Cannot be async. must return immediately
        return {
            entry: {} //start empty
        };
    },
    computed: {
        isAdmin() {
            const user = auth.getUser();
            return user && user.role === 'admin';
        }
    },
    methods: {
        formatDate(dateStr) {
            if (!dateStr) return '';
            return new Date(dateStr).toLocaleDateString('en-US', {
                year: 'numeric', month: 'short', day: 'numeric'
            });
        }
    },
    async mounted() { //fetch data
        this.entry = await api.getEntry(this.$route.params.id); 
    }
};
</script>

<style scoped>
/* ── Back Link ── */
.back-link {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    font-size: 0.85em;
    opacity: 0.5;
    margin-bottom: 16px;
    text-decoration: none;
    color: inherit;
    transition: opacity 0.2s;
}
.back-link:hover { opacity: 0.8; }

/* ── Detail Card ── */
.detail-card {
    background: var(--card-bg, rgba(255,255,255,0.03));
    border: 1px solid var(--border, rgba(255,255,255,0.06));
    border-radius: 16px;
    padding: 28px 32px;
    margin-bottom: 16px;
}

/* Header */
.detail-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 24px;
    padding-bottom: 16px;
    border-bottom: 1px solid var(--border, rgba(255,255,255,0.06));
}
.header-badges {
    display: flex;
    gap: 8px;
}
.cat-badge, .priority-badge {
    padding: 4px 14px;
    border-radius: 20px;
    font-size: 0.75em;
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 0.04em;
}
/* Category colors */
.cat-it { background: rgba(59,130,246,0.12); color: #60a5fa; }
.cat-billing { background: rgba(20,184,166,0.12); color: #2dd4bf; }
.cat-hr { background: rgba(168,85,247,0.12); color: #c084fc; }
.cat-general { background: rgba(107,114,128,0.12); color: #9ca3af; }
/* Priority colors */
.pri-low { background: rgba(74,222,128,0.12); color: #4ade80; }
.pri-medium { background: rgba(251,191,36,0.12); color: #fbbf24; }
.pri-high { background: rgba(251,146,60,0.12); color: #fb923c; }
.pri-critical { background: rgba(248,113,113,0.12); color: #f87171; }

.edit-link {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    padding: 6px 16px;
    border-radius: 8px;
    font-size: 0.82em;
    font-weight: 600;
    background: rgba(59,130,246,0.1);
    color: #60a5fa;
    border: 1px solid rgba(59,130,246,0.15);
    text-decoration: none;
    transition: all 0.2s;
}
.edit-link i.icon { margin: 0 !important; }
.edit-link:hover {
    background: rgba(59,130,246,0.2);
    transform: translateY(-1px);
}

/* Sections */
.detail-section {
    margin-bottom: 20px;
}
.section-label {
    display: block;
    font-size: 0.68em;
    text-transform: uppercase;
    letter-spacing: 0.08em;
    font-weight: 700;
    opacity: 0.35;
    margin-bottom: 6px;
}
.issue-code {
    font-size: 1.6em;
    font-weight: 800;
    margin: 0;
    font-family: 'JetBrains Mono', monospace;
    background: linear-gradient(135deg, var(--primary, #3b82f6), #a78bfa);
    -webkit-background-clip: text;
    -webkit-text-fill-color: transparent;
    background-clip: text;
}
.response-text {
    font-size: 1em;
    line-height: 1.7;
    margin: 0;
    padding: 14px 18px;
    background: rgba(255,255,255,0.03);
    border: 1px solid var(--border, rgba(255,255,255,0.04));
    border-radius: 10px;
    border-left: 3px solid var(--primary, #3b82f6);
}

/* Meta row */
.meta-row {
    display: flex;
    gap: 12px;
    flex-wrap: wrap;
    padding-top: 16px;
    border-top: 1px solid var(--border, rgba(255,255,255,0.06));
}
.meta-chip {
    display: flex;
    align-items: flex-start;
    gap: 10px;
    padding: 10px 14px;
    background: rgba(255,255,255,0.02);
    border: 1px solid var(--border, rgba(255,255,255,0.04));
    border-radius: 10px;
    flex: 1;
    min-width: 140px;
}
.meta-icon { font-size: 1.1em; flex-shrink: 0; margin-top: 1px; }
.meta-label {
    display: block;
    font-size: 0.65em;
    text-transform: uppercase;
    letter-spacing: 0.06em;
    opacity: 0.35;
    font-weight: 600;
    margin-bottom: 1px;
}
.meta-val {
    display: block;
    font-size: 0.88em;
    font-weight: 500;
}

/* ── Responsive ── */
@media (max-width: 768px) {
    .detail-card { padding: 20px; }
    .meta-row { flex-direction: column; }
    .issue-code { font-size: 1.2em; }
}
</style>