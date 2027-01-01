// Runs the real Resend transport with the network replaced. The key is a placeholder.
Object.assign(process.env, {
    NODE_ENV: "test",
    JWT_SECRET: "test-secret",
    CLIENT_URL: 'http://client.test/"><script>',
    RESEND_API_KEY: "re_placeholder",
    EMAIL_FROM: "Shortly <no-reply@shortly.test>",
});

const { test } = require("node:test");
const assert = require("node:assert/strict");
const mailer = require("../src/utils/mailer");

const reply = (status, body) => async () =>
    new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

test("sends the message with Resend, and escapes the HTML", async (t) => {
    const fetch = t.mock.method(globalThis, "fetch", reply(200, { id: "1" }));
    await mailer.sendVerificationEmail("a@example.com", "abc&<b>");

    assert.equal(fetch.mock.callCount(), 1);
    const [url, options] = fetch.mock.calls[0].arguments;
    assert.equal(String(url), "https://api.resend.com/emails");
    assert.equal(new Headers(options.headers).get("Authorization"), "Bearer re_placeholder");
    const message = JSON.parse(options.body);
    assert.equal(message.from, "Shortly <no-reply@shortly.test>");
    assert.equal(message.to, "a@example.com");
    assert.match(message.text, /token=abc%26%3Cb%3E/);
    assert.doesNotMatch(message.html, /<script>/);
});

test("fails when Resend refuses the message or cannot be reached", async (t) => {
    const fetch = t.mock.method(globalThis, "fetch", reply(403, {
        statusCode: 403, name: "validation_error", message: "The domain is not verified",
    }));
    await assert.rejects(mailer.sendPasswordResetEmail("a@example.com", "abc"), /domain is not verified/);

    fetch.mock.mockImplementation(async () => { throw new Error("offline"); });
    await assert.rejects(mailer.sendPasswordResetEmail("a@example.com", "abc"), /Resend refused the email/);
});
