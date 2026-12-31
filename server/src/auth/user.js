const User = require("../models/User");
const Token = require("../models/Token");
const { generateAccessToken, generateRefreshToken, generateRandomToken, verifyToken, isCurrent } = require("../utils/tokenUtils");
const { PASSWORD_RULE, comparePassword, compareWithNoAccount, hashPassword, isValidPassword } = require("../utils/passwordUtils");
const { isNonEmptyString, isValidEmail } = require("../utils/validation");
const { sendVerificationEmail } = require("../utils/mailer");
const { HttpError } = require("../utils/httpError");

const DUPLICATE_KEY = 11000;

const createAndSendVerification = async (user) => {
    const { token } = await Token.create({ token: generateRandomToken(), email: user.email });
    await sendVerificationEmail(user.email, token);
};

const login = async (req, res) => {
    const { email, password } = req.body;
    if (!isNonEmptyString(email) || !isNonEmptyString(password)) {
        throw new HttpError(400, "Email and password are required");
    }

    const user = await User.findByEmail(email);
    const isMatch = user
        ? await comparePassword(password, user.password)
        : await compareWithNoAccount(password);
    if (!isMatch) {
        throw new HttpError(400, "Invalid email or password");
    }
    if (!user.isVerified) {
        throw new HttpError(403, "Please verify your account to login", "EMAIL_NOT_VERIFIED");
    }

    return res.status(200).json({
        type: "success",
        user: user.toPublic(),
        access_token: generateAccessToken(user),
        refresh_token: generateRefreshToken(user),
    });
};

const register = async (req, res) => {
    const { email, password } = req.body;
    if (!isNonEmptyString(email) || !isNonEmptyString(password)) {
        throw new HttpError(400, "Email and password are required");
    }
    if (!isValidEmail(email)) {
        throw new HttpError(400, "Invalid email");
    }
    if (!isValidPassword(password)) {
        throw new HttpError(400, PASSWORD_RULE);
    }
    if (await User.findByEmail(email)) {
        throw new HttpError(400, "User already exists");
    }

    let user;
    try {
        user = await User.create({
            email: email.trim().toLowerCase(),
            password: await hashPassword(password),
        });
    } catch (error) {
        // Two simultaneous registrations: the unique index lets only one through.
        if (error.code === DUPLICATE_KEY) {
            throw new HttpError(400, "User already exists");
        }
        throw error;
    }

    try {
        await createAndSendVerification(user);
    } catch (error) {
        // Without the email the account is unusable, so undo it and let the user try again.
        console.error("Could not send the verification email:", error.message);
        await Token.deleteMany({ email: user.email });
        await User.deleteOne({ _id: user._id, isVerified: false });
        throw new HttpError(503, "We could not send the verification email, please try again later");
    }

    return res.status(201).json({ type: "success", message: "User created successfully" });
};

const verify = async (req, res) => {
    const { verification_token } = req.body;
    if (!isNonEmptyString(verification_token)) {
        throw new HttpError(400, "Token is required");
    }

    // MongoDB removes expired tokens about once a minute, so check the date as well.
    const token = await Token.findOne({
        token: verification_token,
        createdAt: { $gt: new Date(Date.now() - Token.TOKEN_TTL_SECONDS * 1000) },
    });
    const user = token && await User.findOneAndUpdate({ email: token.email }, { isVerified: true });
    if (!user) {
        throw new HttpError(400, "Invalid or expired token");
    }
    await Token.deleteMany({ email: token.email });

    return res.status(200).json({ type: "success", message: "Account verified successfully" });
};

const resendVerification = (req, res) => {
    const { email } = req.body;

    // Not awaited: a slower answer would reveal that the account exists.
    const resend = async () => {
        const user = isNonEmptyString(email) && await User.findByEmail(email);
        if (user && !user.isVerified) {
            await createAndSendVerification(user);
        }
    };
    resend().catch((error) => console.error("Could not resend the verification email:", error.message));

    return res.status(200).json({
        type: "success",
        message: "If this account exists and is not verified yet, a new verification email is on its way",
    });
};

const me = (req, res) => res.status(200).json({ type: "success", user: req.user.toPublic() });

const refreshToken = async (req, res) => {
    const payload = verifyToken(req.body.refresh_token, "refresh");
    const user = payload && await User.findById(payload.user.id);
    if (!user || !isCurrent(payload, user)) {
        throw new HttpError(401, "Invalid or expired refresh token");
    }
    return res.status(200).json({ type: "success", access_token: generateAccessToken(user) });
};

module.exports = {
    login,
    register,
    verify,
    resendVerification,
    me,
    refreshToken,
};
