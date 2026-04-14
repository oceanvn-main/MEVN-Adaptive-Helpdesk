// Abstract contract — all routers must implement these methods

class AbstractRouter {
    /**
     * Register a route
     * @param {string} method - HTTP method (get, post, put, delete)
     * @param {string} path - URL pattern (e.g. '/api/entries/:entryId')
     * @param  {...Function} handlers - Middleware + controller functions
     */
    addRoute(method, path, ...handlers) {
        throw new Error('AbstractRouter: addRoute() must be implemented');
    }

    /**
     * Start listening for HTTP requests
     * @param {number} port
     * @param {Function} callback
     */
    listen(port, callback) {
        throw new Error('AbstractRouter: listen() must be implemented');
    }

    /**
     * Register global middleware (runs on every request)
     * @param {Function} middleware
     */
    useMiddleware(middleware) {
        throw new Error('AbstractRouter: useMiddleware() must be implemented');
    }

    /**
     * Get the underlying HTTP server (for Socket.IO attachment)
     * @returns {http.Server}
     */
    getServer() {
        throw new Error('AbstractRouter: getServer() must be implemented');
    }
}

module.exports = AbstractRouter; // Export the whole class (NOT INSTANCE)
