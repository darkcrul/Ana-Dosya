import React from 'react';
import { Sparkles, X } from 'lucide-react';
import { EventRoomChoice, EventRoomDef } from '../data/v2Systems';

interface EventRoomModalProps {
  room: EventRoomDef;
  onChoose: (choice: EventRoomChoice) => void;
  onClose: () => void;
}

export const EventRoomModal: React.FC<EventRoomModalProps> = ({ room, onChoose, onClose }) => {
  return (
    <div className="fixed inset-0 z-[72] bg-black/85 flex items-center justify-center p-3 sm:p-4">
      <div
        className="w-full max-w-lg rounded-xl bg-[#141821] border overflow-hidden shadow-2xl"
        style={{ borderColor: `${room.color}70` }}
      >
        <div className="px-4 py-3 bg-[#0f131b] border-b border-white/10 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <Sparkles className="w-5 h-5 shrink-0" style={{ color: room.color }} />
            <div className="min-w-0">
              <div className="text-[10px] uppercase tracking-wider font-bold text-stone-400">
                Rastgele Olay Odası
              </div>
              <h3 className="font-display text-base font-bold truncate" style={{ color: room.color }}>
                {room.title}
              </h3>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg bg-[#1d2330] hover:bg-[#2a3345] text-stone-300 cursor-pointer shrink-0"
            aria-label="Şimdilik kapat"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 space-y-3">
          <p className="text-xs text-stone-300 leading-relaxed">{room.desc}</p>

          <div className="space-y-2.5">
            {room.choices.map((ch) => (
              <button
                key={ch.id}
                type="button"
                onClick={() => onChoose(ch)}
                className="w-full text-left rounded-xl bg-[#0e121a] hover:bg-[#171d2a] border p-3.5 transition-colors cursor-pointer space-y-1"
                style={{ borderColor: `${ch.accent}55` }}
              >
                <div className="font-display text-sm font-bold" style={{ color: ch.accent }}>
                  {ch.label}
                </div>
                <div className="text-[11px] text-emerald-300">Ödül: {ch.rewardText}</div>
                <div className="text-[11px] text-rose-300/90">Risk: {ch.riskText}</div>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
