import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowDownWideNarrow,
  ArrowLeft,
  ArrowUp,
  Bookmark,
  Bot,
  Camera,
  Check,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Flame,
  Globe,
  History,
  KeyRound,
  Mic,
  MicOff,
  Package,
  RefreshCw,
  Search,
  ShoppingBag,
  Sparkles,
  Star,
  Tag,
  Trash2,
  TrendingDown,
  X,
} from 'lucide-react';
import { AiSearchPanel } from './components/AiSearchPanel';
import type {
  AiAnalysisResult,
  CountryCode,
  DirectMerchantLink,
  DisplayCurrency,
  ExchangeRates,
  MerchantCategory,
  ProductOffer,
  SearchResponse,
  SortMode,
} from './types/market';

const COUNTRY_OPTIONS: { code: CountryCode; label: string; flag: string }[] = [
  { code: 'CH', label: 'Suisse', flag: '🇨🇭' },
  { code: 'FR', label: 'France', flag: '🇫🇷' },
  { code: 'DE', label: 'Allemagne', flag: '🇩🇪' },
  { code: 'IT', label: 'Italie', flag: '🇮🇹' },
  { code: 'AT', label: 'Autriche', flag: '🇦🇹' },
];

const QUICK_IDEAS = [
  'jouets en bois petit train électrique',
  'Nike Air Max 90',
  'perceuse visseuse Makita 18V',
  'chaussures randonnée Salomon',
  'veste The North Face homme',
  'meuleuse Bosch Professional',
  'machine à café DeLonghi',
  'pneus hiver 205 55 R16',
];

const STORE_CATEGORIES: { id: MerchantCategory; label: string }[] = [
  { id: 'all', label: 'Tous les sites' },
  { id: 'classifieds', label: 'Petites Annonces, Occasion & Seconde Main' },
  { id: 'auto', label: 'Pièces Auto, Pneus & Garage' },
  { id: 'fashion', label: 'Chaussures, Mode & Grandes Marques' },
  { id: 'tools', label: 'Outillage Pro & Bricolage' },
  { id: 'general', label: 'Généralistes & Tech' },
  { id: 'lifestyle', label: 'Maison, Sport & Jouets' },
  { id: 'sourcing', label: 'B2B, Grossistes & Sourcing' },
];

const HISTORY_STORAGE_KEY = 'lm_marquet_history_v1';
const SAVED_STORAGE_KEY = 'lm_marquet_saved_v1';
const API_KEY_STORAGE_KEY = 'lm_marquet_serpapi_key_v1';
const SERPER_KEY_STORAGE_KEY = 'lm_marquet_serper_key_v1';
const GEMINI_KEY_STORAGE_KEY = 'lm_marquet_gemini_key_v1';
const PAGE_SIZE = 20;

interface ApiQuotaItem {
  configured: boolean;
  remaining: number | null;
  total: number | null;
  used: number;
  unit?: string;
  source?: string;
  error?: string;
}

interface ApiQuotasState {
  updatedAt?: string;
  serpapi: ApiQuotaItem;
  serper: ApiQuotaItem;
  ebay: ApiQuotaItem;
  gemini: ApiQuotaItem;
  aliexpress: ApiQuotaItem;
}

const STOP_WORDS = new Set([
  'pour',
  'avec',
  'sans',
  'dans',
  'chez',
  'sur',
  'une',
  'des',
  'les',
  'femme',
  'homme',
  'enfant',
  'prix',
  'meilleur',
  'promo',
  'marque',
  'bicolore',
  'elegant',
  'élégant',
  'trouve',
  'moi',
]);

function findBestPhotoMatch(
  offers: ProductOffer[],
  queryText: string,
  aiAnalysis: AiAnalysisResult | null
): { offer: ProductOffer; rank: number; score: number } | null {
  if (!offers.length) return null;
  const sourceText = [
    aiAnalysis?.optimizedQuery || '',
    aiAnalysis?.summary || '',
    queryText || '',
  ]
    .join(' ')
    .trim();
  if (!sourceText) return null;

  const rawTokens = sourceText
    .replace(/[^\p{L}\p{N}\s-]/gu, ' ')
    .split(/\s+/)
    .filter((t) => t.length >= 3 && !STOP_WORDS.has(t.toLowerCase()));

  const brandTokens = Array.from(
    new Set(rawTokens.filter((t) => /^[A-ZÀ-Ý0-9]/.test(t)).map((t) => t.toLowerCase()))
  );
  const allTokens = Array.from(new Set(rawTokens.map((t) => t.toLowerCase())));
  const codes = (aiAnalysis?.detectedCodes || []).map((c) => c.toLowerCase());

  if (!allTokens.length && !codes.length) return null;

  let best: { offer: ProductOffer; rank: number; score: number } | null = null;
  offers.forEach((offer, idx) => {
    const hay = `${offer.title} ${offer.merchant}`.toLowerCase();
    let score = 0;
    for (const code of codes) {
      if (hay.includes(code)) score += 10;
    }
    for (const bt of brandTokens) {
      if (hay.includes(bt)) score += 4;
    }
    for (const tk of allTokens) {
      if (hay.includes(tk)) score += 1.5;
    }
    if (score > 0 && (!best || score > best.score)) {
      best = { offer, rank: idx + 1, score };
    }
  });

  return best;
}

function getPaginationItems(currentPage: number, totalPages: number): (number | 'ellipsis')[] {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, i) => i + 1);
  }
  if (currentPage <= 3) {
    return [1, 2, 3, 4, 'ellipsis', totalPages];
  }
  if (currentPage >= totalPages - 2) {
    return [1, 'ellipsis', totalPages - 3, totalPages - 2, totalPages - 1, totalPages];
  }
  return [1, 'ellipsis', currentPage - 1, currentPage, currentPage + 1, 'ellipsis', totalPages];
}

