const crypto = require('crypto');
const AnonymousLink = require('../models/AnonymousLink');
const { IS_PRODUCTION } = require('../configs');
const { HttpError } = require('../utils/httpError');
const { createWithUniqueCode } = require('../utils/urlUtils');
const { parseLongUrl } = require('../utils/validation');
const { DAY } = require('../utils/quota');

const SESSION_COOKIE = 'session';
const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

const getSession = (req) => {
    const session = req.cookies[SESSION_COOKIE];
    return typeof session === 'string' && UUID.test(session) ? session : null;
};

// MongoDB removes expired links about once a minute, so filter by date as well.
const findSessionLinks = (session) =>
    AnonymousLink.find({ session, createdAt: { $gt: new Date(Date.now() - DAY) } });

const createAnonymousLink = async (req, res) => {
    const long_url = parseLongUrl(req.body.long_url);

    let session = getSession(req);
    if (session && (await findSessionLinks(session)).length > 0) {
        throw new HttpError(429, "You can only create 1 anonymous link per session, create an account to upgrade", "DAILY_LIMIT_REACHED");
    }
    session = session || crypto.randomUUID();

    const link = await createWithUniqueCode(AnonymousLink, { long_url, session });

    // The site and the API are on sibling subdomains, which count as the same site.
    res.cookie(SESSION_COOKIE, session, {
        maxAge: DAY,
        httpOnly: true,
        sameSite: 'lax',
        secure: IS_PRODUCTION,
    });
    return res.status(201).json({ type: "success", message: "Link created successfully", link: link.toPublic() });
};

const getAnonymousLinks = async (req, res) => {
    const session = getSession(req);
    const links = session ? await findSessionLinks(session) : [];
    return res.status(200).json({ type: "success", links: links.map((link) => link.toPublic()) });
};

module.exports = {
    createAnonymousLink,
    getAnonymousLinks,
};
