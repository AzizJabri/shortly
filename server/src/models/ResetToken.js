const mongoose = require('mongoose');

// Password reset tokens. Only a hash is stored. They expire after 1 hour.
const RESET_TOKEN_TTL_SECONDS = 60 * 60;

const resetTokenSchema = new mongoose.Schema({
    tokenHash: {
        type: String,
        required: true,
        unique: true
    },
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true,
        index: true
    },
    createdAt: {
        type: Date,
        default: Date.now,
        expires: RESET_TOKEN_TTL_SECONDS
    }
});

const ResetToken = mongoose.model('ResetToken', resetTokenSchema);

module.exports = ResetToken;
module.exports.RESET_TOKEN_TTL_SECONDS = RESET_TOKEN_TTL_SECONDS;
