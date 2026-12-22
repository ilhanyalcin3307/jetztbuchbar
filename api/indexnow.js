const fs = require('fs');
const path = require('path');

const HOST = 'www.jetztbuchbar.de';

function loadLocalIndexNowKey() {
  try {
    const envPath = path.join(process.cwd(), '.env.local');
    const lines = fs.readFileSync(envPath, 'utf8').split(/\r?\n/);
    for (const line of lines) {
      const match = line.match(/^INDEXNOW_API_KEY=(.*)$/);
      if (match) return match[1].trim().replace(/^['"]|['"]$/g, '');
    }
  } catch (_) {}
  return '';
}

function isValidUrl(value) {
  try {
    const url = new URL(String(value));
    return url.protocol === 'https:' && url.hostname === HOST;
  } catch (_) {
    return false;
  }
}

module.exports = async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Access-Control-Allow-Origin', 'https://' + HOST);
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    res.status(204).end();
    return;
  }

  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method Not Allowed' });
    return;
  }

  const key = String(process.env.INDEXNOW_API_KEY || loadLocalIndexNowKey()).trim();
  if (!key) {
    res.status(500).json({ error: 'IndexNow API key is not configured' });
    return;
  }

  let body = req.body;
  if (typeof body === 'string') {
    try {
      body = JSON.parse(body);
    } catch (_) {
      body = null;
    }
  }

  if (!body) {
    res.status(400).json({ error: 'JSON body required' });
    return;
  }

  const rawUrls = Array.isArray(body.urlList)
    ? body.urlList
    : (typeof body.url === 'string' ? [body.url] : []);

  const urls = [...new Set(rawUrls
    .map(value => String(value).trim())
    .filter(isValidUrl))]
    .slice(0, 10000);

  if (!urls.length) {
    res.status(400).json({ error: 'At least one valid https://' + HOST + ' URL required' });
    return;
  }

  if (body.dryRun === true) {
    res.status(200).json({
      dryRun: true,
      host: HOST,
      keyLocation: 'https://' + HOST + '/' + key + '.txt',
      urlCount: urls.length,
      urls
    });
    return;
  }

  const payload = {
    host: HOST,
    key,
    keyLocation: 'https://' + HOST + '/' + key + '.txt',
    urlList: urls
  };

  try {
    const response = await fetch('https://api.indexnow.org/indexnow', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json; charset=utf-8' },
      body: JSON.stringify(payload)
    });

    const responseText = await response.text().catch(() => '');
    res.status(response.status).json({
      submitted: response.ok,
      status: response.status,
      host: HOST,
      urlCount: urls.length,
      response: responseText || null
    });
  } catch (error) {
    res.status(502).json({ error: 'IndexNow request failed', detail: error.message });
  }
};
