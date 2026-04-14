// API Client — Helpdesk API
import axios from 'axios';
import { auth } from './auth';

const baseURL = 'http://localhost:5000/api/';

// Attach JWT token to every request automatically
axios.interceptors.request.use(config => {
    const token = auth.getToken();
    if (token) {
        config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
});

// First call get
// function (...params) {
    //     return fn(...params).catch(error => {
    //         console.log(error);
    //         if (error.response && error.response.status === 401) {
    //             // Don't logout+redirect if this IS the login/register request
    //             const url = error.response.config?.url || '';
    //             if (!url.includes('/auth/login') && !url.includes('/auth/register')) {
    //                 auth.logout();
    //                 window.location.href = '/login';
    //             }
    //         }
    //     });
    // };

//Second call get 
// fn(...params).catch(error => {
//     //         console.log(error);
//     //         if (error.response && error.response.status === 401) {
//     //             // Don't logout+redirect if this IS the login/register request
//     //             const url = error.response.config?.url || '';
//     //             if (!url.includes('/auth/login') && !url.includes('/auth/register')) {
//     //                 auth.logout();
//     //                 window.location.href = '/login';
//     //             }
//     //         }
//     //     });
// Where fn is the ORIGINAL function that pass inside handleError({here})

const handleError = function (fn) {
    return function (...params) {
        return fn(...params).catch(error => {
            console.log(error);
            if (error.response && error.response.status === 401) {
                // Don't logout+redirect if this IS the login/register request
                const url = error.response.config?.url || '';
                if (!url.includes('/auth/login') && !url.includes('/auth/register')) {
                    auth.logout();
                    window.location.href = '/login';
                }
            }
        });
    };
};


//Define Recipes
export const api = {
    // Entry CRUD
    getEntry: handleError(async id => {
        const res = await axios.get(baseURL + 'entries/' + id);
        return res.data;
    }),
    getEntries: handleError(async (params = {}) => {
        const res = await axios.get(baseURL + 'entries', { params });
        return res.data;
    }),
    deleteEntry: handleError(async id => {
        const res = await axios.delete(baseURL + 'entries/' + id);
        return res.data;
    }),
    createEntry: handleError(async payload => {
        const res = await axios.post(baseURL + 'entries', payload);
        return res.data;
    }),
    updateEntry: handleError(async payload => {
        const res = await axios.put(baseURL + 'entries/' + payload.id, payload);
        return res.data;
    }),

    // Search
    searchEntries: handleError(async (query) => {
        const res = await axios.get(baseURL + 'entries/search', { params: { q: query } });
        return res.data;
    }),

    // Auth
    login: handleError(async (email, password) => {
        const res = await axios.post(baseURL + 'auth/login', { email, password });
        return res.data;
    }),
    register: handleError(async (name, email, password) => {
        const res = await axios.post(baseURL + 'auth/register', { name, email, password });
        return res.data;
    }),
    getMe: handleError(async () => {
        const res = await axios.get(baseURL + 'auth/me');
        return res.data;
    }),
    updateProfile: handleError(async (payload) => {
        const res = await axios.put(baseURL + 'users/me', payload);
        return res.data;
    }),

    // AI
    classifyText: handleError(async (text) => {
        const res = await axios.post(baseURL + 'ai/classify', { text });
        return res.data;
    }),
    suggestResponses: handleError(async (text, limit = 3) => {
        const res = await axios.post(baseURL + 'ai/suggest', { text, limit });
        return res.data;
    }),
    trainAi: handleError(async () => {
        const res = await axios.post(baseURL + 'ai/train');
        return res.data;
    }),

    // Dashboard
    getStats: handleError(async () => {
        const res = await axios.get(baseURL + 'entries/stats');
        return res.data;
    }),

    // Tickets
    getTickets: handleError(async (params = {}) => {
        const res = await axios.get(baseURL + 'tickets', { params });
        return res.data;
    }),
    getTicket: handleError(async (id) => {
        const res = await axios.get(baseURL + 'tickets/' + id);
        return res.data;
    }),
    createTicket: handleError(async (payload) => {
        const res = await axios.post(baseURL + 'tickets', payload);
        return res.data;
    }),
    updateTicket: handleError(async (id, payload) => {
        const res = await axios.put(baseURL + 'tickets/' + id, payload);
        return res.data;
    }),
    deleteTicket: handleError(async (id) => {
        const res = await axios.delete(baseURL + 'tickets/' + id);
        return res.data;
    }),
    assignTicket: handleError(async (id, agentId) => {
        const res = await axios.put(baseURL + 'tickets/' + id + '/assign', { assignedTo: agentId });
        return res.data;
    }),
    changeTicketStatus: handleError(async (id, status) => {
        const res = await axios.put(baseURL + 'tickets/' + id + '/status', { status });
        return res.data;
    }),
    getTicketStats: handleError(async () => {
        const res = await axios.get(baseURL + 'tickets/stats');
        return res.data;
    }),

    // Answers
    getAnswers: handleError(async (ticketId) => {
        const res = await axios.get(baseURL + 'tickets/' + ticketId + '/answers');
        return res.data;
    }),
    createAnswer: handleError(async (ticketId, body) => {
        const res = await axios.post(baseURL + 'tickets/' + ticketId + '/answers', { body });
        return res.data;
    }),
    updateAnswer: handleError(async (answerId, body) => {
        const res = await axios.put(baseURL + 'answers/' + answerId, { body });
        return res.data;
    }),
    deleteAnswer: handleError(async (answerId) => {
        const res = await axios.delete(baseURL + 'answers/' + answerId);
        return res.data;
    }),
    acceptAnswer: handleError(async (answerId) => {
        const res = await axios.post(baseURL + 'answers/' + answerId + '/accept');
        return res.data;
    }),

    // Tags
    getTags: handleError(async () => {
        const res = await axios.get(baseURL + 'tags');
        return res.data;
    }),
    searchTags: handleError(async (query) => {
        const res = await axios.get(baseURL + 'tags/search?q=' + encodeURIComponent(query));
        return res.data;
    }),
    createTag: handleError(async (name, category) => {
        const res = await axios.post(baseURL + 'tags', { name, category });
        return res.data;
    }),
    deleteTag: handleError(async (tagId) => {
        const res = await axios.delete(baseURL + 'tags/' + tagId);
        return res.data;
    }),

    // AI Auto-Tag
    autoTag: handleError(async (text) => {
        const res = await axios.post(baseURL + 'ai/auto-tag', { text });
        return res.data;
    }),

    // AI Duplicate Detection
    findSimilar: handleError(async (text, limit = 5) => {
        const res = await axios.post(baseURL + 'ai/find-similar', { text, limit });
        return res.data;
    }),

    // Image Upload (Phase 13)
    uploadImage: handleError(async (file) => {
        const formData = new FormData();
        formData.append('image', file);
        const res = await axios.post(baseURL + 'uploads', formData, {
            headers: { 'Content-Type': 'multipart/form-data' }
        });
        return res.data;
    }),

    // Voting (Phase 14)
    voteOnTicket: handleError(async (ticketId, value) => {
        const res = await axios.post(baseURL + `tickets/${ticketId}/vote`, { value });
        return res.data;
    }),

    voteOnAnswer: handleError(async (answerId, value) => {
        const res = await axios.post(baseURL + `answers/${answerId}/vote`, { value });
        return res.data;
    }),

    // Notifications (Phase 15)
    getNotifications: handleError(async () => {
        const res = await axios.get(baseURL + 'notifications');
        return res.data;
    }),

    getUnreadCount: handleError(async () => {
        const res = await axios.get(baseURL + 'notifications/count');
        return res.data;
    }),

    markNotificationRead: handleError(async (notifId) => {
        const res = await axios.put(baseURL + `notifications/${notifId}/read`);
        return res.data;
    }),

    markAllNotificationsRead: handleError(async () => {
        const res = await axios.put(baseURL + 'notifications/read-all');
        return res.data;
    }),

    // User Management (Admin Panel)
    getUsers: handleError(async () => {
        const res = await axios.get(baseURL + 'users');
        return res.data;
    }),

    updateUserRole: handleError(async (userId, role) => {
        const res = await axios.put(baseURL + `users/${userId}/role`, { role });
        return res.data;
    }),

    deleteUser: handleError(async (userId) => {
        const res = await axios.delete(baseURL + `users/${userId}`);
        return res.data;
    }),

    // Image Upload (Phase 13)
    uploadImage: handleError(async (file) => {
        const formData = new FormData();
        formData.append('image', file);
        const res = await axios.post(baseURL + 'uploads', formData, {
            headers: { 'Content-Type': 'multipart/form-data' }
        });
        return res.data;
    })
};