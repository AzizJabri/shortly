const express = require("express");
const cors = require("cors");
const cookieParser = require("cookie-parser");
const helmet = require("helmet");
const logger = require("morgan");
const { CLIENT_URL, IS_PRODUCTION, NODE_ENV, TRUST_PROXY_HOPS } = require("./src/configs");
const { isConnected } = require("./src/db");
//ROUTES IMPORTS
const auth = require("./src/routes/auth");
const links = require("./src/routes/links");
const main = require("./src/routes/main");
const anonymous = require("./src/routes/anonymousLinks");
const stats = require("./src/routes/stats");
//MIDDLEWARES IMPORTS
const { isAuthenticated } = require("./src/middlewares/isAuthenticated");
const { notFound, errorHandler } = require("./src/middlewares/errors");

const app = express();

app.set("trust proxy", TRUST_PROXY_HOPS);

//connect middlewares
if (NODE_ENV !== "test") {
    app.use(logger(IS_PRODUCTION ? "combined" : "dev"));
}
app.use(helmet());
app.use(cors({ origin: CLIENT_URL, credentials: true }));
app.use(express.json({ limit: "20kb" }));
app.use(express.urlencoded({ extended: false, limit: "20kb" }));
app.use(cookieParser());

//ROUTES
app.get("/api/v1", (req, res) => {
    res.send("Hello World !");
});

// Not at /health: six letters could be the code of a link.
app.get("/api/v1/health", (req, res) => {
    const healthy = isConnected();
    res.status(healthy ? 200 : 503).json(healthy
        ? { type: "success", status: "ok" }
        : { type: "error", message: "Database unavailable" });
});

app.use("/api/v1/auth", auth);

app.use("/api/v1/links", isAuthenticated, links);

app.use("/api/v1/stats", isAuthenticated, stats);

app.use("/api/v1/anonymous", anonymous);

app.use("/", main);

app.use(notFound);
app.use(errorHandler);

module.exports = app;
