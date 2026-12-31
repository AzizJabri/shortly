const Click = require("../models/Click");
const { UNKNOWN, BROWSERS, PLATFORMS } = require("./clientInfo");
const { DAY } = require("./quota");

const TOP = 10;

const countSince = (from, to) => ({
    $sum: {
        $cond: [{ $and: [{ $gte: ["$timestamp", from] }, { $lt: ["$timestamp", to] }] }, 1, 0],
    },
});

// Clicks of the last 30 days, 7 days and 24 hours, and of the periods just before them.
const countClicks = async (linkIds, now) => {
    const ago = (days) => new Date(now.getTime() - days * DAY);
    const end = new Date(now.getTime() + 1);
    const [counts] = await Click.aggregate([
        { $match: { link: { $in: linkIds } } },
        {
            $group: {
                _id: null,
                total: { $sum: 1 },
                last30Days: countSince(ago(30), end),
                previous30Days: countSince(ago(60), ago(30)),
                last7Days: countSince(ago(7), end),
                previous7Days: countSince(ago(14), ago(7)),
                last24Hours: countSince(ago(1), end),
                previous24Hours: countSince(ago(2), ago(1)),
            },
        },
    ]);
    return counts || {
        total: 0,
        last30Days: 0, previous30Days: 0,
        last7Days: 0, previous7Days: 0,
        last24Hours: 0, previous24Hours: 0,
    };
};

const getChange = (current, previous) => {
    const percentage = previous === 0
        ? (current > 0 ? 100 : 0)
        : ((current - previous) / previous) * 100;
    return {
        type: percentage > 0 ? "increase" : percentage < 0 ? "decrease" : "no change",
        percentage: Number(Math.abs(percentage).toFixed(2)),
    };
};

// Midnight UTC of the first of `days` days, the last one being today.
const getFirstDay = (days, now) => {
    const today = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
    return new Date(today - (days - 1) * DAY);
};

const GROUP_BY_DAY = [
    { $group: { _id: { $dateToString: { date: "$timestamp", format: "%Y-%m-%d", timezone: "UTC" } }, clicks: { $sum: 1 } } },
];

// Turns the result of GROUP_BY_DAY into one entry per day, with 0 for the days without clicks.
const fillSeries = (groups, days, now) => {
    const clicksByDate = new Map(groups.map(({ _id, clicks }) => [_id, clicks]));
    const firstDay = getFirstDay(days, now).getTime();
    return Array.from({ length: days }, (_, index) => {
        const date = new Date(firstDay + index * DAY).toISOString().slice(0, 10);
        return { date, clicks: clicksByDate.get(date) || 0 };
    });
};

const topBy = (name) => [
    { $group: { _id: name, clicks: { $sum: 1 } } },
    { $sort: { clicks: -1, _id: 1 } },
    { $limit: TOP },
    { $project: { _id: 0, name: "$_id", clicks: 1 } },
];

const nameFromUserAgent = (table) => ({
    $switch: {
        branches: table.map(([name, regex]) => ({
            case: { $regexMatch: { input: "$userAgent", regex, options: "i" } },
            then: name,
        })),
        default: UNKNOWN,
    },
});

// "https://www.google.com/search?q=x" -> "google.com". Anything that is not a URL is kept.
const REFERER_NAME = {
    $let: {
        vars: { host: { $regexFind: { input: "$referer", regex: "^[a-z][a-z0-9+.-]*://(?:www\\.)?([^/:?#]+)", options: "i" } } },
        in: { $cond: ["$$host", { $toLower: { $first: "$$host.captures" } }, "$referer"] },
    },
};

// Older clicks store the platform with the quotes of the header, or as "Unknown".
const PLATFORM_NAME = {
    $let: {
        vars: { platform: { $trim: { input: "$platform", chars: "\" " } } },
        in: { $cond: [{ $in: ["$$platform", ["", UNKNOWN]] }, nameFromUserAgent(PLATFORMS), "$$platform"] },
    },
};

const getSeries = async (linkIds, days, now) => {
    const groups = await Click.aggregate([
        { $match: { link: { $in: linkIds }, timestamp: { $gte: getFirstDay(days, now) } } },
        ...GROUP_BY_DAY,
    ]);
    return fillSeries(groups, days, now);
};

const getLinkBreakdown = async (linkId, days, now) => {
    const [result] = await Click.aggregate([
        { $match: { link: linkId, timestamp: { $gte: getFirstDay(days, now) } } },
        {
            $facet: {
                series: GROUP_BY_DAY,
                referers: topBy(REFERER_NAME),
                platforms: topBy(PLATFORM_NAME),
                browsers: topBy(nameFromUserAgent(BROWSERS)),
            },
        },
    ]);
    return { ...result, series: fillSeries(result.series, days, now) };
};

module.exports = { countClicks, getChange, getSeries, getLinkBreakdown };
