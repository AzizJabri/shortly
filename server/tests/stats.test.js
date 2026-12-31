const { HOUR, DAY, useDatabase, api, createUser, createLink, createClicks } = require("./helpers");
const { describe, test } = require("node:test");
const assert = require("node:assert/strict");

useDatabase();

const PREMIUM = { plan: "premium" };
const ago = (ms) => ({ timestamp: new Date(Date.now() - ms) });
const isoDay = (time) => new Date(time).toISOString().slice(0, 10);

const CHROME = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36";
const SAFARI = "Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1";

test("every route needs a token, and the premium ones a premium plan", async () => {
    const { user, token } = await createUser();
    const { short_url } = await createLink(user);
    for (const path of ["/stats", "/stats/premium", "/stats/today", "/stats/top", "/stats/clicks", `/stats/links/${short_url}`]) {
        assert.equal((await api("get", path)).status, 401, path);
    }
    for (const path of ["/stats/premium", "/stats/clicks", `/stats/links/${short_url}`]) {
        const res = await api("get", path, { token });
        assert.equal(res.status, 403, path);
        assert.equal(res.body.type, "error");
    }
});

test("GET /stats and /stats/premium count the caller's clicks by period", async () => {
    const { user, token } = await createUser(PREMIUM);
    const { user: other } = await createUser();
    const [first, second] = [await createLink(user), await createLink(user)];
    await createClicks(first, 3, ago(HOUR));
    await createClicks(second, 2, ago(30 * HOUR));
    await createClicks(first, 4, ago(10 * DAY));
    await createClicks(second, 6, ago(40 * DAY));
    await createClicks(first, 1, ago(100 * DAY));
    await createClicks(await createLink(other), 50, ago(HOUR));

    const expected = { totalClicks: 16, clicksLast30Days: 9, clicksLast7Days: 5, clicksLast24Hours: 3 };
    const stats = await api("get", "/stats", { token });
    assert.equal(stats.status, 200);
    const { type, monthIntervalName, ...counts } = stats.body;
    assert.equal(type, "success");
    assert.match(monthIntervalName, /^[A-Z][a-z]+ \d+ - [A-Z][a-z]+ \d+$/);
    assert.deepEqual(counts, expected);

    const premium = await api("get", "/stats/premium", { token });
    const { changes, ...rest } = premium.body;
    assert.deepEqual(rest, stats.body);
    assert.deepEqual(changes, {
        last30Days: { type: "increase", percentage: 50 },
        last7Days: { type: "increase", percentage: 25 },
        last24Hours: { type: "increase", percentage: 50 },
    });
});

test("changes are plain numbers, also for a decrease and for no clicks", async () => {
    const { user, token } = await createUser(PREMIUM);
    const empty = await api("get", "/stats/premium", { token });
    assert.equal(empty.body.totalClicks, 0);
    assert.deepEqual(empty.body.changes.last7Days, { type: "no change", percentage: 0 });

    const link = await createLink(user);
    await createClicks(link, 2, ago(2 * HOUR));
    await createClicks(link, 3, ago(30 * HOUR));
    const { changes } = (await api("get", "/stats/premium", { token })).body;
    assert.deepEqual(changes.last24Hours, { type: "decrease", percentage: 33.33 });
    assert.deepEqual(changes.last7Days, { type: "increase", percentage: 100 });
});

test("GET /stats/today returns the count and the limit of the plan", async () => {
    const { token } = await createUser();
    const created = await api("post", "/links", { token, body: { title: "x", long_url: "https://example.com" } });
    assert.deepEqual((await api("get", "/stats/today", { token })).body, { type: "success", links: 1, limit: 5 });
    await api("delete", `/links/${created.body.link.short_url}`, { token });
    assert.equal((await api("get", "/stats/today", { token })).body.links, 1);

    const premium = await createUser(PREMIUM);
    await createLink(premium.user);
    await createLink(premium.user, { createdAt: new Date(Date.now() - 2 * DAY) });
    assert.deepEqual((await api("get", "/stats/today", { token: premium.token })).body, { type: "success", links: 1, limit: null });
});

