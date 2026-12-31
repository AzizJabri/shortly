const { DAY, useDatabase, request, api, createUser, createLink, waitFor, pause } = require("./helpers");
const { describe, test } = require("node:test");
const assert = require("node:assert/strict");
const mongoose = require("mongoose");
const { getClientIp, getRateLimitKey } = require("../src/utils/clientInfo");
const Link = require("../src/models/Link");
const AnonymousLink = require("../src/models/AnonymousLink");
const Click = require("../src/models/Click");

useDatabase();

const URL = "https://example.com/somewhere?a=1";
const BROWSER = { Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8" };

const assertError = (res, status, code) => {
    assert.equal(res.status, status, JSON.stringify(res.body));
    assert.equal(res.body.type, "error");
    assert.equal(typeof res.body.message, "string");
    assert.equal(res.body.code, code);
};

const sessionOf = (res) => res.headers["set-cookie"][0].split(";")[0];

describe("anonymous links", () => {
    const create = (cookie, body = { long_url: URL }, ip) =>
        api("post", "/anonymous", { body, ip, headers: cookie ? { Cookie: cookie } : {} });

    test("gives one link per session, kept in a private cookie", async () => {
        const res = await create();
        assert.equal(res.status, 201);
        assert.deepEqual(Object.keys(res.body.link).sort(), ["_id", "createdAt", "long_url", "short_url"]);
        const [cookie] = res.headers["set-cookie"];
        assert.match(cookie, /^session=[0-9a-f-]{36};/);
        assert.match(cookie, /HttpOnly/);
        assert.match(cookie, /SameSite=Lax/);

        const session = sessionOf(res);
        assertError(await create(session), 429, "DAILY_LIMIT_REACHED");
        const list = await api("get", "/anonymous", { headers: { Cookie: `other_session=x; ${session}` } });
        assert.equal(list.body.links.length, 1);
        assert.equal(list.body.links[0].short_url, res.body.link.short_url);
        assert.ok(!JSON.stringify([res.body, list.body]).includes(session.split("=")[1]));

        await AnonymousLink.updateMany({}, { createdAt: new Date(Date.now() - DAY - 1000) });
        assert.deepEqual((await api("get", "/anonymous", { headers: { Cookie: session } })).body.links, []);
        assert.equal((await create(session)).status, 201);
    });

    test("ignores cookies it did not make", async () => {
        await create();
        for (const cookie of ["session=", "session=abc", 'session=j:{"$ne":null}', "session=%", "mysession=1"]) {
            const list = await api("get", "/anonymous", { headers: { Cookie: cookie } });
            assert.equal(list.status, 200, cookie);
            assert.deepEqual(list.body.links, [], cookie);
        }
        assert.deepEqual((await api("get", "/anonymous")).body, { type: "success", links: [] });
        assert.notEqual(sessionOf(await create("session=chosen-by-the-client")), "session=chosen-by-the-client");
    });

    test("refuses bad URLs", async () => {
        for (const long_url of [undefined, null, {}, "javascript:alert(1)", "example.com"]) {
            assertError(await create(null, { long_url }), 400);
        }
    });

    test("limits clients that drop the cookie", async () => {
        const ip = "192.0.2.77";
        for (let i = 0; i < 10; i++) assert.equal((await create(null, undefined, ip)).status, 201);
        assertError(await create(null, undefined, ip), 429, "RATE_LIMITED");
    });
});

describe("GET /:id", () => {
    const newLink = async (fields) => createLink((await createUser()).user, { long_url: URL, ...fields });

    test("redirects and records the click", async () => {
        const link = await newLink();
        const res = await request("get", `/${link.short_url}`, {
            ip: "192.0.2.5:4711",
            headers: { "User-Agent": "Test/1.0", Referer: "https://ref.example/", "Sec-CH-UA-Platform": '"Windows"' },
        });
        assert.equal(res.status, 302);
        assert.equal(res.headers.location, URL);
        const click = await waitFor(() => Click.findOne({ link: link._id }));
        assert.equal(click.ipAddress, "192.0.2.5");
        assert.equal(click.userAgent, "Test/1.0");
        assert.equal(click.referer, "https://ref.example/");
        assert.equal(click.platform, "Windows");
        await waitFor(async () => (await Link.findById(link._id)).totalVisits === 1);
    });

    test("counts simultaneous visits exactly", async () => {
        const link = await newLink();
        await Promise.all(Array.from({ length: 25 }, () => request("get", `/${link.short_url}`)));
        await waitFor(async () => await Click.countDocuments() === 25);
        await waitFor(async () => (await Link.findById(link._id)).totalVisits === 25);
    });

    test("redirects and counts without a User-Agent", async () => {
        const link = await newLink();
        const res = await request("get", `/${link.short_url}`).unset("User-Agent");
        assert.equal(res.status, 302);
        assert.equal((await waitFor(() => Click.findOne())).userAgent, "Unknown");
    });

    test("redirects even when recording fails or hangs", async (t) => {
        const log = t.mock.method(console, "error", () => {});
        const link = await newLink();
        const failing = t.mock.method(Click, "create", async () => { throw new Error("database is down"); });
        assert.equal((await request("get", `/${link.short_url}`)).status, 302);
        await waitFor(() => log.mock.callCount() === 1);
        failing.mock.restore();
        t.mock.method(Click, "create", () => new Promise(() => {}));
        assert.equal((await request("get", `/${link.short_url}`)).status, 302);
    });

    test("works for anonymous links, without keeping clicks nobody can read", async () => {
        const { body } = await api("post", "/anonymous", { body: { long_url: URL } });
        const res = await request("get", `/${body.link.short_url}`);
        assert.equal(res.status, 302);
        assert.equal(res.headers.location, URL);
        await pause(50);
        assert.equal(await Click.countDocuments(), 0);
    });

    test("sends browsers to the not-found page and answers JSON to others", async () => {
        for (const path of ["/abc123", "/favicon.ico", "/health", "/%24ne", "/robots.txt"]) {
            const html = await request("get", path, { headers: BROWSER });
            assert.equal(html.status, 302, path);
            assert.equal(html.headers.location, "http://client.test/not-found");
            assertError(await request("get", path, { headers: { Accept: "application/json" } }), 404);
            assertError(await request("get", path, { headers: { Accept: "*/*" } }), 404);
        }
        assertError(await request("get", "/%E0%A4%A"), 400);
    });

    test("never redirects to a dangerous URL stored before the validation existed", async () => {
        for (const long_url of ["javascript:alert(1)", "data:text/html,x", "//evil.example"]) {
            const link = await newLink({ long_url });
            assertError(await request("get", `/${link.short_url}`), 404);
        }
    });
});

describe("general", () => {
    test("GET /api/v1 and /api/v1/health", async () => {
        assert.equal((await api("get", "")).status, 200);
        const healthy = await api("get", "/health");
        assert.equal(healthy.status, 200);
        assert.equal(healthy.body.status, "ok");
        const { host, port, name } = mongoose.connection;
        await mongoose.disconnect();
        try {
            assertError(await api("get", "/health"), 503);
        } finally {
            await mongoose.connect(`mongodb://${host}:${port}/${name}`);
        }
    });

    test("errors are always JSON", async () => {
        const json = { "Content-Type": "application/json" };
        assertError(await api("post", "/auth/login", { headers: json, body: "{ not json" }), 400);
        assertError(await api("post", "/auth/login", { headers: json, body: "null" }), 400);
        assertError(await api("post", "/auth/login", { headers: json, body: "[]" }), 400);
        assertError(await api("post", "/auth/login", { body: { email: "a".repeat(30000) } }), 413);
        assertError(await api("get", "/nothing"), 404);
        assertError(await request("post", "/abc123"), 404);
        assertError(await api("put", "/auth/login"), 405);
        assertError(await api("get", "/auth/reset-password"), 405);
    });

    test("only the client may read answers from another origin", async () => {
        const res = await api("get", "", { headers: { Origin: "https://evil.example" } });
        assert.equal(res.headers["access-control-allow-origin"], "http://client.test");
        assert.equal(res.headers["access-control-allow-credentials"], "true");
        assert.equal(res.headers["x-powered-by"], undefined);
        assert.equal(res.headers["x-content-type-options"], "nosniff");
    });
});

test("client addresses are cleaned and IPv6 networks count as one client", () => {
    const ip = (value) => getClientIp({ ip: value });
    assert.equal(ip("1.2.3.4"), "1.2.3.4");
    assert.equal(ip("1.2.3.4:5678"), "1.2.3.4");
    assert.equal(ip("::ffff:1.2.3.4"), "1.2.3.4");
    assert.equal(ip("[2001:db8::1]:5678"), "2001:db8::1");
    assert.equal(ip("nonsense"), "Unknown");
    assert.equal(ip(undefined), "Unknown");

    const key = (value) => getRateLimitKey({ ip: value });
    assert.equal(key("1.2.3.4:5678"), "1.2.3.4");
    assert.equal(key("2001:db8:1:2:aaaa::1"), key("2001:0db8:1:2:bbbb:1:2:3"));
    assert.equal(key("2001:db8::1"), key("2001:db8::ffff:2"));
    assert.notEqual(key("2001:db8:1:2::1"), key("2001:db8:1:3::1"));
});

test("the new indexes can be created next to the existing ones", async () => {
    const names = async (model) => (await mongoose.model(model).collection.indexes()).map((index) => index.name);
    assert.ok((await names("Click")).includes("link_1_timestamp_1"));
    assert.ok((await names("Link")).includes("user_1_createdAt_-1"));
    const users = await names("User");
    assert.ok(users.includes("email_1") && users.includes("email_case_insensitive"));
});
