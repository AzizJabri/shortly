const User = require("../models/User");
const { verifyToken, isCurrent } = require("../utils/tokenUtils");
const { HttpError } = require("../utils/httpError");
const { asyncHandler } = require("./errors");

const isAuthenticated = asyncHandler(async (req, res, next) => {
    const [scheme, token] = (req.headers.authorization || "").split(" ");
    const payload = /^bearer$/i.test(scheme) ? verifyToken(token, "access") : null;
    const user = payload && await User.findById(payload.user.id);

    if (!user || !isCurrent(payload, user)) {
        throw new HttpError(401, "Not authorized to access this resource");
    }

    req.user = user;
    next();
});

module.exports = { isAuthenticated };
