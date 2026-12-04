import { computeSwissLandedCost, convertToChf } from './fx.mjs';
import { COUNTRIES, MERCHANTS } from './merchants.mjs';

const IMMERSIVE_CACHE = new Map();

function buildOfferGoUrl({ token, merchant, title, countryCode }) {
  const params = new URLSearchParams({
    merchant: merchant || 'Marchand',
    title: title || '',
    country: countryCode || 'CH',
  });
  if (token) params.set('token', token);
  return `/api/go?${params.toString()}`;
}

export async function resolveDirectOfferUrl({
  token,
  merchant,
  title,
  country,
  apiKey,
  serperKey = '',
}) {
  const cleanMerchant = String(merchant || '').trim();
  const cleanTitle = String(title || '').trim();
  const mLower = cleanMerchant.toLowerCase();

  // 1. Résolution exacte via SerpApi google_immersive_product si un token est présent
  if (token && apiKey) {
    const cacheKey = `${token}:${mLower}`;
    const cached = IMMERSIVE_CACHE.get(cacheKey);
    if (cached && Date.now() - cached.ts < 60 * 60 * 1000) {
      return cached.url;
    }

    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const params = new URLSearchParams({
          engine: 'google_immersive_product',
          page_token: token,
          api_key: apiKey,
        });
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 15000);
        const res = await fetch(`https://serpapi.com/search.json?${params.toString()}`, {
          signal: controller.signal,
        });
        clearTimeout(timer);

        if (res.ok) {
          const data = await res.json();
          const stores = Array.isArray(data?.product_results?.stores)
            ? data.product_results.stores
            : [];
          const matched = stores.find((s) => {
            const sName = String(s?.name || '').toLowerCase();
            return (
              s?.link &&
              sName &&
              mLower &&
              (sName.includes(mLower) || mLower.includes(sName))
            );
          });
          const chosenLink = matched?.link || stores.find((s) => s?.link)?.link;
          if (chosenLink) {
            IMMERSIVE_CACHE.set(cacheKey, { ts: Date.now(), url: chosenLink });
            return chosenLink;
          }
        }
      } catch {
        // Nouvelle tentative rapide si timeout transitoire au 1er clic
      }
    }
  }

  // 2. Résolution directe via Serper.dev Web Search si une clé Serper est disponible
  if (serperKey && cleanTitle) {
    const cacheKey = `serper-go:${country || 'CH'}:${mLower}:${cleanTitle.toLowerCase()}`;
    const cached = IMMERSIVE_CACHE.get(cacheKey);
    if (cached && Date.now() - cached.ts < 60 * 60 * 1000) {
      return cached.url;
    }

    try {
      const countryObj = COUNTRIES.find((c) => c.code === country) || COUNTRIES[0];
      const merchantClean = cleanMerchant.replace(/^ebay\s*[-:]\s*/i, 'ebay ');
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 8000);
      const res = await fetch('https://google.serper.dev/search', {
        method: 'POST',
        signal: controller.signal,
        headers: {
          'X-API-KEY': serperKey,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          q: `${cleanTitle} ${merchantClean}`.trim(),
          gl: countryObj.googleGl,
          hl: countryObj.hl,
          num: 6,
        }),
      });
      clearTimeout(timer);

      if (res.ok) {
        const data = await res.json();
        const organic = Array.isArray(data.organic) ? data.organic : [];
        const merchantWords = mLower
          .replace(/[^a-z0-9]/g, ' ')
          .split(/\s+/)
          .filter((w) => w.length >= 3);
        const valid = organic.filter(
          (o) => o?.link && !String(o.link).includes('google.') && !String(o.link).includes('youtube.')
        );
        const exactMatch = valid.find((o) => {
          const hay = `${o.link} ${o.title || ''}`.toLowerCase();
          return merchantWords.some((w) => hay.includes(w));
        });
        const chosen = exactMatch?.link || valid[0]?.link;
        if (chosen) {
          IMMERSIVE_CACHE.set(cacheKey, { ts: Date.now(), url: chosen });
          return chosen;
        }
      }
    } catch {
      // Poursuit vers les fallbacks connus
    }
  }

  // 3. Fallback vers un connecteur direct connu (ex: galaxus.ch, amazon.fr, ebay, ricardo.ch, etc.)
  if (mLower) {
    const knownMerchant =
      MERCHANTS.find((m) => {
        const mName = m.name.toLowerCase().replace(/\.(ch|fr|de|com|eu|io|at)$/, '');
        const sameCountry = !country || m.country === country || m.country === 'GLOBAL';
        return sameCountry && (mLower.includes(mName) || mName.includes(mLower));
      }) ||
      MERCHANTS.find((m) => {
        const mName = m.name.toLowerCase().replace(/\.(ch|fr|de|com|eu|io|at)$/, '');
        return mName.length >= 4 && (mLower.includes(mName) || mName.includes(mLower));
      });
    if (knownMerchant) {
      return knownMerchant.url(cleanTitle);
    }
  }

  // 4. Si le nom du marchand est déjà un nom de domaine (ex: galaxus.ch, etoh24.de)
  if (/^[a-z0-9.-]+\.[a-z]{2,}$/i.test(cleanMerchant)) {
    return `https://${cleanMerchant}`;
  }

  // 5. Dernier recours : recherche Google standard ciblée
  return `https://www.google.com/search?q=${encodeURIComponent(`${cleanTitle} ${cleanMerchant}`.trim())}`;
}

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

