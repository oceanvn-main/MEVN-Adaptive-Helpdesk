/**
 * MessageDTO — Data Transfer Object for Chat Messages.
 * Wraps raw Mongoose document to explicitly define every field sent to the client.
 * 
 * Source fields come from: server/api/models/messageModel.js
 */
class MessageDTO {
    constructor(doc) {
        this.id        = doc._id;            // Mongoose auto-added ObjectId → renamed to 'id'
        this.from      = doc.from;           // messageModel.js line 7 (ref → User)
        this.fromName  = doc.fromName;       // messageModel.js line 12 (denormalized sender name)
        this.room      = doc.room;           // messageModel.js line 16 (IT | Billing | HR | General)
        this.text      = doc.text;           // messageModel.js line 21
        this.createdAt = doc.createdAt;      // timestamps: true
    }

    static fromDoc(doc) {
        return doc ? new MessageDTO(doc) : null;
    }

    static fromArray(docs) {
        return (docs || []).map(d => new MessageDTO(d));
    }
}

module.exports = MessageDTO;
