// Taux de change en temps réel (ECB via Frankfurter API) + calcul coûts rendus en Suisse

let cachedRates = {
  EUR_CHF: 0.94,
  USD_CHF: 0.88,
  updatedAt: null,
  source: 'fallback',
  fetchedAtMs: 0,
};

const CACHE_TTL_MS = 60 * 60 * 1000; // 1 heure

export async function getExchangeRates() {
  const now = Date.now();
  if (now - cachedRates.fetchedAtMs < CACHE_TTL_MS && cachedRates.source === 'live-ecb') {
    return cachedRates;
  }

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3500);
    const res = await fetch('https://api.frankfurter.app/latest?from=EUR&to=CHF,USD', {
      signal: controller.signal,
    });
    clearTimeout(timer);

    if (res.ok) {
      const data = await res.json();
      const eurToChf = Number(data?.rates?.CHF);
      const eurToUsd = Number(data?.rates?.USD);
      if (eurToChf > 0 && eurToUsd > 0) {
        cachedRates = {
          EUR_CHF: Number(eurToChf.toFixed(4)),
          USD_CHF: Number((eurToChf / eurToUsd).toFixed(4)),
          updatedAt: data.date || new Date().toISOString().slice(0, 10),
          source: 'live-ecb',
          fetchedAtMs: now,
        };
      }
    }
  } catch {
    // Garde le dernier taux connu ou le fallback
  }

  return cachedRates;
}

export function convertToChf(amount, currency, rates) {
  const c = String(currency || 'CHF').toUpperCase();
  if (c === 'CHF' || c === 'FR.') return amount;
  if (c === 'EUR' || c === '€') return amount * rates.EUR_CHF;
  if (c === 'USD' || c === '$') return amount * rates.USD_CHF;
  return amount;
}

/**
 * Estime les frais de livraison et la TVA suisse (8.1% si > ~62 CHF de valeur taxable)
 * pour comparer à armes égales un site suisse (CH) avec un site étranger (FR/DE/IT/AT/GLOBAL).
 */
export function computeSwissLandedCost({ priceChf, shippingChf = 0, country }) {
  const isSwiss = country === 'CH';
  if (isSwiss) {
    return {
      estimatedVatChf: 0,
      totalChf: Number((priceChf + shippingChf).toFixed(2)),
    };
  }
  const taxableBase = priceChf + shippingChf;
  const rawVat = taxableBase * 0.081;
  // Franchise TVA Suisse : si la TVA calculée <= 5 CHF, elle n'est pas perçue
  const estimatedVatChf = rawVat > 5 ? Number(rawVat.toFixed(2)) : 0;
  return {
    estimatedVatChf,
    totalChf: Number((taxableBase + estimatedVatChf).toFixed(2)),
  };
}
