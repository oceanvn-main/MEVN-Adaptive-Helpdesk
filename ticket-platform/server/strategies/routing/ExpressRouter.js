// Built-in strategy — wraps Express library for routing
const http = require('http');
const express = require('express');
const AbstractRouter = require('./AbstractRouter');

class ExpressRouter extends AbstractRouter {
    constructor() {
        super();
        this.app = express(); // Create Express instance
        this.server = null;   // HTTP server (created in listen)
    }

    /**
     * Register a route using Express's built-in routing
     * Express handles: URL pattern matching, :param extraction, method filtering
     */
    addRoute(method, path, ...handlers) { // Three dots for rest parameter  [param3, param 4,...]
        this.app[method.toLowerCase()](path, ...handlers); // [] is for dynamic property access
    }

    /**
     * Register global middleware using Express's app.use()
     * Also enables preflight OPTIONS handling for all routes
     */
    useMiddleware(middleware) {
        this.app.use(middleware); // Tell Express to run this on every request
    }

    /**
     * Start HTTP server using http.createServer() wrapping the Express app
     * This allows Socket.IO to attach to the same server
     */
    listen(port, callback) {
        this.server = http.createServer(this.app); // Create HTTP server from Express app
        this.server.listen(port, callback);        // Listen on the HTTP server
    }

    /**
     * Get the underlying HTTP server (for Socket.IO attachment)
     */
    getServer() {
        return this.server;
    }

    /**
     * Get the underlying Express app
     */
    getApp() {
        return this.app;
    }
}

module.exports = ExpressRouter;
