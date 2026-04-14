const mongoose = require('mongoose');

const Schema = mongoose.Schema;

const NotificationSchema = new Schema(
    {
        userId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: true                   // Who receives this notification
        },
        type: {
            type: String,
            enum: ['ticket:created', 'ticket:assigned', 'ticket:answered', 'answer:accepted', 'ticket:resolved'], // What happened
            required: true
        },
        message: {
            type: String,
            required: true                   // Human-readable message
        },
        ticketId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Ticket',
            default: null                    // Link to related ticket (for navigation)
        },
        read: {
            type: Boolean,
            default: false                   // Unread by default
        }
    },
    {
        collection: 'helpdesk_notifications',
        timestamps: true                     // createdAt + updatedAt
    }
);

// Index: fast lookup of user's unread notifications
NotificationSchema.index({ userId: 1, read: 1, createdAt: -1 }); // compound index on three fields for performance. Count unread, list users' noti,

module.exports = mongoose.model('Notification', NotificationSchema);
