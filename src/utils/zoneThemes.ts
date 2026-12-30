export type BiomeKey = 'stone' | 'frost' | 'desert' | 'sky' | 'void';

export type ElementKey = 'fire' | 'frost' | 'lightning' | 'shadow' | 'holy';

export interface ZoneThemeMeta {
  biome: BiomeKey;
  biomeIndex: number; // 0=stone, 1=frost, 2=desert, 3=sky, 4=void
  label: string;
  element: ElementKey;
  elementLabel: string;
  weakness: ElementKey;
  weaknessLabel: string;
  weaknessColor: string;
  resistanceLabel: string;
  rimColor: string;
  accentColor: string;
  weather: 'dust' | 'snow' | 'ember' | 'spark' | 'void';
  bossPortraitKey: 'frost' | 'void' | 'none';
}

export const ELEMENT_LABELS: Record<ElementKey, { name: string; color: string; short: string }> = {
  fire: { name: 'Ateş', color: '#fb923c', short: 'ATŞ' },
  frost: { name: 'Ayaz', color: '#38bdf8', short: 'BUZ' },
  lightning: { name: 'Yıldırım', color: '#facc15', short: 'YLD' },
  shadow: { name: 'Gölge', color: '#c084fc', short: 'GLG' },
  holy: { name: 'Kutsal', color: '#fde047', short: 'KTS' },
};

/**
 * Maps each actual Dungeon Zone (floors 1..100) directly to the matching
 * painted background image, atmospheric weather, and elemental affinity.
 * Fixes the mismatch where e.g. Buzul Mağarası (51-60) previously showed a desert temple.
 */
