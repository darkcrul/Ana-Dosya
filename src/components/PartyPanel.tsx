import React, { useState } from 'react';
import { arePanelDataPropsEqual } from '../utils/panelMemo';
import { InfoTogglePanel } from './InfoTogglePanel';
import {
  ArrowDown,
  ArrowUp,
  Bot,
  Coins,
  Hammer,
  Lock,
  Plus,
  Shield,
  Trash2,
  UserPlus,
  Users,
} from 'lucide-react';
import {
  ALL_EQUIP_SLOTS,
  COMPANION_RANK_META,
  MAX_COMPANION_RANK,
} from '../data/deepSystems';
import { FORMATION_META, getBondXpNeeded } from '../data/grandSystems';
import { HERO_CLASSES } from '../data/classes';
import {
  RARITY_META,
  SLOT_LABELS,
  STAT_LABELS,
} from '../data/itemsAndStones';
import {
  HeroClass,
  Item,
  PlayerProgress,
  PrimaryStatKey,
} from '../types/game';
import {
  compareItems,
  computePartyMemberStats,
  getEffectiveAffixValue,
  getEffectiveItemStats,
  getEvolutionTierLabel,
  getPartyDifficultyMult,
  getPartyRecruitCost,
  getPartyRewardMult,
  MAX_LEVEL,
  MAX_PARTY_COMPANIONS,
  MAX_PARTY_TOTAL,
  SKILL_MASTERY_META,
} from '../utils/statsEngine';

interface PartyPanelProps {
  player: PlayerProgress;
  partyHpMap: Record<string, number>;
  onRecruitMember: (heroClass: HeroClass, customName: string) => void;
  onDismissMember: (memberId: string) => void;
  onToggleMemberAuto: (memberId: string) => void;
  onAllocateMemberStat: (memberId: string, stat: PrimaryStatKey, amount: number) => void;
  onUpgradeMemberSkill: (memberId: string, skillId: string) => void;
  onAutoUpgradeMemberSkills: (memberId: string) => void;
  onEquipMemberItem: (memberId: string, item: Item) => void;
  onSellMemberItem: (memberId: string, itemId: string) => void;
  onSalvageMemberItem: (memberId: string, itemId: string) => void;
  onUpgradeMemberRank: (memberId: string, max?: boolean) => void;
  onToggleMemberFormation: (memberId: string) => void;
  bondCharge: number;
  onCastBondUltimate: () => void;
}

const PRIMARY_STATS_INFO: Array<{ key: PrimaryStatKey; label: string }> = [
  { key: 'str', label: 'Güç (STR)' },
  { key: 'int', label: 'Zeka (INT)' },
  { key: 'agi', label: 'Çeviklik (AGI)' },
  { key: 'vit', label: 'Dayanıklılık (VIT)' },
];

