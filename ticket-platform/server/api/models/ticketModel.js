const mongoose = require('mongoose');

const Schema = mongoose.Schema;

const TicketSchema = new Schema(
    {   //Declarative Schema. Mongo validate for us.
        title: {
            type: String,
            required: 'Title is required'
        },
        description: {
            type: String,
            required: 'Description is required'
        },
        category: {
            type: String,
            // enum removed — validated by controller using domain config (Phase 18)
            default: 'General'
        },
        priority: {
            type: String,
            // enum removed — validated by controller using domain config (Phase 18)
            default: 'Medium'
        },
        status: {
            type: String,
            // enum removed — validated by controller using domain config (Phase 18)
            default: 'open'
        },
        tags: {
            type: [String],            // Reusable labels e.g. ["PWD_RESET", "VPN_SETUP"]
            default: []
        },
        askedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',               // Who created the ticket (any role)
            required: true
        },
        assignedTo: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',               // Who is working on it (agent/admin)
            default: null
        },
        viewCount: {
            type: Number,
            default: 0
        },
        answerCount: {
            type: Number,
            default: 0
        },
        images: {
            type: [String],            // Array of image URLs e.g. ["/uploads/123-abc.jpg"]
            default: []
        },
        voteScore: {
            type: Number,              // Net votes (upvotes - downvotes)
            default: 0
        }
    },
    {
        collection: 'helpdesk_tickets',
        timestamps: true                // createdAt + updatedAt
    }
);

module.exports = mongoose.model('Ticket', TicketSchema);
