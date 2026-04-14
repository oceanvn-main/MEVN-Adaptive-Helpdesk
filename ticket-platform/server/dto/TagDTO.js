/**
 * TagDTO — Data Transfer Object for Tags.
 * Wraps raw Mongoose document to explicitly define every field sent to the client.
 * 
 * Source fields come from: server/api/models/tagModel.js
 */
class TagDTO {
    constructor(doc) {
        this.id         = doc._id;           // Mongoose auto-added ObjectId → renamed to 'id'
        this.name       = doc.name;          // tagModel.js line 7
        this.usageCount = doc.usageCount;    // tagModel.js line 14
        this.category   = doc.category;      // tagModel.js line 18
        this.createdBy  = doc.createdBy;     // tagModel.js line 22 (ref → User)
        this.createdAt  = doc.createdAt;     // timestamps: true
    }

    static fromDoc(doc) {
        return doc ? new TagDTO(doc) : null;
    }

    static fromArray(docs) {
        return (docs || []).map(d => new TagDTO(d));
    }
}

module.exports = TagDTO;
