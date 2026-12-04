import { computeSwissLandedCost, convertToChf } from './fx.mjs';
import { COUNTRIES } from './merchants.mjs';

const SERPER_CACHE = new Map();
const SERPER_CACHE_TTL_MS = 15 * 60 * 1000;

function parsePriceNumber(val, fallbackStr = '') {
  if (typeof val === 'number' && Number.isFinite(val)) return val;
  const cleaned = String(fallbackStr || val || '')
    .replace(/\s+/g, '')
    .replace(/[^0-9.,]/g, '')
    .replace(',', '.');
  const num = Number.parseFloat(cleaned);
  return Number.isFinite(num) ? num : null;
}

function detectCurrency(priceStr = '', defaultCurrency = 'CHF') {
  const s = String(priceStr).toUpperCase();
  if (s.includes('CHF') || s.includes('FR.')) return 'CHF';
  if (s.includes('€') || s.includes('EUR')) return 'EUR';
  if (s.includes('$') || s.includes('USD')) return 'USD';
  return defaultCurrency;
}

function parseShippingChf(deliveryText = '', currency = 'CHF', rates) {
  const lower = String(deliveryText).toLowerCase();
  if (!lower || lower.includes('gratuit') || lower.includes('free') || lower.includes('kostenlos')) {
    return 0;
  }
  const num = parsePriceNumber(null, deliveryText);
  if (num === null) return 0;
  return Number(convertToChf(num, detectCurrency(deliveryText, currency), rates).toFixed(2));
}

async function queryCountrySerperShopping({ query, country, apiKey, rates }) {
  const cacheKey = `${country.code}:${query.toLowerCase().trim()}`;
  const cached = SERPER_CACHE.get(cacheKey);
  if (cached && Date.now() - cached.ts < SERPER_CACHE_TTL_MS) {
    return cached.offers;
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 14000);
  const res = await fetch('https://google.serper.dev/shopping', {
    method: 'POST',
    signal: controller.signal,
    headers: {
      'X-API-KEY': apiKey,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      q: query,
      gl: country.googleGl,
      hl: country.hl,
      num: 20,
    }),
  });
  clearTimeout(timer);

  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(`Serper (${country.code}) HTTP ${res.status}: ${text.slice(0, 120)}`);
  }

  const data = await res.json();
  const rawItems = Array.isArray(data.shopping) ? data.shopping : [];

  const parsed = rawItems
    .map((item, idx) => {
      const priceNum = parsePriceNumber(null, item.price);
      if (priceNum === null || priceNum <= 0) return null;

      const currency = detectCurrency(item.price, country.currency);
      const priceChf = Number(convertToChf(priceNum, currency, rates).toFixed(2));
      const shippingChf = parseShippingChf(item.delivery, currency, rates);
      const landed = computeSwissLandedCost({
        priceChf,
        shippingChf,
        country: country.code,
      });

      let directLink = null;
      if (item.link) {
        try {
          const parsedUrl = new URL(String(item.link));
          const embeddedTarget =
            parsedUrl.searchParams.get('url') || parsedUrl.searchParams.get('q');
          if (embeddedTarget && /^https?:\/\//i.test(embeddedTarget) && !embeddedTarget.includes('google.')) {
            directLink = embeddedTarget;
          } else if (!parsedUrl.hostname.includes('google.')) {
            directLink = String(item.link);
          }
        } catch {
          if (!String(item.link).includes('google.')) {
            directLink = String(item.link);
          }
        }
      }

      if (!directLink) {
        const goParams = new URLSearchParams({
          merchant: item.source || 'Marchand',
          title: item.title || query,
          country: country.code,
        });
        directLink = `/api/go?${goParams.toString()}`;
      }

      return {
        id: `serper-${country.code}-${item.position ?? idx}-${String(item.source || 'shop').slice(0, 12)}`,
        title: item.title || query,
        merchant: item.source || 'Marchand',
        country: country.code,
        countryName: country.name,
        countryFlag: country.flag,
        originalPrice: Number(priceNum.toFixed(2)),
        originalCurrency: currency,
        priceChf,
        oldPriceChf: null,
        discountPct: 0,
        promoTag: null,
        isPromo: false,
        shippingText: item.delivery || (shippingChf === 0 ? 'Voir livraison' : `${shippingChf} CHF`),
        shippingChf,
        estimatedVatChf: landed.estimatedVatChf,
        totalChf: landed.totalChf,
        rating: typeof item.rating === 'number' ? item.rating : null,
        reviews: typeof item.ratingCount === 'number' ? item.ratingCount : null,
        thumbnail: item.imageUrl || null,
        link: directLink,
        isDemo: false,
      };
    })
    .filter(Boolean);

  SERPER_CACHE.set(cacheKey, { ts: Date.now(), offers: parsed });
  return parsed;
}

export async function searchSerperOffers({ query, countries, apiKey, rates }) {
  const targetCountries = COUNTRIES.filter((c) => countries.includes(c.code));
  const activeCountries = targetCountries.length > 0 ? targetCountries : [COUNTRIES[0]];

  if (!apiKey) {
    return { enabled: false, offers: [], errors: [] };
  }

  const settled = await Promise.allSettled(
    activeCountries.map((country) =>
      queryCountrySerperShopping({ query, country, apiKey, rates })
    )
  );

  const offers = [];
  const errors = [];
  settled.forEach((result, idx) => {
    if (result.status === 'fulfilled') {
      offers.push(...result.value);
    } else {
      errors.push(`${activeCountries[idx].code}: ${result.reason?.message || 'Erreur Serper'}`);
    }
  });

  return {
    enabled: true,
    offers,
    errors,
  };
}
