// Downloads the MongoDB used by the tests, once. The test files run in parallel processes,
// which would otherwise all wait for the same download and fail.
const { MongoBinary } = require("mongodb-memory-server-core");

MongoBinary.getPath().catch((error) => {
    console.error(error);
    process.exit(1);
});
