const rateLimit = require("express-rate-limit");
const { HttpError } = require("./httpError");
const { getRateLimitKey } = require("./clientInfo");

const MINUTE = 60 * 1000;
const HOUR = 60 * MINUTE;

// Counters live in memory: they restart with the server and are not shared between instances.
const createLimiter = ({ message = "Too many requests, please try again later", ...options }) => rateLimit({
    keyGenerator: getRateLimitKey,
    standardHeaders: true,
    legacyHeaders: false,
    handler: (req, res, next) => next(new HttpError(429, message, "RATE_LIMITED")),
    ...options,
});

// Only failed attempts count, so signing in normally never locks anybody out.
const loginLimiter = createLimiter({ windowMs: 15 * MINUTE, limit: 10, skipSuccessfulRequests: true });

const registerLimiter = createLimiter({ windowMs: HOUR, limit: 20 });

const refreshLimiter = createLimiter({ windowMs: 15 * MINUTE, limit: 100 });

// For the routes that receive a token sent by email.
const emailTokenLimiter = createLimiter({ windowMs: 15 * MINUTE, limit: 30 });

// For the routes that send an email: per client, and per address to protect the mailbox.
// The second one counts unknown addresses too, so it does not reveal which ones exist.
const createEmailLimiters = () => [
    createLimiter({ windowMs: HOUR, limit: 20 }),
    createLimiter({
        windowMs: HOUR,
        limit: 5,
        keyGenerator: (req) => String(req.body.email).trim().toLowerCase(),
    }),
];

// For the signed-in routes that ask for the current password.
const passwordLimiter = createLimiter({
    windowMs: 15 * MINUTE,
    limit: 10,
    skipSuccessfulRequests: true,
    keyGenerator: (req) => req.user.id,
});

// The quota is one link per session, but dropping the cookie starts a new session.
const anonymousLimiter = createLimiter({
    windowMs: 24 * HOUR,
    limit: 10,
    skipFailedRequests: true,
    message: "You have reached your daily limit of links creation, create an account to upgrade",
});

module.exports = {
    loginLimiter,
    registerLimiter,
    refreshLimiter,
    emailTokenLimiter,
    createEmailLimiters,
    passwordLimiter,
    anonymousLimiter,
}
