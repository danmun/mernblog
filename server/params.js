const mongoose = require('mongoose');

/**
 * Helpers for reading query-string parameters that are used in Mongo filters.
 *
 * Express's default query parser turns `?slug[$ne]=x` into an object, so a controller
 * that passes `req.query.slug` straight into a filter lets the client inject operators.
 * These helpers return the value only when it is a plain string (and, for IDs, a valid
 * ObjectId), and null otherwise. Callers should respond with 400 when they get null.
 */

/**
 * @param value raw value from req.query / req.params
 * @returns {string|null} the value if it is a string, otherwise null
 */
const stringParam = (value) => (typeof value === 'string' ? value : null);

/**
 * @param value raw value from req.query / req.params
 * @returns {string|null} the value if it is a string holding a valid ObjectId, otherwise null
 */
const objectIdParam = (value) =>
    typeof value === 'string' && mongoose.Types.ObjectId.isValid(value) ? value : null;

module.exports = {
    stringParam: stringParam,
    objectIdParam: objectIdParam
};
