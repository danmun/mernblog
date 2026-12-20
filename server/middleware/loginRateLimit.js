const STRINGS = require('../../locale/en').STRINGS;

// At most this many failed login attempts per username within each window.
const MAX_FAILED_ATTEMPTS = 10;
const WINDOW_MS = 60 * 60 * 1000;
const PRUNE_INTERVAL_MS = 60 * 1000;

// username (trimmed, lowercased) -> { count, resetAt }
// In memory: resets on restart and is not shared between dynos.
const attempts = new Map();
let lastPrune = 0;

const pruneExpired = (now) => {
    if (now - lastPrune < PRUNE_INTERVAL_MS) return;
    lastPrune = now;
    for (const [key, entry] of attempts) {
        if (entry.resetAt <= now) attempts.delete(key);
    }
};

/**
 * Limit failed login attempts per username (not per IP, so one global budget can't lock everyone out).
 * Each attempt reserves a slot while it is in progress. The slot is released when the response is
 * anything other than 401, so only failed attempts (wrong password or wrong 2FA code) stay counted.
 * Must run before auth.process2fa and user.login.
 */
const loginRateLimit = (req, res, next) => {
    const username = req.body && req.body.username;
    // A non-string (e.g. an object such as {"$ne": ""}) could match a different account
    // on every request and avoid the per-username limit, so reject it.
    if (typeof username !== 'string') {
        res.status(400).json({message: STRINGS.LOGIN_FAILURE});
        return;
    }

    const key = username.trim().toLowerCase();
    const now = Date.now();
    pruneExpired(now);

    let entry = attempts.get(key);
    if (!entry || entry.resetAt <= now) {
        entry = {count: 0, resetAt: now + WINDOW_MS};
        attempts.set(key, entry);
    }

    if (entry.count >= MAX_FAILED_ATTEMPTS) {
        res.set('Retry-After', String(Math.ceil((entry.resetAt - now) / 1000)));
        res.status(429).json({message: STRINGS.LOGIN_RATE_LIMITED});
        return;
    }

    entry.count++;
    let reserved = true;
    res.on('finish', () => {
        if (reserved && res.statusCode !== 401) {
            entry.count = Math.max(0, entry.count - 1);
        }
        reserved = false;
    });
    next();
};

module.exports = loginRateLimit;
module.exports.MAX_FAILED_ATTEMPTS = MAX_FAILED_ATTEMPTS;
module.exports.WINDOW_MS = WINDOW_MS;
