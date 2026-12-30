import {
  ASPECT_IMPRINT_GOLD,
  ASPECT_IMPRINT_POWDER,
  BIOLOGIST_EXTRACT_GOLD_COST,
  BIOLOGIST_QUESTS,
  CHAOS_STONE_KILL_REQ,
  COR_DRACONIS_GOLD_COST,
  DRAGON_WHEEL_MAX_ENERGY_SEC,
  MASTERWORK_RESET_GOLD,
  MAX_MASTERWORK_LEVEL,
  SASH_GRADES,
  TIME_ELIXIR_GOLD_COST,
} from './crossoverSystems';
import {
  MAX_RUNE_LEVEL,
  MAX_SOCKETS_LIMIT,
  MAX_STONE_BLESS,
  RELIC_DEFS,
  RELIC_ORDER,
  SUBCLASS_SWITCH_GOLD,
  SUBCLASS_UNLOCK_LEVEL,
} from './deepSystems';
import { MARKET_REFRESH_GOLD, MAX_SLOT_MASTERY_LEVEL } from './grandSystems';
import { MAX_DUNGEON_TICKETS } from './petsAndQuests';
import { SEBNEM_MAX_LEVEL, TALISMAN_MAX_LEVEL } from './talismansAndDew';

export type InfoCategory =
  | 'character'
  | 'crossover'
  | 'deep'
  | 'inventory'
  | 'blacksmith'
  | 'stones'
  | 'combat'
  | 'resources';

export type InfoTopicId =
  | 'char_stats'
  | 'char_combat'
  | 'char_training'
  | 'char_pets'
  | 'char_quests'
  | 'deep_constellation'
  | 'deep_subclass'
  | 'deep_bestiary'
  | 'deep_relics'
  | 'deep_curses'
  | 'deep_tactics'
  | 'deep_titles'
  | 'cross_biologist'
  | 'cross_alchemy'
  | 'cross_sash'
  | 'cross_unique'
  | 'cross_codex'
  | 'skills'
  | 'inv_bag'
  | 'inv_equipped'
  | 'inv_chests'
  | 'inv_talismans'
  | 'inv_sebnemler'
  | 'bs_enchant'
  | 'bs_craft'
  | 'bs_transfer'
  | 'bs_mirror'
  | 'bs_alchemy'
  | 'bs_market'
  | 'bs_masterwork'
  | 'bs_imprint'
  | 'stone_fuse'
  | 'stone_socket'
  | 'stone_alchemy'
  | 'party'
  | 'prestige_dungeon'
  | 'prestige_character'
  | 'prestige_astral'
  | 'special_dungeons'
  | 'materials_guide'
  | 'v2_loot_dps'
  | 'v2_presets'
  | 'v2_events_boss'
  | 'v2_collection_daily'
  | 'v2_cloud_leaderboard'
  | 'v3_runewords'
  | 'v3_cosmetics_season'
  | 'v3_guild_pvp'
  | 'v4_town_acts'
  | 'v4_forge_abyss'
  | 'v4_arena_pets_auto';

export interface InfoSourceItem {
  name: string;
  where: string;
  rate?: string;
  note?: string;
}

export interface InfoTableData {
  headers: string[];
  rows: string[][];
}

export interface InfoTopicDef {
  id: InfoTopicId;
  category: InfoCategory;
  title: string;
  subtitle: string;
  accent: string;
  whatIsIt: string;
  sources: InfoSourceItem[];
  howTo: string[];
  tips: string[];
  tableTitle?: string;
  table?: InfoTableData;
}

export const INFO_CATEGORY_LABELS: Record<InfoCategory, string> = {
  character: 'Karakter',
  crossover: 'Efsane',
  deep: 'Derin',
  inventory: 'Çanta',
  blacksmith: 'Demirci',
  stones: 'Taş Ocağı',
  combat: 'Savaş & Grup',
  resources: 'Malzemeler',
};

const RELIC_SOURCE_MAP: Record<string, string> = {
  hourglass: 'Kat 10+ Bosslar (%10)',
  crown: 'Kat 20+ Bosslar (%9)',
  goblin_dice: 'Hazine Goblini veya Altın Mağarası (%14)',
  shadow_fang: 'Elit düşmanlar (%4)',
  dragon_scale: 'Kat 50+ Bosslar (%8)',
  astral_lens: 'Taş & Efsun Yarığı (%18)',
  titan_core: 'Boss Rush (%18)',
  malakor_heart: 'Kat 100 Bossu (%30) veya Boss Rush (%14)',
};

