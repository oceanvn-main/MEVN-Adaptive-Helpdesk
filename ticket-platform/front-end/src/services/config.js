// Domain Config Service — Phase 18: White-Label
// Fetches domain configuration from the backend API and caches it.
// Components use this to get dynamic labels, categories, colors, etc.
//
// Usage:
//   import { loadConfig, getConfig } from './services/config';
//   await loadConfig();              // Call once in App.vue mounted()
//   const cfg = getConfig();         // Get cached config anywhere
//   cfg.labels.ticket               // → "Ticket" or "Order" or "Appointment"
//   cfg.categories                  // → ["IT", "Billing", "HR", "General"]

const API_URL = 'http://localhost:5000';
const STORAGE_KEY = 'domain-config';

let cachedConfig = null;

/**
 * Fetch domain config from backend API.
 * Falls back to localStorage cache if the API call fails.
 * @returns {Object} The domain configuration object
 */
export async function loadConfig() {
    try {
        const res = await fetch(`${API_URL}/api/config`);
        if (res.ok) {
            cachedConfig = await res.json(); // Convert Http steram (string ). Need await-> JS object
            // Cache in localStorage for fast loads and offline fallback
            localStorage.setItem(STORAGE_KEY, JSON.stringify(cachedConfig));
            return cachedConfig;
        }
    } catch (err) {
        console.warn('[Config] API fetch failed, using cached config:', err.message);
    }

    // Fallback: try localStorage
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
        cachedConfig = JSON.parse(stored); // From string . No need await-> JS object
        return cachedConfig;
    }

    // Ultimate fallback: return minimal helpdesk defaults
    cachedConfig = getDefaults();
    return cachedConfig;
}

/**
 * Get the cached config object. Call loadConfig() first.
 * @returns {Object} The domain configuration object
 */
export function getConfig() {
    if (!cachedConfig) {
        // Try localStorage if not loaded yet
        const stored = localStorage.getItem(STORAGE_KEY);
        if (stored) {
            cachedConfig = JSON.parse(stored);
            return cachedConfig;
        }
        return getDefaults();
    }
    return cachedConfig;
}

/**
 * Minimal fallback defaults (matches helpdesk preset structure)
 */
function getDefaults() {
    return {
        labels: {
            ticket: 'Ticket', tickets: 'Tickets',
            answer: 'Answer', answers: 'Answers',
            asker: 'Employee', solver: 'IT Agent',
            knowledgeBase: 'FAQ', tag: 'Tag',
            entry: 'Entry', entries: 'Entries'
        },
        categories: ['IT', 'Billing', 'HR', 'General'],
        priorities: ['Low', 'Medium', 'High', 'Critical'],
        statuses: ['open', 'in-progress', 'resolved', 'closed'],
        statusLabels: {
            'open': 'Open', 'in-progress': 'In Progress',
            'resolved': 'Resolved', 'closed': 'Closed'
        },
        statusTransitions: {
            'open': ['in-progress'], 'in-progress': ['resolved', 'open'],
            'resolved': ['closed', 'open'], 'closed': ['open']
        },
        statusActionLabels: {
            'open': '↺ Reopen', 'in-progress': '▶ Start Working',
            'resolved': '✓ Mark Resolved', 'closed': '🔒 Close'
        },
        roles: {
            admin: { label: 'Admin' },
            agent: { label: 'IT Agent' },
            viewer: { label: 'Employee' }
        },
        brand: {
            name: 'IT Helpdesk', tagline: 'Your issues, resolved fast',
            primaryColor: '#2185d0', icon: '📚'
        },
        features: {
            voting: true, duplicateDetection: true, imageUploads: true,
            autoAssignment: true, chat: true, knowledgeBase: true
        },
        categoryIcons: { IT: '💻', Billing: '💰', HR: '👥', General: '📋' },
        categoryColors: { IT: '#60a5fa', Billing: '#4ade80', HR: '#c084fc', General: '#9ca3af' },
        priorityColors: { Low: '#4ade80', Medium: '#fbbf24', High: '#f97316', Critical: '#ef4444' },
        statusColors: { 'open': '#60a5fa', 'in-progress': '#fbbf24', 'resolved': '#4ade80', 'closed': '#9ca3af' }
    };
}
