import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  Archive,
  ArrowRight,
  Award,
  Backpack,
  Bookmark,
  BookOpen,
  Bot,
  Castle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Cloud,
  Compass,
  Crown,
  Dna,
  Filter,
  Flag,
  Flame,
  FlaskConical,
  Gem,
  Globe,
  Hammer,
  LayoutGrid,
  Link2,
  PackageOpen,
  Palette,
  PawPrint,
  ScrollText,
  Search,
  Shield,
  Skull,
  Sparkles,
  Star,
  Store,
  Sword,
  Swords,
  Target,
  Trophy,
  Users,
  Wind,
  X,
  Zap,
} from 'lucide-react';
import { ComputedStats, PlayerProgress } from '../types/game';
import { getActiveWorldEvent } from '../data/v5Systems';
import { ensureSpec2State } from '../utils/spec2Engine';
import { ensureAscensionState, getReadyConquestCount } from '../utils/ascensionEngine';
import type { AscensionTab } from '../data/ascensionSystems';
import { V2HubTab } from './V2HubModal';
import { V3HubTab } from './V3HubModal';
import { V4HubTab } from './V4HubModal';
import { V5HubTab } from './V5HubModal';
import { GuideTarget, GuideWorkspaceTab, OmegaGuideTab, runLiveAnalysis } from '../utils/liveAdvisor';
import {
  buildSmartDiagnostics,
  DiagnosticQuickAction,
  DiagnosticSeverity,
} from '../utils/saveAnalysis';
import { MATERIAL_SOURCES, MaterialSourceInfo } from '../data/materialSources';

export type CenterCategory =
  | 'today'
  | 'all'
  | 'battle'
  | 'character'
  | 'equipment'
  | 'workshop'
  | 'world';

export type CenterDestination =
  | { hub: 'arena' }
  | { hub: 'workspace'; tab: GuideWorkspaceTab; subTab?: string; nestedTab?: string }
  | { hub: 'analysis' }
  | { hub: 'special' }
  | { hub: 'v2'; tab: V2HubTab }
  | { hub: 'v3'; tab: V3HubTab }
  | { hub: 'v4'; tab: V4HubTab }
  | { hub: 'v5'; tab: V5HubTab }
  | { hub: 'omega'; tab: OmegaGuideTab }
  | { hub: 'ascension'; tab: AscensionTab }
  | { hub: 'legendary'; tab: import('../data/legendarySystems').LegendaryTab }
  | { hub: 'metin' };

interface CenterItem {
  id: string;
  category: Exclude<CenterCategory, 'all'>;
  title: string;
  desc: string;
  keywords: string;
  color: string;
  icon: React.ReactNode;
  dest: CenterDestination;
  badge?: string | null;
  highlight?: boolean;
  isNew?: boolean;
}

interface WorldCenterModalProps {
  open: boolean;
  player: PlayerProgress;
  stats?: ComputedStats;
  hasEventRoom: boolean;
  initialCategory?: CenterCategory;
  onClose: () => void;
  onSelect: (dest: CenterDestination) => void;
  onNavigateGuide?: (target: GuideTarget) => void;
  onQuickAction?: (action: DiagnosticQuickAction) => void;
}

const FAV_KEY = 'zy_nav_favorites_v2';
const RECENT_KEY = 'zy_nav_recent_v2';

function loadStringList(key: string): string[] {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x) => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

function saveStringList(key: string, list: string[]) {
  try {
    window.localStorage.setItem(key, JSON.stringify(list));
  } catch {
    // ignore storage errors
  }
}

const CATEGORIES: Array<{ id: CenterCategory; label: string; icon: React.ReactNode }> = [
  { id: 'today', label: 'Bugün & Hazır', icon: <Sparkles className="w-3.5 h-3.5" /> },
  { id: 'battle', label: 'Savaş', icon: <Swords className="w-3.5 h-3.5" /> },
  { id: 'character', label: 'Karakter', icon: <Shield className="w-3.5 h-3.5" /> },
  { id: 'equipment', label: 'Ekipman', icon: <Backpack className="w-3.5 h-3.5" /> },
  { id: 'workshop', label: 'Atölye', icon: <Hammer className="w-3.5 h-3.5" /> },
  { id: 'world', label: 'Dünya', icon: <Globe className="w-3.5 h-3.5" /> },
  { id: 'all', label: 'Tümü', icon: <LayoutGrid className="w-3.5 h-3.5" /> },
];

const DIAG_SEV_STYLE: Record<
  DiagnosticSeverity,
  { border: string; bg: string; badgeCls: string; label: string; titleCls: string }
> = {
  critical: {
    border: 'border-rose-500/45',
    bg: 'bg-rose-950/25',
    badgeCls: 'bg-rose-500/20 text-rose-300 border border-rose-500/45',
    label: 'Kritik',
    titleCls: 'text-rose-200',
  },
  high: {
    border: 'border-amber-500/40',
    bg: 'bg-amber-950/20',
    badgeCls: 'bg-amber-500/20 text-amber-300 border border-amber-500/40',
    label: 'Yüksek',
    titleCls: 'text-amber-200',
  },
  medium: {
    border: 'border-sky-500/35',
    bg: 'bg-sky-950/15',
    badgeCls: 'bg-sky-500/20 text-sky-300 border border-sky-500/40',
    label: 'Orta',
    titleCls: 'text-sky-200',
  },
};

