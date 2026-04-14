// Abstract contract — all repositories must implement these methods

class AbstractRepository {
    /**
     * Find documents matching a filter, with sorting, pagination
     * @param {Object} filter - e.g. { category: 'IT' }
     * @param {Object} options - { sort, skip, limit }
     * @returns {Promise<Array>}
     */
    async find(filter, options) {
        throw new Error('AbstractRepository: find() must be implemented');
    }

    /**
     * Find a single document by ID
     * @param {string} id
     * @returns {Promise<Object>}
     */
    async findById(id) {
        throw new Error('AbstractRepository: findById() must be implemented');
    }

    /**
     * Find a single document matching a filter
     * @param {Object} filter - e.g. { email: 'admin@test.com' }
     * @returns {Promise<Object|null>}
     */
    async findOne(filter) {
        throw new Error('AbstractRepository: findOne() must be implemented');
    }

    /**
     * Create a new document
     * @param {Object} data - the document data
     * @returns {Promise<Object>} the created document
     */
    async create(data) {
        throw new Error('AbstractRepository: create() must be implemented');
    }

    /**
     * Update a document by ID
     * @param {string} id
     * @param {Object} data - fields to update
     * @returns {Promise<Object>} the updated document
     */
    async updateById(id, data) {
        throw new Error('AbstractRepository: updateById() must be implemented');
    }

    /**
     * Delete a document by ID
     * @param {string} id
     * @returns {Promise<void>}
     */
    async deleteById(id) {
        throw new Error('AbstractRepository: deleteById() must be implemented');
    }

    /**
     * Count documents matching a filter
     * @param {Object} filter
     * @returns {Promise<number>}
     */
    async count(filter) {
        throw new Error('AbstractRepository: count() must be implemented');
    }

    /**
     * Find ALL documents (no filter, no pagination — for search indexing)
     * @returns {Promise<Array>}
     */
    async findAll() {
        throw new Error('AbstractRepository: findAll() must be implemented');
    }

    /**
     * Count documents grouped by a field (for analytics)
     * @param {string} field - e.g. 'category' or 'priority'
     * @returns {Promise<Object>} - e.g. { IT: 40, Billing: 25, HR: 15 }
     */
    async countByField(field) {
        throw new Error('AbstractRepository: countByField() must be implemented');
    }
}

module.exports = AbstractRepository;
