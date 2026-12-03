import { useRef, useState } from 'react';
import {
  Barcode,
  Bot,
  Camera,
  Image as ImageIcon,
  Loader2,
  Search,
  Send,
  Sparkles,
  Upload,
  X,
} from 'lucide-react';
import type { AiAnalysisResult, MerchantCategory } from '../types/market';

interface AiSearchPanelProps {
  currentQuery: string;
  geminiKey: string;
  aiAnalysis: AiAnalysisResult | null;
  analyzing: boolean;
  imagePreview: string | null;
  statusNote: string | null;
  onAnalyzeRequest: (opts: {
    text?: string;
    imageDataUrl?: string | null;
    autoSearch?: boolean;
  }) => Promise<void>;
  onSelectQuery: (q: string, category?: MerchantCategory) => void;
  onClearImage: () => void;
  onOpenKeysModal: () => void;
  onClose: () => void;
}

export function AiSearchPanel({
  currentQuery,
  geminiKey,
  aiAnalysis,
  analyzing,
  imagePreview,
  statusNote,
  onAnalyzeRequest,
  onSelectQuery,
  onClearImage,
  onOpenKeysModal,
  onClose,
}: AiSearchPanelProps) {
  const [aiPrompt, setAiPrompt] = useState(currentQuery);
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);

  const readFileAsDataUrl = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        void onAnalyzeRequest({ text: aiPrompt, imageDataUrl: reader.result, autoSearch: false });
      }
    };
    reader.readAsDataURL(file);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file && file.type.startsWith('image/')) {
      readFileAsDataUrl(file);
    }
  };

  return (
    <section
      className="search-hero"
      style={{
        borderColor: 'rgba(168, 85, 247, 0.45)',
        background: 'rgba(15, 20, 42, 0.92)',
      }}
      onDragOver={(e) => {
        e.preventDefault();
        setIsDragging(true);
      }}
      onDragLeave={() => setIsDragging(false)}
      onDrop={handleDrop}
    >
      <div className="section-header" style={{ marginTop: 0, marginBottom: 12 }}>
        <h2 className="section-title">
          <Bot size={20} color="#c084fc" /> Agent IA de Recherche Multimodale (Voix, Image, Références &amp; Codes)
        </h2>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          {!aiAnalysis?.visionConfigured && !geminiKey && (
            <button type="button" className="btn" onClick={onOpenKeysModal} style={{ fontSize: '0.76rem' }}>
              <Sparkles size={13} color="#fde047" /> Activer Vision IA (Gemini)
            </button>
          )}
          <button type="button" className="btn" onClick={onClose}>
            <X size={15} /> Fermer
          </button>
        </div>
      </div>

      {/* Saisie texte libre pour que l'IA précise la recherche */}
      <form
        className="search-form"
        style={{ marginBottom: 12 }}
        onSubmit={(e) => {
          e.preventDefault();
          void onAnalyzeRequest({ text: aiPrompt, imageDataUrl: imagePreview, autoSearch: false });
        }}
      >
        <div className="search-input-wrap">
          <Sparkles size={17} className="search-icon" color="#c084fc" />
          <input
            type="text"
            className="search-input"
            style={{ padding: '11px 14px 11px 42px', fontSize: '0.92rem' }}
            value={aiPrompt}
            onChange={(e) => setAiPrompt(e.target.value)}
            placeholder="Décrivez votre besoin ou collez une référence (ex: pneu hiver 205/55 R16, pièce Bosch 0986494123, basket Nike noire)..."
          />
        </div>
        <button
          type="submit"
          className="btn btn-active"
          disabled={analyzing || (!aiPrompt.trim() && !imagePreview)}
        >
          {analyzing ? <Loader2 size={15} className="spin" /> : <Send size={15} />}
          {analyzing ? 'Analyse…' : 'Préciser avec l’IA'}
        </button>
      </form>

      {/* Zone Photo / Caméra / Scanner Code-barres & OCR */}
      <div
        style={{
          display: 'flex',
          gap: 12,
          flexWrap: 'wrap',
          alignItems: 'center',
          padding: 12,
          borderRadius: 12,
          border: `1px dashed ${isDragging ? '#c084fc' : 'rgba(148, 163, 184, 0.35)'}`,
          background: isDragging ? 'rgba(168, 85, 247, 0.14)' : 'rgba(7, 11, 20, 0.55)',
          marginBottom: 14,
        }}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          style={{ display: 'none' }}
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) readFileAsDataUrl(file);
            e.target.value = '';
          }}
        />
        <input
          ref={cameraInputRef}
          type="file"
          accept="image/*"
          capture="environment"
          style={{ display: 'none' }}
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) readFileAsDataUrl(file);
            e.target.value = '';
          }}
        />

        {imagePreview && (
          <div style={{ position: 'relative' }}>
            <img
              src={imagePreview}
              alt="Aperçu analyse"
              style={{
                width: 68,
                height: 68,
                objectFit: 'cover',
                borderRadius: 10,
                border: '1px solid rgba(192, 132, 252, 0.5)',
              }}
            />
            <button
              type="button"
              onClick={onClearImage}
              title="Retirer l'image"
              style={{
                position: 'absolute',
                top: -6,
                right: -6,
                width: 22,
                height: 22,
                borderRadius: '50%',
                border: 'none',
                background: '#ef4444',
                color: '#fff',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <X size={12} />
            </button>
          </div>
        )}

        <div style={{ flex: 1, minWidth: 220 }}>
          <div style={{ fontSize: '0.84rem', fontWeight: 700, color: '#e2e8f0' }}>
            <ImageIcon size={14} style={{ verticalAlign: 'middle', marginRight: 6 }} color="#38bdf8" />
            Reconnaissance par Photo, Étiquette, Code-barres EAN ou Numéro OEM
          </div>
          <div style={{ fontSize: '0.75rem', color: 'var(--muted)', marginTop: 2 }}>
            Prenez une photo, importez une image, glissez-déposez ici ou collez une capture (`Ctrl+V`).
          </div>
          {statusNote && (
            <div style={{ fontSize: '0.76rem', color: '#fde047', marginTop: 4 }}>{statusNote}</div>
          )}
        </div>

        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button type="button" className="btn" onClick={() => cameraInputRef.current?.click()}>
            <Camera size={15} color="#34d399" /> Caméra / Photo
          </button>
          <button type="button" className="btn" onClick={() => fileInputRef.current?.click()}>
            <Upload size={15} color="#38bdf8" /> Importer Image
          </button>
        </div>
      </div>

      {/* Résultat d'analyse IA */}
      {aiAnalysis && (
        <div
          style={{
            display: 'grid',
            gap: 10,
            padding: 14,
            borderRadius: 12,
            background: 'rgba(168, 85, 247, 0.08)',
            border: '1px solid rgba(192, 132, 252, 0.32)',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
            <div style={{ fontSize: '0.86rem', color: '#f8fafc', fontWeight: 700 }}>
              ✨ {aiAnalysis.summary}
            </div>
            <span style={{ fontSize: '0.72rem', color: '#c084fc', fontWeight: 700 }}>
              Catégorie : {aiAnalysis.detectedCategory.toUpperCase()}
            </span>
          </div>

          {aiAnalysis.needsVisionKey && (
            <div style={{ fontSize: '0.78rem', color: '#fde68a' }}>
              ℹ️ Aucun texte ou code-barres n’était lisible sur cette photo. Ajoutez une clé gratuite{' '}
              <strong>Gemini</strong> via « Activer Vision IA » pour reconnaître directement les objets visuels sans texte.
            </div>
          )}

          {aiAnalysis.aiError && (
            <div style={{ fontSize: '0.78rem', color: '#fda4af' }}>
              ⚠️ Vision IA : {aiAnalysis.aiError}
            </div>
          )}

          {aiAnalysis.detectedCodes.length > 0 && (
            <div className="chip-group">
              <span style={{ fontSize: '0.76rem', color: '#cbd5e1', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                <Barcode size={14} color="#34d399" /> Numéros / Références :
              </span>
              {aiAnalysis.detectedCodes.map((code) => (
                <button
                  key={code}
                  type="button"
                  className="chip selected"
                  onClick={() => onSelectQuery(code, aiAnalysis.detectedCategory)}
                >
                  Chercher « {code} »
                </button>
              ))}
            </div>
          )}

          <div className="chip-group">
            <span style={{ fontSize: '0.76rem', color: '#cbd5e1' }}>Recherches précises suggérées :</span>
            {aiAnalysis.suggestions.map((sug) => (
              <button
                key={sug}
                type="button"
                className="btn btn-active"
                style={{ padding: '6px 12px', fontSize: '0.8rem' }}
                onClick={() => onSelectQuery(sug, aiAnalysis.detectedCategory)}
              >
                <Search size={13} /> {sug}
              </button>
            ))}
          </div>

          {aiAnalysis.followUpQuestions.length > 0 && (
            <div style={{ fontSize: '0.76rem', color: 'var(--muted)' }}>
              💡 Pour affiner encore : {aiAnalysis.followUpQuestions.join(' • ')}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
