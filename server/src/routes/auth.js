const router = require("express").Router()
const {login, register, verify, resendVerification, me, refreshToken} = require("../auth/user")
const {forgotPassword, resetPassword, changePassword, deleteAccount} = require("../auth/account")
const {isAuthenticated} = require("../middlewares/isAuthenticated")
const {asyncHandler, methodNotAllowed} = require("../middlewares/errors")
const {
    loginLimiter,
    registerLimiter,
    refreshLimiter,
    emailTokenLimiter,
    createEmailLimiters,
    passwordLimiter,
} = require("../utils/limiter")

router.route("/login")
    .post(loginLimiter, asyncHandler(login))
    .all(methodNotAllowed("POST"))

router.route("/register")
    .post(registerLimiter, asyncHandler(register))
    .all(methodNotAllowed("POST"))

router.route("/verify")
    .post(emailTokenLimiter, asyncHandler(verify))
    .all(methodNotAllowed("POST"))

router.route("/resend-verification")
    .post(createEmailLimiters(), resendVerification)
    .all(methodNotAllowed("POST"))

router.route("/forgot-password")
    .post(createEmailLimiters(), forgotPassword)
    .all(methodNotAllowed("POST"))

router.route("/reset-password")
    .post(emailTokenLimiter, asyncHandler(resetPassword))
    .all(methodNotAllowed("POST"))

router.route("/refresh")
    .post(refreshLimiter, asyncHandler(refreshToken))
    .all(methodNotAllowed("POST"))

router.route("/me")
    .get(isAuthenticated, me)
    .delete(isAuthenticated, passwordLimiter, asyncHandler(deleteAccount))
    .all(methodNotAllowed("GET, DELETE"))

router.route("/password")
    .patch(isAuthenticated, passwordLimiter, asyncHandler(changePassword))
    .all(methodNotAllowed("PATCH"))

module.exports = router
