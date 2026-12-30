import { DifficultyMode, EquipSlot, HeroClass, Item, PlayerProgress } from '../types/game';
import { ensureSpec2State } from './spec2Engine';
import { ensureAscensionState } from './ascensionEngine';

const MAX_ITEM_LEVEL = 99;
const VALID_DIFFICULTIES: DifficultyMode[] = [
  'torment',
  'torment_2',
  'torment_3',
  'torment_4',
  'torment_5',
  'torment_6',
  'custom',
];

const VALID_HERO_CLASSES: HeroClass[] = [
  'warrior',
  'mage',
  'ninja',
  'paladin',
  'necromancer',
  'archer',
];

function normalizeHeroClass(hc: unknown): HeroClass {
  return VALID_HERO_CLASSES.includes(hc as HeroClass) ? (hc as HeroClass) : 'warrior';
}

function normalizeDifficulty(diff: unknown): DifficultyMode {
  return VALID_DIFFICULTIES.includes(diff as DifficultyMode)
    ? (diff as DifficultyMode)
    : 'torment';
}

function clampItemLevel(item: Item): Item {
  if (!item || typeof item !== 'object') return item;
  const itemLevel = Math.max(1, Math.min(MAX_ITEM_LEVEL, Number(item.itemLevel) || 1));
  const affixes = Array.isArray(item.affixes) ? item.affixes.filter(Boolean) : [];
  const maxSockets = Math.max(0, Number(item.maxSockets) || 0);
  const sockets = Array.isArray(item.sockets) ? item.sockets : Array(maxSockets).fill(null);
  return {
    ...item,
    itemLevel,
    affixes,
    maxSockets,
    sockets,
    sellPrice: Math.max(0, Number(item.sellPrice) || 0),
    upgradeLevel: Math.max(0, Number(item.upgradeLevel) || 0),
  };
}

function clampEquipment(eq?: Record<EquipSlot, Item | null> | null): Record<EquipSlot, Item | null> {
  if (!eq || typeof eq !== 'object') {
    return {
      weapon: null,
      helmet: null,
      armor: null,
      boots: null,
      ring1: null,
      ring2: null,
      necklace: null,
    };
  }
  return {
    weapon: eq.weapon ? clampItemLevel(eq.weapon) : null,
    helmet: eq.helmet ? clampItemLevel(eq.helmet) : null,
    armor: eq.armor ? clampItemLevel(eq.armor) : null,
    boots: eq.boots ? clampItemLevel(eq.boots) : null,
    ring1: eq.ring1 ? clampItemLevel(eq.ring1) : null,
    ring2: eq.ring2 ? clampItemLevel(eq.ring2) : null,
    necklace: eq.necklace ? clampItemLevel(eq.necklace) : null,
  };
}

export function sanitizePlayerItemLevels(player: PlayerProgress): PlayerProgress {
  const rawMats = (player.materials ?? {}) as Partial<PlayerProgress['materials']>;
  const base: PlayerProgress = {
    ...player,
    heroClass: normalizeHeroClass(player.heroClass),
    difficulty: normalizeDifficulty(player.difficulty),
    equipment: clampEquipment(player.equipment),
    inventory: Array.isArray(player.inventory)
      ? player.inventory.filter(Boolean).map(clampItemLevel)
      : [],
    vault: Array.isArray(player.vault)
      ? player.vault.filter(Boolean).map(clampItemLevel)
      : [],
    stones: Array.isArray(player.stones) ? player.stones.filter(Boolean) : [],
    chests: Array.isArray(player.chests) ? player.chests.filter(Boolean) : [],
    materials: {
      ironOre: Number(rawMats.ironOre) || 0,
      arcaneDust: Number(rawMats.arcaneDust) || 0,
      shadowLeather: Number(rawMats.shadowLeather) || 0,
      enchantPowder: Number(rawMats.enchantPowder) || 0,
      ancientFragment: Number(rawMats.ancientFragment) || 0,
    },
    party: Array.isArray(player.party)
      ? player.party.filter(Boolean).map((m) => ({
          ...m,
          heroClass: normalizeHeroClass(m.heroClass),
          equipment: clampEquipment(m.equipment),
          inventory: Array.isArray(m.inventory)
            ? m.inventory.filter(Boolean).map(clampItemLevel)
            : [],
        }))
      : [],
  };
  return {
    ...base,
    spec2: ensureSpec2State(base),
    ascension: ensureAscensionState(base),
  };
}

