const { DAY, useDatabase, api, createUser, createLink, createClicks } = require("./helpers");
const { describe, test } = require("node:test");
const assert = require("node:assert/strict");
const QRCode = require("qrcode");
const { createWithUniqueCode, isCode, generateCode } = require("../src/utils/urlUtils");
const User = require("../src/models/User");
const Link = require("../src/models/Link");
const AnonymousLink = require("../src/models/AnonymousLink");
const Click = require("../src/models/Click");

useDatabase();

const VALID = { title: "My link", long_url: "https://example.com/a?b=c#d" };
const BAD_URLS = [
    undefined, null, 5, {}, { $ne: null }, ["https://example.com"], "", "  ", "example.com", "/path",
    "javascript:alert(1)", "data:text/html,x", "ftp://example.com", "file:///etc/passwd",
    "http:example.com", "https://", "java\nscript:alert(1)", "https://exa\nmple.com",
    `https://example.com/${"a".repeat(2048)}`,
];

const assertError = (res, status, code) => {
    assert.equal(res.status, status, JSON.stringify(res.body));
    assert.equal(res.body.type, "error");
    assert.equal(typeof res.body.message, "string");
    assert.equal(res.body.code, code);
};

test("every route needs a valid token", async () => {
    const routes = [
        ["get", "/links"], ["post", "/links"], ["get", "/links/abc123"], ["patch", "/links/abc123"],
        ["delete", "/links/abc123"], ["post", "/links/bulk-delete"], ["get", "/links/abc123/qr"],
    ];
    for (const [method, path] of routes) assertError(await api(method, path), 401);
});

describe("POST /links", () => {
    test("creates a link for the caller", async () => {
        const { user, token } = await createUser();
        const { user: other } = await createUser();
        const res = await api("post", "/links", {
            token, body: { ...VALID, title: "  My link ", user: other.id, totalVisits: 99, short_url: "hacked" },
        });
        assert.equal(res.status, 201);
        assert.equal(res.body.link.title, "My link");
        assert.equal(res.body.link.long_url, VALID.long_url);
        assert.equal(res.body.link.user, user.id);
        assert.equal(res.body.link.totalVisits, 0);
        assert.ok(isCode(res.body.link.short_url));
        assert.notEqual(res.body.link.short_url, "hacked");
    });

    test("refuses bad URLs and titles", async () => {
        const { token } = await createUser();
        for (const long_url of BAD_URLS) assertError(await api("post", "/links", { token, body: { ...VALID, long_url } }), 400);
        for (const title of [undefined, null, 5, {}, "", "   ", "a".repeat(101)]) {
            assertError(await api("post", "/links", { token, body: { ...VALID, title } }), 400);
        }
        assert.equal(await Link.countDocuments(), 0);
        assert.equal((await api("get", "/stats/today", { token })).body.links, 0);
    });

    test("allows 5 links a day on the free plan, even if some are deleted", async () => {
        const { user, token } = await createUser();
        const { token: otherToken } = await createUser();
        const ip = "192.0.2.50";
        const create = () => api("post", "/links", { ip, token, body: VALID });
        let last;
        for (let i = 0; i < 5; i++) {
            last = await create();
            assert.equal(last.status, 201);
        }
        assertError(await create(), 429, "DAILY_LIMIT_REACHED");
        await api("delete", `/links/${last.body.link.short_url}`, { token });
        assertError(await create(), 429, "DAILY_LIMIT_REACHED");
        // The quota belongs to the user, not to the address.
        assert.equal((await api("post", "/links", { ip, token: otherToken, body: VALID })).status, 201);

        // It rolls over 24 hours.
        const [, ...recent] = (await User.findById(user._id)).recentLinkCreations;
        await User.updateOne({ _id: user._id }, { recentLinkCreations: [new Date(Date.now() - DAY - 1000), ...recent] });
        assert.equal((await create()).status, 201);
        assertError(await create(), 429, "DAILY_LIMIT_REACHED");
    });

    test("holds the quota against simultaneous requests", async () => {
        const { token } = await createUser();
        const responses = await Promise.all(Array.from({ length: 12 }, () => api("post", "/links", { token, body: VALID })));
        assert.equal(responses.filter((res) => res.status === 201).length, 5);
        assert.equal(await Link.countDocuments(), 5);
    });

    test("has no quota on the premium plan", async () => {
        const { token } = await createUser({ plan: "premium" });
        for (let i = 0; i < 7; i++) assert.equal((await api("post", "/links", { token, body: VALID })).status, 201);
    });

    test("gives the creation back when saving fails", async (t) => {
        t.mock.method(console, "error", () => {});
        const { user, token } = await createUser();
        const failure = t.mock.method(Link, "create", async () => { throw new Error("database is down"); });
        const res = await api("post", "/links", { token, body: VALID });
        failure.mock.restore();
        assertError(res, 500);
        assert.equal(res.body.message, "Internal server error");
        assert.equal((await User.findById(user._id)).recentLinkCreations.length, 0);
    });
});

