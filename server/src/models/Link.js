const mongoose = require('mongoose');

const linkSchema = new mongoose.Schema({
    title: {
        type: String,
        required: true
    },
    long_url: {
        type: String,
        required: true
    },
    short_url: {
        type: String,
        required: true,
        unique: true,
        minlength: 6,
        maxlength: 6
    },
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true,
    },
    createdAt: {
        type: Date,
        default: Date.now
    },
    totalVisits: {
        type: Number,
        default: 0
    }
});

// Lists a user's links by date, and counts the recent ones.
linkSchema.index({ user: 1, createdAt: -1 });

const Link = mongoose.model('Link', linkSchema);

module.exports = Link;