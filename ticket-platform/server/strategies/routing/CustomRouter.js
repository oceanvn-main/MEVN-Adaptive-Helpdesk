// Custom strategy — hand-built routing without Express
const http = require('http');
const AbstractRouter = require('./AbstractRouter');

class CustomRouter extends AbstractRouter {
    constructor(parser) {
        super();
        this.routes = [];        // Route table: [{ method, pattern, handlers }]
        this.middlewares = [];   // Global middleware: [fn, fn, ...]
        this.parser = parser;   // Injected parser strategy
    }

    /**
     * Register a route in our custom route table
     * Instead of Express's app.get(), we store it in an array
     */
    addRoute(method, path, ...handlers) {
        this.routes.push({ // Add an object to routes array
            method: method.toUpperCase(),
            pattern: path,
            handlers
        });
    }

    /**
     * Register global middleware (runs before every route)
     */
    useMiddleware(middleware) {
        this.middlewares.push(middleware);
    }

    /**
     * Match incoming request to a registered route
     * Handles both exact matches and :param patterns
     */
    match(method, url) { // Compare url with this.routes
        const pathname = this.parser.getPathname(url); // Remove query string

        for (const route of this.routes) {
            if (route.method !== method.toUpperCase()) continue; // Skip wrong method

            // Split pattern and URL into segments
            const patternParts = route.pattern.split('/');
            const urlParts = pathname.split('/');

            if (patternParts.length !== urlParts.length) continue;

            // Check each segment
            let isMatch = true;
            for (let i = 0; i < patternParts.length; i++) {
                if (patternParts[i].startsWith(':')) continue; // :param matches anything
                if (patternParts[i] !== urlParts[i]) {
                    isMatch = false;
                    break;
                }
            }

            if (isMatch) return route;
        }
        return null; // No match found
    }

    /**
     * Run middleware chain, then route handlers
     * This is our hand-built version of Express's middleware pipeline
     */
    async handleRequest(req, res) {
        // Adapt response — add res.json() and res.status()
        res.json = (data) => { // Notice => for arrow function declaration
            res.writeHead(res.statusCode || 200, { 'Content-Type': 'application/json' }); // Write http response header
            res.end(JSON.stringify(data)); // object -> string. Send the string and close the response
        };
        res.status = (code) => {
            res.statusCode = code;
            return res;
        };
        // Add res.send for error responses
        const originalSend = res.end.bind(res); // Save ref to the original 
        res.send = (data) => {
            // Is data an object like?
            if (typeof data === 'object') {
                res.json(data);
            } else {
                // Is data a string like?
                res.writeHead(res.statusCode || 200, { 'Content-Type': 'text/plain' });
                originalSend(String(data));
            }
        };

        // Parse body for POST/PUT requests
        if (req.method === 'POST' || req.method === 'PUT') {
            req.body = await this.parser.parseBody(req); // Has data? Parse it
        } else {
            req.body = {};
        }

        // Parse query string
        req.query = this.parser.parseQuery(req.url); // Parse query string {key: 'value'}

        // Find matching route
        const route = this.match(req.method, req.url);

        if (route) {
            // Extract URL params
            req.params = this.parser.parseParams(route.pattern, req.url); // route.pattern (The template has :placeholder)
            // req.url -> The actual URL (has real value)
        }

        // Run global middlewares first. If a route matches, run its handlers after.
        const allHandlers = route ? [...this.middlewares, ...route.handlers] : [...this.middlewares];
        let index = 0;

        const next = (err) => {
            if (err) {
                res.writeHead(500, { 'Content-Type': 'application/json' });
                res.end(JSON.stringify({ message: err.message }));
                return;
            }
            
            // If the chain hits the end and no route matched, THEN return 404
            if (index >= allHandlers.length) {
                if (!route) {
                    res.writeHead(404, { 'Content-Type': 'application/json' });
                    res.end(JSON.stringify({ url: `${req.url} not found` }));
                }
                return;
            }

            const handler = allHandlers[index++];
            try {
                const result = handler(req, res, next);
                // Support async handlers
                if (result && result.catch) result.catch(next); // Only Promises have .catch
            } catch (error) { // If the Promise fails
                next(error);
            }
        };

        next(); // Start the chain
    }

    /**
     * Start HTTP server using Node.js built-in http module
     * This replaces Express's app.listen()
     * Open a port and every time a request arrives, call this callback {this.handleRequest(req, res);}
     */
    listen(port, callback) {
        const server = http.createServer((req, res) => {
            this.handleRequest(req, res);
        });
        server.listen(port, callback); // This listen from http
        this.server = server; // Save reference
    }

    /**
     * Get the underlying HTTP server (for Socket.IO attachment later)
     */
    getServer() {
        return this.server;
    }
}

module.exports = CustomRouter;