export const PartyPanel: React.FC<PartyPanelProps> = React.memo(({
  player,
  partyHpMap,
  onRecruitMember,
  onDismissMember,
  onToggleMemberAuto,
  onAllocateMemberStat,
  onUpgradeMemberSkill,
  onAutoUpgradeMemberSkills,
  onEquipMemberItem,
  onSellMemberItem,
  onSalvageMemberItem,
  onUpgradeMemberRank,
  onToggleMemberFormation,
  bondCharge,
  onCastBondUltimate,
}) => {
  const party = player.party ?? [];
  const partySize = 1 + party.length;
  const diffMult = getPartyDifficultyMult(partySize);
  const rewardMult = getPartyRewardMult(partySize);
  const recruitCost = getPartyRecruitCost(party.length);
  const canRecruit = party.length < MAX_PARTY_COMPANIONS && player.gold >= recruitCost;

  const [newClass, setNewClass] = useState<HeroClass>('warrior');
  const [newName, setNewName] = useState<string>('');
  const [selectedId, setSelectedId] = useState<string | null>(party[0]?.id ?? null);
  const [subTab, setSubTab] = useState<'stats' | 'gear' | 'skills'>('stats');
  const [confirmDismissId, setConfirmDismissId] = useState<string | null>(null);

  const selectedMember = party.find((m) => m.id === selectedId) || party[0] || null;
  const selStats = selectedMember
    ? computePartyMemberStats(selectedMember, player.prestige, player.charPrestige ?? 0)
    : null;

  const handleRecruit = () => {
    if (!canRecruit) return;
    const defaultName = `${HERO_CLASSES[newClass].name} #${party.length + 1}`;
    onRecruitMember(newClass, newName.trim() || defaultName);
    setNewName('');
  };

  return (
    <div className="space-y-4">
      {/* Party Overview & Scaling Summary */}
      <div className="bg-[#11151d] border border-white/10 rounded-lg p-3.5 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <h3 className="font-display text-sm sm:text-base font-bold text-stone-100 flex items-center gap-2">
            <Users className="w-4 h-4 text-amber-400" />
            Grup ({partySize} / {MAX_PARTY_TOTAL})
          </h3>
          <span className="text-[11px] text-stone-400 font-mono-tabular">
            Ortak: Sandık & Taş · Özel: Eşya
          </span>
        </div>

        <div className="grid grid-cols-2 gap-2 text-[11px] font-mono-tabular">
          <div className="bg-[#0d1017] border border-white/5 rounded-md p-2 space-y-0.5">
            <div className="text-rose-400 font-semibold">Zindan Zorluğu</div>
            <div className="text-stone-300">
              Can x{diffMult.hpMult} · Hasar x{diffMult.atkMult}
            </div>
            <div className="text-stone-400">Zırh x{diffMult.armorMult}</div>
          </div>
          <div className="bg-[#0d1017] border border-white/5 rounded-md p-2 space-y-0.5">
            <div className="text-emerald-400 font-semibold">Grup Bonusu</div>
            <div className="text-stone-300">
              EXP +%{rewardMult.expBonusPct} · Altın +%{rewardMult.goldBonusPct}
            </div>
            <div className="text-sky-300">Eşya Düşürme +%{rewardMult.dropBonusPct}</div>
          </div>
        </div>

        <InfoTogglePanel topicId="party" />

        {/* Party Class Synergy Banner */}
        {(() => {
          const classes = new Set<HeroClass>([player.heroClass, ...party.map((m) => m.heroClass)]);
          const count = classes.size;
          const active = count >= 2;
          return (
            <div
              className={`rounded-md border px-2.5 py-2 text-[11px] flex flex-wrap items-center justify-between gap-1 ${
                count >= 3
                  ? 'bg-fuchsia-950/30 border-fuchsia-500/45 text-fuchsia-200'
                  : count === 2
                  ? 'bg-sky-950/30 border-sky-500/40 text-sky-200'
                  : 'bg-[#0d1017] border-white/5 text-stone-400'
              }`}
            >
              <span className="font-semibold">
                Sınıf Sinerjisi ({count}/3 Farklı Sınıf):{' '}
                {count >= 3 ? 'Tam Sinerji' : count === 2 ? 'İkili Sinerji' : 'Farklı sınıf ekle'}
              </span>
              <span className="font-mono-tabular">
                {active
                  ? count >= 3
                    ? '+%18 Hasar · +%20 EXP · +%12 Altın · +%10 Eşya'
                    : '+%8 Hasar · +%10 EXP · +%5 Altın'
                  : '2 sınıf: +%8 Hasar/+%10 EXP · 3 sınıf: +%18/+%20'}
              </span>
            </div>
          );
        })()}

        {/* Party Bond Level & Ultimate Bar */}
        {party.length > 0 && (() => {
          const bondLv = player.partyBondLevel ?? 1;
          const bondXp = player.partyBondXp ?? 0;
          const bondNeed = getBondXpNeeded(bondLv);
          const ready = bondCharge >= 100;
          return (
            <div className="bg-[#0d1017] border border-amber-500/30 rounded-md p-2.5 flex flex-wrap items-center justify-between gap-2 text-[11px]">
              <div className="space-y-1 flex-1 min-w-[160px]">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-amber-300">
                    Grup Bağı Sv.{bondLv} ({bondXp}/{bondNeed} XP)
                  </span>
                  <span className="font-mono-tabular text-sky-300">
                    Ultimate: %{Math.round(bondCharge)}
                  </span>
                </div>
                <div className="w-full h-1.5 bg-stone-800 rounded-full overflow-hidden">
                  <div
                    className={`h-full transition-[width] duration-150 ${ready ? 'bg-amber-400' : 'bg-sky-500'}`}
                    style={{ width: `${Math.min(100, bondCharge)}%` }}
                  />
                </div>
              </div>
              <button
                onClick={onCastBondUltimate}
                disabled={!ready}
                className="min-h-[34px] px-3 rounded bg-amber-500 hover:bg-amber-400 disabled:bg-[#1e2433] disabled:text-stone-500 text-stone-950 font-bold text-[11px] shrink-0 cursor-pointer"
              >
                Birleşme Saldırısı!
              </button>
            </div>
          );
        })()}
      </div>

      {/* Recruit New Companion Card */}
      {party.length < MAX_PARTY_COMPANIONS ? (
        <div className="bg-[#11151d] border border-amber-500/30 rounded-lg p-3.5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="text-xs font-semibold text-amber-300 flex items-center gap-1.5">
              <UserPlus className="w-4 h-4" />
              Yeni Grup Üyesi Oluştur (Sv.1 Boş Karakter)
            </div>
            <span className="text-xs font-mono-tabular text-amber-400">
              {recruitCost.toLocaleString('tr-TR')} Altın
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
            {(['warrior', 'mage', 'ninja', 'paladin', 'necromancer', 'archer'] as HeroClass[]).map((clsKey) => (
              <button
                key={clsKey}
                onClick={() => setNewClass(clsKey)}
                className={`min-h-[38px] px-2 rounded-md border text-xs font-semibold transition-colors cursor-pointer truncate ${
                  newClass === clsKey
                    ? 'bg-amber-600/20 border-amber-500 text-amber-300'
                    : 'bg-[#171c27] border-white/10 text-stone-300 hover:bg-[#1e2534]'
                }`}
              >
                {HERO_CLASSES[clsKey].name}
              </button>
            ))}
          </div>

          <div className="flex gap-2">
            <input
              type="text"
              value={newName}
              onChange={(e) => setNewName(e.target.value.slice(0, 18))}
              placeholder={`İsim (varsayılan: ${HERO_CLASSES[newClass].name} #${party.length + 1})`}
              className="flex-1 min-w-0 min-h-[40px] px-3 rounded-md bg-[#0d1017] border border-white/10 text-xs text-stone-100 placeholder:text-stone-500 focus:outline-none focus:border-amber-500"
            />
            <button
              onClick={handleRecruit}
              disabled={!canRecruit}
              className="min-h-[40px] px-3.5 rounded-md bg-amber-600 hover:bg-amber-500 disabled:bg-[#1e2433] disabled:text-stone-500 text-stone-950 font-semibold text-xs shrink-0 transition-colors cursor-pointer"
            >
              Gruba Kat
            </button>
          </div>
          {!canRecruit && player.gold < recruitCost && (
            <div className="text-[11px] text-rose-400">
              Yetersiz altın. Kendi sınıfının eşyalarını, statülerini ve yeteneklerini otomatik geliştiren yeni bir yoldaş için {(recruitCost - player.gold).toLocaleString('tr-TR')} altın daha gerekli.
            </div>
          )}
        </div>
      ) : (
        <div className="bg-[#11151d] border border-amber-500/30 rounded-lg p-3 text-xs text-amber-300 text-center">
          Maksimum grup kapasitesine (10/10) ulaşıldı.
        </div>
      )}

      {/* Companion Roster Selector */}
      {party.length > 0 && (
        <div className="space-y-3">
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {party.map((m) => {
              const mStats = computePartyMemberStats(m, player.prestige, player.charPrestige ?? 0);
              const curHp = Math.max(0, Math.round(partyHpMap[m.id] ?? mStats.maxHp));
              const hpPct = Math.min(100, Math.round((curHp / Math.max(1, mStats.maxHp)) * 100));
              const isSel = selectedMember?.id === m.id;
              return (
                <button
                  key={m.id}
                  onClick={() => {
                    setSelectedId(m.id);
                    setConfirmDismissId(null);
                  }}
                  className={`text-left rounded-lg border p-2.5 transition-colors cursor-pointer ${
                    isSel
                      ? 'bg-[#1a202e] border-amber-500'
                      : 'bg-[#11151d] border-white/10 hover:bg-[#171c27]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-xs font-semibold text-stone-100 truncate">{m.name}</span>
                    {m.autoManage && <Bot className="w-3.5 h-3.5 text-emerald-400 shrink-0" />}
                  </div>
                  <div className="text-[10px] text-stone-400 font-mono-tabular mt-0.5 flex items-center justify-between gap-1">
                    <span>
                      {HERO_CLASSES[m.heroClass].name} · Sv.{m.level}
                    </span>
                    <span
                      className="font-semibold"
                      style={{ color: COMPANION_RANK_META[m.rank ?? 0].color }}
                    >
                      {COMPANION_RANK_META[m.rank ?? 0].label}
                    </span>
                  </div>
                  <div className="w-full h-1.5 bg-stone-800 rounded-full overflow-hidden mt-1.5">
                    <div
                      className={`h-full transition-[width] duration-150 ${
                        curHp <= 0 ? 'bg-stone-600' : 'bg-emerald-500'
                      }`}
                      style={{ width: `${hpPct}%` }}
                    />
                  </div>
                </button>
              );
            })}
          </div>

          {/* Selected Member Inspector */}
          {selectedMember && selStats && (
            <div className="bg-[#11151d] border border-amber-500/35 rounded-lg p-3.5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-white/10">
                <div className="flex items-center gap-2.5 min-w-0">
                  <img
                    src={HERO_CLASSES[selectedMember.heroClass].portrait}
                    alt={selectedMember.name}
                    referrerPolicy="no-referrer"
                    className="w-10 h-10 rounded-md object-cover border border-amber-500/40 shrink-0"
                  />
                  <div className="min-w-0">
                    <div className="text-sm font-bold text-stone-100 truncate flex items-center gap-1.5">
                      <span className="truncate">
                        {selectedMember.name} · Sv.{selectedMember.level}/{MAX_LEVEL}
                      </span>
                      <span
                        className="text-[10px] px-1.5 py-0.5 rounded bg-black/30 border border-white/10 font-semibold shrink-0"
                        style={{ color: COMPANION_RANK_META[selectedMember.rank ?? 0].color }}
                      >
                        {COMPANION_RANK_META[selectedMember.rank ?? 0].label}
                      </span>
                    </div>
                    <div className="text-[11px] text-stone-400 font-mono-tabular">
                      {HERO_CLASSES[selectedMember.heroClass].name} · Saldırı {selStats.attackPower} · Can {selStats.maxHp}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    onClick={() => onToggleMemberAuto(selectedMember.id)}
                    title="Otomatik olarak eşya takar, statü ve yetenek puanlarını dağıtır"
                    className={`min-h-[34px] px-2.5 rounded-md border text-[11px] font-semibold flex items-center gap-1 cursor-pointer ${
                      selectedMember.autoManage
                        ? 'bg-emerald-600/20 border-emerald-500/50 text-emerald-300'
                        : 'bg-[#171c27] border-white/10 text-stone-400 hover:text-stone-200'
                    }`}
                  >
                    <Bot className="w-3.5 h-3.5" />
                    {selectedMember.autoManage ? 'Oto Gelişim: Açık' : 'Manuel Mod'}
                  </button>

                  {confirmDismissId === selectedMember.id ? (
                    <button
                      onClick={() => {
                        onDismissMember(selectedMember.id);
                        setConfirmDismissId(null);
                      }}
                      className="min-h-[34px] px-2.5 rounded-md bg-rose-600 hover:bg-rose-500 text-white text-[11px] font-semibold cursor-pointer"
                    >
                      Emin misin?
                    </button>
                  ) : (
                    <button
                      onClick={() => setConfirmDismissId(selectedMember.id)}
                      title="Gruptan Çıkar"
                      className="min-h-[34px] px-2 rounded-md bg-[#171c27] hover:bg-rose-950/70 border border-white/10 text-rose-400 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>

              {/* Member Sub-Tabs */}
              <div className="grid grid-cols-3 gap-1 p-1 bg-[#0d1017] rounded-md border border-white/10">
                <button
                  onClick={() => setSubTab('stats')}
                  className={`min-h-[38px] rounded text-xs font-semibold cursor-pointer ${
                    subTab === 'stats' ? 'bg-amber-600 text-stone-950' : 'text-stone-300'
                  }`}
                >
                  Statü{selectedMember.statPoints > 0 ? ` (${selectedMember.statPoints})` : ''}
                </button>
                <button
                  onClick={() => setSubTab('gear')}
                  className={`min-h-[38px] rounded text-xs font-semibold cursor-pointer ${
                    subTab === 'gear' ? 'bg-amber-600 text-stone-950' : 'text-stone-300'
                  }`}
                >
                  Ekipman ({selectedMember.inventory.length})
                </button>
                <button
                  onClick={() => setSubTab('skills')}
                  className={`min-h-[38px] rounded text-xs font-semibold cursor-pointer ${
                    subTab === 'skills' ? 'bg-amber-600 text-stone-950' : 'text-stone-300'
                  }`}
                >
                  Yetenek{selectedMember.skillPoints > 0 ? ` (${selectedMember.skillPoints})` : ''}
                </button>
              </div>

              {/* Member Stats */}
              {subTab === 'stats' && (
                <div className="space-y-2.5">
                  {(() => {
                    const rank = Math.min(MAX_COMPANION_RANK, Math.max(0, selectedMember.rank ?? 0));
                    const curMeta = COMPANION_RANK_META[rank];
                    const nextMeta = rank < MAX_COMPANION_RANK ? COMPANION_RANK_META[rank + 1] : null;
                    const canRankUp =
                      nextMeta !== null &&
                      player.gold >= nextMeta.costGold &&
                      player.materials.enchantPowder >= nextMeta.costPowder;
                    return (
                      <div className="bg-[#0d1017] border border-white/10 rounded-md p-2.5 flex flex-wrap items-center justify-between gap-2 text-[11px]">
                        <div className="space-y-0.5">
                          <div className="font-semibold" style={{ color: curMeta.color }}>
                            Rütbe: {curMeta.label} (x{curMeta.statMult.toFixed(2)} Yoldaş Gücü)
                          </div>
                          <div className="text-stone-400 font-mono-tabular">
                            Liderlik Aurası: +%{curMeta.auraDmgPct} Hasar · +%{curMeta.auraExpPct} EXP
                          </div>
                        </div>
                        {nextMeta ? (
                          <div className="flex items-center gap-1.5">
                            <button
                              onClick={() => onUpgradeMemberRank(selectedMember.id)}
                              disabled={!canRankUp}
                              className="min-h-[34px] px-2.5 rounded bg-amber-600/25 hover:bg-amber-600/40 disabled:bg-[#1e2433] disabled:text-stone-500 border border-amber-500/40 text-amber-200 font-bold text-[11px] cursor-pointer"
                            >
                              {nextMeta.label} ({nextMeta.costGold.toLocaleString('tr-TR')}A · {nextMeta.costPowder} Toz)
                            </button>
                            <button
                              onClick={() => onUpgradeMemberRank(selectedMember.id, true)}
                              disabled={!canRankUp}
                              title="Rütbeyi kaynak yettiği son seviyeye yükselt"
                              className="min-h-[34px] px-2.5 rounded bg-amber-600 hover:bg-amber-500 disabled:bg-[#1e2433] disabled:text-stone-500 text-stone-950 font-bold text-[11px] cursor-pointer"
                            >
                              MAKS
                            </button>
                          </div>
                        ) : (
                          <span className="text-amber-400 font-semibold">Maks. Rütbe</span>
                        )}
                      </div>
                    );
                  })()}

                  {/* Formation Toggle */}
                  {(() => {
                    const form = selectedMember.formation ?? 'front';
                    const fMeta = FORMATION_META[form];
                    return (
                      <div className="bg-[#0d1017] border border-white/10 rounded-md p-2.5 flex items-center justify-between gap-2 text-[11px]">
                        <div>
                          <div className="font-semibold text-sky-300">Formasyon: {fMeta.label}</div>
                          <div className="text-stone-400">{fMeta.desc}</div>
                        </div>
                        <button
                          onClick={() => onToggleMemberFormation(selectedMember.id)}
                          className="min-h-[32px] px-2.5 rounded bg-[#1d2330] hover:bg-[#2a3345] border border-white/10 text-stone-100 font-semibold cursor-pointer shrink-0"
                        >
                          {form === 'front' ? 'Arka Hata Al' : 'Ön Hata Al'}
                        </button>
                      </div>
                    );
                  })()}

                  <div className="flex items-center justify-between text-xs font-mono-tabular">
                    <span className="text-stone-400">
                      EXP: {selectedMember.exp.toLocaleString('tr-TR')} /{' '}
                      {selectedMember.expToNext.toLocaleString('tr-TR')}
                    </span>
                    <span className="text-amber-400 font-semibold">
                      Puan: {selectedMember.statPoints}
                    </span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {PRIMARY_STATS_INFO.map((stInfo) => (
                      <div
                        key={stInfo.key}
                        className="bg-[#0d1017] border border-white/5 rounded-md p-2.5 flex items-center justify-between gap-2"
                      >
                        <div className="text-xs font-semibold text-stone-200">
                          {stInfo.label}{' '}
                          <span className="font-mono-tabular text-amber-400">
                            {selStats[stInfo.key]}
                          </span>
                        </div>
                        <div className="flex items-center gap-1">
                          <button
                            onClick={() => onAllocateMemberStat(selectedMember.id, stInfo.key, 1)}
                            disabled={selectedMember.statPoints < 1}
                            className="min-w-[32px] min-h-[34px] rounded bg-amber-600/20 hover:bg-amber-600/35 disabled:opacity-30 text-amber-300 text-xs font-mono-tabular cursor-pointer"
                          >
                            +1
                          </button>
                          <button
                            onClick={() => onAllocateMemberStat(selectedMember.id, stInfo.key, 5)}
                            disabled={selectedMember.statPoints < 5}
                            className="min-w-[32px] min-h-[34px] rounded bg-[#1d2330] hover:bg-[#283142] disabled:opacity-30 text-stone-200 text-xs font-mono-tabular cursor-pointer"
                          >
                            +5
                          </button>
                          <button
                            onClick={() => onAllocateMemberStat(selectedMember.id, stInfo.key, selectedMember.statPoints)}
                            disabled={selectedMember.statPoints < 1}
                            className="min-w-[42px] min-h-[34px] px-1.5 rounded bg-amber-600 hover:bg-amber-500 disabled:opacity-30 text-stone-950 text-[10px] font-bold cursor-pointer"
                          >
                            MAKS
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                  <div className="grid grid-cols-3 gap-2 text-[11px] font-mono-tabular text-stone-300 bg-[#0d1017] border border-white/5 rounded-md p-2">
                    <span>Saldırı: {selStats.attackPower}</span>
                    <span>Yetenek: {selStats.skillPower}</span>
                    <span>Zırh: {selStats.armor}</span>
                    <span>Kritik: %{selStats.critChance}</span>
                    <span>Hız: {selStats.attackSpeed}/sn</span>
                    <span>Can Çal: %{selStats.lifestealPct}</span>
                  </div>
                </div>
              )}

              {/* Member Equipment & Bag */}
              {subTab === 'gear' && (
                <div className="space-y-3">
                  <div className="grid grid-cols-2 gap-2">
                    {ALL_EQUIP_SLOTS.map((slot) => {
                      const eq = selectedMember.equipment[slot];
                      if (!eq) {
                        return (
                          <div
                            key={slot}
                            className="bg-[#0d1017] border border-dashed border-white/10 rounded-md p-2 text-[11px] text-stone-500 flex justify-between"
                          >
                            <span>{SLOT_LABELS[slot]}</span>
                            <span>Boş</span>
                          </div>
                        );
                      }
                      const eff = getEffectiveItemStats(eq);
                      const evoLabel = getEvolutionTierLabel(eq.evolutionTier);
                      return (
                        <div
                          key={slot}
                          className={`rounded-md border p-2 text-[11px] ${RARITY_META[eq.rarity].border} ${RARITY_META[eq.rarity].bg}`}
                        >
                          <div
                            className="font-semibold truncate"
                            style={{ color: RARITY_META[eq.rarity].color }}
                          >
                            {evoLabel ? `${evoLabel} ` : ''}
                            {eq.name} {eq.upgradeLevel > 0 ? `+${eq.upgradeLevel}` : ''}
                          </div>
                          <div className="text-stone-400 font-mono-tabular">
                            Sv.{eq.itemLevel}
                            {eff.attack > 0 ? ` · +${eff.attack} Sal.` : ''}
                            {eff.armor > 0 ? ` · +${eff.armor} Zırh` : ''}
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  <div className="space-y-1.5 xl:max-h-[240px] xl:overflow-y-auto xl:pr-1">
                    {selectedMember.inventory.length === 0 ? (
                      <div className="text-[11px] text-stone-500 text-center py-4 bg-[#0d1017] rounded-md border border-white/5">
                        Bu karaktere özel düşen eşyalar burada birikir.
                      </div>
                    ) : (
                      selectedMember.inventory.map((it) => {
                        const cmp = compareItems(it, selectedMember.equipment[it.slot]);
                        const locked = it.itemLevel > selectedMember.level;
                        return (
                          <div
                            key={it.id}
                            className={`rounded-md border p-2 flex items-center justify-between gap-2 text-[11px] ${RARITY_META[it.rarity].border} bg-[#0d1017]`}
                          >
                            <div className="min-w-0">
                              <div
                                className="font-semibold truncate flex items-center gap-1"
                                style={{ color: RARITY_META[it.rarity].color }}
                              >
                                <span className="truncate">
                                  {getEvolutionTierLabel(it.evolutionTier) ? `${getEvolutionTierLabel(it.evolutionTier)} ` : ''}
                                  {it.name} {it.upgradeLevel > 0 ? `+${it.upgradeLevel}` : ''}
                                </span>
                                {locked ? (
                                  <span className="text-rose-400 flex items-center shrink-0">
                                    <Lock className="w-2.5 h-2.5" /> Sv.{it.itemLevel}
                                  </span>
                                ) : cmp.netScoreDiff > 0 ? (
                                  <span className="text-emerald-400 flex items-center shrink-0">
                                    <ArrowUp className="w-3 h-3" />+{cmp.netScoreDiff}
                                  </span>
                                ) : cmp.netScoreDiff < 0 ? (
                                  <span className="text-rose-400 flex items-center shrink-0">
                                    <ArrowDown className="w-3 h-3" />{cmp.netScoreDiff}
                                  </span>
                                ) : null}
                              </div>
                              <div className="text-stone-400 font-mono-tabular truncate">
                                {SLOT_LABELS[it.slot]} ·{' '}
                                {it.affixes
                                  .slice(0, 2)
                                  .map((a) => `+${getEffectiveAffixValue(a, it)}${STAT_LABELS[a.stat].suffix} ${STAT_LABELS[a.stat].label}`)
                                  .join(', ')}
                              </div>
                            </div>
                            <div className="flex items-center gap-1 shrink-0">
                              <button
                                onClick={() => onEquipMemberItem(selectedMember.id, it)}
                                disabled={locked}
                                className="min-h-[30px] px-2 rounded bg-amber-600 hover:bg-amber-500 disabled:bg-[#1e2433] disabled:text-stone-500 text-stone-950 font-semibold flex items-center gap-0.5 cursor-pointer"
                              >
                                <Shield className="w-3 h-3" /> Giy
                              </button>
                              <button
                                onClick={() => onSellMemberItem(selectedMember.id, it.id)}
                                title="Sat (Ortak Altına Eklenir)"
                                className="min-h-[30px] px-1.5 rounded bg-[#1d2330] text-amber-300 cursor-pointer"
                              >
                                <Coins className="w-3 h-3" />
                              </button>
                              <button
                                onClick={() => onSalvageMemberItem(selectedMember.id, it.id)}
                                title="Parçala (Ortak Malzemeye Eklenir)"
                                className="min-h-[30px] px-1.5 rounded bg-[#1d2330] text-sky-300 cursor-pointer"
                              >
                                <Hammer className="w-3 h-3" />
                              </button>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              )}

              {/* Member Skills */}
              {subTab === 'skills' && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-mono-tabular text-amber-400">
                      Yetenek Puanı: {selectedMember.skillPoints}
                    </span>
                    {selectedMember.skillPoints > 0 && (
                      <button
                        onClick={() => onAutoUpgradeMemberSkills(selectedMember.id)}
                        className="min-h-[30px] px-2.5 rounded bg-amber-600 hover:bg-amber-500 text-stone-950 text-[11px] font-bold cursor-pointer"
                      >
                        Tek Tık Dağıt (MAKS)
                      </button>
                    )}
                  </div>
                  <div className="space-y-1.5 xl:max-h-[260px] xl:overflow-y-auto xl:pr-1">
                    {HERO_CLASSES[selectedMember.heroClass].skills.map((sk) => {
                      const rank = selectedMember.skillRanks[sk.id] || 0;
                      const mLv = Math.min(
                        3,
                        Math.max(0, (selectedMember.skillMastery ?? {})[sk.id] || 0)
                      ) as 0 | 1 | 2 | 3;
                      const mMeta = SKILL_MASTERY_META[mLv];
                      const isBaseMaxed = rank >= sk.maxRank;
                      const reqMet =
                        selectedMember.level >= sk.requiredLevel &&
                        (!sk.requiredSkillId || (selectedMember.skillRanks[sk.requiredSkillId] || 0) >= 1);
                      const cost = isBaseMaxed ? mMeta.costToNext : 1;
                      const canUpg =
                        isBaseMaxed
                          ? mLv < 3 && selectedMember.skillPoints >= cost
                          : reqMet && selectedMember.skillPoints >= 1;

                      return (
                        <div
                          key={sk.id}
                          className="bg-[#0d1017] border border-white/10 rounded-md p-2.5 flex items-center justify-between gap-2 text-xs"
                        >
                          <div className="min-w-0">
                            <div className="font-semibold text-stone-100 flex items-center gap-1.5">
                              <span className="truncate">{sk.name}</span>
                              {mLv > 0 && (
                                <span
                                  className="text-[10px] font-mono-tabular font-bold"
                                  style={{ color: mMeta.color }}
                                >
                                  {mMeta.code}
                                </span>
                              )}
                            </div>
                            <div className="text-[10px] text-stone-400 font-mono-tabular">
                              Seviye {rank}/{sk.maxRank} · {sk.type === 'active' ? 'Aktif' : 'Pasif'} · Sv.{sk.requiredLevel}+
                            </div>
                          </div>
                          <button
                            onClick={() => onUpgradeMemberSkill(selectedMember.id, sk.id)}
                            disabled={!canUpg}
                            className="min-h-[34px] px-2.5 rounded bg-amber-600/20 hover:bg-amber-600/35 disabled:opacity-35 text-amber-300 text-[11px] font-mono-tabular font-semibold flex items-center gap-1 shrink-0 cursor-pointer"
                          >
                            <Plus className="w-3 h-3" />
                            {isBaseMaxed ? (mLv >= 3 ? 'MAKS' : `${cost} P`) : '1 P'}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}, arePanelDataPropsEqual);
