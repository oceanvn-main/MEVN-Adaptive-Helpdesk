const mongoose = require('mongoose');

const Schema = mongoose.Schema;

const EntrySchema = new Schema(
    {
        key: {
            type: String,
            required: 'Issue code cannot be blank' // e.g. PWD_RESET, BILLING_LATE
        },
        value: {
            type: String,
            required: 'Response text cannot be blank'
        },
        category: {
            type: String,
            default: 'General'
        },
        priority: {
            type: String,
            default: 'Medium'
        }
    },
    {
        collection: 'helpdesk_entries', // MongoDB collection name on disk
        timestamps: true                // Auto-add createdAt + updatedAt
    }
);

module.exports = mongoose.model('HelpdeskEntry', EntrySchema); // Store as HelpdeskEntry
