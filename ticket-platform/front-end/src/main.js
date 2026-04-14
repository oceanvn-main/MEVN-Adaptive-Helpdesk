import { createApp } from 'vue'; // Vue 3 createApp. Destructured import-grab only createApp from vue
import App from './App.vue'; // Root component
import router from './router'; // Vue Router config

import 'semantic-ui-css/semantic.min.css'; // Load semantic UI CSS

//Toast notifications
import Toast from 'vue-toastification';
import 'vue-toastification/dist/index.css';


const app = createApp(App); // Create the Vue app instance. Make the app with root component
app.use(router)    // → registers <router-view>, <router-link>, $router, $route
app.use(Toast, {
    timeout: 3000,
    position: 'top-right'
});

app.mount('#app'); // Mount to <div id="app"> in index.html

//serve.js orchastrate/delegate webpage to read this file
// Build dependency graph, loader process, chunking, minification, optimization, and finally bundle all into static files