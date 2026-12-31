const QRCode = require('qrcode');
const Link = require('../models/Link');
const { PUBLIC_URL } = require('../configs');
const { HttpError } = require('../utils/httpError');
const { createWithUniqueCode, isCode } = require('../utils/urlUtils');
const { parseLongUrl, parseTitle, parsePositiveInt, escapeRegex } = require('../utils/validation');
const { getDailyLimit, reserveCreation, cancelCreation } = require('../utils/quota');
const { deleteLinks } = require('../utils/deleteLinks');

const DEFAULT_PAGE_SIZE = 10;
const MAX_PAGE_SIZE = 100;
const MAX_BULK_DELETE = 100;

// Finds one of the caller's links. Somebody else's link is "not found" too.
const findOwnLink = async (req) => {
    const { id } = req.params;
    const link = isCode(id) && await Link.findOne({ short_url: id, user: req.user._id });
    if (!link) {
        throw new HttpError(404, "Link not found");
    }
    return link;
};

const createLink = async (req, res) => {
    const title = parseTitle(req.body.title);
    const long_url = parseLongUrl(req.body.long_url);

    const isLimited = getDailyLimit(req.user) !== null;
    const reservation = isLimited ? await reserveCreation(req.user) : null;
    if (isLimited && !reservation) {
        throw new HttpError(429, "You can only create 5 links per day, Upgrade to premium to unlock unlimited links!", "DAILY_LIMIT_REACHED");
    }

    let link;
    try {
        link = await createWithUniqueCode(Link, { title, long_url, user: req.user._id });
    } catch (error) {
        if (reservation) await cancelCreation(req.user, reservation);
        throw error;
    }
    return res.status(201).json({ type: "success", message: "Link created successfully", link });
};

const getLinks = async (req, res) => {
    const { search = "" } = req.query;
    if (typeof search !== "string") {
        throw new HttpError(400, "Search must be a text");
    }
    const limit = Math.min(parsePositiveInt(req.query.limit, DEFAULT_PAGE_SIZE), MAX_PAGE_SIZE);

    const filter = { user: req.user._id };
    if (search.trim()) {
        filter.title = { $regex: escapeRegex(search.trim()), $options: "i" };
    }

    const totalLinks = await Link.countDocuments(filter);
    const totalPages = Math.max(1, Math.ceil(totalLinks / limit));
    const currentPage = Math.min(parsePositiveInt(req.query.page, 1), totalPages);
    const links = await Link.find(filter)
        .sort({ createdAt: -1, _id: -1 })
        .skip((currentPage - 1) * limit)
        .limit(limit);

    return res.status(200).json({ type: "success", links, currentPage, totalPages, totalLinks });
};

const getLink = async (req, res) => {
    const link = await findOwnLink(req);
    return res.status(200).json({ type: "success", link });
};

const updateLink = async (req, res) => {
    const link = await findOwnLink(req);
    link.title = parseTitle(req.body.title);
    link.long_url = parseLongUrl(req.body.long_url);
    await link.save();
    return res.status(200).json({ type: "success", message: "Link updated successfully", link });
};

const deleteLink = async (req, res) => {
    const link = await findOwnLink(req);
    await deleteLinks({ _id: link._id });
    return res.status(200).json({ type: "success", message: "Link deleted successfully" });
};

const bulkDeleteLinks = async (req, res) => {
    const { ids } = req.body;
    if (!Array.isArray(ids) || ids.length < 1 || ids.length > MAX_BULK_DELETE || !ids.every((id) => typeof id === "string")) {
        throw new HttpError(400, `ids must be a list of 1 to ${MAX_BULK_DELETE} short urls`);
    }
    const deleted = await deleteLinks({ short_url: { $in: ids }, user: req.user._id });
    return res.status(200).json({ type: "success", message: "Links deleted successfully", deleted });
};

const generateQRCode = async (req, res) => {
    const link = await findOwnLink(req);
    const baseUrl = PUBLIC_URL || `${req.protocol}://${req.get("host")}`;
    const qrCode = await QRCode.toDataURL(`${baseUrl}/${link.short_url}`);
    return res.status(200).json({ type: "success", qrCode });
};

module.exports = {
    createLink,
    getLinks,
    getLink,
    updateLink,
    deleteLink,
    bulkDeleteLinks,
    generateQRCode,
};
