const { HttpError } = require("../utils/httpError");

// Express 4 does not catch the errors of async functions.
const asyncHandler = (handler) => (req, res, next) =>
    Promise.resolve(handler(req, res, next)).catch(next);

const methodNotAllowed = (allowed) => (req, res, next) => {
    res.set("Allow", allowed);
    next(new HttpError(405, `This route is not supported. Please use ${allowed} ${req.baseUrl}${req.path}`));
};

const notFound = (req, res, next) => next(new HttpError(404, "Route not found"));

const PARSER_ERRORS = {
    "entity.parse.failed": "The request body is not valid JSON",
    "entity.too.large": "The request body is too large",
};

// Express recognizes an error middleware by its four parameters.
const errorHandler = (error, req, res, next) => {
    if (res.headersSent) return next(error);

    if (error instanceof HttpError) {
        const body = { type: "error", message: error.message };
        if (error.code) body.code = error.code;
        return res.status(error.status).json(body);
    }

    // Raised by Express itself: unreadable body, malformed URL...
    if (error.status >= 400 && error.status < 500) {
        return res.status(error.status).json({
            type: "error",
            message: PARSER_ERRORS[error.type] || "Bad request",
        });
    }

    console.error(error);
    return res.status(500).json({ type: "error", message: "Internal server error" });
};

module.exports = { asyncHandler, methodNotAllowed, notFound, errorHandler };
