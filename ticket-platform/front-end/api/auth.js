// Auth helper — manages JWT token in localStorage (build-in)
// window.localStorage = { getItem(), setItem(), removeItem(), clear() }

export const auth = {
    // Save token + user after login/register
    setSession(data) {
        localStorage.setItem('token', data.token); // Store JWT as plain string
        localStorage.setItem('user', JSON.stringify({ // Store user as JSON string
            id: data.id,              // From UserDTO — explicit field mapping
            name: data.name,
            email: data.email,
            role: data.role,
            avatar: data.avatar || ''
        }));
    },

    // Get stored token
    getToken() {
        return localStorage.getItem('token'); //Used by api/helpers.js to attach the token
    },

    // Get stored user
    getUser() {
        const user = localStorage.getItem('user');
        return user ? JSON.parse(user) : null;
    },

    // Check if logged in
    isAuthenticated() {
        return !!localStorage.getItem('token');
    },

    // Clear session (logout)
    logout() {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
    }
};
