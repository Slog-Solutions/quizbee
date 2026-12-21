import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ChevronLeft, ChevronRight, RotateCw, CheckCircle2, Layers, Sparkles } from 'lucide-react';
import { apiRequest } from '../../utils/api';
import type { Resource } from '../../types';

export const LearnerFlashcardsPage: React.FC = () => {
  const { activityId } = useParams<{ activityId: string }>();
  const [resource, setResource] = useState<Resource | null>(null);
  const [loading, setLoading] = useState(true);
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [knownIds, setKnownIds] = useState<Record<string, boolean>>({});
  const [mnemonicByCard, setMnemonicByCard] = useState<
    Record<string, { headline: string; guidance: string; steps: string[] }>
  >({});
  const [loadingMnemonic, setLoadingMnemonic] = useState(false);

  useEffect(() => {
    if (!activityId) return;
    apiRequest<Resource>(`/api/resources/${activityId}`)
      .then((res) => {
        if (res.ok && res.data) setResource(res.data);
      })
      .finally(() => setLoading(false));
  }, [activityId]);

  if (loading) {
    return <div className="p-12 text-center text-sm font-bold text-[#756873]">Loading flashcard deck...</div>;
  }

  const cards = resource?.flashcards || [];

  if (!resource || cards.length === 0) {
    return (
      <div className="p-8 max-w-2xl mx-auto text-center space-y-4">
        <Layers className="w-10 h-10 text-[#FF319F] mx-auto" />
        <h2 className="font-display text-xl font-black text-[#3D172D]">
          {resource ? 'This deck has no flashcards yet.' : 'Flashcard deck not found.'}
        </h2>
        <Link
          to="/learn"
          className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#3D172D] text-white text-xs font-bold"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Learning Home
        </Link>
      </div>
    );
  }

  const card = cards[index] || cards[0];
  const knownCount = Object.values(knownIds).filter(Boolean).length;

  const goCard = (nextIdx: number) => {
    setFlipped(false);
    setIndex((nextIdx + cards.length) % cards.length);
  };

  const handleAiMnemonic = async () => {
    if (!card || !resource) return;
    setLoadingMnemonic(true);
    try {
      const { ok, data } = await apiRequest<{
        success?: boolean;
        coach?: { headline: string; guidance: string; steps: string[] };
      }>('/api/ai/study-coach', {
        method: 'POST',
        body: JSON.stringify({
          mode: 'flashcard_mnemonic',
          topic: resource.title,
          front: card.front,
          back: card.back,
        }),
      });
      if (ok && data?.coach) {
        setMnemonicByCard((prev) => ({ ...prev, [card.id]: data.coach! }));
      }
    } finally {
      setLoadingMnemonic(false);
    }
  };

  return (
    <div className="p-4 sm:p-8 max-w-3xl mx-auto space-y-6">
      <div className="flex items-center justify-between gap-3">
        <Link to="/learn" className="inline-flex items-center gap-1.5 text-xs font-bold text-[#756873] hover:text-[#3D172D]">
          <ArrowLeft className="w-4 h-4" />
          Back to Home
        </Link>
        <span className="px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 text-xs font-bold">
          Mastered {knownCount} / {cards.length}
        </span>
      </div>

      <div className="text-center space-y-1">
        <h1 className="font-display text-2xl font-black text-[#3D172D]">{resource.title}</h1>
        <p className="text-xs text-[#756873]">
          Card {index + 1} of {cards.length} • Click the card to flip between term and explanation
        </p>
      </div>

      <button
        type="button"
        onClick={() => setFlipped((f) => !f)}
        className="w-full min-h-[260px] rounded-3xl border-2 border-[#E8DDE4] bg-white hover:border-[#FF319F] p-8 shadow-sm flex flex-col items-center justify-center text-center transition-all cursor-pointer space-y-3"
      >
        <span className="px-3 py-1 rounded-full text-[10px] font-black uppercase bg-[#FFF8F4] text-[#FF319F] border border-[#E8DDE4]">
          {flipped ? 'Definition / Answer' : 'Term / Concept'}
        </span>
        <p className="font-display text-xl sm:text-2xl font-black text-[#3D172D] max-w-xl">
          {flipped ? card.back : card.front}
        </p>
        {flipped && card.hint && (
          <p className="text-xs text-[#756873] italic max-w-lg">Hint: {card.hint}</p>
        )}
        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#756873] pt-2">
          <RotateCw className="w-3.5 h-3.5" />
          Tap to flip
        </span>
      </button>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => goCard(index - 1)}
          className="px-4 py-2.5 rounded-xl bg-white border border-[#E8DDE4] text-xs font-bold text-[#3D172D] flex items-center gap-1.5 cursor-pointer"
        >
          <ChevronLeft className="w-4 h-4" />
          Previous
        </button>

        <button
          type="button"
          onClick={() => setKnownIds((prev) => ({ ...prev, [card.id]: !prev[card.id] }))}
          className={`px-5 py-2.5 rounded-full text-xs font-black flex items-center gap-1.5 cursor-pointer ${
            knownIds[card.id]
              ? 'bg-emerald-600 text-white'
              : 'bg-emerald-50 text-emerald-800 border border-emerald-200'
          }`}
        >
          <CheckCircle2 className="w-4 h-4" />
          <span>{knownIds[card.id] ? 'Marked as Known' : 'Mark as Known'}</span>
        </button>

        <button
          type="button"
          onClick={() => goCard(index + 1)}
          className="px-4 py-2.5 rounded-xl bg-[#3D172D] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
        >
          Next
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>

      <div className="bg-white rounded-3xl border border-[#E8DDE4] p-5 space-y-3 shadow-xs">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs font-black text-[#3D172D]">
            <Sparkles className="w-4 h-4 text-[#FF319F]" />
            <span>AI Memory Coach</span>
          </div>
          <button
            type="button"
            disabled={loadingMnemonic}
            onClick={() => void handleAiMnemonic()}
            className="px-4 py-1.5 rounded-full bg-[#3D172D] hover:bg-[#561D3E] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            <Sparkles className="w-3.5 h-3.5 text-[#FF319F]" />
            <span>{loadingMnemonic ? 'Generating Tip...' : 'Get AI Memory Hook'}</span>
          </button>
        </div>

        {mnemonicByCard[card.id] && (
          <div className="p-4 rounded-2xl bg-[#FFF8F4] border border-[#E8DDE4] text-xs space-y-2">
            <p className="font-extrabold text-[#3D172D]">{mnemonicByCard[card.id].headline}</p>
            <p className="text-[#756873] leading-relaxed">{mnemonicByCard[card.id].guidance}</p>
            <ul className="list-disc list-inside text-[#3D172D] space-y-1 font-medium">
              {mnemonicByCard[card.id].steps.map((s, i) => (
                <li key={i}>{s}</li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
};
