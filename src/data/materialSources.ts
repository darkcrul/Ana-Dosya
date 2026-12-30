export interface MaterialSourceInfo {
  id: string;
  name: string;
  color: string;
  bestSources: string;
  tip: string;
  actionLabel: string;
  dest: 'special' | 'blacksmith' | 'stones' | 'arena' | 'omega';
}

export const MATERIAL_SOURCES: MaterialSourceInfo[] = [
  {
    id: 'iron_ore',
    name: 'Demir Cevheri',
    color: '#94a3b8',
    bestSources: 'Normal Zindan (Kat 1+), Eşya Parçalama',
    tip: 'Oto parçalama açıkken üst katlarda hızla birikir.',
    actionLabel: 'Arenaya Dön',
    dest: 'arena',
  },
  {
    id: 'arcane_dust',
    name: 'Büyü Özü & Efsun Tozu',
    color: '#38bdf8',
    bestSources: 'Taş & Efsun Yarığı, Sandıklar, Nadir+ Parçalama',
    tip: 'Kullanmadığın nadir eşyaları satmak yerine parçalamak çok daha verimli.',
    actionLabel: 'Özel Zindan',
    dest: 'special',
  },
  {
    id: 'ancient_fragment',
    name: 'Kadim Parça',
    color: '#f59e0b',
    bestSources: 'Kat 10/20/30… Bossları, Boss Rush, Kadim Kule',
    tip: 'Efsanevi/Mitik üretim ve çanta genişletmenin ana kaynağı.',
    actionLabel: 'Boss Rush',
    dest: 'special',
  },
  {
    id: 'rune_shards',
    name: 'Rün Özü',
    color: '#c084fc',
    bestSources: 'Düşük Kademe Taş Parçalama (K1–K4), Kademe+',
    tip: 'Taş Ocağı > Rün sekmesinden boşta kalan küçük taşları erit.',
    actionLabel: 'Taş Ocağı',
    dest: 'stones',
  },
  {
    id: 'cor_draconis',
    name: 'Cor Draconis & Old Unique',
    color: '#facc15',
    bestSources: 'Kaos Taşı İstila, Monster Stone, Ejderha Zindanı',
    tip: 'Kaos Taşı hazır olduğunda biletsiz ücretsiz ganimet verir.',
    actionLabel: 'Özel Zindan',
    dest: 'special',
  },
  {
    id: 'gem_essence',
    name: 'Taş Özü & Karanlık Mühür',
    color: '#fb7185',
    bestSources: 'Avcılık Kontratları, Günlük Hedefler, Ustalık Ödülleri',
    tip: 'Karanlık Mühürleri yalnızca son seviye silah/zırhta kullan.',
    actionLabel: 'Gelişim Merkezi',
    dest: 'omega',
  },
];
