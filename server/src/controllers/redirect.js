const Link = require('../models/Link');
const AnonymousLink = require('../models/AnonymousLink');
const Click = require('../models/Click');
const { CLIENT_URL } = require('../configs');
const { HttpError } = require('../utils/httpError');
const { isCode } = require('../utils/urlUtils');
const { isHttpUrl } = require('../utils/validation');
const { UNKNOWN, getClientIp, getPlatform } = require('../utils/clientInfo');

const recordClick = async (req, link) => {
    const userAgent = (req.get('user-agent') || UNKNOWN).slice(0, 512);
    await Promise.all([
        Link.updateOne({ _id: link._id }, { $inc: { totalVisits: 1 } }),
        Click.create({
            link: link._id,
            ipAddress: getClientIp(req),
            userAgent,
            referer: (req.get('referer') || "Direct").slice(0, 2048),
            platform: getPlatform(req.get('sec-ch-ua-platform'), userAgent),
        }),
    ]);
};

const findLink = async (code) => {
    if (!isCode(code)) return null;
    const link = await Link.findOne({ short_url: code }) || await AnonymousLink.findOne({ short_url: code });
    // Links created before the validation existed can hold "javascript:" and the like.
    return link && isHttpUrl(link.long_url) ? link : null;
};

const visitLink = async (req, res) => {
    const link = await findLink(req.params.id);
    if (!link) {
        // Browsers ask for HTML explicitly. "Accept: */*" alone gets the JSON error.
        if (req.accepts(['json', 'html']) === 'html') {
            return res.redirect(`${CLIENT_URL}/not-found`);
        }
        throw new HttpError(404, "Link not found");
    }

    res.redirect(link.long_url);

    // The visitor is already served: a failure here is only logged.
    // Anonymous links have no statistics and expire after a day, so their clicks are not kept.
    if (req.method === 'GET' && link instanceof Link) {
        recordClick(req, link).catch((error) => console.error("Could not record a click:", error.message));
    }
};

module.exports = { visitLink };
