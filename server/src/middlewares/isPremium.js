const { HttpError } = require("../utils/httpError");

const isPremium = (req, res, next) => {
    if (req.user.plan === "premium") {
        return next();
    }
    next(new HttpError(403, "You are not authorized to access this resource"));
};

module.exports = { isPremium };
