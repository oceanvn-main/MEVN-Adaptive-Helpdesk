<!--
  Words.vue — Legacy vocabulary listing page from lab exercises
  
  Role: Original CRUD listing page from the weekly lab tasks. Displays
        German/English word pairs in a table with Show, Edit, and Destroy
        actions. Kept in the codebase as reference for the lab-to-coursework 
        transition. The Entries.vue view replaced this for the helpdesk system.
  
  Route: /words (legacy, may not be active in current router config)
  
  Child components:
    - None (standalone table view)
-->
<template> <!--- Template can directly access anything defined in data(), computed, or methods -->
    <div>
        <h1>Words</h1>
        <table id="words" class="ui celled compact table">
            <thead>
                <tr>
                    <th>English</th>
                    <th>German</th>
                    <th colspan="3"></th>
                </tr>
            </thead>
            <tr v-for="(word, i) in words" :key="i">
                <td>{{ word.english }}</td>
                <td>{{ word.german }}</td>
                <td width="75" class="center aligned">
                <!--- route.js have field /:id waiting to be filled. We fill it with word.id-->
                <!--- <router-link> </router-link> Component, :to mean dynamic binding, navigate to route named 'show' from router.js, pass word.id as the :id param-->
                <!--- this.$route.params.id-->
            
                <router-link :to="{name: 'show', params: {id: word.id}}">Show</router-link>
                </td>
                <td width="75" class="center aligned">
                    <router-link :to="{name: 'edit', params: {id: word.id}}">Edit</router-link>
                </td>
                <!--- Prevent <a> from navigating -->
                <td width="75" class="center aligned" @click.prevent="onDestroy(word.id)"> 
                    <a :href="`/words/${word.id}`">Destroy</a>
                </td>
            </tr>
        </table>
    </div>
</template>

<script>
import { api } from '../../api/helpers';

export default {
    name: 'words',
    data() {
        return {
            words: [] // Start empty
        };
    },
    methods: {
        async onDestroy(id){
            const sure = window.confirm('Are you sure?');
            if (!sure) return;
            await api.deleteWord(id);
            alert('Word deleted successfully!');
            const newWords = this.words.filter(word => word.id !== id); // Remove the word form local list without re-fetching form the server
            this.words = newWords;
        }
    },
    async mounted() {
        this.words = await api.getWords(); // Calls GET /words and fill in this.words. Vue detects change and updates the table automatically
    }
};
</script>