const SERP_CACHE = new Map();
const SERP_CACHE_TTL_MS = 15 * 60 * 1000; // 15 min pour économiser les crédits API lors des tris/filtres

async function queryCountryGoogleShopping({ query, country, apiKey, rates }) {
  const cacheKey = `${country.code}:${query.toLowerCase().trim()}`;
  const cached = SERP_CACHE.get(cacheKey);
  if (cached && Date.now() - cached.ts < SERP_CACHE_TTL_MS) {
    return cached.offers;
  }

  const params = new URLSearchParams({
    engine: 'google_shopping',
    q: query,
    gl: country.googleGl,
    hl: country.hl,
    num: '18',
    api_key: apiKey,
  });

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 16000);
  const res = await fetch(`https://serpapi.com/search.json?${params.toString()}`, {
    signal: controller.signal,
  });
  clearTimeout(timer);

  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(`SerpApi (${country.code}) HTTP ${res.status}: ${text.slice(0, 120)}`);
  }

  const data = await res.json();
  const rawItems = Array.isArray(data.shopping_results) ? data.shopping_results : [];

  const parsed = rawItems
    .map((item, idx) => {
      const priceNum = parsePriceNumber(item.extracted_price, item.price);
      if (priceNum === null || priceNum <= 0) return null;

      const currency = detectCurrency(item.price, country.currency);
      const oldPriceNum = parsePriceNumber(item.extracted_old_price, item.old_price);
      const priceChf = Number(convertToChf(priceNum, currency, rates).toFixed(2));
      const oldPriceChf = oldPriceNum
        ? Number(convertToChf(oldPriceNum, currency, rates).toFixed(2))
        : null;
      const shippingChf = parseShippingChf(item.delivery, currency, rates);
      const landed = computeSwissLandedCost({
        priceChf,
        shippingChf,
        country: country.code,
      });

      const discountPct =
        oldPriceChf && oldPriceChf > priceChf
          ? Math.round(((oldPriceChf - priceChf) / oldPriceChf) * 100)
          : 0;
      const promoTag = item.tag || (discountPct > 0 ? `-${discountPct}%` : null);

      const directExternalLink =
        item.link && !String(item.link).includes('google.com/search') ? item.link : null;
      const resolvedLink =
        directExternalLink ||
        buildOfferGoUrl({
          token: item.immersive_product_page_token || '',
          merchant: item.source || 'Marchand',
          title: item.title || query,
          countryCode: country.code,
        });

      return {
        id: `${country.code}-${item.product_id || idx}-${String(item.source || 'shop').slice(0, 12)}`,
        title: item.title || query,
        merchant: item.source || 'Marchand',
        country: country.code,
        countryName: country.name,
        countryFlag: country.flag,
        originalPrice: Number(priceNum.toFixed(2)),
        originalCurrency: currency,
        priceChf,
        oldPriceChf,
        discountPct,
        promoTag,
        isPromo: Boolean(promoTag || discountPct > 0),
        shippingText: item.delivery || (shippingChf === 0 ? 'Voir livraison' : `${shippingChf} CHF`),
        shippingChf,
        estimatedVatChf: landed.estimatedVatChf,
        totalChf: landed.totalChf,
        rating: typeof item.rating === 'number' ? item.rating : null,
        reviews: typeof item.reviews === 'number' ? item.reviews : null,
        thumbnail: item.thumbnail || null,
        link: resolvedLink,
        isDemo: false,
      };
    })
    .filter(Boolean);

  SERP_CACHE.set(cacheKey, { ts: Date.now(), offers: parsed });
  return parsed;
}

