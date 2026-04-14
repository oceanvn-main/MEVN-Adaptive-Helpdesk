// Abstract contract — all parsers must implement these methods
//Turns raw Http Plain text into usable Js object

class AbstractParser {
    /**
     * Parse JSON body from request
     * @param {Object} req - HTTP request object
     * @returns {Promise<Object>} parsed body
     */
    async parseBody(req) {
        throw new Error('AbstractParser: parseBody() must be implemented');
    }

    /**
     * Parse query string from URL
     * @param {string} url - e.g. '/api/entries?page=2&category=IT'
     * @returns {Object} e.g. { page: '2', category: 'IT' }
     */
    parseQuery(url) {
        throw new Error('AbstractParser: parseQuery() must be implemented');
    }

    /**
     * Extract URL params by comparing pattern to actual URL
     * @param {string} pattern - e.g. '/api/entries/:entryId'
     * @param {string} url - e.g. '/api/entries/abc123'
     * @returns {Object} e.g. { entryId: 'abc123' }
     */
    parseParams(pattern, url) {
        throw new Error('AbstractParser: parseParams() must be implemented');
    }

    /**
     * Get the pathname from URL (without query string)
     * @param {string} url - e.g. '/api/entries?page=2'
     * @returns {string} e.g. '/api/entries'
     */
    getPathname(url) {
        throw new Error('AbstractParser: getPathname() must be implemented');
    }
}

module.exports = AbstractParser;
