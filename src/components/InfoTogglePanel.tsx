import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  ChevronDown,
  ChevronUp,
  Info,
  Lightbulb,
  MapPin,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import {
  INFO_CATEGORY_LABELS,
  INFO_TOPIC_ORDER,
  INFO_TOPICS,
  InfoCategory,
  InfoTopicDef,
  InfoTopicId,
} from '../data/gameEncyclopedia';

// Global event so any inline InfoTogglePanel can open the full Encyclopedia modal
// without threading an extra prop through every single intermediate component.
const OPEN_ENCYCLOPEDIA_EVENT = 'zindan-open-encyclopedia';

export function openGlobalEncyclopedia(topicId?: InfoTopicId) {
  window.dispatchEvent(new CustomEvent(OPEN_ENCYCLOPEDIA_EVENT, { detail: { topicId } }));
}

export function useGlobalEncyclopediaListener(onOpen: (topicId?: InfoTopicId) => void) {
  React.useEffect(() => {
    const handler = (ev: Event) => {
      const custom = ev as CustomEvent<{ topicId?: InfoTopicId }>;
      onOpen(custom.detail?.topicId);
    };
    window.addEventListener(OPEN_ENCYCLOPEDIA_EVENT, handler);
    return () => window.removeEventListener(OPEN_ENCYCLOPEDIA_EVENT, handler);
  }, [onOpen]);
}

interface InfoTopicBodyProps {
  topic: InfoTopicDef;
  onOpenTopic?: (id: InfoTopicId) => void;
}

