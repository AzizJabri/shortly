const { Resend } = require("resend");
const { RESEND_API_KEY, EMAIL_FROM, CLIENT_URL } = require("../configs");

const escapeHtml = (value) => String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

let client;

const sendWithResend = async ({ to, subject, plainText, html }) => {
    client = client || new Resend(RESEND_API_KEY);
    // The SDK does not throw: a refused message comes back as `error`.
    const { error } = await client.emails.send({ from: EMAIL_FROM, to, subject, text: plainText, html });
    if (error) {
        throw new Error(`Resend refused the email: ${error.message}`);
    }
};

const printToConsole = async ({ to, subject, plainText }) => {
    console.log(`\n--- Email (not sent) ---\nTo: ${to}\nSubject: ${subject}\n\n${plainText}\n------------------------\n`);
};

let transport = RESEND_API_KEY ? sendWithResend : printToConsole;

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
