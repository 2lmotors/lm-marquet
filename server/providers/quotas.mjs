const DAILY_COUNTERS = {
  dateKey: new Date().toISOString().slice(0, 10),
  ebay: 0,
  gemini: 0,
  aliexpress: 0,
  serper: 0,
  serpapi: 0,
};

const REMOTE_QUOTA_CACHE = new Map();
const CACHE_TTL_MS = 30 * 1000;

function ensureToday() {
  const today = new Date().toISOString().slice(0, 10);
  if (DAILY_COUNTERS.dateKey !== today) {
    DAILY_COUNTERS.dateKey = today;
    DAILY_COUNTERS.ebay = 0;
    DAILY_COUNTERS.gemini = 0;
    DAILY_COUNTERS.aliexpress = 0;
    DAILY_COUNTERS.serper = 0;
    DAILY_COUNTERS.serpapi = 0;
  }
}

export function recordApiCall(provider, count = 1) {
  ensureToday();
  if (provider in DAILY_COUNTERS && typeof DAILY_COUNTERS[provider] === 'number') {
    DAILY_COUNTERS[provider] += Math.max(1, count);
  }
}

export function invalidateQuotaCache() {
  REMOTE_QUOTA_CACHE.clear();
}

async function fetchSerpApiAccount(apiKey) {
  if (!apiKey) return { configured: false, remaining: null, total: null, used: 0, plan: null };

  const cacheKey = `serpapi:${apiKey}`;
  const cached = REMOTE_QUOTA_CACHE.get(cacheKey);
  if (cached && Date.now() - cached.ts < CACHE_TTL_MS) {
    return cached.data;
  }

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    const res = await fetch(
      `https://serpapi.com/account.json?api_key=${encodeURIComponent(apiKey)}`,
      { signal: controller.signal }
    );
    clearTimeout(timer);
    if (!res.ok) {
      return {
        configured: true,
        remaining: null,
        total: null,
        used: DAILY_COUNTERS.serpapi,
        error: `HTTP ${res.status}`,
      };
    }
    const d = await res.json();
    const data = {
      configured: true,
      remaining:
        typeof d.total_searches_left === 'number'
          ? d.total_searches_left
          : typeof d.plan_searches_left === 'number'
          ? d.plan_searches_left
          : null,
      total: typeof d.searches_per_month === 'number' ? d.searches_per_month : null,
      used: typeof d.this_month_usage === 'number' ? d.this_month_usage : DAILY_COUNTERS.serpapi,
      plan: d.plan_name || 'SerpApi',
      unit: 'mois',
      source: 'live',
    };
    REMOTE_QUOTA_CACHE.set(cacheKey, { ts: Date.now(), data });
    return data;
  } catch {
    return {
      configured: true,
      remaining: null,
      total: null,
      used: DAILY_COUNTERS.serpapi,
      unit: 'mois',
      source: 'error',
    };
  }
}

async function fetchSerperAccount(apiKey) {
  if (!apiKey) return { configured: false, remaining: null, total: 2500, used: 0, unit: 'crédits' };

  const cacheKey = `serper:${apiKey}`;
  const cached = REMOTE_QUOTA_CACHE.get(cacheKey);
  if (cached && Date.now() - cached.ts < CACHE_TTL_MS) {
    return cached.data;
  }

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    const res = await fetch('https://google.serper.dev/account', {
      signal: controller.signal,
      headers: { 'X-API-KEY': apiKey },
    });
    clearTimeout(timer);
    if (!res.ok) {
      return {
        configured: true,
        remaining: null,
        total: 2500,
        used: DAILY_COUNTERS.serper,
        unit: 'crédits',
        error: `HTTP ${res.status}`,
      };
    }
    const d = await res.json();
    const balance = typeof d.balance === 'number' ? d.balance : null;
    const data = {
      configured: true,
      remaining: balance,
      total: balance !== null && balance > 2500 ? balance : 2500,
      used: DAILY_COUNTERS.serper,
      unit: 'crédits',
      source: 'live',
    };
    REMOTE_QUOTA_CACHE.set(cacheKey, { ts: Date.now(), data });
    return data;
  } catch {
    return {
      configured: true,
      remaining: null,
      total: 2500,
      used: DAILY_COUNTERS.serper,
      unit: 'crédits',
      source: 'estimated',
    };
  }
}

export async function getApiQuotas({
  serpapiKey,
  serperKey,
  ebayConfigured,
  geminiConfigured,
  aliexpressConfigured,
}) {
  ensureToday();
  const [serpapi, serper] = await Promise.all([
    fetchSerpApiAccount(serpapiKey),
    fetchSerperAccount(serperKey),
  ]);

  return {
    updatedAt: new Date().toISOString(),
    serpapi,
    serper,
    ebay: {
      configured: Boolean(ebayConfigured),
      remaining: ebayConfigured ? Math.max(0, 5000 - DAILY_COUNTERS.ebay) : null,
      total: 5000,
      used: DAILY_COUNTERS.ebay,
      unit: 'jour',
      source: 'compteur',
    },
    gemini: {
      configured: Boolean(geminiConfigured),
      remaining: geminiConfigured ? Math.max(0, 1500 - DAILY_COUNTERS.gemini) : null,
      total: 1500,
      used: DAILY_COUNTERS.gemini,
      unit: 'jour',
      source: 'compteur',
    },
    aliexpress: {
      configured: Boolean(aliexpressConfigured),
      remaining: null,
      total: null,
      used: DAILY_COUNTERS.aliexpress,
      unit: 'jour',
      source: 'compteur',
    },
  };
}
