const Link = require('../models/Link');
const Click = require('../models/Click');
const { HttpError } = require('../utils/httpError');
const { isCode } = require('../utils/urlUtils');
const { DAY, getDailyLimit, countRecentCreations } = require('../utils/quota');
const { countClicks, getChange, getSeries, getLinkBreakdown } = require('../utils/statsUtils');

const TOP_LINKS = 10;
const DEFAULT_DAYS = 30;
const ALLOWED_DAYS = ["7", "30", "90"];

const getLinkIds = (user) => Link.distinct('_id', { user: user._id });

const parseDays = (value) => {
    if (value === undefined) return DEFAULT_DAYS;
    if (!ALLOWED_DAYS.includes(value)) {
        throw new HttpError(400, `days must be one of ${ALLOWED_DAYS.join(", ")}`);
    }
    return Number(value);
};

const formatDay = (date) => date.toLocaleString('en-US', { month: 'long', day: 'numeric', timeZone: 'UTC' });

const toStats = (counts, now) => ({
    type: "success",
    totalClicks: counts.total,
    clicksLast30Days: counts.last30Days,
    clicksLast7Days: counts.last7Days,
    clicksLast24Hours: counts.last24Hours,
    monthIntervalName: `${formatDay(new Date(now.getTime() - 30 * DAY))} - ${formatDay(now)}`,
});

const getStats = async (req, res) => {
    const now = new Date();
    const counts = await countClicks(await getLinkIds(req.user), now);
    return res.status(200).json(toStats(counts, now));
};

const getStatsPremium = async (req, res) => {
    const now = new Date();
    const counts = await countClicks(await getLinkIds(req.user), now);
    return res.status(200).json({
        ...toStats(counts, now),
        changes: {
            last30Days: getChange(counts.last30Days, counts.previous30Days),
            last7Days: getChange(counts.last7Days, counts.previous7Days),
            last24Hours: getChange(counts.last24Hours, counts.previous24Hours),
        },
    });
};

const getLinksCreatedToday = async (req, res) => {
    const limit = getDailyLimit(req.user);
    // With a quota, a link that was deleted since still counts.
    const links = limit === null
        ? await Link.countDocuments({ user: req.user._id, createdAt: { $gte: new Date(Date.now() - DAY) } })
        : countRecentCreations(req.user);
    return res.status(200).json({ type: "success", links, limit });
};

const getTop10Links = async (req, res) => {
    const links = await Link.find({ user: req.user._id }).sort({ totalVisits: -1, _id: -1 }).limit(TOP_LINKS);
    return res.status(200).json({ type: "success", links });
};

const getClicksSeries = async (req, res) => {
    const days = parseDays(req.query.days);
    const series = await getSeries(await getLinkIds(req.user), days, new Date());
    return res.status(200).json({ type: "success", days, series });
};

const getLinkStats = async (req, res) => {
    const days = parseDays(req.query.days);
    const { id } = req.params;
    const link = isCode(id) && await Link.findOne({ short_url: id, user: req.user._id });
    if (!link) {
        throw new HttpError(404, "Link not found");
    }
    const totalClicks = await Click.countDocuments({ link: link._id });
    const breakdown = await getLinkBreakdown(link._id, days, new Date());
    return res.status(200).json({ type: "success", link, totalClicks, days, ...breakdown });
};

module.exports = {
    getStats,
    getStatsPremium,
    getLinksCreatedToday,
    getTop10Links,
    getClicksSeries,
    getLinkStats,
};
