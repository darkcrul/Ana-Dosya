import React from 'react';
import { RotateCcw, Sliders } from 'lucide-react';
import { CustomDifficultyConfig, DifficultyMode } from '../types/game';
import {
  createCustomPresetFromMode,
  DEFAULT_CUSTOM_DIFFICULTY,
  DIFFICULTY_META,
} from '../utils/statsEngine';

interface CustomDifficultyEditorProps {
  value: CustomDifficultyConfig;
  onChange: (next: CustomDifficultyConfig) => void;
  /** When editing live inside a running game, hide new-game-only starting bonuses */
  liveMode?: boolean;
}

interface FieldSpec {
  key: keyof CustomDifficultyConfig;
  label: string;
  hint: string;
  suffix?: string;
  min?: number;
  integer?: boolean;
  tone?: 'enemy' | 'hero' | 'economy' | 'start';
}

const ENEMY_FIELDS: FieldSpec[] = [
  { key: 'hpMult', label: 'Düşman Canı', hint: 'Çarpan (sınırsız)', suffix: 'x', min: 0.0001, tone: 'enemy' },
  { key: 'atkMult', label: 'Düşman Hasarı', hint: 'Çarpan (0 = hasarsız)', suffix: 'x', min: 0, tone: 'enemy' },
  { key: 'armorMult', label: 'Düşman Zırhı', hint: 'Çarpan (0 = zırhsız)', suffix: 'x', min: 0, tone: 'enemy' },
  { key: 'enemyAtkSpeedMult', label: 'Saldırı Hızı', hint: 'Düşman hız çarpanı', suffix: 'x', min: 0.05, tone: 'enemy' },
  { key: 'bossPowerMult', label: 'Boss Ek Gücü', hint: 'Boss HP/ATK/Zırh ek çarpanı', suffix: 'x', min: 0.01, tone: 'enemy' },
  { key: 'killsPerFloor', label: 'Dalga / Kat', hint: 'Kat başına düşman', min: 1, integer: true, tone: 'enemy' },
  { key: 'walkSpeed', label: 'Geliş Hızı', hint: 'Düşman yürüme hızı', min: 1, tone: 'enemy' },
];

const HERO_FIELDS: FieldSpec[] = [
  { key: 'heroDamageMult', label: 'Kahraman Hasarı', hint: 'Saldırı & yetenek gücü', suffix: 'x', min: 0.01, tone: 'hero' },
  { key: 'heroHpMult', label: 'Kahraman Canı', hint: 'Maksimum HP çarpanı', suffix: 'x', min: 0.01, tone: 'hero' },
  { key: 'heroArmorMult', label: 'Kahraman Zırhı', hint: 'Zırh çarpanı', suffix: 'x', min: 0, tone: 'hero' },
  { key: 'heroAttackSpeedMult', label: 'Saldırı Hızı', hint: 'Sınır yok (4.0+ serbest)', suffix: 'x', min: 0.05, tone: 'hero' },
];

const ECONOMY_FIELDS: FieldSpec[] = [
  { key: 'expMult', label: 'EXP Kazanımı', hint: 'Tecrübe çarpanı', suffix: 'x', min: 0, tone: 'economy' },
  { key: 'goldMult', label: 'Altın Kazanımı', hint: 'Altın çarpanı', suffix: 'x', min: 0, tone: 'economy' },
  { key: 'dropMult', label: 'Eşya Düşme', hint: 'Düşme şansı çarpanı', suffix: 'x', min: 0, tone: 'economy' },
  { key: 'rarityMult', label: 'Nadirlik Şansı', hint: 'Efsanevi/Kadim oranı', suffix: 'x', min: 0.01, tone: 'economy' },
  { key: 'matMult', label: 'Malzeme Düşme', hint: 'Külçe/Toz/Parça', suffix: 'x', min: 0, tone: 'economy' },
  { key: 'stoneChanceMult', label: 'Taş Düşme', hint: 'Rün ve taş oranı', suffix: 'x', min: 0, tone: 'economy' },
  { key: 'upgradeCostMult', label: 'Demirci Bedeli', hint: '0 = bedava geliştirme', suffix: 'x', min: 0, tone: 'economy' },
  { key: 'bossExtraEssence', label: 'Boss Kader Özü', hint: 'Boss başı ekstra adet', min: 0, integer: true, tone: 'economy' },
];