export const MAX_SAVE_SLOTS = 5;
const SLOTS_KEY = 'zindan_yukselisi_slots_v2';
const LEGACY_KEY = 'zindan_yukselisi_save_v1';

export interface SaveSlotEntry {
  slotIndex: number; // 0..4
  player: PlayerProgress;
  floor100Cleared: boolean;
  savedAt: number;
}

export interface SaveSlotPreview {
  slotIndex: number;
  playerName: string;
  heroClass: HeroClass;
  level: number;
  floor: number;
  prestige: number;
  charPrestige: number;
  difficulty: DifficultyMode;
  savedAt: number;
}

export function loadAllSaveSlots(): (SaveSlotEntry | null)[] {
  const empty: (SaveSlotEntry | null)[] = Array(MAX_SAVE_SLOTS).fill(null);
  try {
    const raw = localStorage.getItem(SLOTS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as (SaveSlotEntry | null)[];
      if (Array.isArray(parsed)) {
        for (let i = 0; i < MAX_SAVE_SLOTS; i++) {
          const entry = parsed[i];
          if (entry && entry.player && typeof entry.player === 'object') {
            try {
              empty[i] = {
                ...entry,
                slotIndex: i,
                player: sanitizePlayerItemLevels(entry.player),
              };
            } catch (slotErr) {
              console.warn(`[saveManager] Slot ${i + 1} yüklenemedi:`, slotErr);
            }
          }
        }
        return empty;
      }
    }

    // Seamless migration from legacy single-slot v1 save
    const legacyRaw = localStorage.getItem(LEGACY_KEY);
    if (legacyRaw) {
      const legacy = JSON.parse(legacyRaw) as {
        player?: PlayerProgress;
        floor100Cleared?: boolean;
      };
      if (legacy?.player?.heroClass) {
        empty[0] = {
          slotIndex: 0,
          player: sanitizePlayerItemLevels({
            ...legacy.player,
            playerName: legacy.player.playerName || 'Maceracı',
            difficulty: normalizeDifficulty(legacy.player.difficulty),
          }),
          floor100Cleared: Boolean(legacy.floor100Cleared),
          savedAt: Date.now(),
        };
        persistSlots(empty);
      }
    }
  } catch {
    // ignore storage errors
  }
  return empty;
}

function persistSlots(slots: (SaveSlotEntry | null)[]) {
  try {
    localStorage.setItem(SLOTS_KEY, JSON.stringify(slots));
  } catch {
    // ignore quota errors
  }
}

export function saveToSlot(
  slotIndex: number,
  player: PlayerProgress,
  floor100Cleared: boolean
): (SaveSlotEntry | null)[] {
  const slots = loadAllSaveSlots();
  if (slotIndex < 0 || slotIndex >= MAX_SAVE_SLOTS) return slots;
  slots[slotIndex] = {
    slotIndex,
    player,
    floor100Cleared,
    savedAt: Date.now(),
  };
  persistSlots(slots);
  return slots;
}

export function deleteSaveSlot(slotIndex: number): (SaveSlotEntry | null)[] {
  const slots = loadAllSaveSlots();
  if (slotIndex < 0 || slotIndex >= MAX_SAVE_SLOTS) return slots;
  slots[slotIndex] = null;
  persistSlots(slots);
  return slots;
}

export function findFirstEmptySlot(slots: (SaveSlotEntry | null)[]): number {
  return slots.findIndex((s) => s === null);
}

export function getSlotPreviews(slots: (SaveSlotEntry | null)[]): (SaveSlotPreview | null)[] {
  return slots.map((s) =>
    s
      ? {
          slotIndex: s.slotIndex,
          playerName: s.player.playerName || 'İsimsiz Kahraman',
          heroClass: s.player.heroClass,
          level: s.player.level,
          floor: s.player.currentFloor,
          prestige: s.player.prestige,
          charPrestige: s.player.charPrestige ?? 0,
          difficulty: normalizeDifficulty(s.player.difficulty),
          savedAt: s.savedAt,
        }
      : null
  );
}
