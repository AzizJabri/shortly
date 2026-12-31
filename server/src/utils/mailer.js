const { EmailClient } = require("@azure/communication-email");
const { COMMUNICATION_SERVICE_CONNECTION_STRING, CLIENT_URL } = require("../configs");

const SENDER = "<DoNotReply@azizjb.tn>";

const escapeHtml = (value) => String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

let client;

const sendWithAzure = async ({ to, subject, plainText, html }) => {
    client = client || new EmailClient(COMMUNICATION_SERVICE_CONNECTION_STRING);
    // Resolves when Azure has accepted the message.
    const poller = await client.beginSend({
        senderAddress: SENDER,
        content: { subject, plainText, html },
        recipients: { to: [{ address: `<${to}>` }] },
    });
    // Delivery takes several seconds, so the request does not wait for it.
    poller.pollUntilDone()
        .then((result) => {
            if (result.status !== "Succeeded") {
                console.error(`Email "${subject}" was not delivered: ${result.status}`);
            }
        })
        .catch((error) => console.error(`Email "${subject}" was not delivered: ${error.message}`));
};

const printToConsole = async ({ to, subject, plainText }) => {
    console.log(`\n--- Email (not sent) ---\nTo: ${to}\nSubject: ${subject}\n\n${plainText}\n------------------------\n`);
};

let transport = COMMUNICATION_SERVICE_CONNECTION_STRING ? sendWithAzure : printToConsole;

// Replaces the way emails leave the server. Used by the tests.
const setTransport = (send) => {
    transport = send;
};

const buildHtml = (title, text, link, linkText) =>
    `<html><body><h1>${escapeHtml(title)}</h1><p>${escapeHtml(text)}</p>` +
    `<p><a href="${escapeHtml(link)}">${escapeHtml(linkText)}</a></p></body></html>`;

const sendVerificationEmail = (email, token) => {
    const link = `${CLIENT_URL}/auth/verify?token=${encodeURIComponent(token)}`;
    const text = "Verify your email address to start using Shortly. The link expires in 12 hours.";
    return transport({
        to: email,
        subject: "Email Verification",
        plainText: `${text}\n${link}`,
        html: buildHtml("Email Verification", text, link, "Verify your email"),
    });
};

const sendPasswordResetEmail = (email, token) => {
    const link = `${CLIENT_URL}/auth/reset-password?token=${encodeURIComponent(token)}`;
    const text = "Someone asked to reset the password of your Shortly account. The link expires in 1 hour. "
        + "If it was not you, ignore this email.";
    return transport({
        to: email,
        subject: "Reset your password",
        plainText: `${text}\n${link}`,
        html: buildHtml("Reset your password", text, link, "Choose a new password"),
    });
};

module.exports = {
    setTransport,
    sendVerificationEmail,
    sendPasswordResetEmail,
};