describe("short codes", () => {
    test("are random and well formed", () => {
        const codes = new Set(Array.from({ length: 1000 }, generateCode));
        assert.ok(codes.size > 990);
        assert.ok([...codes].every(isCode));
    });

    test("are never shared, inside or across collections", async () => {
        const { user } = await createUser();
        const data = { ...VALID, user: user._id };
        await createWithUniqueCode(Link, data, () => "aaaaaa");
        await createWithUniqueCode(AnonymousLink, { long_url: VALID.long_url, session: "s" }, () => "bbbbbb");

        const codes = ["aaaaaa", "bbbbbb", "cccccc"];
        assert.equal((await createWithUniqueCode(Link, data, () => codes.shift())).short_url, "cccccc");
        await assert.rejects(createWithUniqueCode(AnonymousLink, { long_url: VALID.long_url, session: "s" }, () => "aaaaaa"), /No free short code/);
    });

    test("a simultaneous link and anonymous link never keep the same code", async () => {
        const { user } = await createUser();
        for (let i = 0; i < 20; i++) {
            const code = `race${String(i).padStart(2, "0")}`;
            await Promise.allSettled([
                createWithUniqueCode(Link, { ...VALID, user: user._id }, () => code),
                createWithUniqueCode(AnonymousLink, { long_url: VALID.long_url, session: "s" }, () => code),
            ]);
            const kept = await Link.countDocuments({ short_url: code }) + await AnonymousLink.countDocuments({ short_url: code });
            assert.ok(kept <= 1);
        }
    });
});

describe("GET /links", () => {
    test("returns pages of the caller's links, newest first", async () => {
        const { user, token } = await createUser();
        const { user: other } = await createUser();
        await createLink(other);
        for (let i = 0; i < 12; i++) await createLink(user, { title: `Link ${i}`, createdAt: new Date(Date.now() - i * 1000) });

        const first = await api("get", "/links", { token });
        assert.equal(first.status, 200);
        assert.equal(first.body.links.length, 10);
        assert.equal(first.body.links[0].title, "Link 0");
        assert.deepEqual([first.body.currentPage, first.body.totalPages, first.body.totalLinks], [1, 2, 12]);

        const past = await api("get", "/links?page=99&limit=5", { token });
        assert.deepEqual([past.body.currentPage, past.body.totalPages, past.body.links.length], [3, 3, 2]);
    });

    test("handles an empty list and nonsense page values", async () => {
        const { user, token } = await createUser();
        const empty = await api("get", "/links?page=4", { token });
        assert.deepEqual([empty.body.currentPage, empty.body.totalPages, empty.body.totalLinks], [1, 1, 0]);
        await createLink(user);
        for (const query of ["page=-1&limit=-5", "page=0&limit=0", "page=abc&limit=1e9", "page[$gt]=1&limit[]=2", "page=1.5&limit=NaN"]) {
            const res = await api("get", `/links?${query}`, { token });
            assert.equal(res.status, 200, query);
            assert.equal(res.body.links.length, 1, query);
            assert.equal(res.body.currentPage, 1, query);
        }
    });

    test("caps the page size at 100", async () => {
        const { user, token } = await createUser();
        await Link.insertMany(Array.from({ length: 101 }, () => ({ ...VALID, user: user._id, short_url: generateCode() })));
        const res = await api("get", "/links?limit=5000", { token });
        assert.equal(res.body.links.length, 100);
        assert.equal(res.body.totalPages, 2);
    });

    test("searches titles without case and without treating the text as a pattern", async () => {
        const { user, token } = await createUser();
        for (const title of ["Hello World", "50% (off) [a+b]", "other"]) await createLink(user, { title });
        const search = async (text) =>
            (await api("get", `/links?search=${encodeURIComponent(text)}`, { token })).body.links.map((link) => link.title);
        assert.deepEqual(await search("hello"), ["Hello World"]);
        assert.deepEqual(await search("(OFF) [a+b"), ["50% (off) [a+b]"]);
        assert.deepEqual(await search(".*"), []);
        assertError(await api("get", "/links?search[$ne]=x", { token }), 400);
    });
});

