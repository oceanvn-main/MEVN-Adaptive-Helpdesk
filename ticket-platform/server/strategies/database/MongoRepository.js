// Built-in strategy — wraps Mongoose for MongoDB operations
const AbstractRepository = require('./AbstractRepository');

class MongoRepository extends AbstractRepository {
    /**
     * @param {Object} Model - Mongoose model (e.g. Entry, User)
     */
    constructor(Model) {
        super();
        this.Model = Model; // The Mongoose model we delegate to
    }

    /**
     * Find with filter + sort + skip + limit
     * Delegates to: Model.find(filter).sort(sort).skip(skip).limit(limit)
     */
    async find(filter = {}, options = {}) {
        const { sort = {}, skip = 0, limit = 10 } = options;
        return this.Model.find(filter)
            .sort(sort)
            .skip(skip)
            .limit(limit);
    }

    /**
     * Find by ID
     * Delegates to: Model.findById(id)
     */
    async findById(id) {
        return this.Model.findById(id);
    }

    /**
     * Find one matching document
     * Delegates to: Model.findOne(filter)
     */
    async findOne(filter) {
        return this.Model.findOne(filter);
    }

    /**
     * Create a new document
     * Delegates to: new Model(data).save()
     */
    async create(data) {
        const doc = new this.Model(data);
        await doc.save();
        return doc;
    }

    /**
     * Update by ID and return the updated document
     * Delegates to: Model.findOneAndUpdate()
     */
    async updateById(id, data) {
        return this.Model.findOneAndUpdate(
            { _id: id },
            data,
            { returnDocument: 'after' }
        );
    }

    /**
     * Delete by ID
     * Delegates to: Model.deleteOne()
     */
    async deleteById(id) {
        return this.Model.deleteOne({ _id: id });
    }

    /**
     * Count matching documents
     * Delegates to: Model.countDocuments()
     */
    async count(filter = {}) {
        return this.Model.countDocuments(filter);
    }

    /**
     * Find all documents (for search indexing)
     * Delegates to: Model.find({})
     */
    async findAll() {
        return this.Model.find({});
    }

    /**
     * Count documents grouped by a field (for analytics)
     * Delegates to: Model.aggregate([{ $group }])
     */
    async countByField(field) {
        const results = await this.Model.aggregate([
            { $group: { _id: `$${field}`, count: { $sum: 1 } } }
        ]);
        // Convert [{ _id: 'IT', count: 40 }, ...] → { IT: 40, ... }
        return Object.fromEntries(results.map(r => [r._id || 'Unknown', r.count]));
    }
}

module.exports = MongoRepository;
