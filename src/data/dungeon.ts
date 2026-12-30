import {
  CustomDifficultyConfig,
  DifficultyMode,
  EliteAffix,
  EnemyEntity,
  SpecialDungeonMode,
} from '../types/game';
import {
  DIFFICULTY_META,
  getPartyDifficultyMult,
  getPrestigeDifficultyTier,
  resolveDifficultyMeta,
} from '../utils/statsEngine';

export interface DungeonZone {
  minFloor: number;
  maxFloor: number;
  name: string;
  subtitle: string;
  tintColor: string;
  mobPool: Array<{
    name: string;
    kind: EnemyEntity['kind'];
    color: string;
    hpMult: number;
    atkMult: number;
  }>;
  boss: {
    name: string;
    title: string;
    color: string;
  };
}

export const DUNGEON_ZONES: DungeonZone[] = [
  {
    minFloor: 1,
    maxFloor: 10,
    name: 'Kadim Taş Mahzen',
    subtitle: 'Yosunlu koridorlar ve ilk nöbetçiler',
    tintColor: '#64748b',
    mobPool: [
      { name: 'Çürümüş İskelet', kind: 'skeleton', color: '#cbd5e1', hpMult: 0.95, atkMult: 0.9 },
      { name: 'Mahzen Goblini', kind: 'goblin', color: '#4ade80', hpMult: 0.85, atkMult: 1.0 },
      { name: 'Demir Kalkanlı İskelet', kind: 'skeleton', color: '#94a3b8', hpMult: 1.15, atkMult: 0.95 },
    ],
    boss: { name: 'Kral Ragnor', title: 'Mahzen Gardiyanı', color: '#f59e0b' },
  },
  {
    minFloor: 11,
    maxFloor: 20,
    name: 'Kemik Katakombu',
    subtitle: 'Fısıldayan mezar taşları ve lanetli savaşçılar',
    tintColor: '#94a3b8',
    mobPool: [
      { name: 'Gölge Hortlağı', kind: 'wraith', color: '#818cf8', hpMult: 0.95, atkMult: 1.15 },
      { name: 'Ork Akıncısı', kind: 'orc', color: '#22c55e', hpMult: 1.2, atkMult: 1.0 },
      { name: 'Lanetli Okçu', kind: 'skeleton', color: '#a5b4fc', hpMult: 0.9, atkMult: 1.2 },
    ],
    boss: { name: 'Vezir Morgrim', title: 'Kemik Büyücüsü', color: '#818cf8' },
  },
  {
    minFloor: 21,
    maxFloor: 30,
    name: 'Zehirli Sarnıçlar',
    subtitle: 'Asitli sular ve mutasyona uğramış yaratıklar',
    tintColor: '#22c55e',
    mobPool: [
      { name: 'Zehirli Goblin', kind: 'goblin', color: '#84cc16', hpMult: 1.0, atkMult: 1.1 },
      { name: 'Bataklık Orku', kind: 'orc', color: '#16a34a', hpMult: 1.25, atkMult: 1.05 },
      { name: 'Çamur Golemi', kind: 'golem', color: '#65a30d', hpMult: 1.45, atkMult: 0.9 },
    ],
    boss: { name: 'Kraliçe Vexia', title: 'Zehir Dokuyucu', color: '#4ade80' },
  },
  {
    minFloor: 31,
    maxFloor: 40,
    name: 'Lanetli Kütüphane',
    subtitle: 'Yasaklı parşömenler ve yaşayan zırhlar',
    tintColor: '#6366f1',
    mobPool: [
      { name: 'Kitap Hortlağı', kind: 'wraith', color: '#a78bfa', hpMult: 1.0, atkMult: 1.2 },
      { name: 'Runik Taş Golem', kind: 'golem', color: '#60a5fa', hpMult: 1.4, atkMult: 0.95 },
      { name: 'Büyülü Muhafız', kind: 'skeleton', color: '#c084fc', hpMult: 1.15, atkMult: 1.15 },
    ],
    boss: { name: 'Başarşivci Zephyr', title: 'Lanetli Bilge', color: '#a78bfa' },
  },
  {
    minFloor: 41,
    maxFloor: 50,
    name: 'Kızıl Demirhane',
    subtitle: 'Erimiş lav nehirleri ve ateş iblisleri',
    tintColor: '#ef4444',
    mobPool: [
      { name: 'Magma Golemi', kind: 'golem', color: '#f97316', hpMult: 1.45, atkMult: 1.05 },
      { name: 'Alev İblisi', kind: 'demon', color: '#ef4444', hpMult: 1.15, atkMult: 1.25 },
      { name: 'Kızıl Ork Savaşçısı', kind: 'orc', color: '#dc2626', hpMult: 1.3, atkMult: 1.1 },
    ],
    boss: { name: 'Demirci Vulkar', title: 'Lav Çekici Lordu', color: '#f97316' },
  },
  {
    minFloor: 51,
    maxFloor: 60,
    name: 'Buzul Mağarası',
    subtitle: 'Donmuş kristaller ve ebedi ayaz',
    tintColor: '#38bdf8',
    mobPool: [
      { name: 'Buz Golemi', kind: 'golem', color: '#38bdf8', hpMult: 1.5, atkMult: 1.0 },
      { name: 'Ayaz Tayfı', kind: 'wraith', color: '#7dd3fc', hpMult: 1.05, atkMult: 1.25 },
      { name: 'Kuzey Ejder Yavrusu', kind: 'dragon', color: '#0284c7', hpMult: 1.25, atkMult: 1.2 },
    ],
    boss: { name: 'Buz Lordu Kael', title: 'Kışın Kalbi', color: '#38bdf8' },
  },
  {
    minFloor: 61,
    maxFloor: 70,
    name: 'Gölge Tapınağı',
    subtitle: 'Karanlık ritüeller ve hiçlik suikastçıları',
    tintColor: '#a855f7',
    mobPool: [
      { name: 'Gölge Şövalyesi', kind: 'skeleton', color: '#9333ea', hpMult: 1.25, atkMult: 1.2 },
      { name: 'Karanlık İblis', kind: 'demon', color: '#c026d3', hpMult: 1.2, atkMult: 1.3 },
      { name: 'Gece Hortlağı', kind: 'wraith', color: '#7e22ce', hpMult: 1.05, atkMult: 1.35 },
    ],
    boss: { name: 'Rahip Noctis', title: 'Gölge Tarikatı Lideri', color: '#c084fc' },
  },
  {
    minFloor: 71,
    maxFloor: 80,
    name: 'Cehennem Geçidi',
    subtitle: 'Kükürt dumanları ve kaos muhafızları',
    tintColor: '#dc2626',
    mobPool: [
      { name: 'Boynuzlu Cehennem İblisi', kind: 'demon', color: '#b91c1c', hpMult: 1.3, atkMult: 1.3 },
      { name: 'Obsidyen Golem', kind: 'golem', color: '#78716c', hpMult: 1.6, atkMult: 1.05 },
      { name: 'Ateş Ejderi', kind: 'dragon', color: '#ea580c', hpMult: 1.4, atkMult: 1.25 },
    ],
    boss: { name: 'General Azazel', title: 'Kaos Komutanı', color: '#ef4444' },
  },
  {
    minFloor: 81,
    maxFloor: 90,
    name: 'Ejderha Yuvası',
    subtitle: 'Kadim pullar ve gökleri yaran nefes',
    tintColor: '#eab308',
    mobPool: [
      { name: 'Altın Pullu Ejder', kind: 'dragon', color: '#eab308', hpMult: 1.45, atkMult: 1.25 },
      { name: 'Kadim Ejder Muhafızı', kind: 'orc', color: '#d97706', hpMult: 1.4, atkMult: 1.2 },
      { name: 'Kül İblisi', kind: 'demon', color: '#f59e0b', hpMult: 1.25, atkMult: 1.35 },
    ],
    boss: { name: 'Ignis Wyrm', title: 'Kadim Alev Ejderhası', color: '#fbbf24' },
  },
  {
    minFloor: 91,
    maxFloor: 100,
    name: 'Hiçlik Tahtı',
    subtitle: 'Son sınav — Gerçekliğin büküldüğü zirve',
    tintColor: '#f59e0b',
    mobPool: [
      { name: 'Hiçlik Ejderi', kind: 'dragon', color: '#a855f7', hpMult: 1.5, atkMult: 1.3 },
      { name: 'Kıyamet İblisi', kind: 'demon', color: '#f43f5e', hpMult: 1.4, atkMult: 1.35 },
      { name: 'Taht Muhafızı', kind: 'golem', color: '#f59e0b', hpMult: 1.7, atkMult: 1.15 },
    ],
    boss: { name: 'İmparator Malakor', title: '100. Katın Hiçlik Hükümdarı', color: '#fbbf24' },
  },
];

