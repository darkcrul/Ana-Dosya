export type DamageBucket = 'auto' | 'crit' | 'skill' | 'dot' | 'pet' | 'party' | 'ult';

export interface CombatMeterSnapshot {
  startedAt: number;
  totalDamage: number;
  buckets: Record<DamageBucket, number>;
  hits: number;
  critHits: number;
  maxHit: number;
}

export const DAMAGE_BUCKET_META: Array<{
  key: DamageBucket;
  label: string;
  color: string;
}> = [
  { key: 'crit', label: 'Kritik', color: '#facc15' },
  { key: 'auto', label: 'Düz Vuruş', color: '#e2e8f0' },
  { key: 'skill', label: 'Yetenek', color: '#38bdf8' },
  { key: 'ult', label: 'Ultimate', color: '#f97316' },
  { key: 'dot', label: 'Kanama / Zehir', color: '#ef4444' },
  { key: 'party', label: 'Grup', color: '#a855f7' },
  { key: 'pet', label: 'Pet', color: '#4ade80' },
];

export function createEmptyMeter(): CombatMeterSnapshot {
  return {
    startedAt: Date.now(),
    totalDamage: 0,
    buckets: {
      auto: 0,
      crit: 0,
      skill: 0,
      dot: 0,
      pet: 0,
      party: 0,
      ult: 0,
    },
    hits: 0,
    critHits: 0,
    maxHit: 0,
  };
}

/**
 * Classifies a combatText item emitted by the combat engine into a DPS breakdown bucket
 * without touching core combat simulation logic.
 */
export function classifyCombatTextBucket(text: string, isCrit: boolean): DamageBucket | null {
  if (!text) return null;
  const trimmed = text.trim();
  // Skip healing, status, gold, dodge, and incoming damage to hero
  if (
    trimmed.startsWith('+') ||
    /iyileş|iksir|sıyrıldı|kalkan|altın|exp|yetersiz|dondu|seviye|boss|dalga/i.test(trimmed)
  ) {
    return null;
  }
  // Must contain a damage number (supports 1k, 1.5k, 10k, 1.2M, 3B, Mr, T, Qa, Qi, Sx, Sp, Oc, No, Dc)
  const numMatch = trimmed.match(/(\d+(?:[.,]\d+)*)(?:(dc|no|oc|sp|sx|qi|qa|mr|k|m|b|t)(?![a-zA-ZçğıöşüÇĞİÖŞÜ]))?/i);
  if (!numMatch) return null;

  if (/ultimate|kıyamet|fırtına|gölge patlama|ölüm çemberi|yargı/i.test(trimmed)) return 'ult';
  if (/pet|tilki|baykuş|ejdercik|kedi/i.test(trimmed)) return 'pet';
  if (/yoldaş|grup|eş/i.test(trimmed)) return 'party';
  if (/kanama|zehir|yanma|dot|vampir/i.test(trimmed)) return 'dot';
  if (/yetenek|yarm|darbe|atış|büyü|ok|mühür|şimşek|meteor|ayaz|nova|kesiş|vuruş/i.test(trimmed)) {
    return isCrit ? 'crit' : 'skill';
  }
  return isCrit ? 'crit' : 'auto';
}

export function parseDamageAmount(text: string): number {
  if (!text) return 0;
  // Preserve spaces between number and words so "250 Kesiş" is never treated as "250k"
  const m = text.match(/(\d+(?:[.,]\d+)*)(?:(dc|no|oc|sp|sx|qi|qa|mr|k|m|b|t)(?![a-zA-ZçğıöşüÇĞİÖŞÜ]))?/i);
  if (!m) return 0;
  const rawNum = m[1];
  const suffix = (m[2] || '').toLowerCase();
  // If suffix exists (e.g. 1.5k, 12.4M), treat dot/comma as decimal separator.
  // Otherwise, strip Turkish thousand dots like 12.345.
  const normalized = suffix
    ? rawNum.replace(',', '.')
    : rawNum.replace(/\./g, '').replace(',', '.');
  let val = Number(normalized);
  if (!Number.isFinite(val) || val <= 0) return 0;
  if (suffix === 'k') val *= 1e3;
  else if (suffix === 'm') val *= 1e6;
  else if (suffix === 'b' || suffix === 'mr') val *= 1e9;
  else if (suffix === 't') val *= 1e12;
  else if (suffix === 'qa') val *= 1e15;
  else if (suffix === 'qi') val *= 1e18;
  else if (suffix === 'sx') val *= 1e21;
  else if (suffix === 'sp') val *= 1e24;
  else if (suffix === 'oc') val *= 1e27;
  else if (suffix === 'no') val *= 1e30;
  else if (suffix === 'dc') val *= 1e33;
  return Number.isFinite(val) ? val : 0;
}

export function recordDamageIntoMeter(
  meter: CombatMeterSnapshot,
  bucket: DamageBucket,
  amount: number
) {
  if (amount <= 0) return;
  meter.totalDamage += amount;
  meter.buckets[bucket] = (meter.buckets[bucket] ?? 0) + amount;
  if (bucket !== 'dot') {
    meter.hits += 1;
    if (bucket === 'crit') meter.critHits += 1;
  }
  if (amount > meter.maxHit) {
    meter.maxHit = amount;
  }
}
