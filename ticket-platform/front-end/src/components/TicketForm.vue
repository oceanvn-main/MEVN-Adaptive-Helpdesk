<!--
  TicketForm.vue — Form for creating and editing support tickets
  
  Role: Provides the ticket creation/edit form with fields for title,
        description, category, priority, tags, and image attachments.
        Integrates AI components: AiSuggestion (response suggestions),
        SimilarTickets (duplicate detection), and TagInput (smart tagging).
  
  Used by: Tickets.vue (via "New" button), TicketShow.vue (edit mode)
  
  Props:
    - ticket (Object) : The ticket data to edit (defaults to empty for create)
  
  Emits:
    - submit(ticket) : When user submits the valid form
  
  Child components:
    - AiSuggestion   : Shows AI predictions as user types description
    - SimilarTickets  : Shows duplicate tickets as user types title
    - TagInput        : Smart tag selector with AI auto-tagging
    - ImageUpload     : Drag-and-drop image attachment
-->
<template>
    <div class="ui form">
        <div class="field">
            <label>Title</label>
            <input type="text" v-model="localTicket.title" placeholder="Brief summary of your issue" />
        </div>

        <!-- Duplicate detection panel (Phase 12) -->
        <similar-tickets
            :results="similarResults"
            @select="onSimilarSelect"
        ></similar-tickets>

        <div class="field">
            <label>Description</label>
            <textarea rows="5" v-model="localTicket.description" placeholder="Describe your issue in detail..."></textarea>
        </div>
        <div class="two fields">
            <div class="field">
                <label>Category</label>
                <select class="ui dropdown" v-model="localTicket.category">
                    <!-- bind value(html attribute) to what ever "cat" take, and sync it with v-model ="localTicket.category" -->
                    <option v-for="cat in domainConfig.categories" :key="cat" :value="cat">{{ cat }}</option>
                </select>
            </div>
            <div class="field">
                <label>Priority</label>
                <select class="ui dropdown" v-model="localTicket.priority">
                    
                    <option v-for="p in domainConfig.priorities" :key="p" :value="p">{{ p }}</option>
                </select>
            </div>
        </div>
        <div class="field">
            <label>Tags</label>
            <tag-input
                v-model="localTicket.tags"
                :title="localTicket.title"
                @suggest-category="onSuggestCategory"
            ></tag-input>
        </div>
        <div class="field">
            <label>Attachments</label>
            <image-upload v-model="localTicket.images"></image-upload>
        </div>
        <button class="ui primary button" @click="submit">
            {{ isEdit ? 'Update ' + domainConfig.labels.ticket : 'Submit ' + domainConfig.labels.ticket }}
        </button>
    </div>
</template>

<script>
import TagInput from './TagInput.vue';
import SimilarTickets from './SimilarTickets.vue';
import ImageUpload from './ImageUpload.vue';
import { api } from '../../api/helpers';
import { getConfig } from '../services/config'; // Phase 18: Domain config

export default {
    name: 'TicketForm',
    components: {
        'tag-input': TagInput,
        'similar-tickets': SimilarTickets,
        'image-upload': ImageUpload
    },
    props: {// Declare what data this component expect to receives from its parent component
        ticket: { type: Object, required: true },
        isEdit: { type: Boolean, default: false }
    },
    data() {
        return {
            localTicket: { ...this.ticket },
            similarResults: [],
            searchTimeout: null,
            domainConfig: getConfig() // Phase 18: Domain config
        };
    },
    watch: { // React to specific data changes
        ticket(newVal) { // What ticket, callback (newVal)
            this.localTicket = { ...newVal }; // recopy from parent, form field update automatically (v-model)
        },
        // Debounced title watching for duplicate detection
        'localTicket.title'(newTitle) { // dot breaks JS syntax, wrap in quotes to make it valid prop name
            // What to what = localTicket.title, callback (newTitle)
            clearTimeout(this.searchTimeout); // Cancel any pending search
            if (!newTitle || newTitle.trim().length < 5) { // if title is empty or less than 5 characters
                this.similarResults = [];
                return;
            }
            //Wait 500 ms then search when user stop typing
            this.searchTimeout = setTimeout(async () => {
                const result = await api.findSimilar(newTitle);
                if (result && result.results) {
                    this.similarResults = result.results;
                }
            }, 500);
        }
    },
    methods: {
        submit() {
            this.$emit('submit', this.localTicket); // event name , payload
        },
        onSuggestCategory(category) {
            this.localTicket.category = category;
        },
        //Use when usineg clicks one suggestion from similar tickets
        onSimilarSelect(item) {
            // Navigate to the selected ticket or entry
            if (item.type === 'ticket') {
                this.$router.push('/tickets/' + item.id);
            } else {
                // For entries, navigate to entries list or show details
                this.$router.push('/entries');
            }
        }
    }
};
</script>

<style scoped>
textarea {
    width: 100%;
    resize: vertical;
}
</style>
