const {
    PASSWORD, HOUR, outbox, useDatabase, api, createUser, createLink, createClicks,
    waitFor, pause, tokenFromMail,
} = require("./helpers");
const { describe, test } = require("node:test");
const assert = require("node:assert/strict");
const jwt = require("jsonwebtoken");
const mailer = require("../src/utils/mailer");
const { hashToken } = require("../src/utils/tokenUtils");
const User = require("../src/models/User");
const Token = require("../src/models/Token");
const ResetToken = require("../src/models/ResetToken");
const Link = require("../src/models/Link");
const Click = require("../src/models/Click");

useDatabase();

const NOT_STRINGS = [undefined, null, 5, true, {}, [], ["a"], { $ne: null }, { $gt: "" }];
const NEW_PASSWORD = "NewPassword456";

const assertError = (res, status, code) => {
    assert.equal(res.status, status, JSON.stringify(res.body));
    assert.equal(res.body.type, "error");
    assert.equal(typeof res.body.message, "string");
    assert.equal(res.body.code, code);
};

describe("POST /auth/login", () => {
    test("returns tokens and a user without internal fields", async () => {
        await createUser({ email: "a@example.com" });
        const res = await api("post", "/auth/login", { body: { email: "a@example.com", password: PASSWORD } });
        assert.equal(res.status, 200);
        assert.equal(res.body.type, "success");
        assert.deepEqual(Object.keys(res.body.user).sort(), ["_id", "createdAt", "email", "isVerified", "plan", "role"]);
        const me = await api("get", "/auth/me", { token: res.body.access_token });
        assert.equal(me.status, 200);
    });

    test("gives the same answer for a wrong email and a wrong password", async () => {
        await createUser({ email: "a@example.com" });
        const wrongPassword = await api("post", "/auth/login", { body: { email: "a@example.com", password: "nope" } });
        const wrongEmail = await api("post", "/auth/login", { body: { email: "b@example.com", password: PASSWORD } });
        assertError(wrongPassword, 400);
        assertError(wrongEmail, 400);
        assert.deepEqual(wrongPassword.body, wrongEmail.body);
    });

    test("reveals that an account is unverified only with the right password", async () => {
        await createUser({ email: "a@example.com", isVerified: false });
        assertError(await api("post", "/auth/login", { body: { email: "a@example.com", password: "nope" } }), 400);
        assertError(await api("post", "/auth/login", { body: { email: "a@example.com", password: PASSWORD } }), 403, "EMAIL_NOT_VERIFIED");
    });

    test("refuses values that are not strings", async () => {
        await createUser({ email: "a@example.com" });
        for (const value of NOT_STRINGS) {
            assertError(await api("post", "/auth/login", { body: { email: value, password: PASSWORD } }), 400);
            assertError(await api("post", "/auth/login", { body: { email: "a@example.com", password: value } }), 400);
        }
    });

    test("finds existing mixed-case accounts whatever the case typed", async () => {
        const { user } = await createUser({ email: "John.Doe@Example.com" });
        for (const email of ["John.Doe@Example.com", "john.doe@example.com", " JOHN.DOE@EXAMPLE.COM "]) {
            const res = await api("post", "/auth/login", { body: { email, password: PASSWORD } });
            assert.equal(res.status, 200, email);
            assert.equal(res.body.user._id, user.id);
        }
    });

    test("keeps existing accounts that differ only by case apart", async () => {
        const upper = await createUser({ email: "A@example.com" });
        const lower = await createUser({ email: "a@example.com" });
        const first = await api("post", "/auth/login", { body: { email: "A@example.com", password: PASSWORD } });
        const second = await api("post", "/auth/login", { body: { email: "a@example.com", password: PASSWORD } });
        assert.equal(first.body.user._id, upper.user.id);
        assert.equal(second.body.user._id, lower.user.id);
    });

    test("is rate limited per client after repeated failures", async () => {
        await createUser({ email: "a@example.com" });
        const ip = "192.0.2.1";
        const attempt = (password, address = ip) =>
            api("post", "/auth/login", { ip: address, body: { email: "a@example.com", password } });
        for (let i = 0; i < 10; i++) assertError(await attempt("nope"), 400);
        assertError(await attempt(PASSWORD), 429, "RATE_LIMITED");
        // Neither the port nor extra forwarded addresses make a new client.
        assertError(await attempt(PASSWORD, `${ip}:5555`), 429, "RATE_LIMITED");
        assertError(await attempt(PASSWORD, `8.8.8.8, ${ip}`), 429, "RATE_LIMITED");
        assert.equal((await attempt(PASSWORD, "192.0.2.2")).status, 200);
    });
});

