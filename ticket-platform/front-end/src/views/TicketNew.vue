<!--
  TicketNew.vue — Create page for a new support ticket
  
  Role: Provides the "New Ticket" page. Passes an empty ticket object
        to TicketForm for user input, then POSTs the data to the API.
        Redirects to the new ticket's detail page on success.
  
  Route: /tickets/new (via navbar "+ New" or Tickets page button)
  
  Child components:
    - TicketForm : Full ticket form with AI integration, tags, images
-->
<template>
    <div>
        <h1><i class="plus circle icon"></i> New Ticket</h1>
        <!-- LEFT = property name , RIGHT = Variable name-->
         <!-- Pass variable as property name and handle to childs with name = LEFT-->
        <ticket-form
        
            :ticket="ticket"
            @submit="onSubmit"
        ></ticket-form>
    </div>
</template>

<script>
import TicketForm from '../components/TicketForm.vue';
import { api } from '../../api/helpers';

export default {
    name: 'TicketNew',
    components: { // Register as <
        'ticket-form': TicketForm
    },
    data() {
        return {
            ticket: {
                title: '',
                description: '',
                category: 'General',
                priority: 'Medium',
                tags: []
            }
        };
    },
    methods: {
        async onSubmit(ticket) {
            const res = await api.createTicket(ticket); // POST to backend API
            if (res) {
                alert('Ticket created successfully!');
                this.$router.push('/tickets/' + res.id); // Navigate to the new ticket's page
            }
        }
    }
};
</script>
