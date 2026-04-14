<!--
  New.vue — Create page for a new knowledge-base entry (CRUD Create)
  
  Role: Provides the "Create Entry" page. Passes an empty entry object
        to EntryForm for user input, and includes an AI suggestion panel
        that analyzes the key+value text as the user types.
  
  Route: /entries/new (via navbar "+ New" button)
  
  Child components:
    - EntryForm     : The CRUD form with 4 fields (key, value, category, priority)
    - AiSuggestion  : AI panel that suggests similar existing entries
-->
<template>
    <div>
        <h1>New Entry</h1>
        <entry-form
            :entry="entry"
            @createOrUpdate="createOrUpdate"
        ></entry-form>

        <!-- AI Assistant — analyzes text as user types -->
        <ai-suggestion
            :text="aiInputText"
            @useSuggestion="onUseSuggestion"
        ></ai-suggestion>
    </div>
</template>

<script>
import EntryForm from '../components/EntryForm.vue';
import AiSuggestion from '../components/AiSuggestion.vue';
import { api } from '../../api/helpers';

export default {
    name: 'new-entry',
    components: {
        'entry-form': EntryForm,
        'ai-suggestion': AiSuggestion
    },
    data() {
        return {
            entry: {
                key: '',
                value: '',
                category: 'General',
                priority: 'Medium'
            }
        };
    },
    computed: {
        // Combine key + value for AI analysis
        aiInputText() {
            return `${this.entry.key} ${this.entry.value}`.trim();
        }
    },
    methods: {
        async createOrUpdate(entry) {
            const res = await api.createEntry(entry);
            alert('Entry created successfully!');
            this.$router.push(`/entries/${res.id}`);
        },
        onUseSuggestion(suggestion) {
            // Auto-fill form fields with the selected suggestion
            this.entry.key = suggestion.key;
            this.entry.value = suggestion.value;
            this.entry.category = suggestion.category;
            this.entry.priority = suggestion.priority;
        }
    }
};
</script>