describe("POST /auth/register", () => {
    test("creates an unverified free account and sends a working verification link", async () => {
        const res = await api("post", "/auth/register", { body: { email: " New@Example.com ", password: PASSWORD, plan: "premium", role: "admin", isVerified: true } });
        assert.equal(res.status, 201);
        assert.equal(res.body.type, "success");

        const user = await User.findOne({ email: "new@example.com" });
        assert.equal(user.plan, "free");
        assert.equal(user.role, "user");
        assert.equal(user.isVerified, false);
        assert.notEqual(user.password, PASSWORD);

        assert.equal(outbox.length, 1);
        assert.equal(outbox[0].to, "new@example.com");
        assert.match(outbox[0].html, /href="http:\/\/client\.test\/auth\/verify\?token=/);

        const verified = await api("post", "/auth/verify", { body: { verification_token: tokenFromMail(outbox[0]) } });
        assert.equal(verified.status, 200);
        assert.equal((await api("post", "/auth/login", { body: { email: "new@example.com", password: PASSWORD } })).status, 200);
    });

    test("refuses invalid input", async () => {
        for (const value of [...NOT_STRINGS, "not-an-email", "a@b"]) {
            assertError(await api("post", "/auth/register", { body: { email: value, password: PASSWORD } }), 400);
        }
        for (const value of [...NOT_STRINGS, "Short1", "alllowercase1", "ALLUPPERCASE1", "NoDigitsHere"]) {
            assertError(await api("post", "/auth/register", { body: { email: "a@example.com", password: value } }), 400);
        }
        assert.equal(await User.countDocuments(), 0);
    });

    test("refuses an address that exists in another case", async () => {
        await createUser({ email: "John@Example.com" });
        assertError(await api("post", "/auth/register", { body: { email: "john@example.com", password: PASSWORD } }), 400);
        assert.equal(await User.countDocuments(), 1);
    });

    test("lets only one of two simultaneous registrations through", async () => {
        const responses = await Promise.all(["a@example.com", "A@example.com"].map((email) =>
            api("post", "/auth/register", { body: { email, password: PASSWORD } })));
        assert.deepEqual(responses.map((res) => res.status).sort(), [201, 400]);
        assert.equal(await User.countDocuments(), 1);
    });

    test("leaves nothing behind when the email cannot be sent", async (t) => {
        t.mock.method(console, "error", () => {});
        const body = { email: "a@example.com", password: PASSWORD };
        mailer.setTransport(async () => { throw new Error("mail is down"); });
        assertError(await api("post", "/auth/register", { body }), 503);
        assert.equal(await User.countDocuments(), 0);
        assert.equal(await Token.countDocuments(), 0);

        mailer.setTransport(async () => {});
        assert.equal((await api("post", "/auth/register", { body })).status, 201);
    });

    test("is rate limited", async () => {
        const ip = "192.0.2.10";
        for (let i = 0; i < 20; i++) assertError(await api("post", "/auth/register", { ip, body: {} }), 400);
        assertError(await api("post", "/auth/register", { ip, body: {} }), 429, "RATE_LIMITED");
    });
});

describe("POST /auth/verify", () => {
    test("refuses unknown tokens and values that are not strings", async () => {
        await createUser({ email: "a@example.com", isVerified: false });
        await Token.create({ token: "real", email: "a@example.com" });
        for (const value of [...NOT_STRINGS, "unknown"]) {
            assertError(await api("post", "/auth/verify", { body: { verification_token: value } }), 400);
        }
        assert.equal((await User.findOne()).isVerified, false);
    });

    test("refuses an expired token, a used token and one whose user is gone", async () => {
        await createUser({ email: "a@example.com", isVerified: false });
        await Token.create({ token: "expired", email: "a@example.com", createdAt: new Date(Date.now() - 13 * HOUR) });
        await Token.create({ token: "orphan", email: "gone@example.com" });
        await Token.create({ token: "good", email: "a@example.com" });
        const verify = (token) => api("post", "/auth/verify", { body: { verification_token: token } });
        assertError(await verify("expired"), 400);
        assertError(await verify("orphan"), 400);
        assert.equal((await verify("good")).status, 200);
        assertError(await verify("good"), 400);
    });
});

describe("POST /auth/resend-verification", () => {
    test("sends a new link to an unverified account only, with the same answer for all", async () => {
        await createUser({ email: "Waiting@example.com", isVerified: false });
        await createUser({ email: "done@example.com" });
        const send = (email) => api("post", "/auth/resend-verification", { body: { email } });

        const responses = [];
        for (const email of ["done@example.com", "unknown@example.com", ...NOT_STRINGS]) responses.push(await send(email));
        await pause(50);
        assert.equal(outbox.length, 0);

        responses.push(await send("waiting@example.com"));
        await waitFor(() => outbox.length === 1);
        assert.equal(outbox[0].to, "Waiting@example.com");
        for (const res of responses) {
            assert.equal(res.status, 200);
            assert.deepEqual(res.body, responses[0].body);
        }
        assert.equal((await api("post", "/auth/verify", { body: { verification_token: tokenFromMail(outbox[0]) } })).status, 200);
    });

    test("is rate limited per address, whether or not it exists", async () => {
        for (let i = 0; i < 5; i++) {
            assert.equal((await api("post", "/auth/resend-verification", { body: { email: "limit@example.com" } })).status, 200);
        }
        assertError(await api("post", "/auth/resend-verification", { body: { email: "LIMIT@example.com" } }), 429, "RATE_LIMITED");
    });
});

describe("forgot and reset password", () => {
    const requestReset = async (email) => {
        outbox.length = 0;
        const res = await api("post", "/auth/forgot-password", { body: { email } });
        assert.equal(res.status, 200);
        await waitFor(() => outbox.length === 1);
        return tokenFromMail(outbox[0]);
    };
    const reset = (token, password = NEW_PASSWORD) => api("post", "/auth/reset-password", { body: { token, password } });

    test("resets the password once and revokes the old tokens", async () => {
        const { token: accessToken, refreshToken } = await createUser({ email: "A@example.com" });
        const other = await requestReset("a@example.com");
        const token = await requestReset("a@example.com");
        assert.match(outbox[0].html, /href="http:\/\/client\.test\/auth\/reset-password\?token=/);

        const stored = await ResetToken.find();
        assert.ok(stored.every(({ tokenHash }) => tokenHash !== token));
        assert.ok(stored.some(({ tokenHash }) => tokenHash === hashToken(token)));

        assertError(await reset(token, "weak"), 400);
        assert.equal((await reset(token)).status, 200);
        assertError(await reset(token), 400);
        assertError(await reset(other), 400);

        assertError(await api("get", "/auth/me", { token: accessToken }), 401);
        assertError(await api("post", "/auth/refresh", { body: { refresh_token: refreshToken } }), 401);
        assertError(await api("post", "/auth/login", { body: { email: "a@example.com", password: PASSWORD } }), 400);
        assert.equal((await api("post", "/auth/login", { body: { email: "a@example.com", password: NEW_PASSWORD } })).status, 200);
    });

    test("a token works once even when used twice at the same time", async () => {
        await createUser({ email: "a@example.com" });
        const token = await requestReset("a@example.com");
        const responses = await Promise.all([reset(token), reset(token)]);
        assert.deepEqual(responses.map((res) => res.status).sort(), [200, 400]);
    });

    test("refuses an expired token, the stored hash, and values that are not strings", async () => {
        const { user } = await createUser();
        await ResetToken.create({ tokenHash: hashToken("old"), user: user._id, createdAt: new Date(Date.now() - 2 * HOUR) });
        await ResetToken.create({ tokenHash: hashToken("fresh"), user: user._id });
        for (const value of [...NOT_STRINGS, "old", "unknown", hashToken("fresh")]) assertError(await reset(value), 400);
        for (const value of NOT_STRINGS.slice(1)) assertError(await reset("fresh", value), 400);
        assert.equal((await reset("fresh")).status, 200);
    });

    test("verifies an unverified account, since the link proves the address", async () => {
        await createUser({ email: "a@example.com", isVerified: false });
        await reset(await requestReset("a@example.com"));
        assert.equal((await api("post", "/auth/login", { body: { email: "a@example.com", password: NEW_PASSWORD } })).status, 200);
    });

    test("does not reveal whether an account exists, even when the mail fails", async (t) => {
        const log = t.mock.method(console, "error", () => {});
        await createUser({ email: "a@example.com" });
        mailer.setTransport(async () => { throw new Error("mail is down"); });
        const existing = await api("post", "/auth/forgot-password", { body: { email: "a@example.com" } });
        const unknown = await api("post", "/auth/forgot-password", { body: { email: "b@example.com" } });
        const injected = await api("post", "/auth/forgot-password", { body: { email: { $ne: null } } });
        await waitFor(() => log.mock.callCount() === 1);
        for (const res of [existing, unknown, injected]) {
            assert.equal(res.status, 200);
            assert.deepEqual(res.body, existing.body);
        }
    });
});

describe("POST /auth/refresh", () => {
    test("gives a new access token", async () => {
        const { refreshToken } = await createUser();
        const res = await api("post", "/auth/refresh", { body: { refresh_token: refreshToken } });
        assert.equal(res.status, 200);
        assert.equal((await api("get", "/auth/me", { token: res.body.access_token })).status, 200);
    });

    test("answers 401 to anything else", async () => {
        const { user, token, refreshToken } = await createUser();
        const expired = jwt.sign({ user: { id: user.id }, type: "refresh" }, process.env.JWT_SECRET, { expiresIn: -1 });
        const forged = jwt.sign({ user: { id: user.id }, type: "refresh" }, "another secret");
        for (const value of [...NOT_STRINGS, "garbage", token, expired, forged]) {
            assertError(await api("post", "/auth/refresh", { body: { refresh_token: value } }), 401);
        }
        await User.deleteOne({ _id: user._id });
        assertError(await api("post", "/auth/refresh", { body: { refresh_token: refreshToken } }), 401);
    });
});

describe("GET /auth/me", () => {
    test("returns the user without internal fields", async () => {
        const { user, token } = await createUser();
        const res = await api("get", "/auth/me", { token });
        assert.equal(res.status, 200);
        assert.equal(res.body.user.email, user.email);
        assert.deepEqual(Object.keys(res.body.user).sort(), ["_id", "createdAt", "email", "isVerified", "plan", "role"]);
    });

    test("answers 401 without a valid access token", async () => {
        const { user, token, refreshToken } = await createUser();
        const unsigned = jwt.sign({ user: { id: user.id }, type: "access" }, "", { algorithm: "none" });
        assertError(await api("get", "/auth/me"), 401);
        for (const value of ["garbage", refreshToken, unsigned]) assertError(await api("get", "/auth/me", { token: value }), 401);
        assertError(await api("get", "/auth/me", { headers: { Authorization: "Bearer" } }), 401);
        assertError(await api("get", "/auth/me", { headers: { Authorization: `Basic ${token}` } }), 401);
        await User.deleteOne({ _id: user._id });
        assertError(await api("get", "/auth/me", { token }), 401);
    });

    test("accepts users and tokens from before tokenVersion existed", async () => {
        const { user } = await createUser();
        await User.collection.updateOne({ _id: user._id }, { $unset: { tokenVersion: "" } });
        const sign = (type) => jwt.sign({ user: { id: user.id }, type }, process.env.JWT_SECRET, { expiresIn: "2h" });
        const oldToken = sign("access");
        assert.equal((await api("get", "/auth/me", { token: oldToken })).status, 200);
        assert.equal((await api("post", "/auth/refresh", { body: { refresh_token: sign("refresh") } })).status, 200);

        const changed = await api("patch", "/auth/password", { token: oldToken, body: { current_password: PASSWORD, new_password: NEW_PASSWORD } });
        assert.equal(changed.status, 200);
        assertError(await api("get", "/auth/me", { token: oldToken }), 401);
        assert.equal((await api("get", "/auth/me", { token: changed.body.access_token })).status, 200);
    });
});

describe("PATCH /auth/password", () => {
    test("changes the password, revokes the old tokens and returns a new pair", async () => {
        const { user, token, refreshToken } = await createUser();
        await ResetToken.create({ tokenHash: "x", user: user._id });
        const res = await api("patch", "/auth/password", { token, body: { current_password: PASSWORD, new_password: NEW_PASSWORD } });
        assert.equal(res.status, 200);
        assertError(await api("get", "/auth/me", { token }), 401);
        assertError(await api("post", "/auth/refresh", { body: { refresh_token: refreshToken } }), 401);
        assert.equal((await api("get", "/auth/me", { token: res.body.access_token })).status, 200);
        assert.equal((await api("post", "/auth/refresh", { body: { refresh_token: res.body.refresh_token } })).status, 200);
        assert.equal((await api("post", "/auth/login", { body: { email: user.email, password: NEW_PASSWORD } })).status, 200);
        assert.equal(await ResetToken.countDocuments(), 0);
    });

    test("refuses a wrong current password, a weak new one and values that are not strings", async () => {
        const { token } = await createUser();
        const change = (current_password, new_password) =>
            api("patch", "/auth/password", { token, body: { current_password, new_password } });
        assertError(await change("Wrong12345", NEW_PASSWORD), 400);
        assertError(await change(PASSWORD, "weak"), 400);
        assertError(await change({ $ne: null }, NEW_PASSWORD), 400);
        assertError(await change(PASSWORD, ["NewPassword456"]), 400);
        assertError(await api("patch", "/auth/password", { body: {} }), 401);
        assert.equal((await api("get", "/auth/me", { token })).status, 200);
    });

    test("limits the guesses at the current password", async () => {
        const { token } = await createUser();
        const guess = () => api("patch", "/auth/password", { token, body: { current_password: "Wrong12345", new_password: NEW_PASSWORD } });
        for (let i = 0; i < 10; i++) assertError(await guess(), 400);
        assertError(await guess(), 429, "RATE_LIMITED");
    });
});

describe("DELETE /auth/me", () => {
    test("deletes the user, the links and their clicks, and nothing of other users", async () => {
        const { user, token } = await createUser();
        const { user: other } = await createUser();
        await createClicks(await createLink(user), 3);
        await createClicks(await createLink(other), 2);

        assertError(await api("delete", "/auth/me", { token, body: { password: "Wrong12345" } }), 400);
        assertError(await api("delete", "/auth/me", { token, body: { password: { $ne: null } } }), 400);
        assertError(await api("delete", "/auth/me", { token }), 400);
        assertError(await api("delete", "/auth/me", { body: { password: PASSWORD } }), 401);
        assert.equal(await User.countDocuments(), 2);

        assert.equal((await api("delete", "/auth/me", { token, body: { password: PASSWORD } })).status, 200);
        assert.deepEqual((await User.find()).map((u) => u.id), [other.id]);
        assert.equal(await Link.countDocuments(), 1);
        assert.equal(await Click.countDocuments(), 2);
        assertError(await api("get", "/auth/me", { token }), 401);
    });
});