/**
 * Construit un aperçu comparatif de démonstration clairement marqué `isDemo: true`
 * lorsque aucune clé SERPAPI_KEY n'est encore configurée.
 */
function buildDemoOffers(query, targetCountries, rates) {
  const lowerQ = query.toLowerCase();
  const isTools = /perceuse|visseuse|scie|makita|bosch|dewalt|hilti|festool|facom|outil|meuleuse|clé|marteau|chantier/.test(lowerQ);
  const isFashion = /chaussure|basket|sneaker|nike|adidas|puma|veste|pantalon|jean|robe|manteau|polo|t-shirt|pull|boot|nike|jordan/.test(lowerQ);

  let templates;
  if (isTools) {
    templates = [
      { merchant: 'Contorion.de', country: 'DE', flag: '🇩🇪', countryName: 'Allemagne', baseEur: 129.0, oldEur: 179.0, shippingEur: 9.9, shippingText: '~9.90 € vers CH', rating: 4.8, reviews: 412, promoTag: '-28% Pro DE', url: (q) => `https://www.contorion.de/search?q=${encodeURIComponent(q)}` },
      { merchant: 'Racetools.fr', country: 'FR', flag: '🇫🇷', countryName: 'France', baseEur: 134.5, oldEur: 169.0, shippingEur: 11.0, shippingText: '~11.00 € livraison', rating: 4.9, reviews: 620, promoTag: '-20% Offre Pro', url: (q) => `https://www.racetools.fr/recherche?s=${encodeURIComponent(q)}` },
      { merchant: 'Hornbach.ch', country: 'CH', flag: '🇨🇭', countryName: 'Suisse', baseChf: 149.0, oldChf: 175.0, shippingChf: 0, shippingText: 'Retrait ou livraison CH', rating: 4.8, reviews: 284, promoTag: 'Prix Bas CH', url: (q) => `https://www.hornbach.ch/fr/s/${encodeURIComponent(q)}` },
      { merchant: 'Galaxus.ch', country: 'CH', flag: '🇨🇭', countryName: 'Suisse', baseChf: 156.0, oldChf: 189.0, shippingChf: 0, shippingText: 'Gratuit en Suisse', rating: 4.9, reviews: 390, promoTag: '-17% Action', url: (q) => `https://www.galaxus.ch/fr/search?q=${encodeURIComponent(q)}` },
      { merchant: 'MisterWorker', country: 'IT', flag: '🇮🇹', countryName: 'Italie', baseEur: 142.0, oldEur: 165.0, shippingEur: 12.0, shippingText: 'Export Pro UE/CH', rating: 4.7, reviews: 175, promoTag: '-14% Pro', url: (q) => `https://www.misterworker.com/fr/catalogsearch/result/?q=${encodeURIComponent(q)}` },
      { merchant: 'ManoMano.fr', country: 'FR', flag: '🇫🇷', countryName: 'France', baseEur: 148.0, oldEur: null, shippingEur: 8.5, shippingText: 'Livraison colis', rating: 4.6, reviews: 540, promoTag: null, url: (q) => `https://www.manomano.fr/recherche/${encodeURIComponent(q)}` },
      { merchant: 'Brack.ch', country: 'CH', flag: '🇨🇭', countryName: 'Suisse', baseChf: 162.0, oldChf: null, shippingChf: 0, shippingText: 'Livraison 24h offerte', rating: 4.8, reviews: 145, promoTag: null, url: (q) => `https://www.brack.ch/fr/search?query=${encodeURIComponent(q)}` },
      { merchant: 'Jumbo.ch', country: 'CH', flag: '🇨🇭', countryName: 'Suisse', baseChf: 169.0, oldChf: 199.0, shippingChf: 0, shippingText: 'Retrait magasin gratuit', rating: 4.5, reviews: 98, promoTag: '-15%', url: (q) => `https://www.jumbo.ch/fr/search/?text=${encodeURIComponent(q)}` },
    ];
  } else if (isFashion) {
    templates = [
      { merchant: 'AboutYou.ch', country: 'CH', flag: '🇨🇭', countryName: 'Suisse', baseChf: 69.9, oldChf: 99.9, shippingChf: 0, shippingText: 'Gratuit & retour CH', rating: 4.7, reviews: 420, promoTag: '-30% Promo', url: (q) => `https://www.aboutyou.ch/suche?term=${encodeURIComponent(q)}` },
      { merchant: 'Zalando.ch', country: 'CH', flag: '🇨🇭', countryName: 'Suisse', baseChf: 74.9, oldChf: 109.0, shippingChf: 0, shippingText: 'Gratuit en Suisse', rating: 4.9, reviews: 910, promoTag: '-31% Soldes', url: (q) => `https://www.zalando.ch/catalogue/?q=${encodeURIComponent(q)}` },
      { merchant: 'Courir.com', country: 'FR', flag: '🇫🇷', countryName: 'France', baseEur: 68.0, oldEur: 95.0, shippingEur: 6.0, shippingText: 'Livraison UE/CH', rating: 4.6, reviews: 230, promoTag: '-28%', url: (q) => `https://www.courir.com/fr/search?q=${encodeURIComponent(q)}` },
      { merchant: 'Ochsner Shoes.ch', country: 'CH', flag: '🇨🇭', countryName: 'Suisse', baseChf: 79.9, oldChf: 99.9, shippingChf: 0, shippingText: 'Gratuit en Suisse', rating: 4.8, reviews: 310, promoTag: '-20% CH', url: (q) => `https://www.ochsnershoes.ch/fr/search?q=${encodeURIComponent(q)}` },
      { merchant: 'JD Sports.ch', country: 'CH', flag: '🇨🇭', countryName: 'Suisse', baseChf: 84.0, oldChf: null, shippingChf: 0, shippingText: 'Livraison standard CH', rating: 4.7, reviews: 195, promoTag: null, url: (q) => `https://www.jdsports.ch/search/${encodeURIComponent(q)}/` },
      { merchant: 'Amazon.de', country: 'DE', flag: '🇩🇪', countryName: 'Allemagne', baseEur: 76.0, oldEur: 105.0, shippingEur: 5.5, shippingText: '~5.50 € vers CH', rating: 4.7, reviews: 640, promoTag: '-28%', url: (q) => `https://www.amazon.de/s?k=${encodeURIComponent(q)}` },
      { merchant: 'Nike Officiel', country: 'CH', flag: '🇨🇭', countryName: 'Suisse', baseChf: 94.9, oldChf: 119.9, shippingChf: 0, shippingText: 'Gratuit membres', rating: 4.9, reviews: 512, promoTag: 'Offre Marque', url: (q) => `https://www.nike.com/ch/fr/w?q=${encodeURIComponent(q)}` },
      { merchant: 'PKZ.ch', country: 'CH', flag: '🇨🇭', countryName: 'Suisse', baseChf: 99.0, oldChf: null, shippingChf: 0, shippingText: 'Gratuit dès 99 CHF', rating: 4.8, reviews: 88, promoTag: null, url: (q) => `https://www.pkz.ch/fr/search?q=${encodeURIComponent(q)}` },
    ];
  } else {
    templates = [
      { merchant: 'AliExpress', country: 'GLOBAL', flag: '🌍', countryName: 'International', baseEur: 14.9, oldEur: 26.9, shippingEur: 0, shippingText: 'Livraison Choice gratuite', rating: 4.6, reviews: 842, promoTag: '-45% Promo', url: (q) => `https://fr.aliexpress.com/wholesale?SearchText=${encodeURIComponent(q)}` },
      { merchant: 'Temu', country: 'GLOBAL', flag: '🌍', countryName: 'International', baseEur: 16.4, oldEur: 24.0, shippingEur: 0, shippingText: 'Gratuit dès 15 CHF', rating: 4.5, reviews: 510, promoTag: '-32% Offre', url: (q) => `https://www.temu.com/search_result.html?search_key=${encodeURIComponent(q)}` },
      { merchant: 'Amazon.de', country: 'DE', flag: '🇩🇪', countryName: 'Allemagne', baseEur: 24.9, oldEur: 34.9, shippingEur: 5.5, shippingText: '~5.50 € vers CH', rating: 4.8, reviews: 1240, promoTag: '-29% Vente Flash', url: (q) => `https://www.amazon.de/s?k=${encodeURIComponent(q)}` },
      { merchant: 'Amazon.fr', country: 'FR', flag: '🇫🇷', countryName: 'France', baseEur: 26.5, oldEur: 34.9, shippingEur: 6.2, shippingText: '~6.20 € vers CH', rating: 4.7, reviews: 690, promoTag: '-24% Promo', url: (q) => `https://www.amazon.fr/s?k=${encodeURIComponent(q)}` },
      { merchant: 'Cdiscount.com', country: 'FR', flag: '🇫🇷', countryName: 'France', baseEur: 27.9, oldEur: null, shippingEur: 6.9, shippingText: 'Livraison UE', rating: 4.4, reviews: 185, promoTag: null, url: (q) => `https://www.cdiscount.com/search/10/${encodeURIComponent(q)}.html` },
      { merchant: 'Galaxus.ch', country: 'CH', flag: '🇨🇭', countryName: 'Suisse', baseChf: 31.9, oldChf: 39.9, shippingChf: 0, shippingText: 'Gratuit en Suisse', rating: 4.9, reviews: 420, promoTag: '-20% Action CH', url: (q) => `https://www.galaxus.ch/fr/search?q=${encodeURIComponent(q)}` },
      { merchant: 'Brack.ch', country: 'CH', flag: '🇨🇭', countryName: 'Suisse', baseChf: 34.5, oldChf: null, shippingChf: 0, shippingText: 'Livraison 24h offerte >50 CHF', rating: 4.8, reviews: 215, promoTag: null, url: (q) => `https://www.brack.ch/fr/search?query=${encodeURIComponent(q)}` },
      { merchant: 'Amazon.it', country: 'IT', flag: '🇮🇹', countryName: 'Italie', baseEur: 28.9, oldEur: 33.0, shippingEur: 6.5, shippingText: 'Expédition Italie', rating: 4.6, reviews: 305, promoTag: '-12%', url: (q) => `https://www.amazon.it/s?k=${encodeURIComponent(q)}` },
      { merchant: 'MediaMarkt.ch', country: 'CH', flag: '🇨🇭', countryName: 'Suisse', baseChf: 37.9, oldChf: 44.9, shippingChf: 0, shippingText: 'Retrait magasin gratuit', rating: 4.6, reviews: 132, promoTag: 'Promo Semaine', url: (q) => `https://www.mediamarkt.ch/fr/search.html?query=${encodeURIComponent(q)}` },
      { merchant: 'Manor.ch', country: 'CH', flag: '🇨🇭', countryName: 'Suisse', baseChf: 41.0, oldChf: null, shippingChf: 0, shippingText: 'Gratuit dès 100 CHF', rating: 4.7, reviews: 94, promoTag: null, url: (q) => `https://www.manor.ch/fr/search?q=${encodeURIComponent(q)}` },
    ];
  }

  // Génère un léger facteur déterministe selon la requête pour varier les exemples
  let seed = 0;
  for (let i = 0; i < query.length; i++) seed = (seed + query.charCodeAt(i) * (i + 1)) % 40;
  const factor = 0.85 + seed / 100;

  const allowedCodes = new Set([...targetCountries.map((c) => c.code), 'GLOBAL']);

  return templates
    .filter((t) => allowedCodes.has(t.country))
    .map((t, idx) => {
      const currency = t.baseChf !== undefined ? 'CHF' : 'EUR';
      const originalPrice = Number(((t.baseChf ?? t.baseEur) * factor).toFixed(2));
      const oldOrig = t.oldChf ?? t.oldEur ? Number(((t.oldChf ?? t.oldEur) * factor).toFixed(2)) : null;
      const priceChf = Number(convertToChf(originalPrice, currency, rates).toFixed(2));
      const oldPriceChf = oldOrig ? Number(convertToChf(oldOrig, currency, rates).toFixed(2)) : null;
      const shippingChf = Number(convertToChf(t.shippingChf ?? t.shippingEur ?? 0, currency, rates).toFixed(2));
      const landed = computeSwissLandedCost({ priceChf, shippingChf, country: t.country });
      const discountPct = oldPriceChf && oldPriceChf > priceChf
        ? Math.round(((oldPriceChf - priceChf) / oldPriceChf) * 100)
        : 0;

      return {
        id: `demo-${idx}-${t.merchant}`,
        title: `${query} — Offre ${t.merchant} (Aperçu Démo)`,
        merchant: t.merchant,
        country: t.country,
        countryName: t.countryName,
        countryFlag: t.flag,
        originalPrice,
        originalCurrency: currency,
        priceChf,
        oldPriceChf,
        discountPct,
        promoTag: t.promoTag,
        isPromo: Boolean(t.promoTag || discountPct > 0),
        shippingText: t.shippingText,
        shippingChf,
        estimatedVatChf: landed.estimatedVatChf,
        totalChf: landed.totalChf,
        rating: t.rating,
        reviews: t.reviews,
        thumbnail: null,
        link: t.url(query),
        isDemo: true,
      };
    });
}

export async function searchOffers({ query, countries, apiKey, rates }) {
  const targetCountries = COUNTRIES.filter((c) => countries.includes(c.code));
  const activeCountries = targetCountries.length > 0 ? targetCountries : COUNTRIES;

  if (!apiKey) {
    return {
      mode: 'demo',
      offers: buildDemoOffers(query, activeCountries, rates),
      errors: [],
    };
  }

  const settled = await Promise.allSettled(
    activeCountries.map((country) =>
      queryCountryGoogleShopping({ query, country, apiKey, rates })
    )
  );

  const offers = [];
  const errors = [];
  settled.forEach((res, idx) => {
    if (res.status === 'fulfilled') {
      offers.push(...res.value);
    } else {
      errors.push(`${activeCountries[idx].code}: ${res.reason?.message || 'Erreur API'}`);
    }
  });

  return {
    mode: 'live',
    offers,
    errors,
  };
}
