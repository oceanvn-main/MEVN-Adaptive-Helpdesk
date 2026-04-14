const mongoose = require('mongoose');

const Schema = mongoose.Schema;

const AnswerSchema = new Schema(
    {   // Declarative Schema. Mongo validates for us.
        ticketId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Ticket',              // Which ticket this answers
            required: true
        },
        body: {
            type: String,
            required: 'Answer text is required'
        },
        authorId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',               // Who wrote this answer (agent/admin)
            required: true
        },
        isAccepted: {
            type: Boolean,              // Marked as the solution by ticket owner
            default: false
        },
        images: {
            type: [String],            // Array of image URLs
            default: []
        },
        voteScore: {
            type: Number,              // Net votes (upvotes - downvotes)
            default: 0
        }
    },
    {
        collection: 'helpdesk_answers',
        timestamps: true                // createdAt + updatedAt
    }
);

module.exports = mongoose.model('Answer', AnswerSchema);