export const INFO_TOPICS: Record<InfoTopicId, InfoTopicDef> = {
  // === KARAKTER ===
  char_stats: {
    id: 'char_stats',
    category: 'character',
    title: 'Temel Statüler',
    subtitle: 'Güç (STR), Zeka (INT), Çeviklik (AGI) ve Dayanıklılık (VIT)',
    accent: '#f59e0b',
    whatIsIt:
      'Her seviye atladığında kazandığın Statü Puanlarını dağıtarak karakterinin saldırı, can, mana, zırh, kaçınma ve kritik değerlerini kalıcı olarak büyütürsün.',
    sources: [
      { name: 'Statü Puanı', where: 'Seviye atlama (Sv.1 → Sv.99)', rate: 'Her seviye +5 puan' },
      { name: 'Ek Statü Bonusları', where: 'Eşyalar, Yadigârlar, Tılsımlar, Şebnemler ve Ünvanlar' },
    ],
    howTo: [
      'Sınıfının ana statüsüne ağırlık ver: Savaşçı (STR), Şövalye (VIT/STR), Büyücü & Ölüçağıran (INT), Ninja & Okçu (AGI).',
      'Zor katlarda tek yiyorsan bir miktar puanı Dayanıklılık (VIT) değerine aktar.',
      'Biriken puanları +1, +5 veya Tümü butonlarıyla hızlıca dağıtabilirsin.',
    ],
    tips: [
      'Kritik şansın ve kaçınma oranın arttıkça özellikle Ninja ve Okçu ile hasar/hayatta kalma çok hızlı yükselir.',
      'Karakter Prestiji (KP) yaptığında statülerin sıfırlanır ama kalıcı KP bonusları çok daha hızlı gelişmeni sağlar.',
    ],
  },
  char_combat: {
    id: 'char_combat',
    category: 'character',
    title: 'Savaş İstatistikleri',
    subtitle: 'Tüm kaynaklardan toplanan nihai güç özeti',
    accent: '#38bdf8',
    whatIsIt:
      'Ekipmanların, taşların, set bonuslarının, Biyolog ödüllerinin, Ejderha Simyasının, Kuşağın, Unique takıların ve pasif yeteneklerin birleşik etkisini gösterir.',
    sources: [
      { name: 'Hasar & Saldırı Hızı', where: 'Silah, taşlar, Biyolog, Güç Kodeksi, Tılsım/Şebnem' },
      { name: 'Kritik & Can Çalma', where: 'Efsunlar, taşlar, Elmas/Yaşam Unique takılar, Yıldız ağacı' },
      { name: 'Boss Hasarı', where: 'Kırmızı Hayalet Dalı (Biyolog), Cesaret Yüzüğü, Boss Celladı (Kodeks)' },
    ],
    howTo: [
      'Tıkandığın katta önce Zırh/HP/Kaçınma dengesine bak, sonra Kritik Hasar ve Boss Hasarını kontrol et.',
      'Set Bonusları (2/4/6 parça) ve EXP/Altın/Eşya bonuslarını buradan takip edebilirsin.',
    ],
    tips: [
      'Saldırı hızı ve can çalma birlikte yükseldiğinde iksir harcamadan üst katlarda kesintisiz farm yapabilirsin.',
    ],
  },
  char_training: {
    id: 'char_training',
    category: 'character',
    title: 'Altınla Eğitim',
    subtitle: 'Altın harcayarak kalıcı temel statü geliştirme',
    accent: '#fbbf24',
    whatIsIt:
      'Elinizdeki fazla altını doğrudan karakterin savaş gücüne çevirmenin en temiz yoludur. Her eğitim seviyesi kalıcı bonus verir.',
    sources: [
      { name: 'Altın', where: 'Zindan kesimleri, Altın Mağarası, Hazine Goblini, Eşya Satma' },
      { name: 'Altın Çarpanı', where: 'Beyaz Şebnem, Grena (Ejderha Simya), Elf Kemeri, Lanetler' },
    ],
    howTo: [
      'Önceliğini hasar artıran (Saldırı/Kritik) veya hayatta kalma sağlayan (HP/Zırh) eğitimlere ver.',
      'Üst zorluklar (İşkence 2-6) ve Özel Ayar daha fazla altın düşürdüğü için eğitim hızını katlar.',
    ],
    tips: [
      'Biyolog Özütü veya Kuşak yükseltme gibi acil altın ihtiyaçların varsa altını önce oraya ayırman daha verimli olur.',
    ],
  },
  char_pets: {
    id: 'char_pets',
    category: 'character',
    title: 'Yoldaş (Evcil Hayvan) Sistemi',
    subtitle: 'Besleme, Evrim ve Tasma geliştirme',
    accent: '#34d399',
    whatIsIt:
      'Aktif yoldaşın arenada seninle birlikte savaşır, otomatik saldırı yapar ve pasif statü bonusu sağlar. Besledikçe seviye atlar ve evrim geçirir.',
    sources: [
      { name: 'Yoldaş Besleme (Altın)', where: 'Her yoldaş Altın ile beslenip geliştirilebilir' },
      { name: 'Tasma Malzemesi (Büyü Özü)', where: 'Elit/Boss kesimleri, Eşya Parçalama, Taş & Efsun Yarığı' },
    ],
    howTo: [
      'Oyun tarzına göre bir yoldaş seç ve aktif et (Saldırı, Savunma veya Farm odaklı).',
      'Yoldaşını besleyerek evrim aşamalarını aç; her evrim yeni görünüm ve daha yüksek saldırı çarpanı verir.',
      'Tasma seviyesini Altın ve Büyü Özü kullanarak yükselt; tasma, yoldaşın toplam etkisini katlar.',
    ],
    tips: [
      'Yoldaşın verdiği pasif bonuslar kadar aktif arena saldırıları da bosslarda ciddi destek olur.',
    ],
  },
  char_quests: {
    id: 'char_quests',
    category: 'character',
    title: 'Görevler & Başarımlar',
    subtitle: 'Dönen av görevleri ve kalıcı başarımlar',
    accent: '#a78bfa',
    whatIsIt:
      'Dönen görevler düzenli olarak Altın, malzeme ve Zindan Bileti kazandırır. Başarımlar ise tek seferlik büyük ödüller ve Yıldız Puanı hedeflerini destekler.',
    sources: [
      { name: 'Zindan Bileti', where: 'Dönen görevler ve normal zindan Bossları (Kat 20/40/60/80/100 garanti, diğerleri %30)' },
      { name: 'Malzeme & Altın', where: 'Tamamlanan her görev ve başarımın ödül butonundan alınır' },
    ],
    howTo: [
      'Görev sekmesinde sayı belirdiğinde girip tamamlanan ödülleri topla.',
      'Dönen görevler tamamlandıkça yenileri gelir; özellikle bilet ödüllü görevleri kaçırma.',
    ],
    tips: [
      'Başarım ödülleri doğrudan çanta/malzemelerine eklenir; erken aşamada Demir Külçesi ve Efsun Tozu açığını kapatır.',
    ],
  },

  // === DERİN İLERLEME ===
  deep_constellation: {
    id: 'deep_constellation',
    category: 'deep',
    title: 'Yıldız Takımyıldızı',
    subtitle: 'Prestijlerde bile silinmeyen kalıcı güç ağacı',
    accent: '#c084fc',
    whatIsIt:
      'Savaş, Hayatta Kalma ve Şans dallarındaki kalıcı düğümlere Yıldız Puanı yatırarak hesabını sonsuza kadar güçlendirirsin.',
    sources: [
      { name: 'Yıldız Puanı', where: 'Belirli seviye, kat ve toplam ilerleme dönüm noktalarından otomatik kazanılır' },
    ],
    howTo: [
      'Saldırı ve hızlı temizlik için Savaş dalına (Savaş Yıldızı, Kızıl Kartal, Boss Avcısı) yönel.',
      'Zor katlarda dayanmak için Hayatta Kalma dalına (Yaşam Kökü, Yıldız Kalkanı, Ruh Akışı) puan ver.',
      'Daha hızlı kasılmak için Şans dalı (EXP, Altın, Düşürme) uzun vadede büyük fark yaratır.',
    ],
    tips: [
      'Yıldız Puanları Zindan ve Karakter Prestijinden etkilenmez; her zaman seninle kalır.',
    ],
  },
  deep_subclass: {
    id: 'deep_subclass',
    category: 'deep',
    title: 'Uzmanlık (Alt Sınıf)',
    subtitle: 'Her sınıf için 2 benzersiz uzmanlık yolu',
    accent: '#f59e0b',
    whatIsIt: `Sv.${SUBCLASS_UNLOCK_LEVEL} veya 1 Karakter Prestijine ulaştığında açılır. Sınıfını seçtiğin yola göre güçlü pasif çarpanlarla özelleştirirsin.`,
    sources: [
      { name: 'Açılış Şartı', where: `Karakter Seviye ${SUBCLASS_UNLOCK_LEVEL}+ veya Karakter Prestiji 1+` },
      { name: 'Değiştirme Maliyeti', where: `İlk seçim ücretsiz, sonrakiler ${SUBCLASS_SWITCH_GOLD.toLocaleString('tr-TR')} Altın` },
    ],
    howTo: [
      'Kendi sınıfının 2 alt sınıfından birini seç (ör. Savaşçı: Berserker / Koruyucu; Şövalye: Haçlı / Aziz; Ölüçağıran: Lich / Tırpancı; Okçu: Keskin Nişancı / Canavar Ustası).',
      'İleride buildini değiştirirsen altın karşılığında diğer uzmanlığa geçebilirsin.',
    ],
    tips: [
      'Seçtiğin uzmanlık, Karakter Prestiji sonrası bile tekrar kolayca erişilebilir ve büyük DPS veya savunma farkı yaratır.',
    ],
  },
  deep_bestiary: {
    id: 'deep_bestiary',
    category: 'deep',
    title: 'Canavar Kodeksi',
    subtitle: 'Düşman kestikçe açılan kalıcı yıldız bonusları',
    accent: '#38bdf8',
    whatIsIt:
      'Aynı düşman türünden belirli sayılarda kestikçe o düşmanın yıldızı yükselir ve tüm savaşlarda geçerli kalıcı statü bonusları kazanırsın.',
    sources: [
      { name: 'Normal Canavar Yıldızları', where: '25 / 100 / 300 kesim' },
      { name: 'Boss Yıldızları', where: '5 / 20 / 50 kesim' },
    ],
    howTo: [
      'Ekstra bir şey yapmana gerek yok; zindanda farm yaptıkça kodeks otomatik dolar.',
      'Alt katlarda hızlı dönerek eksik canavar yıldızlarını tamamlayabilir, Boss Rush ile boss yıldızlarını kasabilirsin.',
    ],
    tips: [
      'Kodeks bonusları kalıcıdır ve prestij sıfırlamalarında kaybolmaz.',
    ],
  },
  deep_relics: {
    id: 'deep_relics',
    category: 'deep',
    title: 'Kadim Yadigârlar',
    subtitle: 'Nadir düşen ve ömür boyu pasif veren eşsiz eserler',
    accent: '#10b981',
    whatIsIt:
      'Oyunun farklı boss ve özel etkinliklerinden bir kereye mahsus düşen nadir kalıntılardır. Çantanda yer kaplamaz ve tüm prestijlerde kalıcıdır.',
    sources: RELIC_ORDER.map((id) => ({
      name: RELIC_DEFS[id].name,
      where: RELIC_SOURCE_MAP[id] ?? 'Boss ve özel zindanlar',
    })),
    howTo: [
      'Eksik yadigârın nereden düştüğünü aşağıdaki tablodan kontrol et.',
      'Özel zindan kaynaklı yadigârlar için bilet biriktirip Altın Mağarası, Taş Yarığı veya Boss Rush gir.',
    ],
    tips: [
      'Aynı yadigâr tekrar düşmez; koleksiyonu tamamladıkça tüm çarpanların kalıcı olarak üst üste biner.',
    ],
    tableTitle: 'Tüm Yadigârlar ve Düşme Kaynakları',
    table: {
      headers: ['Yadigâr', 'Nereden Düşer?'],
      rows: RELIC_ORDER.map((id) => [RELIC_DEFS[id].name, RELIC_SOURCE_MAP[id] ?? '—']),
    },
  },
  deep_curses: {
    id: 'deep_curses',
    category: 'deep',
    title: 'Zorluk Lanetleri',
    subtitle: 'Yüksek risk, yüksek ödül çarpanları',
    accent: '#ef4444',
    whatIsIt:
      'Zindandaki düşmanları zorlaştıran ama karşılığında EXP, Altın, Eşya ve Malzeme düşürme oranlarını katlayan açılıp kapatılabilir lanetlerdir.',
    sources: [
      { name: 'Kullanım', where: 'İstediğin zaman açıp kapatabilirsin (maliyetsiz)' },
    ],
    howTo: [
      'Rahat kestiğin bir katta farm yapıyorsan lanetleri açarak ödül çarpanını büyüt.',
      'Ölmeye başlarsan veya yeni boss deniyorsan lanetleri kapatıp güvenle ilerle.',
    ],
    tips: [
      'Zorluk modu (İşkence 1-6 / Özel Ayar) ile lanet çarpanları birbirini destekler.',
    ],
  },
  deep_tactics: {
    id: 'deep_tactics',
    category: 'deep',
    title: 'Savaş Taktikleri',
    subtitle: 'Aktif duruş/strateji kartları',
    accent: '#f97316',
    whatIsIt:
      'Savaş tarzını anlık olarak değiştiren taktik modlarıdır. Prestij seviyen arttıkça aynı anda daha fazla taktik yuvası açılır.',
    sources: [
      { name: 'Ek Taktik Yuvası', where: 'Zindan Prestiji (ZP) ve Karakter Prestiji (KP) arttıkça açılır' },
    ],
    howTo: [
      'Boss keserken hasar/boss odaklı taktikleri, AFK farm yaparken savunma veya hazine odaklı taktikleri seç.',
    ],
    tips: [
      'Taktikler ücretsiz değiştirilir; tıkandığın her katta kombinasyon denemekten çekinme.',
    ],
  },
  deep_titles: {
    id: 'deep_titles',
    category: 'deep',
    title: 'Ünvanlar',
    subtitle: 'Başarılarından açılan ve pasif veren ünvanlar',
    accent: '#eab308',
    whatIsIt:
      'Önemli hedeflere ulaştığında otomatik açılan ünvanlardır. Seçtiğin ünvan adının yanında görünür ve ekstra pasif bonus sağlar.',
    sources: [
      { name: 'Kilit Açma', where: 'Kat, seviye, prestij, kule rekoru ve savaş istatistiği başarılarından' },
    ],
    howTo: [
      'Açılan ünvanların bonuslarını karşılaştır ve mevcut ihtiyacına en uygun olanı aktif et.',
    ],
    tips: [
      'Yeni ünvan açıldığında savaş günlüğünde bildirim düşer; arada kontrol etmeyi unutma.',
    ],
  },

  // === EFSANE (CROSSOVER) ===
  cross_biologist: {
    id: 'cross_biologist',
    category: 'crossover',
    title: 'Biyolog Araştırmaları (Metin2)',
    subtitle: 'Gerekli araştırma eşyaları, düşme katları ve kalıcı ödüller',
    accent: '#22c55e',
    whatIsIt:
      'Toplam 6 aşamalı kalıcı araştırma zinciridir. Her aşama tamamlandığında karakterine prestijlerde bile silinmeyen kalıcı savaş bonusları kazandırır.',
    sources: [
      {
        name: 'Biyolog Eşyaları (Ork Dişi vb.)',
        where: 'Sadece aktif görevinin minimum katı ve üzerindeki tüm düşmanlardan düşer',
        rate: '%14 – %22 arası (göreve göre)',
        note: 'Alt katlarda farm yapıyorsan yüksek kat eşyası düşmez!',
      },
      {
        name: 'Araştırmacı Özütü (+%30 Başarı)',
        where: 'Boss kesimleri (%35), Kaos Taşı tamamlama (+1 garanti) veya mağazadan satın alma',
        rate: `${BIOLOGIST_EXTRACT_GOLD_COST.toLocaleString('tr-TR')} Altın / adet`,
      },
    ],
    howTo: [
      'Aktif görevindeki "Kat X+" şartını kontrol et ve en az o katta (veya üstünde) düşman kes.',
      'Çantanda araştırma eşyası biriktikçe "Teslim Et" veya "Tümünü Teslim" butonunu kullan.',
      'Teslim şansı %52–%65 arasındadır; Araştırmacı Özütü kullanımını açarak başarı ihtimalini +%30 artırabilirsin (maks. %95).',
      'Altın bolsa "+1 Özüt" butonuyla hızlıca özüt alıp görevi neredeyse garantili bitirebilirsin.',
    ],
    tips: [
      'Bir önceki aşama bitmeden sonraki aşamanın eşyası düşmeye başlamaz; görevleri sırayla tamamlaman gerekir.',
      'En önemli kalıcı bonuslar arasındadır; özellikle Ork Dişi (+%10 Hız) ve Lanet Kitabı (+%8 Hasar) erken oyunda dev fark yaratır.',
      'Biyolog ilerlemesi ve Araştırmacı Özütleri prestijlerde sıfırlanmaz!',
    ],
    tableTitle: 'Tüm Biyolog Görevleri ve Düşme Tablosu',
    table: {
      headers: ['Aşama / Eşya', 'Min. Kat', 'Düşme', 'Hedef', 'Şans', 'Kalıcı Ödül'],
      rows: BIOLOGIST_QUESTS.map((q, i) => [
        `${i + 1}. ${q.itemName}`,
        `Kat ${q.minFloor}+`,
        `%${Math.round(q.dropChance * 100)}`,
        `${q.target} adet`,
        `%${Math.round(q.baseSuccessChance * 100)}`,
        q.bonusText,
      ]),
    },
  },
  cross_alchemy: {
    id: 'cross_alchemy',
    category: 'crossover',
    title: 'Ejderha Taşı Simyası (6’lı Çark)',
    subtitle: 'Cor Draconis, Zaman İksiri ve 6 taşlık set bonusu',
    accent: '#38bdf8',
    whatIsIt:
      'Yakut, Yeşim, Safir, Grena, Elmas ve Oniks taşlarından oluşan 6 yuvalı güç çarkıdır. 6 taşı birden taktığında ekstra dev set bonusu (+%18 Hasar, +%15 Can, +%25 Kritik Hasar) açılır.',
    sources: [
      {
        name: 'Cor Draconis (Taş Sandığı)',
        where: 'Boss kesimleri (%55), Elit düşmanlar (%16), Kaos Taşı (+2 garanti), Monster Stone (+1 garanti)',
        rate: `Satın alım: ${COR_DRACONIS_GOLD_COST.toLocaleString('tr-TR')} Altın`,
      },
      {
        name: 'Çark Enerjisi / Zaman İksiri',
        where: `Simya ekranından doldurulur (maks. ${Math.round(DRAGON_WHEEL_MAX_ENERGY_SEC / 60)} dk)`,
        rate: `${TIME_ELIXIR_GOLD_COST.toLocaleString('tr-TR')} Altın`,
      },
    ],
    howTo: [
      'Cor Draconis açarak İşlenmemiş, Yontulmuş veya Ender Ejderha Taşı çıkar.',
      'Aynı element ve aynı kademedeki taşları birleştirerek üst kademeye (İşlenmemiş → Yontulmuş → Ender → Antika → Efsanevi → Mitsi) yükselt.',
      '6 farklı elemente birer taş tak ve çarkı AKTİF et. Enerjisi 0 olursa bonuslar geçici olarak kapanır!',
    ],
    tips: [
      'Çark açıkken zaman ilerledikçe enerji tüketir; zor boss/kule öncesinde enerjiyi dolu tut.',
      'Öncelikli olarak 6 elementi de doldurup 6’lı set bonusunu açmak, tek bir taşı çok yükseltmekten daha fazla güç verir.',
    ],
  },
  cross_sash: {
    id: 'cross_sash',
    category: 'crossover',
    title: 'Omuz Kuşağı (Emiş Sistemi)',
    subtitle: 'Eşya özümseyerek ekstra statü kazanma',
    accent: '#f43f5e',
    whatIsIt:
      'Kuşak kademeni yükseltip çantandaki güçlü bir eşyayı (özellikle yüksek seviyeli silah) içine emdirirsin. Emdirdiğin eşyanın statülerinin kuşağın emiş yüzdesi kadarı kalıcı bonus olarak sana eklenir.',
    sources: [
      { name: 'Kuşak Yükseltme (Altın & Efsun Tozu)', where: 'Zindan kesimleri, Taş & Efsun Yarığı, Eşya Parçalama' },
      { name: 'Emdirilecek Eşya', where: 'Çantandaki kilitsiz yüksek seviye / yüksek + değerli ekipmanlar' },
    ],
    howTo: [
      'Önce Kuşak kademesini yükselt (Basit %5 → Usta %10 → Hakim %15 → Kral %20 → İmparator %25).',
      'İleride çantana çok güçlü bir silah düştüğünde kuşağa emdir.',
      'Daha sonra çok daha güçlü bir eşya bulursan eskisinin yerine yenisini emdirebilirsin.',
    ],
    tips: [
      'Yükseltme yaptıkça emiş oranı artar ve mevcut emdirilmiş eşyadan aldığın bonus da otomatik büyür.',
    ],
    tableTitle: 'Omuz Kuşağı Kademeleri ve Maliyetleri',
    table: {
      headers: ['Kuşak', 'Emiş', 'Altın', 'Efsun Tozu'],
      rows: SASH_GRADES.map((g) => [
        g.name,
        `%${g.pct}`,
        g.costGold > 0 ? g.costGold.toLocaleString('tr-TR') : 'Başlangıç',
        g.costPowder > 0 ? `${g.costPowder}` : '—',
      ]),
    },
  },
  cross_unique: {
    id: 'cross_unique',
    category: 'crossover',
    title: 'Unique Takılar (Knight Online)',
    subtitle: 'Old → Normal → +1 → +2 → +3 birleştirme sistemi',
    accent: '#fbbf24',
    whatIsIt:
      'Iron Neck, ROL, ROC, Elmas Yüzük, Elf Kemeri ve Ruh Küpesi gibi efsanevi takıları kuşanıp aynı tür ve kademedeki takıları birleştirerek üst seviyeye taşırsın.',
    sources: [
      { name: 'Old Unique Takı', where: 'Kaos Taşı İstila (Garanti 1 adet)', rate: '%100' },
      { name: 'Old Unique Takı', where: 'Monster Stone (Garanti 1 adet)', rate: '%100' },
      { name: 'Old Unique Takı', where: 'Normal/Özel zindan Boss kesimleri', rate: '%12' },
    ],
    howTo: [
      'Düşen Old takıları Unique sekmesinden kuşan (en güçlülerini seç).',
      'Aynı isim ve aynı kademeden biriken takıları Altın ödeyerek birleştir (Old → Normal → +1 → +2 → +3).',
      'Daha hızlı toplamak için 60 avda bir açılan Kaos Taşı’nı ve düşen Monster Stone’ları Özel Zindanlar menüsünden temizle.',
    ],
    tips: [
      'Bosslara takılıyorsan Cesaret Yüzüğü (ROC) ve Demir Kolye (Iron Neck); farm yapıyorsan Elf Kemeri çok etkilidir.',
    ],
  },
  cross_codex: {
    id: 'cross_codex',
    category: 'crossover',
    title: 'Güç Kodeksi (Diablo 4 Aspect)',
    subtitle: 'Efsanevi/Mitik düşüşlerle açılan mühürlenebilir güçler',
    accent: '#f59e0b',
    whatIsIt:
      'Çeşitli özel etkileri (Yıldırım Çağı, Ölümsüz Kalkan, Boss Celladı vb.) açıp seviyesini K1’den K5’e yükseltirsin. Ardından Demirci → Kodeks sekmesinden eşyalarına mühürleyebilirsin.',
    sources: [
      {
        name: 'Aspect Kilidi Açma / Kademe Artışı',
        where: 'Efsanevi (Legendary) veya Mitik (Mythic) eşya düştüğünde otomatik şansla açılır',
        rate: '%45 şans (maks. K5)',
      },
    ],
    howTo: [
      'Yüksek katlara ve Boss Rush’a girerek Efsanevi/Mitik eşya düşürme şansını artır.',
      'Açılan Aspect’leri incele, ardından Demirci → Kodeks sekmesinde istediğin eşyaya mühürle.',
    ],
    tips: [
      'Aynı Aspect tekrar açıldığında otomatik K2 → K3 → K4 → K5 seviyesine yükselir ve etkisi güçlenir.',
    ],
  },

  // === YETENEK AĞACI ===
  skills: {
    id: 'skills',
    category: 'combat',
    title: 'Yetenek Ağacı & Kombolar',
    subtitle: 'Normal → M (3) → G (4) → P (5) ustalık sistemi',
    accent: '#c084fc',
    whatIsIt:
      'Her sınıfın 3 aktif ve 3 pasif yeteneği vardır. Maksimum seviyeye ulaşan yetenekleri ekstra puanlarla Master (M), Grand Master (G) ve Perfect Master (P) ustalığına çıkarabilirsin.',
    sources: [
      { name: 'Yetenek Puanı', where: 'Her seviye atlamada +1 puan kazanılır' },
      { name: 'Sıfırlama', where: 'Sağ üstteki "Sıfırla" butonu ile puanları istediğin gibi geri dağıtabilirsin' },
    ],
    howTo: [
      'Önce sınıfının en çok kullandığı ana aktif ve pasif yetenekleri maksimumla.',
      'M (3 puan) → G (4 puan) → P (5 puan) kademeleri yeteneğin hasarını ve etkisini dramatik biçimde artırır.',
      'Üstteki Kombo kartlarına dikkat et; belirli aktif yetenekleri sırayla kullanmak ekstra kombo hasarı tetikler!',
    ],
    tips: [
      'Sıfırlama ücretsizdir; erken oyunda farm yeteneklerine, bosslarda tek hedef hasar yeteneklerine ağırlık verebilirsin.',
    ],
  },

  // === ENVANTER ===
  inv_bag: {
    id: 'inv_bag',
    category: 'inventory',
    title: 'Çanta & Eşya Yönetimi',
    subtitle: 'Kuşanma, kilitleme, satma ve parçalama',
    accent: '#f59e0b',
    whatIsIt:
      'Düşen tüm ekipmanların toplandığı alandır. Eşyaları karşılaştırıp kuşanabilir, yanlışlıkla gitmemesi için kilitleyebilir, satıp altın veya parçalayıp malzeme elde edebilirsin.',
    sources: [
      { name: 'Ekipman', where: 'Tüm zindan canavarları, Elitler, Bosslar, Goblinler ve Sandıklar' },
      { name: 'Malzeme (Parçalama)', where: 'Çantadaki gereksiz eşyaları parçalayınca Demir, Büyü Özü, Gölge Derisi, Efsun Tozu ve yüksek nadirlilikte Kadim Parça verir' },
    ],
    howTo: [
      'Önemli eşyalarını (yüksek kalite, set parçası, soketli) hemen kilit simgesiyle kilitle.',
      'Çanta dolmasın diye toplu sat veya toplu parçala butonlarını kullan; kilitli eşyalar korunur.',
      'Set parçalarını (Gölge, Ejderha, Yıldız, Demir Duvar) ve 3+ soketli eşyaları dikkatle sakla.',
    ],
    tips: [
      'Omuz Kuşağına emdirmek veya Ruh Aynasında özümsemek için yüksek seviyeli bazı kilitsiz eşyaları saklayabilirsin.',
    ],
  },
  inv_equipped: {
    id: 'inv_equipped',
    category: 'inventory',
    title: 'Takılı Ekipman (7 Yuva)',
    subtitle: 'Kalite, Set Bonusları ve Taş Soketleri',
    accent: '#38bdf8',
    whatIsIt:
      'Üzerindeki 7 ekipman parçasını (Silah, Kask, Zırh, Bot, 2 Yüzük, Kolye) ve aktif set bonuslarını hızlıca görmeni sağlar.',
    sources: [
      { name: 'Set Bonusları', where: 'Aynı set ismine sahip 2/4 parçayı birlikte takarak aktif edilir (veya Demirci → Set Mühürleme)' },
    ],
    howTo: [
      'Her parçanın kalite yüzdesine (K%), soket sayısına (Taş: X/Y), + seviyesine ve Evrim kademesine dikkat et.',
      'Bir parçayı değiştirirken kaybettiğin set bonusu olup olmadığını kontrol et.',
    ],
    tips: [
      'Düşük seviye ama iyi efsunlu eski eşyayı doğrudan çöpe atma; Demirci → Aktarım ile gelişimini yeni eşyaya taşıyabilirsin.',
    ],
  },
  inv_chests: {
    id: 'inv_chests',
    category: 'inventory',
    title: 'Hazine Sandıkları',
    subtitle: 'Boss, Kule ve Özel Zindan sandıkları',
    accent: '#fbbf24',
    whatIsIt:
      'İçinden yüksek nadirlikte ekipman, taş, altın ve nadir malzemeler çıkaran sandıkları buradan tek tek veya toplu açabilirsin.',
    sources: [
      { name: 'Sandık', where: 'Her Boss kesimi (garanti 1 adet)' },
      { name: 'Yüksek Sandık', where: 'Kadim Kule (her 10. kat) ve Boss Rush tamamlama' },
    ],
    howTo: [
      'Sandıkları açmadan önce çantanda boş yer olduğundan emin ol.',
      'Yüksek katlara ulaştıktan sonra biriken sandıkları açmak daha yüksek seviyeli eşya alma şansını artırabilir.',
    ],
    tips: [
      'Sandıklardan çıkan gereksiz nadir eşyaları parçalayarak bolca Efsun Tozu ve Kadim Parça biriktirebilirsin.',
    ],
  },
  inv_talismans: {
    id: 'inv_talismans',
    category: 'inventory',
    title: 'Element Tılsımları',
    subtitle: `6 kalıcı element tılsımı (maks. Sv.${TALISMAN_MAX_LEVEL})`,
    accent: '#f97316',
    whatIsIt:
      'Ateş, Toprak, Buz, Rüzgar, Yıldırım ve Karanlık tılsımlarını Altın ile açıp yükselterek devasa kalıcı bonuslar kazanırsın.',
    sources: [
      { name: 'Altın', where: 'Zindan kesimleri, Altın Mağarası, Goblin ve Eşya Satışı' },
    ],
    howTo: [
      'Önce Ateş (Hasar/STR), Yıldırım (Kritik) ve Rüzgar (Hız) gibi ana tılsımları aç.',
      'Ekstra dayanıklılık için Toprak (HP/VIT) ve Buz (Zırh/Kaçınma), büyü/can çalma için Karanlık tılsımını yükselt.',
    ],
    tips: [
      'Tüm tılsımlar aynı anda aktiftir; birini seçmek zorunda değilsin.',
    ],
  },
  inv_sebnemler: {
    id: 'inv_sebnemler',
    category: 'inventory',
    title: 'Şebnem İksirleri (Metin2)',
    subtitle: `6 kalıcı şebnem (maks. Sv.${SEBNEM_MAX_LEVEL})`,
    accent: '#10b981',
    whatIsIt:
      'Yeşil, Sarı, Kırmızı, Pembe, Mavi ve Beyaz şebnemler tılsımlar gibi kalıcıdır ve tek sefer açıldıktan sonra sürekli bonus verir.',
    sources: [
      { name: 'Altın', where: 'Zindan kesimleri, Altın Mağarası ve Eşya Satışı' },
    ],
    howTo: [
      'Farm hızını artırmak için Beyaz Şebnem (EXP/Altın/Eşya Düşürme) erkenden çok kârlıdır.',
      'Savaş gücü için Kırmızı (Kritik Şansı), Pembe (Kritik Hasarı) ve Mavi (Hasar/Yetenek) şebnemlerini yükselt.',
    ],
    tips: [
      'Tılsım ve Şebnemler birbiriyle toplanır; yüksek zorlukta altın kastıkça düzenli olarak +1/+10 bas.',
    ],
  },

  // === DEMİRCİ ===
  bs_enchant: {
    id: 'bs_enchant',
    category: 'blacksmith',
    title: 'Demirci: Geliştir & Efsunla',
    subtitle: '+15 Yükseltme, Evrim, Parlatma, Soket Delme, Set Mührü',
    accent: '#f59e0b',
    whatIsIt:
      'Ekipmanını +15’e yükseltme, Evrim geçirme, efsunlarını kilitleyip yenileme, kalite parlatma, ekstra soket delme (maks. ' +
      MAX_SOCKETS_LIMIT +
      ') ve set mühürleme işlemlerinin tamamı buradan yapılır.',
    sources: [
      { name: 'Demir Külçesi', where: 'Tüm düşmanlar, Altın Mağarası ve Parçalama (Parlatma & Evrim)' },
      { name: 'Efsun Tozu', where: 'Tüm düşmanlar, Goblin, Taş Yarığı ve Parçalama (+ basma, Efsun, Set Mührü)' },
      { name: 'Büyü Özü', where: 'Elitler, Bosslar, Taş Yarığı ve Parçalama (Soket Delme)' },
      { name: 'Kadim Parça', where: 'Kat 40+ Bosslar, Kadim Kule (5/10 kat) ve Parçalama (Evrim, Soket, Set Mührü)' },
    ],
    howTo: [
      'Önce istediğin efsunları kilit ikonuna tıklayarak koru, ardından Efsun Yenile ile kalanları değiştir.',
      'Eşyayı +15’e getirdiğinde Evrim butonu aktif olur; Kadim Parça ve Demir Külçesiyle evrimleştir.',
      'Eksik soket varsa "Soket Del" ile maksimum ' + MAX_SOCKETS_LIMIT + ' yuvaya çıkar.',
    ],
    tips: [
      'Çok iyi bir efsun yakaladığında kilitlemek yeniden zar maliyetini artırır; önce tek seferde 2-3 iyi efsun denk getirmeye çalış.',
    ],
  },
  bs_craft: {
    id: 'bs_craft',
    category: 'blacksmith',
    title: 'Demirci: Ekipman Üretimi',
    subtitle: 'Malzemelerden doğrudan istediğin yuvada eşya üret',
    accent: '#fbbf24',
    whatIsIt:
      'Zindanda şansına göre düşmesini beklemeden elindeki malzemelerle istediğin yuva ve nadirlikte (Efsanevi / Kadim vb.) ekipman üretir.',
    sources: [
      { name: 'Üretim Malzemeleri', where: 'Demir Külçesi, Büyü Özü, Gölge Derisi, Efsun Tozu, Kadim Parça' },
    ],
    howTo: [
      'Eksik veya en zayıf kalan yuvanı seç (genellikle önce Silah!).',
      'Malzemen yetiyorsa hedef nadirliği belirleyip üret.',
    ],
    tips: [
      'Yüksek katlara çıkınca üretilen eşyaların seviyesi de arttığı için, Kadim Parça’yı önemli kat geçişlerinde harcamak çok verimlidir.',
    ],
  },
  bs_transfer: {
    id: 'bs_transfer',
    category: 'blacksmith',
    title: 'Demirci: Gelişim Aktarımı',
    subtitle: 'Eski eşyadaki + seviyesi, evrim ve taş yatırımını yeni eşyaya taşı',
    accent: '#38bdf8',
    whatIsIt:
      'Yüksek seviyeli yeni bir eşya düştüğünde eski eşyaya yaptığın + yükseltmelerini ve emeğini kaybetmeden yeni eşyaya aktarmanı sağlar.',
    sources: [
      { name: 'Aktarım Maliyeti', where: 'Altın, Efsun Tozu ve Büyü Özü' },
    ],
    howTo: [
      'Kaynak olarak eski geliştirilmiş eşyanı, Hedef olarak yeni düşen aynı yuvadaki eşyanı seç.',
      'Aktarımı onayla ve yeni eşyanı hemen kuşan!',
    ],
    tips: [
      'Yeni yüksek seviyeli eşya düşürmekten çekinme; aktarım sayesinde eski yatırımların asla çöpe gitmez.',
    ],
  },
  bs_mirror: {
    id: 'bs_mirror',
    category: 'blacksmith',
    title: 'Ruh Aynası (Kalıcı Yuva Ustalığı)',
    subtitle: `Her ekipman yuvasını Sv.${MAX_SLOT_MASTERY_LEVEL} (+%60) yap`,
    accent: '#a855f7',
    whatIsIt:
      'Çantandaki kilitsiz eşyaları özümseyerek o ekipman yuvasına kalıcı ustalık XP’si verirsin. Yuvaya yeni eşya taksan bile bonus kalıcı olarak uygulanır!',
    sources: [
      { name: 'Ustalık XP', where: 'Çantandaki kilitsiz eşyaları özümseme (yüksek seviye ve nadirlik daha çok XP verir)' },
    ],
    howTo: [
      'Satmak yerine özellikle yükseltmek istediğin yuvaya (ör. Silah, Zırh) ait fazla eşyaları burada özümse.',
      'Her seviye o yuvadaki taban gücü +%3 büyütür (maks. Sv.20 = +%60).',
    ],
    tips: [
      'Ruh Aynası yatırımı tamamen kalıcıdır; prestijde ve eşya değişiminde kaybolmaz.',
    ],
  },
  bs_alchemy: {
    id: 'bs_alchemy',
    category: 'blacksmith',
    title: 'Malzeme Simyası (Dönüştürme)',
    subtitle: 'Fazla alt malzemeleri üst kademe malzemelere ve Kader Özü’ne çevir',
    accent: '#f59e0b',
    whatIsIt:
      'Elinde çok biriken Demir Külçesi, Efsun Tozu, Büyü Özü veya Gölge Derisi gibi malzemeleri ihtiyacın olan nadir malzemelere (Kadim Parça, Kader Özü vb.) dönüştürür.',
    sources: [
      { name: 'Girdi Malzemeleri', where: 'Normal farm, eşya parçalama ve Altın Mağarası/Taş Yarığı' },
    ],
    howTo: [
      'Bir malzeme tıkandığında (ör. Kadim Parça veya Kader Özü eksikse) buradan alt malzemeleri dönüştür.',
    ],
    tips: [
      'Kader Özü açığını prestij beklemeden kapatmanın en hızlı yollarından biridir.',
    ],
  },
  bs_market: {
    id: 'bs_market',
    category: 'blacksmith',
    title: 'Kara Borsa (Gezgin Tüccar)',
    subtitle: 'Süreli özel stoklar ve nadir fırsatlar',
    accent: '#10b981',
    whatIsIt:
      'Her 15 dakikada bir otomatik yenilenen özel tüccardır. Nadir taşlar, malzemeler ve özel ekipmanları altın karşılığında satar.',
    sources: [
      { name: 'Yenilenme', where: `15 dakikada bir otomatik veya ${MARKET_REFRESH_GOLD.toLocaleString('tr-TR')} Altın ile anında yenileme` },
    ],
    howTo: [
      'Arada uğrayıp Kadim Parça, yüksek kademe taş veya güçlü set ekipmanı var mı diye kontrol et.',
      'Altının bolsa stok yenileyip hızlıca malzeme ve yüksek taş toplayabilirsin.',
    ],
    tips: [
      'Zorluk arttıkça altın kazancın patladığı için Kara Borsa orta-geç oyunda mükemmel bir malzeme kaynağına dönüşür.',
    ],
  },
  bs_masterwork: {
    id: 'bs_masterwork',
    category: 'blacksmith',
    title: `Masterworking (${MAX_MASTERWORK_LEVEL} Kademe)`,
    subtitle: 'Diablo 4 tarzı 4/8/12. kademe kritik sıçrama sistemi',
    accent: '#f97316',
    whatIsIt:
      'Eşyanın tüm efsunlarını 12 kademeye kadar güçlendirir. Özellikle 4., 8. ve 12. kademelerde rastgele bir efsun DEV kritik artış (Mavi → Sarı → Turuncu) alır!',
    sources: [
      { name: 'Efsun Tozu & Büyü Özü', where: 'Tüm zindanlar, Taş Yarığı ve Eşya Parçalama' },
      { name: 'Kadim Parça', where: 'Kademe 4 ve üzeri için gerekir (Kat 40+ Boss, Kule, Parçalama)' },
      { name: 'Sıfırlama', where: `İstemediğin kritiği sıfırlamak ${MASTERWORK_RESET_GOLD.toLocaleString('tr-TR')} Altın` },
    ],
    howTo: [
      'Önce uzun süre kullanacağın Kadim/Mitik bir eşya seç.',
      'Kademe 4, 8 ve 12’de gelen kritik artışın doğru efsuna (ör. Kritik Hasar / Saldırı) gelip gelmediğini kontrol et.',
      'Kötü efsuna denk geldiyse sıfırlayıp tekrar deneyebilirsin.',
    ],
    tips: [
      'Üç kritiğin de (4/8/12) aynı ana efsuna gelmesi (Triple Crit) turuncu renk alır ve muazzam DPS patlaması yaratır.',
    ],
  },
  bs_imprint: {
    id: 'bs_imprint',
    category: 'blacksmith',
    title: 'Güç Kodeksi Mühürleme',
    subtitle: 'Açtığın Diablo 4 Aspect güçlerini ekipmanına bas',
    accent: '#fbbf24',
    whatIsIt:
      'Efsanevi/Mitik eşya düşürerek açtığın özel Kodeks güçlerini (Aspect) seçtiğin bir ekipmana kalıcı olarak mühürler.',
    sources: [
      { name: 'Aspect Gücü', where: 'Efsanevi/Mitik eşya düşüşlerinden %45 şansla açılır (Karakter → Efsane → Güç Kodeksi)' },
      { name: 'Mühürleme Maliyeti', where: `${ASPECT_IMPRINT_GOLD.toLocaleString('tr-TR')} Altın + ${ASPECT_IMPRINT_POWDER} Efsun Tozu` },
    ],
    howTo: [
      'Sağlam bir ekipman seç, açılmış Aspect listesinden buildine en uygun gücü işaretle ve Mühürle butonuna bas.',
      'Aynı Aspect daha yüksek Kademeye (K1→K5) çıkarsa üzerine yeniden mühürleyip gücünü güncelleyebilirsin.',
    ],
    tips: [
      'Bosslara karşı "Boss Celladı", kritik odaklı buildlerde "Yıldırım Çağı" ve dayanıklılık için "Ölümsüz Kalkan" harika tercihlerdir.',
    ],
  },

  // === TAŞ OCAĞI ===
  stone_fuse: {
    id: 'stone_fuse',
    category: 'stones',
    title: 'Taş Birleştirme',
    subtitle: '2 aynı kademe taş → 1 üst kademe taş',
    accent: '#f59e0b',
    whatIsIt:
      'Çantandaki aynı tür ve aynı kademedeki 2 taşı birleştirerek bir üst kademeye yükseltirsin. Taşlar her kademede ciddi biçimde güçlenir.',
    sources: [
      { name: 'Taşlar', where: 'Normal düşmanlar (%24+), Elit (%60), Boss (garanti 2+), Hazine Goblini (1-2), Taş & Efsun Yarığı, Kadim Kule' },
    ],
    howTo: [
      'Hızlıca düzenlemek için "Tümünü Birleştir" seçeneğini kullanabilirsin.',
      'Sınıfına önerilen taşları birleştirip yüksek kademeye çıkardıktan sonra ekipmanına tak.',
    ],
    tips: [
      'Taş & Efsun Yarığı özel zindanı her tamamlandığında garanti K3 ve K4 yüksek kademe taş verir!',
    ],
  },
  stone_socket: {
    id: 'stone_socket',
    category: 'stones',
    title: 'Taş Takma & Değiştirme',
    subtitle: 'Sınıfına önerilen taşlar ve soket düzeni',
    accent: '#38bdf8',
    whatIsIt:
      'Sahip olduğun taşları ekipmanlarının boş soketlerine takıp doğrudan karakter statülerini yükseltirsin. Üstteki filtrelerden "Önerilen", "Savaş", "Farm" veya "Rün" seçebilirsin.',
    sources: [
      { name: 'Ek Soket Açma', where: `Demirci → Geliştir → Soket Del (maks. ${MAX_SOCKETS_LIMIT} soket)` },
    ],
    howTo: [
      'Soldan eşyanı ve boş soketi seç, sağdan takmak istediğin taşı onayla.',
      'Sınıfına en uygun taşları hızlı bulmak için "Önerilen" filtresini kullan.',
    ],
    tips: [
      'Yüksek nadirlikli eşyaların her zaman daha fazla soketi vardır; erken oyunda bile tüm boş soketleri düşük kademe taşlarla dahi doldurmak büyük güç verir.',
    ],
  },
  stone_alchemy: {
    id: 'stone_alchemy',
    category: 'stones',
    title: 'Taş Simyası & Evrimi',
    subtitle: `Kutsama (K${MAX_STONE_BLESS}), Hibrit Sentez ve Rün Evrimi (K${MAX_RUNE_LEVEL})`,
    accent: '#22d3ee',
    whatIsIt:
      'Yüksek kademe taşlarını kutsayarak ekstra statü kazanabilir, iki farklı taşı birleştirip Hibrit Taş üretebilir veya özel Rün taşlarını evrimleştirebilirsin.',
    sources: [
      { name: 'Kutsama Malzemeleri', where: 'Altın, Efsun Tozu ve Kadim Parça' },
      { name: 'Rün Taşları', where: 'Zindan kesimleri, Taş & Efsun Yarığı ve yüksek kademe birleştirmeler' },
    ],
    howTo: [
      'Kutsama: En sevdiğin yüksek kademe taşı seçip +1/+2/+3 kutsama bas.',
      'Hibrit Sentez: Uygun 2 farklı taşı birleştirerek iki farklı bonusu tek sokette topla!',
    ],
    tips: [
      'Tek sokette 2 güçlü bonus taşıyan Hibrit Taşlar, özellikle soket sayısı sınırlı ekipmanlarda dev avantaj sağlar.',
    ],
  },

  // === GRUP ===
  party: {
    id: 'party',
    category: 'combat',
    title: 'Grup & Sinerji Sistemi',
    subtitle: '9 yoldaş, Sınıf Sinerjisi, Grup Bağı ve Ulti',
    accent: '#a855f7',
    whatIsIt:
      'Kendi karakterinin yanına 9’a kadar farklı sınıftan grup arkadaşı ekleyebilirsin. Her üye kendi seviyesine, ekipmanlarına, statülerine ve yeteneklerine sahiptir.',
    sources: [
      { name: 'Yeni Üye Alma', where: 'Altın ile oluşturulur (Savaşçı, Büyücü, Ninja, Şövalye, Ölüçağıran, Okçu)' },
      { name: 'Grup Bağı XP', where: 'Grup halindeyken kesilen her düşmandan otomatik birikir' },
    ],
    howTo: [
      'En az 3 farklı sınıf bulundurarak Tam Sınıf Sinerjisini aç (+%18 Hasar, +%20 EXP, +%12 Altın, +%10 Eşya).',
      'Her üyenin Statü, Ekipman ve Yeteneklerini kendi sekmelerinden düzenleyip güçlendirebilirsin.',
      'Grup Bağı doldukça arena içinde güçlü Grup Ultisi tetiklenir.',
    ],
    tips: [
      'Tek başına ilerlemek yerine farklı sınıflardan (ör. Şövalye + Ölüçağıran + Okçu) bir karma grup kurmak hem DPS hem farm bonuslarını uçurur.',
    ],
  },

  // === PRESTİJ ===
  prestige_dungeon: {
    id: 'prestige_dungeon',
    category: 'combat',
    title: 'Zindan Prestiji (ZP)',
    subtitle: 'Kat 100 sonrası kalıcı zindan çarpanları',
    accent: '#f59e0b',
    whatIsIt:
      'Kat 100’ü temizledikten sonra Zindan Prestiji yaparak katı sıfırlarsın; karşılığında kalıcı Kader Özü ve her prestijde büyüyen ödül/güç çarpanları kazanırsın.',
    sources: [
      { name: 'Kader Özü', where: 'Zindan Prestiji, Boss kesimleri (ZP 1+), Boss Rush (+2), Kadim Kule (her 10. kat), Malzeme Simyası' },
    ],
    howTo: [
      'Kat 100’ü temizle, biriken sandıklarını aç ve eşyalarını güçlendir.',
      'Prestij yaptığında Biyolog, Yıldız, Yadigâr, Kodeks, Tılsım ve Şebnem gibi kalıcı sistemlerin silinmez.',
    ],
    tips: [
      'Her 10 prestijde bir büyük kademe artışı açılır; ne kadar erken ZP toplamaya başlarsan çarpanların o kadar hızla büyür.',
    ],
  },
  prestige_character: {
    id: 'prestige_character',
    category: 'combat',
    title: 'Karakter Prestiji (KP)',
    subtitle: 'Sv.99 sonrası karakter sıfırlama & dev kalıcı güç',
    accent: '#38bdf8',
    whatIsIt:
      'Karakterin maksimum seviyeye (Sv.99) ulaştığında Karakter Prestiji yaparak seviyeyi sıfırlarsın ama çok güçlü kalıcı KP çarpanları kazanırsın.',
    sources: [
      { name: 'Şart', where: 'Karakter seviyesi Sv.99 olmalıdır' },
    ],
    howTo: [
      'Sv.99’a geldiğinde ekstra yüksek seviye farm yapmak istemiyorsan KP yap.',
      'Kalıcı EXP ve hasar bonuslarıyla yeni seviye tırmanışı çok daha hızlı olur.',
    ],
    tips: [
      'KP, Uzmanlık (Alt Sınıf) ve ekstra Taktik Yuvası kilidini de kalıcı olarak destekler.',
    ],
  },
  prestige_astral: {
    id: 'prestige_astral',
    category: 'combat',
    title: 'Sonsuz Güç (Astral Öz)',
    subtitle: 'Uç oyun kalıcı güçlendirme ağacı',
    accent: '#c084fc',
    whatIsIt:
      'Yüksek prestij ve uç oyun aşamalarında kazanılan Astral Öz ile sınırsıza yakın kalıcı çarpanlar açmanı sağlar.',
    sources: [
      { name: 'Astral Öz', where: 'Zindan ve Karakter Prestiji dönüm noktaları ile ileri düzey içerikler' },
    ],
    howTo: [
      'Biriken Astral Özlerini hasar, can, kritik ve farm çarpanlarına dengeli biçimde dağıt.',
    ],
    tips: [
      'Astral geliştirmeler tüm oyun boyunca en yüksek katlara (ve İşkence 6’ya) ulaşmanın anahtarıdır.',
    ],
  },

  // === ÖZEL ZİNDANLAR ===
  special_dungeons: {
    id: 'special_dungeons',
    category: 'combat',
    title: 'Özel Zindanlar & Etkinlikler',
    subtitle: 'Biletli zindanlar, Kadim Kule, Kaos Taşı ve Monster Stone',
    accent: '#f59e0b',
    whatIsIt:
      'Normal zindan dışında belirli malzemeleri, Unique takıları, yüksek taşları ve kalıcı kule bonuslarını toplamak için girdiğin özel modlardır.',
    sources: [
      { name: 'Zindan Bileti', where: `Her 15 dakikada +1 otomatik (maks. ${MAX_DUNGEON_TICKETS}), ayrıca normal Bosslardan %30 (Kat 20/40/60/80/100 garanti) ve dönen görevlerden` },
      { name: 'Kaos Taşı', where: `Normal zindanda ${CHAOS_STONE_KILL_REQ} düşman kesince otomatik hazır olur` },
      { name: 'Monster Stone', where: 'Normal Boss kesimleri (%22) ve Elit düşmanlar (%8)' },
    ],
    howTo: [
      'Altın eksiğin varsa → Altın Mağarası (dev altın + Demir Külçesi).',
      'Taş / Efsun Tozu / Büyü Özü lazımsa → Taş & Efsun Yarığı (garanti K3 ve K4 taş + bol toz).',
      'Kader Özü, Sandık, Efsanevi/Mitik eşya lazımsa → Boss Rush.',
      'Bilet harcamadan kalıcı +%2 Hasar / +%1.5 Can (her 5 kat) ve Kadim Parça için → Kadim Kule.',
      'Garanti Old Unique Takı ve Cor Draconis için → Kaos Taşı ve Monster Stone!',
    ],
    tips: [
      'Kaos Taşı hazır olduğunda hemen kır; sayaç ancak Kaos Taşı tamamlandıktan sonra yeniden saymaya başlar!',
    ],
  },

  // === MALZEMELER & KAYNAKLAR ===
  materials_guide: {
    id: 'materials_guide',
    category: 'resources',
    title: 'Tüm Malzemeler & Nereden Düşer?',
    subtitle: 'Oyundaki her malzeme ve kaynağı tek tabloda',
    accent: '#10b981',
    whatIsIt:
      'Bir yükseltme, Biyolog görevi, üretim veya simya işleminde eksik malzeme gördüğünde tam olarak hangi katta veya modda düşüreceğini buradan görebilirsin.',
    sources: [
      { name: 'Demir Külçesi', where: 'Tüm düşmanlar, Goblin, Altın Mağarası, Eşya Parçalama' },
      { name: 'Efsun Tozu', where: 'Tüm düşmanlar, Goblin, Taş & Efsun Yarığı (+12 garanti), Parçalama' },
      { name: 'Büyü Özü', where: 'Elitler, Bosslar, Taş & Efsun Yarığı (+6 garanti), Parçalama' },
      { name: 'Gölge Derisi', where: 'Bot/Zırh parçalama ve zindan ödülleri (Üretimde kullanılır)' },
      { name: 'Kadim Parça', where: 'Kat 40+ Bosslar, Kadim Kule (her 5. kat +2), Efsanevi/Kadim Parçalama, Malzeme Simyası' },
      { name: 'Kader Özü', where: 'ZP 1+ Bosslar, Boss Rush (+2), Kadim Kule (her 10. kat +1), Malzeme Simyası' },
      { name: 'Araştırmacı Özütü', where: `Bosslar (%35), Kaos Taşı (+1 garanti), Biyolog menüsünden ${BIOLOGIST_EXTRACT_GOLD_COST.toLocaleString('tr-TR')} Altın` },
      { name: 'Cor Draconis', where: `Bosslar (%55), Elit (%16), Kaos Taşı (+2), Monster Stone (+1), Simya menüsünden ${COR_DRACONIS_GOLD_COST.toLocaleString('tr-TR')} Altın` },
      { name: 'Monster Stone', where: 'Normal Bosslar (%22) ve Elit düşmanlar (%8)' },
    ],
    howTo: [
      'Zorluk seviyesini (İşkence 2–6 veya Özel Ayar) yükselterek tüm malzeme düşme miktarlarını çarpanla büyütebilirsin.',
      'Fazla alt malzemeleri Demirci → Simya sekmesinde üst malzemeye çevirebilirsin.',
    ],
    tips: [
      'Altın/Eşya/Malzeme farmında sınıf sinerjisi (3 farklı sınıf), Beyaz Şebnem ve Lanetler muazzam fark yaratır.',
    ],
    tableTitle: 'Hızlı Kaynak Haritası',
    table: {
      headers: ['İhtiyaç', 'En Hızlı Kaynak', 'Nerede Kullanılır?'],
      rows: [
        ['Demir Külçesi', 'Altın Mağarası & Normal Farm', 'Evrim, Parlatma, Üretim'],
        ['Efsun Tozu', 'Taş & Efsun Yarığı & Parçalama', '+Basma, Efsun, Kuşak, Mühür'],
        ['Büyü Özü', 'Taş Yarığı & Elit/Boss', 'Soket Delme, Tasma, Masterwork'],
        ['Gölge Derisi', 'Bot/Zırh Parçalama', 'Zırh/Bot Üretimi'],
        ['Kadim Parça', 'Kat 40+ Boss & Kadim Kule 5/10', 'Evrim, Üretim, Kutsama, Masterwork'],
        ['Kader Özü', 'Boss Rush & Kadim Kule 10/20', 'Zindan Prestiji & Üst Gelişim'],
        ['Biyolog Eşyası', 'Aktif görevin Min. Kat+ canavarları', 'Kalıcı Biyolog Bonusları'],
        ['Araştırmacı Özütü', 'Boss (%35) / Kaos Taşı / Satın Al', 'Biyolog Başarı +%30'],
        ['Cor Draconis', 'Boss (%55) / Kaos Taşı / MS', 'Ejderha Taşı Simyası'],
        ['Old Unique Takı', 'Kaos Taşı / Monster Stone / Boss %12', 'Unique Takı Birleştirme'],
        ['Aspect (Kodeks)', 'Efsanevi/Mitik Eşya (%45)', 'Demirci → Kodeks Mühürleme'],
      ],
    },
  },
  v2_loot_dps: {
    id: 'v2_loot_dps',
    category: 'inventory',
    title: 'Akıllı Ganimet Filtresi 2.0 & Canlı DPS',
    subtitle: 'Güç kıyaslamalı temizleme, otomatik kilitleme ve 60sn DPS eğrisi',
    accent: '#10b981',
    whatIsIt:
      'Ganimet Filtresi 2.0 düşen veya çantadaki eşyaları nadirlik, set, büyük efsun, soket, kalite ve kuşanılı eşyadan güçlü olma kuralına göre otomatik korur, kilitler veya parçalar/satar. Canlı DPS Ölçer ise son 60 saniyenin hasar eğrisini ve kaynak dağılımını gösterir.',
    sources: [
      { name: 'Komuta Merkezi', where: 'Üst bar → V2/Komuta → Filtre 2.0 & DPS' },
      { name: 'Arena Canlı DPS Hapı', where: 'Arenanın üst köşesindeki DPS butonuna tıkla' },
    ],
    howTo: [
      'Filtreyi aktif edip en düşük nadirliği ve istisnaları seç.',
      '“Takılı Eşyadan Güçlüyse Her Zaman Sakla” seçeneğiyle güç yükseltmelerini asla kaybetme.',
      '“Filtreyi Mevcut Çantaya Uygula” butonuyla kilitli olmayan tüm fazlalıkları tek tıkla temizle.',
    ],
    tips: [
      'Envanter çantasında her eşyanın yanında takılı eşyayla kıyaslanan +% / -% güç farkı görünür.',
      'Efsanevi veya Mitik düştüğünde arenada ışık sütunuyla birlikte eşyanın parlayan adı çıkar.',
    ],
  },
  v2_presets: {
    id: 'v2_presets',
    category: 'character',
    title: 'Build Şablonları & Paylaşım Kodu (ZY2)',
    subtitle: 'Ekipman, yetenek puanları, ustalık, taktik, lanet ve yoldaş tek tıkta',
    accent: '#38bdf8',
    whatIsIt:
      'Boss Avı, Hızlı Farm veya Kule Tırmanışı için 3 ayrı tam build kaydedebilirsin. Yüklediğinde ekipmanlarınla birlikte yetenek rankların ve ustalığın puan bütçesi doğrulanarak geri yüklenir.',
    sources: [
      { name: 'Komuta Merkezi', where: 'Buildler sekmesi' },
    ],
    howTo: [
      'İstersen özel bir şablon adı yaz ve “Mevcut Build’i Kaydet”e bas.',
      'Kopyala butonuyla ZY2:... kodunu al ve arkadaşlarınla paylaş.',
      'Gelen kodu incele bölümüne yapıştır; aynı sınıftaysan “Yetenek Dizilimini Uygula” ile anında kullan.',
    ],
    tips: [
      'Yoldaşın ve ünvanın da build şablonuna kaydedilir.',
    ],
  },
  v2_events_boss: {
    id: 'v2_events_boss',
    category: 'combat',
    title: 'Dünya Bossu, Haftalık Yarık & Olay Odaları',
    subtitle: '60sn Felankor rekoru, ISO haftalık kurallar ve 8 rastgele olay odası',
    accent: '#f43f5e',
    whatIsIt:
      'Dünya Bossu (Kadim Felankor) 60 saniyelik hasar yarışıdır; ulaştığın kademeye göre Sandık, Altın, Efsun Tozu, Kadim Parça ve Kader Özü verir. Haftalık Yarık her ISO haftasında hem oyuncu hem düşman kurallarını değiştirir.',
    sources: [
      { name: 'Dünya Bossu', where: 'Komuta Merkezi → Etkinlik (Ücretsiz)', note: 'Son 5 koşu kaydedilir' },
      { name: 'Haftalık Yarık', where: 'Komuta Merkezi → Etkinlik (Ücretsiz)' },
      { name: 'Olay Odaları (8 Tür)', where: 'Normal boss kesimlerinde %40 şansla açılır' },
    ],
    howTo: [
      'Dünya Bossunda maksimum hasar için önce Boss Avı şablonunu yükleyip gir.',
      'Haftalık Yarıktaki özel bonuslara (Kritik, Yetenek, Saldırı Hızı, Can Çalma) göre buildini uyarla.',
      'Boss kestikten sonra açılan Kadim Demirci, Ruh Kuyusu, Lanetli Kütüphane ve Minyon Pusu gibi odalarda risk/ödül kararını ver.',
    ],
    tips: [
      'Dünya Bossu rekorunu Bulut sekmesinden canlı sıralamaya gönderebilirsin.',
    ],
  },
  v2_collection_daily: {
    id: 'v2_collection_daily',
    category: 'resources',
    title: 'Koleksiyon Vitrini & Günlük 3 Mini Hedef',
    subtitle: 'Kalıcı %25/50/75/100 kademe bonusları ve günlük seri ödülleri',
    accent: '#facc15',
    whatIsIt:
      'Unique Takılar, Eşya Setleri, Aspect Kodeksi, Kalıntılar, Yoldaşlar ve Unvanlardaki tamamlanma yüzdesi hesaplanır. %25 / %50 / %75 / %100 eşiklerinde kalıcı +% Hasar ve +% Altın kazanırsın. Günlük 3 Mini Hedef her gün (UTC) yenilenir.',
    sources: [
      { name: 'Koleksiyon & Günlük', where: 'Komuta Merkezi → Koleksiyon' },
    ],
    howTo: [
      'Farklı set, takı, aspect ve yoldaşları toplayarak genel yüzdeleri yükselt.',
      '50 canavar avlama, 5 boss ve 3 yükseltme hedeflerini tamamlayıp ödüllerini topla; 3’ünü de alınca seri (streak) +1 artar.',
    ],
    tips: [
      'Koleksiyon bonusları doğrudan savaş ve altın hesaplarına eklenir.',
    ],
  },
  v2_cloud_leaderboard: {
    id: 'v2_cloud_leaderboard',
    category: 'character',
    title: 'Bulut Kayıt & Canlı Online Sıralama',
    subtitle: 'Google girişiyle 4 yuvalı bulut yedekleme ve 4 kategorili liderlik tablosu',
    accent: '#38bdf8',
    whatIsIt:
      'Google hesabınla giriş yaparak oyun ilerlemeni 4 bulut yuvasına yedekleyip farklı cihazlardan geri yükleyebilirsin. Ayrıca Dünya Bossu, Kadim Kule, En Yüksek Kat ve Haftalık Yarık skorlarını canlı tabloya gönderebilirsin.',
    sources: [
      { name: 'Bulut & Sıralama', where: 'Komuta Merkezi → Bulut' },
    ],
    howTo: [
      '“Google ile Giriş Yap” butonuna basıp hesabını bağla.',
      'Bulut yuvalarından birine “Yedekle” veya kayıtlı bir yuvadan “Geri Yükle”.',
      'İstediğin zaman “Skorumu Gönder” butonuyla canlı sıralamadaki kaydını güncelle.',
    ],
    tips: [
      'Bulut eşitleme yalnızca sen butona bastığında çalışır; oyun sırasında kota harcamaz.',
    ],
  },
  v3_runewords: {
    id: 'v3_runewords',
    category: 'stones',
    title: 'Rün Kelimeleri (Diablo 2 Tarzı)',
    subtitle: 'Belirli soket taşlarını sırasıyla yerleştirip efsanevi güç uyandır',
    accent: '#a855f7',
    whatIsIt:
      'Ekipmanına belirtilen taş dizilimini tam sırasıyla yerleştirdiğinde gizli Rün Kelimesi otomatik olarak aktif olur ve doğrudan savaş istatistiklerine eklenir.',
    sources: [
      { name: 'Rün Kelimesi Listesi', where: 'Üst bar → V3 → Rün Kelimeleri' },
      { name: 'Gerekli Taşlar', where: 'Zindan kesimleri, Taş & Efsun Yarığı ve Taş Ocağı' },
    ],
    howTo: [
      'Hedeflediğin Rün Kelimesinin hangi ekipman yuvalarında çalıştığını kontrol et.',
      'Taş Ocağı → Taş Takma ekranından belirtilen taşları sırayla soketlere yerleştir.',
      'Aktifleşen Rün Kelimeleri V3 penceresinde yeşil “AKTİF” etiketiyle görünür.',
    ],
    tips: [
      'İlk 2-3 soketi doldurduğunda sıranın bozulmadığından emin ol; her farklı dizilim tek seferde karakterini dev güçlendirir.',
    ],
  },
  v3_cosmetics_season: {
    id: 'v3_cosmetics_season',
    category: 'character',
    title: 'Kanatlar, Hâleler, Silah Parlaması & Sezon 1 Pass',
    subtitle: 'Arenada canlı görünen görsel evrim ve 20 aşamalı Kızıl Tutulma sezonu',
    accent: '#f43f5e',
    whatIsIt:
      'Silahını +6 / +9 / +12 / +15 veya Evrim seviyesine çıkardığında arenada parlama rengi değişir. Açtığın Kanat ve Enerji Hâlelerini kuşanabilir, Sezon 1: Kızıl Tutulma Pass ile 20 kademeli ödül toplayabilirsin.',
    sources: [
      { name: 'Sezon XP', where: 'Normal canavar (+10), Elit (+25), Boss (+120), Yükseltme (+40), Günlük Hedef (+180), PvP (+35/+90), Lonca Bossu (+100)' },
      { name: 'Kozmetik Kilitleri', where: 'Kat 10, 25 Boss, Prestij, Sezon 10/15, Dünya Bossu 250K ve PvP 1100 ELO' },
    ],
    howTo: [
      'V3 → Kanat & Görünüm sekmesinden açılan kanat ve hâleleri kuşan.',
      'V3 → Sezon Pass sekmesinden dolan aşama ödüllerini topla; 10. aşama Hiçlik Kanatları, 15. aşama Kızıl Tutulma Hâlesi verir.',
    ],
    tips: [
      'Faz 2 Bosslar canları %50’ye indiğinde uyanıp arena atmosferini kızıla boyar; yüksek savunma ve can çalma bu aşamada kritik önem taşır.',
    ],
  },
  v3_guild_pvp: {
    id: 'v3_guild_pvp',
    category: 'combat',
    title: 'Online Lonca, Ortak Boss & Asenkron PvP Arenası',
    subtitle: 'Gerçek oyuncularla lonca baskını ve ELO dereceli düello ligi',
    accent: '#fbbf24',
    whatIsIt:
      'Google hesabınla bağlanıp yeni lonca kurabilir veya açık bir loncaya katılarak haftalık ortak Lonca Ejderhasına saldırabilirsin. Asenkron PvP Arenasında ise kayıtlı diğer oyunculara karşı tur bazlı düello edip ELO puanı ve Bronz→Efsane rütbesi kazanırsın.',
    sources: [
      { name: 'Online Lonca & Raid', where: 'V3 → Lonca (Online)' },
      { name: 'PvP Arenası', where: 'V3 → PvP Arenası' },
    ],
    howTo: [
      'Lonca sekmesinden bir lonca kur veya katıl; her 30 saniyede bir ortak bossa vurup altın ve Sezon XP kazan.',
      'Haftalık boss yenildiğinde “Zafer Ödülünü Al” ile +3 Sandık, +3 Kader Özü ve +10 Kadim Parça al.',
      'PvP sekmesinde “Savaşçımı Kaydet” ile anlık gücünü arenaya yansıt ve rakiplerle düello et.',
    ],
    tips: [
      'Düello sonuçları anında ELO puanını, galibiyet/mağlubiyet sayını ve Sezon XP’ni günceller.',
    ],
  },
  v4_town_acts: {
    id: 'v4_town_acts',
    category: 'resources',
    title: 'Kasaba İmparatorluğu & Bölge Haritası (V4)',
    subtitle: '5 üretken bina, kervan seferleri ve Act 1–5 itibar sistemi',
    accent: '#10b981',
    whatIsIt:
      'Maden Ocağı, Simya Laboratuvarı, Eğitim Alanı, Kervansaray ve Kraliyet Hazinesi ile çevrimdışı üretim ve 24 saate kadar offline sınır açarsın. Ayrıca Kat 1–100 arasındaki 5 bölgede itibar toplayıp kalıcı bonus kademeleri kazanırsın.',
    sources: [
      { name: 'Kasaba & Bölgeler', where: 'Üst bar → V4 → Kasaba / Bölgeler (1-5)' },
    ],
    howTo: [
      'Kraliyet Hazinesini yükselterek çevrimdışı kazanç süresini 8 saatten 24 saate çıkar.',
      'Kervansaray’dan 15dk / 1sa / 4sa sefer gönderip Sandık, Cor Draconis, Monster Stone ve Takı getir.',
      'Biriken üretimleri “Üretimleri Topla” veya oyuna döndüğünde açılan Detaylı Offline Raporundan al.',
    ],
    tips: [
      'Eğitim Alanı yedek grup üyelerine pasif EXP kazandırırken tüm gruba kalıcı hasar bonusu ekler.',
    ],
  },
  v4_forge_abyss: {
    id: 'v4_forge_abyss',
    category: 'blacksmith',
    title: 'Kadim Dövme & Sonsuz Uçurum (V4)',
    subtitle: 'Özel Mitik eşya üretimi ve kart seçmeli offline roguelite modu',
    accent: '#f97316',
    whatIsIt:
      'Kadim Dövme ile fazla Epik/Efsanevi/Mitik eşyalarını eritip Dövme Özütü çıkarır ve adını, yuvasını ve 4 efsununu kendin seçtiğin 4 soketli Mitik eşya döversin. Sonsuz Uçurum ise her 3 odada bir kart seçtiğin çevrimdışı roguelite modudur.',
    sources: [
      { name: 'Kadim Dövme & Uçurum', where: 'Üst bar → V4 → Kadim Dövme / Uçurum' },
    ],
    howTo: [
      'Uçurum koşusundan kazandığın Uçurum Parçalarını 6 kalıcı Uçurum Yadigârına yatır.',
      'Kendi dövdüğün 4 soketli Mitik eşyaya V3 Rün Kelimesi yerleştirip gücünü katla.',
    ],
    tips: [
      'Zorlanmaya başlarsan Uçurumda “Çekil” diyerek kazandığın parçaları güvenle alabilirsin.',
    ],
  },
  v4_arena_pets_auto: {
    id: 'v4_arena_pets_auto',
    category: 'combat',
    title: 'NPC Turnuva, Sürü Savunması, Pet Çiftliği & Oto-Beyin (V4)',
    subtitle: '12 yapay zekâ şampiyon, hibrit pet füzyonu ve tam çevrimdışı otomasyon',
    accent: '#38bdf8',
    whatIsIt:
      'İnternet yokken bile 12 NPC şampiyona karşı turnuvaya gir, Sürü Savunmasında dalga rekoru kır, petin için Tılsımlı Tasma & Pençe geliştir, hibrit pet füzyonları aç ve Oto-Beyin otomasyon kurallarını ayarla.',
    sources: [
      { name: 'Offline Modlar', where: 'Üst bar → V4 → NPC Turnuva / Pet Çiftliği / Oto-Beyin' },
      { name: 'PWA Kurulum', where: 'Üst menüdeki Yükle butonu (Chrome/Edge/iOS)' },
    ],
    howTo: [
      'Oto-Beyin sekmesinden Boss iksir eşiğini, çanta temizlik yüzdesini ve otomatik geri çekilmeyi aç.',
      'İki petini gerekli seviyeye getirip hibrit füzyon açarak kalıcı pasif bonusları birleştir.',
    ],
    tips: [
      'Oyunu telefonuna veya bilgisayarına PWA olarak kurup internetsiz tam ekran oynayabilirsin.',
    ],
  },
};

