const mongoose = require('mongoose');

//roles
const roles = ['user', 'admin', 'superadmin'];

//plans
const plans = ['free', 'premium'];

const userSchema = new mongoose.Schema({
    // New accounts are stored in lower case. Older ones can be mixed case: use findByEmail.
    email: {
        type: String,
        required: true,
        unique: true
    },
    password: {
        type: String,
        required: true
    },
    createdAt: {
        type: Date,
        default: Date.now
    },
    role: {
        type: String,
        enum: roles,
        default: 'user'
    },
    plan: {
        type: String,
        enum: plans,
        default: 'free'
    },
    isVerified: {
        type: Boolean,
        default: false
    },
    // Part of every JWT. Incrementing it revokes all tokens issued before.
    // Users created before this field existed count as version 0.
    tokenVersion: {
        type: Number,
        default: 0
    },
    // Creation times used for the daily quota of the free plan (see utils/quota.js).
    recentLinkCreations: {
        type: [Date],
        default: undefined
    }
});

//auto delete user after 24 hours if not verified
userSchema.index({ createdAt: 1 }, { expireAfterSeconds: 86400, partialFilterExpression: { isVerified: false } });

// Supports the case-insensitive lookup in findByEmail. Not unique, so that
// building it cannot fail on existing accounts that differ only by case.
const CASE_INSENSITIVE = { locale: 'en', strength: 2 };
userSchema.index({ email: 1 }, { name: 'email_case_insensitive', collation: CASE_INSENSITIVE });

// Finds an account whatever the case of the stored address.
// If several accounts differ only by case, the exact spelling wins, then the lower case one.
userSchema.statics.findByEmail = async function (email) {
    const typed = email.trim();
    const normalized = typed.toLowerCase();
    const found = await this.find({ email: normalized }).collation(CASE_INSENSITIVE);
    // The collation is a little broader than "same letters in another case".
    const candidates = found.filter((user) => user.email.toLowerCase() === normalized);
    return candidates.find((user) => user.email === typed)
        || candidates.find((user) => user.email === normalized)
        || candidates[0]
        || null;
};

// The only representation of a user that may be sent to a client.
userSchema.methods.toPublic = function () {
    return {
        _id: this._id,
        email: this.email,
        role: this.role,
        plan: this.plan,
        isVerified: this.isVerified,
        createdAt: this.createdAt
    };
};

const User = mongoose.model('User', userSchema);


module.exports = User;
