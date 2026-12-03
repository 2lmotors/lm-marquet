import crypto from 'node:crypto';
import { computeSwissLandedCost, convertToChf } from './fx.mjs';

function signAliExpressTop(params, appSecret) {
  const sortedKeys = Object.keys(params).sort();
  let base = appSecret;
  for (const k of sortedKeys) {
    base += `${k}${params[k]}`;
  }
  base += appSecret;
  return crypto.createHash('md5').update(base, 'utf8').digest('hex').toUpperCase();
}

export async function searchAliExpressOffers({ query, appKey, appSecret, rates }) {
  if (!appKey || !appSecret) {
    return { enabled: false, offers: [], errors: [] };
  }

  const timestamp = new Date().toISOString().replace('T', ' ').slice(0, 19);
  const params = {
    app_key: appKey,
    method: 'aliexpress.affiliate.product.query',
    sign_method: 'md5',
    timestamp,
    format: 'json',
    v: '2.0',
    keywords: query,
    target_currency: 'CHF',
    target_language: 'FR',
    ship_to_country: 'CH',
    page_size: '12',
    sort: 'SALE_PRICE_ASC',
  };
  params.sign = signAliExpressTop(params, appSecret);

  try {
    const body = new URLSearchParams(params).toString();
    const res = await fetch('https://api-sg.aliexpress.com/sync', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body,
    });
    if (!res.ok) {
      throw new Error(`AliExpress API HTTP ${res.status}`);
    }
    const json = await res.json();
    const products =
      json?.aliexpress_affiliate_product_query_response?.resp_result?.result?.products?.product ||
      [];

    const offers = (Array.isArray(products) ? products : [])
      .map((p) => {
        const salePrice = Number.parseFloat(p.target_sale_price || p.sale_price || '');
        if (!Number.isFinite(salePrice) || salePrice <= 0) return null;
        const currency = p.target_sale_price_currency || 'CHF';
        const priceChf = Number(convertToChf(salePrice, currency, rates).toFixed(2));
        const origPrice = Number.parseFloat(p.target_original_price || p.original_price || '');
        const oldPriceChf =
          Number.isFinite(origPrice) && origPrice > salePrice
            ? Number(convertToChf(origPrice, currency, rates).toFixed(2))
            : null;
        const discountPct =
          oldPriceChf && oldPriceChf > priceChf
            ? Math.round(((oldPriceChf - priceChf) / oldPriceChf) * 100)
            : 0;
        const landed = computeSwissLandedCost({
          priceChf,
          shippingChf: 0,
          country: 'GLOBAL',
        });

        return {
          id: `ali-${p.product_id}`,
          title: p.product_title || query,
          merchant: 'AliExpress',
          country: 'GLOBAL',
          countryName: 'International',
          countryFlag: '🌍',
          originalPrice: Number(salePrice.toFixed(2)),
          originalCurrency: currency,
          priceChf,
          oldPriceChf,
          discountPct,
          promoTag: discountPct > 0 ? `-${discountPct}% Promo` : null,
          isPromo: discountPct > 0,
          shippingText: 'Expédition vers Suisse (voir fiche)',
          shippingChf: 0,
          estimatedVatChf: landed.estimatedVatChf,
          totalChf: landed.totalChf,
          rating: p.evaluate_rate ? Number.parseFloat(String(p.evaluate_rate)) / 20 : null,
          reviews: p.lastest_volume ? Number(p.lastest_volume) : null,
          thumbnail: p.product_main_image_url || null,
          link: p.promotion_link || p.product_detail_url || `https://fr.aliexpress.com/wholesale?SearchText=${encodeURIComponent(query)}`,
          isDemo: false,
        };
      })
      .filter(Boolean);

    return { enabled: true, offers, errors: [] };
  } catch (err) {
    return {
      enabled: true,
      offers: [],
      errors: [err instanceof Error ? err.message : 'Erreur API AliExpress'],
    };
  }
}
