import { MERCHANTS } from './merchants.mjs';

/**
 * Détecte les numéros de référence (OEM, EAN/code-barres, modèle, dimensions pneus, voltage/taille)
 * et recommande les catégories & requêtes optimisées.
 */
function heuristicRefineSearch(rawText = '') {
  const original = String(rawText || '').trim();
  const cleaned = original
    .replace(/^(bonjour|salut|je cherche|je voudrais|trouve[- ]moi|trouver|cherche|comparer|prix pour|combien coûte|combien coute)\s+/i, '')
    .replace(/\s+(s'il te plait|s'il vous plait|svp|merci)$/i, '')
    .trim();

  const lower = cleaned.toLowerCase();

  // Extraction de codes/références (EAN, OEM auto, modèles alphanumériques, dimensions pneus)
  const tireMatch = cleaned.match(/\b(\d{3})\s*[/\s-]?\s*(\d{2})\s*[rR]\s*(\d{2})\b/);
  const eanMatch = cleaned.match(/\b(\d{7,14})\b/g) || [];
  const refMatches = cleaned.match(/\b[A-Z0-9]{2,}(?:[-./][A-Z0-9]{2,})+\b|\b(?=[A-Z0-9]*\d)(?=[A-Z0-9]*[A-Za-z])[A-Za-z0-9]{5,18}\b/g) || [];
  const voltMatch = cleaned.match(/\b(\d{1,2}\s*[vV]|\d{3,4}\s*[wW])\b/);

  let detectedCategory = 'general';
  const refinements = [];
  const questions = [];

  if (tireMatch || /pneu|frein|plaquette|disque|alternateur|embrayage|amortisseur|filtre|pare-choc|phare|auto|voiture|bmw|audi|vw|mercedes|peugeot|renault|oe\b|oem\b/.test(lower)) {
    detectedCategory = 'auto';
    if (tireMatch) {
      const normalizedTire = `${tireMatch[1]}/${tireMatch[2]} R${tireMatch[3]}`;
      refinements.push(`${normalizedTire} 4 saisons`);
      refinements.push(`${normalizedTire} hiver Michelin`);
      refinements.push(`${normalizedTire} été premier prix`);
    } else {
      refinements.push(`${cleaned} pièce d'origine OEM`);
      refinements.push(`${cleaned} Bosch / Valeo`);
      refinements.push(`${cleaned} occasion B-Parts`);
    }
    questions.push('Avez-vous le numéro OEM / carte grise ou l’année exacte du véhicule ?');
    questions.push('Souhaitez-vous comparer le neuf (Oscaro/Rupteur) et l’occasion (B-Parts) ?');
  } else if (/chaussure|basket|sneaker|nike|adidas|puma|salomon|jordan|veste|pantalon|jean|pull|robe|manteau|taille|pointure/.test(lower)) {
    detectedCategory = 'fashion';
    refinements.push(`${cleaned} homme`);
    refinements.push(`${cleaned} femme`);
    refinements.push(`${cleaned} promo soldes`);
    questions.push('Quelle pointure / taille et quelle couleur souhaitez-vous ?');
    questions.push('Voulez-vous inclure la seconde main (Vinted, Marko.ch) ?');
  } else if (/perceuse|visseuse|scie|makita|bosch|dewalt|hilti|festool|facom|milwaukee|meuleuse|ponceuse|outillage/.test(lower)) {
    detectedCategory = 'tools';
    refinements.push(`${cleaned} sans batterie (solo)`);
    refinements.push(`${cleaned} coffret + 2 batteries`);
    refinements.push(`${cleaned} brushless pro`);
    questions.push('Avec batteries & chargeur ou machine nue (solo) ?');
    questions.push('Usage bricolage ou chantier intensif Pro (Hilti/Festool/Makita) ?');
  } else if (/occasion|pas cher|seconde main|usagé|brocante|vintage|don|gratuit/.test(lower)) {
    detectedCategory = 'classifieds';
    refinements.push(cleaned.replace(/\b(occasion|pas cher|seconde main)\b/gi, '').trim() || cleaned);
    questions.push('Privilégier la Suisse romande (Anibis, Tutti, Ricardo) ou aussi la France (Leboncoin) ?');
  } else {
    refinements.push(`${cleaned} meilleur prix`);
    refinements.push(`${cleaned} promo`);
    if (voltMatch) refinements.push(`${cleaned} kit complet`);
    questions.push('Avez-vous une marque précise ou un budget maximum en CHF ?');
    questions.push('Neuf uniquement ou aussi comparé en occasion ?');
  }

  const detectedCodes = Array.from(
    new Set([
      ...eanMatch,
      ...(tireMatch ? [`${tireMatch[1]}/${tireMatch[2]} R${tireMatch[3]}`] : []),
      ...refMatches.slice(0, 4),
    ])
  ).slice(0, 5);

  const recommendedStores = MERCHANTS.filter((m) => m.category === detectedCategory)
    .slice(0, 5)
    .map((m) => m.name);

  return {
    mode: 'local-assistant',
    optimizedQuery: detectedCodes[0] && cleaned.length > 45 ? `${cleaned.split(' ').slice(0, 5).join(' ')} ${detectedCodes[0]}` : cleaned,
    detectedCategory,
    detectedCodes,
    suggestions: Array.from(new Set([cleaned, ...refinements].filter(Boolean))).slice(0, 4),
    followUpQuestions: questions,
    recommendedStores,
    summary: detectedCodes.length
      ? `Code/référence détecté (${detectedCodes.join(', ')}) — recherche ciblée sur la catégorie « ${detectedCategory} ».`
      : `Requête nettoyée et orientée vers la catégorie « ${detectedCategory} ».`,
  };
}

