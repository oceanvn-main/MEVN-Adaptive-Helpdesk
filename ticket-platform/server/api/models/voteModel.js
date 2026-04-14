const mongoose = require('mongoose');

const Schema = mongoose.Schema;

const VoteSchema = new Schema(
    {
        userId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: true
        },
        targetId: {
            type: mongoose.Schema.Types.ObjectId,
            required: true                   // ID of the ticket or answer being voted on
        },
        targetType: {
            type: String,
            enum: ['ticket', 'answer'],      // What kind of item this vote is for
            required: true
        },
        value: {
            type: Number,
            enum: [1, -1],                   // 1 = upvote, -1 = downvote
            required: true
        }
    },
    {
        collection: 'helpdesk_votes',
        timestamps: true
    }
);

// Compound unique index — one vote per user per item
// Prevents: same user voting twice on the same ticket/answer
VoteSchema.index({ userId: 1, targetId: 1 }, { unique: true }); // userId + targetId most be unique , 1 asc sort order

module.exports = mongoose.model('Vote', VoteSchema);
