<!--
  TagInput.vue — Smart tag selector with autocomplete and AI suggestions
  
  Role: Lets users add tags to tickets via manual search or AI auto-tagging.
        Combines three features:
        1. Chip display — shows selected tags as removable chips
        2. Autocomplete — searches existing tags from the database
        3. AI suggestions — auto-suggests tags based on ticket title via NLP
  
  Used by: TicketForm.vue (tag field when creating/editing tickets)
  
  Props:
    - modelValue (Array)  : v-model — array of selected tag names
    - title (String)      : Ticket title — passed to AI for auto-tag generation
  
  Emits:
    - update:modelValue       : When tags are added/removed (v-model pattern)
    - suggest-category(name)  : When user clicks "Apply" on AI category suggestion
-->
<template>
    <div class="tag-input-wrapper">
        <!-- Selected tags (chips) -->
        <div class="selected-tags" v-if="selectedTags.length > 0">
            <span class="ui teal label tag-chip" v-for="tag in selectedTags" :key="tag">
                <i class="tag icon"></i> {{ tag }}
                <i class="delete icon" @click="removeTag(tag)"></i>
            </span>
        </div>

        <!-- Input with autocomplete -->
        <div class="ui input tag-search" style="width: 100%;">
            <input
                type="text"
                v-model="searchQuery"
                @input="onSearch"
                @keydown.enter.prevent="addCustomTag"
                placeholder="Type to search tags or add new..."
            />
        </div>

        <!-- Autocomplete dropdown -->
        <div class="autocomplete-dropdown" v-if="showDropdown && suggestions.length > 0">
            <div
                class="autocomplete-item"
                v-for="tag in suggestions"
                :key="tag.id || tag.name"
                @click="addTag(tag.name)"
            >
                <span class="tag-name">{{ tag.name }}</span>
                <span class="tag-count">{{ tag.usageCount || 0 }} tickets</span>
            </div>
        </div>

        <!-- AI Suggestions -->
        <div class="ai-suggestions" v-if="aiTags.length > 0">
            <div class="ai-header">
                <i class="magic icon"></i> AI Suggested Tags:
            </div>
            <div class="ai-tags">
                <span
                    class="ui basic blue label ai-tag"
                    v-for="tag in aiTags"
                    :key="tag"
                    @click="addTag(tag)"
                >
                    <i class="plus icon"></i> {{ tag }}
                </span>
            </div>
        </div>

        <!-- AI Category suggestion -->
        <div class="ai-category" v-if="aiCategory && aiCategory !== 'General'">
            <i class="lightbulb icon"></i>
            Suggested category: <strong>{{ aiCategory }}</strong>
            <span class="ui mini blue button" @click="$emit('suggest-category', aiCategory)" style="margin-left: 8px;">
                Apply
            </span>
        </div>
    </div>
</template>

<script>
import { api } from '../../api/helpers';

export default {
    name: 'TagInput',
    props: {
        modelValue: { type: Array, default: () => [] },   // v-model
        title: { type: String, default: '' }               // ticket title for AI
    },
    emits: ['update:modelValue', 'suggest-category'],
    data() {
        return {
            searchQuery: '',
            suggestions: [],
            showDropdown: false,
            aiTags: [],
            aiCategory: '',
            searchTimeout: null,
            aiTimeout: null
        };
    },
    computed: {
        selectedTags() {
            return this.modelValue || [];
        }
    },
    watch: {
        // When title changes, trigger AI auto-tag (debounced)
        title(newTitle) {
            clearTimeout(this.aiTimeout);
            if (!newTitle || newTitle.trim().length < 5) {
                this.aiTags = [];
                this.aiCategory = '';
                return;
            }
            this.aiTimeout = setTimeout(async () => {
                const result = await api.autoTag(newTitle);
                if (result) {
                    // Filter out tags already selected
                    const all = [...(result.suggestedTags || []), ...(result.relatedTags || [])];
                    this.aiTags = [...new Set(all)].filter(t => !this.selectedTags.includes(t));
                    this.aiCategory = result.category || '';
                }
            }, 500);
        }
    },
    methods: {
        onSearch() {
            clearTimeout(this.searchTimeout);
            const q = this.searchQuery.trim();
            if (q.length === 0) {
                this.suggestions = [];
                this.showDropdown = false;
                return;
            }

            this.searchTimeout = setTimeout(async () => {
                const results = await api.searchTags(q);
                if (results) {
                    // Filter out already selected tags
                    this.suggestions = results.filter(t => !this.selectedTags.includes(t.name));
                    this.showDropdown = true;
                }
            }, 300);
        },

        addTag(tagName) {
            const name = tagName.trim().toUpperCase();
            if (!name || this.selectedTags.includes(name)) return;

            const updated = [...this.selectedTags, name];
            this.$emit('update:modelValue', updated);

            // Remove from AI suggestions
            this.aiTags = this.aiTags.filter(t => t !== name);

            // Clear search
            this.searchQuery = '';
            this.suggestions = [];
            this.showDropdown = false;
        },

        addCustomTag() {
            const name = this.searchQuery.trim().toUpperCase();
            if (!name) return;
            this.addTag(name);
        },

        removeTag(tagName) {
            const updated = this.selectedTags.filter(t => t !== tagName);
            this.$emit('update:modelValue', updated);
        }
    }
};
</script>

<style scoped>
.tag-input-wrapper {
    position: relative;
}
.selected-tags {
    margin-bottom: 8px;
}
.tag-chip {
    margin: 2px 4px 2px 0 !important;
    cursor: default;
}
.tag-chip .delete.icon {
    cursor: pointer;
}
.tag-search input {
    width: 100%;
    padding: 8px;
    border: 1px solid #ddd;
    border-radius: 4px;
    font-family: inherit;
    font-size: inherit;
}
.autocomplete-dropdown {
    position: absolute;
    top: 100%;
    left: 0;
    right: 0;
    background: white;
    border: 1px solid #ddd;
    border-top: none;
    border-radius: 0 0 4px 4px;
    max-height: 200px;
    overflow-y: auto;
    z-index: 100;
    box-shadow: 0 4px 8px rgba(0,0,0,0.1);
}
.autocomplete-item {
    padding: 8px 12px;
    cursor: pointer;
    display: flex;
    justify-content: space-between;
    align-items: center;
}
.autocomplete-item:hover {
    background: #f0f0f0;
}
.tag-name {
    font-weight: bold;
    color: #333;
}
.tag-count {
    font-size: 0.85em;
    color: #888;
}
.ai-suggestions {
    margin-top: 10px;
    padding: 10px;
    background: #f8f9ff;
    border: 1px dashed #4a90d9;
    border-radius: 4px;
}
.ai-header {
    font-size: 0.9em;
    color: #4a90d9;
    margin-bottom: 6px;
    font-weight: bold;
}
.ai-tag {
    cursor: pointer;
    margin: 2px 4px 2px 0 !important;
    transition: all 0.2s;
}
.ai-tag:hover {
    background: #4a90d9 !important;
    color: white !important;
}
.ai-category {
    margin-top: 8px;
    padding: 6px 10px;
    background: #fffde7;
    border: 1px solid #ffd54f;
    border-radius: 4px;
    font-size: 0.9em;
    color: #6d4c00;
}

[data-theme-mode="dark"] .ai-category {
    background: #332d18;
    border-color: #5c4e1a;
    color: #ffd54f;
}
</style>