export function getZoneForFloor(floor: number): DungeonZone {
  const clamped = Math.max(1, Math.min(100, floor));
  return (
    DUNGEON_ZONES.find((z) => clamped >= z.minFloor && clamped <= z.maxFloor) ||
    DUNGEON_ZONES[0]
  );
}

export function isBossFloor(floor: number): boolean {
  return floor > 0 && floor % 10 === 0;
}

export function getDifficultyLabel(prestige: number): string {
  if (prestige === 0) return 'Normal Zindan';
  if (prestige === 1) return 'Kabus Modu I';
  if (prestige === 2) return 'Kabus Modu II';
  if (prestige === 3) return 'Cehennem Modu I';
  if (prestige === 4) return 'Cehennem Modu II';
  return `Hiçlik Zorluğu ${prestige - 4}`;
}

export function createEnemyForFloor(
  floor: number,
  prestige: number,
  partySize = 1,
  difficulty: DifficultyMode = 'torment',
  charPrestige = 0,
  customDifficulty?: CustomDifficultyConfig
): EnemyEntity {
  const zone = getZoneForFloor(floor);
  const bossRoom = isBossFloor(floor);

  // Prestige difficulty scaling matched with Hero Prestige bonuses
  const prestigeHpScale = Math.pow(1.95, prestige);
  const prestigeAtkScale = Math.pow(1.6, prestige);
  const prestigeArmScale = Math.pow(1.35, prestige);

  // Starting difficulty + every-10-prestige milestone tier + party scaling
  const diffMeta = resolveDifficultyMeta(difficulty, customDifficulty);
  const pTier = getPrestigeDifficultyTier(prestige, charPrestige);
  const partyMult = getPartyDifficultyMult(partySize);
  const atkSpdMult = Math.max(0.05, diffMeta.enemyAtkSpeedMult || 1);
  const bossPow = Math.max(0.01, diffMeta.bossPowerMult || 1);

  // Smooth early start (1-10), steady challenge ramp (20-100) requiring upgrades, stones & farming
  const baseHp = Math.max(
    1,
    Math.round(
      (68 + floor * 28 + Math.pow(floor, 1.9) * 4.2) *
        prestigeHpScale *
        partyMult.hpMult *
        diffMeta.hpMult *
        pTier.hpMult
    )
  );
  const baseAtk = Math.max(
    0,
    Math.round(
      (7 + floor * 2.3 + Math.pow(floor, 1.64) * 0.7) *
        prestigeAtkScale *
        partyMult.atkMult *
        diffMeta.atkMult *
        pTier.atkMult
    )
  );
  const baseArmor = Math.max(
    0,
    Math.round(
      (2 + floor * 1.25 + Math.pow(floor, 1.24) * 0.3) *
        prestigeArmScale *
        partyMult.armorMult *
        diffMeta.armorMult *
        pTier.armorMult
    )
  );

  if (bossRoom) {
    const bossHpMult = (2.9 + floor * 0.012) * bossPow;
    const bossCd = Number(Math.max(0.18, 1.35 / atkSpdMult).toFixed(2));
    return {
      id: `boss-${floor}-${Date.now()}-${Math.random()}`,
      name: zone.boss.name,
      title: zone.boss.title,
      isBoss: true,
      floor,
      hp: Math.max(1, Math.round(baseHp * bossHpMult)),
      maxHp: Math.max(1, Math.round(baseHp * bossHpMult)),
      attack: Math.max(0, Math.round(baseAtk * 1.65 * bossPow)),
      armor: Math.max(0, Math.round(baseArmor * 1.32 * bossPow)),
      attackCooldown: bossCd,
      maxAttackCooldown: bossCd,
      color: zone.boss.color,
      kind: 'boss',
      x: 78,
      hitFlash: 0,
      bleedStacks: 0,
      frozenTimer: 0,
    };
  }

  // Chance for rare Treasure Goblin (~4.5%) or Elite enemy (~11%) on non-boss floors
  const roll = Math.random();
  if (floor >= 3 && roll < 0.045) {
    const gobHp = Math.round(baseHp * 1.45);
    return {
      id: `goblin-${floor}-${Date.now()}-${Math.random()}`,
      name: 'Altın Hazine Goblini',
      title: 'Kaçmadan Yakala!',
      isBoss: false,
      floor,
      hp: gobHp,
      maxHp: gobHp,
      attack: Math.max(1, Math.round(baseAtk * 0.4)),
      armor: Math.round(baseArmor * 0.5),
      attackCooldown: 1.9,
      maxAttackCooldown: 1.9,
      color: '#fbbf24',
      kind: 'goblin',
      variant: 'goblin',
      fleeTimer: 16,
      x: 78,
      hitFlash: 0,
      bleedStacks: 0,
      frozenTimer: 0,
    };
  }

  const template = zone.mobPool[Math.floor(Math.random() * zone.mobPool.length)];
  if (floor >= 2 && roll >= 0.045 && roll < 0.155) {
    const affixes: EliteAffix[] = ['vampire', 'shielded', 'poison', 'swift'];
    const eliteAffix = affixes[Math.floor(Math.random() * affixes.length)];
    const eliteHp = Math.round(baseHp * template.hpMult * 1.85);
    const maxShield = eliteAffix === 'shielded' ? Math.round(eliteHp * 0.35) : 0;
    return {
      id: `elite-${floor}-${Date.now()}-${Math.random()}`,
      name: `Elit ${template.name}`,
      isBoss: false,
      floor,
      hp: eliteHp,
      maxHp: eliteHp,
      attack: Math.round(baseAtk * template.atkMult * (eliteAffix === 'poison' ? 1.38 : 1.24)),
      armor: Math.round(baseArmor * 1.15),
      attackCooldown: Number(Math.max(0.18, (eliteAffix === 'swift' ? 1.05 : 1.45) / atkSpdMult).toFixed(2)),
      maxAttackCooldown: Number(Math.max(0.18, (eliteAffix === 'swift' ? 1.05 : 1.45) / atkSpdMult).toFixed(2)),
      color: template.color,
      kind: template.kind,
      variant: 'elite',
      eliteAffix,
      shield: maxShield,
      maxShield,
      x: 76,
      hitFlash: 0,
      bleedStacks: 0,
      frozenTimer: 0,
    };
  }

  return {
    id: `mob-${floor}-${Date.now()}-${Math.random()}`,
    name: template.name,
    isBoss: false,
    floor,
    hp: Math.max(1, Math.round(baseHp * template.hpMult)),
    maxHp: Math.max(1, Math.round(baseHp * template.hpMult)),
    attack: Math.max(0, Math.round(baseAtk * template.atkMult)),
    armor: baseArmor,
    attackCooldown: Number(Math.max(0.18, 1.55 / atkSpdMult).toFixed(2)),
    maxAttackCooldown: Number(Math.max(0.18, 1.55 / atkSpdMult).toFixed(2)),
    color: template.color,
    kind: template.kind,
    variant: 'normal',
    x: 76,
    hitFlash: 0,
    bleedStacks: 0,
    frozenTimer: 0,
  };
}

