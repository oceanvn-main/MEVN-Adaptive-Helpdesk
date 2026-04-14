// Domain Configuration Loader — Phase 18: White-Label
// Loads the active domain preset from config/presets/ based on DOMAIN_PRESET env variable.
// This is a Singleton — loaded once at startup, frozen to prevent mutation.
//
// Usage:
//   const domainConfig = require('./config/domain');
//   domainConfig.labels.ticket    → "Ticket" (helpdesk) or "Order" (retail)
//   domainConfig.categories       → ["IT", "Billing", "HR", "General"]
//   domainConfig.statusTransitions → { open: ["in-progress"], ... }

const path = require('path');

const presetName = process.env.DOMAIN_PRESET || 'helpdesk';

let preset;
try {
    preset = require(path.join(__dirname, 'presets', presetName + '.json'));
} catch (err) {
    console.error(`[Domain] Failed to load preset "${presetName}": ${err.message}`);
    console.error('[Domain] Falling back to "helpdesk" preset');
    preset = require(path.join(__dirname, 'presets', 'helpdesk.json'));
}

// Freeze to prevent accidental mutation at runtime
const domainConfig = Object.freeze(preset);

console.log(`[Domain] Preset: ${presetName} → "${domainConfig.brand.name}"`);

module.exports = domainConfig;
