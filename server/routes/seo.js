const express = require('express');
const Post = require('../../models/PostSchema').Post;
const Album = require('../../models/AlbumSchema');
const { getOrigin } = require('../middleware/pageMeta');

/**
 * robots.txt and sitemap.xml for search engines.
 * Only public content is listed: published posts (same rule as the post controller for
 * anonymous users) and visible albums (same rule as the album controller).
 */

const router = express.Router();

const CACHE_CONTROL = 'public, max-age=3600';

const escapeXml = (value) => String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');

const toW3cDate = (date) => new Date(date).toISOString().slice(0, 10);

const urlEntry = (loc, lastmod) => {
    const lastmodTag = lastmod ? `\n    <lastmod>${toW3cDate(lastmod)}</lastmod>` : '';
    return `  <url>\n    <loc>${escapeXml(loc)}</loc>${lastmodTag}\n  </url>`;
};

const robotsTxt = (origin) => [
    'User-agent: *',
    'Disallow: /api/',
    'Disallow: /login',
    '',
    `Sitemap: ${origin}/sitemap.xml`,
    '',
].join('\n');

const buildSitemap = async (origin) => {
    const [posts, albums] = await Promise.all([
        Post.find({ publishedAt: { $ne: null }, slug: { $nin: [null, ''] } })
            .select('slug publishedAt editedOn')
            .lean(),
        Album.find({ hidden: false }).select('_id createdOn').lean(),
    ]);

    const entries = [
        urlEntry(`${origin}/`),
        ...posts.map((post) => urlEntry(
            `${origin}/post/${encodeURIComponent(post.slug)}`,
            post.editedOn || post.publishedAt,
        )),
        ...albums.map((album) => urlEntry(
            `${origin}/gallery/album/${album._id}`,
            album.createdOn,
        )),
    ];

    return [
        '<?xml version="1.0" encoding="UTF-8"?>',
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
        ...entries,
        '</urlset>',
        '',
    ].join('\n');
};

router.get('/robots.txt', (req, res) => {
    res.set('Cache-Control', CACHE_CONTROL);
    res.type('text/plain').send(robotsTxt(getOrigin(req)));
});

router.get('/sitemap.xml', async (req, res, next) => {
    try {
        const xml = await buildSitemap(getOrigin(req));
        res.set('Cache-Control', CACHE_CONTROL);
        res.type('application/xml').send(xml);
    } catch (err) {
        next(err);
    }
});

module.exports = router;
