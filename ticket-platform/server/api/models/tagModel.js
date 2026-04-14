const mongoose = require('mongoose');

const Schema = mongoose.Schema;

const TagSchema = new Schema(
    {
        name: {
            type: String,
            required: 'Tag name is required',
            unique: true,                // no duplicate tags
            uppercase: true,             // auto-convert to uppercase: "vpn_setup" → "VPN_SETUP"
            trim: true
        },
        usageCount: {
            type: Number,                // how many tickets use this tag
            default: 0
        },
        category: {
            type: String,                // which category this tag is associated with
            default: 'General'
        },
        createdBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User'
        }
    },
    {
        collection: 'helpdesk_tags',
        timestamps: true
    }
);

// Index for fast search/autocomplete
TagSchema.index({ name: 'text' });

module.exports = mongoose.model('Tag', TagSchema);