export const WorldCenterModal: React.FC<WorldCenterModalProps> = ({
  open,
  player,
  stats,
  hasEventRoom,
  initialCategory = 'today',
  onClose,
  onSelect,
  onNavigateGuide,
  onQuickAction,
}) => {
  const [category, setCategory] = useState<CenterCategory>(initialCategory);
  const [search, setSearch] = useState('');
  const [showMatGuide, setShowMatGuide] = useState(false);
  const [favorites, setFavorites] = useState<string[]>(() => loadStringList(FAV_KEY));
  const [recents, setRecents] = useState<string[]>(() => loadStringList(RECENT_KEY));

  useEffect(() => {
    if (open) {
      setCategory(initialCategory === 'all' ? 'today' : initialCategory);
      setSearch('');
    }
  }, [open, initialCategory]);

  const toggleFavorite = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setFavorites((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [id, ...prev].slice(0, 12);
      saveStringList(FAV_KEY, next);
      return next;
    });
  };

  const handleSelectItem = (item: CenterItem) => {
    setRecents((prev) => {
      const next = [item.id, ...prev.filter((x) => x !== item.id)].slice(0, 6);
      saveStringList(RECENT_KEY, next);
      return next;
    });
    onClose();
    onSelect(item.dest);
  };

  const items = useMemo<CenterItem[]>(() => {
    const worldEvt = getActiveWorldEvent();
    const paragonPts = player.omega?.paragonPoints ?? 0;
    const readyCaravans = (player.town?.expeditions ?? []).filter((e) => e.endsAt <= Date.now()).length;
    const extActive = Boolean(player.extractionState?.active);
    const tickets = player.dungeonTickets ?? 0;
    const spec2 = ensureSpec2State(player);
    const spec2Free = spec2.specPoints;
    const claimableBounties = (player.bountyQuests ?? []).filter((b) => b.progress >= b.target).length;
    const starPts = player.starPoints ?? 0;
    const vaultCount = (player.vault ?? []).length;
    const chestsCount = player.chests.length;
    const runeShards = player.runeShards ?? 0;
    const asc = ensureAscensionState(player);
    const readyZones = getReadyConquestCount(asc);

    return [
      // ===================== 1. SAVAŞ =====================
      {
        id: 'main_dungeon',
        category: 'battle',
        title: 'Ana Zindan',
        desc: `Kat ${player.currentFloor}/100 · Kademe ${player.dungeonTier ?? 1} canlı savaş arenası.`,
        keywords: 'ana zindan savaş arena kat boss kademe farm',
        color: '#f59e0b',
        icon: <Swords className="w-4 h-4" />,
        dest: { hub: 'arena' },
        badge: `Kat ${player.currentFloor}`,
      },
      {
        id: 'special_dungeons',
        category: 'battle',
        title: 'Özel Zindanlar',
        desc: 'Altın Mağarası, Taş Yarığı, Sonsuz Kule, Kaos & Monster Stone.',
        keywords: 'özel zindan altın mağarası taş yarığı sonsuz kule kaos monster stone bilet',
        color: '#fb923c',
        icon: <Flame className="w-4 h-4" />,
        dest: { hub: 'special' },
        badge: tickets > 0 ? `${tickets} Bilet` : null,
        highlight: tickets > 0,
      },
      {
        id: 'metin_arena',
        category: 'battle',
        title: 'Metin Arenası',
        desc: '1 → 100 kat yığınlı Metin2 taşlarını kırıp gereken tüm materyalleri topla.',
        keywords: 'metin taşı arena 100 yığın materyal cor biyolog toz kader ruh özü farm',
        color: '#f43f5e',
        icon: <Flame className="w-4 h-4" />,
        dest: { hub: 'metin' },
        badge: (player.metinArena?.totalShattered ?? 0) > 0 ? `${player.metinArena!.totalShattered} Taş` : 'Yeni',
        isNew: true,
      },
      {
        id: 'extraction_world',
        category: 'battle',
        title: 'Dünya Olayı & Baskın',
        desc: `${worldEvt.name} aktif · Risk-ödüllü Baskın/Çıkış modu.`,
        keywords: 'baskın çıkış extraction dünya olayı kanlı ay altın yağmuru',
        color: extActive ? '#f43f5e' : worldEvt.color,
        icon: <Zap className="w-4 h-4" />,
        dest: { hub: 'v5', tab: 'world' },
        badge: extActive ? 'Baskında' : worldEvt.badge,
        highlight: extActive,
      },
      {
        id: 'events_boss',
        category: 'battle',
        title: 'Dünya Bossu & Etkinlik',
        desc: '60 sn Kadim Felankor hasar rekoru ve sürpriz etkinlik odaları.',
        keywords: 'dünya bossu felankor boss etkinlik odası',
        color: '#e879f9',
        icon: <Sparkles className="w-4 h-4" />,
        dest: { hub: 'v2', tab: 'events' },
        badge: hasEventRoom ? 'Oda Hazır' : null,
        highlight: hasEventRoom,
      },
      {
        id: 'abyss',
        category: 'battle',
        title: 'Uçurum (Roguelike)',
        desc: 'Tek seferlik yükseliş tırmanışı ve Uçurum Yadigârları.',
        keywords: 'uçurum abyss roguelike yadigar',
        color: '#fb7185',
        icon: <Skull className="w-4 h-4" />,
        dest: { hub: 'v4', tab: 'abyss' },
        badge: (player.abyssShards ?? 0) > 0 ? `${player.abyssShards} Parça` : null,
      },
      {
        id: 'npc_arena',
        category: 'battle',
        title: 'NPC Turnuva & Dalga',
        desc: 'Şampiyon NPC’lerle düello ve dalga hayatta kalma.',
        keywords: 'npc turnuva arena dalga düello',
        color: '#facc15',
        icon: <Trophy className="w-4 h-4" />,
        dest: { hub: 'v4', tab: 'arena' },
      },
      {
        id: 'pvp_arena',
        category: 'battle',
        title: 'PvP Arenası',
        desc: 'Diğer oyuncuların karakterleriyle sıralamalı düello (ELO).',
        keywords: 'pvp arena düello elo sıralama',
        color: '#f43f5e',
        icon: <Swords className="w-4 h-4" />,
        dest: { hub: 'v3', tab: 'pvp' },
      },
      {
        id: 'acts',
        category: 'battle',
        title: 'Bölgeler (1–5)',
        desc: 'Mezarlık’tan Hiçlik Tahtı’na itibar bonusları ve hızlı geçiş.',
        keywords: 'bölge act harita mezarlık buzul çöl gökyüzü hiçlik',
        color: '#34d399',
        icon: <Compass className="w-4 h-4" />,
        dest: { hub: 'v4', tab: 'acts' },
      },
      {
        id: 'weekly_tower',
        category: 'battle',
        title: 'Haftalık Kule Sıralaması',
        desc: 'Online haftalık ilk 10 sıralaması ve dönem ödülleri.',
        keywords: 'haftalık kule sıralama leaderboard ödül',
        color: '#38bdf8',
        icon: <Trophy className="w-4 h-4" />,
        dest: { hub: 'v5', tab: 'social' },
      },

      // ===================== 2. KARAKTER =====================
      {
        id: 'char_stats',
        category: 'character',
        title: 'Statü & Güç Merkezi',
        desc: 'STR/INT/AGI/VIT dağıtımı, Overcap özeti ve canlı karakter vitrini.',
        keywords: 'statü stat str int agi vit güç overcap vitrin',
        color: '#f59e0b',
        icon: <Shield className="w-4 h-4" />,
        dest: { hub: 'workspace', tab: 'character', subTab: 'stats' },
        badge: player.statPoints > 0 ? `+${player.statPoints} Puan` : null,
        highlight: player.statPoints > 0,
      },
      {
        id: 'skills_classic',
        category: 'character',
        title: 'Yetenekler (M/G/P)',
        desc: 'Sınıf aktif/pasif yetenekleri ve M/G/P ustalık gelişimi.',
        keywords: 'yetenek skill m g p ustalık aktif pasif',
        color: '#60a5fa',
        icon: <Zap className="w-4 h-4" />,
        dest: { hub: 'workspace', tab: 'skills', subTab: 'classic' },
        badge: player.skillPoints > 0 ? `+${player.skillPoints} Puan` : null,
        highlight: player.skillPoints > 0,
      },
      {
        id: 'spec2_tree',
        category: 'character',
        title: 'Uzmanlık 2.0 (Yetenek Ağacı)',
        desc: '18 uzmanlık dalı, 522 düğüm, 90 aktif yetenek ve dal prestiji.',
        keywords: 'uzmanlık 2.0 spec2 ağaç dal düğüm berserker muhafız prestij şablon',
        color: '#a78bfa',
        icon: <Sparkles className="w-4 h-4" />,
        dest: { hub: 'workspace', tab: 'skills', subTab: 'spec2' },
        badge: spec2Free > 0 ? `+${spec2Free} UP` : null,
        highlight: spec2Free > 0,
        isNew: true,
      },
      {
        id: 'asc_bestiary',
        category: 'character',
        title: 'Canavar Ansiklopedisi & Mühürler',
        desc: 'Canavar av ustalığı (Bronz–Efsanevi) ve 2 aktif Av Mührü.',
        keywords: 'ansiklopedi canavar bestiary av mühür bronz gümüş altın efsanevi yükseliş 3.0',
        color: '#fbbf24',
        icon: <BookOpen className="w-4 h-4" />,
        dest: { hub: 'ascension', tab: 'bestiary' },
        badge: `${asc.equippedSeals.length}/2 Mühür`,
        isNew: true,
      },
      {
        id: 'asc_elements',
        category: 'character',
        title: 'Element Reaksiyonları',
        desc: '5 Element Çekirdeği ve 10 benzersiz savaş reaksiyonu.',
        keywords: 'element çekirdek reaksiyon ateş ayaz yıldırım gölge kutsal kara alev',
        color: '#f97316',
        icon: <Flame className="w-4 h-4" />,
        dest: { hub: 'ascension', tab: 'elements' },
        badge: `${asc.activeElements.length}/2 Bağlı`,
        isNew: true,
      },
      {
        id: 'asc_ego',
        category: 'character',
        title: 'Yaşayan Silah Ruhu (Ego)',
        desc: '5 farklı kişilik, seviye gelişimi ve Ruh Patlaması gücü.',
        keywords: 'silah ruhu ego kişilik kana susamış gardiyan bilge hazineci kıyamet patlama',
        color: '#f43f5e',
        icon: <Sword className="w-4 h-4" />,
        dest: { hub: 'ascension', tab: 'ego' },
        badge: asc.egoCharge >= 100 ? 'Patlama Hazır!' : `Sv.${asc.egoLevel}`,
        highlight: asc.egoCharge >= 100,
        isNew: true,
      },
      {
        id: 'asc_mounts',
        category: 'character',
        title: 'Binek & Süvari Ustalığı',
        desc: '4 fantastik binek, eyer geliştirme ve İlk Hücum darbesi.',
        keywords: 'binek at kurt ejderha aslan eyer süvari ilk hücum',
        color: '#38bdf8',
        icon: <Wind className="w-4 h-4" />,
        dest: { hub: 'ascension', tab: 'mounts' },
        badge: asc.unlockedMounts.length > 0 ? `${asc.unlockedMounts.length}/4 Binek` : null,
        isNew: true,
      },
      {
        id: 'asc_soullink',
        category: 'character',
        title: 'Hesap Çaplı Ruh Bağı',
        desc: 'Diğer kayıt slotlarından gelen sınıf mirası ve Ruh Özü yatırımı.',
        keywords: 'ruh bağı miras yan karakter hesap slot ruh özü',
        color: '#c084fc',
        icon: <Link2 className="w-4 h-4" />,
        dest: { hub: 'ascension', tab: 'soullink' },
        badge: asc.soulEssence > 0 ? `${asc.soulEssence} Öz` : null,
        isNew: true,
      },
      {
        id: 'asc_conquest',
        category: 'battle',
        title: 'Bölge Hakimiyeti (Fetih)',
        desc: 'Kat 1–100 arası 10 bölgeyi fethet ve kalıcı bayrak bonusları al.',
        keywords: 'bölge hakimiyet fetih bayrak kat 100',
        color: '#34d399',
        icon: <Flag className="w-4 h-4" />,
        dest: { hub: 'ascension', tab: 'conquest' },
        badge: readyZones > 0 ? `${readyZones} Bayrak!` : `${asc.claimedZones.length}/10`,
        highlight: readyZones > 0,
        isNew: true,
      },
      {
        id: 'subclass_legacy',
        category: 'character',
        title: 'Alt Sınıflar & Şablonlar',
        desc: '12 alt sınıf, miras pasifleri ve tek tık statü şablonları.',
        keywords: 'alt sınıf subclass miras pasif statü şablon',
        color: '#fbbf24',
        icon: <Crown className="w-4 h-4" />,
        dest: { hub: 'v5', tab: 'build' },
      },
      {
        id: 'char_training',
        category: 'character',
        title: 'Savaş Eğitimi',
        desc: 'Altınla kalıcı saldırı, zırh, can ve kritik geliştirme.',
        keywords: 'eğitim training altın stat geliştir',
        color: '#34d399',
        icon: <Target className="w-4 h-4" />,
        dest: { hub: 'workspace', tab: 'character', subTab: 'training' },
      },
      {
        id: 'party_panel',
        category: 'character',
        title: 'Grup (10 Kişilik Parti)',
        desc: 'Yoldaş kirala, ekipman giydir, yetenek ve bağ ultimate kullan.',
        keywords: 'grup parti üye yoldaş bağ ultimate formasyon',
        color: '#38bdf8',
        icon: <Users className="w-4 h-4" />,
        dest: { hub: 'workspace', tab: 'party' },
        badge: `${1 + (player.party?.length ?? 0)}/10`,
      },
      {
        id: 'char_pets',
        category: 'character',
        title: 'Petler & Yoldaş Evrimi',
        desc: 'Pet besleme, tasma geliştirme ve evrim aşamaları.',
        keywords: 'pet yoldaş tilki baykuş ejderha kedi tasma evrim',
        color: '#10b981',
        icon: <PawPrint className="w-4 h-4" />,
        dest: { hub: 'workspace', tab: 'character', subTab: 'pets' },
      },
      {
        id: 'pet_farm',
        category: 'character',
        title: 'Pet Çiftliği & Birleşim',
        desc: 'Pet ekipmanları (tasma/pençe) ve birleşim bonusları.',
        keywords: 'pet çiftlik pençe birleşim fusion',
        color: '#4ade80',
        icon: <PawPrint className="w-4 h-4" />,
        dest: { hub: 'v4', tab: 'pets' },
      },
      {
        id: 'deep_constellation',
        category: 'character',
        title: 'Takımyıldızı, Taktik & Ünvan',
        desc: 'Yıldız puanı düğümleri, lanetler, savaş taktikleri ve ünvanlar.',
        keywords: 'takımyıldızı yıldız taktik lanet ünvan derin alt sınıf',
        color: '#818cf8',
        icon: <Star className="w-4 h-4" />,
        dest: { hub: 'workspace', tab: 'character', subTab: 'deep' },
        badge: starPts > 0 ? `+${starPts} Yıldız` : null,
        highlight: starPts > 0,
      },
      {
        id: 'crossover_bio',
        category: 'character',
        title: 'Biyolog, Kuşak & Yadigârlar',
        desc: 'Biyolog görevleri, omuz kuşağı emilimi ve eşsiz takılar.',
        keywords: 'biyolog kuşak yadigar eşsiz takı ejderha taşı simya cor',
        color: '#c084fc',
        icon: <Dna className="w-4 h-4" />,
        dest: { hub: 'workspace', tab: 'character', subTab: 'crossover' },
      },
      {
        id: 'paragon',
        category: 'character',
        title: 'Paragon Çarkı',
        desc: '4 yönlü kalıcı hesap güçlendirme ağacı ve puan dönüşümü.',
        keywords: 'paragon omega çark kalıcı puan',
        color: '#d946ef',
        icon: <Sparkles className="w-4 h-4" />,
        dest: { hub: 'omega', tab: 'paragon' },
        badge: paragonPts > 0 ? `+${paragonPts} Puan` : null,
        highlight: paragonPts > 0,
      },
      {
        id: 'prestige',
        category: 'character',
        title: 'Prestij (ZP / KP / Astral)',
        desc: 'Zindan & Karakter prestiji ve Astral kalıcı yükseliş ağacı.',
        keywords: 'prestij zp kp astral sıfırlama kalıcı',
        color: '#fbbf24',
        icon: <Award className="w-4 h-4" />,
        dest: { hub: 'workspace', tab: 'prestige' },
      },
      {
        id: 'skills_party_omega',
        category: 'character',
        title: 'Yetenek & Grup Mirası',
        desc: 'Sınıf mirası yatırımı, grup auraları ve özel yetenek rünleri.',
        keywords: 'yetenek grup miras aura rün sınıf',
        color: '#60a5fa',
        icon: <Users className="w-4 h-4" />,
        dest: { hub: 'omega', tab: 'skills_party' },
      },

      // ===================== 3. EKİPMAN =====================
      {
        id: 'equipped_gear',
        category: 'equipment',
        title: 'Karakter Ekipmanları',
        desc: 'Takılı 7 eşya, set bonusları ve hızlı farm/boss loadout.',
        keywords: 'ekipman giysi silah kask zırh bot yüzük kolye set loadout',
        color: '#f59e0b',
        icon: <Shield className="w-4 h-4" />,
        dest: { hub: 'workspace', tab: 'inventory', subTab: 'equipped' },
      },
      {
        id: 'inventory_bag',
        category: 'equipment',
        title: 'Envanter (Çanta)',
        desc: 'Eşya yönetimi, kilitleme, toplu satış/parçalama ve genişletme.',
        keywords: 'envanter çanta eşya sat parçala genişlet',
        color: '#cbd5e1',
        icon: <Backpack className="w-4 h-4" />,
        dest: { hub: 'workspace', tab: 'inventory', subTab: 'bag' },
        badge: `${player.inventory.length} Eşya`,
      },
      {
        id: 'vault_2',
        category: 'equipment',
        title: 'Değerli Kasa 2.0',
        desc: 'Arama, slot filtreleme ve otomatik değerli eşya saklama.',
        keywords: 'kasa depo değerli sakla arama',
        color: '#a78bfa',
        icon: <Archive className="w-4 h-4" />,
        dest: { hub: 'workspace', tab: 'inventory', subTab: 'vault' },
        badge: vaultCount > 0 ? `${vaultCount}` : null,
      },
      {
        id: 'chests',
        category: 'equipment',
        title: 'Ganimet Sandıkları',
        desc: 'Biriken nadir sandıkları tek tek veya topluca aç.',
        keywords: 'sandık chest kutu aç ganimet',
        color: '#fbbf24',
        icon: <PackageOpen className="w-4 h-4" />,
        dest: { hub: 'workspace', tab: 'inventory', subTab: 'chests' },
        badge: chestsCount > 0 ? `${chestsCount} Hazır` : null,
        highlight: chestsCount > 0,
      },
      {
        id: 'talismans',
        category: 'equipment',
        title: 'Tılsımlar',
        desc: 'Element ve boss direnci veren geliştirilebilir tılsımlar.',
        keywords: 'tılsım talisman direnç ateş buz şimşek',
        color: '#fb923c',
        icon: <Flame className="w-4 h-4" />,
        dest: { hub: 'workspace', tab: 'inventory', subTab: 'talismans' },
      },
      {
        id: 'sebnemler',
        category: 'equipment',
        title: 'Şebnemler',
        desc: 'Kritik, saldırı hızı ve hasar sağlayan kalıcı şebnem şişeleri.',
        keywords: 'şebnem iksir şişe kritik hız',
        color: '#34d399',
        icon: <FlaskConical className="w-4 h-4" />,
        dest: { hub: 'workspace', tab: 'inventory', subTab: 'sebnemler' },
      },
      {
        id: 'loot_filter',
        category: 'equipment',
        title: 'Ganimet Filtresi 2.0',
        desc: 'Oto satış, oto parçalama ve değerli eşya kilitleme kuralları.',
        keywords: 'ganimet filtre loot oto sat parçala kilitle profil',
        color: '#94a3b8',
        icon: <Filter className="w-4 h-4" />,
        dest: { hub: 'v2', tab: 'loot' },
      },
      {
        id: 'presets',
        category: 'equipment',
        title: 'Build Şablonları',
        desc: 'Boss Avı, Hızlı Farm ve Kule için tek tık ekipman seti.',
        keywords: 'build şablon preset boss farm kule set',
        color: '#38bdf8',
        icon: <Bookmark className="w-4 h-4" />,
        dest: { hub: 'v2', tab: 'presets' },
      },
      {
        id: 'legendary_hub',
        category: 'character',
        title: 'Efsanevi Sistemler (Taş Oyma · Atlas · Relic)',
        desc: 'Yetenek Taşı Oyma, Zindan Atlası, Relic Silah, Pet Rolü/Evrimi, Legion Bağı ve Macera Günlüğü.',
        keywords: 'ability stone taş oyma atlas relic silah pet rol evrim legion link macera günlüğü failstack',
        color: '#fbbf24',
        icon: <Crown className="w-4 h-4" />,
        dest: { hub: 'legendary', tab: 'stone' },
        highlight: true,
        isNew: true,
      },

      // ===================== 4. ATÖLYE =====================
      {
        id: 'bs_upgrade',
        category: 'workshop',
        title: 'Demirci (+ Basma, Efsun, Kalite)',
        desc: 'Eşya yükseltme, evrim, parlatma, soket açma ve efsunlama.',
        keywords: 'demirci artı basma + basma geliştir efsun kalite parlatma evrim soket',
        color: '#f59e0b',
        icon: <Hammer className="w-4 h-4" />,
        dest: { hub: 'workspace', tab: 'blacksmith', subTab: 'enchant' },
      },
      {
        id: 'bs_craft',
        category: 'workshop',
        title: 'Eşya Üretimi (Craft)',
        desc: 'Malzemelerle Nadir, Destansı, Efsanevi ve Kadim ekipman üret.',
        keywords: 'üretim craft demirci eşya yap',
        color: '#fb923c',
        icon: <Hammer className="w-4 h-4" />,
        dest: { hub: 'workspace', tab: 'blacksmith', subTab: 'craft' },
      },
      {
        id: 'bs_masterwork',
        category: 'workshop',
        title: 'Ustalık (Masterwork 12)',
        desc: '12 kademeli ustalık ve her 4 kademede kritik efsun artışı.',
        keywords: 'ustalık masterwork crit efsun güçlendir',
        color: '#f97316',
        icon: <Flame className="w-4 h-4" />,
        dest: { hub: 'workspace', tab: 'blacksmith', subTab: 'masterwork' },
      },
      {
        id: 'bs_imprint',
        category: 'workshop',
        title: 'Güç Kodeksi (Mühür)',
        desc: 'Açılan Aspect güçlerini ekipmanına kalıcı mühürle.',
        keywords: 'kodeks aspect mühür imza güç',
        color: '#fbbf24',
        icon: <BookOpen className="w-4 h-4" />,
        dest: { hub: 'workspace', tab: 'blacksmith', subTab: 'imprint' },
      },
      {
        id: 'bs_transfer',
        category: 'workshop',
        title: 'Aktarım & Ayna',
        desc: 'Yükseltme/evrim aktarımı ve eşya emilim aynası.',
        keywords: 'aktarım transfer ayna mirror emilim',
        color: '#38bdf8',
        icon: <Sparkles className="w-4 h-4" />,
        dest: { hub: 'workspace', tab: 'blacksmith', subTab: 'transfer' },
      },
      {
        id: 'ancient_forge',
        category: 'workshop',
        title: 'Kadim Dövme (Artefakt)',
        desc: 'Epikleri eriterek özel Kadim eşsiz artefaktlar üret.',
        keywords: 'kadim dövme erit artefakt forge',
        color: '#f97316',
        icon: <Hammer className="w-4 h-4" />,
        dest: { hub: 'v4', tab: 'forge' },
      },
      {
        id: 'item_lab',
        category: 'workshop',
        title: 'İtem Lab (Corrupt / Reroll)',
        desc: 'Efsun kilitleme, yeniden atma ve Karanlık Mühür (Corrupt).',
        keywords: 'item lab efsun kilitle reroll corrupt mühür',
        color: '#e879f9',
        icon: <FlaskConical className="w-4 h-4" />,
        dest: { hub: 'omega', tab: 'item_lab' },
      },
      {
        id: 'stones_socket',
        category: 'workshop',
        title: 'Taş Ocağı & Soketleme',
        desc: 'Taş birleştirme, kutsama, melez sentez ve soketleme.',
        keywords: 'taş ocağı soket birleştir melez sentez kutsama',
        color: '#38bdf8',
        icon: <Gem className="w-4 h-4" />,
        dest: { hub: 'workspace', tab: 'stones', subTab: 'socket' },
        badge: `${player.stones.length} Taş`,
      },
      {
        id: 'stones_runes_panel',
        category: 'workshop',
        title: 'Kadim Rünler & Rezonans',
        desc: 'Rün üret, kuşan, kademe yükselt, parlat ve set rezonansı aç.',
        keywords: 'rün kadim rezonans üret parlat öz',
        color: '#c084fc',
        icon: <Sparkles className="w-4 h-4" />,
        dest: { hub: 'workspace', tab: 'stones', subTab: 'runes' },
        badge: runeShards > 0 ? `${runeShards} Öz` : null,
        isNew: true,
      },
      {
        id: 'stones_mastery',
        category: 'workshop',
        title: 'Taş & Rün Ustalığı (Omega)',
        desc: 'Global taş gücü, rün evrimleri ve tetikleyici savaş rünleri.',
        keywords: 'taş ustalık rün evrim tetikleyici omega',
        color: '#818cf8',
        icon: <Gem className="w-4 h-4" />,
        dest: { hub: 'omega', tab: 'stones_runes' },
      },
      {
        id: 'runewords',
        category: 'workshop',
        title: 'Rün Kelimeleri',
        desc: 'Özel taş sıralamalarıyla gizli ekipman etkileri aktif et.',
        keywords: 'rün kelimeleri runeword kombinasyon',
        color: '#a78bfa',
        icon: <Crown className="w-4 h-4" />,
        dest: { hub: 'v3', tab: 'runewords' },
      },
      {
        id: 'bs_alchemy',
        category: 'workshop',
        title: 'Malzeme Simyası & Borsa',
        desc: 'Malzeme dönüşümü (transmute) ve yenilenen demirci pazarı.',
        keywords: 'simya alchemy malzeme dönüştür borsa pazar',
        color: '#10b981',
        icon: <FlaskConical className="w-4 h-4" />,
        dest: { hub: 'workspace', tab: 'blacksmith', subTab: 'alchemy' },
      },
      {
        id: 'dragon_alchemy',
        category: 'workshop',
        title: 'Ejderha Taşı Simyası',
        desc: 'Cor Draconis aç, ejderha taşlarını birleştir ve çarkı yak.',
        keywords: 'ejderha taşı simya cor draconis çark yakut elmas',
        color: '#f43f5e',
        icon: <Flame className="w-4 h-4" />,
        dest: { hub: 'workspace', tab: 'character', subTab: 'crossover' },
      },

      // ===================== 5. DÜNYA MERKEZİ =====================
      {
        id: 'town_empire',
        category: 'world',
        title: 'Kasaba, Kale & Kervan',
        desc: '5 üretim binası, çevrimdışı üretim ve keşif kervan seferleri.',
        keywords: 'kasaba kale bina maden meslek kervan sefer hazine',
        color: '#10b981',
        icon: <Castle className="w-4 h-4" />,
        dest: { hub: 'v4', tab: 'town' },
        badge: readyCaravans > 0 ? `${readyCaravans} Hazır` : null,
        highlight: readyCaravans > 0,
      },
      {
        id: 'black_market',
        category: 'world',
        title: 'Gizemli Kara Borsa',
        desc: '10 dakikada yenilenen sürpriz kutu, Cor, Özüt ve Parça satıcısı.',
        keywords: 'kara borsa tüccar market satıcı cor özüt',
        color: '#facc15',
        icon: <Store className="w-4 h-4" />,
        dest: { hub: 'v5', tab: 'world' },
      },
      {
        id: 'quests_achievements',
        category: 'world',
        title: 'Görevler & Başarımlar',
        desc: 'Günlük av görevleri ve kalıcı başarım ödüllerini topla.',
        keywords: 'görev başarım ödül av',
        color: '#4ade80',
        icon: <ScrollText className="w-4 h-4" />,
        dest: { hub: 'workspace', tab: 'character', subTab: 'quests' },
        badge: claimableBounties > 0 ? `${claimableBounties} Hazır` : null,
        highlight: claimableBounties > 0,
      },
      {
        id: 'contracts',
        category: 'world',
        title: 'Av Kontratları',
        desc: 'Tekrarlanabilir av görevleriyle mühür, kilit taşı ve öz kazan.',
        keywords: 'kontrat av görev ödül',
        color: '#2dd4bf',
        icon: <Target className="w-4 h-4" />,
        dest: { hub: 'omega', tab: 'contracts' },
      },
      {
        id: 'collection',
        category: 'world',
        title: 'Koleksiyon',
        desc: 'Set, taş, pet ve nadir eşya tamamlama yüzdesi bonusları.',
        keywords: 'koleksiyon set tamamla bonus araştırma',
        color: '#a3e635',
        icon: <Award className="w-4 h-4" />,
        dest: { hub: 'v2', tab: 'collection' },
      },
      {
        id: 'journal',
        category: 'world',
        title: 'Koleksiyon Günlüğü',
        desc: 'Kilometre taşı ödülleri ve kalıcı ilerleme bonusları.',
        keywords: 'günlük journal başarı milestone',
        color: '#34d399',
        icon: <BookOpen className="w-4 h-4" />,
        dest: { hub: 'omega', tab: 'journal' },
      },
      {
        id: 'season_pass',
        category: 'world',
        title: 'Sezon Pass',
        desc: 'Kademeli sezon ödülleri, kanatlar, hâleler ve nadir sandıklar.',
        keywords: 'sezon pass ödül tier',
        color: '#f59e0b',
        icon: <Award className="w-4 h-4" />,
        dest: { hub: 'v3', tab: 'season' },
      },
      {
        id: 'guild_raid',
        category: 'world',
        title: 'Lonca & Ortak Boss',
        desc: 'Online lonca kur/katıl, haftalık ortak bossa saldır.',
        keywords: 'lonca guild raid boss online',
        color: '#818cf8',
        icon: <Users className="w-4 h-4" />,
        dest: { hub: 'v3', tab: 'guild' },
      },
      {
        id: 'weekly_social',
        category: 'world',
        title: 'Takas & Gölge Kiralama',
        desc: 'Lonca takası, online sıralama ve kiralık gölge yoldaş.',
        keywords: 'takas trade lonca kiralık gölge online sosyal',
        color: '#38bdf8',
        icon: <Trophy className="w-4 h-4" />,
        dest: { hub: 'v5', tab: 'social' },
      },
      {
        id: 'cosmetics',
        category: 'world',
        title: 'Kanat & Hâle (Kozmetik)',
        desc: 'Sırt kanatlarını ve aura efektlerini kuşan.',
        keywords: 'kanat hale aura kozmetik görünüm',
        color: '#f472b6',
        icon: <Crown className="w-4 h-4" />,
        dest: { hub: 'v3', tab: 'cosmetics' },
      },
      {
        id: 'transmog',
        category: 'world',
        title: 'Transmog (Ekipman Stili)',
        desc: 'Statını bozmadan silah ve zırh görünümünü seç.',
        keywords: 'transmog stil görünüm silah zırh',
        color: '#e879f9',
        icon: <Palette className="w-4 h-4" />,
        dest: { hub: 'v5', tab: 'build' },
      },
      {
        id: 'share_card',
        category: 'world',
        title: 'Vitrin Kartı (PNG)',
        desc: 'Kanatlı ve haleli karakterini paylaşım kartı olarak indir.',
        keywords: 'vitrin kart paylaş png indir',
        color: '#fbbf24',
        icon: <Trophy className="w-4 h-4" />,
        dest: { hub: 'v5', tab: 'card' },
      },
      {
        id: 'analysis_guide',
        category: 'world',
        title: 'Canlı Analiz Rehberi',
        desc: 'Anlık zayıf noktalar, Overcap raporu ve hasar geliştirme yolu.',
        keywords: 'analiz rehber tavsiye overcap rapor dps',
        color: '#38bdf8',
        icon: <Compass className="w-4 h-4" />,
        dest: { hub: 'analysis' },
      },
      {
        id: 'dps_meter',
        category: 'world',
        title: 'DPS Analizi',
        desc: 'Anlık hasar grafiği ve kaynak bazlı hasar dağılımı.',
        keywords: 'dps hasar analiz grafik',
        color: '#fb7185',
        icon: <Activity className="w-4 h-4" />,
        dest: { hub: 'v2', tab: 'dps' },
      },
      {
        id: 'auto_brain',
        category: 'world',
        title: 'Oto-Beyin & Otomasyon',
        desc: 'Oto-iksir, düşük canda kaçış, oto-birleştir ve oto-parlatma.',
        keywords: 'oto beyin otomasyon iksir kaçış birleştir ultimate',
        color: '#2dd4bf',
        icon: <Bot className="w-4 h-4" />,
        dest: { hub: 'v5', tab: 'auto' },
      },
      {
        id: 'mutators',
        category: 'world',
        title: 'Zorluk Mutatörleri',
        desc: 'Ekstra risk alarak ganimet ve öz kazancını katla.',
        keywords: 'mutatör risk zorluk çarpan',
        color: '#f87171',
        icon: <Skull className="w-4 h-4" />,
        dest: { hub: 'omega', tab: 'mutators' },
      },
      {
        id: 'cloud_sync',
        category: 'world',
        title: 'Bulut Senkronizasyon',
        desc: 'Kayıtlarını buluta yedekle ve başka cihazda aç.',
        keywords: 'bulut cloud save yedek google kayıt',
        color: '#60a5fa',
        icon: <Cloud className="w-4 h-4" />,
        dest: { hub: 'v2', tab: 'cloud' },
      },
    ];
  }, [player, hasEventRoom]);

  const diagnostics = useMemo(
    () => (open && stats ? buildSmartDiagnostics(player, stats) : []),
    [open, player, stats]
  );
  const liveSummary = useMemo(
    () => (open && stats ? runLiveAnalysis(player, stats) : null),
    [open, player, stats]
  );

  if (!open) return null;

  const q = search.trim().toLowerCase();
  const filtered = items.filter((item) => {
    if (q) {
      return (
        item.title.toLowerCase().includes(q) ||
        item.desc.toLowerCase().includes(q) ||
        item.keywords.toLowerCase().includes(q)
      );
    }
    if (category === 'all' || category === 'today') return true;
    return item.category === category;
  });

  const itemById = new Map(items.map((i) => [i.id, i]));
  const favItems = favorites.map((id) => itemById.get(id)).filter((x): x is CenterItem => Boolean(x));
  const recentItems = recents.map((id) => itemById.get(id)).filter((x): x is CenterItem => Boolean(x));
  const readyItems = items.filter((i) => i.highlight);
  const isTodayView = !q && category === 'today';
  const isAllView = !q && category === 'all';
  const quickFixCount = diagnostics.filter((d) => Boolean(d.quickAction)).length;
  const todoTotalCount = diagnostics.length + readyItems.length;

  const renderCard = (item: CenterItem) => {
    const isFav = favorites.includes(item.id);
    return (
      <div
        key={item.id}
        role="button"
        tabIndex={0}
        onClick={() => handleSelectItem(item)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            handleSelectItem(item);
          }
        }}
        className={`group rounded-xl p-3 border text-left transition-all cursor-pointer flex flex-col gap-1.5 relative ${
          item.highlight
            ? 'bg-[#191624] border-amber-400/60 hover:border-amber-300'
            : 'df-card'
        }`}
      >
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0 flex-1">
            <span
              className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0 border"
              style={{
                backgroundColor: `${item.color}18`,
                borderColor: `${item.color}40`,
                color: item.color,
              }}
            >
              {item.icon}
            </span>
            <div className="min-w-0 flex-1">
              <div className="text-xs font-bold text-stone-100 truncate group-hover:text-amber-200 transition-colors">
                {item.title}
              </div>
              <div className="flex items-center gap-1.5 text-[10px] mt-0.5">
                {item.badge && (
                  <span className="font-mono-tabular font-semibold" style={{ color: item.color }}>
                    {item.badge}
                  </span>
                )}
                {item.badge && item.isNew && <span className="text-stone-600">·</span>}
                {item.isNew && (
                  <span className="text-violet-300 font-semibold">Yeni</span>
                )}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={(e) => toggleFavorite(item.id, e)}
            className="p-1 rounded-md hover:bg-white/10 text-stone-500 hover:text-amber-300 transition-colors shrink-0 cursor-pointer"
            title={isFav ? 'Favorilerden çıkar' : 'Favorilere ekle'}
          >
            <Star
              className={`w-3.5 h-3.5 ${isFav ? 'fill-amber-400 text-amber-400' : ''}`}
            />
          </button>
        </div>

        <p className="text-[11px] text-stone-400 leading-snug">{item.desc}</p>
      </div>
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-2 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-5xl max-h-[92dvh] df-gold-frame rounded-2xl flex flex-col overflow-hidden"
        style={{ background: 'linear-gradient(180deg, #101622 0%, #090c14 100%)' }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header + Search */}
        <div className="px-2.5 sm:px-4 py-2 sm:py-3 border-b border-amber-500/20 bg-[#131a28] flex flex-wrap items-center justify-between gap-2 sm:gap-3">
          <div className="flex items-center gap-2 min-w-0">
            <span className="w-8 h-8 sm:w-9 sm:h-9 rounded-lg border border-amber-500/40 bg-amber-500/10 flex items-center justify-center text-amber-300 shrink-0">
              <LayoutGrid className="w-5 h-5" />
            </span>
            <div className="min-w-0">
              <h2 className="font-display text-sm sm:text-base font-bold text-amber-100 truncate">
                Krallık & Sistem Merkezi
              </h2>
              <p className="text-[11px] text-stone-400 truncate">
                5 ana kategori · {items.length} sistem · Hızlı arama & favoriler
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            <div className="relative flex-1 sm:w-72">
              <Search className="w-3.5 h-3.5 text-amber-400/70 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Ara: Rün, Uzmanlık, + Basma, Kasa..."
                className="w-full pl-8 pr-3 py-2 rounded-lg bg-[#080b12] border border-amber-500/25 focus:border-amber-400/70 outline-none text-xs text-stone-100 placeholder:text-stone-500"
              />
            </div>
            <button
              type="button"
              onClick={onClose}
              className="p-2 min-w-[38px] min-h-[38px] flex items-center justify-center rounded-lg bg-[#1b2334] hover:bg-[#253047] border border-white/10 text-stone-200 cursor-pointer shrink-0"
              title="Kapat"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Main Category Tabs */}
        <div className="px-3 py-2 border-b border-white/10 bg-[#0d121d] flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          {CATEGORIES.map((c) => {
            const active = category === c.id && !q;
            const showTodoBadge = c.id === 'today' && todoTotalCount > 0;
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => {
                  setCategory(c.id);
                  if (q) setSearch('');
                }}
                className={`px-3 py-2 min-h-[36px] rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 flex items-center gap-1.5 transition-colors cursor-pointer border ${
                  active
                    ? 'bg-amber-500/20 text-amber-200 border-amber-400/60'
                    : 'bg-[#141b28] text-stone-400 border-white/5 hover:text-stone-100 hover:border-white/20'
                }`}
              >
                {c.icon}
                <span>{c.label}</span>
                {showTodoBadge && (
                  <span className="ml-0.5 px-1.5 py-0.5 rounded bg-emerald-500/25 border border-emerald-500/45 text-[9px] font-mono-tabular font-bold text-emerald-300">
                    {todoTotalCount}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-2.5 sm:p-4 space-y-3 sm:space-y-4">
          {/* TODAY & READY: Clean Action-First Control Desk */}
          {isTodayView && (
            <div className="space-y-3">
              {/* Compact Progress & Readiness Strip */}
              <div className="rounded-xl p-3 bg-[#101624] border border-amber-500/30 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <Trophy className="w-4 h-4 text-amber-400 shrink-0" />
                    <span className="text-xs font-bold text-amber-100">
                      Bugün &amp; Hazır Geliştirmeler Panosu
                    </span>
                  </div>
                  <div className="flex items-center gap-2 text-[10px] font-mono-tabular">
                    {liveSummary && (
                      <span
                        className={`px-1.5 py-0.5 rounded border font-bold ${
                          liveSummary.readinessPct >= 80
                            ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                            : liveSummary.readinessPct >= 55
                            ? 'bg-amber-500/15 border-amber-500/40 text-amber-300'
                            : 'bg-rose-500/15 border-rose-500/40 text-rose-300'
                        }`}
                      >
                        Skor %{liveSummary.readinessPct}
                      </span>
                    )}
                    <span className="text-stone-300">Kat {player.highestFloor}/100</span>
                    <span className="text-amber-300">ZP {player.prestige}</span>
                    <span className="text-purple-300">KP {player.charPrestige ?? 0}</span>
                  </div>
                </div>
                <div className="h-1.5 w-full rounded-full bg-slate-950/90 overflow-hidden border border-white/5">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-amber-500 via-yellow-400 to-purple-400"
                    style={{ width: `${Math.min(100, Math.round((player.highestFloor / 100) * 100))}%` }}
                  />
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] text-stone-400">
                  <span>
                    {player.highestFloor >= 100
                      ? 'Kat 100 aşıldı — aşağıdaki hazır işleri temizleyip Kademe veya Prestij bas.'
                      : `Hedef: Kat 100 (${100 - player.highestFloor} kat kaldı)`}
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onSelect({ hub: 'analysis' });
                      }}
                      className="text-sky-300 hover:text-sky-200 font-semibold underline decoration-dotted cursor-pointer"
                    >
                      Tam Analiz
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onSelect({ hub: 'workspace', tab: 'prestige' });
                      }}
                      className="text-amber-300 hover:text-amber-200 font-semibold underline decoration-dotted cursor-pointer"
                    >
                      Prestij
                    </button>
                  </div>
                </div>
              </div>

              {/* Actionable Smart Diagnostics with One-Click Fixes */}
              <div className="rounded-xl p-3 bg-[#10141e] border border-amber-500/25 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-[11px] font-bold text-amber-300 flex items-center gap-1.5">
                    <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                    <span>Yapılacaklar &amp; Hızlı Düzeltmeler ({diagnostics.length})</span>
                  </div>
                  {quickFixCount > 0 && onQuickAction && (
                    <span className="text-[10px] font-mono-tabular font-bold px-1.5 py-0.5 rounded bg-emerald-500/15 border border-emerald-500/40 text-emerald-300">
                      {quickFixCount} tek tık işlem
                    </span>
                  )}
                </div>

                {diagnostics.length === 0 ? (
                  <div className="rounded-lg border border-emerald-500/30 bg-emerald-950/15 p-2.5 flex items-center gap-2 text-[11px] text-emerald-200">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                    <span>Her şey tertipli! Acil eksik veya bekleyen toplu işlem yok.</span>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-1.5 max-h-[290px] overflow-y-auto pr-0.5">
                    {diagnostics.map((d) => {
                      const st = DIAG_SEV_STYLE[d.severity];
                      const canFix = Boolean(d.quickAction && onQuickAction);
                      const canJump = Boolean(d.target && d.target.kind !== 'none' && onNavigateGuide);
                      return (
                        <div
                          key={d.id}
                          className={`rounded-lg border px-2.5 py-2 flex flex-col justify-between gap-2 ${st.border} ${st.bg}`}
                        >
                          <div className="min-w-0 space-y-0.5">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded ${st.badgeCls}`}>
                                {st.label}
                              </span>
                              <span className="text-[9px] px-1.5 py-0.5 rounded bg-black/35 border border-white/10 text-stone-300">
                                {d.badge}
                              </span>
                              <span className={`text-[11px] font-bold ${st.titleCls}`}>{d.title}</span>
                            </div>
                            <p className="text-[10px] text-stone-300 leading-snug">{d.detail}</p>
                          </div>
                          {(canFix || canJump) && (
                            <div className="flex items-center gap-1.5">
                              {canFix && d.quickAction && (
                                <button
                                  type="button"
                                  onClick={() => onQuickAction!(d.quickAction!)}
                                  className="min-h-[28px] px-2.5 rounded-md bg-emerald-500 hover:bg-emerald-400 text-stone-950 font-bold text-[10px] flex items-center gap-1 cursor-pointer whitespace-nowrap"
                                >
                                  <Zap className="w-3 h-3 shrink-0" />
                                  <span>{d.quickActionLabel ?? 'Çöz'}</span>
                                </button>
                              )}
                              {canJump && d.target && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    onClose();
                                    onNavigateGuide!(d.target!);
                                  }}
                                  className="min-h-[28px] px-2.5 rounded-md bg-[#1d2330] hover:bg-amber-500 hover:text-stone-950 border border-white/15 text-amber-200 font-bold text-[10px] flex items-center gap-1 cursor-pointer whitespace-nowrap"
                                >
                                  <span>Git</span>
                                  <ArrowRight className="w-3 h-3 shrink-0" />
                                </button>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Ready Rewards & Pending Unlocks */}
              {readyItems.length > 0 && (
                <div className="rounded-xl p-3 bg-[#151320] border border-violet-500/30 space-y-2">
                  <div className="text-[11px] font-bold text-violet-300 flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5" /> Hazır Ödüller &amp; Sistemler ({readyItems.length})
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {readyItems.map((it) => (
                      <button
                        key={it.id}
                        type="button"
                        onClick={() => handleSelectItem(it)}
                        className="px-2.5 py-1.5 rounded-lg bg-[#0d111a] hover:bg-[#1f1c2e] border border-amber-500/35 text-[11px] font-semibold text-stone-100 flex items-center gap-1.5 cursor-pointer"
                      >
                        <span style={{ color: it.color }}>{it.icon}</span>
                        <span>{it.title}</span>
                        {it.badge && (
                          <span className="font-mono-tabular text-[10px]" style={{ color: it.color }}>
                            {it.badge}
                          </span>
                        )}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Favorites + Recents compact row */}
              {(favItems.length > 0 || recentItems.length > 0) && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                  {favItems.length > 0 && (
                    <div className="rounded-xl p-3 bg-[#0e131e] border border-white/10 space-y-2">
                      <div className="text-[11px] font-bold text-amber-200 flex items-center gap-1.5">
                        <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" /> Favoriler
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {favItems.map((it) => (
                          <button
                            key={it.id}
                            type="button"
                            onClick={() => handleSelectItem(it)}
                            className="px-2.5 py-1 rounded-lg bg-[#161e2e] hover:bg-[#202b40] border border-white/10 text-[11px] text-stone-200 flex items-center gap-1.5 cursor-pointer"
                          >
                            <span style={{ color: it.color }}>{it.icon}</span>
                            <span>{it.title}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {recentItems.length > 0 && (
                    <div className="rounded-xl p-3 bg-[#0e131e] border border-white/10 space-y-2">
                      <div className="text-[11px] font-bold text-sky-300 flex items-center gap-1.5">
                        <Compass className="w-3.5 h-3.5" /> Son Kullanılanlar
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {recentItems.map((it) => (
                          <button
                            key={it.id}
                            type="button"
                            onClick={() => handleSelectItem(it)}
                            className="px-2.5 py-1 rounded-lg bg-[#161e2e] hover:bg-[#202b40] border border-white/10 text-[11px] text-stone-200 flex items-center gap-1.5 cursor-pointer"
                          >
                            <span style={{ color: it.color }}>{it.icon}</span>
                            <span>{it.title}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Collapsible Material Source Farming Guide */}
              <div className="rounded-xl bg-[#0e131e] border border-sky-500/20 overflow-hidden">
                <button
                  type="button"
                  onClick={() => setShowMatGuide((v) => !v)}
                  className="w-full px-3 py-2.5 flex items-center justify-between gap-2 text-left hover:bg-white/5 cursor-pointer"
                >
                  <div className="text-[11px] font-bold text-sky-300 flex items-center gap-1.5">
                    <BookOpen className="w-3.5 h-3.5" />
                    <span>Malzeme Nereden Düşer? (Hızlı Rehber)</span>
                  </div>
                  {showMatGuide ? (
                    <ChevronUp className="w-4 h-4 text-sky-300 shrink-0" />
                  ) : (
                    <ChevronDown className="w-4 h-4 text-stone-400 shrink-0" />
                  )}
                </button>
                {showMatGuide && (
                  <div className="p-3 pt-0 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                    {MATERIAL_SOURCES.map((mat: MaterialSourceInfo) => (
                      <div
                        key={mat.id}
                        className="rounded-lg p-2 bg-[#141b29] border border-white/5 flex flex-col gap-1"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[11px] font-bold truncate" style={{ color: mat.color }}>
                            {mat.name}
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              if (mat.dest === 'arena') onSelect({ hub: 'arena' });
                              else if (mat.dest === 'special') onSelect({ hub: 'special' });
                              else if (mat.dest === 'blacksmith')
                                onSelect({ hub: 'workspace', tab: 'blacksmith' });
                              else if (mat.dest === 'stones')
                                onSelect({ hub: 'workspace', tab: 'stones', subTab: 'runes' });
                              else onSelect({ hub: 'omega', tab: 'contracts' });
                              onClose();
                            }}
                            className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-stone-200 border border-white/10 shrink-0 cursor-pointer"
                          >
                            {mat.actionLabel}
                          </button>
                        </div>
                        <div className="text-[10px] text-stone-300 leading-snug">{mat.bestSources}</div>
                        <div className="text-[9px] text-stone-500 leading-snug">{mat.tip}</div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Clean Category Jump Cards */}
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                {CATEGORIES.filter((c) => c.id !== 'today' && c.id !== 'all').map((c) => {
                  const count = items.filter((i) => i.category === c.id).length;
                  const readyCnt = items.filter((i) => i.category === c.id && i.highlight).length;
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => setCategory(c.id)}
                      className="rounded-xl p-2.5 bg-[#121927] hover:bg-[#1a2438] border border-white/10 hover:border-amber-400/45 text-left transition-colors cursor-pointer flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-stone-100 flex items-center gap-1.5 truncate">
                          <span className="text-amber-300 shrink-0">{c.icon}</span>
                          <span className="truncate">{c.label}</span>
                        </div>
                        <div className="text-[10px] text-stone-400 mt-0.5">{count} sistem</div>
                      </div>
                      {readyCnt > 0 && (
                        <span className="px-1.5 py-0.5 rounded bg-amber-500/20 border border-amber-500/45 text-[9px] font-mono-tabular font-bold text-amber-300 shrink-0">
                          {readyCnt}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Main Grid (shown on category tabs, Tümü, or while searching) */}
          {!isTodayView && (
            <>
              {isAllView && readyItems.length > 0 && (
                <div className="rounded-xl p-3 bg-[#151320] border border-amber-500/30 space-y-2">
                  <div className="text-[11px] font-bold text-amber-300 flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5" /> Hazır Ödüller &amp; Geliştirmeler ({readyItems.length})
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {readyItems.map((it) => (
                      <button
                        key={it.id}
                        type="button"
                        onClick={() => handleSelectItem(it)}
                        className="px-2.5 py-1.5 rounded-lg bg-[#0d111a] hover:bg-[#1f1c2e] border border-amber-500/35 text-[11px] font-semibold text-stone-100 flex items-center gap-1.5 cursor-pointer"
                      >
                        <span style={{ color: it.color }}>{it.icon}</span>
                        <span>{it.title}</span>
                        {it.badge && (
                          <span className="font-mono-tabular text-[10px]" style={{ color: it.color }}>
                            {it.badge}
                          </span>
                        )}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {filtered.length === 0 ? (
                <div className="text-center py-12 text-xs text-stone-500">
                  “{search}” ile eşleşen bir sistem bulunamadı.
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                  {filtered.map(renderCard)}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};