export default function App() {
  const [query, setQuery] = useState('');
  const [selectedCountries, setSelectedCountries] = useState<CountryCode[]>([
    'CH',
    'FR',
  ]);
  const [promoOnly, setPromoOnly] = useState(false);
  const [storeCategory, setStoreCategory] = useState<MerchantCategory>('all');
  const [sort, setSort] = useState<SortMode>('total_asc');
  const [currency, setCurrency] = useState<DisplayCurrency>('CHF');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<SearchResponse | null>(null);
  const [pastComparisons, setPastComparisons] = useState<SearchResponse[]>([]);
  const [baseMerchants, setBaseMerchants] = useState<DirectMerchantLink[]>([]);
  const [fxInfo, setFxInfo] = useState<ExchangeRates | null>(null);
  const [serverLive, setServerLive] = useState<boolean>(false);
  const [quotas, setQuotas] = useState<ApiQuotasState | null>(null);
  const [currentPage, setCurrentPage] = useState<number>(1);

  const [history, setHistory] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(HISTORY_STORAGE_KEY);
      return raw ? (JSON.parse(raw) as string[]) : [];
    } catch {
      return [];
    }
  });

  const [savedOffers, setSavedOffers] = useState<ProductOffer[]>(() => {
    try {
      const raw = localStorage.getItem(SAVED_STORAGE_KEY);
      return raw ? (JSON.parse(raw) as ProductOffer[]) : [];
    } catch {
      return [];
    }
  });

  const [serpApiKey, setSerpApiKey] = useState<string>(() => {
    try {
      return localStorage.getItem(API_KEY_STORAGE_KEY) || '';
    } catch {
      return '';
    }
  });
  const [serperKey, setSerperKey] = useState<string>(() => {
    try {
      return localStorage.getItem(SERPER_KEY_STORAGE_KEY) || '';
    } catch {
      return '';
    }
  });
  const [geminiKey, setGeminiKey] = useState<string>(() => {
    try {
      return localStorage.getItem(GEMINI_KEY_STORAGE_KEY) || '';
    } catch {
      return '';
    }
  });
  const [showKeyModal, setShowKeyModal] = useState(false);
  const [keyDraft, setKeyDraft] = useState(serpApiKey);
  const [serperDraft, setSerperDraft] = useState(serperKey);
  const [geminiDraft, setGeminiDraft] = useState(geminiKey);
  const [showSavedDrawer, setShowSavedDrawer] = useState(false);

  // État Agent IA, Voix & Reconnaissance Image/Code-barres
  const [showAiPanel, setShowAiPanel] = useState(false);
  const [aiAnalyzing, setAiAnalyzing] = useState(false);
  const [aiAnalysis, setAiAnalysis] = useState<AiAnalysisResult | null>(null);
  const [aiImagePreview, setAiImagePreview] = useState<string | null>(null);
  const [aiStatusNote, setAiStatusNote] = useState<string | null>(null);
  const [listeningVoice, setListeningVoice] = useState(false);

  const searchInputRef = useRef<HTMLInputElement>(null);
  const searchSectionRef = useRef<HTMLElement>(null);
  const comparatifSectionRef = useRef<HTMLElement>(null);
  const directSectionRef = useRef<HTMLElement>(null);
  const quickCameraInputRef = useRef<HTMLInputElement>(null);
  const speechRecRef = useRef<{ stop: () => void } | null>(null);

  const pushToPastComparisons = (snapshot: SearchResponse | null) => {
    if (!snapshot) return;
    setPastComparisons((prev) => {
      if (prev.length > 0 && prev[0].query.toLowerCase() === snapshot.query.toLowerCase()) {
        return prev;
      }
      return [snapshot, ...prev].slice(0, 12);
    });
  };

  const refreshQuotas = async (
    sApi = serpApiKey,
    sSerper = serperKey,
    sGemini = geminiKey
  ) => {
    try {
      const headers: Record<string, string> = {};
      if (sApi.trim()) headers['x-serpapi-key'] = sApi.trim();
      if (sSerper.trim()) headers['x-serper-key'] = sSerper.trim();
      if (sGemini.trim()) headers['x-gemini-key'] = sGemini.trim();
      const res = await fetch('/api/quotas', { headers });
      if (res.ok) {
        const q = (await res.json()) as ApiQuotasState;
        setQuotas(q);
      }
    } catch {
      // Ignore transient quota fetch error
    }
  };

  const handleGoBackComparison = () => {
    if (pastComparisons.length === 0) return;
    const [previous, ...rest] = pastComparisons;
    setPastComparisons(rest);
    setQuery(previous.query);
    setData(previous);
    setCurrentPage(1);
    setError(null);
  };

  const handleClearSearch = () => {
    pushToPastComparisons(data);
    setQuery('');
    setData(null);
    setCurrentPage(1);
    setError(null);
    searchInputRef.current?.focus();
  };

  const handleClearHistoryAndBar = () => {
    pushToPastComparisons(data);
    setHistory([]);
    localStorage.removeItem(HISTORY_STORAGE_KEY);
    setQuery('');
    setData(null);
    setCurrentPage(1);
    setError(null);
    searchInputRef.current?.focus();
  };

  const scrollToDirectConnectors = () => {
    directSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const scrollToTopSearch = () => {
    searchSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    setTimeout(() => searchInputRef.current?.focus(), 300);
  };

  const runSearch = async (
    targetQuery = query,
    countries = selectedCountries,
    onlyPromo = promoOnly,
    sortMode = sort,
    customKey = serpApiKey,
    isNewSearch = true,
    customSerperKey = serperKey
  ) => {
    const cleanQ = targetQuery.trim();
    if (!cleanQ) return;

    // À chaque nouvelle recherche, on archive le comparatif actuel (pour "Retour") et on repart à vide
    if (isNewSearch) {
      pushToPastComparisons(data);
      setData(null);
    }

    setLoading(true);
    setError(null);

    try {
      const params = new URLSearchParams({
        q: cleanQ,
        countries: countries.join(','),
        promoOnly: onlyPromo ? '1' : '0',
        sort: sortMode,
      });
      const headers: Record<string, string> = {};
      if (customKey.trim()) {
        headers['x-serpapi-key'] = customKey.trim();
      }
      if (customSerperKey.trim()) {
        headers['x-serper-key'] = customSerperKey.trim();
      }
      const res = await fetch(`/api/search?${params.toString()}`, { headers });
      const json = (await res.json()) as SearchResponse & { error?: string };
      if (!res.ok) {
        throw new Error(json.error || 'Impossible de lancer la recherche.');
      }
      setData(json);
      setCurrentPage(1);
      setFxInfo(json.fx);
      void refreshQuotas(customKey, customSerperKey, geminiKey);

      setHistory((prev) => {
        const next = [cleanQ, ...prev.filter((h) => h.toLowerCase() !== cleanQ.toLowerCase())].slice(
          0,
          8
        );
        localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(next));
        return next;
      });
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Serveur indisponible. Lancez `npm run server`.'
      );
    } finally {
      setLoading(false);
    }
  };

  // Chargement initial : état vide (aucune recherche lancée), mais taux de change + 94 connecteurs directs prêts
  useEffect(() => {
    fetch('/api/health')
      .then((r) => r.json())
      .then((h) => {
        if (h?.fx) setFxInfo(h.fx);
        setServerLive(
          Boolean(
            h?.serpapiConfigured ||
              h?.serperConfigured ||
              h?.ebayConfigured ||
              h?.aliexpressConfigured
          )
        );
      })
      .catch(() => {});

    fetch('/api/merchants')
      .then((r) => r.json())
      .then((m) => {
        if (Array.isArray(m?.merchants)) setBaseMerchants(m.merchants);
      })
      .catch(() => {});

    void refreshQuotas();
  }, []);

  // Rafraîchit la liste de connecteurs directs selon les pays cochés même quand le comparatif est vide
  useEffect(() => {
    const params = new URLSearchParams({
      q: query.trim(),
      countries: selectedCountries.join(','),
    });
    fetch(`/api/merchants?${params.toString()}`)
      .then((r) => r.json())
      .then((m) => {
        if (Array.isArray(m?.merchants)) setBaseMerchants(m.merchants);
      })
      .catch(() => {});
  }, [selectedCountries, query]);

  const toggleCountry = (code: CountryCode) => {
    setSelectedCountries((prev) => {
      const exists = prev.includes(code);
      if (exists && prev.length === 1) return prev; // garde au moins 1 pays
      const next = exists ? prev.filter((c) => c !== code) : [...prev, code];
      if (data || query.trim()) {
        void runSearch(query, next, promoOnly, sort, serpApiKey, false);
      }
      return next;
    });
  };

  const formatMoney = (chfAmount: number) => {
    const activeFx = data?.fx ?? fxInfo;
    if (!activeFx) return `${chfAmount.toFixed(2)} CHF`;
    if (currency === 'EUR') {
      const eur = chfAmount / Math.max(0.1, activeFx.EUR_CHF);
      return `${eur.toFixed(2)} €`;
    }
    return `${chfAmount.toFixed(2)} CHF`;
  };

  const handleOpenOfferLink = async (
    e: React.MouseEvent<HTMLAnchorElement>,
    offer: ProductOffer
  ) => {
    if (!offer.link.startsWith('/api/go') || (!serperKey.trim() && !serpApiKey.trim())) {
      return;
    }
    e.preventDefault();
    const popup = window.open('', '_blank');
    try {
      const qs = new URLSearchParams(offer.link.split('?')[1] || '');
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (serpApiKey.trim()) headers['x-serpapi-key'] = serpApiKey.trim();
      if (serperKey.trim()) headers['x-serper-key'] = serperKey.trim();
      const res = await fetch('/api/resolve-offer', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          token: qs.get('token') || '',
          merchant: qs.get('merchant') || offer.merchant,
          title: qs.get('title') || offer.title,
          country: qs.get('country') || offer.country,
        }),
      });
      const json = (await res.json()) as { url?: string };
      const target = json?.url || offer.link;
      if (popup) {
        popup.location.replace(target);
      } else {
        window.open(target, '_blank', 'noopener,noreferrer');
      }
    } catch {
      if (popup) {
        popup.location.replace(offer.link);
      } else {
        window.open(offer.link, '_blank', 'noopener,noreferrer');
      }
    }
  };

  const toggleSaveOffer = (offer: ProductOffer) => {
    setSavedOffers((prev) => {
      const exists = prev.some((o) => o.id === offer.id);
      const next = exists ? prev.filter((o) => o.id !== offer.id) : [offer, ...prev].slice(0, 30);
      localStorage.setItem(SAVED_STORAGE_KEY, JSON.stringify(next));
      return next;
    });
  };

  const bestOffer = useMemo(() => (data?.offers.length ? data.offers[0] : null), [data]);
  const photoMatch = useMemo(() => {
    if (!data || (!aiImagePreview && !aiAnalysis)) return null;
    return findBestPhotoMatch(data.offers, data.query, aiAnalysis);
  }, [data, aiImagePreview, aiAnalysis]);
  const totalPages = useMemo(
    () => (data ? Math.max(1, Math.ceil(data.offers.length / PAGE_SIZE)) : 1),
    [data]
  );
  const paginatedOffers = useMemo(() => {
    if (!data) return [];
    const start = (currentPage - 1) * PAGE_SIZE;
    return data.offers.slice(start, start + PAGE_SIZE);
  }, [data, currentPage]);

  const handlePageChange = (page: number) => {
    const safePage = Math.max(1, Math.min(totalPages, page));
    if (safePage === currentPage) return;
    setCurrentPage(safePage);
    comparatifSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const activeMerchants = useMemo(
    () => (data ? data.directMerchantLinks : baseMerchants),
    [data, baseMerchants]
  );

  const filteredMerchants = useMemo(() => {
    if (storeCategory === 'all') return activeMerchants;
    return activeMerchants.filter((m) => m.category === storeCategory);
  }, [activeMerchants, storeCategory]);

  const handleOpenTop5Stores = () => {
    const priorityIds = ['galaxus', 'amazon-de', 'amazon-fr', 'aliexpress', 'brack'];
    const toOpen = activeMerchants.filter((m) => priorityIds.includes(m.id)).slice(0, 5);
    toOpen.forEach((m) => window.open(m.url, '_blank', 'noopener,noreferrer'));
  };

  const detectBarcodeFromDataUrl = async (dataUrl: string): Promise<string> => {
    try {
      const BarcodeDetectorCtor = (
        window as unknown as {
          BarcodeDetector?: new (opts: { formats: string[] }) => {
            detect: (img: ImageBitmap) => Promise<Array<{ rawValue?: string }>>;
          };
        }
      ).BarcodeDetector;
      if (!BarcodeDetectorCtor) return '';
      const blob = await (await fetch(dataUrl)).blob();
      const bitmap = await createImageBitmap(blob);
      const detector = new BarcodeDetectorCtor({
        formats: ['ean_13', 'ean_8', 'upc_a', 'upc_e', 'code_128', 'code_39', 'qr_code'],
      });
      const codes = await detector.detect(bitmap);
      bitmap.close?.();
      return codes.find((c) => c.rawValue)?.rawValue || '';
    } catch {
      return '';
    }
  };

  const extractOcrText = async (dataUrl: string): Promise<string> => {
    try {
      const { createWorker } = await import('tesseract.js');
      const worker = await createWorker('fra+eng');
      const result = await worker.recognize(dataUrl);
      await worker.terminate();

      const confidence = Number(result?.data?.confidence ?? 0);
      const cleaned = String(result?.data?.text || '')
        .replace(/[^\p{L}\p{N}\s\-./]/gu, ' ')
        .replace(/\s+/g, ' ')
        .trim();

      if (!cleaned || confidence < 58) return '';
      const nonSpace = cleaned.replace(/\s+/g, '');
      const alnum = cleaned.replace(/[^A-Za-zÀ-ÿ0-9]/g, '');
      const hasRealWord = /[A-Za-zÀ-ÿ0-9]{3,}/.test(cleaned);
      if (!hasRealWord || nonSpace.length === 0 || alnum.length / nonSpace.length < 0.65) {
        return '';
      }
      return cleaned.slice(0, 450);
    } catch {
      return '';
    }
  };

  const handleAiAnalyze = async ({
    text = query,
    imageDataUrl = aiImagePreview,
    autoSearch = false,
  }: {
    text?: string;
    imageDataUrl?: string | null;
    autoSearch?: boolean;
  }) => {
    setShowAiPanel(true);
    setAiAnalyzing(true);
    setAiStatusNote(null);

    let barcode = '';
    let ocrText = '';
    if (imageDataUrl) {
      setAiImagePreview(imageDataUrl);
      setAiStatusNote('Analyse de l’image (code-barres, numéros, références et objet)…');
      barcode = await detectBarcodeFromDataUrl(imageDataUrl);
      ocrText = await extractOcrText(imageDataUrl);
      if (barcode || ocrText) {
        setAiStatusNote(
          [
            barcode ? `Code-barres détecté : ${barcode}` : '',
            ocrText ? `Texte/références lus : ${ocrText.slice(0, 80)}` : '',
          ]
            .filter(Boolean)
            .join(' • ')
        );
      }
    }

    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (geminiKey.trim()) headers['x-gemini-key'] = geminiKey.trim();

      const res = await fetch('/api/ai/analyze', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          text: text || '',
          ocrText,
          barcode,
          imageDataUrl: imageDataUrl || '',
        }),
      });
      const result = (await res.json()) as AiAnalysisResult;
      setAiAnalysis(result);
      if (imageDataUrl && !barcode && !ocrText) {
        setAiStatusNote(
          result.mode === 'gemini-vision'
            ? 'Photo analysée par Vision IA.'
            : null
        );
      }
      if (result.detectedCategory) {
        setStoreCategory(result.detectedCategory);
      }
      if (autoSearch && result.optimizedQuery) {
        setQuery(result.optimizedQuery);
        void runSearch(result.optimizedQuery);
      } else if (barcode || ocrText) {
        if (!query.trim() && result.optimizedQuery) {
          setQuery(result.optimizedQuery);
        }
      }
    } catch {
      setAiStatusNote('Impossible de contacter l’assistant IA du serveur.');
    } finally {
      setAiAnalyzing(false);
      void refreshQuotas();
    }
  };

  const handleToggleVoiceSearch = () => {
    if (listeningVoice && speechRecRef.current) {
      speechRecRef.current.stop();
      setListeningVoice(false);
      return;
    }

    const win = window as unknown as {
      SpeechRecognition?: new () => {
        lang: string;
        interimResults: boolean;
        maxAlternatives: number;
        onresult: ((ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
        onerror: (() => void) | null;
        onend: (() => void) | null;
        start: () => void;
        stop: () => void;
      };
      webkitSpeechRecognition?: new () => {
        lang: string;
        interimResults: boolean;
        maxAlternatives: number;
        onresult: ((ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
        onerror: (() => void) | null;
        onend: (() => void) | null;
        start: () => void;
        stop: () => void;
      };
    };

    const Rec = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!Rec) {
      setError('Votre navigateur ne supporte pas la dictée vocale (utilisez Chrome ou Edge).');
      return;
    }

    const recognition = new Rec();
    recognition.lang = 'fr-CH';
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;
    speechRecRef.current = recognition;

    recognition.onresult = (ev) => {
      const transcript = ev.results?.[0]?.[0]?.transcript?.trim() || '';
      if (transcript) {
        setQuery(transcript);
        void handleAiAnalyze({ text: transcript, imageDataUrl: null, autoSearch: true });
      }
    };
    recognition.onerror = () => {
      setListeningVoice(false);
    };
    recognition.onend = () => {
      setListeningVoice(false);
    };

    setListeningVoice(true);
    recognition.start();
  };

  // Permet de coller directement une capture / photo avec Ctrl+V
  useEffect(() => {
    const onPaste = (ev: ClipboardEvent) => {
      const items = ev.clipboardData?.items;
      if (!items) return;
      for (const item of items) {
        if (item.type.startsWith('image/')) {
          const file = item.getAsFile();
          if (file) {
            const reader = new FileReader();
            reader.onload = () => {
              if (typeof reader.result === 'string') {
                void handleAiAnalyze({ text: query, imageDataUrl: reader.result, autoSearch: false });
              }
            };
            reader.readAsDataURL(file);
            break;
          }
        }
      }
    };
    window.addEventListener('paste', onPaste);
    return () => window.removeEventListener('paste', onPaste);
  });

  const handleSaveApiKey = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = keyDraft.trim();
    const cleanedSerper = serperDraft.trim();
    const cleanedGem = geminiDraft.trim();
    setSerpApiKey(cleaned);
    setSerperKey(cleanedSerper);
    setGeminiKey(cleanedGem);
    localStorage.setItem(API_KEY_STORAGE_KEY, cleaned);
    localStorage.setItem(SERPER_KEY_STORAGE_KEY, cleanedSerper);
    localStorage.setItem(GEMINI_KEY_STORAGE_KEY, cleanedGem);
    setShowKeyModal(false);
    void refreshQuotas(cleaned, cleanedSerper, cleanedGem);
    if (query.trim()) {
      void runSearch(query, selectedCountries, promoOnly, sort, cleaned, false, cleanedSerper);
    }
  };

  return (
    <div className="app-container">
      {/* EN-TÊTE */}
      <header className="topbar">
        <div className="brand">
          <div className="brand-logo">
            <ShoppingBag size={22} />
          </div>
          <div>
            <h1>LM-Marquet</h1>
            <p>Comparateur Universel • Suisse &amp; Pays Voisins (FR, DE, IT, AT)</p>
          </div>
        </div>

        <div className="topbar-actions">
          <span
            className={`pill-stat ${
              (data ? data.mode === 'live' : serverLive || Boolean(serpApiKey))
                ? 'pill-live'
                : 'pill-demo'
            }`}
          >
            <Sparkles size={13} />
            {(data ? data.mode === 'live' : serverLive || Boolean(serpApiKey))
              ? 'Prix 100% Temps Réel'
              : 'Mode Aperçu Démo'}
          </span>
          {(data?.fx || fxInfo) && (
            <span className="pill-stat" title={`Source taux : ${(data?.fx ?? fxInfo)?.source}`}>
              <Globe size={13} color="#38bdf8" />
              1 € = {(data?.fx ?? fxInfo)?.EUR_CHF} CHF
            </span>
          )}
          {pastComparisons.length > 0 && (
            <button
              className="btn btn-active"
              onClick={handleGoBackComparison}
              title="Revenir au comparatif précédent"
            >
              <ArrowLeft size={15} /> Retour ({pastComparisons.length})
            </button>
          )}
          {activeMerchants.length > 0 && (
            <button className="btn btn-active" onClick={scrollToDirectConnectors}>
              <ArrowDown size={15} /> Connecteurs Directs ({activeMerchants.length})
            </button>
          )}
          <button className="btn" onClick={() => setShowSavedDrawer((s) => !s)}>
            <Bookmark size={15} color="#fbbf24" /> Favoris ({savedOffers.length})
          </button>
          <button
            className={`btn ${serpApiKey || serperKey ? 'btn-active' : ''}`}
            onClick={() => {
              setKeyDraft(serpApiKey);
              setSerperDraft(serperKey);
              setGeminiDraft(geminiKey);
              setShowKeyModal(true);
            }}
          >
            <KeyRound size={15} /> {serpApiKey || serperKey ? 'Clés Live / IA' : 'Activer Prix Live'}
          </button>
        </div>
      </header>

      {/* COMPTEURS DE REQUÊTES PAR API */}
      {quotas && (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            flexWrap: 'wrap',
            marginBottom: 14,
            padding: '8px 12px',
            borderRadius: 12,
            background: 'rgba(15, 23, 42, 0.72)',
            border: '1px solid var(--panel-border)',
            fontSize: '0.76rem',
          }}
        >
          <span style={{ color: 'var(--muted)', fontWeight: 700, marginRight: 2 }}>
            Compteurs API :
          </span>
          {(
            [
              { key: 'serper', label: 'Serper.dev', item: quotas.serper },
              { key: 'serpapi', label: 'SerpApi', item: quotas.serpapi },
              { key: 'ebay', label: 'eBay', item: quotas.ebay },
              { key: 'gemini', label: 'Gemini IA', item: quotas.gemini },
              ...(quotas.aliexpress.configured
                ? [{ key: 'aliexpress', label: 'AliExpress', item: quotas.aliexpress }]
                : []),
            ] as const
          ).map(({ key, label, item }) => {
            const isOut = item.configured && item.remaining === 0;
            const isLow =
              item.configured &&
              item.remaining !== null &&
              item.remaining > 0 &&
              item.remaining <= 25;
            const borderColor = !item.configured
              ? 'rgba(148, 163, 184, 0.2)'
              : isOut
              ? 'rgba(244, 63, 94, 0.55)'
              : isLow
              ? 'rgba(245, 158, 11, 0.55)'
              : 'rgba(16, 185, 129, 0.45)';
            const textColor = !item.configured
              ? '#94a3b8'
              : isOut
              ? '#fda4af'
              : isLow
              ? '#fde68a'
              : '#6ee7b7';

            let valueLabel = 'Non configurée';
            if (item.configured) {
              if (item.remaining !== null && item.total !== null) {
                valueLabel = `${item.remaining} / ${item.total}${item.unit ? ` (${item.unit})` : ''}`;
              } else if (item.remaining !== null) {
                valueLabel = `${item.remaining} rest.${item.unit ? ` (${item.unit})` : ''}`;
              } else {
                valueLabel = `${item.used} util.${item.unit ? ` (${item.unit})` : ''}`;
              }
            }

            return (
              <button
                key={key}
                type="button"
                onClick={() => {
                  setKeyDraft(serpApiKey);
                  setSerperDraft(serperKey);
                  setGeminiDraft(geminiKey);
                  setShowKeyModal(true);
                }}
                title={`Cliquer pour configurer ${label}`}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  padding: '4px 10px',
                  borderRadius: 999,
                  background: 'rgba(15, 23, 42, 0.9)',
                  border: `1px solid ${borderColor}`,
                  color: textColor,
                  cursor: 'pointer',
                  fontSize: '0.75rem',
                  fontWeight: 700,
                }}
              >
                <span style={{ color: '#e2e8f0' }}>{label} :</span>
                <span>{valueLabel}</span>
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => void refreshQuotas()}
            title="Actualiser les compteurs API"
            style={{
              marginLeft: 'auto',
              background: 'transparent',
              border: 'none',
              color: '#94a3b8',
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: 4,
              fontSize: '0.74rem',
            }}
          >
            <RefreshCw size={12} /> Actualiser
          </button>
        </div>
      )}

      {/* BARRE DE RECHERCHE UNIVERSELLE */}
      <section ref={searchSectionRef} id="search-top" className="search-hero">
        <form
          className="search-form"
          onSubmit={(e) => {
            e.preventDefault();
            void runSearch();
          }}
        >
          <div className="search-input-wrap">
            <Search size={19} className="search-icon" />
            <input
              ref={searchInputRef}
              type="text"
              className="search-input"
              style={{ paddingRight: query ? 44 : 16 }}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Recherchez absolument tout (ex: jouets en bois petit train électrique, Dyson, iPhone, perceuse...)"
            />
            {query && (
              <button
                type="button"
                onClick={handleClearSearch}
                title="Effacer la recherche"
                style={{
                  position: 'absolute',
                  right: 10,
                  background: 'rgba(148, 163, 184, 0.16)',
                  border: 'none',
                  color: '#cbd5e1',
                  borderRadius: 8,
                  width: 28,
                  height: 28,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer',
                }}
              >
                <X size={15} />
              </button>
            )}
          </div>
          {pastComparisons.length > 0 && (
            <button
              type="button"
              className="btn"
              onClick={handleGoBackComparison}
              title="Revenir sur le comparatif précédent"
            >
              <ArrowLeft size={16} /> Retour
            </button>
          )}
          {query && (
            <button
              type="button"
              className="btn"
              onClick={handleClearSearch}
              title="Effacer le texte de recherche"
            >
              <X size={16} /> Effacer
            </button>
          )}
          <button
            type="button"
            className={`btn ${listeningVoice ? 'btn-active' : ''}`}
            style={listeningVoice ? { borderColor: '#f43f5e', color: '#fda4af' } : undefined}
            onClick={handleToggleVoiceSearch}
            title="Recherche vocale au microphone"
          >
            {listeningVoice ? <MicOff size={16} /> : <Mic size={16} color="#38bdf8" />}
            {listeningVoice ? 'Écoute…' : 'Voix'}
          </button>
          <input
            ref={quickCameraInputRef}
            type="file"
            accept="image/*"
            capture="environment"
            style={{ display: 'none' }}
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) {
                const reader = new FileReader();
                reader.onload = () => {
                  if (typeof reader.result === 'string') {
                    void handleAiAnalyze({ text: query, imageDataUrl: reader.result, autoSearch: false });
                  }
                };
                reader.readAsDataURL(file);
              }
              e.target.value = '';
            }}
          />
          <button
            type="button"
            className="btn"
            onClick={() => quickCameraInputRef.current?.click()}
            title="Rechercher avec une photo, caméra, code-barres ou numéro"
          >
            <Camera size={16} color="#34d399" /> Photo
          </button>
          <button
            type="button"
            className={`btn ${showAiPanel ? 'btn-active' : ''}`}
            onClick={() => setShowAiPanel((v) => !v)}
            title="Assistant IA pour préciser votre recherche"
          >
            <Bot size={16} color="#c084fc" /> Agent IA
          </button>
          <button type="submit" className="btn btn-primary" disabled={loading || !query.trim()}>
            {loading ? <RefreshCw size={17} className="spin" /> : <Search size={17} />}
            {loading ? 'Recherche…' : 'Comparer les prix'}
          </button>
        </form>

        <div className="filters-row">
          <div className="chip-group">
            {COUNTRY_OPTIONS.map((c) => {
              const active = selectedCountries.includes(c.code);
              return (
                <button
                  key={c.code}
                  type="button"
                  className={`chip ${active ? 'selected' : ''}`}
                  onClick={() => toggleCountry(c.code)}
                >
                  <span>{c.flag}</span>
                  <span>{c.label}</span>
                  {active && <Check size={12} />}
                </button>
              );
            })}
            <button
              type="button"
              className={`chip ${promoOnly ? 'promo-selected' : ''}`}
              onClick={() => {
                const next = !promoOnly;
                setPromoOnly(next);
                if (data || query.trim()) {
                  void runSearch(query, selectedCountries, next, sort, serpApiKey, false);
                }
              }}
            >
              <Flame size={13} /> Promos uniquement
            </button>
          </div>

          <div className="chip-group">
            <select
              className="select-control"
              value={sort}
              onChange={(e) => {
                const nextSort = e.target.value as SortMode;
                setSort(nextSort);
                if (data || query.trim()) {
                  void runSearch(query, selectedCountries, promoOnly, nextSort, serpApiKey, false);
                }
              }}
            >
              <option value="total_asc">Tri : Prix final rendu CH (croissant)</option>
              <option value="price_asc">Tri : Prix affiché (croissant)</option>
              <option value="discount_desc">Tri : Meilleures promotions (%)</option>
              <option value="rating_desc">Tri : Meilleures notes</option>
            </select>

            <button
              type="button"
              className="btn"
              style={{ padding: '6px 12px', fontSize: '0.8rem' }}
              onClick={() => setCurrency((c) => (c === 'CHF' ? 'EUR' : 'CHF'))}
            >
              Devise : <strong>{currency}</strong>
            </button>
          </div>
        </div>

        <div className="suggestions-row">
          <span>Idées sans limite :</span>
          {QUICK_IDEAS.map((idea) => (
            <button
              key={idea}
              type="button"
              className="suggestion-link"
              onClick={() => {
                setQuery(idea);
                void runSearch(idea);
              }}
            >
              {idea}
            </button>
          ))}
        </div>

        {history.length > 0 && (
          <div className="suggestions-row" style={{ marginTop: 8 }}>
            <History size={13} />
            <span>Récent :</span>
            {history.map((item) => (
              <button
                key={item}
                type="button"
                className="suggestion-link"
                onClick={() => {
                  setQuery(item);
                  void runSearch(item);
                }}
              >
                {item}
              </button>
            ))}
            <button
              type="button"
              className="btn"
              onClick={handleClearHistoryAndBar}
              style={{
                padding: '4px 10px',
                fontSize: '0.75rem',
                borderColor: 'rgba(244, 63, 94, 0.45)',
                color: '#fda4af',
              }}
              title="Vider tout l'historique et effacer la barre de recherche"
            >
              <Trash2 size={13} /> Vider historique &amp; barre
            </button>
          </div>
        )}
      </section>

      {error && (
        <div
          className="demo-banner"
          style={{
            background: 'rgba(244, 63, 94, 0.14)',
            borderColor: 'rgba(244, 63, 94, 0.45)',
            color: '#fda4af',
          }}
        >
          <span>⚠️ {error}</span>
        </div>
      )}

      {data?.mode === 'demo' && (
        <div className="demo-banner">
          <div>
            <strong>Mode Aperçu Démo actif</strong> — Les montants ci-dessous illustrent le tri et le calcul TVA/livraison vers la Suisse. Les liens marchands en bas et sur chaque carte pointent directement vers les vraies recherches sur chaque site. Ajoutez une clé <code>SerpApi</code> pour des prix et promotions 100 % en temps réel.
          </div>
          <button
            className="btn btn-active"
            onClick={() => {
              setKeyDraft(serpApiKey);
              setShowKeyModal(true);
            }}
          >
            <KeyRound size={14} /> Brancher SerpApi
          </button>
        </div>
      )}

      {/* PANNEAU AGENT IA (VOIX, PHOTO, RÉFÉRENCES & PRÉCISION) */}
      {showAiPanel && (
        <AiSearchPanel
          currentQuery={query}
          geminiKey={geminiKey}
          aiAnalysis={aiAnalysis}
          analyzing={aiAnalyzing}
          imagePreview={aiImagePreview}
          statusNote={aiStatusNote}
          onAnalyzeRequest={handleAiAnalyze}
          onSelectQuery={(selectedQ, cat) => {
            setQuery(selectedQ);
            if (cat) setStoreCategory(cat);
            void runSearch(selectedQ);
          }}
          onClearImage={() => {
            setAiImagePreview(null);
            setAiStatusNote(null);
          }}
          onOpenKeysModal={() => {
            setKeyDraft(serpApiKey);
            setGeminiDraft(geminiKey);
            setShowKeyModal(true);
          }}
          onClose={() => setShowAiPanel(false)}
        />
      )}

      {/* ÉTAT INITIAL VIDE (AVANT RECHERCHE) */}
      {!data && !loading && (
        <section
          className="search-hero"
          style={{
            textAlign: 'center',
            padding: '26px 20px',
            borderColor: 'rgba(148, 163, 184, 0.2)',
          }}
        >
          <Search size={30} color="#38bdf8" style={{ marginBottom: 8 }} />
          <div style={{ fontWeight: 800, fontSize: '1.02rem', marginBottom: 4 }}>
            Prêt pour votre recherche
          </div>
          <p style={{ fontSize: '0.84rem', color: 'var(--muted)' }}>
            Tapez un article dans la barre ci-dessus ou cliquez sur une idée pour lancer le comparatif de prix.
            {pastComparisons.length > 0 && ' Vous pouvez aussi revenir sur un comparatif précédent avec le bouton Retour.'}
          </p>
        </section>
      )}

      {/* FAVORIS SAUVEGARDÉS */}
      {showSavedDrawer && (
        <section className="search-hero" style={{ borderColor: 'rgba(245, 158, 11, 0.45)' }}>
          <div className="section-header" style={{ marginTop: 0 }}>
            <h2 className="section-title">
              <Bookmark size={18} color="#fbbf24" /> Mes Offres Sauvegardées ({savedOffers.length})
            </h2>
            <button className="btn" onClick={() => setShowSavedDrawer(false)}>
              <X size={15} /> Fermer
            </button>
          </div>
          {savedOffers.length === 0 ? (
            <p style={{ fontSize: '0.85rem', color: 'var(--muted)' }}>
              Cliquez sur le marque-page d’une offre pour la suivre ici.
            </p>
          ) : (
            <div className="offers-list">
              {savedOffers.map((offer) => (
                <div key={`saved-${offer.id}`} className="offer-row">
                  <div className="rank-badge">★</div>
                  <div className="offer-thumb" style={{ width: 52, height: 52 }}>
                    {offer.thumbnail ? (
                      <img src={offer.thumbnail} alt="" className="offer-thumb" style={{ width: 52, height: 52 }} />
                    ) : (
                      <Package size={20} />
                    )}
                  </div>
                  <div>
                    <div style={{ fontWeight: 700, fontSize: '0.9rem' }}>{offer.title}</div>
                    <div style={{ fontSize: '0.78rem', color: 'var(--muted)' }}>
                      {offer.countryFlag} {offer.merchant}
                    </div>
                  </div>
                  <div className="offer-price-col" style={{ textAlign: 'right' }}>
                    <div style={{ fontWeight: 800, color: '#34d399' }}>
                      {formatMoney(offer.totalChf)}
                    </div>
                  </div>
                  <div className="offer-cta-col" style={{ display: 'flex', gap: 6 }}>
                    <a
                      href={offer.link}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn btn-active"
                      onClick={(e) => void handleOpenOfferLink(e, offer)}
                    >
                      Ouvrir <ExternalLink size={14} />
                    </a>
                    <button className="btn" onClick={() => toggleSaveOffer(offer)}>
                      <X size={14} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* PRODUIT IDENTIFIÉ PAR PHOTO / VISION IA (AVEC SA POSITION AU COMPARATIF) */}
      {photoMatch && (
        <section
          className="best-offer-card"
          style={{
            borderColor: 'rgba(192, 132, 252, 0.55)',
            background: 'linear-gradient(135deg, rgba(88, 28, 135, 0.25), rgba(15, 23, 42, 0.92))',
          }}
        >
          <div className="offer-thumb">
            {photoMatch.offer.thumbnail ? (
              <img src={photoMatch.offer.thumbnail} alt={photoMatch.offer.title} className="offer-thumb" />
            ) : (
              <Sparkles size={28} color="#c084fc" />
            )}
          </div>

          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 4 }}>
              <span
                style={{
                  background: '#c084fc',
                  color: '#0f172a',
                  padding: '2px 10px',
                  borderRadius: 999,
                  fontSize: '0.72rem',
                  fontWeight: 900,
                }}
              >
                🎯 PRODUIT IDENTIFIÉ • POSITION #{photoMatch.rank} / {data?.count} AU COMPARATIF PRIX
              </span>
              <span style={{ fontSize: '0.8rem', color: '#cbd5e1', fontWeight: 600 }}>
                {photoMatch.offer.countryFlag} {photoMatch.offer.merchant} ({photoMatch.offer.countryName})
              </span>
            </div>
            <div style={{ fontSize: '1.05rem', fontWeight: 800, marginBottom: 4 }}>
              {photoMatch.offer.title}
            </div>
            <div style={{ fontSize: '0.8rem', color: '#cbd5e1' }}>
              Affiché : {photoMatch.offer.originalPrice} {photoMatch.offer.originalCurrency} • Livraison :{' '}
              {photoMatch.offer.shippingText} • TVA CH estimée :{' '}
              {photoMatch.offer.estimatedVatChf > 0
                ? `+${photoMatch.offer.estimatedVatChf.toFixed(2)} CHF`
                : '0.00 CHF'}
            </div>
          </div>

          <div style={{ textAlign: 'right', display: 'flex', flexDirection: 'column', gap: 8, alignItems: 'flex-end' }}>
            <div>
              <div style={{ fontSize: '0.72rem', color: '#94a3b8' }}>Total estimé rendu Suisse</div>
              <div style={{ fontSize: '1.55rem', fontWeight: 900, color: '#e9d5ff' }}>
                {formatMoney(photoMatch.offer.totalChf)}
              </div>
            </div>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', justifyContent: 'flex-end' }}>
              <button
                type="button"
                className="btn"
                onClick={() => handlePageChange(Math.ceil(photoMatch.rank / PAGE_SIZE))}
              >
                Voir à sa place (#{photoMatch.rank})
              </button>
              <a
                href={photoMatch.offer.link}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-primary"
                style={{ padding: '10px 16px' }}
                onClick={(e) => void handleOpenOfferLink(e, photoMatch.offer)}
              >
                Aller sur {photoMatch.offer.merchant} <ExternalLink size={15} />
              </a>
            </div>
          </div>
        </section>
      )}

      {/* MEILLEURE OFFRE */}
      {bestOffer && (
        <section className="best-offer-card">
          <div className="offer-thumb">
            {bestOffer.thumbnail ? (
              <img src={bestOffer.thumbnail} alt={bestOffer.title} className="offer-thumb" />
            ) : (
              <TrendingDown size={30} />
            )}
          </div>

          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 4 }}>
              <span
                style={{
                  background: '#10b981',
                  color: '#04101a',
                  padding: '2px 10px',
                  borderRadius: 999,
                  fontSize: '0.72rem',
                  fontWeight: 900,
                }}
              >
                🏆 MEILLEURE OFFRE POUR « {data?.query} »
              </span>
              <span style={{ fontSize: '0.8rem', color: '#cbd5e1', fontWeight: 600 }}>
                {bestOffer.countryFlag} {bestOffer.merchant} ({bestOffer.countryName})
              </span>
              {bestOffer.promoTag && (
                <span
                  style={{
                    background: 'rgba(244, 63, 94, 0.22)',
                    color: '#fda4af',
                    padding: '2px 8px',
                    borderRadius: 999,
                    fontSize: '0.72rem',
                    fontWeight: 700,
                  }}
                >
                  {bestOffer.promoTag}
                </span>
              )}
            </div>
            <div style={{ fontSize: '1.05rem', fontWeight: 800, marginBottom: 4 }}>
              {bestOffer.title}
            </div>
            <div style={{ fontSize: '0.8rem', color: '#cbd5e1' }}>
              Affiché : {bestOffer.originalPrice} {bestOffer.originalCurrency} • Livraison :{' '}
              {bestOffer.shippingText} • TVA CH estimée :{' '}
              {bestOffer.estimatedVatChf > 0 ? `+${bestOffer.estimatedVatChf.toFixed(2)} CHF` : '0.00 CHF'}
            </div>
          </div>

          <div style={{ textAlign: 'right', display: 'flex', flexDirection: 'column', gap: 8, alignItems: 'flex-end' }}>
            <div>
              <div style={{ fontSize: '0.72rem', color: '#94a3b8' }}>Total estimé rendu Suisse</div>
              <div style={{ fontSize: '1.6rem', fontWeight: 900, color: '#34d399' }}>
                {formatMoney(bestOffer.totalChf)}
              </div>
            </div>
            <a
              href={bestOffer.link}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-primary"
              style={{ padding: '10px 18px' }}
              onClick={(e) => void handleOpenOfferLink(e, bestOffer)}
            >
              Aller sur {bestOffer.merchant} <ExternalLink size={15} />
            </a>
          </div>
        </section>
      )}

      {/* COMPARATIF TRIÉ PAR ORDRE CROISSANT */}
      {data && (
        <section ref={comparatifSectionRef}>
          {data.errors &&
            data.errors.length > 0 &&
            (data.offers.length === 0 ||
              data.errors.some((e) => /401|403|429|invalid api key|out of searches/i.test(e))) && (
              <div
                className="demo-banner"
                style={{
                  marginBottom: 14,
                  background: 'rgba(245, 158, 11, 0.12)',
                  borderColor: 'rgba(245, 158, 11, 0.35)',
                  color: '#fde68a',
                  fontSize: '0.82rem',
                }}
              >
                <span>
                  {data.errors.some((e) => /429|out of searches/i.test(e))
                    ? '⚠️ Quota gratuit SerpApi épuisé (eBay & les 112 liens directs restent actifs). Ajoutez une clé Serper.dev gratuite (2 500 recherches) ou une nouvelle clé SerpApi.'
                    : `⚠️ Source partiellement indisponible : ${data.errors[0]}`}
                </span>
                {data.errors.some((e) => /429|out of searches|401|invalid api key/i.test(e)) && (
                  <button
                    type="button"
                    className="btn btn-active"
                    onClick={() => {
                      setKeyDraft(serpApiKey);
                      setSerperDraft(serperKey);
                      setGeminiDraft(geminiKey);
                      setShowKeyModal(true);
                    }}
                  >
                    <KeyRound size={14} /> Configurer une clé gratuite
                  </button>
                )}
              </div>
            )}

          <div className="section-header">
            <h2 className="section-title">
              <ArrowDownWideNarrow size={19} color="#38bdf8" />
              Comparatif des Prix ({data.count} offres triées • Page {currentPage}/{totalPages})
            </h2>
            <span style={{ fontSize: '0.78rem', color: 'var(--muted)' }}>
              Inclut estimation port + TVA Suisse (8.1 % au-dessus de la franchise)
            </span>
          </div>

          <div className="offers-list">
            {paginatedOffers.map((offer, idx) => {
              const globalRank = (currentPage - 1) * PAGE_SIZE + idx + 1;
              const isSaved = savedOffers.some((s) => s.id === offer.id);
              return (
                <div key={offer.id} className="offer-row">
                  <div className={`rank-badge ${globalRank === 1 ? 'top-1' : ''}`}>#{globalRank}</div>

                  <div className="offer-thumb" style={{ width: 60, height: 60 }}>
                    {offer.thumbnail ? (
                      <img src={offer.thumbnail} alt="" className="offer-thumb" style={{ width: 60, height: 60 }} />
                    ) : (
                      <Package size={22} />
                    )}
                  </div>

                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 3 }}>
                      <span style={{ fontWeight: 800, color: '#7dd3fc', fontSize: '0.84rem' }}>
                        {offer.countryFlag} {offer.merchant}
                      </span>
                      {photoMatch && globalRank === photoMatch.rank && (
                        <span
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 4,
                            background: 'rgba(192, 132, 252, 0.22)',
                            color: '#e9d5ff',
                            padding: '1px 8px',
                            borderRadius: 999,
                            fontSize: '0.7rem',
                            fontWeight: 800,
                          }}
                        >
                          🎯 Produit photo (#{photoMatch.rank})
                        </span>
                      )}
                      {offer.promoTag && (
                        <span
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 4,
                            background: 'rgba(244, 63, 94, 0.18)',
                            color: '#fda4af',
                            padding: '1px 8px',
                            borderRadius: 999,
                            fontSize: '0.7rem',
                            fontWeight: 700,
                          }}
                        >
                          <Tag size={10} /> {offer.promoTag}
                        </span>
                      )}
                      {offer.rating && (
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3, fontSize: '0.74rem', color: '#fbbf24' }}>
                          <Star size={12} fill="#fbbf24" /> {offer.rating}
                          {offer.reviews ? ` (${offer.reviews})` : ''}
                        </span>
                      )}
                    </div>
                    <div style={{ fontWeight: 600, fontSize: '0.92rem' }}>{offer.title}</div>
                    <div style={{ fontSize: '0.76rem', color: 'var(--muted)', marginTop: 2 }}>
                      Prix site : {offer.originalPrice} {offer.originalCurrency} • {offer.shippingText}
                      {offer.estimatedVatChf > 0
                        ? ` • TVA CH est. +${offer.estimatedVatChf.toFixed(2)} CHF`
                        : ''}
                    </div>
                  </div>

                  <div className="offer-price-col" style={{ textAlign: 'right' }}>
                    {offer.oldPriceChf && offer.oldPriceChf > offer.priceChf && (
                      <div style={{ fontSize: '0.75rem', color: 'var(--muted)', textDecoration: 'line-through' }}>
                        {formatMoney(offer.oldPriceChf)}
                      </div>
                    )}
                    <div style={{ fontSize: '1.15rem', fontWeight: 900, color: globalRank === 1 ? '#34d399' : '#f8fafc' }}>
                      {formatMoney(offer.totalChf)}
                    </div>
                    <div style={{ fontSize: '0.7rem', color: 'var(--muted)' }}>total rendu CH</div>
                  </div>

                  <div className="offer-cta-col" style={{ display: 'flex', gap: 6 }}>
                    <button
                      type="button"
                      className={`btn ${isSaved ? 'btn-active' : ''}`}
                      onClick={() => toggleSaveOffer(offer)}
                      title="Sauvegarder cette offre"
                    >
                      <Bookmark size={14} />
                    </button>
                    <a
                      href={offer.link}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn btn-active"
                      onClick={(e) => void handleOpenOfferLink(e, offer)}
                    >
                      Voir l’offre <ExternalLink size={14} />
                    </a>
                  </div>
                </div>
              );
            })}
          </div>

          {totalPages > 1 && (
            <nav className="pagination-wrap" aria-label="Pagination des résultats">
              <div className="pagination-bar">
                <button
                  type="button"
                  className="pagination-nav"
                  disabled={currentPage === 1}
                  onClick={() => handlePageChange(currentPage - 1)}
                >
                  <ChevronLeft size={15} /> Précédent
                </button>

                {getPaginationItems(currentPage, totalPages).map((item, i) =>
                  item === 'ellipsis' ? (
                    <span key={`ell-${i}`} className="pagination-ellipsis">
                      …
                    </span>
                  ) : (
                    <button
                      key={`page-${item}`}
                      type="button"
                      className={`pagination-page ${currentPage === item ? 'active' : ''}`}
                      onClick={() => handlePageChange(item)}
                    >
                      {item}
                    </button>
                  )
                )}

                <button
                  type="button"
                  className="pagination-nav"
                  disabled={currentPage === totalPages}
                  onClick={() => handlePageChange(currentPage + 1)}
                >
                  Suivant <ChevronRight size={15} />
                </button>
              </div>
            </nav>
          )}
        </section>
      )}

      {/* ACCÈS DIRECT EN 1 CLIC VERS TOUS LES SITES SUISSE & VOISINS */}
      {activeMerchants.length > 0 && (
        <section ref={directSectionRef} id="direct-connectors" style={{ marginTop: 28 }}>
          <div className="section-header">
            <h2 className="section-title">
              <Globe size={19} color="#10b981" />
              Recherche Directe en 1 Clic — Tous les Sites ({filteredMerchants.length})
            </h2>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <button type="button" className="btn btn-active" onClick={scrollToTopSearch}>
                <ArrowUp size={14} /> Remonter à la recherche
              </button>
              <button type="button" className="btn" onClick={handleOpenTop5Stores}>
                <ExternalLink size={14} /> Ouvrir le Top 5 (Galaxus, Amazon DE/FR, AliExpress, Brack)
              </button>
            </div>
          </div>

          <div className="chip-group" style={{ marginBottom: 14 }}>
            {STORE_CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                type="button"
                className={`chip ${storeCategory === cat.id ? 'selected' : ''}`}
                onClick={() => setStoreCategory(cat.id)}
              >
                {cat.label}
              </button>
            ))}
          </div>

          <div className="merchant-grid">
            {filteredMerchants.map((m) => (
              <a
                key={m.id}
                href={m.url}
                target="_blank"
                rel="noopener noreferrer"
                className="merchant-card"
                style={{ borderColor: `${m.color}44` }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontWeight: 800, color: m.color }}>{m.name}</span>
                  <span style={{ fontSize: '0.72rem', color: 'var(--muted)', fontWeight: 700 }}>
                    {m.country}
                  </span>
                </div>
                <div style={{ fontSize: '0.75rem', color: '#cbd5e1' }}>{m.badge}</div>
                <div style={{ fontSize: '0.74rem', color: '#7dd3fc', display: 'flex', alignItems: 'center', gap: 4 }}>
                  {(data?.query || query.trim())
                    ? `Chercher « ${(data?.query || query.trim()).slice(0, 22)}${(data?.query || query.trim()).length > 22 ? '…' : ''} »`
                    : 'Ouvrir le site'}{' '}
                  <ExternalLink size={12} />
                </div>
              </a>
            ))}
          </div>

          {totalPages > 1 && (
            <nav className="pagination-wrap" aria-label="Pagination des résultats">
              <div className="pagination-bar">
                <button
                  type="button"
                  className="pagination-nav"
                  disabled={currentPage === 1}
                  onClick={() => handlePageChange(currentPage - 1)}
                >
                  <ChevronLeft size={15} /> Précédent
                </button>

                {getPaginationItems(currentPage, totalPages).map((item, i) =>
                  item === 'ellipsis' ? (
                    <span key={`ell-${i}`} className="pagination-ellipsis">
                      …
                    </span>
                  ) : (
                    <button
                      key={`page-${item}`}
                      type="button"
                      className={`pagination-page ${currentPage === item ? 'active' : ''}`}
                      onClick={() => handlePageChange(item)}
                    >
                      {item}
                    </button>
                  )
                )}

                <button
                  type="button"
                  className="pagination-nav"
                  disabled={currentPage === totalPages}
                  onClick={() => handlePageChange(currentPage + 1)}
                >
                  Suivant <ChevronRight size={15} />
                </button>
              </div>
            </nav>
          )}
        </section>
      )}

      {/* MODAL CONFIGURATION CLÉ LIVE SERPAPI */}
      {showKeyModal && (
        <div className="modal-backdrop">
          <div className="modal-panel">
            <div className="section-header" style={{ marginTop: 0 }}>
              <h3 className="section-title">
                <KeyRound size={18} color="#38bdf8" /> Activer les Prix 100 % Temps Réel (SerpApi)
              </h3>
              <button className="btn" onClick={() => setShowKeyModal(false)}>
                <X size={15} />
              </button>
            </div>
            <p style={{ fontSize: '0.84rem', color: '#cbd5e1', marginBottom: 14 }}>
              LM-Marquet interroge Google Shopping en parallèle pour la <strong>Suisse (CH)</strong>, la{' '}
              <strong>France (FR)</strong>, l’<strong>Allemagne (DE)</strong>, l’<strong>Italie (IT)</strong> et l’
              <strong>Autriche (AT)</strong> afin de récupérer les vrais prix et promotions d’Amazon, AliExpress, Galaxus, Digitec, Brack, Fnac, MediaMarkt, etc.
            </p>
            <form onSubmit={handleSaveApiKey} style={{ display: 'grid', gap: 12 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                <label style={{ fontSize: '0.78rem', color: '#34d399', fontWeight: 700 }}>
                  Clé Serper.dev (2 500 recherches gratuites)
                </label>
                <a
                  href="https://serper.dev/api-key"
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{ fontSize: '0.75rem', color: '#38bdf8', textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: 4, fontWeight: 600 }}
                >
                  Créer une clé Serper.dev <ExternalLink size={12} />
                </a>
              </div>
              <input
                type="password"
                className="search-input"
                style={{ paddingLeft: 14 }}
                value={serperDraft}
                onChange={(e) => setSerperDraft(e.target.value)}
                placeholder="Collez votre clé Serper.dev ici (utilisée automatiquement si SerpApi est épuisé)"
              />
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                <label style={{ fontSize: '0.78rem', color: '#cbd5e1', fontWeight: 700 }}>
                  Clé SerpApi (Google Shopping Live)
                </label>
                <a
                  href="https://serpapi.com/manage-api-key"
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{ fontSize: '0.75rem', color: '#38bdf8', textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: 4, fontWeight: 600 }}
                >
                  Créer / voir ma clé SerpApi <ExternalLink size={12} />
                </a>
              </div>
              <input
                type="password"
                className="search-input"
                style={{ paddingLeft: 14 }}
                value={keyDraft}
                onChange={(e) => setKeyDraft(e.target.value)}
                placeholder="Collez votre clé SerpApi ici (ou laissez vide pour le mode démo)"
              />
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginTop: 4 }}>
                <label style={{ fontSize: '0.78rem', color: '#c084fc', fontWeight: 700 }}>
                  Clé Gemini Vision (Optionnelle — Photo IA)
                </label>
                <a
                  href="https://aistudio.google.com/apikey"
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{ fontSize: '0.75rem', color: '#c084fc', textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: 4, fontWeight: 600 }}
                >
                  Créer une clé Gemini <ExternalLink size={12} />
                </a>
              </div>
              <input
                type="password"
                className="search-input"
                style={{ paddingLeft: 14 }}
                value={geminiDraft}
                onChange={(e) => setGeminiDraft(e.target.value)}
                placeholder="Collez votre clé Google Gemini AI Studio (optionnel)"
              />
              <div
                style={{
                  fontSize: '0.74rem',
                  color: '#94a3b8',
                  display: 'flex',
                  gap: 12,
                  flexWrap: 'wrap',
                  alignItems: 'center',
                  paddingTop: 4,
                  borderTop: '1px solid rgba(148, 163, 184, 0.15)',
                }}
              >
                <span>Autres portails API (serveur) :</span>
                <a
                  href="https://developer.ebay.com/my/keys"
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{ color: '#7dd3fc', textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: 3 }}
                >
                  eBay Developers <ExternalLink size={11} />
                </a>
                <a
                  href="https://openservice.aliexpress.com/"
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{ color: '#7dd3fc', textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: 3 }}
                >
                  AliExpress Open Platform <ExternalLink size={11} />
                </a>
                <a
                  href="https://platform.openai.com/api-keys"
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{ color: '#7dd3fc', textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: 3 }}
                >
                  OpenAI Keys <ExternalLink size={11} />
                </a>
              </div>
              <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
                <button
                  type="button"
                  className="btn"
                  onClick={() => {
                    setKeyDraft('');
                    setSerperDraft('');
                    setGeminiDraft('');
                    setSerpApiKey('');
                    setSerperKey('');
                    setGeminiKey('');
                    localStorage.removeItem(API_KEY_STORAGE_KEY);
                    localStorage.removeItem(SERPER_KEY_STORAGE_KEY);
                    localStorage.removeItem(GEMINI_KEY_STORAGE_KEY);
                    setShowKeyModal(false);
                    if (query.trim()) {
                      void runSearch(query, selectedCountries, promoOnly, sort, '', false, '');
                    }
                  }}
                >
                  Effacer clés
                </button>
                <button type="submit" className="btn btn-primary" style={{ padding: '10px 18px' }}>
                  Enregistrer &amp; Actualiser
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
