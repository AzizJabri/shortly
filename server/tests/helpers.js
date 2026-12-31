// Must be required before anything from src/, which reads the environment when it is loaded.
Object.assign(process.env, {
    NODE_ENV: "test",
    JWT_SECRET: "test-secret-that-is-only-used-by-the-tests",
    ATLAS_URI: "",
    CLIENT_URL: "http://client.test",
    PUBLIC_URL: "",
    TRUST_PROXY_HOPS: "1",
    COMMUNICATION_SERVICE_CONNECTION_STRING: "",
});

const { before, beforeEach, after } = require("node:test");
const { MongoMemoryServer } = require("mongodb-memory-server-core");
const mongoose = require("mongoose");
const supertest = require("supertest");

const app = require("../server");
const mailer = require("../src/utils/mailer");
const { hashPassword } = require("../src/utils/passwordUtils");
const { generateAccessToken, generateRefreshToken } = require("../src/utils/tokenUtils");
const { createWithUniqueCode } = require("../src/utils/urlUtils");
const User = require("../src/models/User");
const Link = require("../src/models/Link");
const Click = require("../src/models/Click");

const PASSWORD = "Password123";
const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;

// Emails "sent" during the current test.
const outbox = [];

const collectMail = async (message) => {
    outbox.push(message);
};

// Starts an empty database for the test file, and cleans it between tests.
const useDatabase = () => {
    let mongo;

    before(async () => {
        mongo = await MongoMemoryServer.create();
        await mongoose.connect(mongo.getUri("shortly-test"));
        await Promise.all(Object.values(mongoose.models).map((model) => model.init()));
    });

    beforeEach(async () => {
        await Promise.all(Object.values(mongoose.models).map((model) => model.deleteMany({})));
        outbox.length = 0;
        mailer.setTransport(collectMail);
    });

    after(async () => {
        await mongoose.disconnect();
        await mongo.stop();
    });
};

let lastIp = 0;
const nextIp = () => {
    lastIp += 1;
    return `10.0.${Math.floor(lastIp / 250)}.${(lastIp % 250) + 1}`;
};

// Sends a request. Each one comes from a new address, so that the rate limits do not
// interfere, unless the test sets `ip`.
const request = (method, path, { body, token, ip = nextIp(), headers = {} } = {}) => {
    const req = supertest(app)[method](path).set("X-Forwarded-For", ip).set(headers).redirects(0);
    if (token) req.set("Authorization", `Bearer ${token}`);
    return body === undefined ? req : req.send(body);
};

const api = (method, path, options) => request(method, `/api/v1${path}`, options);

let passwordHash;
const createUser = async (fields = {}) => {
    passwordHash = passwordHash || await hashPassword(PASSWORD);
    const user = await User.create({
        email: `user${Math.random().toString(36).slice(2)}@example.com`,
        password: passwordHash,
        isVerified: true,
        ...fields,
    });
    return { user, token: generateAccessToken(user), refreshToken: generateRefreshToken(user) };
};

const createLink = (user, fields = {}) => createWithUniqueCode(Link, {
    title: "A link",
    long_url: "https://example.com/page",
    user: user._id,
    ...fields,
});

const createClicks = (link, count, fields = {}) => Click.insertMany(Array.from({ length: count }, () => ({
    link: link._id,
    userAgent: "Unknown",
    ipAddress: "10.0.0.1",
    referer: "Direct",
    platform: "Unknown",
    ...fields,
})));

// For work that the server does after it has answered.
const waitFor = async (check, timeout = 3000) => {
    const deadline = Date.now() + timeout;
    for (;;) {
        const result = await check();
        if (result) return result;
        if (Date.now() > deadline) throw new Error("Timed out waiting for a condition");
        await new Promise((resolve) => setTimeout(resolve, 10));
    }
};

const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const tokenFromMail = (message) => message.plainText.match(/token=([^\s&]+)/)[1];

module.exports = {
    PASSWORD, HOUR, DAY,
    outbox, useDatabase, request, api,
    createUser, createLink, createClicks,
    waitFor, pause, tokenFromMail,
};
