const bcrypt = require('bcrypt');

const SALT_ROUNDS = 10;
const PASSWORD_RULE = "Password must be valid (Minimum eight characters, at least one uppercase letter, one lowercase letter and one number)";

const isValidPassword = (password) =>
    typeof password === "string"
    && password.length >= 8
    && /[a-z]/.test(password)
    && /[A-Z]/.test(password)
    && /\d/.test(password);

const hashPassword = (password) => bcrypt.hash(password, SALT_ROUNDS);

const comparePassword = (password, hashedPassword) => bcrypt.compare(password, hashedPassword);

// Takes as long as a real comparison, so that the response time does not tell
// whether an account exists.
const dummyHash = bcrypt.hashSync("no account has this password", SALT_ROUNDS);
const compareWithNoAccount = async (password) => {
    await bcrypt.compare(password, dummyHash);
    return false;
};

module.exports = {
    PASSWORD_RULE,
    isValidPassword,
    hashPassword,
    comparePassword,
    compareWithNoAccount,
}
