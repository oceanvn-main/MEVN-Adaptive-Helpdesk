<!--
  Register.vue — New user registration page
  
  Role: Provides the registration form with name, email, and password fields.
        Sends data to POST /api/auth/register, receives a JWT token on success,
        stores it via auth.setSession(), and redirects to the dashboard.
        New users are assigned the "viewer" role by default.
  
  Route: /register
  
  Features:
    - HTML5 validation (required, type="email", minlength="6")
    - Error message display on failed registration (e.g. duplicate email)
    - Link to Login page for existing users
-->
<template>
    <div class="auth-page">
        <div class="auth-card">
            <!-- Branding -->
            <div class="auth-brand">
                <span class="brand-icon">{{ domainConfig.brand.icon }}</span>
                <h2 class="brand-title">{{ domainConfig.brand.name }}</h2>
                <p class="brand-subtitle">Create your account</p>
            </div>

            <form @submit.prevent="onRegister">
                <!-- Name -->
                <div class="auth-field">
                    <label>Full Name</label>
                    <div class="input-wrapper">
                        <i class="user icon"></i>
                        <!-- v-model="name" => this.name. No document.getElementById needed-->
                        <input type="text" v-model="name" placeholder="John Doe" required />
                    </div>
                </div>

                <!-- Email -->
                <div class="auth-field">
                    <label>Email</label>
                    <div class="input-wrapper">
                        <i class="mail icon"></i>
                        <input type="email" v-model="email" placeholder="you@example.com" required />
                    </div>
                </div>

                <!-- Password -->
                <div class="auth-field">
                    <label>Password</label>
                    <div class="input-wrapper">
                        <i class="lock icon"></i>
                        <input type="password" v-model="password" placeholder="Min 6 characters" required minlength="6" />
                    </div>
                </div>

                <!-- Error -->
                <div v-if="error" class="auth-error">
                    <i class="exclamation triangle icon"></i> {{ error }} <!-- {{error}} Vue interpolation: Display data as text-->
                </div>

                <!-- Submit -->
                <button class="auth-submit register-btn" type="submit">
                    <i class="user plus icon"></i> Create Account
                </button>
            </form>

            <div class="auth-footer">
                Already have an account? <router-link to="/login">Sign in</router-link>
            </div>
        </div>
    </div>
</template>

<script>
import { api } from '../../api/helpers';
import { auth } from '../../api/auth';
import { getConfig } from '../services/config'; // Phase 18: Domain config

export default { // export default allow import to pick any name
    name: 'register', // show as register in Vue DevTools
    data() { // Function that returns init reactive state
        return { // Return fresh object, NOT SHARE
            name: '',
            email: '',
            password: '',
            error: '',
            domainConfig: getConfig() // Phase 18: Domain config
        };
    },
    methods: {
        async onRegister() { //Called by @submit.prevent
            this.error = ''; // Clear previous error
            const result = await api.register(this.name, this.email, this.password); // Call api.register
            if (result && result.token) { // If login is successful
                auth.setSession(result);         // Save token to localStorage
                this.$router.push('/entries');   // Redirect to entries
            } else {
                this.error = 'Registration failed. Email may already be in use.';
            }
        }
    }
};
</script>

<style scoped> /* scoped means styles only apply to this component */
.auth-page {
    display: flex;
    justify-content: center;
    align-items: center;
    min-height: 70vh;
    animation: fadeUp 0.4s ease;
}

@keyframes fadeUp {
    from { opacity: 0; transform: translateY(20px); }
    to { opacity: 1; transform: translateY(0); }
}

.auth-card {
    width: 100%;
    max-width: 400px;
    backdrop-filter: blur(16px) saturate(180%);
    -webkit-backdrop-filter: blur(16px) saturate(180%);
    background: rgba(var(--card-rgb, 255,255,255), 0.04);
    border: 1px solid rgba(255,255,255,0.08);
    border-radius: 16px;
    padding: 40px 36px;
    box-shadow: 0 8px 40px rgba(0,0,0,0.2);
}

.auth-brand {
    text-align: center;
    margin-bottom: 32px;
}
.brand-icon { font-size: 2.5em; display: block; margin-bottom: 8px; }
.brand-title { font-size: 1.5em; font-weight: 700; margin: 0 0 4px 0; letter-spacing: -0.02em; }
.brand-subtitle { font-size: 0.88em; opacity: 0.4; margin: 0; }

.auth-field { margin-bottom: 18px; }
.auth-field label {
    display: block;
    font-size: 0.82em;
    font-weight: 600;
    margin-bottom: 6px;
    opacity: 0.6;
}
.input-wrapper { position: relative; }
.input-wrapper i.icon {
    position: absolute; left: 12px; top: 50%; transform: translateY(-50%);
    opacity: 0.3; margin: 0 !important; font-size: 0.9em;
}
.input-wrapper input {
    width: 100% !important;
    padding: 12px 12px 12px 38px !important;
    border-radius: 10px !important;
    border: 1px solid var(--border, rgba(255,255,255,0.1)) !important;
    background: rgba(255,255,255,0.04) !important;
    color: var(--text, #e1e4e8) !important;
    font-size: 0.95em !important;
    transition: all 0.2s ease;
}
.input-wrapper input:focus {
    border-color: var(--primary, #58a6ff) !important;
    box-shadow: 0 0 0 3px rgba(var(--primary-values, 33,133,208), 0.15) !important;
    outline: none;
}

.auth-error {
    background: rgba(239,68,68,0.1);
    color: #f87171;
    padding: 10px 14px;
    border-radius: 10px;
    font-size: 0.88em;
    font-weight: 500;
    margin-bottom: 16px;
}

.auth-submit {
    width: 100%;
    padding: 12px;
    border: none;
    border-radius: 10px;
    color: #fff !important;
    font-size: 1em;
    font-weight: 600;
    cursor: pointer;
    transition: all 0.2s ease;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
}
.register-btn {
    background: linear-gradient(135deg, #22c55e, #16a34a) !important;
    box-shadow: 0 4px 16px rgba(34,197,94,0.3);
}
.register-btn:hover {
    transform: translateY(-2px);
    box-shadow: 0 6px 24px rgba(34,197,94,0.4);
}
.auth-submit i.icon { margin: 0 !important; }

.auth-footer {
    text-align: center;
    margin-top: 20px;
    font-size: 0.88em;
    opacity: 0.5;
}
.auth-footer a {
    color: var(--primary, #58a6ff);
    font-weight: 600;
}
</style>
