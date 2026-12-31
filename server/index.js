const app = require("./server");
const { PORT } = require("./src/configs");
const db = require("./src/db");

const SHUTDOWN_TIMEOUT_MS = 10 * 1000;

const start = async () => {
    await db.connect();
    db.reportIndexErrors();

    const server = app.listen(PORT, () => {
        console.log(`Server started on port ${PORT}`);
    });

    server.on("error", (error) => {
        console.error("Server error:", error.message);
        process.exit(1);
    });

    let stopping = false;
    const shutdown = (signal) => {
        if (stopping) return;
        stopping = true;
        console.log(`${signal} received, shutting down`);
        // Do not wait forever for a slow request.
        setTimeout(() => process.exit(1), SHUTDOWN_TIMEOUT_MS).unref();
        server.close(async () => {
            await db.disconnect().catch((error) => console.error(error));
            process.exit(0);
        });
    };

    process.on("SIGTERM", () => shutdown("SIGTERM"));
    process.on("SIGINT", () => shutdown("SIGINT"));

    return server;
};

start().catch((error) => {
    console.error("Could not start the server:", error.message);
    process.exit(1);
});
