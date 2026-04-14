// Theme Service — loads themes from Themes.json and applies CSS variables
// Strategy Pattern: swap theme via dropdown, persisted in localStorage
import themes from '../../Themes.json';
import { getConfig } from './config'; // Phase 18: config-aware storage key

// Phase 18: Build localStorage key from domain brand name
function themeKey() {
    const cfg = getConfig();
    const brand = (cfg.brand?.name || 'helpdesk').toLowerCase().replace(/\s+/g, '-');
    return brand + '-theme';
}

// Convert [0.11, 0.11, 0.13] → "rgb(28, 28, 33)"
function toRgb(arr) {
    return `rgb(${Math.round(arr[0] * 255)}, ${Math.round(arr[1] * 255)}, ${Math.round(arr[2] * 255)})`;
}

// Convert [0.11, 0.11, 0.13] → "28, 28, 33" (for rgba usage)
function toRgbValues(arr) {
    return `${Math.round(arr[0] * 255)}, ${Math.round(arr[1] * 255)}, ${Math.round(arr[2] * 255)}`;
}

// Get list of available theme names
export function getThemeNames() {
    return Object.keys(themes);
}

// Get saved theme name from localStorage (default: 'Dark')
export function getTheme() {
    return localStorage.getItem(themeKey()) || 'Dark';
}

// Apply a theme by name — sets CSS variables on document root
export function applyTheme(name) {
    const theme = themes[name];
    if (!theme) return;

    const root = document.documentElement;

    // Core colors
    root.style.setProperty('--bg', toRgb(theme.Background));
    root.style.setProperty('--bg-values', toRgbValues(theme.Background));
    root.style.setProperty('--text', toRgb(theme.Text));
    root.style.setProperty('--text-values', toRgbValues(theme.Text));
    root.style.setProperty('--grid', toRgb(theme.Grid));
    root.style.setProperty('--primary', toRgb(theme.Primary));
    root.style.setProperty('--primary-values', toRgbValues(theme.Primary));
    root.style.setProperty('--secondary', toRgb(theme.Secondary));
    root.style.setProperty('--tertiary', toRgb(theme.Tertiary));

    // Derived colors for UI
    root.style.setProperty('--card-bg', toRgb(theme.Grid)); // Cards use grid color
    root.style.setProperty('--border', `rgba(${toRgbValues(theme.Text)}, 0.15)`);
    root.style.setProperty('--hover', `rgba(${toRgbValues(theme.Primary)}, 0.1)`);

    // Gradient (for decorative elements)
    root.style.setProperty('--gradient-start', toRgb(theme.Gradient[0]));
    root.style.setProperty('--gradient-mid', toRgb(theme.Gradient[1]));
    root.style.setProperty('--gradient-end', toRgb(theme.Gradient[2]));

    // Determine if dark or light for Semantic UI overrides
    const brightness = theme.Background[0] * 0.299 + theme.Background[1] * 0.587 + theme.Background[2] * 0.114;
    root.setAttribute('data-theme-mode', brightness < 0.5 ? 'dark' : 'light');

    // Save to localStorage
    localStorage.setItem(themeKey(), name);
}
