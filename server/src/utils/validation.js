const { isEmail } = require("validator");
const { HttpError } = require("./httpError");

const MAX_TITLE_LENGTH = 100;
const MAX_URL_LENGTH = 2048;

// Request values can be any JSON type. An object that reaches a query is a NoSQL injection.
const isNonEmptyString = (value) => typeof value === "string" && value.trim() !== "";

const isHttpUrl = (value) => {
    // "http:example.com" parses as a URL, but browsers treat it as a relative redirect.
    if (typeof value !== "string" || !/^https?:\/\//i.test(value)) return false;
    // Tabs, line breaks and other control characters are silently dropped by URL parsers.
    if (/[\u0000-\u001f\u007f]/.test(value)) return false;
    return URL.canParse(value);
};

const parseLongUrl = (value) => {
    if (!isNonEmptyString(value)) {
        throw new HttpError(400, "URL is required");
    }
    const longUrl = value.trim();
    if (longUrl.length > MAX_URL_LENGTH) {
        throw new HttpError(400, `URL must be at most ${MAX_URL_LENGTH} characters`);
    }
    if (!isHttpUrl(longUrl)) {
        throw new HttpError(400, "URL must be a valid http or https address");
    }
    return longUrl;
};

const parseTitle = (value) => {
    if (!isNonEmptyString(value)) {
        throw new HttpError(400, "Title is required");
    }
    const title = value.trim();
    if (title.length > MAX_TITLE_LENGTH) {
        throw new HttpError(400, `Title must be at most ${MAX_TITLE_LENGTH} characters`);
    }
    return title;
};

const isValidEmail = (value) => typeof value === "string" && isEmail(value.trim());

// Reads a whole number >= 1 from a query string, or returns the fallback.
const parsePositiveInt = (value, fallback) => {
    if (typeof value !== "string" || !/^\d{1,9}$/.test(value)) return fallback;
    return Number(value) || fallback;
};

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

module.exports = {
    isNonEmptyString,
    isHttpUrl,
    isValidEmail,
    parseLongUrl,
    parseTitle,
    parsePositiveInt,
    escapeRegex,
};
