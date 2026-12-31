// Starts the API on an in-memory database with sample data. Nothing is kept after it stops.
// Emails are printed to the console. No .env file is read (see src/configs) and every
// setting that could point at a real service is overwritten here.
const { MongoMemoryServer } = require("mongodb-memory-server-core");

const PASSWORD = "Password123";

const SAMPLE_LINKS = [
    { title: "Portfolio", long_url: "https://example.com/portfolio", clicks: 140 },
    { title: "Summer sale", long_url: "https://example.com/shop/summer-sale", clicks: 85 },
    { title: "Blog post: hello world", long_url: "https://example.com/blog/hello-world", clicks: 40 },
    { title: "Never clicked", long_url: "https://example.com/quiet", clicks: 0 },
];

const VISITORS = [
    { platform: "Windows", userAgent: "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36" },
    { platform: "Windows", userAgent: "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36 Edg/126.0.0.0" },
    { platform: "Android", userAgent: "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Mobile Safari/537.36" },
    { platform: "iOS", userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1" },
    { platform: "Linux", userAgent: "Mozilla/5.0 (X11; Linux x86_64; rv:127.0) Gecko/20100101 Firefox/127.0" },
];

const REFERERS = ["Direct", "Direct", "https://www.google.com/", "https://t.co/abc", "https://www.linkedin.com/feed/"];

const HOUR = 60 * 60 * 1000;
const SAMPLE_PERIOD = 60 * 24 * HOUR;

const pick = (list) => list[Math.floor(Math.random() * list.length)];

const seed = async () => {
    const User = require("../src/models/User");
    const Link = require("../src/models/Link");
    const Click = require("../src/models/Click");
    const { hashPassword } = require("../src/utils/passwordUtils");
    const { createWithUniqueCode } = require("../src/utils/urlUtils");

    const password = await hashPassword(PASSWORD);
    await User.create({ email: "free@example.com", password, isVerified: true, plan: "free" });
    const premium = await User.create({ email: "premium@example.com", password, isVerified: true, plan: "premium" });

    for (const { clicks, ...link } of SAMPLE_LINKS) {
        const { _id } = await createWithUniqueCode(Link, {
            ...link,
            user: premium._id,
            totalVisits: clicks,
            createdAt: new Date(Date.now() - SAMPLE_PERIOD - HOUR),
        });
        await Click.insertMany(Array.from({ length: clicks }, () => ({
            link: _id,
            timestamp: new Date(Date.now() - Math.random() * SAMPLE_PERIOD),
            ipAddress: "203.0.113.1",
            referer: pick(REFERERS),
            ...pick(VISITORS),
        })));
    }
};

const main = async () => {
    const mongo = await MongoMemoryServer.create();

    Object.assign(process.env, {
        NODE_ENV: "memory",
        PORT: "3000",
        ATLAS_URI: mongo.getUri("shortly"),
        JWT_SECRET: "only-for-the-in-memory-development-server",
        CLIENT_URL: "http://localhost:4200",
        PUBLIC_URL: "",
        TRUST_PROXY_HOPS: "0",
        COMMUNICATION_SERVICE_CONNECTION_STRING: "",
    });

    // Required only now, because src/configs reads the environment when it is loaded.
    await require("../src/db").connect();
    await seed();
    console.log(`Users: free@example.com and premium@example.com, password ${PASSWORD}`);
    require("../index");
};

main().catch((error) => {
    console.error(error);
    process.exit(1);
});