describe("one link", () => {
    test("GET, PATCH and DELETE work for the owner", async () => {
        const { user, token } = await createUser();
        const link = await createLink(user);
        const keep = await createLink(user);
        await createClicks(link, 3);
        await createClicks(keep, 2);

        const got = await api("get", `/links/${link.short_url}`, { token });
        assert.equal(got.status, 200);
        assert.equal(got.body.link._id, link.id);

        const patched = await api("patch", `/links/${link.short_url}`, { token, body: { title: " New ", long_url: "http://example.org", short_url: "zzzzzz" } });
        assert.equal(patched.status, 200);
        assert.equal(patched.body.link.title, "New");
        assert.equal(patched.body.link.long_url, "http://example.org");
        assert.equal(patched.body.link.short_url, link.short_url);

        assert.equal((await api("delete", `/links/${link.short_url}`, { token })).status, 200);
        assertError(await api("get", `/links/${link.short_url}`, { token }), 404);
        assert.equal(await Click.countDocuments(), 2);
    });

    test("PATCH refuses bad values", async () => {
        const { user, token } = await createUser();
        const { short_url } = await createLink(user);
        for (const long_url of BAD_URLS) assertError(await api("patch", `/links/${short_url}`, { token, body: { title: "x", long_url } }), 400);
        assertError(await api("patch", `/links/${short_url}`, { token, body: { title: "a".repeat(101), long_url: VALID.long_url } }), 400);
        assert.equal((await Link.findOne()).long_url, "https://example.com/page");
    });

    test("somebody else's link is not found", async () => {
        const { user } = await createUser();
        const { token } = await createUser({ plan: "premium" });
        const { short_url } = await createLink(user);
        assertError(await api("get", `/links/${short_url}`, { token }), 404);
        assertError(await api("patch", `/links/${short_url}`, { token, body: VALID }), 404);
        assertError(await api("delete", `/links/${short_url}`, { token }), 404);
        assertError(await api("get", `/links/${short_url}/qr`, { token }), 404);
        assertError(await api("get", "/links/not-a-code", { token }), 404);
        assert.equal(await Link.countDocuments(), 1);
    });
});

describe("POST /links/bulk-delete", () => {
    test("deletes only the caller's links and their clicks", async () => {
        const { user, token } = await createUser();
        const { user: other } = await createUser();
        const mine = [await createLink(user), await createLink(user), await createLink(user)];
        const theirs = await createLink(other);
        for (const link of [...mine, theirs]) await createClicks(link, 1);

        const ids = [mine[0].short_url, mine[1].short_url, mine[1].short_url, theirs.short_url, "nothin"];
        const res = await api("post", "/links/bulk-delete", { token, body: { ids } });
        assert.equal(res.status, 200);
        assert.equal(res.body.deleted, 2);
        assert.equal(await Link.countDocuments(), 2);
        assert.equal(await Click.countDocuments(), 2);
    });

    test("refuses anything but 1 to 100 strings", async () => {
        const { token } = await createUser();
        for (const ids of [undefined, null, "abc123", {}, [], [1], [{ $ne: null }], Array(101).fill("abc123")]) {
            assertError(await api("post", "/links/bulk-delete", { token, body: { ids } }), 400);
        }
        assert.equal((await api("post", "/links/bulk-delete", { token, body: { ids: Array(100).fill("abc123") } })).body.deleted, 0);
    });
});

describe("GET /links/:id/qr", () => {
    test("encodes an absolute URL, for premium owners only", async (t) => {
        const { user, token } = await createUser({ plan: "premium" });
        const { user: free, token: freeToken } = await createUser();
        const { short_url } = await createLink(user);
        const toDataURL = t.mock.method(QRCode, "toDataURL");

        const res = await api("get", `/links/${short_url}/qr`, { token, headers: { Host: "ly.example.com", "X-Forwarded-Proto": "https" } });
        assert.equal(res.status, 200);
        assert.match(res.body.qrCode, /^data:image\/png;base64,/);
        assert.equal(toDataURL.mock.calls[0].arguments[0], `https://ly.example.com/${short_url}`);

        assertError(await api("get", `/links/${(await createLink(free)).short_url}/qr`, { token: freeToken }), 403);
    });
});
