const Link = require("../models/Link");
const Click = require("../models/Click");

// Deletes the links matching the filter together with their clicks.
// The clicks go first, so that a failure half way can be retried.
const deleteLinks = async (filter) => {
    const ids = await Link.distinct("_id", filter);
    if (ids.length === 0) return 0;
    await Click.deleteMany({ link: { $in: ids } });
    const { deletedCount } = await Link.deleteMany({ _id: { $in: ids } });
    return deletedCount;
};

module.exports = { deleteLinks };
