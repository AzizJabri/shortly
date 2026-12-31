const net = require("net");

const UNKNOWN = "Unknown";

// The address of the client. Some hosts (Azure App Service) put "ip:port" in
// X-Forwarded-For, and the port changes with every connection.
const getClientIp = (req) => {
    let ip = req.ip || "";
    const bracketed = ip.match(/^\[(.+)\](?::\d+)?$/);
    if (bracketed) {
        ip = bracketed[1];
    } else if (/^[\d.]+:\d+$/.test(ip)) {
        ip = ip.split(":")[0];
    }
    ip = ip.replace(/^::ffff:(?=[\d.]+$)/i, "");
    return net.isIP(ip) ? ip : UNKNOWN;
};

// One IPv6 customer owns a whole /64 network, so it counts as a single client.
const getRateLimitKey = (req) => {
    const ip = getClientIp(req);
    if (!net.isIPv6(ip)) return ip;
    const [head, tail = ""] = ip.split("%")[0].toLowerCase().split("::");
    const start = head.split(":").filter(Boolean);
    const end = tail.split(":").filter(Boolean);
    const zeros = ip.includes("::") ? Array(Math.max(0, 8 - start.length - end.length)).fill("0") : [];
    return [...start, ...zeros, ...end].slice(0, 4).map((group) => parseInt(group, 16).toString(16)).join(":");
};

// Order matters: Edge also says "Chrome", Chrome also says "Safari", Android also says "Linux".
const BROWSERS = [
    ["Bot", "bot|crawl|spider|slurp|facebookexternalhit|curl|wget|python-requests"],
    ["Edge", "Edg(e|A|iOS)?/"],
    ["Opera", "OPR/|Opera"],
    ["Samsung Internet", "SamsungBrowser/"],
    ["Firefox", "Firefox/|FxiOS/"],
    ["Chrome", "Chrome/|CriOS/|Chromium/"],
    ["Safari", "Safari/"],
];

const PLATFORMS = [
    ["Windows", "Windows"],
    ["Android", "Android"],
    ["iOS", "iPhone|iPad|iPod"],
    ["macOS", "Mac OS X|Macintosh"],
    ["Chrome OS", "CrOS"],
    ["Linux", "Linux"],
];

const firstMatch = (table, value) => {
    const match = table.find(([, pattern]) => new RegExp(pattern, "i").test(value));
    return match ? match[0] : UNKNOWN;
};

const getPlatform = (hint, userAgent) => {
    // The header is a quoted string: "Windows". Firefox and Safari do not send it.
    const platform = (hint || "").replace(/"/g, "").trim();
    if (platform && platform !== UNKNOWN) return platform.slice(0, 50);
    return firstMatch(PLATFORMS, userAgent);
};

module.exports = { UNKNOWN, BROWSERS, PLATFORMS, getClientIp, getRateLimitKey, getPlatform };