async function callGemini({ prompt, imageBase64, mimeType, apiKey }) {
  const parts = [{ text: prompt }];
  if (imageBase64) {
    parts.push({
      inlineData: {
        mimeType: mimeType || 'image/jpeg',
        data: imageBase64,
      },
    });
  }

  const candidateModels = [
    'gemini-flash-lite-latest',
    'gemini-3-flash-preview',
    'gemini-3.8-flash',
    'gemini-flash-latest',
    'gemini-2.5-flash',
  ];

  let lastErr = 'Gemini indisponible';
  for (const model of candidateModels) {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 6500);
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`,
        {
          method: 'POST',
          signal: controller.signal,
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ role: 'user', parts }],
            generationConfig: {
              temperature: 0.2,
              responseMimeType: 'application/json',
            },
          }),
        }
      );
      clearTimeout(timer);
      if (res.ok) {
        const json = await res.json();
        const rawText = json?.candidates?.[0]?.content?.parts?.[0]?.text || '{}';
        return JSON.parse(rawText);
      }
      const errText = await res.text().catch(() => '');
      lastErr = `Gemini (${model}) HTTP ${res.status}: ${errText.slice(0, 140)}`;
      if (![404, 429, 500, 503].includes(res.status)) {
        throw new Error(lastErr);
      }
    } catch (err) {
      lastErr = err instanceof Error ? err.message : String(err);
    }
  }
  throw new Error(lastErr);
}

async function callOpenAi({ prompt, imageBase64, mimeType, apiKey }) {
  const userContent = imageBase64
    ? [
        { type: 'text', text: prompt },
        {
          type: 'image_url',
          image_url: { url: `data:${mimeType || 'image/jpeg'};base64,${imageBase64}` },
        },
      ]
    : prompt;

  const res = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: 'gpt-4o-mini',
      temperature: 0.2,
      response_format: { type: 'json_object' },
      messages: [
        {
          role: 'system',
          content: 'Tu es un assistant shopping expert pour la Suisse et les pays voisins. Réponds uniquement en JSON valide.',
        },
        { role: 'user', content: userContent },
      ],
    }),
  });
  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`OpenAI HTTP ${res.status}: ${errText.slice(0, 140)}`);
  }
  const json = await res.json();
  const rawText = json?.choices?.[0]?.message?.content || '{}';
  return JSON.parse(rawText);
}

export async function analyzeWithAi({
  text = '',
  ocrText = '',
  barcode = '',
  imageDataUrl = '',
  geminiKey = '',
  openaiKey = '',
}) {
  const combinedText = [barcode ? `Code-barres ${barcode}` : '', text, ocrText]
    .filter(Boolean)
    .join(' ')
    .trim();

  const fallback = heuristicRefineSearch(combinedText || 'produit');

  let imageBase64 = '';
  let mimeType = 'image/jpeg';
  if (imageDataUrl && imageDataUrl.includes(',')) {
    const [head, body] = imageDataUrl.split(',');
    const m = head.match(/data:([^;]+);base64/);
    if (m) mimeType = m[1];
    imageBase64 = body;
  }

  const hasVisionInput = Boolean(imageBase64);
  const canUseGemini = Boolean(geminiKey);
  const canUseOpenAi = Boolean(openaiKey);

  if (!canUseGemini && !canUseOpenAi) {
    return {
      ...fallback,
      visionConfigured: false,
      needsVisionKey: hasVisionInput && !combinedText,
    };
  }

  const prompt = `Analyse cette demande utilisateur (et/ou cette photo d'objet, d'étiquette, de numéro de pièce OEM, de référence produit ou de code-barres) pour un comparateur de prix en Suisse et pays voisins.
Texte saisi/vocal : "${text}"
Texte OCR lu sur l'image : "${ocrText}"
Code-barres détecté : "${barcode}"

Retourne strictement un objet JSON avec ces clés exactes :
{
  "optimizedQuery": "requête courte et ultra précise (marque + modèle + référence s'il y en a)",
  "detectedCategory": "general" | "fashion" | "tools" | "auto" | "classifieds" | "lifestyle" | "sourcing",
  "detectedCodes": ["codes/numéros OEM/EAN/références détectés"],
  "suggestions": ["3 ou 4 variantes de recherche plus précises en français"],
  "followUpQuestions": ["1 ou 2 questions courtes pour affiner si utile"],
  "summary": "résumé court en 1 phrase de ce que l'IA a identifié"
}`;

  try {
    const aiOut = canUseGemini
      ? await callGemini({ prompt, imageBase64, mimeType, apiKey: geminiKey })
      : await callOpenAi({ prompt, imageBase64, mimeType, apiKey: openaiKey });

    const cat = ['general', 'fashion', 'tools', 'auto', 'classifieds', 'lifestyle', 'sourcing'].includes(
      aiOut.detectedCategory
    )
      ? aiOut.detectedCategory
      : fallback.detectedCategory;

    const recommendedStores = MERCHANTS.filter((m) => m.category === cat)
      .slice(0, 5)
      .map((m) => m.name);

    return {
      mode: canUseGemini ? 'gemini-vision' : 'openai-vision',
      visionConfigured: true,
      needsVisionKey: false,
      optimizedQuery: String(aiOut.optimizedQuery || fallback.optimizedQuery).trim(),
      detectedCategory: cat,
      detectedCodes: Array.isArray(aiOut.detectedCodes) ? aiOut.detectedCodes : fallback.detectedCodes,
      suggestions:
        Array.isArray(aiOut.suggestions) && aiOut.suggestions.length > 0
          ? aiOut.suggestions.slice(0, 4)
          : fallback.suggestions,
      followUpQuestions:
        Array.isArray(aiOut.followUpQuestions) ? aiOut.followUpQuestions.slice(0, 2) : fallback.followUpQuestions,
      recommendedStores,
      summary: String(aiOut.summary || fallback.summary),
    };
  } catch (err) {
    return {
      ...fallback,
      visionConfigured: true,
      needsVisionKey: false,
      aiError: err instanceof Error ? err.message : 'Erreur API Vision',
    };
  }
}