export function createSpecialDungeonEnemy(
  mode: SpecialDungeonMode,
  wave: number,
  floor: number,
  prestige: number,
  partySize: number,
  difficulty: DifficultyMode,
  charPrestige: number,
  customDifficulty?: CustomDifficultyConfig
): EnemyEntity {
  const safeFloor = Math.max(5, floor);
  const base = createEnemyForFloor(safeFloor, prestige, partySize, difficulty, charPrestige, customDifficulty);
  if (mode === 'gold_cave') {
    const hp = Math.round(base.maxHp * 0.72);
    return {
      ...base,
      id: `sd-gold-${wave}-${Date.now()}`,
      name: wave === 5 ? 'Altın Kral Goblin' : `Hazine Muhafızı #${wave}`,
      title: 'Altın Mağarası',
      isBoss: wave === 5,
      variant: 'goblin',
      kind: 'goblin',
      color: '#fbbf24',
      hp,
      maxHp: hp,
      attack: Math.max(2, Math.round(base.attack * 0.45)),
      armor: Math.round(base.armor * 0.6),
      x: 76,
    };
  }
  if (mode === 'stone_rift') {
    const hp = Math.round(base.maxHp * 0.95);
    return {
      ...base,
      id: `sd-stone-${wave}-${Date.now()}`,
      name: wave === 5 ? 'Rün Kristal Golemi' : `Efsun Bekçisi #${wave}`,
      title: 'Taş & Efsun Yarığı',
      isBoss: wave === 5,
      variant: wave === 5 ? 'elite' : 'normal',
      kind: 'golem',
      color: '#38bdf8',
      hp,
      maxHp: hp,
      attack: Math.round(base.attack * 0.8),
      x: 76,
    };
  }
  if (mode === 'endless_boss_rush') {
    const bossFloor = Math.min(100, Math.max(10, Math.round((safeFloor + wave * 3) / 10) * 10));
    const boss = createEnemyForFloor(bossFloor, prestige, partySize, difficulty, charPrestige, customDifficulty);
    const hpMult = 0.85 * Math.pow(1.22, wave - 1);
    const atkMult = 0.85 * Math.pow(1.1, wave - 1);
    const scaledHp = Math.max(50, Math.round(boss.maxHp * hpMult));
    const scaledAtk = Math.max(5, Math.round(boss.attack * atkMult));
    return {
      ...boss,
      id: `sd-ebr-${wave}-${Date.now()}`,
      title: `Sonsuz Boss Rush · Dalga ${wave}`,
      isBoss: true,
      hp: scaledHp,
      maxHp: scaledHp,
      attack: scaledAtk,
      x: 78,
    };
  }
  // boss_rush: 3 consecutive bosses!
  const bossFloor = Math.min(100, Math.max(10, Math.round((safeFloor + wave * 4) / 10) * 10));
  const boss = createEnemyForFloor(bossFloor, prestige, partySize, difficulty, charPrestige, customDifficulty);
  return {
    ...boss,
    id: `sd-boss-${wave}-${Date.now()}`,
    title: `Boss Rush · ${wave}/3`,
    isBoss: true,
    hp: Math.round(boss.maxHp * 0.85),
    maxHp: Math.round(boss.maxHp * 0.85),
    x: 78,
  };
}

