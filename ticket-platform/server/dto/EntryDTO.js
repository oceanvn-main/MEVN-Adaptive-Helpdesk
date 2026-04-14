/**
 * EntryDTO — Data Transfer Object for Helpdesk Library entries.
 * Wraps raw Mongoose document to explicitly define every field sent to the client.
 * 
 * Source fields come from: server/api/models/entryModel.js
 *   _id       → Mongoose auto-generated (schema.js:175 → addAutoId.js)
 *   key       → entryModel.js line 7
 *   value     → entryModel.js line 11
 *   category  → entryModel.js line 15
 *   priority  → entryModel.js line 20
 *   createdAt → entryModel.js line 28 (timestamps: true)
 *   updatedAt → entryModel.js line 28 (timestamps: true)
 */
class EntryDTO {
    constructor(doc) {
        this.id        = doc._id;           // Mongoose auto-added ObjectId → renamed to 'id'
        this.key       = doc.key;           // Issue code e.g. "PWD_RESET"
        this.value     = doc.value;         // Response text
        this.category  = doc.category;      // IT | Billing | HR | General
        this.priority  = doc.priority;      // Low | Medium | High | Critical
        this.createdAt = doc.createdAt;     // Auto-managed by Mongoose timestamps
        this.updatedAt = doc.updatedAt;     // Auto-managed by Mongoose timestamps
    }

    /** Wrap a single Mongoose document. Returns null if doc is null. */
    static fromDoc(doc) {
        return doc ? new EntryDTO(doc) : null;
    }

    /** Wrap an array of Mongoose documents. */
    static fromArray(docs) {
        return (docs || []).map(d => new EntryDTO(d));
    }
}

module.exports = EntryDTO;
