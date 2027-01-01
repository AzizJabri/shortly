const User = require("../models/User");

const FREE_DAILY_LIMIT = 5;
const DAY = 24 * 60 * 60 * 1000;

const getDailyLimit = (user) => (user.plan === "premium" ? null : FREE_DAILY_LIMIT);

const countRecentCreations = (user) => {
    const since = Date.now() - DAY;
    return (user.recentLinkCreations || []).filter((date) => date.getTime() > since).length;
};

// Reserves one creation for a free user. Returns its date, or null when the quota is used up.
// The creations are kept on the user rather than counted from the links, so that deleting a
// link does not give one back. Checking and adding in a single update also means that
// simultaneous requests cannot go over the limit.
const reserveCreation = async (user) => {
    const now = new Date();
    const recent = {
        $filter: {
            input: { $ifNull: ["$recentLinkCreations", []] },
            cond: { $gt: ["$$this", new Date(now.getTime() - DAY)] },
        },
    };
    const result = await User.updateOne(
        { _id: user._id, $expr: { $lt: [{ $size: recent }, FREE_DAILY_LIMIT] } },
        [{ $set: { recentLinkCreations: { $concatArrays: [recent, [now]] } } }],
        { updatePipeline: true }
    );
    return result.modifiedCount === 1 ? now : null;
};

const cancelCreation = (user, date) =>
    User.updateOne({ _id: user._id }, { $pull: { recentLinkCreations: date } });

module.exports = { DAY, getDailyLimit, countRecentCreations, reserveCreation, cancelCreation };
