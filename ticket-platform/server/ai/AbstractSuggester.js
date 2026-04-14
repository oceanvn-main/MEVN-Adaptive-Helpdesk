// Abstract contract — all suggesters must implement buildIndex() + suggest() + isReady()

class AbstractSuggester {
    /**
     * Build the search index from database entries
     * @param {AbstractRepository} entryRepo - The entry repository
     * @returns {Promise<void>}
     */
    async buildIndex(entryRepo) {
        throw new Error('AbstractSuggester: buildIndex() must be implemented');
    }

    /**
     * Find entries similar to the query text
     * @param {string} queryText - Text to search for
     * @param {number} topN - Number of results to return
     * @returns {Array<{ entry: Object, score: number }>}
     */
    suggest(queryText, topN) {
        throw new Error('AbstractSuggester: suggest() must be implemented');
    }

    /**
     * Check if the index has been built
     * @returns {boolean}
     */
    isReady() {
        throw new Error('AbstractSuggester: isReady() must be implemented');
    }
}

module.exports = AbstractSuggester;
