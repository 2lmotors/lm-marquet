export const COUNTRIES = [
  { code: 'CH', name: 'Suisse', flag: '🇨🇭', currency: 'CHF', googleGl: 'ch', hl: 'fr' },
  { code: 'FR', name: 'France', flag: '🇫🇷', currency: 'EUR', googleGl: 'fr', hl: 'fr' },
  { code: 'DE', name: 'Allemagne', flag: '🇩🇪', currency: 'EUR', googleGl: 'de', hl: 'de' },
  { code: 'IT', name: 'Italie', flag: '🇮🇹', currency: 'EUR', googleGl: 'it', hl: 'it' },
  { code: 'AT', name: 'Autriche', flag: '🇦🇹', currency: 'EUR', googleGl: 'at', hl: 'de' },
];

export const MERCHANT_CATEGORIES = [
  { id: 'all', label: 'Tous les sites' },
  { id: 'general', label: 'Généralistes & Tech' },
  { id: 'classifieds', label: 'Petites Annonces, Occasion & Seconde Main' },
  { id: 'fashion', label: 'Chaussures, Mode & Grandes Marques' },
  { id: 'tools', label: 'Outillage Pro & Bricolage' },
  { id: 'auto', label: 'Pièces Auto, Pneus & Garage' },
  { id: 'lifestyle', label: 'Maison, Sport & Jouets' },
  { id: 'sourcing', label: 'B2B, Grossistes & Sourcing Direct' },
];

