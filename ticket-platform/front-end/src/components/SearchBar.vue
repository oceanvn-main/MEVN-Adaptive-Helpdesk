<!--
  SearchBar.vue — Fuzzy search input with dropdown results
  
  Role: Provides a search input for finding knowledge-base entries.
        Uses debounced API calls (300ms) to avoid excessive requests.
        Shows matching results in a dropdown with key, category, and preview.
  
  Used by: Entries.vue (top of the entries page)
  
  Emits:
    - searchResults(results) : When search results are returned from API
    - clear                  : When search query is cleared (< 2 chars)
  
  Key behaviour:
    - Debounced (300ms) — waits for user to stop typing
    - Minimum 2 characters before searching
    - Clicking a result navigates to /entries/:id
-->
<template>
    <div class="ui search">
        <div class="ui icon input fluid">
            <!-- Everty keystore fires onSearch
             Typing updates this.query
             v-model creates two-way binding-->
            <input
                type="text"
                placeholder="Search entries (fuzzy)..."
                v-model="query"
                @input="onSearch" 
            />
            <i class="search icon"></i>
        </div>
        <!-- Dropdown results -->
        <div v-if="results.length > 0" class="results-dropdown">
            <!--:key="i" treat key as JS object, key is special Vue attribute (unique identifier for this element) -->
            <div
                v-for="(entry, i) in results"
                :key="i"
                class="result-item"
                @click="selectEntry(entry)"
            >
                <strong>{{ entry.key }}</strong>
                <span class="category-tag">{{ entry.category }}</span>
                <p>{{ truncate(entry.value, 60) }}</p>
            </div>
        </div>
        <div v-if="query.length >= 2 && results.length === 0 && !loading" class="results-dropdown">
            <div class="result-item no-match">No matches found</div>
        </div>
    </div>
</template>

<script>
import { api } from '../../api/helpers';

export default {
    name: 'search-bar',
    data() {
        return {
            query: '',
            results: [],
            loading: false,
            debounceTimer: null
        };
    },
    methods: {
        onSearch() {
            // Debounce — wait 300ms after last keystroke
            clearTimeout(this.debounceTimer);
            if (this.query.length < 2) {
                this.results = [];
                this.$emit('clear');
                return;
            }
            this.debounceTimer = setTimeout(async () => {
                this.loading = true;
                const res = await api.searchEntries(this.query);
                this.results = res ? res.data : [];
                this.loading = false;
                this.$emit('searchResults', this.results);
            }, 300);
        },
        selectEntry(entry) {
            this.$router.push(`/entries/${entry.id}`);
        },
        truncate(text, len) {
            return text && text.length > len ? text.substring(0, len) + '...' : text;
        }
    }
};
</script>

<style scoped>
.results-dropdown {
    position: absolute;
    z-index: 100;
    background: white;
    border: 1px solid #ddd;
    border-top: none;
    width: 100%;
    max-height: 250px;
    overflow-y: auto;
    box-shadow: 0 2px 8px rgba(0,0,0,0.15);
}
.result-item {
    padding: 10px 14px;
    cursor: pointer;
    border-bottom: 1px solid #f0f0f0;
}
.result-item:hover {
    background: #f5f5f5;
}
.result-item p {
    margin: 4px 0 0;
    color: #666;
    font-size: 0.9em;
}
.category-tag {
    background: #e8e8e8;
    padding: 2px 8px;
    border-radius: 3px;
    font-size: 0.8em;
    margin-left: 8px;
}
.no-match {
    color: #999;
    font-style: italic;
}
.ui.search {
    position: relative;
    margin-bottom: 1em;
}
</style>
