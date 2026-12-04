import http from 'node:http';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { getExchangeRates } from './providers/fx.mjs';
import { buildDirectMerchantLinks, COUNTRIES, MERCHANTS } from './providers/merchants.mjs';
import { resolveDirectOfferUrl, searchOffers } from './providers/serpapi.mjs';
import { searchSerperOffers } from './providers/serper.mjs';
import { searchEbayOffers } from './providers/ebay.mjs';
import { searchAliExpressOffers } from './providers/aliexpress.mjs';
import { analyzeWithAi } from './providers/aiAssistant.mjs';
import { getApiQuotas, invalidateQuotaCache, recordApiCall } from './providers/quotas.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const DIST_DIR = path.join(ROOT_DIR, 'dist');

// Chargement simple de .env si présent
function loadEnvFile() {
  const envPath = path.join(ROOT_DIR, '.env');
  if (!fs.existsSync(envPath)) return;
  const lines = fs.readFileSync(envPath, 'utf8').split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eq = trimmed.indexOf('=');
    if (eq === -1) continue;
    const key = trimmed.slice(0, eq).trim();
    const val = trimmed.slice(eq + 1).trim().replace(/^['"]|['"]$/g, '');
    if (key && !process.env[key]) {
      process.env[key] = val;
    }
  }
}

loadEnvFile();

const PORT = Number(process.env.PORT || 3005);

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
};

function sendJson(res, status, data) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, x-serpapi-key, x-gemini-key, x-openai-key',
  });
  res.end(JSON.stringify(data));
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk;
      if (raw.length > 10 * 1024 * 1024) {
        reject(new Error('Image ou requête trop volumineuse (max 10 Mo).'));
      }
    });
    req.on('end', () => {
      try {
        resolve(raw ? JSON.parse(raw) : {});
      } catch (err) {
        reject(err);
      }
    });
    req.on('error', reject);
  });
}

function serveStaticFile(res, filePath) {
  const ext = path.extname(filePath).toLowerCase();
  fs.readFile(filePath, (err, content) => {
    if (err) {
      res.writeHead(404);
      res.end('Not Found');
      return;
    }
    res.writeHead(200, {
      'Content-Type': MIME_TYPES[ext] || 'application/octet-stream',
    });
    res.end(content);
  });
}

