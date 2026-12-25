const fs = require('fs');
const path = require('path');

const SITE_URL = 'https://www.jetztbuchbar.de';
const GIATA_BASE = 'https://giatadrive.com/api/v1';

const COUNTRY_CODES = {
  'Türkei': 'TR', 'Turkey': 'TR', 'Türkiye': 'TR', 'Turkei': 'TR',
  'Griechenland': 'GR', 'Greece': 'GR',
  'Spanien': 'ES', 'Spain': 'ES',
  'Ägypten': 'EG', 'Egypt': 'EG', 'Aegypten': 'EG',
  'Italien': 'IT', 'Italy': 'IT',
  'Kroatien': 'HR', 'Croatia': 'HR',
  'Portugal': 'PT',
  'Vereinigte Arabische Emirate': 'AE', 'United Arab Emirates': 'AE', 'Dubai': 'AE',
  'Malta': 'MT',
  'Zypern': 'CY', 'Cyprus': 'CY',
  'Marokko': 'MA', 'Morocco': 'MA',
  'Tunesien': 'TN', 'Tunisia': 'TN',
  'Bulgarien': 'BG', 'Bulgaria': 'BG',
  'Kap Verde': 'CV', 'Cape Verde': 'CV',
  'Jordanien': 'JO', 'Jordan': 'JO',
  'Malediven': 'MV', 'Maldives': 'MV',
  'Frankreich': 'FR', 'France': 'FR',
  'Deutschland': 'DE', 'Germany': 'DE'
};

