const mongoose = require('mongoose');

// Email verification tokens. They expire after 12 hours.
const TOKEN_TTL_SECONDS = 12 * 60 * 60;

const tokenSchema = new mongoose.Schema({
    token: {
        type: String,
        required: true
    },
    email: {
        type: String,
        required: true
    },
    createdAt: {
        type: Date,
        default: Date.now,
        expires: TOKEN_TTL_SECONDS
    }
});

const Token = mongoose.model('Token', tokenSchema);

module.exports = Token;
module.exports.TOKEN_TTL_SECONDS = TOKEN_TTL_SECONDS;
