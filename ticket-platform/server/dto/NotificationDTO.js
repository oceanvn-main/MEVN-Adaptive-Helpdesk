/**
 * NotificationDTO — Data Transfer Object for Notifications.
 * Wraps raw Mongoose document to explicitly define every field sent to the client.
 * 
 * Source fields come from: server/api/models/notificationModel.js
 */
class NotificationDTO {
    constructor(doc) {
        this.id        = doc._id;            // Mongoose auto-added ObjectId → renamed to 'id'
        this.userId    = doc.userId;         // notificationModel.js line 7 (ref → User)
        this.type      = doc.type;           // notificationModel.js line 12 (ticket:created, etc.)
        this.message   = doc.message;        // notificationModel.js line 17
        this.ticketId  = doc.ticketId;       // notificationModel.js line 21 (ref → Ticket)
        this.read      = doc.read;           // notificationModel.js line 26
        this.createdAt = doc.createdAt;      // timestamps: true
    }

    static fromDoc(doc) {
        return doc ? new NotificationDTO(doc) : null;
    }

    static fromArray(docs) {
        return (docs || []).map(d => new NotificationDTO(d));
    }
}

module.exports = NotificationDTO;