export const InfoTopicBody: React.FC<InfoTopicBodyProps> = ({ topic }) => {
  return (
    <div className="space-y-3 text-xs text-stone-200">
      {/* Header summary */}
      <div
        className="rounded-lg bg-[#0d1017] border p-3 space-y-1"
        style={{ borderColor: `${topic.accent}44` }}
      >
        <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide" style={{ color: topic.accent }}>
          <Info className="w-3.5 h-3.5 shrink-0" />
          Bu Nedir?
        </div>
        <p className="text-stone-300 leading-relaxed">{topic.whatIsIt}</p>
      </div>

      {/* Drops & Sources */}
      {topic.sources.length > 0 && (
        <div className="space-y-1.5">
          <div className="flex items-center gap-1.5 text-[11px] font-bold text-emerald-300 uppercase tracking-wide">
            <MapPin className="w-3.5 h-3.5 shrink-0" />
            Nereden Düşer / Nasıl Kazanılır?
          </div>
          <div className="grid grid-cols-1 gap-1.5">
            {topic.sources.map((src, idx) => (
              <div
                key={`${src.name}-${idx}`}
                className="rounded-lg bg-[#0d1017]/90 border border-white/10 px-3 py-2 flex flex-col gap-0.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-semibold text-stone-100">{src.name}</span>
                  {src.rate && (
                    <span className="text-[10px] font-mono-tabular px-1.5 py-0.5 rounded bg-emerald-950/60 border border-emerald-500/30 text-emerald-300 whitespace-nowrap">
                      {src.rate}
                    </span>
                  )}
                </div>
                <span className="text-[11px] text-stone-300">{src.where}</span>
                {src.note && (
                  <span className="text-[10px] text-amber-300/90">Not: {src.note}</span>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Optional structured table */}
      {topic.table && topic.table.rows.length > 0 && (
        <div className="space-y-1.5">
          {topic.tableTitle && (
            <div className="flex items-center gap-1.5 text-[11px] font-bold text-amber-300 uppercase tracking-wide">
              <Sparkles className="w-3.5 h-3.5 shrink-0" />
              {topic.tableTitle}
            </div>
          )}
          <div className="overflow-x-auto rounded-lg border border-white/10 bg-[#0d1017]">
            <table className="w-full text-left border-collapse text-[11px]">
              <thead>
                <tr className="bg-white/5 border-b border-white/10">
                  {topic.table.headers.map((h) => (
                    <th key={h} className="px-2.5 py-1.5 font-semibold text-stone-300 whitespace-nowrap">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {topic.table.rows.map((row, rIdx) => (
                  <tr
                    key={rIdx}
                    className="border-b border-white/5 last:border-b-0 hover:bg-white/[0.03]"
                  >
                    {row.map((cell, cIdx) => (
                      <td
                        key={cIdx}
                        className={`px-2.5 py-1.5 align-top ${
                          cIdx === 0 ? 'font-semibold text-stone-100 whitespace-nowrap' : 'text-stone-300'
                        }`}
                      >
                        {cell}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* How To */}
      {topic.howTo.length > 0 && (
        <div className="space-y-1.5">
          <div className="flex items-center gap-1.5 text-[11px] font-bold text-sky-300 uppercase tracking-wide">
            <BookOpen className="w-3.5 h-3.5 shrink-0" />
            Nasıl Yapılır?
          </div>
          <ul className="space-y-1 pl-1">
            {topic.howTo.map((step, idx) => (
              <li key={idx} className="flex items-start gap-2 text-[11px] text-stone-300 leading-relaxed">
                <span className="mt-0.5 inline-flex items-center justify-center w-4 h-4 rounded-full bg-sky-500/20 border border-sky-400/35 text-sky-300 text-[9px] font-bold shrink-0">
                  {idx + 1}
                </span>
                <span>{step}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Tips */}
      {topic.tips.length > 0 && (
        <div className="rounded-lg bg-amber-950/20 border border-amber-500/30 p-2.5 space-y-1">
          <div className="flex items-center gap-1.5 text-[11px] font-bold text-amber-300">
            <Lightbulb className="w-3.5 h-3.5 shrink-0" />
            İpuçları
          </div>
          <ul className="space-y-1">
            {topic.tips.map((tip, idx) => (
              <li key={idx} className="text-[11px] text-amber-100/90 leading-relaxed flex items-start gap-1.5">
                <span className="text-amber-400 shrink-0">•</span>
                <span>{tip}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
};

interface InfoTogglePanelProps {
  topicId: InfoTopicId;
  label?: string;
  className?: string;
  defaultOpen?: boolean;
}

export const InfoTogglePanel: React.FC<InfoTogglePanelProps> = ({
  topicId,
  label,
  className = '',
  defaultOpen = false,
}) => {
  const [open, setOpen] = useState(defaultOpen);
  const topic = INFO_TOPICS[topicId];

  if (!topic) return null;

  return (
    <div className={`${className}`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className={`inline-flex items-center gap-1.5 min-h-[32px] px-2.5 py-1 rounded-lg border text-[11px] font-semibold transition-colors cursor-pointer ${
            open
              ? 'bg-sky-500/20 border-sky-400/50 text-sky-200'
              : 'bg-[#11151d] hover:bg-[#1a2232] border-sky-500/30 text-sky-300'
          }`}
          title="Bu menünün açıklamasını ve düşme kaynaklarını aç / kapat"
        >
          <Info className="w-3.5 h-3.5 shrink-0" />
          <span>{label ?? `${topic.title.split('(')[0].trim()} Bilgisi`}</span>
          {open ? (
            <ChevronUp className="w-3.5 h-3.5 shrink-0 opacity-80" />
          ) : (
            <ChevronDown className="w-3.5 h-3.5 shrink-0 opacity-80" />
          )}
        </button>

        {open && (
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => openGlobalEncyclopedia('materials_guide')}
              className="inline-flex items-center gap-1 min-h-[30px] px-2 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/35 text-[10px] font-semibold text-emerald-300 cursor-pointer whitespace-nowrap"
            >
              <MapPin className="w-3 h-3 shrink-0" />
              Malzeme Rehberi
            </button>
            <button
              type="button"
              onClick={() => openGlobalEncyclopedia(topic.id)}
              className="inline-flex items-center gap-1 min-h-[30px] px-2 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/35 text-[10px] font-semibold text-amber-300 cursor-pointer whitespace-nowrap"
            >
              <BookOpen className="w-3 h-3 shrink-0" />
              Tüm Rehber
            </button>
          </div>
        )}
      </div>

      {open && (
        <div
          className="mt-2 rounded-xl bg-[#11151d] border p-3.5 space-y-3 shadow-lg"
          style={{ borderColor: `${topic.accent}55` }}
        >
          <div className="flex items-start justify-between gap-2 pb-2 border-b border-white/10">
            <div className="min-w-0">
              <div className="font-display text-sm font-bold leading-snug" style={{ color: topic.accent }}>
                {topic.title}
              </div>
              <div className="text-[11px] text-stone-400">{topic.subtitle}</div>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="p-1 rounded-md bg-[#1d2330] hover:bg-[#2a3345] text-stone-300 cursor-pointer shrink-0"
              aria-label="Bilgi panelini kapat"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          <InfoTopicBody topic={topic} />
        </div>
      )}
    </div>
  );
};

interface InfoEncyclopediaModalProps {
  initialTopicId?: InfoTopicId;
  onClose: () => void;
}

export const InfoEncyclopediaModal: React.FC<InfoEncyclopediaModalProps> = ({
  initialTopicId,
  onClose,
}) => {
  const [selectedId, setSelectedId] = useState<InfoTopicId>(initialTopicId ?? 'materials_guide');
  const [category, setCategory] = useState<'all' | InfoCategory>('all');
  const [query, setQuery] = useState('');

  React.useEffect(() => {
    if (initialTopicId && INFO_TOPICS[initialTopicId]) {
      setSelectedId(initialTopicId);
    }
  }, [initialTopicId]);

  const filteredTopics = useMemo(() => {
    const q = query.trim().toLowerCase();
    return INFO_TOPIC_ORDER.map((id) => INFO_TOPICS[id]).filter((t) => {
      if (category !== 'all' && t.category !== category) return false;
      if (!q) return true;
      const haystack = [
        t.title,
        t.subtitle,
        t.whatIsIt,
        ...t.sources.map((s) => `${s.name} ${s.where} ${s.rate ?? ''} ${s.note ?? ''}`),
        ...t.howTo,
        ...t.tips,
        ...(t.table ? t.table.rows.flat() : []),
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [category, query]);

  const activeTopic =
    filteredTopics.find((t) => t.id === selectedId) ?? filteredTopics[0] ?? INFO_TOPICS[selectedId];

  const categories: Array<{ id: 'all' | InfoCategory; label: string }> = [
    { id: 'all', label: 'Tümü' },
    { id: 'resources', label: INFO_CATEGORY_LABELS.resources },
    { id: 'crossover', label: INFO_CATEGORY_LABELS.crossover },
    { id: 'character', label: INFO_CATEGORY_LABELS.character },
    { id: 'deep', label: INFO_CATEGORY_LABELS.deep },
    { id: 'blacksmith', label: INFO_CATEGORY_LABELS.blacksmith },
    { id: 'stones', label: INFO_CATEGORY_LABELS.stones },
    { id: 'inventory', label: INFO_CATEGORY_LABELS.inventory },
    { id: 'combat', label: INFO_CATEGORY_LABELS.combat },
  ];

  return (
    <div className="fixed inset-0 z-[70] bg-black/80 backdrop-blur-sm flex items-center justify-center p-2.5 sm:p-4">
      <div className="w-full max-w-5xl h-[90vh] flex flex-col bg-[#141821] border border-sky-500/40 rounded-xl overflow-hidden shadow-2xl">
        {/* Header */}
        <div className="px-4 py-3 bg-[#0f131b] border-b border-white/10 flex flex-wrap items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <BookOpen className="w-5 h-5 text-sky-400 shrink-0" />
            <div className="min-w-0">
              <h3 className="font-display text-sm sm:text-base font-bold text-stone-100 leading-tight">
                Oyun Bilgi & Rehber Ansiklopedisi
              </h3>
              <p className="text-[10px] sm:text-[11px] text-stone-400 truncate">
                Tüm menüler, düşme yerleri, oranlar ve nasıl yapılır açıklamaları
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg bg-[#1d2330] hover:bg-[#2a3345] text-stone-300 cursor-pointer shrink-0"
            aria-label="Kapat"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Search & Categories */}
        <div className="px-3.5 py-2.5 bg-[#10141c] border-b border-white/10 space-y-2 shrink-0">
          <div className="relative">
            <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Ara: Ork Dişi, Kadim Parça, Biyolog, Kaos Taşı, Masterwork, Simya..."
              className="w-full min-h-[38px] pl-9 pr-8 rounded-lg bg-[#0b0e14] border border-white/10 text-xs text-stone-100 placeholder:text-stone-500 focus:outline-none focus:border-sky-400"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-200 cursor-pointer"
                aria-label="Aramayı temizle"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
          <div className="flex flex-wrap gap-1">
            {categories.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => setCategory(c.id)}
                className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  category === c.id
                    ? 'bg-sky-500 text-stone-950'
                    : 'bg-[#191f2b] text-stone-300 hover:bg-[#232b3b]'
                }`}
              >
                {c.label}
              </button>
            ))}
          </div>
        </div>

        {/* Content Split */}
        <div className="flex-1 min-h-0 flex flex-col md:flex-row overflow-hidden">
          {/* Topic Sidebar */}
          <div className="md:w-64 lg:w-72 border-b md:border-b-0 md:border-r border-white/10 bg-[#10141c]/80 overflow-y-auto max-h-40 md:max-h-none p-2 space-y-1 shrink-0">
            {filteredTopics.length === 0 ? (
              <div className="p-3 text-xs text-stone-400 text-center">
                Aramanla eşleşen başlık bulunamadı.
              </div>
            ) : (
              filteredTopics.map((t) => {
                const isSel = activeTopic?.id === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setSelectedId(t.id)}
                    className={`w-full text-left px-2.5 py-2 rounded-lg border transition-colors cursor-pointer ${
                      isSel
                        ? 'bg-[#1b2232] border-sky-400/50 text-stone-100'
                        : 'bg-transparent border-transparent hover:bg-white/5 text-stone-300'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1.5">
                      <span className="text-[11px] font-semibold truncate" style={isSel ? { color: t.accent } : undefined}>
                        {t.title}
                      </span>
                      <span className="text-[9px] text-stone-500 shrink-0 uppercase">
                        {INFO_CATEGORY_LABELS[t.category]}
                      </span>
                    </div>
                  </button>
                );
              })
            )}
          </div>

          {/* Topic Details */}
          <div className="flex-1 min-h-0 overflow-y-auto p-4 space-y-3">
            {activeTopic ? (
              <>
                <div className="pb-2.5 border-b border-white/10">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-white/5 border border-white/10"
                      style={{ color: activeTopic.accent }}
                    >
                      {INFO_CATEGORY_LABELS[activeTopic.category]}
                    </span>
                    <h4
                      className="font-display text-base sm:text-lg font-bold"
                      style={{ color: activeTopic.accent }}
                    >
                      {activeTopic.title}
                    </h4>
                  </div>
                  <p className="text-xs text-stone-400 mt-0.5">{activeTopic.subtitle}</p>
                </div>
                <InfoTopicBody topic={activeTopic} onOpenTopic={setSelectedId} />
              </>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
};
