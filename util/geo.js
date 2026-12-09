// IP → location lookup used for newsletter / contact-form records.
//
// On Vercel we read the location headers Vercel adds to every request
// (x-vercel-ip-country, x-vercel-ip-country-region, x-vercel-ip-city). That way
// the 150MB geoip-lite database is not bundled into the Vercel function, which
// would push it close to Vercel's 250MB size limit.
// Everywhere else (local dev, Render) geoip-lite is used as before.

let geoipLite = null;
function loadGeoipLite() {
    if (!geoipLite) {
        // Loaded through a runtime value on purpose so Vercel's bundler can't
        // see it and won't include geoip-lite in the Vercel function.
        const moduleName = process.env.GEOIP_MODULE || 'geoip-lite';
        geoipLite = require(moduleName);
    }
    return geoipLite;
}

function decode(value) {
    if (!value) return null;
    try { return decodeURIComponent(value); } catch (e) { return value; }
}

/**
 * @param {import('express').Request} req
 * @param {string} ip
 * @returns {{country: string|null, region: string|null, city: string|null, org: string|null} | null}
 */
function lookup(req, ip) {
    if (process.env.VERCEL) {
        const country = req.get('x-vercel-ip-country');
        if (!country) return null;
        return {
            country,
            region: decode(req.get('x-vercel-ip-country-region')),
            city: decode(req.get('x-vercel-ip-city')),
            org: null,
        };
    }
    try {
        return loadGeoipLite().lookup(ip);
    } catch (err) {
        console.error('geoip lookup failed:', err.message);
        return null;
    }
}

module.exports = { lookup };
