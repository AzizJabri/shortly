const crypto = require('crypto');
const Link = require('../models/Link');
const AnonymousLink = require('../models/AnonymousLink');

const CODE_LENGTH = 6;
const CHARACTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
const MAX_ATTEMPTS = 10;
const DUPLICATE_KEY = 11000;

const generateCode = () => {
    let code = '';
    for (let i = 0; i < CODE_LENGTH; i++) {
        code += CHARACTERS[crypto.randomInt(CHARACTERS.length)];
    }
    return code;
}

const isCode = (value) => typeof value === 'string' && /^[A-Za-z0-9]{6}$/.test(value);

// Saves a Link or an AnonymousLink under a code that neither collection uses.
const createWithUniqueCode = async (Model, data, nextCode = generateCode) => {
    const OtherModel = Model === Link ? AnonymousLink : Link;

    for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
        const short_url = nextCode();
        if (await OtherModel.exists({ short_url })) continue;

        let created;
        try {
            // The unique index settles races inside one collection.
            created = await Model.create({ ...data, short_url });
        } catch (error) {
            if (error.code === DUPLICATE_KEY) continue;
            throw error;
        }

        // No index covers both collections, so look again now that our link is visible:
        // of two simultaneous requests, at least one sees the other and gives way.
        if (!await OtherModel.exists({ short_url })) return created;
        await Model.deleteOne({ _id: created._id });
    }

    throw new Error(`No free short code found after ${MAX_ATTEMPTS} attempts`);
}

module.exports = {
    generateCode,
    isCode,
    createWithUniqueCode,
}
