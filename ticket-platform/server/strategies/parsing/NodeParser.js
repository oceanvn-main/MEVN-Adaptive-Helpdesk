// Built-in strategy — wraps Node.js built-in modules for parsing
// Read req as raw text and parse as JSON
const urlModule = require('url');       // Built-in Node.js URL parser
const AbstractParser = require('./AbstractParser');

class NodeParser extends AbstractParser {
    /**
     * Parse JSON body using Node.js stream events
     * This is what bodyParser.json() does internally
     */
    async parseBody(req) {
        // If Express bodyParser already parsed it, return directly
        if (req.body) return req.body;

        // Skip parsing for multipart/form-data — multer handles file uploads
        const contentType = req.headers['content-type'] || '';
        if (contentType.includes('multipart/form-data')) {
            return {};
        }

        //Http body arrives in chunks (pieces) not all at one
        return new Promise((resolve, reject) => { // Promise return the object
            let body = '';
            req.on('data', chunk => body += chunk);   // Collect chunks as they arrive. 'data' event fires for each chunk
            req.on('end', () => {
                try {
                    resolve(body ? JSON.parse(body) : {}); // Convert to object
                } catch (err) {
                    reject(err);
                }
            });
        });
    }

    /**
     * Parse query string using Node.js built-in url.parse()
     * e.g. '/api/entries?page=2&category=IT' → { page: '2', category: 'IT' }
     */
    parseQuery(url) {
        const parsed = urlModule.parse(url, true); // true = parse query string. Return in{} after ? symbol 
        return parsed.query || {};
    }

    /**
     * Extract URL params by comparing pattern segments to URL segments
     * e.g. pattern='/api/entries/:entryId', url='/api/entries/abc123'
     *      → { entryId: 'abc123' }
     */
    parseParams(pattern, url) {
        const pathname = this.getPathname(url); // Remove ?query
        const patternParts = pattern.split('/');
        const urlParts = pathname.split('/');
        const params = {};

        for (let i = 0; i < patternParts.length; i++) {
            if (patternParts[i].startsWith(':')) {
                // :entryId → remove the colon → use as key
                const key = patternParts[i].substring(1); // Remove ':'
                params[key] = urlParts[i]; // Map to actual value
            }
        }
        return params;
    }

    /**
     * Get pathname without query string
     * e.g. '/api/entries?page=2' → '/api/entries'
     */
    getPathname(url) {
        const parsed = urlModule.parse(url);
        return parsed.pathname;
    }
}

module.exports = NodeParser;