/**
 * Adaptive Enemy Scaling + Chaos Mutators
 * Only scales UP when the player is noticeably over-geared for the current floor
 * (never punishes underpowered/normal progression). When you hit 5k against a 2k mob,
 * the mob scales gracefully so combat stays exciting while you still feel strong
 * and earn proportional bonus Gold, XP, and Gem Essence!
 */
export function applyAdaptiveAndMutatorScale(
  enemy: EnemyEntity,
  approxSingleHitPower: number,
  mutatorHpMult = 1,
  mutatorAtkMult = 1
): EnemyEntity {
  const safeHit = Math.max(10, approxSingleHitPower);
  const targetRatio = enemy.isBoss ? 2.4 : enemy.variant === 'elite' ? 1.5 : 0.85;
  const baselineTargetHp = safeHit * targetRatio;

  let adaptiveMult = 1;
  if (enemy.maxHp < baselineTargetHp * 0.85) {
    // Smooth sqrt curve so extremely overpowered players can still dominate/one-shot if way ahead,
    // while avoiding absurdly fragile 2k-HP paper dummies when hitting 5k+!
    const rawRatio = baselineTargetHp / Math.max(1, enemy.maxHp);
    adaptiveMult = Number(Math.min(18, Math.max(1, Math.pow(rawRatio, 0.72))).toFixed(2));
  }

  const totalHpMult = adaptiveMult * Math.max(1, mutatorHpMult);
  // Attack scales much more gently than HP so farming never turns into unfair instant deaths
  const gentleAtkMult = (1 + (adaptiveMult - 1) * 0.28) * Math.max(1, mutatorAtkMult);

  if (totalHpMult <= 1.01 && gentleAtkMult <= 1.01) {
    return enemy;
  }

  const newMaxHp = Math.max(enemy.maxHp, Math.round(enemy.maxHp * totalHpMult));
  const newAtk = Math.max(enemy.attack, Math.round(enemy.attack * gentleAtkMult));
  const newShield =
    enemy.maxShield && enemy.maxShield > 0
      ? Math.round(enemy.maxShield * totalHpMult)
      : enemy.maxShield;

  return {
    ...enemy,
    hp: newMaxHp,
    maxHp: newMaxHp,
    attack: newAtk,
    shield: newShield,
    maxShield: newShield,
    adaptiveMult: adaptiveMult > 1.05 ? adaptiveMult : undefined,
  };
}

