const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const { JWT_SECRET } = require('../configs');

const ALGORITHM = 'HS256';

const sign = (user, type, expiresIn) => jwt.sign(
    { user: { id: user.id }, tokenVersion: user.tokenVersion || 0, type },
    JWT_SECRET,
    { expiresIn, algorithm: ALGORITHM }
);

const generateAccessToken = (user) => sign(user, 'access', '2h');

const generateRefreshToken = (user) => sign(user, 'refresh', '7d');

// Returns the payload, or null when the token is invalid, expired or of another type.
const verifyToken = (token, type) => {
    if (typeof token !== 'string') return null;
    try {
        const payload = jwt.verify(token, JWT_SECRET, { algorithms: [ALGORITHM] });
        return payload.type === type && payload.user ? payload : null;
    } catch (error) {
        return null;
    }
};

// Tokens issued before tokenVersion existed count as version 0.
const isCurrent = (payload, user) => (payload.tokenVersion || 0) === (user.tokenVersion || 0);

// For the links sent by email.
const generateRandomToken = () => crypto.randomBytes(32).toString('hex');

const hashToken = (token) => crypto.createHash('sha256').update(token).digest('hex');

module.exports = {
    generateAccessToken,
    generateRefreshToken,
    verifyToken,
    isCurrent,
    generateRandomToken,
    hashToken,
}
