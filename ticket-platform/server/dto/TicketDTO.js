/**
 * TicketDTO — Data Transfer Object for Helpdesk Tickets.
 * Wraps raw Mongoose document to explicitly define every field sent to the client.
 * 
 * Source fields come from: server/api/models/ticketModel.js
 */
class TicketDTO {
    constructor(doc) {
        this.id = doc._id;           // Mongoose auto-added ObjectId → renamed to 'id'
        this.title = doc.title;         // ticketModel.js line 7
        this.description = doc.description;   // ticketModel.js line 11
        this.category = doc.category;      // ticketModel.js line 15
        this.priority = doc.priority;      // ticketModel.js line 20
        this.status = doc.status;        // ticketModel.js line 25
        this.tags = doc.tags;          // ticketModel.js line 30
        this.askedBy = doc.askedBy;       // ticketModel.js line 34 (ObjectId ref → User)
        this.assignedTo = doc.assignedTo;    // ticketModel.js line 39 (ObjectId ref → User)
        this.viewCount = doc.viewCount;     // ticketModel.js line 44
        this.answerCount = doc.answerCount;   // ticketModel.js line 48
        this.images = doc.images;        // ticketModel.js line 52
        this.voteScore = doc.voteScore;     // ticketModel.js line 56
        this.createdAt = doc.createdAt;     // timestamps: true
        this.updatedAt = doc.updatedAt;     // timestamps: true
    }

    static fromDoc(doc) {
        return doc ? new TicketDTO(doc) : null;
    }

    static fromArray(docs) {
        return (docs || []).map(d => new TicketDTO(d)); //Wrap many documents
    }
}

module.exports = TicketDTO;
