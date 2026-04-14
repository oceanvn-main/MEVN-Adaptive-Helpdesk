const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const Schema = mongoose.Schema;

const UserSchema = new Schema(
    {
        name: {
            type: String,
            required: 'Name is required'
        },
        email: {
            type: String,
            required: 'Email is required',
            unique: true,           // No duplicate emails
            lowercase: true         // Always store lowercase
        },
        password: {
            type: String,
            required: 'Password is required',
            minlength: 6
        },
        role: {
            type: String,
            enum: ['admin', 'agent', 'viewer'],
            default: 'agent'
        },
        avatar: {
            type: String,          // URL path e.g. "/uploads/avatar-abc123.jpg"
            default: ''
        }
    },
    { timestamps: true }
);

// Hash password BEFORE saving to database
UserSchema.pre('save', async function() {
    if (!this.isModified('password')) return;             // Only hash if password changed
    const salt = await bcrypt.genSalt(10);                // Generate salt (10 rounds)
    this.password = await bcrypt.hash(this.password, salt); // Replace plain text with hash
});

// Compare entered password with stored hash
UserSchema.methods.matchPassword = async function(enteredPassword) {
    return await bcrypt.compare(enteredPassword, this.password);
};

module.exports = mongoose.model('User', UserSchema);
