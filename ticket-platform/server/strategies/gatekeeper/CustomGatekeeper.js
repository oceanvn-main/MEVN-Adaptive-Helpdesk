// Custom strategy — hand-built frontend access control, no npm package
const AbstractGatekeeper = require('./AbstractGatekeeper');

class CustomGatekeeper extends AbstractGatekeeper {
    /**
     * Returns our hand-built middleware that does what the cors package does:
     * 1. Stamp permission headers on every response
     * 2. Handle preflight OPTIONS requests
     */
    createMiddleware() {
        return function allowFrontendAccess(req, res, next) {
            // Stamp 1: Allow any frontend origin to call us
            res.setHeader('Access-Control-Allow-Origin', '*'); // Browser read header

            // Stamp 2: Allow these HTTP methods
            res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE');

            // Stamp 3: Allow these headers in the request
            res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

            // Preflight handling:
            // Before POST/PUT/DELETE, the browser sends an OPTIONS request asking
            // "Am I allowed to do this?" — we reply "Yes" (204 = OK, no body)
            if (req.method === 'OPTIONS') {
                res.writeHead(204); // 204 = No Content (just "yes, you may proceed")
                res.end();
                return; // Stop here — don't pass to next middleware
            }

            next(); // Not a preflight → continue to the next handler
        };
    }
}

module.exports = CustomGatekeeper;