test("GET /stats/top returns only the caller's links, most visited first", async () => {
    const { user, token } = await createUser();
    const { user: other } = await createUser();
    await createLink(other, { totalVisits: 1000 });
    for (let i = 1; i <= 12; i++) await createLink(user, { totalVisits: i });
    const { links } = (await api("get", "/stats/top", { token })).body;
    assert.deepEqual(links.map((link) => link.totalVisits), [12, 11, 10, 9, 8, 7, 6, 5, 4, 3]);
    assert.ok(links.every((link) => link.user === user.id));
});

describe("GET /stats/clicks", () => {
    test("returns one entry per UTC day up to today", async () => {
        const { user, token } = await createUser(PREMIUM);
        const link = await createLink(user);
        const now = Date.now();
        const midnight = new Date(now).setUTCHours(0, 0, 0, 0);
        await createClicks(link, 2, { timestamp: new Date(now) });
        await createClicks(link, 1, { timestamp: new Date(midnight - 1) });
        await createClicks(link, 3, { timestamp: new Date(midnight - 6 * DAY) });
        await createClicks(link, 9, { timestamp: new Date(midnight - 6 * DAY - 1) });

        const res = await api("get", "/stats/clicks?days=7", { token });
        assert.equal(res.status, 200);
        assert.equal(res.body.days, 7);
        assert.deepEqual(res.body.series, [6, 5, 4, 3, 2, 1, 0].map((day) => ({
            date: isoDay(midnight - day * DAY),
            clicks: { 6: 3, 1: 1, 0: 2 }[day] || 0,
        })));
    });

    test("accepts 7, 30 and 90 days, 30 by default", async () => {
        const { token } = await createUser(PREMIUM);
        assert.equal((await api("get", "/stats/clicks", { token })).body.series.length, 30);
        assert.equal((await api("get", "/stats/clicks?days=90", { token })).body.series.length, 90);
        for (const days of ["1", "abc", "-7", "365", "7&days=30", ""]) {
            assert.equal((await api("get", `/stats/clicks?days=${days}`, { token })).status, 400, days);
        }
    });
});

describe("GET /stats/links/:id", () => {
    test("breaks down the clicks of one link", async () => {
        const { user, token } = await createUser(PREMIUM);
        const link = await createLink(user);
        await createClicks(await createLink(user), 5);
        // The first platform is stored the way the previous version did, with quotes.
        await createClicks(link, 3, { userAgent: CHROME, platform: '"Windows"', referer: "https://www.Google.com/search?q=1" });
        await createClicks(link, 1, { userAgent: CHROME, platform: "Windows", referer: "https://google.com/" });
        await createClicks(link, 2, { userAgent: SAFARI });
        await createClicks(link, 7, { ...ago(60 * DAY), userAgent: SAFARI });

        const { status, body } = await api("get", `/stats/links/${link.short_url}`, { token });
        assert.equal(status, 200);
        assert.equal(body.link._id, link.id);
        assert.equal(body.totalClicks, 13);
        assert.equal(body.days, 30);
        assert.equal(body.series.length, 30);
        assert.equal(body.series.at(-1).clicks, 6);
        assert.deepEqual(body.referers, [{ name: "google.com", clicks: 4 }, { name: "Direct", clicks: 2 }]);
        assert.deepEqual(body.platforms, [{ name: "Windows", clicks: 4 }, { name: "iOS", clicks: 2 }]);
        assert.deepEqual(body.browsers, [{ name: "Chrome", clicks: 4 }, { name: "Safari", clicks: 2 }]);
    });

    test("returns at most 10 entries per breakdown, and empty ones without clicks", async () => {
        const { user, token } = await createUser(PREMIUM);
        const link = await createLink(user);
        const empty = (await api("get", `/stats/links/${link.short_url}?days=7`, { token })).body;
        assert.deepEqual([empty.totalClicks, empty.referers, empty.platforms, empty.browsers], [0, [], [], []]);
        for (let i = 0; i < 12; i++) await createClicks(link, i + 1, { referer: `https://site${i}.example/` });
        const { referers } = (await api("get", `/stats/links/${link.short_url}`, { token })).body;
        assert.equal(referers.length, 10);
        assert.deepEqual(referers[0], { name: "site11.example", clicks: 12 });
    });

    test("is for the owner only", async () => {
        const { user } = await createUser(PREMIUM);
        const { token } = await createUser(PREMIUM);
        const { short_url } = await createLink(user);
        assert.equal((await api("get", `/stats/links/${short_url}`, { token })).status, 404);
        assert.equal((await api("get", "/stats/links/nope", { token })).status, 404);
    });
});