export function getZoneThemeForFloor(floor: number): ZoneThemeMeta {
  const f = Math.max(1, Math.min(100, Math.floor(floor)));

  // 1-10: Kadim Taş Mahzen
  if (f <= 10) {
    return {
      biome: 'stone',
      biomeIndex: 0,
      label: 'Taş Mahzen',
      element: 'shadow',
      elementLabel: 'Gölge',
      weakness: 'holy',
      weaknessLabel: 'Kutsal',
      weaknessColor: '#fde047',
      resistanceLabel: 'Fiziksel',
      rimColor: '#94a3b8',
      accentColor: '#f59e0b',
      weather: 'dust',
      bossPortraitKey: 'none',
    };
  }
  // 11-20: Kemik Katakombu
  if (f <= 20) {
    return {
      biome: 'stone',
      biomeIndex: 0,
      label: 'Katakomb',
      element: 'shadow',
      elementLabel: 'Gölge',
      weakness: 'holy',
      weaknessLabel: 'Kutsal',
      weaknessColor: '#fde047',
      resistanceLabel: 'Gölge',
      rimColor: '#818cf8',
      accentColor: '#a5b4fc',
      weather: 'dust',
      bossPortraitKey: 'void',
    };
  }
  // 21-30: Zehirli Sarnıçlar
  if (f <= 30) {
    return {
      biome: 'sky',
      biomeIndex: 3,
      label: 'Zehir Sarnıcı',
      element: 'shadow',
      elementLabel: 'Zehir',
      weakness: 'fire',
      weaknessLabel: 'Ateş',
      weaknessColor: '#fb923c',
      resistanceLabel: 'Zehir',
      rimColor: '#4ade80',
      accentColor: '#84cc16',
      weather: 'spark',
      bossPortraitKey: 'none',
    };
  }
  // 31-40: Lanetli Kütüphane
  if (f <= 40) {
    return {
      biome: 'sky',
      biomeIndex: 3,
      label: 'Lanetli Kütüphane',
      element: 'lightning',
      elementLabel: 'Yıldırım',
      weakness: 'shadow',
      weaknessLabel: 'Gölge',
      weaknessColor: '#c084fc',
      resistanceLabel: 'Yıldırım',
      rimColor: '#818cf8',
      accentColor: '#a78bfa',
      weather: 'spark',
      bossPortraitKey: 'void',
    };
  }
  // 41-50: Kızıl Demirhane
  if (f <= 50) {
    return {
      biome: 'desert',
      biomeIndex: 2,
      label: 'Kızıl Demirhane',
      element: 'fire',
      elementLabel: 'Ateş',
      weakness: 'frost',
      weaknessLabel: 'Ayaz',
      weaknessColor: '#38bdf8',
      resistanceLabel: 'Ateş',
      rimColor: '#f97316',
      accentColor: '#fb923c',
      weather: 'ember',
      bossPortraitKey: 'none',
    };
  }
  // 51-60: Buzul Mağarası (NOW correctly renders Frost Citadel + drifting snow!)
  if (f <= 60) {
    return {
      biome: 'frost',
      biomeIndex: 1,
      label: 'Buzul Mağarası',
      element: 'frost',
      elementLabel: 'Ayaz',
      weakness: 'fire',
      weaknessLabel: 'Ateş',
      weaknessColor: '#fb923c',
      resistanceLabel: 'Ayaz',
      rimColor: '#38bdf8',
      accentColor: '#7dd3fc',
      weather: 'snow',
      bossPortraitKey: 'frost',
    };
  }
  // 61-70: Gölge Tapınağı
  if (f <= 70) {
    return {
      biome: 'void',
      biomeIndex: 4,
      label: 'Gölge Tapınağı',
      element: 'shadow',
      elementLabel: 'Gölge',
      weakness: 'holy',
      weaknessLabel: 'Kutsal',
      weaknessColor: '#fde047',
      resistanceLabel: 'Gölge',
      rimColor: '#a855f7',
      accentColor: '#c084fc',
      weather: 'void',
      bossPortraitKey: 'void',
    };
  }
  // 71-80: Cehennem Geçidi
  if (f <= 80) {
    return {
      biome: 'desert',
      biomeIndex: 2,
      label: 'Cehennem Geçidi',
      element: 'fire',
      elementLabel: 'Ateş',
      weakness: 'frost',
      weaknessLabel: 'Ayaz',
      weaknessColor: '#38bdf8',
      resistanceLabel: 'Ateş',
      rimColor: '#ef4444',
      accentColor: '#f97316',
      weather: 'ember',
      bossPortraitKey: 'none',
    };
  }
  // 81-90: Ejderha Yuvası
  if (f <= 90) {
    return {
      biome: 'desert',
      biomeIndex: 2,
      label: 'Ejderha Yuvası',
      element: 'fire',
      elementLabel: 'Ateş',
      weakness: 'lightning',
      weaknessLabel: 'Yıldırım',
      weaknessColor: '#facc15',
      resistanceLabel: 'Ateş',
      rimColor: '#fbbf24',
      accentColor: '#f59e0b',
      weather: 'ember',
      bossPortraitKey: 'none',
    };
  }
  // 91-100: Hiçlik Tahtı
  return {
    biome: 'void',
    biomeIndex: 4,
    label: 'Hiçlik Tahtı',
    element: 'shadow',
    elementLabel: 'Hiçlik',
    weakness: 'holy',
    weaknessLabel: 'Kutsal',
    weaknessColor: '#fde047',
    resistanceLabel: 'Hiçlik',
    rimColor: '#c084fc',
    accentColor: '#f59e0b',
    weather: 'void',
    bossPortraitKey: 'void',
  };
}

/**
 * Class elemental affinity used for subtle visual synergy badges & bonus feedback.
 */
export function getClassElement(heroClass: string): ElementKey {
  switch (heroClass) {
    case 'paladin':
      return 'holy';
    case 'mage':
      return 'frost';
    case 'necromancer':
      return 'shadow';
    case 'archer':
      return 'lightning';
    case 'ninja':
      return 'shadow';
    default:
      return 'fire';
  }
}

/**
 * Computes a gentle tactical elemental bonus multiplier for arena display and combat synergy.
 * Never punishes the player harshly — rewards matching elements with +15% bonus!
 */
export function getElementSynergyMult(heroClass: string, floor: number): {
  mult: number;
  label: string | null;
  color: string;
} {
  const heroEl = getClassElement(heroClass);
  const theme = getZoneThemeForFloor(floor);
  if (heroEl === theme.weakness) {
    return {
      mult: 1.15,
      label: `${ELEMENT_LABELS[heroEl].name} Üstünlüğü +%15`,
      color: theme.weaknessColor,
    };
  }
  return { mult: 1, label: null, color: theme.accentColor };
}
