// Single source of the server SECRET (JWT signing and MFA secret encryption).
// Loads .env first so a SECRET set there is read in local development.
require("dotenv").config();

const OLD_DEFAULT_SECRET = "not_so_secret";
// aes256 requires a 32-byte key (see server/crypto.js)
const KEY_BYTES = 32;

const secret = (process.env.SECRET || "").trim();
const byteLength = Buffer.byteLength(secret, "utf8");

// Refuse to start rather than run with a public or unusable secret.
// Changing SECRET after MFA enrolment makes stored MFA secrets undecryptable (see 2FA secret memory note).
if (!secret) {
    throw new Error("SECRET is not set. Set it in the environment or .env before starting the server.");
}
if (secret === OLD_DEFAULT_SECRET) {
    throw new Error("SECRET is the old public default. Set a private value before starting the server.");
}
if (byteLength !== KEY_BYTES) {
    throw new Error(`SECRET must be ${KEY_BYTES} bytes, but is ${byteLength} bytes.`);
}

module.exports = secret;