const START_FIELDS: FieldSpec[] = [
  { key: 'startingLevel', label: 'Başlangıç Seviye', hint: 'Yeni oyun seviyesi', min: 1, integer: true, tone: 'start' },
  { key: 'startingFloor', label: 'Başlangıç Katı', hint: '1 - 100 arası kat', min: 1, integer: true, tone: 'start' },
  { key: 'startingGold', label: 'Başlangıç Altını', hint: 'İlk altın miktarı', min: 0, integer: true, tone: 'start' },
  { key: 'startingStatPoints', label: 'Statü Puanı', hint: 'Başlangıç boş statü', min: 0, integer: true, tone: 'start' },
  { key: 'startingSkillPoints', label: 'Yetenek Puanı', hint: 'Başlangıç yetenek puanı', min: 0, integer: true, tone: 'start' },
];

const PRESET_MODES: DifficultyMode[] = [
  'torment',
  'torment_2',
  'torment_3',
  'torment_4',
  'torment_5',
  'torment_6',
];

const TONE_LABEL: Record<string, string> = {
  enemy: 'text-rose-300',
  hero: 'text-emerald-300',
  economy: 'text-amber-300',
  start: 'text-sky-300',
};

const NumericField: React.FC<{
  spec: FieldSpec;
  value: number;
  onUpdate: (val: number) => void;
}> = ({ spec, value, onUpdate }) => {
  const [text, setText] = React.useState<string>(String(value));

  React.useEffect(() => {
    const parsed = Number(text);
    if (text === '' || Number.isNaN(parsed) || parsed !== value) {
      setText(String(value));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value;
    setText(raw);
    if (raw.trim() === '' || raw === '-' || raw.endsWith('.')) return;
    const num = Number(raw.replace(',', '.'));
    if (!Number.isFinite(num)) return;
    const min = spec.min ?? 0;
    const clamped = spec.integer ? Math.max(min, Math.round(num)) : Math.max(min, num);
    onUpdate(clamped);
  };

  const handleBlur = () => {
    const num = Number(text.replace(',', '.'));
    const min = spec.min ?? 0;
    if (!Number.isFinite(num)) {
      setText(String(value));
      return;
    }
    let next = spec.integer ? Math.max(min, Math.round(num)) : Math.max(min, num);
    if (spec.key === 'startingFloor') {
      next = Math.min(100, Math.max(1, next));
    }
    onUpdate(next);
    setText(String(next));
  };

  return (
    <label className="block bg-[#0b0e14] border border-white/10 rounded-lg p-2 space-y-1 focus-within:border-sky-500/70 transition-colors">
      <div className="flex items-center justify-between gap-1">
        <span className={`text-[11px] font-semibold truncate ${TONE_LABEL[spec.tone ?? 'economy']}`}>
          {spec.label}
        </span>
        {spec.suffix && (
          <span className="text-[10px] font-mono text-stone-500 shrink-0">{spec.suffix}</span>
        )}
      </div>
      <input
        type="number"
        inputMode="decimal"
        step={spec.integer ? '1' : 'any'}
        min={spec.min ?? 0}
        value={text}
        onChange={handleChange}
        onBlur={handleBlur}
        className="w-full px-2 py-1.5 rounded bg-[#141923] border border-white/10 text-xs font-mono-tabular text-stone-100 focus:outline-none focus:border-sky-400"
      />
      <div className="text-[10px] text-stone-500 leading-tight truncate">{spec.hint}</div>
    </label>
  );
};

export const CustomDifficultyEditor: React.FC<CustomDifficultyEditorProps> = ({
  value,
  onChange,
  liveMode = false,
}) => {
  const updateField = (key: keyof CustomDifficultyConfig, val: number) => {
    onChange({ ...value, [key]: val });
  };

  const applyPreset = (mode: DifficultyMode) => {
    const preset = createCustomPresetFromMode(mode);
    onChange(
      liveMode
        ? {
            ...preset,
            startingLevel: value.startingLevel,
            startingFloor: value.startingFloor,
            startingGold: value.startingGold,
            startingStatPoints: value.startingStatPoints,
            startingSkillPoints: value.startingSkillPoints,
          }
        : preset
    );
  };

  const resetBalanced = () => {
    onChange(
      liveMode
        ? {
            ...DEFAULT_CUSTOM_DIFFICULTY,
            startingLevel: value.startingLevel,
            startingFloor: value.startingFloor,
            startingGold: value.startingGold,
            startingStatPoints: value.startingStatPoints,
            startingSkillPoints: value.startingSkillPoints,
          }
        : { ...DEFAULT_CUSTOM_DIFFICULTY }
    );
  };

  const sections: Array<{ title: string; color: string; fields: FieldSpec[] }> = [
    { title: 'Düşman & Savaş Ayarları', color: 'text-rose-300', fields: ENEMY_FIELDS },
    { title: 'Kahraman Güç Çarpanları', color: 'text-emerald-300', fields: HERO_FIELDS },
    { title: 'Ekonomi, Ganimet & Bedeller', color: 'text-amber-300', fields: ECONOMY_FIELDS },
  ];
  if (!liveMode) {
    sections.push({ title: 'Başlangıç Avantajları (Yeni Oyun)', color: 'text-sky-300', fields: START_FIELDS });
  }

  return (
    <div className="bg-[#0d1118] border border-sky-500/35 rounded-xl p-3 sm:p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 text-xs font-bold text-sky-300">
          <Sliders className="w-3.5 h-3.5 shrink-0" />
          <span>Özel Zorluk Yapılandırması (Sınırsız Rakamlar)</span>
        </div>
        <div className="flex flex-wrap items-center gap-1">
          <button
            type="button"
            onClick={resetBalanced}
            className="inline-flex items-center gap-1 px-2 py-1 rounded bg-[#18202e] hover:bg-[#232d40] border border-white/10 text-[10px] font-semibold text-stone-300 cursor-pointer"
          >
            <RotateCcw className="w-3 h-3" /> 1x Sıfırla
          </button>
          {PRESET_MODES.map((m, i) => (
            <button
              key={m}
              type="button"
              onClick={() => applyPreset(m)}
              className="px-2 py-1 rounded bg-[#141923] hover:bg-[#1e2636] border border-white/10 text-[10px] font-semibold cursor-pointer"
              style={{ color: DIFFICULTY_META[m].color }}
              title={`${DIFFICULTY_META[m].label} değerlerini kopyala`}
            >
              İ{i + 1}
            </button>
          ))}
        </div>
      </div>

      <p className="text-[11px] text-stone-400 leading-relaxed">
        İstediğin herhangi bir sayıyı (ör. <span className="font-mono text-stone-200">0.05</span>,{' '}
        <span className="font-mono text-stone-200">50</span>,{' '}
        <span className="font-mono text-stone-200">10000</span>) doğrudan kutulara yazabilirsin.
        Hazır şablondan kopyalamak için üstteki <strong className="text-stone-200">İ1–İ6</strong> butonlarını kullanabilirsin.
      </p>

      <div className="space-y-3">
        {sections.map((sec) => (
          <div key={sec.title} className="space-y-1.5">
            <div className={`text-[11px] font-bold uppercase tracking-wide ${sec.color}`}>
              {sec.title}
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2">
              {sec.fields.map((f) => (
                <NumericField
                  key={f.key}
                  spec={f}
                  value={value[f.key]}
                  onUpdate={(val) => updateField(f.key, val)}
                />
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
