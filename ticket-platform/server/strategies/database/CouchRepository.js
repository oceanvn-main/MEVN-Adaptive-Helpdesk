// CouchDB strategy — wraps nano client for CouchDB operations
const nano = require('nano');
const crypto = require('crypto');
const AbstractRepository = require('./AbstractRepository');

class CouchRepository extends AbstractRepository {
    /**
     * @param {string} dbUrl - CouchDB connection URL (e.g. 'http://admin:password@localhost:5984')
     * @param {string} dbName - Database name (e.g. 'helpdesk_entries')
     */
    constructor(dbUrl, dbName) {
        super();
        this.couch = nano(dbUrl); // Create connetion to CouchDB server
        this.dbName = dbName;
        this.db = null; // Initialized in init()
    }

    /**
     * Initialize — create database if it doesn't exist
     * Must be called once before using the repository
     */
    async init() {
        try {
            await this.couch.db.create(this.dbName);
            console.log(`[CouchDB] Created database: ${this.dbName}`);
        } catch (err) {
            if (err.statusCode === 412) {
                // Database already exists — that's fine
                console.log(`[CouchDB] Database already exists: ${this.dbName}`);
            } else {
                throw err;
            }
        }
        this.db = this.couch.use(this.dbName);

        // Create an index on common fields for efficient querying
        await this.db.createIndex({ // Build B-tree
            index: { fields: ['type', 'category', 'priority', 'createdAt', 'email'] },
            name: 'main-index'
        }).catch(() => { }); // Ignore if already exists

        return this;
    }

    /**
     * Find documents with filter, sort, skip, limit
     * CouchDB uses Mango query syntax (similar to MongoDB)
     */
    async find(filter = {}, options = {}) {
        const { sort = {}, skip = 0, limit = 10 } = options;

        // Build Mango query
        const query = {
            selector: { ...filter, type: this.dbName }, // { category: 'IT', type: 'helpdesk_entries' }
            skip: skip,
            limit: limit
        };

        // Add sorting
        const sortKey = Object.keys(sort)[0];
        if (sortKey) {
            query.sort = [{ [sortKey]: sort[sortKey] === 1 ? 'asc' : 'desc' }];
        }

        const result = await this.db.find(query); // Send db to CouchDB
        return result.docs.map(doc => this._toPublic(doc)); // Remove _rev, type from each doc
    }

    /**
     * Find by ID
     */
    async findById(id) {
        try {
            const doc = await this.db.get(id);
            return this._toPublic(doc);
        } catch (err) {
            if (err.statusCode === 404) return null;
            throw err;
        }
    }

    /**
     * Find one matching document
     */
    async findOne(filter) {
        const query = {
            selector: { ...filter, type: this.dbName },
            limit: 1
        };
        const result = await this.db.find(query);
        if (result.docs.length === 0) return null;
        return this._toPublic(result.docs[0]);
    }

    /**
     * Create a new document
     */
    async create(data) {
        const doc = {
            _id: crypto.randomUUID(),
            type: this.dbName, // Tag each doc with its collection name
            ...data,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
        };
        const result = await this.db.insert(doc);
        return this._toPublic({ ...doc, _rev: result.rev });
    }

    /**
     * Update by ID — CouchDB requires _rev for updates
     */
    async updateById(id, data) {
        try {
            const existing = await this.db.get(id);
            const updated = {
                ...existing,
                ...data,
                updatedAt: new Date().toISOString()
            };
            const result = await this.db.insert(updated);
            return this._toPublic({ ...updated, _rev: result.rev });
        } catch (err) {
            if (err.statusCode === 404) return null;
            throw err;
        }
    }

    /**
     * Delete by ID — CouchDB requires _rev for deletes
     */
    async deleteById(id) {
        try {
            const doc = await this.db.get(id);
            await this.db.destroy(id, doc._rev);
            return { deletedCount: 1 };
        } catch (err) {
            if (err.statusCode === 404) return { deletedCount: 0 };
            throw err;
        }
    }

    /**
     * Count matching documents
     */
    async count(filter = {}) {
        const query = {
            selector: { ...filter, type: this.dbName },
            fields: ['_id'] // Only fetch ID to save bandwidth
        };
        const result = await this.db.find(query);
        return result.docs.length;
    }

    /**
     * Find all documents
     */
    async findAll() {
        const query = {
            selector: { type: this.dbName },
            limit: 99999
        };
        const result = await this.db.find(query);
        return result.docs.map(doc => this._toPublic(doc));
    }

    /**
     * Count documents grouped by a field (for analytics)
     * CouchDB has no aggregate pipeline — uses findAll + manual reduce
     */
    async countByField(field) {
        const docs = await this.findAll();
        return docs.reduce((acc, doc) => {
            const key = doc[field] || 'Unknown';
            acc[key] = (acc[key] || 0) + 1;
            return acc;
        }, {});
    }

    /**
     * Convert CouchDB doc to public format
     * Maps CouchDB _id/_rev to our standard _id format
     */
    _toPublic(doc) {
        const { _rev, type, ...rest } = doc;
        return rest; // Keep _id, remove _rev and type
    }
}

module.exports = CouchRepository;
