// Abstract contract — all gatekeepers must implement this method

class AbstractGatekeeper {
    /**
     * Returns a middleware function that stamps permissions on every response
     * so the browser allows the frontend to talk to the backend.
     *
     * @returns {Function} middleware(req, res, next)
     */
    createMiddleware() {
        throw new Error('AbstractGatekeeper: createMiddleware() must be implemented');
    }
}

module.exports = AbstractGatekeeper; // Export the whole class (NOT INSTANCE)
