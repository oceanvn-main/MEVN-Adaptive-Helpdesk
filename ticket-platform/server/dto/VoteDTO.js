/**
 * VoteDTO — Data Transfer Object for Votes.
 * Wraps raw Mongoose document to explicitly define every field sent to the client.
 * 
 * Source fields come from: server/api/models/voteModel.js
 */
class VoteDTO {
    constructor(doc) {
        this.id         = doc._id;           // Mongoose auto-added ObjectId → renamed to 'id'
        this.userId     = doc.userId;        // voteModel.js line 7 (ref → User)
        this.targetId   = doc.targetId;      // voteModel.js line 12 (ticket or answer ID)
        this.targetType = doc.targetType;    // voteModel.js line 16 ('ticket' | 'answer')
        this.value      = doc.value;         // voteModel.js line 21 (1 = up, -1 = down)
        this.createdAt  = doc.createdAt;     // timestamps: true
    }

    static fromDoc(doc) {
        return doc ? new VoteDTO(doc) : null;
    }

    static fromArray(docs) {
        return (docs || []).map(d => new VoteDTO(d));
    }
}

module.exports = VoteDTO;
