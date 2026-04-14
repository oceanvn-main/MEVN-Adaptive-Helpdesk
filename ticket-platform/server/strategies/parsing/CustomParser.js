// Custom strategy — hand-built parsing without any library
const AbstractParser = require('./AbstractParser');

class CustomParser extends AbstractParser {
    /**
     * Parse JSON body by collecting raw chunks from the request stream
     * This is what bodyParser.json() does — but we do it manually
     */
    async parseBody(req) {
        return new Promise((resolve, reject) => {
            let body = '';
            // HTTP sends data in chunks (pieces)
            // We collect them one by one until 'end' fires
            req.on('data', chunk => {
                body += chunk.toString();
            });
            req.on('end', () => {
                try {
                    resolve(body ? JSON.parse(body) : {});
                } catch (err) {
                    reject(new Error('Invalid JSON body'));
                }
            });
            req.on('error', reject);
        });
    }

    /**
     * Parse query string by hand — split on '?' then '&' then '='
     * This is what Node.js url.parse(url, true).query does
     *
     * '/api/entries?page=2&category=IT'
     *   → split on '?' → ['api/entries', 'page=2&category=IT']
     *   → split on '&' → ['page=2', 'category=IT']
     *   → split on '=' → { page: '2', category: 'IT' }
     */
    parseQuery(url) {
        const queryString = url.split('?')[1]; // Everything after '?'
        if (!queryString) return {};

        const params = {};
        const pairs = queryString.split('&'); // Split by '&'
        for (const pair of pairs) {
            const [key, value] = pair.split('='); // Split by '='
            params[decodeURIComponent(key)] = decodeURIComponent(value || '');
        }
        return params;
    }

    /**
     * Extract URL params by comparing pattern to actual URL segment by segment
     *
     * pattern: '/api/entries/:entryId'  → ['', 'api', 'entries', ':entryId']
     * url:     '/api/entries/abc123'    → ['', 'api', 'entries', 'abc123']
     *                                                             ↑ match!
     * Result: { entryId: 'abc123' }
     */
    parseParams(pattern, url) {
        const pathname = this.getPathname(url);
        const patternParts = pattern.split('/');
        const urlParts = pathname.split('/');
        const params = {};

        for (let i = 0; i < patternParts.length; i++) {
            if (patternParts[i].startsWith(':')) {
                const key = patternParts[i].substring(1); // Remove ':'
                params[key] = urlParts[i];
            }
        }
        return params;
    }

    /**
     * Get pathname by splitting on '?' and taking the first part
     * This is what url.parse(url).pathname does
     *
     * '/api/entries?page=2' → '/api/entries'
     */
    getPathname(url) {
        return url.split('?')[0];
    }
}

module.exports = CustomParser;
