<!--
  EntryForm.vue — CRUD form for knowledge-base entries
  
  Role: Provides the Create/Update form for helpdesk entries.
        Contains 4 fields: Issue Code (key), Response (value), Category, Priority.
        This is the core CRUD form required by the COMP1842 coursework.
  
  Used by: Entries.vue (Create page), Show.vue (Edit page)
  
  Props:
    - entry (Object) : The entry data to edit { key, value, category, priority }
                       Defaults to empty fields for "Create" mode
  
  Emits:
    - createOrUpdate(entry) : When user submits the valid form
  
  Validation: Client-side check that key and value are not empty
-->
<template>
  <form action="#" @submit.prevent="onSubmit">
     <p v-if="errorsPresent" class="error">Please fill out required fields!</p>
 
     <div class="ui labeled input fluid">
       <div class="ui label">
         <i class="code icon"></i> Issue Code
       </div>
       <input type="text" placeholder="e.g. PWD_RESET" v-model="entry.key" />
     </div>
 
     <div class="ui labeled input fluid">
       <div class="ui label">
         <i class="comment outline icon"></i> Response
       </div>
       <input type="text" placeholder="Standard response text..." v-model="entry.value" />
     </div>

     <div class="ui labeled input fluid">
       <div class="ui label">
         <i class="folder icon"></i> Category
       </div>
       <select class="ui dropdown" v-model="entry.category">
         <option value="General">General</option>
         <option value="IT">IT</option>
         <option value="Billing">Billing</option>
         <option value="HR">HR</option>
       </select>
     </div>

     <div class="ui labeled input fluid">
       <div class="ui label">
         <i class="flag icon"></i> Priority
       </div>
       <select class="ui dropdown" v-model="entry.priority">
         <option value="Low">Low</option>
         <option value="Medium">Medium</option>
         <option value="High">High</option>
         <option value="Critical">Critical</option>
       </select>
     </div>
 
     <button class="positive ui button">Submit</button>
   </form>
 </template>
 
 <script>
 export default { // Export an object
   name: 'entry-form',
   props: { // Data received from parent component
     entry: {
       type: Object,
       required: false, // Parent doesn't have to pass it
       default: () => { // If parent doesn't pass, use this default, default is a function, NOT OBJECT
        return {
          key: '',
          value: '',
          category: 'General',
          priority: 'Medium'
        };
       }
     }
   },
   data() { // function return an object
     return {
       errorsPresent: false
     };
   },
   methods: {
     onSubmit: function() {
       if (this.entry.key === '' || this.entry.value === ''){
        this.errorsPresent = true;
       } else {
        this.errorsPresent = false;
        this.$emit('createOrUpdate', this.entry);
       }
     }
   }
 };
 </script>
 
 <style scoped>
 .error {
   color: red;
 }
 select {
   padding: 8px;
   border: 1px solid #ddd;
   width: 100%;
 }
 </style>
