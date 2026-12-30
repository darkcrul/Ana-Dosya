import React, { useState } from 'react';
import {
  Check,
  ClipboardCopy,
  Download,
  FileText,
  FolderOpen,
  Play,
  Save,
  Trash2,
  Upload,
  User,
} from 'lucide-react';
import { HERO_CLASSES } from '../data/classes';
import { ComputedStats, PlayerProgress } from '../types/game';
import {
  buildAnalysisReport,
  exportSaveJson,
  parseImportedSaveJson,
} from '../utils/saveAnalysis';
import { SaveSlotPreview } from '../utils/saveManager';
import { DIFFICULTY_META } from '../utils/statsEngine';

interface SaveSlotsModalProps {
  slots: (SaveSlotPreview | null)[];
  activeSlotIndex: number | null;
  player: PlayerProgress;
  stats: ComputedStats;
  floor100Cleared: boolean;
  onSaveToSlot: (slotIndex: number) => void;
  onLoadSlot: (slotIndex: number) => void;
  onDeleteSlot: (slotIndex: number) => void;
  onImportSave: (slotIndex: number, importedPlayer: PlayerProgress, floor100Cleared: boolean) => void;
  onClose: () => void;
}

export const SaveSlotsModal: React.FC<SaveSlotsModalProps> = ({
  slots,
  activeSlotIndex,
  player,
  stats,
  floor100Cleared,
  onSaveToSlot,
  onLoadSlot,
  onDeleteSlot,
  onImportSave,
  onClose,
}) => {
  const [confirmOverwrite, setConfirmOverwrite] = useState<number | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<number | null>(null);
  const [statusMsg, setStatusMsg] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);
  const [previewText, setPreviewText] = useState<string | null>(null);
  const [previewLabel, setPreviewLabel] = useState<string>('');
  const [importOpen, setImportOpen] = useState(false);
  const [importText, setImportText] = useState('');
  const [importSlot, setImportSlot] = useState<number>(activeSlotIndex ?? 0);

  const copyTextSafely = async (text: string, label: string, successText: string) => {
    setPreviewLabel(label);
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
        setStatusMsg({ kind: 'ok', text: successText });
        setPreviewText(text);
        return;
      }
    } catch {
      // fall through to manual copy preview
    }
    setPreviewText(text);
    setStatusMsg({
      kind: 'ok',
      text: `${label} hazır! Aşağıdaki kutudan tümünü seçip kopyalayabilirsin.`,
    });
  };

  const handleCopyReport = () => {
    const report = buildAnalysisReport(player, stats);
    void copyTextSafely(
      report,
      'Tam Analiz Raporu',
      'Analiz raporu panoya kopyalandı! Sohbete yapıştırabilirsin.'
    );
  };

  const handleCopyJson = () => {
    const json = exportSaveJson(player, floor100Cleared);
    void copyTextSafely(
      json,
      'JSON Yedek',
      'Tam kayıt JSON verisi panoya kopyalandı!'
    );
  };

  const handleDownloadJson = () => {
    try {
      const json = exportSaveJson(player, floor100Cleared);
      const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const safeName = (player.playerName || 'kahraman').replace(/[^a-zA-Z0-9_-]/g, '_');
      const a = document.createElement('a');
      a.href = url;
      a.download = `zindan_yukselisi_${safeName}_sv${player.level}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      setStatusMsg({ kind: 'ok', text: 'Kayıt dosyası (.json) indirildi!' });
    } catch {
      handleCopyJson();
    }
  };

  const handleImportSubmit = () => {
    const res = parseImportedSaveJson(importText);
    if ('error' in res) {
      setStatusMsg({ kind: 'err', text: res.error });
      return;
    }
    onImportSave(importSlot, res.player, res.floor100Cleared);
    setImportText('');
    setImportOpen(false);
    setStatusMsg({ kind: 'ok', text: `Kayıt Slot ${importSlot + 1}'e geri yüklendi!` });
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-3 sm:p-4">
      <div className="bg-[#151923] border border-amber-500/40 rounded-xl w-full max-w-lg max-h-[90vh] flex flex-col overflow-hidden">
        <div className="px-4 py-3 border-b border-white/10 bg-[#11151d] flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <FolderOpen className="w-4 h-4 text-amber-400 shrink-0" />
            <h3 className="font-display text-base font-bold text-stone-100 truncate">
              Kayıt Slotları &amp; Analiz
            </h3>
          </div>
          <button
            onClick={onClose}
            className="px-3 py-1.5 rounded-md bg-[#1d2330] hover:bg-[#272f40] text-xs font-medium text-stone-200 cursor-pointer shrink-0"
          >
            Kapat
          </button>
        </div>

        <div className="flex-1 min-h-0 p-3.5 sm:p-4 space-y-3 overflow-y-auto">
          {/* Full Analysis & Backup Box */}
          <div className="rounded-lg border border-sky-500/35 bg-[#101520] p-3 space-y-2.5">
            <div className="space-y-0.5">
              <div className="text-xs font-display font-bold text-sky-300 flex items-center gap-1.5">
                <FileText className="w-3.5 h-3.5 shrink-0" />
                Tam Analiz &amp; Yedekleme
              </div>
              <p className="text-[11px] text-stone-400">
                Karakterinin tüm ekipman ve efsane sistem özetini tek tıkla kopyala veya JSON yedeği al / geri yükle.
              </p>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
              <button
                onClick={handleCopyReport}
                className="min-h-[36px] px-2 rounded-md bg-sky-600 hover:bg-sky-500 text-stone-950 font-bold text-[11px] flex items-center justify-center gap-1 cursor-pointer"
              >
                <ClipboardCopy className="w-3.5 h-3.5 shrink-0" />
                <span>Analiz Kopyala</span>
              </button>
              <button
                onClick={handleCopyJson}
                className="min-h-[36px] px-2 rounded-md bg-[#1d2330] hover:bg-[#272f40] border border-white/10 text-amber-300 font-semibold text-[11px] flex items-center justify-center gap-1 cursor-pointer"
              >
                <ClipboardCopy className="w-3.5 h-3.5 shrink-0" />
                <span>JSON Kopyala</span>
              </button>
              <button
                onClick={handleDownloadJson}
                className="min-h-[36px] px-2 rounded-md bg-[#1d2330] hover:bg-[#272f40] border border-white/10 text-emerald-300 font-semibold text-[11px] flex items-center justify-center gap-1 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5 shrink-0" />
                <span>JSON İndir</span>
              </button>
              <button
                onClick={() => {
                  setImportOpen((v) => !v);
                  setStatusMsg(null);
                }}
                className={`min-h-[36px] px-2 rounded-md border text-[11px] font-semibold flex items-center justify-center gap-1 cursor-pointer ${
                  importOpen
                    ? 'bg-purple-600 text-white border-purple-400'
                    : 'bg-[#1d2330] hover:bg-[#272f40] text-purple-300 border-white/10'
                }`}
              >
                <Upload className="w-3.5 h-3.5 shrink-0" />
                <span>İçe Aktar</span>
              </button>
            </div>

            {statusMsg && (
              <div
                className={`rounded-md px-2.5 py-2 text-[11px] flex items-center gap-1.5 border ${
                  statusMsg.kind === 'ok'
                    ? 'bg-emerald-950/35 border-emerald-500/40 text-emerald-300'
                    : 'bg-rose-950/35 border-rose-500/40 text-rose-300'
                }`}
              >
                {statusMsg.kind === 'ok' && <Check className="w-3.5 h-3.5 shrink-0" />}
                <span>{statusMsg.text}</span>
              </div>
            )}

            {importOpen && (
              <div className="space-y-2 pt-1 border-t border-white/10">
                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                  <span className="text-stone-300 font-semibold">Hedef Slot:</span>
                  <div className="flex flex-wrap gap-1">
                    {slots.map((_, idx) => (
                      <button
                        key={idx}
                        onClick={() => setImportSlot(idx)}
                        className={`px-2 py-1 rounded text-[10px] font-bold border cursor-pointer ${
                          importSlot === idx
                            ? 'bg-purple-600 border-purple-400 text-white'
                            : 'bg-[#171c27] border-white/10 text-stone-300'
                        }`}
                      >
                        Slot {idx + 1}
                      </button>
                    ))}
                  </div>
                </div>
                <textarea
                  value={importText}
                  onChange={(e) => setImportText(e.target.value)}
                  rows={4}
                  placeholder="Yedeklediğin JSON kayıt metnini buraya yapıştır..."
                  className="w-full rounded-md bg-[#0b0e14] border border-white/15 p-2 text-[11px] font-mono text-stone-200 focus:outline-none focus:border-purple-400"
                />
                <button
                  onClick={handleImportSubmit}
                  className="w-full min-h-[38px] rounded-md bg-purple-600 hover:bg-purple-500 text-white font-bold text-xs cursor-pointer"
                >
                  Slot {importSlot + 1}&apos;e Geri Yükle ve Aç
                </button>
              </div>
            )}

            {previewText && !importOpen && (
              <div className="space-y-1 pt-1 border-t border-white/10">
                <div className="flex items-center justify-between text-[10px] text-stone-400">
                  <span>{previewLabel} (Manuel kopyalamak için seç)</span>
                  <button
                    onClick={() => setPreviewText(null)}
                    className="text-stone-400 hover:text-stone-200 cursor-pointer"
                  >
                    Gizle
                  </button>
                </div>
                <textarea
                  readOnly
                  value={previewText}
                  onFocus={(e) => e.currentTarget.select()}
                  rows={5}
                  className="w-full rounded-md bg-[#0b0e14] border border-white/10 p-2 text-[10px] font-mono text-stone-300 focus:outline-none focus:border-sky-400"
                />
              </div>
            )}
          </div>

          <div className="space-y-2.5">
            {slots.map((slot, idx) => {
              const isCurrent = activeSlotIndex === idx;
              const dateStr = slot
                ? new Date(slot.savedAt).toLocaleString('tr-TR', {
                    day: '2-digit',
                    month: '2-digit',
                    hour: '2-digit',
                    minute: '2-digit',
                  })
                : '';

              return (
                <div
                  key={idx}
                  className={`rounded-lg border p-3 flex flex-col gap-2 ${
                    isCurrent
                      ? 'bg-[#1a2130] border-amber-500/60'
                      : slot
                      ? 'bg-[#11151d] border-white/10'
                      : 'bg-[#0e121a] border-dashed border-white/10'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-amber-400 flex items-center gap-1.5">
                        <span>Slot {idx + 1}</span>
                        {isCurrent && (
                          <span className="text-[10px] text-emerald-400 font-semibold">(Aktif)</span>
                        )}
                      </div>
                      {slot ? (
                        <>
                          <div className="text-sm font-semibold text-stone-100 flex items-center gap-1.5 truncate mt-0.5">
                            <User className="w-3.5 h-3.5 text-stone-400 shrink-0" />
                            <span className="truncate">{slot.playerName}</span>
                            <span className="text-xs text-stone-400 font-normal shrink-0">
                              · {(HERO_CLASSES[slot.heroClass] ?? HERO_CLASSES.warrior).name}
                            </span>
                          </div>
                          <div className="text-[11px] font-mono-tabular text-stone-400 mt-0.5">
                            Sv.{slot.level} · Kat {slot.floor}/100 · ZP:{slot.prestige} KP:{slot.charPrestige} ·{' '}
                            <span style={{ color: (DIFFICULTY_META[slot.difficulty] ?? DIFFICULTY_META.torment).color }}>
                              {(DIFFICULTY_META[slot.difficulty] ?? DIFFICULTY_META.torment).label}
                            </span>{' '}
                            · {dateStr}
                          </div>
                        </>
                      ) : (
                        <div className="text-xs text-stone-500 mt-1">Boş Kayıt Slotu</div>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    {slot ? (
                      <>
                        {confirmOverwrite === idx ? (
                          <button
                            onClick={() => {
                              onSaveToSlot(idx);
                              setConfirmOverwrite(null);
                            }}
                            className="min-h-[34px] px-3 rounded-md bg-amber-500 hover:bg-amber-400 text-stone-950 font-bold text-[11px] cursor-pointer"
                          >
                            Üzerine Yaz (Onayla)
                          </button>
                        ) : (
                          <button
                            onClick={() => {
                              if (isCurrent) {
                                onSaveToSlot(idx);
                              } else {
                                setConfirmOverwrite(idx);
                                setConfirmDelete(null);
                              }
                            }}
                            className="min-h-[34px] px-2.5 rounded-md bg-amber-600/20 hover:bg-amber-600/35 border border-amber-500/40 text-amber-300 text-[11px] font-semibold flex items-center gap-1 cursor-pointer"
                          >
                            <Save className="w-3.5 h-3.5" />
                            {isCurrent ? 'Kaydet' : 'Üzerine Yaz'}
                          </button>
                        )}

                        <button
                          onClick={() => onLoadSlot(idx)}
                          className="min-h-[34px] px-2.5 rounded-md bg-sky-600/20 hover:bg-sky-600/35 border border-sky-500/40 text-sky-300 text-[11px] font-semibold flex items-center gap-1 cursor-pointer"
                        >
                          <Play className="w-3.5 h-3.5" /> Yükle
                        </button>

                        {confirmDelete === idx ? (
                          <button
                            onClick={() => {
                              onDeleteSlot(idx);
                              setConfirmDelete(null);
                            }}
                            className="min-h-[34px] px-2.5 rounded-md bg-rose-600 hover:bg-rose-500 text-white text-[11px] font-semibold cursor-pointer ml-auto"
                          >
                            Silmeyi Onayla
                          </button>
                        ) : (
                          <button
                            onClick={() => {
                              setConfirmDelete(idx);
                              setConfirmOverwrite(null);
                            }}
                            title="Slotu Sil"
                            className="min-h-[34px] px-2 rounded-md bg-[#1d2330] hover:bg-rose-950/70 text-rose-400 border border-white/10 cursor-pointer ml-auto"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </>
                    ) : (
                      <button
                        onClick={() => onSaveToSlot(idx)}
                        className="min-h-[34px] px-3 rounded-md bg-emerald-600 hover:bg-emerald-500 text-stone-950 font-semibold text-[11px] flex items-center gap-1 cursor-pointer"
                      >
                        <Save className="w-3.5 h-3.5" /> Bu Slota Kaydet
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};

