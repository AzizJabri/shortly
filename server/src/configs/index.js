const path = require("path");
const dotenv = require("dotenv");

// Older npm scripts used `set X=Y & node`, which leaves a trailing space on Windows.
const NODE_ENV = (process.env.NODE_ENV || "development").trim().toLowerCase();
const IS_PRODUCTION = NODE_ENV === "production";

// Tests and `npm run dev:memory` set every variable themselves. They must never read
// a .env file, because those can point at a real database and mail account.
const NO_ENV_FILE = ["test", "memory"];

if (!NO_ENV_FILE.includes(NODE_ENV)) {
    dotenv.config({ path: path.resolve(__dirname, "../..", `.env.${NODE_ENV}`) });
}

const read = (name) => (process.env[name] || "").trim();

const required = IS_PRODUCTION
    ? ["JWT_SECRET", "ATLAS_URI", "CLIENT_URL", "RESEND_API_KEY", "EMAIL_FROM"]
    : ["JWT_SECRET"];

const missing = required.filter((name) => !read(name));
if (missing.length > 0) {
    throw new Error(`Missing environment variables for NODE_ENV=${NODE_ENV}: ${missing.join(", ")}`);
}

const JWT_SECRET = read("JWT_SECRET");
if (JWT_SECRET === "somethingsecret") {
    throw new Error("JWT_SECRET is the old public default value. Set a long random secret instead.");
}
if (IS_PRODUCTION && JWT_SECRET.length < 32) {
    console.warn("JWT_SECRET is shorter than 32 characters. Use a longer random secret.");
}

// Number of reverse proxies in front of the server. Each one adds an entry to X-Forwarded-For.
const TRUST_PROXY_HOPS = Number(read("TRUST_PROXY_HOPS") || 1);
if (!Number.isInteger(TRUST_PROXY_HOPS) || TRUST_PROXY_HOPS < 0) {
    throw new Error("TRUST_PROXY_HOPS must be 0 or a positive whole number");
}

const withoutTrailingSlash = (url) => url.replace(/\/+$/, "");

module.exports = {
    NODE_ENV,
    IS_PRODUCTION,
    PORT: read("PORT") || 3000,
    JWT_SECRET,
    ATLAS_URI: read("ATLAS_URI") || "mongodb://127.0.0.1:27017/shortly",
    RESEND_API_KEY: read("RESEND_API_KEY"),
    // Its domain must be verified in Resend.
    EMAIL_FROM: read("EMAIL_FROM"),
    CLIENT_URL: withoutTrailingSlash(read("CLIENT_URL") || "http://localhost:4200"),
    // Base URL of the short links. When empty, it is taken from the request.
    PUBLIC_URL: withoutTrailingSlash(read("PUBLIC_URL")),
    TRUST_PROXY_HOPS,
};