function escapeHtml(value) {
  return String(value || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function cleanText(value) {
  return String(value || '').replace(/\s+/g, ' ').trim();
}

function truncate(value, maxLength) {
  const text = cleanText(value);
  if (text.length <= maxLength) return text;
  return text.slice(0, maxLength - 1).trimEnd() + '…';
}

function loadJson(relativePath) {
  try {
    return JSON.parse(fs.readFileSync(path.join(process.cwd(), relativePath), 'utf8'));
  } catch (_) {
    return null;
  }
}

function getIndexHotel(id) {
  const parsed = loadJson('api/giata-search-index.json');
  const hotels = parsed && Array.isArray(parsed.hotels) ? parsed.hotels : (Array.isArray(parsed) ? parsed : []);
  return hotels.find(hotel => String(hotel.giataId) === String(id)) || null;
}

function getGoogleRating(id) {
  const ratings = loadJson('data/google-ratings.json') || {};
  const entry = ratings[String(id)] || {};
  const rating = Number(entry.rating);
  const reviewCount = Number(entry.reviewCount);
  return Number.isFinite(rating) && rating >= 1 && rating <= 5 && Number.isFinite(reviewCount) && reviewCount > 0
    ? { rating, reviewCount: Math.round(reviewCount) }
    : null;
}

function extractRawHotel(raw, id, indexHotel) {
  const names = Array.isArray(raw && raw.names) ? raw.names : [];
  const cityNames = raw && raw.city && Array.isArray(raw.city.names) ? raw.city.names : [];
  const countryNames = raw && raw.country && Array.isArray(raw.country.names) ? raw.country.names : [];

  const name = names.find(item => item && item.isDefault)?.value
    || names[0]?.value
    || indexHotel?.name
    || '';
  const city = cityNames.find(item => item && item.locale === 'de')?.value
    || cityNames[0]?.value
    || indexHotel?.city
    || '';
  const country = countryNames.find(item => item && item.locale === 'de')?.value
    || countryNames[0]?.value
    || indexHotel?.country
    || '';

  const starsValue = Array.isArray(raw && raw.ratings)
    ? (raw.ratings.find(item => item && item.isDefault)?.value || raw.ratings[0]?.value)
    : null;
  const stars = Math.round(Number(starsValue || indexHotel?.stars || 0));

  const heroImage = raw && Array.isArray(raw.images)
    ? (raw.images.find(image => image && image.heroImage) || raw.images[0])
    : null;
  const image = heroImage?.sizes?.['1080']?.href
    || heroImage?.sizes?.['800']?.href
    || heroImage?.sizes?.[800]?.href
    || '';

  const sections = raw?.texts?.de?.sections || raw?.texts?.en?.sections || [];
  const description = sections
    .filter(section => section && cleanText(section.para))
    .map(section => cleanText(section.para))
    .join(' ');

  const geo = raw && Array.isArray(raw.geoCodes) ? raw.geoCodes[0] : null;
  const lat = Number(geo && geo.latitude);
  const lng = Number(geo && geo.longitude);

  const address = raw?.address || raw?.location?.address || raw?.contact?.address || {};
  const postalCode = cleanText(address.postalCode || address.postal_code || raw?.postalCode || raw?.zipCode);
  const streetAddress = cleanText(address.streetAddress || address.street || address.addressLine1 || raw?.streetAddress || raw?.addressLine1);

  const sameAs = [];
  const candidateSources = [raw?.sameAs, raw?.websites, raw?.urls, raw?.socialProfiles, raw?.socialLinks];
  candidateSources.forEach(source => {
    if (Array.isArray(source)) source.forEach(value => {
      if (typeof value === 'object' && value) sameAs.push(value.url || value.href || value.value || '');
      else sameAs.push(value);
    });
  });
  [raw?.website, raw?.websiteUrl, raw?.officialWebsite, raw?.homepage, raw?.url].forEach(value => {
    if (value) sameAs.push(value);
  });

  const google = getGoogleRating(id);
  return {
    id: String(id),
    name: cleanText(name),
    city: cleanText(city),
    country: cleanText(country),
    stars: stars >= 1 && stars <= 5 ? stars : null,
    image: image || '',
    description: truncate(description, 500),
    lat: Number.isFinite(lat) && lat >= -90 && lat <= 90 && !(lat === 0 && lng === 0) ? lat : null,
    lng: Number.isFinite(lng) && lng >= -180 && lng <= 180 && !(lat === 0 && lng === 0) ? lng : null,
    postalCode,
    streetAddress,
    sameAs: [...new Set(sameAs.map(value => cleanText(value)).filter(value => /^https?:\/\//i.test(value)))],
    googleRating: google?.rating || null,
    googleReviews: google?.reviewCount || null
  };
}

async function fetchLiveHotel(id) {
  const apiKey = process.env.GIATA_API_KEY;
  if (!apiKey) return null;

  try {
    const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timeout = controller ? setTimeout(() => controller.abort(), 7000) : null;
    const response = await fetch(`${GIATA_BASE}/properties/${encodeURIComponent(id)}`, {
      headers: { 'Authorization': `Bearer ${apiKey}`, 'Accept': 'application/json' },
      signal: controller ? controller.signal : undefined
    });
    if (timeout) clearTimeout(timeout);
    if (!response.ok) return null;
    return await response.json();
  } catch (_) {
    return null;
  }
}

function replaceTag(html, pattern, replacement) {
  return pattern.test(html) ? html.replace(pattern, replacement) : html;
}

function buildMetaDescription(hotel) {
  if (hotel.description) return truncate(hotel.description, 155);
  const place = [hotel.city, hotel.country].filter(Boolean).join(', ');
  const category = hotel.stars ? `${hotel.stars}-Sterne-Hotel` : 'Hotel';
  if (place) return `${hotel.name} in ${place}: ${category} mit Lage, Ausstattung und aktuellen Angeboten auf JetztBuchbar.de vergleichen.`;
  return `${hotel.name}: Hotel mit Lage, Ausstattung und aktuellen Angeboten auf JetztBuchbar.de vergleichen.`;
}

function buildJsonLd(hotel, canonicalUrl) {
  const schema = {
    '@context': 'https://schema.org',
    '@type': 'Hotel',
    '@id': `${canonicalUrl}#hotel`,
    name: hotel.name,
    url: canonicalUrl
  };

  if (hotel.description) schema.description = hotel.description;
  if (/^https?:\/\//i.test(hotel.image)) schema.image = hotel.image;

  const locality = hotel.city;
  const countryCode = COUNTRY_CODES[hotel.country] || null;
  if (locality || hotel.country || hotel.postalCode || hotel.streetAddress) {
    const address = { '@type': 'PostalAddress' };
    if (locality) address.addressLocality = locality;
    if (countryCode) address.addressCountry = countryCode;
    else if (hotel.country) address.addressCountry = hotel.country;
    if (hotel.postalCode) address.postalCode = hotel.postalCode;
    if (hotel.streetAddress) address.streetAddress = hotel.streetAddress;
    schema.address = address;
  }

  if (hotel.lat != null && hotel.lng != null) {
    schema.geo = { '@type': 'GeoCoordinates', latitude: hotel.lat, longitude: hotel.lng };
  }

  if (hotel.stars) {
    schema.starRating = { '@type': 'Rating', ratingValue: hotel.stars, bestRating: 5 };
  }

  if (hotel.googleRating && hotel.googleReviews) {
    schema.aggregateRating = {
      '@type': 'AggregateRating',
      ratingValue: hotel.googleRating,
      bestRating: 5,
      ratingCount: hotel.googleReviews
    };
  }

  if (hotel.sameAs.length) schema.sameAs = hotel.sameAs;
  return schema;
}

function injectHotelMetadata(html, hotel) {
  const canonicalUrl = `${SITE_URL}/hotel.html?id=${encodeURIComponent(hotel.id)}`;
  const place = hotel.city ? ` (${hotel.city})` : '';
  const title = `${hotel.name}${place} – Bewertung & JB-Score | JetztBuchbar`;
  const description = truncate(buildMetaDescription(hotel), 155);
  const image = /^https?:\/\//i.test(hotel.image)
    ? hotel.image
    : 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=1200&q=80';

  html = replaceTag(html, /<title[^>]*id="page-title"[^>]*>[^<]*<\/title>/i,
    `<title id="page-title">${escapeHtml(title)}</title>`);
  html = replaceTag(html, /<meta\s+name="description"[^>]*id="page-desc"[^>]*>/i,
    `<meta name="description" id="page-desc" content="${escapeHtml(description)}" />`);
  html = replaceTag(html, /<link\s+rel="canonical"[^>]*id="page-canonical"[^>]*>/i,
    `<link rel="canonical" id="page-canonical" href="${escapeHtml(canonicalUrl)}" />`);

  html = replaceTag(html, /<meta\s+property="og:title"[^>]*id="page-og-title"[^>]*>/i,
    `<meta property="og:title" id="page-og-title" content="${escapeHtml(title)}" />`);
  html = replaceTag(html, /<meta\s+property="og:description"[^>]*id="page-og-desc"[^>]*>/i,
    `<meta property="og:description" id="page-og-desc" content="${escapeHtml(description)}" />`);
  html = replaceTag(html, /<meta\s+property="og:url"[^>]*id="page-og-url"[^>]*>/i,
    `<meta property="og:url" id="page-og-url" content="${escapeHtml(canonicalUrl)}" />`);
  html = replaceTag(html, /<meta\s+property="og:image"[^>]*>/i,
    `<meta property="og:image" content="${escapeHtml(image)}" />`);

  html = replaceTag(html, /<meta\s+name="twitter:title"[^>]*id="page-twitter-title"[^>]*>/i,
    `<meta name="twitter:title" id="page-twitter-title" content="${escapeHtml(title)}" />`);
  html = replaceTag(html, /<meta\s+name="twitter:description"[^>]*id="page-twitter-desc"[^>]*>/i,
    `<meta name="twitter:description" id="page-twitter-desc" content="${escapeHtml(description)}" />`);
  html = replaceTag(html, /<meta\s+name="twitter:image"[^>]*>/i,
    `<meta name="twitter:image" content="${escapeHtml(image)}" />`);

  const jsonLd = JSON.stringify(buildJsonLd(hotel, canonicalUrl)).replace(/<\/script/gi, '<\\/script');
  const schemaBlock = `<script type="application/ld+json" id="schema-hotel-ssr">${jsonLd}</script>`;
  if (/</.test(html)) {
    html = html.replace('</head>', `${schemaBlock}\n</head>`);
  }

  return html;
}

module.exports = async function handler(req, res) {
  if (req.method && req.method !== 'GET') {
    res.status(405).json({ error: 'Method Not Allowed' });
    return;
  }

  const id = String(req.query?.id || '').trim();
  if (!/^\d+$/.test(id)) {
    res.setHeader('Location', '/');
    res.status(302).end();
    return;
  }

  if (String(req.query?.slug || '').trim()) {
    res.setHeader('Location', `${SITE_URL}/hotel.html?id=${encodeURIComponent(id)}`);
    res.status(308).end();
    return;
  }

  let rawHotel = await fetchLiveHotel(id);
  const indexHotel = getIndexHotel(id);
  if (!rawHotel && !indexHotel) {
    res.setHeader('Location', '/');
    res.status(302).end();
    return;
  }

  const hotel = extractRawHotel(rawHotel || {}, id, indexHotel);
  if (!hotel.name) {
    res.setHeader('Location', '/');
    res.status(302).end();
    return;
  }

  let html;
  try {
    html = fs.readFileSync(path.join(process.cwd(), 'hotel-template.html'), 'utf8');
  } catch (_) {
    res.status(404).send('Hotel page template not found');
    return;
  }

  html = injectHotelMetadata(html, hotel);
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Cache-Control', 'public, s-maxage=86400, stale-while-revalidate=604800');
  res.status(200).send(html);
};

module.exports._test = { extractRawHotel, injectHotelMetadata, buildJsonLd, buildMetaDescription };
