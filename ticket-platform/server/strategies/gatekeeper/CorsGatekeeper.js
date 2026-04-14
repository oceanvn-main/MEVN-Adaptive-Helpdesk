// Built-in strategy — wraps the cors npm package
const cors = require('cors');
const AbstractGatekeeper = require('./AbstractGatekeeper');

class CorsGatekeeper extends AbstractGatekeeper {
    /**
     * Returns the cors() middleware function from the npm package.
     * The cors library handles all edge cases, preflight, etc.
     */
    createMiddleware() {
        return cors({
            origin: true,       // Allow all origins in development
            credentials: true   // Allow cookies/auth headers
        });
    }
}

module.exports = CorsGatekeeper;