const server = http.createServer(async (req, res) => {
  if (req.method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, x-serpapi-key, x-gemini-key, x-openai-key',
    });
    res.end();
    return;
  }

  const url = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);

  if (req.method === 'GET' && url.pathname === '/api/quotas') {
    const serpapiKey = String(req.headers['x-serpapi-key'] || '').trim() || process.env.SERPAPI_KEY || '';
    const serperKey = String(req.headers['x-serper-key'] || '').trim() || process.env.SERPER_API_KEY || '';
    const geminiKey = String(req.headers['x-gemini-key'] || '').trim() || process.env.GEMINI_API_KEY || '';
    const quotas = await getApiQuotas({
      serpapiKey,
      serperKey,
      ebayConfigured: Boolean(process.env.EBAY_CLIENT_ID && process.env.EBAY_CLIENT_SECRET),
      geminiConfigured: Boolean(geminiKey),
      aliexpressConfigured: Boolean(process.env.ALIEXPRESS_APP_KEY && process.env.ALIEXPRESS_APP_SECRET),
    });
    sendJson(res, 200, quotas);
    return;
  }

  if (req.method === 'GET' && url.pathname === '/api/health') {
    const fx = await getExchangeRates();
    sendJson(res, 200, {
      ok: true,
      serpapiConfigured: Boolean(process.env.SERPAPI_KEY),
      serperConfigured: Boolean(process.env.SERPER_API_KEY),
      ebayConfigured: Boolean(process.env.EBAY_CLIENT_ID && process.env.EBAY_CLIENT_SECRET),
      aliexpressConfigured: Boolean(process.env.ALIEXPRESS_APP_KEY && process.env.ALIEXPRESS_APP_SECRET),
      aiVisionConfigured: Boolean(process.env.GEMINI_API_KEY || process.env.OPENAI_API_KEY),
      fx,
      countries: COUNTRIES.map((c) => c.code),
      merchantsCount: MERCHANTS.length,
    });
    return;
  }

  if (url.pathname === '/api/ebay/deletion') {
    if (req.method === 'GET') {
      const challengeCode = url.searchParams.get('challenge_code') || '';
      const verificationToken =
        process.env.EBAY_VERIFICATION_TOKEN || 'lm_marquet_ebay_verify_token_2026_ch';
      const proto = String(req.headers['x-forwarded-proto'] || 'https').split(',')[0].trim();
      const host = String(req.headers['x-forwarded-host'] || req.headers.host || 'localhost:3005');
      const endpoint = process.env.EBAY_DELETION_ENDPOINT || `${proto}://${host}/api/ebay/deletion`;
      const hash = crypto
        .createHash('sha256')
        .update(`${challengeCode}${verificationToken}${endpoint}`)
        .digest('hex');
      sendJson(res, 200, { challengeResponse: hash });
      return;
    }
    if (req.method === 'POST') {
      sendJson(res, 200, { ok: true });
      return;
    }
  }

  if (req.method === 'POST' && url.pathname === '/api/ai/analyze') {
    try {
      const body = await readJsonBody(req);
      const geminiKey =
        String(req.headers['x-gemini-key'] || '').trim() || process.env.GEMINI_API_KEY || '';
      const openaiKey =
        String(req.headers['x-openai-key'] || '').trim() || process.env.OPENAI_API_KEY || '';

      if (geminiKey) recordApiCall('gemini', 1);
      const analysis = await analyzeWithAi({
        text: body.text || '',
        ocrText: body.ocrText || '',
        barcode: body.barcode || '',
        imageDataUrl: body.imageDataUrl || '',
        geminiKey,
        openaiKey,
      });
      sendJson(res, 200, analysis);
    } catch (err) {
      sendJson(res, 500, {
        error: err instanceof Error ? err.message : 'Erreur analyse IA.',
      });
    }
    return;
  }

  if (req.method === 'GET' && url.pathname === '/api/rates') {
    const fx = await getExchangeRates();
    sendJson(res, 200, fx);
    return;
  }

  if (req.method === 'GET' && url.pathname === '/api/merchants') {
    const query = url.searchParams.get('q') || '';
    const countryParam = url.searchParams.get('countries') || '';
    const countries = countryParam
      ? countryParam.split(',').map((s) => s.trim().toUpperCase()).filter(Boolean)
      : [];
    sendJson(res, 200, {
      countries: COUNTRIES,
      merchants: buildDirectMerchantLinks(query, countries),
    });
    return;
  }

  if (req.method === 'GET' && url.pathname === '/api/go') {
    const token = url.searchParams.get('token') || '';
    const merchant = url.searchParams.get('merchant') || '';
    const title = url.searchParams.get('title') || '';
    const country = url.searchParams.get('country') || 'CH';
    const apiKey = process.env.SERPAPI_KEY || '';
    const serperKey = process.env.SERPER_API_KEY || '';

    const targetUrl = await resolveDirectOfferUrl({
      token,
      merchant,
      title,
      country,
      apiKey,
      serperKey,
    });
    res.writeHead(302, { Location: targetUrl });
    res.end();
    return;
  }

  if (req.method === 'POST' && url.pathname === '/api/resolve-offer') {
    try {
      const body = await readJsonBody(req);
      const apiKey =
        String(req.headers['x-serpapi-key'] || '').trim() || process.env.SERPAPI_KEY || '';
      const serperKey =
        String(req.headers['x-serper-key'] || '').trim() || process.env.SERPER_API_KEY || '';
      const targetUrl = await resolveDirectOfferUrl({
        token: body.token || '',
        merchant: body.merchant || '',
        title: body.title || '',
        country: body.country || 'CH',
        apiKey,
        serperKey,
      });
      sendJson(res, 200, { url: targetUrl });
    } catch {
      sendJson(res, 500, { error: 'Impossible de résoudre le lien marchand.' });
    }
    return;
  }

  if (req.method === 'GET' && url.pathname === '/api/search') {
    const query = (url.searchParams.get('q') || '').trim();
    if (!query) {
      sendJson(res, 400, { error: 'Veuillez saisir un mot-clé de recherche.' });
      return;
    }

    const countryParam = url.searchParams.get('countries') || 'CH,FR,DE,IT,AT';
    const countries = countryParam
      .split(',')
      .map((s) => s.trim().toUpperCase())
      .filter(Boolean);
    const promoOnly = url.searchParams.get('promoOnly') === '1';
    const sort = url.searchParams.get('sort') || 'total_asc';
    const headerKey = String(req.headers['x-serpapi-key'] || '').trim();
    const apiKey = headerKey || process.env.SERPAPI_KEY || '';
    const serperHeaderKey = String(req.headers['x-serper-key'] || '').trim();
    const serperKey = serperHeaderKey || process.env.SERPER_API_KEY || '';

    try {
      const fx = await getExchangeRates();
      const [serpRes, ebayRes, aliRes] = await Promise.all([
        apiKey || !serperKey
          ? searchOffers({
              query,
              countries,
              apiKey,
              rates: fx,
            })
          : Promise.resolve({ mode: 'demo', offers: [], errors: [] }),
        searchEbayOffers({
          query,
          countries,
          clientId: process.env.EBAY_CLIENT_ID || '',
          clientSecret: process.env.EBAY_CLIENT_SECRET || '',
          rates: fx,
        }),
        searchAliExpressOffers({
          query,
          appKey: process.env.ALIEXPRESS_APP_KEY || '',
          appSecret: process.env.ALIEXPRESS_APP_SECRET || '',
          rates: fx,
        }),
      ]);

      if (apiKey) recordApiCall('serpapi', countries.length);
      if (process.env.EBAY_CLIENT_ID && process.env.EBAY_CLIENT_SECRET) {
        recordApiCall('ebay', countries.length);
      }
      if (process.env.ALIEXPRESS_APP_KEY && process.env.ALIEXPRESS_APP_SECRET) {
        recordApiCall('aliexpress', 1);
      }

      let serperRes = { enabled: false, offers: [], errors: [] };
      const serpFailedOrEmpty = serpRes.mode !== 'live' || serpRes.offers.length === 0;
      if (serperKey && serpFailedOrEmpty) {
        recordApiCall('serper', countries.length);
        serperRes = await searchSerperOffers({
          query,
          countries,
          apiKey: serperKey,
          rates: fx,
        });
      }
      invalidateQuotaCache();

      const hasAnyLiveSource =
        serpRes.mode === 'live' || serperRes.enabled || ebayRes.enabled || aliRes.enabled;
      const liveCombined = [
        ...(serpRes.mode === 'live' ? serpRes.offers : []),
        ...serperRes.offers,
        ...ebayRes.offers,
        ...aliRes.offers,
      ];
      let offers = hasAnyLiveSource ? liveCombined : serpRes.offers;
      const errors = [
        ...(serperRes.offers.length > 0 ? [] : serpRes.errors),
        ...serperRes.errors,
        ...ebayRes.errors,
        ...aliRes.errors,
      ];

      // Déduplique les annonces identiques multi-pays (même itemId eBay ou même marchand + titre + prix)
      const dedupedMap = new Map();
      for (const offer of offers) {
        const ebayItemMatch = String(offer.id || '').match(/^ebay-[A-Z]{2}-(.+)$/);
        const normTitle = String(offer.title || '')
          .toLowerCase()
          .replace(/\s+/g, ' ')
          .trim()
          .slice(0, 72);
        const normMerchant = String(offer.merchant || '')
          .replace(/\s*\([A-Z]{2}\)\s*$/, '')
          .toLowerCase()
          .trim();
        const key = ebayItemMatch
          ? `ebay:${ebayItemMatch[1]}`
          : `${normMerchant}|${normTitle}|${Math.round((offer.priceChf || 0) * 10)}`;

        const existing = dedupedMap.get(key);
        if (!existing || offer.totalChf < existing.totalChf) {
          dedupedMap.set(key, offer);
        }
      }
      offers = Array.from(dedupedMap.values());

      if (promoOnly) {
        offers = offers.filter((o) => o.isPromo);
      }

      if (sort === 'price_asc') {
        offers.sort((a, b) => a.priceChf - b.priceChf || a.totalChf - b.totalChf);
      } else if (sort === 'discount_desc') {
        offers.sort((a, b) => b.discountPct - a.discountPct || a.totalChf - b.totalChf);
      } else if (sort === 'rating_desc') {
        offers.sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0) || a.totalChf - b.totalChf);
      } else {
        // Défaut : prix final rendu en Suisse croissant
        offers.sort((a, b) => a.totalChf - b.totalChf || a.priceChf - b.priceChf);
      }

      sendJson(res, 200, {
        query,
        mode: hasAnyLiveSource ? 'live' : 'demo',
        fx,
        countriesQueried: countries,
        count: offers.length,
        offers,
        directMerchantLinks: buildDirectMerchantLinks(query, countries),
        errors,
      });
    } catch (err) {
      sendJson(res, 500, {
        error: err instanceof Error ? err.message : 'Erreur lors de la recherche.',
      });
    }
    return;
  }

  // Fichiers statiques frontend en production (../dist)
  if (req.method === 'GET' && fs.existsSync(DIST_DIR)) {
    let safePath = path.normalize(decodeURIComponent(url.pathname)).replace(/^(\.\.[/\\])+/, '');
    if (safePath === '/' || safePath === '\\' || safePath === '') safePath = '/index.html';
    const filePath = path.join(DIST_DIR, safePath);
    if (fs.existsSync(filePath) && fs.statSync(filePath).isFile()) {
      serveStaticFile(res, filePath);
      return;
    }
    const indexPath = path.join(DIST_DIR, 'index.html');
    if (fs.existsSync(indexPath)) {
      serveStaticFile(res, indexPath);
      return;
    }
  }

  sendJson(res, 404, { error: 'Route introuvable.' });
});

server.listen(PORT, () => {
  console.log(`🛍️ LM-Marquet API & Serveur prêt sur http://localhost:${PORT}`);
});
