const User = require("../models/User");
const Token = require("../models/Token");
const ResetToken = require("../models/ResetToken");
const { generateAccessToken, generateRefreshToken, generateRandomToken, hashToken } = require("../utils/tokenUtils");
const { PASSWORD_RULE, comparePassword, hashPassword, isValidPassword } = require("../utils/passwordUtils");
const { isNonEmptyString } = require("../utils/validation");
const { sendPasswordResetEmail } = require("../utils/mailer");
const { deleteLinks } = require("../utils/deleteLinks");
const { HttpError } = require("../utils/httpError");

const forgotPassword = (req, res) => {
    const { email } = req.body;

    // Not awaited: a slower answer would reveal that the account exists.
    const sendReset = async () => {
        const user = isNonEmptyString(email) && await User.findByEmail(email);
        if (!user) return;
        const token = generateRandomToken();
        await ResetToken.create({ tokenHash: hashToken(token), user: user._id });
        await sendPasswordResetEmail(user.email, token);
    };
    sendReset().catch((error) => console.error("Could not send the password reset email:", error.message));

    return res.status(200).json({
        type: "success",
        message: "If this account exists, an email with a reset link is on its way",
    });
};

const resetPassword = async (req, res) => {
    const { token, password } = req.body;
    if (!isNonEmptyString(token)) {
        throw new HttpError(400, "Token is required");
    }
    // Checked before the token is used up, so that the user can correct the password.
    if (!isValidPassword(password)) {
        throw new HttpError(400, PASSWORD_RULE);
    }

    const hashedPassword = await hashPassword(password);
    // Finding and deleting in one step makes the token single use.
    const resetToken = await ResetToken.findOneAndDelete({
        tokenHash: hashToken(token),
        createdAt: { $gt: new Date(Date.now() - ResetToken.RESET_TOKEN_TTL_SECONDS * 1000) },
    });
    // Opening the emailed link also proves that the address belongs to the user.
    const user = resetToken && await User.findByIdAndUpdate(resetToken.user, {
        $set: { password: hashedPassword, isVerified: true },
        $inc: { tokenVersion: 1 },
    });
    if (!user) {
        throw new HttpError(400, "Invalid or expired token");
    }
    await ResetToken.deleteMany({ user: user._id });
    await Token.deleteMany({ email: user.email });

    return res.status(200).json({ type: "success", message: "Password reset successfully" });
};

const changePassword = async (req, res) => {
    const { current_password, new_password } = req.body;
    if (!isNonEmptyString(current_password) || !isNonEmptyString(new_password)) {
        throw new HttpError(400, "Current password and new password are required");
    }
    if (!await comparePassword(current_password, req.user.password)) {
        throw new HttpError(400, "Current password is incorrect");
    }
    if (!isValidPassword(new_password)) {
        throw new HttpError(400, PASSWORD_RULE);
    }

    const user = await User.findOneAndUpdate(
        // The password may have been changed by another request since it was checked.
        { _id: req.user._id, password: req.user.password },
        { $set: { password: await hashPassword(new_password) }, $inc: { tokenVersion: 1 } },
        { new: true }
    );
    if (!user) {
        throw new HttpError(400, "Current password is incorrect");
    }
    await ResetToken.deleteMany({ user: user._id });

    return res.status(200).json({
        type: "success",
        message: "Password changed successfully",
        access_token: generateAccessToken(user),
        refresh_token: generateRefreshToken(user),
    });
};

const deleteAccount = async (req, res) => {
    const { password } = req.body;
    if (!isNonEmptyString(password)) {
        throw new HttpError(400, "Password is required");
    }
    if (!await comparePassword(password, req.user.password)) {
        throw new HttpError(400, "Password is incorrect");
    }

    // The user goes last, so that a failure half way can be retried.
    await deleteLinks({ user: req.user._id });
    await ResetToken.deleteMany({ user: req.user._id });
    await Token.deleteMany({ email: req.user.email });
    await User.deleteOne({ _id: req.user._id });

    return res.status(200).json({ type: "success", message: "Account deleted successfully" });
};

module.exports = {
    forgotPassword,
    resetPassword,
    changePassword,
    deleteAccount,
};
