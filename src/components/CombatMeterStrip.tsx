import React, { useState } from 'react';
import { BarChart3, ChevronDown, ChevronUp, RotateCcw } from 'lucide-react';
import { CombatMeterSnapshot, DAMAGE_BUCKET_META } from '../utils/combatMeter';
import { formatBigNum } from '../data/v5Systems';

interface CombatMeterStripProps {
  meter: CombatMeterSnapshot;
  onReset: () => void;
}

const fmt = (n: number) =>
  n >= 1_000_000 ? formatBigNum(n) : Math.max(0, Math.round(n)).toLocaleString('tr-TR');

export const CombatMeterStrip: React.FC<CombatMeterStripProps> = React.memo(
  ({ meter, onReset }) => {
    const [open, setOpen] = useState(false);

    const elapsedSec = Math.max(1, (Date.now() - meter.startedAt) / 1000);
    const avgDps = meter.totalDamage / elapsedSec;
    const critRate = meter.hits > 0 ? Math.round((meter.critHits / meter.hits) * 100) : 0;

    const rows = DAMAGE_BUCKET_META.map((meta) => ({
      ...meta,
      value: meter.buckets[meta.key] ?? 0,
      pct: meter.totalDamage > 0 ? ((meter.buckets[meta.key] ?? 0) / meter.totalDamage) * 100 : 0,
    }))
      .filter((r) => r.value > 0)
      .sort((a, b) => b.value - a.value);

    return (
      <div className="df-panel-subtle rounded-xl border border-amber-500/20 overflow-hidden">
        <div className="flex items-center justify-between gap-2 px-3 py-1.5">
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            className="flex items-center gap-2 text-left flex-1 min-w-0 cursor-pointer"
          >
            <BarChart3 className="w-3.5 h-3.5 text-amber-400 shrink-0" />
            <span className="text-[11px] font-bold text-slate-200 tracking-wide">
              Hasar Dağılımı
            </span>
            <span className="text-[10px] text-amber-300 font-semibold tabular-nums truncate">
              Ort. {fmt(avgDps)}/sn
            </span>
            <span className="hidden sm:inline text-[10px] text-slate-400 tabular-nums">
              · En Yüksek {fmt(meter.maxHit)} · Krit %{critRate}
            </span>
            {open ? (
              <ChevronUp className="w-3.5 h-3.5 text-slate-400 ml-auto shrink-0" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5 text-slate-400 ml-auto shrink-0" />
            )}
          </button>
          <button
            type="button"
            onClick={onReset}
            title="Hasar sayacını sıfırla"
            className="p-1 rounded-md border border-slate-700/80 text-slate-400 hover:text-amber-300 hover:border-amber-500/40 transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3 h-3" />
          </button>
        </div>

        {/* Compact proportional ribbon always visible even when collapsed */}
        {meter.totalDamage > 0 && (
          <div className="h-1.5 w-full flex bg-slate-950/80 overflow-hidden">
            {rows.map((r) => (
              <div
                key={r.key}
                style={{ width: `${Math.max(1.5, r.pct)}%`, backgroundColor: r.color }}
                title={`${r.label}: %${r.pct.toFixed(1)}`}
              />
            ))}
          </div>
        )}

        {open && (
          <div className="p-3 pt-2.5 space-y-2 border-t border-slate-800/80">
            {rows.length === 0 ? (
              <div className="text-[11px] text-slate-400 text-center py-2">
                Henüz yeterli savaş verisi yok — birkaç vuruş sonra dağılım görünecek.
              </div>
            ) : (
              <>
                <div className="grid grid-cols-3 gap-2 text-center pb-1">
                  <div className="bg-slate-950/70 rounded-lg py-1.5 px-2 border border-slate-800/80">
                    <div className="text-[9px] uppercase tracking-wider text-slate-400">Toplam</div>
                    <div className="text-xs font-bold text-slate-100 tabular-nums">
                      {fmt(meter.totalDamage)}
                    </div>
                  </div>
                  <div className="bg-slate-950/70 rounded-lg py-1.5 px-2 border border-slate-800/80">
                    <div className="text-[9px] uppercase tracking-wider text-slate-400">En Yüksek</div>
                    <div className="text-xs font-bold text-amber-300 tabular-nums">
                      {fmt(meter.maxHit)}
                    </div>
                  </div>
                  <div className="bg-slate-950/70 rounded-lg py-1.5 px-2 border border-slate-800/80">
                    <div className="text-[9px] uppercase tracking-wider text-slate-400">Kritik %</div>
                    <div className="text-xs font-bold text-yellow-300 tabular-nums">
                      %{critRate}
                    </div>
                  </div>
                </div>
                <div className="space-y-1.5">
                  {rows.map((r) => (
                    <div key={r.key} className="space-y-0.5">
                      <div className="flex items-center justify-between text-[10px]">
                        <span className="font-semibold text-slate-200 flex items-center gap-1.5">
                          <span
                            className="w-2 h-2 rounded-full inline-block shrink-0"
                            style={{ backgroundColor: r.color }}
                          />
                          {r.label}
                        </span>
                        <span className="text-slate-300 tabular-nums font-medium">
                          {fmt(r.value)} <span className="text-slate-500">(%{r.pct.toFixed(1)})</span>
                        </span>
                      </div>
                      <div className="h-1.5 w-full bg-slate-950/90 rounded-full overflow-hidden">
                        <div
                          className="h-full rounded-full transition-[width] duration-300"
                          style={{
                            width: `${Math.max(1.5, r.pct)}%`,
                            backgroundColor: r.color,
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
        )}
      </div>
    );
  }
);
