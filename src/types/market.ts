export type CountryCode = 'CH' | 'FR' | 'DE' | 'IT' | 'AT' | 'GLOBAL';
export type MerchantCategory = 'all' | 'general' | 'classifieds' | 'fashion' | 'tools' | 'auto' | 'lifestyle' | 'sourcing';
export type SortMode = 'total_asc' | 'price_asc' | 'discount_desc' | 'rating_desc';
export type DisplayCurrency = 'CHF' | 'EUR';

export interface ExchangeRates {
  EUR_CHF: number;
  USD_CHF: number;
  updatedAt: string | null;
  source: string;
}

export interface ProductOffer {
  id: string;
  title: string;
  merchant: string;
  country: CountryCode;
  countryName: string;
  countryFlag: string;
  originalPrice: number;
  originalCurrency: string;
  priceChf: number;
  oldPriceChf: number | null;
  discountPct: number;
  promoTag: string | null;
  isPromo: boolean;
  shippingText: string;
  shippingChf: number;
  estimatedVatChf: number;
  totalChf: number;
  rating: number | null;
  reviews: number | null;
  thumbnail: string | null;
  link: string;
  isDemo: boolean;
}

export interface DirectMerchantLink {
  id: string;
  name: string;
  country: CountryCode;
  category: Exclude<MerchantCategory, 'all'>;
  badge: string;
  color: string;
  url: string;
}

export interface SearchResponse {
  query: string;
  mode: 'live' | 'demo';
  fx: ExchangeRates;
  countriesQueried: string[];
  count: number;
  offers: ProductOffer[];
  directMerchantLinks: DirectMerchantLink[];
  errors: string[];
}

export interface AiAnalysisResult {
  mode: string;
  visionConfigured: boolean;
  needsVisionKey: boolean;
  optimizedQuery: string;
  detectedCategory: Exclude<MerchantCategory, 'all'>;
  detectedCodes: string[];
  suggestions: string[];
  followUpQuestions: string[];
  recommendedStores: string[];
  summary: string;
  aiError?: string;
}
