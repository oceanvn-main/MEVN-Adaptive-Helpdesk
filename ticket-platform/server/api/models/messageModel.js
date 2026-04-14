const mongoose = require('mongoose');

const Schema = mongoose.Schema;

const MessageSchema = new Schema(
    {
        from: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: true
        },
        fromName: {
            type: String,
            required: 'Sender name is required'   // Denormalized for fast display
        },
        fromAvatar: {
            type: String,
            default: ''                           // Denormalized for chat display
        },
        room: {
            type: String,
            default: 'General'
        },
        text: {
            type: String,
            required: 'Message text is required'
        }
    },
    {
        collection: 'messages',
        timestamps: true             // createdAt = message timestamp
    }
);

module.exports = mongoose.model('Message', MessageSchema);
