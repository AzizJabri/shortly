const mongoose = require('mongoose');

const linkSchema = new mongoose.Schema({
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
    createdAt: {
        type: Date,
        default: Date.now
    },
    session: {
        type: String,
        required: true
    },
});

//auto delete after 24 hours
linkSchema.index({ createdAt: 1 }, { expireAfterSeconds: 86400 });

// The only representation that may be sent to a client: the session id stays private.
linkSchema.methods.toPublic = function () {
    return {
        _id: this._id,
        long_url: this.long_url,
        short_url: this.short_url,
        createdAt: this.createdAt
    };
};

const AnonymousLink = mongoose.model('AnonymousLink', linkSchema);

module.exports = AnonymousLink;