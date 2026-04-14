import { createRouter, createWebHistory } from 'vue-router'; // from node_modules
import { auth } from '../api/auth';

//import {name} from .. -> {name} will be used as aliasing for RHS

// === Page Components ===
import Entries from './views/Entries.vue';
import New from './views/New.vue';
import Show from './views/Show.vue';
import Edit from './views/Edit.vue';
import Test from './views/Test.vue';
import Chat from './views/Chat.vue';
import Dashboard from './views/Dashboard.vue';
import Tickets from './views/Tickets.vue';
import TicketNew from './views/TicketNew.vue';
import TicketShow from './views/TicketShow.vue';
import Login from './views/Login.vue';
import Register from './views/Register.vue';
import AdminPanel from './views/AdminPanel.vue';
import Profile from './views/Profile.vue';

//createRouter({}) , where {} is a config object
// process.env.BASE_URL = "/" . set by Vue CLI at build time
// createWebHistory(process.env.BASE_URL) -> return a history object that uses clean URLs
//Tell Vue Router to use  the browsers's history API
//When navigate, no page reload, just history.pushState() 
// window.history.pushState({}, '', '/entries'); -> URL bar changes, brow history updates.

//User clicks router link to /entries
//call history.pushState()
//Router matches
//router-view swaps
// mounted() (with empty data) runs -> axios.get() -> populate data update the empty 
const router = createRouter(
    { // Router two, from front-end Vue Router
        history: createWebHistory(process.env.BASE_URL), //createWebHistory from node_modules (vue-router)
        linkActiveClass: 'active', //Tell Vue what CSS class to add to <router-link> when its route matches the current URL
        routes: [
            {
                path: '/', //Match with the URL localhost:8080/
                redirect: '/entries' // Tell router to redirect to /entries
            },
            {
                path: '/login',
                name: 'login',
                component: Login // Render what component when URLs match?
            },
            {
                path: '/register',
                name: 'register',
                component: Register
            },
            {
                path: '/entries',
                name: 'entries',
                component: Entries,
                meta: { requiresAuth: true }
            },
            {
                path: '/dashboard',
                name: 'dashboard',
                component: Dashboard,
                meta: { requiresAuth: true }
            },
            {
                path: '/entries/new',
                name: 'new',
                component: New,
                meta: { requiresAuth: true }
            },
            {
                path: '/test',
                name: 'test',
                component: Test,
                meta: { requiresAuth: true }
            },
            {
                path: '/chat',
                name: 'chat',
                component: Chat,
                meta: { requiresAuth: true }
            },
            {
                path: '/entries/:id',
                name: 'show',
                component: Show,
                meta: { requiresAuth: true }
            },
            {
                path: '/entries/:id/edit',
                name: 'edit',
                component: Edit,
                meta: { requiresAuth: true }
            },
            {
                path: '/tickets',
                name: 'tickets',
                component: Tickets,
                meta: { requiresAuth: true }
            },
            {
                path: '/tickets/new',
                name: 'ticket-new',
                component: TicketNew,
                meta: { requiresAuth: true }
            },
            {
                path: '/tickets/:id',
                name: 'ticket-show',
                component: TicketShow,
                meta: { requiresAuth: true }
            },
            {
                path: '/admin',
                name: 'admin',
                component: AdminPanel,
                meta: { requiresAuth: true }
            },
            {
                path: '/profile',
                name: 'profile',
                component: Profile,
                meta: { requiresAuth: true }
            }
        ]
    });

// Route guard — runs BEFORE every navigation
router.beforeEach((to, from, next) => {
    if (to.meta.requiresAuth && !auth.isAuthenticated()) {
        next('/login');   // No token → redirect to login
    } else {
        next();           // Has token or public route → allow
    }
});

export default router;