export const MERCHANTS = [
  // ==========================================
  // GÉNÉRALISTES & HIGH-TECH (CH + VOISINS)
  // ==========================================
  { id: 'galaxus', name: 'Galaxus.ch', country: 'CH', category: 'general', badge: 'N°1 Suisse', color: '#0ea5e9', url: (q) => `https://www.galaxus.ch/fr/search?q=${encodeURIComponent(q)}` },
  { id: 'digitec', name: 'Digitec.ch', country: 'CH', category: 'general', badge: 'Tech & Multimédia', color: '#2563eb', url: (q) => `https://www.digitec.ch/fr/search?q=${encodeURIComponent(q)}` },
  { id: 'brack', name: 'Brack.ch', country: 'CH', category: 'general', badge: 'Livraison 24h CH', color: '#f97316', url: (q) => `https://www.brack.ch/fr/search?query=${encodeURIComponent(q)}` },
  { id: 'manor', name: 'Manor.ch', country: 'CH', category: 'general', badge: 'Grands Magasins CH', color: '#ec4899', url: (q) => `https://www.manor.ch/fr/search?q=${encodeURIComponent(q)}` },
  { id: 'mediamarkt-ch', name: 'MediaMarkt.ch', country: 'CH', category: 'general', badge: 'Électro & Multimédia', color: '#ef4444', url: (q) => `https://www.mediamarkt.ch/fr/search.html?query=${encodeURIComponent(q)}` },
  { id: 'interdiscount', name: 'Interdiscount.ch', country: 'CH', category: 'general', badge: 'High-Tech CH', color: '#eab308', url: (q) => `https://www.interdiscount.ch/fr/search?q=${encodeURIComponent(q)}` },
  { id: 'fnac-ch', name: 'Fnac.ch', country: 'CH', category: 'general', badge: 'Culture, Jouets, Tech', color: '#d97706', url: (q) => `https://www.fnac.ch/SearchResult/ResultList.aspx?Search=${encodeURIComponent(q)}` },
  { id: 'amazon-fr', name: 'Amazon.fr', country: 'FR', category: 'general', badge: 'Livraison CH possible', color: '#f59e0b', url: (q) => `https://www.amazon.fr/s?k=${encodeURIComponent(q)}` },
  { id: 'cdiscount', name: 'Cdiscount.com', country: 'FR', category: 'general', badge: 'Promos Flash FR', color: '#ef4444', url: (q) => `https://www.cdiscount.com/search/10/${encodeURIComponent(q)}.html` },
  { id: 'fnac-fr', name: 'Fnac.com', country: 'FR', category: 'general', badge: 'FR & Export CH', color: '#d97706', url: (q) => `https://www.fnac.com/SearchResult/ResultList.aspx?Search=${encodeURIComponent(q)}` },
  { id: 'amazon-de', name: 'Amazon.de', country: 'DE', category: 'general', badge: 'Souvent moins cher', color: '#fb923c', url: (q) => `https://www.amazon.de/s?k=${encodeURIComponent(q)}&language=fr_FR` },
  { id: 'idealo-de', name: 'Idealo.de', country: 'DE', category: 'general', badge: 'Comparateur DE', color: '#0ea5e9', url: (q) => `https://www.idealo.de/preisvergleich/MainSearchProductCategory.html?q=${encodeURIComponent(q)}` },
  { id: 'amazon-it', name: 'Amazon.it', country: 'IT', category: 'general', badge: 'Italie / Tessin', color: '#10b981', url: (q) => `https://www.amazon.it/s?k=${encodeURIComponent(q)}` },
  { id: 'geizhals-at', name: 'Geizhals.at', country: 'AT', category: 'general', badge: 'Autriche & DACH', color: '#6366f1', url: (q) => `https://geizhals.at/?fs=${encodeURIComponent(q)}` },
  { id: 'aliexpress', name: 'AliExpress', country: 'GLOBAL', category: 'general', badge: 'Prix Usine / Promos', color: '#f43f5e', url: (q) => `https://fr.aliexpress.com/wholesale?SearchText=${encodeURIComponent(q)}` },
  { id: 'temu', name: 'Temu.com', country: 'GLOBAL', category: 'general', badge: 'Petits Prix Directs', color: '#fb7185', url: (q) => `https://www.temu.com/search_result.html?search_key=${encodeURIComponent(q)}` },
  { id: 'newegg', name: 'Newegg.com', country: 'GLOBAL', category: 'general', badge: 'PC, Hardware & Tech', color: '#f59e0b', url: (q) => `https://www.newegg.com/p/pl?d=${encodeURIComponent(q)}` },
  { id: 'etsy', name: 'Etsy.com', country: 'GLOBAL', category: 'general', badge: 'Artisanat, Bois & Créateurs', color: '#f97316', url: (q) => `https://www.etsy.com/ch-fr/search?q=${encodeURIComponent(q)}` },

  // ==========================================
  // CHAUSSURES, VÊTEMENTS & GRANDES MARQUES
  // ==========================================
  { id: 'shein', name: 'SHEIN', country: 'CH', category: 'fashion', badge: 'Mode & Petits Prix CH', color: '#f43f5e', url: (q) => `https://ch.shein.com/pdsearch/${encodeURIComponent(q)}/` },
  { id: 'zalando-ch', name: 'Zalando.ch', country: 'CH', category: 'fashion', badge: 'Mode & Chaussures CH', color: '#f97316', url: (q) => `https://www.zalando.ch/catalogue/?q=${encodeURIComponent(q)}` },
  { id: 'zalando-lounge', name: 'Lounge by Zalando', country: 'CH', category: 'fashion', badge: 'Ventes Privées -75%', color: '#fb923c', url: (q) => `https://www.zalando-lounge.ch/#/` },
  { id: 'aboutyou-ch', name: 'AboutYou.ch', country: 'CH', category: 'fashion', badge: 'Vêtements & Sneakers', color: '#e879f9', url: (q) => `https://www.aboutyou.ch/suche?term=${encodeURIComponent(q)}` },
  { id: 'ochsner-shoes', name: 'Ochsner Shoes.ch', country: 'CH', category: 'fashion', badge: 'Chaussures CH', color: '#ef4444', url: (q) => `https://www.ochsnershoes.ch/fr/search?q=${encodeURIComponent(q)}` },
  { id: 'dosenbach', name: 'Dosenbach.ch', country: 'CH', category: 'fashion', badge: 'Chaussures & Sport', color: '#38bdf8', url: (q) => `https://www.dosenbach.ch/fr-ch/search?text=${encodeURIComponent(q)}` },
  { id: 'pkz', name: 'PKZ.ch', country: 'CH', category: 'fashion', badge: 'Prêt-à-porter & Marques', color: '#cbd5e1', url: (q) => `https://www.pkz.ch/fr/search?q=${encodeURIComponent(q)}` },
  { id: 'globus', name: 'Globus.ch', country: 'CH', category: 'fashion', badge: 'Luxe & Grandes Marques', color: '#fbbf24', url: (q) => `https://www.globus.ch/fr/search?q=${encodeURIComponent(q)}` },
  { id: 'laredoute-ch', name: 'LaRedoute.ch', country: 'CH', category: 'fashion', badge: 'Mode & Maison CH', color: '#f472b6', url: (q) => `https://www.laredoute.ch/fr/psrch/psrch.aspx?kwrd=${encodeURIComponent(q)}` },
  { id: 'ochsner-sport', name: 'Ochsner Sport.ch', country: 'CH', category: 'fashion', badge: 'Sport & Baskets CH', color: '#10b981', url: (q) => `https://www.ochsnersport.ch/fr/shop/search?q=${encodeURIComponent(q)}` },
  { id: 'footlocker-ch', name: 'Foot Locker.ch', country: 'CH', category: 'fashion', badge: 'Sneakers & Streetwear', color: '#f8fafc', url: (q) => `https://www.footlocker.ch/fr/search?query=${encodeURIComponent(q)}` },
  { id: 'jdsports-ch', name: 'JD Sports.ch', country: 'CH', category: 'fashion', badge: 'Nike, Adidas, Jordan', color: '#38bdf8', url: (q) => `https://www.jdsports.ch/search/${encodeURIComponent(q)}/` },
  { id: 'snipes-ch', name: 'Snipes.ch', country: 'CH', category: 'fashion', badge: 'Streetwear & Sneakers', color: '#fb923c', url: (q) => `https://www.snipes.ch/search?q=${encodeURIComponent(q)}` },
  { id: 'asos', name: 'ASOS', country: 'FR', category: 'fashion', badge: 'Mode Internationale', color: '#e2e8f0', url: (q) => `https://www.asos.com/fr/search/?q=${encodeURIComponent(q)}` },
  { id: 'sarenza', name: 'Sarenza.com', country: 'FR', category: 'fashion', badge: 'Chaussures & Sacs', color: '#ec4899', url: (q) => `https://www.sarenza.com/store/search?q=${encodeURIComponent(q)}` },
  { id: 'courir', name: 'Courir.com', country: 'FR', category: 'fashion', badge: 'Baskets Grandes Marques', color: '#a855f7', url: (q) => `https://www.courir.com/fr/search?q=${encodeURIComponent(q)}` },
  { id: 'farfetch', name: 'Farfetch', country: 'GLOBAL', category: 'fashion', badge: 'Luxe & Créateurs', color: '#fbbf24', url: (q) => `https://www.farfetch.com/ch/shopping/women/search/items.aspx?q=${encodeURIComponent(q)}` },
  { id: 'nike', name: 'Nike Officiel', country: 'CH', category: 'fashion', badge: 'Marque Officielle', color: '#f8fafc', url: (q) => `https://www.nike.com/ch/fr/w?q=${encodeURIComponent(q)}` },
  { id: 'adidas', name: 'Adidas Officiel', country: 'CH', category: 'fashion', badge: 'Marque Officielle', color: '#94a3b8', url: (q) => `https://www.adidas.ch/fr/search?q=${encodeURIComponent(q)}` },
  { id: 'puma', name: 'Puma Officiel', country: 'CH', category: 'fashion', badge: 'Marque Officielle', color: '#f43f5e', url: (q) => `https://eu.puma.com/ch/fr/search?q=${encodeURIComponent(q)}` },
  { id: 'thenorthface', name: 'The North Face', country: 'CH', category: 'fashion', badge: 'Outdoor & Montagne', color: '#ef4444', url: (q) => `https://www.thenorthface.ch/fr-ch/search?q=${encodeURIComponent(q)}` },

  // ==========================================
  // OUTILLAGE PROFESSIONNEL & BRICOLAGE
  // ==========================================
  { id: 'hornbach-ch', name: 'Hornbach.ch', country: 'CH', category: 'tools', badge: 'Prix Bas Garantis CH', color: '#f97316', url: (q) => `https://www.hornbach.ch/fr/s/${encodeURIComponent(q)}` },
  { id: 'bauhaus-ch', name: 'Bauhaus.ch', country: 'CH', category: 'tools', badge: 'Bricolage & Pro CH', color: '#ef4444', url: (q) => `https://www.bauhaus.ch/fr/search?q=${encodeURIComponent(q)}` },
  { id: 'jumbo-ch', name: 'Jumbo.ch', country: 'CH', category: 'tools', badge: 'Brico & Jardin CH', color: '#eab308', url: (q) => `https://www.jumbo.ch/fr/search/?text=${encodeURIComponent(q)}` },
  { id: 'obi-ch', name: 'OBI.ch', country: 'CH', category: 'tools', badge: 'Outillage & Matériaux', color: '#fb923c', url: (q) => `https://www.obi.ch/fr/search/${encodeURIComponent(q)}/` },
  { id: 'landi-ch', name: 'Landi.ch', country: 'CH', category: 'tools', badge: 'Outils & Jardin CH', color: '#22c55e', url: (q) => `https://www.landi.ch/fr/search?query=${encodeURIComponent(q)}` },
  { id: 'hilti-ch', name: 'Hilti.ch (Pro)', country: 'CH', category: 'tools', badge: 'Élite Chantier Pro', color: '#dc2626', url: (q) => `https://www.hilti.ch/search?text=${encodeURIComponent(q)}` },
  { id: 'wuerth-ch', name: 'Würth.ch (Pro)', country: 'CH', category: 'tools', badge: 'Artisanat & Industrie', color: '#ef4444', url: (q) => `https://eshop.wuerth-ag.ch/fr/CHF/EUR/search/?SearchTerm=${encodeURIComponent(q)}` },
  { id: 'brutsch-ch', name: 'Brütsch/Rüegger', country: 'CH', category: 'tools', badge: 'Outillage Précision CH', color: '#38bdf8', url: (q) => `https://www.brw.ch/fr/search?q=${encodeURIComponent(q)}` },
  { id: 'debrunner', name: 'Debrunner Acifer', country: 'CH', category: 'tools', badge: 'Pro Bâtiment CH', color: '#0ea5e9', url: (q) => `https://www.d-a.ch/fr/search?q=${encodeURIComponent(q)}` },
  { id: 'manomano-fr', name: 'ManoMano.fr', country: 'FR', category: 'tools', badge: 'N°1 Outillage & Brico', color: '#06b6d4', url: (q) => `https://www.manomano.fr/recherche/${encodeURIComponent(q)}` },
  { id: 'manomano-de', name: 'ManoMano.de', country: 'DE', category: 'tools', badge: 'Outillage DE', color: '#22d3ee', url: (q) => `https://www.manomano.de/suche/${encodeURIComponent(q)}` },
  { id: 'leroymerlin', name: 'Leroy Merlin.fr', country: 'FR', category: 'tools', badge: 'Bricolage & Chantier', color: '#22c55e', url: (q) => `https://www.leroymerlin.fr/recherche?q=${encodeURIComponent(q)}` },
  { id: 'racetools', name: 'Racetools.fr', country: 'FR', category: 'tools', badge: 'Makita, DeWalt, Bosch', color: '#f59e0b', url: (q) => `https://www.racetools.fr/recherche?s=${encodeURIComponent(q)}` },
  { id: 'contorion-de', name: 'Contorion.de', country: 'DE', category: 'tools', badge: 'Outillage Pro DE', color: '#f97316', url: (q) => `https://www.contorion.de/search?q=${encodeURIComponent(q)}` },
  { id: 'svh24-de', name: 'SVH24.de', country: 'DE', category: 'tools', badge: 'Outils Pro & Festool', color: '#38bdf8', url: (q) => `https://www.svh24.de/search?sSearch=${encodeURIComponent(q)}` },
  { id: 'misterworker', name: 'MisterWorker', country: 'IT', category: 'tools', badge: 'Facom, Stanley, Beta', color: '#fbbf24', url: (q) => `https://www.misterworker.com/fr/catalogsearch/result/?q=${encodeURIComponent(q)}` },
  { id: 'rs-ch', name: 'RS Components.ch', country: 'CH', category: 'tools', badge: 'Industrie & Élec Pro', color: '#ef4444', url: (q) => `https://ch.rs-online.com/web/c/?searchTerm=${encodeURIComponent(q)}` },

  // ==========================================
  // MAISON, SPORT & JOUETS
  // ==========================================
  { id: 'decathlon-ch', name: 'Decathlon.ch', country: 'CH', category: 'lifestyle', badge: 'Sport & Loisirs', color: '#0284c7', url: (q) => `https://www.decathlon.ch/fr/search?Ntt=${encodeURIComponent(q)}` },
  { id: 'ikea-ch', name: 'IKEA.ch', country: 'CH', category: 'lifestyle', badge: 'Meubles & Déco', color: '#facc15', url: (q) => `https://www.ikea.com/ch/fr/search/?q=${encodeURIComponent(q)}` },
  { id: 'conforama-ch', name: 'Conforama.ch', country: 'CH', category: 'lifestyle', badge: 'Maison & Électro', color: '#dc2626', url: (q) => `https://www.conforama.ch/fr/search/?text=${encodeURIComponent(q)}` },
  { id: 'smyths-ch', name: 'Smyths Toys.ch', country: 'CH', category: 'lifestyle', badge: 'Jouets & Jeux CH', color: '#38bdf8', url: (q) => `https://www.smythstoys.com/ch/fr-ch/search/?text=${encodeURIComponent(q)}` },
  { id: 'fcw-ch', name: 'Franz Carl Weber', country: 'CH', category: 'lifestyle', badge: 'Jouets Suisse', color: '#f43f5e', url: (q) => `https://www.fcw.ch/fr/search?q=${encodeURIComponent(q)}` },

  // ==========================================
  // PIÈCES AUTO, PNEUS & GARAGE (CH + UE)
  // ==========================================
  { id: 'derendinger-ch', name: 'Derendinger.ch', country: 'CH', category: 'auto', badge: 'N°1 Pro Garage Suisse', color: '#ef4444', url: () => `https://www.derendinger.ch/fr/` },
  { id: 'rupteur-ch', name: 'Rupteur.ch', country: 'CH', category: 'auto', badge: 'Genève • 100k+ Pièces CH', color: '#f97316', url: (q) => `https://www.rupteur.ch/fr/recherche?search_query=${encodeURIComponent(q)}` },
  { id: 'e-teile-ch', name: 'E-teile.ch', country: 'CH', category: 'auto', badge: 'Pièces Auto Suisse', color: '#38bdf8', url: () => `https://www.e-teile.ch/` },
  { id: 'autodoc-ch', name: 'AutoDoc.ch', country: 'CH', category: 'auto', badge: 'Pièces Auto & Outils', color: '#fb923c', url: (q) => `https://www.auto-doc.ch/search?keyword=${encodeURIComponent(q)}` },
  { id: 'reifendirekt-ch', name: 'ReifenDirekt.ch', country: 'CH', category: 'auto', badge: 'Pneus & Jantes CH', color: '#10b981', url: (q) => `https://www.reifendirekt.ch/cgi-bin/rshop.pl?suchen=${encodeURIComponent(q)}` },
  { id: '123pneus-ch', name: '123pneus.ch', country: 'CH', category: 'auto', badge: 'N°1 Pneus Suisse Romande', color: '#34d399', url: (q) => `https://www.123pneus.ch/cgi-bin/rshop.pl?suchen=${encodeURIComponent(q)}` },
  { id: 'centralepneus-ch', name: 'Centralepneus.ch', country: 'CH', category: 'auto', badge: 'Pneus Discount & Montage CH', color: '#22c55e', url: () => `https://www.centralepneus.ch/` },
  { id: 'pneus-online-ch', name: 'Pneus-Online-Suisse.ch', country: 'CH', category: 'auto', badge: 'Pneus Auto, Moto & 4x4 CH', color: '#38bdf8', url: () => `https://www.pneus-online-suisse.ch/` },
  { id: 'top-pneus-ch', name: 'Top-pneus.ch', country: 'CH', category: 'auto', badge: 'Pneus Pas Chers CH', color: '#fbbf24', url: () => `https://www.top-pneus.ch/` },
  { id: 'giga-pneus-ch', name: 'Giga-pneus.ch', country: 'CH', category: 'auto', badge: 'Grand Choix Pneus CH', color: '#0ea5e9', url: (q) => `https://www.giga-pneus.ch/cgi-bin/rshop.pl?suchen=${encodeURIComponent(q)}` },
  { id: 'mister-auto', name: 'Mister-Auto.com', country: 'FR', category: 'auto', badge: 'Pièces Auto Neuves FR/CH', color: '#f59e0b', url: (q) => `https://www.mister-auto.com/recherche/?q=${encodeURIComponent(q)}` },
  { id: 'oscaro', name: 'Oscaro.com', country: 'FR', category: 'auto', badge: 'N°1 Pièces Détachées FR', color: '#0ea5e9', url: (q) => `https://www.oscaro.com/recherche?q=${encodeURIComponent(q)}` },
  { id: 'pieceauto-discount', name: 'Pieceauto-discount.com', country: 'FR', category: 'auto', badge: 'Pièces Origine Discount', color: '#eab308', url: (q) => `https://www.pieceauto-discount.com/recherche?search=${encodeURIComponent(q)}` },
  { id: 'b-parts', name: 'B-Parts.com', country: 'GLOBAL', category: 'auto', badge: 'Occasion OEM Garantie 12m', color: '#22c55e', url: (q) => `https://www.b-parts.com/fr/recherche?q=${encodeURIComponent(q)}` },

  // ==========================================
  // B2B, GROSSISTES & SOURCING DIRECT
  // ==========================================
  { id: 'alibaba', name: 'Alibaba.com', country: 'GLOBAL', category: 'sourcing', badge: 'Usines & Gros B2B', color: '#f97316', url: (q) => `https://www.alibaba.com/trade/search?SearchText=${encodeURIComponent(q)}` },
  { id: '1688', name: '1688.com', country: 'GLOBAL', category: 'sourcing', badge: 'Prix Grossiste Chine', color: '#ef4444', url: (q) => `https://s.1688.com/selloffer/offer_search.htm?keywords=${encodeURIComponent(q)}` },
  { id: 'made-in-china', name: 'Made-in-China.com', country: 'GLOBAL', category: 'sourcing', badge: 'Fabricants & B2B', color: '#38bdf8', url: (q) => `https://www.made-in-china.com/productdirectory.do?word=${encodeURIComponent(q)}` },
  { id: 'globalsources', name: 'GlobalSources.com', country: 'GLOBAL', category: 'sourcing', badge: 'Sourcing Vérifié B2B', color: '#0ea5e9', url: (q) => `https://www.globalsources.com/searchList/products?keyWord=${encodeURIComponent(q)}` },
  { id: 'dhgate', name: 'DHgate.com', country: 'GLOBAL', category: 'sourcing', badge: 'Gros & Détail Direct', color: '#fb923c', url: (q) => `https://www.dhgate.com/wholesale/search.do?searchkey=${encodeURIComponent(q)}` },
  { id: 'cjdropshipping', name: 'CJ Dropshipping', country: 'GLOBAL', category: 'sourcing', badge: 'Catalogue & Entrepôts UE', color: '#f59e0b', url: (q) => `https://cjdropshipping.com/search/${encodeURIComponent(q)}.html` },
  { id: 'bigbuy', name: 'BigBuy.eu', country: 'GLOBAL', category: 'sourcing', badge: 'Grossiste Europe B2B', color: '#3b82f6', url: (q) => `https://www.bigbuy.eu/fr/search/${encodeURIComponent(q)}` },
  { id: 'zendrop', name: 'Zendrop', country: 'GLOBAL', category: 'sourcing', badge: 'Sourcing & Dropshipping', color: '#818cf8', url: (q) => `https://app.zendrop.com/marketplace?search=${encodeURIComponent(q)}` },
  { id: 'modalyst', name: 'Modalyst', country: 'GLOBAL', category: 'sourcing', badge: 'Marques & Fournisseurs', color: '#e879f9', url: (q) => `https://www.modalyst.co/marketplace/?q=${encodeURIComponent(q)}` },
  { id: 'eprolo', name: 'EPROLO', country: 'GLOBAL', category: 'sourcing', badge: 'Fulfillment & Sourcing', color: '#06b6d4', url: (q) => `https://www.eprolo.com/product-search/?keyword=${encodeURIComponent(q)}` },
  { id: 'wholesale2b', name: 'Wholesale2B', country: 'GLOBAL', category: 'sourcing', badge: '100+ Grossistes Multi-Niches', color: '#10b981', url: (q) => `https://www.wholesale2b.com/search?q=${encodeURIComponent(q)}` },
  { id: 'doba', name: 'Doba', country: 'GLOBAL', category: 'sourcing', badge: 'Grossistes US & Global', color: '#22c55e', url: (q) => `https://www.doba.com/catalog?keyword=${encodeURIComponent(q)}` },
  { id: 'salehoo', name: 'SaleHoo', country: 'GLOBAL', category: 'sourcing', badge: 'Annuaire Fournisseurs', color: '#38bdf8', url: (q) => `https://www.salehoo.com/directory?search=${encodeURIComponent(q)}` },
  { id: 'autods', name: 'AutoDS', country: 'GLOBAL', category: 'sourcing', badge: 'Marketplace Sourcing Auto', color: '#6366f1', url: (q) => `https://app.autods.com/marketplace?search=${encodeURIComponent(q)}` },
  { id: 'hypersku', name: 'HyperSKU', country: 'GLOBAL', category: 'sourcing', badge: 'Agents & Livraison Rapide', color: '#a855f7', url: () => `https://www.hypersku.com/` },
  { id: 'crowdship', name: 'Crowdship.io', country: 'GLOBAL', category: 'sourcing', badge: 'Réseau Fournisseurs Direct', color: '#14b8a6', url: () => `https://crowdship.io/` },
  { id: 'pinduoduo', name: 'Pinduoduo (PDD)', country: 'GLOBAL', category: 'sourcing', badge: 'Usines Chine (Maison-mère Temu)', color: '#f43f5e', url: () => `https://www.pinduoduo.com/` },

  // ==========================================
  // PETITES ANNONCES, OCCASION & SECONDE MAIN
  // ==========================================
  { id: 'anibis-ch', name: 'Anibis.ch', country: 'CH', category: 'classifieds', badge: 'N°1 Annonces Suisse Romande', color: '#0ea5e9', url: (q) => `https://www.anibis.ch/fr/q?query=${encodeURIComponent(q)}` },
  { id: 'tutti-ch', name: 'Tutti.ch', country: 'CH', category: 'classifieds', badge: 'Petites Annonces Suisse', color: '#ef4444', url: (q) => `https://www.tutti.ch/fr/q?query=${encodeURIComponent(q)}` },
  { id: 'ricardo', name: 'Ricardo.ch', country: 'CH', category: 'classifieds', badge: 'Enchères & Occasion CH', color: '#f59e0b', url: (q) => `https://www.ricardo.ch/fr/s/${encodeURIComponent(q)}` },
  { id: 'petitesannonces-ch', name: 'PetitesAnnonces.ch', country: 'CH', category: 'classifieds', badge: 'Annonces Gratuites CH', color: '#38bdf8', url: (q) => `https://www.petitesannonces.ch/recherche?q=${encodeURIComponent(q)}` },
  { id: 'joomil-ch', name: 'Joomil.ch', country: 'CH', category: 'classifieds', badge: 'Annonces Suisse Romande', color: '#10b981', url: () => `https://www.joomil.ch/` },
  { id: 'marko-ch', name: 'Marko.ch', country: 'CH', category: 'classifieds', badge: 'Mode Seconde Main CH', color: '#e879f9', url: () => `https://www.marko.ch/` },
  { id: 'pikitup-ch', name: 'Pikitup.ch', country: 'CH', category: 'classifieds', badge: 'Dons & Économie Circulaire CH', color: '#22c55e', url: () => `https://www.pikitup.ch/` },
  { id: 'recyclage-market-ch', name: 'Recyclage-Market.ch', country: 'CH', category: 'classifieds', badge: 'Brocante & Seconde Main CH', color: '#14b8a6', url: () => `https://www.recyclage-market.ch/` },
  { id: 'leboncoin-fr', name: 'Leboncoin.fr', country: 'FR', category: 'classifieds', badge: 'N°1 Petites Annonces FR', color: '#f97316', url: (q) => `https://www.leboncoin.fr/recherche?text=${encodeURIComponent(q)}` },
  { id: 'kleinanzeigen-de', name: 'Kleinanzeigen.de', country: 'DE', category: 'classifieds', badge: 'Annonces Allemagne', color: '#84cc16', url: (q) => `https://www.kleinanzeigen.de/s-${encodeURIComponent(q)}/k0` },
  { id: 'subito-it', name: 'Subito.it', country: 'IT', category: 'classifieds', badge: 'Petites Annonces Italie', color: '#ef4444', url: (q) => `https://www.subito.it/annunci-italia/vendita/usato/?q=${encodeURIComponent(q)}` },
  { id: 'willhaben-at', name: 'Willhaben.at', country: 'AT', category: 'classifieds', badge: 'Annonces Autriche', color: '#38bdf8', url: (q) => `https://www.willhaben.at/iad/kaufen-und-verkaufen/marktplatz?q=${encodeURIComponent(q)}` },
  { id: 'facebook-marketplace', name: 'Facebook Marketplace', country: 'GLOBAL', category: 'classifieds', badge: 'Local & Occasion Directe', color: '#3b82f6', url: (q) => `https://www.facebook.com/marketplace/search/?query=${encodeURIComponent(q)}` },
  { id: 'vinted', name: 'Vinted', country: 'GLOBAL', category: 'classifieds', badge: 'Mode & Objets Seconde Main', color: '#06b6d4', url: (q) => `https://www.vinted.ch/catalog?search_text=${encodeURIComponent(q)}` },
  { id: 'ebay', name: 'eBay.ch', country: 'GLOBAL', category: 'classifieds', badge: 'Enchères, Occasion & Neuf', color: '#38bdf8', url: (q) => `https://www.ebay.ch/sch/i.html?_nkw=${encodeURIComponent(q)}` },
  { id: '2ememain-be', name: '2ememain.be', country: 'GLOBAL', category: 'classifieds', badge: 'Annonces Belgique', color: '#f59e0b', url: (q) => `https://www.2ememain.be/q/${encodeURIComponent(q)}` },
  { id: 'marktplaats-nl', name: 'Marktplaats.nl', country: 'GLOBAL', category: 'classifieds', badge: 'Annonces Pays-Bas', color: '#fb923c', url: (q) => `https://www.marktplaats.nl/q/${encodeURIComponent(q)}` },
  { id: 'wallapop', name: 'Wallapop', country: 'GLOBAL', category: 'classifieds', badge: 'Seconde Main Europe', color: '#2dd4bf', url: (q) => `https://fr.wallapop.com/app/search?keywords=${encodeURIComponent(q)}` },
  { id: 'milanuncios', name: 'Milanuncios', country: 'GLOBAL', category: 'classifieds', badge: 'Annonces Espagne', color: '#22c55e', url: (q) => `https://www.milanuncios.com/anuncios/${encodeURIComponent(q)}.htm` },
  { id: 'gumtree', name: 'Gumtree', country: 'GLOBAL', category: 'classifieds', badge: 'Annonces UK & International', color: '#4ade80', url: (q) => `https://www.gumtree.com/search?q=${encodeURIComponent(q)}` },
];

function getMerchantHomeUrl(merchant) {
  try {
    const parsed = new URL(merchant.url('test'));
    return `${parsed.origin}/`;
  } catch {
    return merchant.url('');
  }
}

export function buildDirectMerchantLinks(query, countryFilter = [], category = 'all') {
  const cleanQ = String(query || '').trim();
  return MERCHANTS.filter((m) => {
    const matchCountry =
      countryFilter.length === 0 || countryFilter.includes(m.country) || m.country === 'GLOBAL';
    const matchCat = category === 'all' || m.category === category;
    return matchCountry && matchCat;
  }).map((m) => ({
    id: m.id,
    name: m.name,
    country: m.country,
    category: m.category,
    badge: m.badge,
    color: m.color,
    url: cleanQ ? m.url(cleanQ) : getMerchantHomeUrl(m),
  }));
}
