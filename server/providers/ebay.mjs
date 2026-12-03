import { computeSwissLandedCost, convertToChf } from './fx.mjs';

let cachedEbayToken = {
  accessToken: '',
  expiresAtMs: 0,
};

const EBAY_MARKETPLACES = [
  { code: 'CH', name: 'Suisse', flag: '🇨🇭', marketplaceId: 'EBAY_CH', defaultCurrency: 'CHF' },
  { code: 'FR', name: 'France', flag: '🇫🇷', marketplaceId: 'EBAY_FR', defaultCurrency: 'EUR' },
  { code: 'DE', name: 'Allemagne', flag: '🇩🇪', marketplaceId: 'EBAY_DE', defaultCurrency: 'EUR' },
  { code: 'IT', name: 'Italie', flag: '🇮🇹', marketplaceId: 'EBAY_IT', defaultCurrency: 'EUR' },
  { code: 'AT', name: 'Autriche', flag: '🇦🇹', marketplaceId: 'EBAY_AT', defaultCurrency: 'EUR' },
];

async function getEbayAccessToken(clientId, clientSecret) {
  if (cachedEbayToken.accessToken && Date.now() < cachedEbayToken.expiresAtMs - 60000) {
    return cachedEbayToken.accessToken;
  }

  const credentials = Buffer.from(`${clientId}:${clientSecret}`).toString('base64');
  const res = await fetch('https://api.ebay.com/identity/v1/oauth2/token', {
    method: 'POST',
    headers: {
      Authorization: `Basic ${credentials}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: 'grant_type=client_credentials&scope=https%3A%2F%2Fapi.ebay.com%2Foauth%2Fapi_scope',
  });

  if (!res.ok) {
    const txt = await res.text().catch(() => '');
    throw new Error(`eBay OAuth HTTP ${res.status}: ${txt.slice(0, 120)}`);
  }

  const data = await res.json();
  cachedEbayToken = {
    accessToken: data.access_token,
    expiresAtMs: Date.now() + Number(data.expires_in || 7200) * 1000,
  };
  return cachedEbayToken.accessToken;
}

export async function searchEbayOffers({ query, countries, clientId, clientSecret, rates }) {
  if (!clientId || !clientSecret) {
    return { enabled: false, offers: [], errors: [] };
  }

  let token;
  try {
    token = await getEbayAccessToken(clientId, clientSecret);
  } catch (err) {
    return {
      enabled: true,
      offers: [],
      errors: [err instanceof Error ? err.message : 'Erreur auth eBay'],
    };
  }

  const activeMarkets = EBAY_MARKETPLACES.filter((m) => countries.includes(m.code));
  const targets = activeMarkets.length > 0 ? activeMarkets : [EBAY_MARKETPLACES[0]];

  const settled = await Promise.allSettled(
    targets.map(async (m) => {
      const url = `https://api.ebay.com/buy/browse/v1/item_summary/search?q=${encodeURIComponent(query)}&limit=10`;
      const res = await fetch(url, {
        headers: {
          Authorization: `Bearer ${token}`,
          'X-EBAY-C-MARKETPLACE-ID': m.marketplaceId,
        },
      });
      if (!res.ok) {
        throw new Error(`eBay (${m.code}) HTTP ${res.status}`);
      }
      const data = await res.json();
      const items = Array.isArray(data.itemSummaries) ? data.itemSummaries : [];

      return items
        .map((item) => {
          const priceVal = Number.parseFloat(item?.price?.value || '');
          if (!Number.isFinite(priceVal) || priceVal <= 0) return null;
          const currency = item?.price?.currency || m.defaultCurrency;
          const priceChf = Number(convertToChf(priceVal, currency, rates).toFixed(2));

          const shipVal = Number.parseFloat(item?.shippingOptions?.[0]?.shippingCost?.value || '0');
          const shipCur = item?.shippingOptions?.[0]?.shippingCost?.currency || currency;
          const shippingChf = Number.isFinite(shipVal)
            ? Number(convertToChf(shipVal, shipCur, rates).toFixed(2))
            : 0;

          const oldVal = Number.parseFloat(item?.marketingPrice?.originalPrice?.value || '');
          const oldCur = item?.marketingPrice?.originalPrice?.currency || currency;
          const oldPriceChf =
            Number.isFinite(oldVal) && oldVal > priceVal
              ? Number(convertToChf(oldVal, oldCur, rates).toFixed(2))
              : null;
          const discountPct =
            oldPriceChf && oldPriceChf > priceChf
              ? Math.round(((oldPriceChf - priceChf) / oldPriceChf) * 100)
              : 0;

          const landed = computeSwissLandedCost({
            priceChf,
            shippingChf,
            country: m.code,
          });

          return {
            id: `ebay-${m.code}-${item.itemId}`,
            title: item.title || query,
            merchant: `eBay (${m.code})`,
            country: m.code,
            countryName: m.name,
            countryFlag: m.flag,
            originalPrice: Number(priceVal.toFixed(2)),
            originalCurrency: currency,
            priceChf,
            oldPriceChf,
            discountPct,
            promoTag: discountPct > 0 ? `-${discountPct}%` : null,
            isPromo: discountPct > 0,
            shippingText: shippingChf === 0 ? 'Livraison gratuite / Voir' : `${shippingChf} CHF port`,
            shippingChf,
            estimatedVatChf: landed.estimatedVatChf,
            totalChf: landed.totalChf,
            rating: null,
            reviews: null,
            thumbnail: item?.image?.imageUrl || null,
            link: item.itemWebUrl || `https://www.ebay.ch/sch/i.html?_nkw=${encodeURIComponent(query)}`,
            isDemo: false,
          };
        })
        .filter(Boolean);
    })
  );

  const offers = [];
  const errors = [];
  settled.forEach((r) => {
    if (r.status === 'fulfilled') offers.push(...r.value);
    else errors.push(r.reason?.message || 'Erreur eBay');
  });

  return { enabled: true, offers, errors };
}
