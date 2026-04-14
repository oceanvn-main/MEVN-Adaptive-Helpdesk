<!--
  Edit.vue — Edit page for a knowledge-base entry
  
  Role: Loads an existing entry by ID from the URL params, passes it
        to the EntryForm component for editing, and sends the update
        to the API on submit. Redirects to the entry detail page after save.
  
  Route: /entries/:id/edit
  
  Child components:
    - EntryForm : Reusable CRUD form (shared with New.vue)
-->
<template>
    <div>
        <h1>Edit Entry</h1>
        <entry-form @createOrUpdate="createOrUpdate" :entry="this.entry"></entry-form>
    </div>
</template>

<script>
import EntryForm from '../components/EntryForm.vue';
import { api } from '../../api/helpers';

export default {
    name: 'edit-entry',
    components: {
        'entry-form': EntryForm
    },
    data: function() {
        return {
            entry: {}
        };
    },
    async mounted() {
        this.entry = await api.getEntry(this.$route.params.id);
    },
    methods: {
        createOrUpdate: async function(entry) {
            await api.updateEntry(entry);
            alert('Entry updated successfully!');
            this.$router.push(`/entries/${entry.id}`);
        }
    }
};
</script>