export const INFO_TOPIC_ORDER: InfoTopicId[] = [
  'materials_guide',
  'v4_town_acts',
  'v4_forge_abyss',
  'v4_arena_pets_auto',
  'v3_runewords',
  'v3_cosmetics_season',
  'v3_guild_pvp',
  'v2_loot_dps',
  'v2_presets',
  'v2_events_boss',
  'v2_collection_daily',
  'v2_cloud_leaderboard',
  'cross_biologist',
  'cross_alchemy',
  'cross_sash',
  'cross_unique',
  'cross_codex',
  'char_stats',
  'char_combat',
  'char_training',
  'char_pets',
  'char_quests',
  'deep_constellation',
  'deep_subclass',
  'deep_bestiary',
  'deep_relics',
  'deep_curses',
  'deep_tactics',
  'deep_titles',
  'skills',
  'inv_bag',
  'inv_equipped',
  'inv_chests',
  'inv_talismans',
  'inv_sebnemler',
  'bs_enchant',
  'bs_craft',
  'bs_transfer',
  'bs_mirror',
  'bs_alchemy',
  'bs_market',
  'bs_masterwork',
  'bs_imprint',
  'stone_fuse',
  'stone_socket',
  'stone_alchemy',
  'party',
  'prestige_dungeon',
  'prestige_character',
  'prestige_astral',
  'special_dungeons',
];
