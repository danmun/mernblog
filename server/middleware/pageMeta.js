const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');
const Post = require('../../models/PostSchema').Post;
const Album = require('../../models/AlbumSchema');

/**
 * Injects per-page <title>, description, canonical URL, Open Graph and Twitter card tags
 * into the SPA's index.html before it is sent. Crawlers that don't run JavaScript and
 * link-preview bots only see these server-rendered tags.
 */

const INDEX_PATH = path.join(__dirname, '..', '..', 'client', 'build', 'index.html');
const SITE_NAME = 'wanderingdnm blog';
const DEFAULT_DESCRIPTION = 'Writings about life in Japan, software projects and anything else that comes to mind.';
const DESCRIPTION_MAX_LENGTH = 160;
const DEFAULT_IMAGE_PATH = '/logo512.png';

// Tags that this module owns. They are stripped from the template and re-added per page,
// so the defaults in client/public/index.html are never duplicated.
const MANAGED_TAG_PATTERNS = [
    /<title>[\s\S]*?<\/title>\s*/gi,
    /<meta\s+name="description"[^>]*>\s*/gi,
    /<link\s+rel="canonical"[^>]*>\s*/gi,
    /<meta\s+(?:property|name)="(?:og|twitter):[^"]*"[^>]*>\s*/gi,
];

const escapeHtml = (value) => String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

/**
 * Collapse whitespace and cut to `max` characters, preferring a word boundary.
 */
const truncate = (text, max) => {
    const clean = String(text || '').replace(/\s+/g, ' ').trim();
    if (clean.length <= max) return clean;
    const cut = clean.slice(0, max - 1);
    const lastSpace = cut.lastIndexOf(' ');
    const base = lastSpace > max * 0.6 ? cut.slice(0, lastSpace) : cut;
    return base.trimEnd() + '…';
};

/**
 * Turn an image reference into an absolute URL that crawlers can fetch.
 * Relative names like "photo.jpg" are not resolvable reliably, so they are skipped.
 */
const toAbsoluteUrl = (src, origin) => {
    if (!src) return null;
    if (/^https?:\/\//i.test(src)) return src;
    if (src.startsWith('//')) return 'https:' + src;
    if (src.startsWith('/')) return origin + src;
    return null;
};

const firstImageInHtml = (html, origin) => {
    const match = /<img[^>]+src=["']([^"']+)["']/i.exec(html || '');
    if (!match) return null;
    // html stores attribute values with entities, e.g. &amp; in query strings
    return toAbsoluteUrl(match[1].replace(/&amp;/g, '&'), origin);
};

/**
 * Origin of the request as seen by the browser/crawler (Heroku terminates TLS upstream).
 */
const getOrigin = (req) => {
    const proto = (req.get('x-forwarded-proto') || req.protocol).split(',')[0].trim();
    return `${proto}://${req.get('host')}`;
};

const defaultMeta = (req, origin) => ({
    type: 'website',
    title: SITE_NAME,
    description: DEFAULT_DESCRIPTION,
    url: origin + req.path,
    image: origin + DEFAULT_IMAGE_PATH,
});

// Only published posts are public (same rule as the post controller for anonymous users).
const postMeta = async (req, origin) => {
    const post = await Post.findOne({ slug: req.params.slug, publishedAt: { $ne: null } });
    if (!post) return null;
    return {
        type: 'article',
        title: `${post.title} | ${SITE_NAME}`,
        description: truncate(post.plaintext, DESCRIPTION_MAX_LENGTH) || DEFAULT_DESCRIPTION,
        url: `${origin}/post/${encodeURIComponent(post.slug)}`,
        image: firstImageInHtml(post.html, origin),
    };
};

// Only visible albums are public (same rule as the album controller for anonymous users).
const albumMeta = async (req, origin) => {
    const { albumId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(albumId)) return null;
    const album = await Album.findOne({ _id: albumId, hidden: false });
    if (!album) return null;
    return {
        type: 'website',
        title: `${album.title} | ${SITE_NAME}`,
        description: truncate(album.description, DESCRIPTION_MAX_LENGTH) || `Photo album from ${SITE_NAME}.`,
        url: `${origin}/gallery/album/${album._id}`,
        image: toAbsoluteUrl(album.thumb, origin),
    };
};

const buildHeadTags = (meta) => {
    const title = escapeHtml(meta.title);
    const description = escapeHtml(meta.description);
    const url = escapeHtml(meta.url);
    const image = meta.image ? escapeHtml(meta.image) : null;

    const tags = [
        `<title>${title}</title>`,
        `<meta name="description" content="${description}" />`,
        `<link rel="canonical" href="${url}" />`,
        `<meta property="og:type" content="${meta.type}" />`,
        `<meta property="og:site_name" content="${escapeHtml(SITE_NAME)}" />`,
        `<meta property="og:title" content="${title}" />`,
        `<meta property="og:description" content="${description}" />`,
        `<meta property="og:url" content="${url}" />`,
    ];
    if (image) tags.push(`<meta property="og:image" content="${image}" />`);

    tags.push(`<meta name="twitter:card" content="${image ? 'summary_large_image' : 'summary'}" />`);
    tags.push(`<meta name="twitter:title" content="${title}" />`);
    tags.push(`<meta name="twitter:description" content="${description}" />`);
    if (image) tags.push(`<meta name="twitter:image" content="${image}" />`);

    return tags.join('\n    ');
};

const injectHead = (template, meta) => {
    let html = template;
    MANAGED_TAG_PATTERNS.forEach((pattern) => {
        html = html.replace(pattern, '');
    });
    return html.replace(/<\/head>/i, `    ${buildHeadTags(meta)}\n  </head>`);
};

/**
 * Express handler. `resolveMeta(req, origin)` returns the page's meta, or null when the
 * record is missing or not public, in which case the page is served with the defaults.
 * Lookup errors also fall back to defaults so a DB problem never breaks the SPA.
 */
const serveWithMeta = (resolveMeta) => async (req, res, next) => {
    const origin = getOrigin(req);
    let meta = null;
    try {
        meta = await resolveMeta(req, origin);
    } catch (err) {
        console.log(err);
    }
    try {
        const template = await fs.promises.readFile(INDEX_PATH, 'utf8');
        res.type('html').send(injectHead(template, meta || defaultMeta(req, origin)));
    } catch (err) {
        next(err);
    }
};

module.exports = {
    serveWithMeta,
    postMeta,
    albumMeta,
    defaultMeta,
    getOrigin,
    // exported for testing
    buildHeadTags,
    injectHead,
    truncate,
    toAbsoluteUrl,
    firstImageInHtml,
};
