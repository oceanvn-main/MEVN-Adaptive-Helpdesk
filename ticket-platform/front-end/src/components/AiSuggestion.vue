<!--
  AiSuggestion.vue — AI-powered assistant panel
  
  Role: Provides real-time AI analysis as the user types ticket descriptions.
        Calls two backend endpoints in parallel: classify (predicts category)
        and suggest (finds matching knowledge-base entries via TF-IDF).
  
  Used by: TicketForm.vue, TicketShow.vue
  
  Props:
    - text (String)         : The text to analyze (bound to ticket description)
    - showUseButton (Bool)  : Whether to show "Use this" button on suggestions
  
  Emits:
    - useSuggestion(entry)  : When user clicks "Use this" on a suggestion
  
  Key behaviour:
    - Debounced (500ms) — doesn't spam the API on every keystroke
    - Collapsible panel — user can toggle visibility
    - Only appears when text length > 2 characters
-->

<template>
    <div v-if="text && text.trim().length > 2" class="ui segment ai-panel">
        <!-- Header -->
        <div class="ai-header" @click="collapsed = !collapsed">
            <h4 class="ui header">
                <i class="robot icon"></i>
                AI Assistant
                <i :class="collapsed ? 'angle down icon' : 'angle up icon'" style="float: right;"></i>
            </h4>
        </div>

        <div v-if="!collapsed">
            <!-- Loading State -->
            <div v-if="loading" class="ui active inline loader small" style="margin: 1em 0;"></div>

            <!-- Classification Result -->
            <div v-if="!loading && classification" class="ai-section">
                <strong>Predicted Category:</strong>
                <span :class="categoryClass(classification.category)" style="margin-left: 0.5em;">
                    {{ classification.category }}
                </span>
                <span class="confidence-badge">
                    {{ classification.confidence }} confidence
                </span>
            </div>

            <!-- Suggestions -->
            <div v-if="!loading && suggestions.length > 0" class="ai-section">
                <strong>Suggested Responses:</strong>
                <div class="ui divided list" style="margin-top: 0.5em;">
                    <div v-for="(s, i) in suggestions" :key="i" class="item suggestion-item">
                        <div class="content">
                            <div class="header">
                                <code>{{ s.entry.key }}</code>
                                <!--only display if parent passed showUseButton as prop-->
                                <button
                                    v-if="showUseButton"
                                    class="ui mini basic blue button"
                                    style="float: right; margin-top: -4px;"
                                    @click="useSuggestion(s.entry)"
                                >
                                    <i class="check icon"></i> Use this
                                </button>
                            </div>
                            <div class="description" style="margin-top: 4px; color: #666;">
                                {{ truncate(s.entry.value, 120) }}
                            </div>
                            <div style="margin-top: 4px;">
                                <span :class="categoryClass(s.entry.category)" class="mini">
                                    {{ s.entry.category }}
                                </span>
                                <span :class="priorityClass(s.entry.priority)" class="mini">
                                    {{ s.entry.priority }}
                                </span>
                                <span class="score-badge">
                                    score: {{ s.score }}
                                </span>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            <!-- No suggestions -->
            <div v-if="!loading && suggestions.length === 0 && classification" class="ai-section">
                <em style="color: #999;">No matching entries found. Type more text for better results.</em>
            </div>
        </div>
    </div>
</template>

<script>
import { api } from '../../api/helpers';

export default {
    name: 'ai-suggestion',
    props: {
        text: {
            type: String,
            default: ''
        },
        showUseButton: {
            type: Boolean,
            default: true
        }
    },
    data() {
        return {
            classification: null,
            suggestions: [],
            loading: false,
            collapsed: false,
            debounceTimer: null
        };
    },
    watch: {
        // Debounced watch — waits 500ms after user stops typing
        text: {
            immediate: true,
            handler(newVal) {
                clearTimeout(this.debounceTimer);
                if (!newVal || newVal.trim().length < 3 || newVal.includes('undefined')) {
                    this.classification = null;
                    this.suggestions = [];
                    return;
                }
                this.debounceTimer = setTimeout(() => {
                    this.analyze(newVal);
                }, 500);
            }
        }
    },
    methods: {
        async analyze(text) {
            this.loading = true;
            try {
                // Call classify and suggest in parallel
                const [classifyResult, suggestResult] = await Promise.all([
                    api.classifyText(text),
                    api.suggestResponses(text, 3)
                ]);
                console.log('[AI] classify:', classifyResult, 'suggest:', suggestResult);

                if (classifyResult) {
                    this.classification = classifyResult;
                }
                if (suggestResult) {
                    this.suggestions = suggestResult.suggestions || [];
                }
            } catch (err) {
                console.error('AI analysis failed:', err);
            }
            this.loading = false;
        },
        useSuggestion(entry) {
            this.$emit('useSuggestion', {
                key: entry.key,
                value: entry.value,
                category: entry.category,
                priority: entry.priority
            });
        },
        truncate(text, maxLen) {
            if (!text) return '';
            return text.length > maxLen ? text.substring(0, maxLen) + '...' : text;
        },
        categoryClass(category) {
            const classes = {
                IT: 'ui blue label',
                Billing: 'ui teal label',
                HR: 'ui purple label',
                General: 'ui grey label'
            };
            return classes[category] || 'ui label';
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
    beforeUnmount() {
        clearTimeout(this.debounceTimer);
    }
};
</script>

<style scoped>
.ai-panel {
    margin-top: 1.5em;
    border-left: 3px solid var(--primary, #3b82f6) !important;
    background: var(--card-bg, rgba(255,255,255,0.03)) !important;
    border: 1px solid var(--border, rgba(255,255,255,0.06)) !important;
    border-left: 3px solid var(--primary, #3b82f6) !important;
    border-radius: 12px !important;
    padding: 16px 20px !important;
    box-shadow: none !important;
}

.ai-header {
    cursor: pointer;
    user-select: none;
}
.ai-header h4 {
    color: inherit !important;
    opacity: 0.7;
}
.ai-header:hover { opacity: 0.8; }

.ai-section {
    margin-top: 1em;
}
.ai-section strong {
    font-size: 0.82em;
    text-transform: uppercase;
    letter-spacing: 0.04em;
    opacity: 0.5;
}

.suggestion-item {
    padding: 0.8em 0 !important;
    border-color: var(--border, rgba(255,255,255,0.06)) !important;
}
.suggestion-item:hover {
    background: rgba(255,255,255,0.03);
}
.suggestion-item .header code {
    font-family: 'JetBrains Mono', monospace;
    font-size: 0.95em;
    font-weight: 600;
    color: var(--primary, #60a5fa);
}
.suggestion-item .description {
    color: inherit !important;
    opacity: 0.6;
}

.confidence-badge {
    font-size: 0.8em;
    opacity: 0.4;
    margin-left: 0.5em;
    font-style: italic;
}

.score-badge {
    font-size: 0.75em;
    opacity: 0.3;
    margin-left: 0.5em;
}

.mini {
    font-size: 0.75em !important;
}
</style>
