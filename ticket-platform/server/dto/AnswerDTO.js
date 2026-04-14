/**
 * AnswerDTO — Data Transfer Object for Ticket Answers.
 * Wraps raw Mongoose document to explicitly define every field sent to the client.
 * 
 * Source fields come from: server/api/models/answerModel.js
 */
class AnswerDTO {
    constructor(doc) {
        this.id         = doc._id;            // Mongoose auto-added ObjectId → renamed to 'id'
        this.ticketId   = doc.ticketId;       // answerModel.js line 7 (ref → Ticket)
        this.body       = doc.body;           // answerModel.js line 12
        this.authorId   = doc.authorId;       // answerModel.js line 16 (ref → User)
        this.isAccepted = doc.isAccepted;     // answerModel.js line 21
        this.images     = doc.images;         // answerModel.js line 25
        this.voteScore  = doc.voteScore;      // answerModel.js line 29
        this.createdAt  = doc.createdAt;      // timestamps: true
        this.updatedAt  = doc.updatedAt;      // timestamps: true

        // If authorId was populated (joined), include author info
        if (doc.authorId && typeof doc.authorId === 'object') {
            this.authorName   = doc.authorId.name;
            this.authorAvatar = doc.authorId.avatar || '';
            this.authorId     = doc.authorId._id;  // Flatten back to just the ID
        }
    }

    static fromDoc(doc) {
        return doc ? new AnswerDTO(doc) : null;
    }

    static fromArray(docs) {
        return (docs || []).map(d => new AnswerDTO(d));
    }
}

module.exports = AnswerDTO;
