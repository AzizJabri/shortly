const { test } = require("node:test");
const assert = require("node:assert/strict");
const { spawnSync } = require("node:child_process");
const path = require("node:path");

const SERVER = path.resolve(__dirname, "..");

// Loads src/configs in another process. dotenv is replaced, so no .env file is ever opened:
// the paths it is asked to load are printed instead.
const loadConfig = (env) => {
    const script = `
        const loaded = [];
        require("dotenv").config = ({ path }) => { loaded.push(require("path").basename(path)); };
        const config = require("./src/configs");
        console.log(JSON.stringify({ loaded, config }));
    `;
    const { SystemRoot, PATH } = process.env;
    const result = spawnSync(process.execPath, ["-e", script], {
        cwd: SERVER, encoding: "utf8", env: { SystemRoot, PATH, ...env },
    });
    return { ...result, output: result.status === 0 ? JSON.parse(result.stdout) : null };
};

const PRODUCTION = {
    NODE_ENV: "production",
    JWT_SECRET: "x".repeat(40),
    ATLAS_URI: "mongodb://db.invalid/shortly",
    CLIENT_URL: "https://client.test/",
    RESEND_API_KEY: "placeholder",
    EMAIL_FROM: "Shortly <no-reply@shortly.test>",
};

test("no .env file is loaded for the tests and dev:memory", () => {
    for (const NODE_ENV of ["test", "memory", "test "]) {
        const { output } = loadConfig({ NODE_ENV, JWT_SECRET: "secret" });
        assert.deepEqual(output.loaded, []);
    }
});

test("the .env file follows NODE_ENV, which may be unset or end with a space", () => {
    assert.deepEqual(loadConfig({ JWT_SECRET: "secret" }).output.loaded, [".env.development"]);
    assert.deepEqual(loadConfig({ NODE_ENV: "local ", JWT_SECRET: "secret" }).output.loaded, [".env.local"]);
});

test("production starts only with every required variable", () => {
    const { output } = loadConfig(PRODUCTION);
    assert.equal(output.config.IS_PRODUCTION, true);
    assert.equal(output.config.CLIENT_URL, "https://client.test");
    assert.equal(output.config.TRUST_PROXY_HOPS, 1);

    for (const name of Object.keys(PRODUCTION).filter((key) => key !== "NODE_ENV")) {
        const result = loadConfig({ ...PRODUCTION, [name]: "" });
        assert.notEqual(result.status, 0);
        assert.match(result.stderr, new RegExp(name));
    }
});

test("the old public JWT secret and a bad hop count are refused", () => {
    assert.notEqual(loadConfig({ ...PRODUCTION, JWT_SECRET: "somethingsecret" }).status, 0);
    assert.notEqual(loadConfig({ ...PRODUCTION, TRUST_PROXY_HOPS: "true" }).status, 0);
});

test("the server exits when the database is unreachable", () => {
    const { SystemRoot, PATH } = process.env;
    const result = spawnSync(process.execPath, ["index.js"], {
        cwd: SERVER,
        encoding: "utf8",
        timeout: 20000,
        env: {
            SystemRoot, PATH,
            NODE_ENV: "test",
            JWT_SECRET: "secret",
            PORT: "0",
            ATLAS_URI: "mongodb://127.0.0.1:1/none?serverSelectionTimeoutMS=300",
        },
    });
    assert.equal(result.status, 1);
    assert.match(result.stderr, /Could not start the server/);
    assert.doesNotMatch(result.stdout, /Server started/);
});
