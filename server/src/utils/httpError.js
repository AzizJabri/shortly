// An error that is meant for the client. The error middleware turns it into a response.
class HttpError extends Error {
    constructor(status, message, code) {
        super(message);
        this.status = status;
        this.code = code;
    }
}

module.exports = { HttpError };
