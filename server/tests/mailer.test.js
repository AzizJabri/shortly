// Runs the real Azure transport with its network call replaced. The address is a placeholder.
Object.assign(process.env, {
    NODE_ENV: "test",
    JWT_SECRET: "test-secret",
    CLIENT_URL: 'http://client.test/"><script>',
    COMMUNICATION_SERVICE_CONNECTION_STRING: "endpoint=https://mail.invalid/;accesskey=cGxhY2Vob2xkZXI=",
});

const { test } = require("node:test");
const assert = require("node:assert/strict");
const { EmailClient } = require("@azure/communication-email");
const mailer = require("../src/utils/mailer");

test("hands the message to Azure without waiting for the delivery, and escapes the HTML", async (t) => {
    const beginSend = t.mock.method(EmailClient.prototype, "beginSend", async () => ({
        pollUntilDone: () => new Promise(() => {}),
    }));
    await mailer.sendVerificationEmail("a@example.com", "abc&<b>");
    const [message] = beginSend.mock.calls[0].arguments;
    assert.deepEqual(message.recipients.to, [{ address: "<a@example.com>" }]);
    assert.match(message.content.plainText, /token=abc%26%3Cb%3E/);
    assert.doesNotMatch(message.content.html, /<script>/);
});

test("fails when Azure refuses the message, and only logs a failed delivery", async (t) => {
    const log = t.mock.method(console, "error", () => {});
    const beginSend = t.mock.method(EmailClient.prototype, "beginSend", async () => { throw new Error("refused"); });
    await assert.rejects(mailer.sendPasswordResetEmail("a@example.com", "abc"), /refused/);

    beginSend.mock.mockImplementation(async () => ({ pollUntilDone: async () => { throw new Error("bounced"); } }));
    await mailer.sendPasswordResetEmail("a@example.com", "abc");
    await new Promise((resolve) => setImmediate(resolve));
    assert.match(log.mock.calls[0].arguments[0], /bounced/);
});
