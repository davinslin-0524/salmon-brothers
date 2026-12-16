import {
  ActiveElementSet,
  CalamityDef,
  CalamityId,
  CharacterDef,
  CharacterId,
  DevilPactDef,
  DevilPactId,
  DifficultyDef,
  DifficultyTier,
  ElementSetDef,
  EliteAffix,
  GoldenEggStats,
  ItemDef,
  ItemId,
  PetDef,
  PetId,
  PlayerProfile,
  RelicDef,
  RelicId,
  SkinDef,
  SkinId,
  StageDef,
  UpgradeKey,
  WeaponDef,
  WeaponElement,
  WeaponIconShape,
  WeaponId,
  WeaponPattern,
} from './types';

export const STAGE_DURATION_SECONDS = 10 * 60; // 10 minutes = 600 seconds!
export const MINI_BOSS_INTERVAL_SECONDS = 120; // Mini-Bosses arrive every 2 minutes: 02:00, 04:00, 06:00, 08:00!
export const MAX_WEAPON_SLOTS = 6;
export const MAX_BASE_WEAPON_LEVEL = 5;
export const MAX_SUPER_WEAPON_LEVEL = 10;
export const MAX_WEAPON_LEVEL = 10;
export const MAX_ITEM_SLOTS = 3;

// Challenging Roguelike XP Curve: brisk early levels, steep strategic mid/late climb!
export function calcNextLevelXp(level: number): number {
  if (level <= 1) return 32;
  return Math.round(30 + level * 22 + Math.pow(level, 2.18) * 3.2);
}

// 5 Escalating Difficulty Tiers (unlock each next tier by clearing the previous tier on that stage!)
export const DIFFICULTIES: DifficultyDef[] = [
  {
    tier: 1,
    name: '普通難度',
    shortName: '普通',
    icon: '⭐',
    color: '#4ade80',
    hpMult: 1.0,
    speedMult: 1.0,
    spawnMult: 1.0,
    goldMult: 1.0,
    description: '標準冒險節奏，熟悉武器融合與地形走位。',
  },
  {
    tier: 2,
    name: '困難難度',
    shortName: '困難',
    icon: '🔥',
    color: '#facc15',
    hpMult: 1.45,
    speedMult: 1.12,
    spawnMult: 1.15,
    goldMult: 1.35,
    description: '怪物血量 ×1.45、移速 +12%、數量 +15%｜金幣 ×1.35（破關解鎖虛空造型！）',
  },
  {
    tier: 3,
    name: '噩夢難度',
    shortName: '噩夢',
    icon: '💀',
    color: '#fb923c',
    hpMult: 2.0,
    speedMult: 1.22,
    spawnMult: 1.28,
    goldMult: 1.75,
    description: '怪物血量 ×2.0、移速 +22%、數量 +28%｜金幣 ×1.75',
  },
  {
    tier: 4,
    name: '地獄難度',
    shortName: '地獄',
    icon: '😈',
    color: '#f43f5e',
    hpMult: 2.8,
    speedMult: 1.32,
    spawnMult: 1.4,
    goldMult: 2.25,
    description: '怪物血量 ×2.8、移速 +32%、數量 +40%｜金幣 ×2.25',
  },
  {
    tier: 5,
    name: '深淵極限',
    shortName: '深淵',
    icon: '👑',
    color: '#c084fc',
    hpMult: 3.8,
    speedMult: 1.42,
    spawnMult: 1.5,
    goldMult: 3.0,
    description: '怪物血量 ×3.8、移速 +42%、數量 +50%｜金幣 ×3.0（終極王者試煉！）',
  },
];

export function getDifficultyDef(tier?: number): DifficultyDef {
  const clamped = Math.max(1, Math.min(5, Math.round(tier || 1))) as DifficultyTier;
  return DIFFICULTIES[clamped - 1] ?? DIFFICULTIES[0];
}

// 5 Stackable Hardcore Calamity Modifiers (Heat System: +30% Gold per selected modifier!)
export const CALAMITIES: CalamityDef[] = [
  {
    id: 'brutal_hits',
    name: '無情重擊',
    icon: '💀',
    color: '#ef4444',
    goldBonusPct: 30,
    description: '受傷無敵時間減半，且普通怪物接觸傷害變為 2♥！',
  },
  {
    id: 'twin_bosses',
    name: '雙倍首領',
    icon: '👑',
    color: '#c084fc',
    goldBonusPct: 30,
    description: '每 2 分鐘一次降臨 2 隻不同小 Boss 聯手夾擊！',
  },
  {
    id: 'no_healing',
    name: '禁藥試煉',
    icon: '🚫',
    color: '#f97316',
    goldBonusPct: 30,
    description: '怪物、寶箱與升級選項完全不再提供回血道具！',
  },
  {
    id: 'hyper_bullets',
    name: '極速狂潮',
    icon: '🌪️',
    color: '#38bdf8',
    goldBonusPct: 30,
    description: '全體怪物移動速度 +25%、首領與衝鋒技能冷卻加快 40%！',
  },
  {
    id: 'four_slots',
    name: '裝備封鎖',
    icon: '⏳',
    color: '#eab308',
    goldBonusPct: 30,
    description: '武器格上限縮減為 4 格，極限考驗融合與流派構築！',
  },
];

export function getCalamityGoldMult(calamities?: CalamityId[]): number {
  const n = calamities?.length ?? 0;
  return 1 + n * 0.3;
}

export const ELITE_AFFIX_META: Record<
  EliteAffix,
  { icon: string; name: string; color: string }
> = {
  armored: { icon: '🛡️', name: '重甲', color: '#94a3b8' },
  explosive: { icon: '💥', name: '自爆', color: '#f97316' },
  healer: { icon: '💚', name: '治療', color: '#4ade80' },
  charger: { icon: '⚡', name: '衝鋒', color: '#ef4444' },
};

// 7 Visual Cosmetic Themes (Purely visual — ZERO stat bonuses! Unlocked exclusively per character!)
export const SKINS: Record<SkinId, SkinDef> = {
  classic: {
    id: 'classic',
    name: '經典原版',
    icon: '🎨',
    cost: 0,
    unlockHint: '預設解鎖',
    primary: '#3b82f6',
    secondary: '#1d4ed8',
    accent: '#facc15',
    auraColor: 'transparent',
    description: '角色最經典的原版冒險服裝。',
  },
  sakura: {
    id: 'sakura',
    name: '櫻花祭典',
    icon: '🌸',
    cost: 200,
    unlockHint: '通關隨機掉落，或 200 G 直接解鎖',
    primary: '#f472b6',
    secondary: '#db2777',
    accent: '#fce7f3',
    auraColor: 'rgba(244, 114, 182, 0.35)',
    description: '粉櫻祭典華服，頭頂飄落浪漫櫻花飾！',
  },
  crimson: {
    id: 'crimson',
    name: '烈焰騎士',
    icon: '🔥',
    cost: 350,
    unlockHint: '通關隨機掉落，或 350 G 直接解鎖',
    primary: '#dc2626',
    secondary: '#991b1b',
    accent: '#facc15',
    auraColor: 'rgba(249, 115, 22, 0.35)',
    description: '熾熱紅金戰甲配色，周身環繞烈焰微光！',
  },
  frost: {
    id: 'frost',
    name: '永冬冰晶',
    icon: '❄️',
    cost: 350,
    unlockHint: '通關隨機掉落，或 350 G 直接解鎖',
    primary: '#38bdf8',
    secondary: '#0284c7',
    accent: '#e0f2fe',
    auraColor: 'rgba(56, 189, 248, 0.36)',
    description: '純白冰雪結晶禮裝，散發寒霜晶芒！',
  },
  cyber: {
    id: 'cyber',
    name: '霓虹賽博',
    icon: '⚡',
    cost: 500,
    unlockHint: '通關隨機掉落，或 500 G 直接解鎖',
    primary: '#06b6d4',
    secondary: '#7c3aed',
    accent: '#22d3ee',
    auraColor: 'rgba(34, 211, 238, 0.36)',
    description: '未來電光霓虹塗裝＋賽博光環特效！',
  },
  void: {
    id: 'void',
    name: '終界虛空',
    icon: '🌌',
    cost: 650,
    unlockHint: '通關隨機掉落，或 650 G 直接解鎖',
    primary: '#7e22ce',
    secondary: '#1e1b4b',
    accent: '#e879f9',
    auraColor: 'rgba(192, 132, 252, 0.4)',
    description: '黑曜終界星塵戰衣，散發神祕星空靈氣！',
  },
  golden: {
    id: 'golden',
    name: '黃金傳說',
    icon: '👑',
    cost: 800,
    unlockHint: '通關隨機掉落，或 800 G 直接解鎖',
    primary: '#eab308',
    secondary: '#a16207',
    accent: '#fef08a',
    auraColor: 'rgba(250, 204, 21, 0.42)',
    description: '閃耀純金皇家禮裝＋頭頂王者皇冠！',
  },
};

export const SKIN_LIST: SkinDef[] = [
  SKINS.classic,
  SKINS.sakura,
  SKINS.crimson,
  SKINS.frost,
  SKINS.cyber,
  SKINS.void,
  SKINS.golden,
];

export const COLLECTIBLE_SKIN_IDS: SkinId[] = ['sakura', 'crimson', 'frost', 'cyber', 'void', 'golden'];

// Exclusive themed Skin names for every single character (9 × 6 = 54 collectible exclusive skins!)
export const CHARACTER_SKIN_NAMES: Record<CharacterId, Record<SkinId, string>> = {
  lin_salmon: {
    classic: '經典探險裝',
    sakura: '鮭魚櫻花劍士',
    crimson: '炙燒炎龍盔甲',
    frost: '冰海極光鮭',
    cyber: '賽博鮭魚機甲',
    void: '星界虛空鮭',
    golden: '黃金鮭魚王',
  },
  lin_enyu: {
    classic: '經典大頭裝',
    sakura: '櫻花可愛弟',
    crimson: '紅蓮暴走弟',
    frost: '冰雪小企鵝',
    cyber: '霓虹電音弟',
    void: '銀河夢遊者',
    golden: '黃金淚王冠',
  },
  lin_dad: {
    classic: '經典法師袍',
    sakura: '櫻風大魔導',
    crimson: '烈焰賢者袍',
    frost: '寒冰大長老',
    cyber: '科技眼鏡俠',
    void: '虛空星辰法師',
    golden: '黃金屠龍法皇',
  },
  lin_mom: {
    classic: '紫金聖光牧師裝',
    sakura: '櫻花優雅牧師',
    crimson: '烈焰聖光神官',
    frost: '冰雪女王神官',
    cyber: '賽博聖光女祭司',
    void: '星空守護神官',
    golden: '黃金聖光大祭司',
  },
  uncle_rourou: {
    classic: '翡翠吟遊詩人裝',
    sakura: '櫻花大富翁詩人',
    crimson: '紅盤漲停詩人',
    frost: '冰點抄底琴師',
    cyber: '量子電音詩人',
    void: '虛空星琴樂師',
    golden: '黃金傳奇吟遊皇',
  },
  uncle_ashe: {
    classic: '翡翠森林遊俠裝',
    sakura: '櫻林神箭遊俠',
    crimson: '赤焰獵手披風',
    frost: '極地雪原遊俠',
    cyber: '霓虹光箭遊俠',
    void: '暗影星弓遊俠',
    golden: '黃金森林射神',
  },
  uncle_alin: {
    classic: '星月大魔導師裝',
    sakura: '櫻花星辰魔導',
    crimson: '緋紅炎星法師',
    frost: '寒霜星月大法師',
    cyber: '賽博量子魔導師',
    void: '虛空星界大法皇',
    golden: '黃金星辰至尊法皇',
  },
  uncle_jianda: {
    classic: '銀甲羽盔聖騎士裝',
    sakura: '櫻花銀甲聖騎士',
    crimson: '烈焰羽盔騎士團長',
    frost: '寒冰聖盾騎士',
    cyber: '賽博合金聖騎士',
    void: '星界黑曜羽騎士',
    golden: '黃金聖光大騎士長',
  },
  uncle_lanzai: {
    classic: '雙刃戰斧狂戰裝',
    sakura: '櫻花狂戰勇士',
    crimson: '麻辣炎斧霸主',
    frost: '極地冰斧戰神',
    cyber: '賽博雷斧狂戰',
    void: '吞星虛空斧王',
    golden: '黃金維京戰斧皇',
  },
};

export function getCharacterSkinName(charId: CharacterId, skinId: SkinId): string {
  return CHARACTER_SKIN_NAMES[charId]?.[skinId] ?? SKINS[skinId]?.name ?? '經典原版';
}

export const TOTAL_COLLECTIBLE_SKINS = 9 * COLLECTIBLE_SKIN_IDS.length;

export function getCharUnlockedSkins(
  unlockedCharSkins: Record<string, SkinId[]> | undefined,
  charId: CharacterId
): SkinId[] {
  const list = unlockedCharSkins?.[charId];
  if (!list || list.length === 0) return ['classic'];
  return list.includes('classic') ? list : ['classic', ...list];
}

export function countCollectedExclusiveSkins(
  unlockedCharSkins: Record<string, SkinId[]> | undefined
): number {
  if (!unlockedCharSkins) return 0;
  let total = 0;
  for (const list of Object.values(unlockedCharSkins)) {
    if (Array.isArray(list)) {
      total += list.filter((s) => s !== 'classic').length;
    }
  }
  return total;
}

export const CHARACTERS: Record<CharacterId, CharacterDef> = {
  lin_dad: {
    id: 'lin_dad',
    name: '林爸爸',
    title: '家中的支柱',
    personality: '兩兄弟的爸爸，個性冷靜、沉穩可靠',
    specialText: '初始金錢 +20%，每次升級拿到金錢 +10%',
    partnerText: '夥伴技能：每 15 秒發放零用錢金幣，並幫忙自動撿取周圍金幣與攻擊怪物',
    primaryColor: '#9333ea',
    accentColor: '#facc15',
    skinColor: '#f8d7be',
    hairColor: '#1f1916',
    starterWeapon: 'anvil_drop',
    baseHp: 13,
    baseAttackPct: 100,
    baseDefense: 22,
    baseSpeedPct: 96,
  },
  lin_salmon: {
    id: 'lin_salmon',
    name: '林鮭魚',
    title: '聰明的哥哥',
    personality: '兄弟中的哥哥，個性溫和但頭腦聰明',
    specialText: '每次選擇武器多 1 個選項可選（升級變成 4 選 1！）',
    partnerText: '夥伴技能：自動發射追蹤附魔箭支援，並讓全隊獲得經驗值 +10%',
    primaryColor: '#3b82f6',
    accentColor: '#facc15',
    skinColor: '#f6d2b6',
    hairColor: '#1f1916',
    starterWeapon: 'diamond_sword',
    baseHp: 10,
    baseAttackPct: 105,
    baseDefense: 10,
    baseSpeedPct: 103,
  },
  lin_enyu: {
    id: 'lin_enyu',
    name: '林恩宇',
    title: '愛哭的弟弟',
    personality: '兄弟中的弟弟，個性活潑但很愛哭',
    specialText: '每 20 秒可施放大招「爆哭淚海」，瞬間清除全場小怪！',
    partnerText: '夥伴技能：每 20 秒自動釋放小型哭哭淚波，擊退並重創周圍小怪',
    primaryColor: '#22c55e',
    accentColor: '#f97316',
    skinColor: '#f7d2b0',
    hairColor: '#f97316',
    starterWeapon: 'ice_bow',
    baseHp: 8,
    baseAttackPct: 112,
    baseDefense: 5,
    baseSpeedPct: 106,
  },
  lin_mom: {
    id: 'lin_mom',
    name: '林媽媽',
    title: '家裡的守護神',
    personality: '兩兄弟的媽媽，每天被弟弟都快搞瘋',
    specialText: '每 30 秒回復 1% 血量（至少 +1♥），並展開 1 秒無敵護罩！',
    partnerText: '夥伴技能：每 30 秒替主角回血 +1♥ 並張開 1 秒母愛無敵護罩',
    primaryColor: '#ec4899',
    accentColor: '#fbcfe8',
    skinColor: '#f8d5b8',
    hairColor: '#4a2511',
    starterWeapon: 'fire_staff',
    baseHp: 12,
    baseAttackPct: 95,
    baseDefense: 25,
    baseSpeedPct: 100,
  },
  uncle_rourou: {
    id: 'uncle_rourou',
    name: '肉肉叔叔',
    title: '投資達人',
    personality: '林爸爸的同學，眼光精準的投資達人',
    specialText: '每 20 秒消耗 1% 金錢，釋放一次大範圍「撒幣股海」AOE 技能！',
    partnerText: '夥伴技能：每 24 秒發動撒幣震波轟炸周圍敵人（不扣主角金錢）',
    primaryColor: '#eab308',
    accentColor: '#fef08a',
    skinColor: '#f3c69f',
    hairColor: '#27272a',
    starterWeapon: 'emerald_turret',
    baseHp: 9,
    baseAttackPct: 115,
    baseDefense: 8,
    baseSpeedPct: 100,
  },
  uncle_ashe: {
    id: 'uncle_ashe',
    name: '阿蛇叔叔',
    title: '冬眠達人',
    personality: '林爸爸的同學，平常最愛冬眠睡覺',
    specialText: '進入「❄️ 冬季區塊」時，攻擊力與移動速度都會增加 10%！',
    partnerText: '夥伴技能：發射劇毒寒冰箭，在冬季區塊傷害與射速大幅強化',
    primaryColor: '#16a34a',
    accentColor: '#86efac',
    skinColor: '#ebd0b0',
    hairColor: '#14532d',
    starterWeapon: 'potion_flask',
    baseHp: 11,
    baseAttackPct: 102,
    baseDefense: 18,
    baseSpeedPct: 94,
  },
  uncle_alin: {
    id: 'uncle_alin',
    name: '阿麟叔叔',
    title: '四寶爸',
    personality: '林爸爸的同學，精力滿滿的四寶爸',
    specialText: '每 30 秒召喚四寶小孩衝鋒四方，發動超猛連環 AOE 攻擊！',
    partnerText: '夥伴技能：每 32 秒召喚四寶小孩輪番衝擊周圍怪物',
    primaryColor: '#f97316',
    accentColor: '#fed7aa',
    skinColor: '#f1c29b',
    hairColor: '#3f2e21',
    starterWeapon: 'creeper_missile',
    baseHp: 12,
    baseAttackPct: 106,
    baseDefense: 15,
    baseSpeedPct: 102,
  },
  uncle_jianda: {
    id: 'uncle_jianda',
    name: '建達叔叔',
    title: '籃球達人',
    personality: '林爸爸的同學，腳步靈活的籃球達人',
    specialText: '初始移動速度 +10%，全場走位最流暢！',
    partnerText: '夥伴技能：替全隊提供 +5% 移速光環，並以高速彈跳球支援攻擊',
    primaryColor: '#dc2626',
    accentColor: '#fca5a5',
    skinColor: '#e9b88e',
    hairColor: '#18181b',
    starterWeapon: 'slime_cannon',
    baseHp: 9,
    baseAttackPct: 98,
    baseDefense: 8,
    baseSpeedPct: 110,
  },
  uncle_lanzai: {
    id: 'uncle_lanzai',
    name: '藍仔叔叔',
    title: '重量級吃貨',
    personality: '林爸爸的同學，愛吃所以比較胖!?',
    specialText: '初始移動速度 -15%，但攻擊 +10%、高血高防重裝坦克！',
    partnerText: '夥伴技能：替全隊提供 +5% 攻擊光環，並發射重量級爆破重擊彈',
    primaryColor: '#2563eb',
    accentColor: '#93c5fd',
    skinColor: '#f5caa3',
    hairColor: '#1e293b',
    starterWeapon: 'tnt_launcher',
    baseHp: 15,
    baseAttackPct: 110,
    baseDefense: 28,
    baseSpeedPct: 85,
  },
};

export const CHARACTER_LIST: CharacterDef[] = [
  CHARACTERS.lin_salmon,
  CHARACTERS.lin_enyu,
  CHARACTERS.lin_dad,
  CHARACTERS.lin_mom,
  CHARACTERS.uncle_rourou,
  CHARACTERS.uncle_ashe,
  CHARACTERS.uncle_alin,
  CHARACTERS.uncle_jianda,
  CHARACTERS.uncle_lanzai,
];

// === Family & Friends Duo Synergy System ===
export function getPairSynergy(
  a: CharacterId,
  b: CharacterId
): import('./types').SynergyDef {
  const pair = new Set<CharacterId>([a, b]);
  const isUncle = (id: CharacterId) => id.startsWith('uncle_');
  const isParent = (id: CharacterId) => id === 'lin_dad' || id === 'lin_mom';
  const isBro = (id: CharacterId) => id === 'lin_salmon' || id === 'lin_enyu';

  if (pair.has('lin_salmon') && pair.has('lin_enyu')) {
    return {
      id: 'brothers_bond',
      name: '兄弟同心',
      icon: '🤝',
      color: '#38bdf8',
      description: '全武器暴擊率 +15%，林恩宇大招冷卻 -3 秒！',
    };
  }
  if (pair.has('lin_dad') && pair.has('lin_mom')) {
    return {
      id: 'parents_might',
      name: '父母威嚴',
      icon: '👑',
      color: '#f472b6',
      description: '開局最大血量 +3♥，並展開 4 秒開局無敵護罩！',
    };
  }
  if (isUncle(a) && isUncle(b)) {
    return {
      id: 'uncles_party',
      name: '同學會熱炒',
      icon: '🍻',
      color: '#facc15',
      description: '金錢獲取 +25%，所有武器攻擊範圍 +20%！',
    };
  }
  if ((isParent(a) && isBro(b)) || (isParent(b) && isBro(a))) {
    return {
      id: 'family_outing',
      name: '親子出遊',
      icon: '👨‍👦',
      color: '#4ade80',
      description: '經驗值獲取 +15%，AI 夥伴攻擊速度 +35%！',
    };
  }
  if ((isBro(a) && isUncle(b)) || (isBro(b) && isUncle(a))) {
    return {
      id: 'uncle_nephew',
      name: '叔叔帶姪子',
      icon: '🏀',
      color: '#fb923c',
      description: '移動速度 +8%，所有武器攻擊力 +8%！',
    };
  }
  return {
    id: 'old_classmates',
    name: '老同學相挺',
    icon: '🎉',
    color: '#c084fc',
    description: '開局額外獲得 +100 金幣，全武器冷卻縮短 6%！',
  };
}

// === 24 Base Weapons (Strictly 12 Exclusive Paired Fusion Groups — No Cross-Group Fusion!) ===
type BaseWeaponSpec = Omit<WeaponDef, 'isSuper' | 'pairPartnerId' | 'recipe' | 'elements'>;

const BASE_WEAPONS_RAW: BaseWeaponSpec[] = [
  // Group 1: 光刃組
  {
    id: 'diamond_sword',
    name: '鑽石像素劍',
    pairGroup: '光刃組',
    styleTag: '鞭子・水平開路',
    description: '往面向水平微上揮出寬廣劍氣開路並強力推開眼前敵人，升級解鎖前後連段揮擊！',
    color: '#38e8d8',
    accentColor: '#a6fff8',
    baseDamage: 27,
    baseCooldown: 0.98,
    range: 195,
    pattern: 'whip',
    iconShape: 'sword',
  },
  {
    id: 'redstone_laser',
    name: '紅石雷電戒',
    pairGroup: '光刃組',
    styleTag: '雷電戒指・天降落雷',
    description: '隨機對畫面上的敵人降下高傷害單點／小範圍紅石落雷，精準點殺威脅目標！',
    color: '#ff2442',
    accentColor: '#ff9aa8',
    baseDamage: 34,
    baseCooldown: 1.5,
    range: 490,
    pattern: 'lightning',
    iconShape: 'crossbow',
  },

  // Group 2: 冰火組 (雙槍紅／藍 → 菲拉吉光束)
  {
    id: 'fire_staff',
    name: '烈焰紅槍弩',
    pairGroup: '冰火組',
    styleTag: '紅槍・對角連射',
    description: '雙槍（紅槍）朝右上與左下對角射出高威熾焰彈道，與藍槍合體進化為旋轉光束「菲拉吉」！',
    color: '#ff5d22',
    accentColor: '#ffd24c',
    baseDamage: 22,
    baseCooldown: 0.96,
    range: 460,
    pattern: 'dual_pistol_a',
    iconShape: 'crossbow',
  },
  {
    id: 'ice_bow',
    name: '寒冰藍槍弓',
    pairGroup: '冰火組',
    styleTag: '藍槍・對角冰射',
    description: '雙槍（藍槍）朝左上與右下對角射出穿透寒冰彈道並減速，與紅槍合體進化為光束「菲拉吉」！',
    color: '#52c7ff',
    accentColor: '#d9f6ff',
    baseDamage: 21,
    baseCooldown: 0.96,
    range: 460,
    pattern: 'dual_pistol_b',
    iconShape: 'bow',
    slow: true,
  },

  // Group 3: 爆破組
  {
    id: 'tnt_launcher',
    name: '符文爆破戰棒',
    pairGroup: '爆破組',
    styleTag: '符文追蹤・反彈穿透',
    description: '朝隨機方向射出可穿透敵人的符文爆彈，碰到螢幕邊緣或場景障礙會持續高速反彈！',
    color: '#e53935',
    accentColor: '#fde047',
    baseDamage: 27,
    baseCooldown: 1.45,
    range: 420,
    pattern: 'runetracer',
    iconShape: 'tnt',
  },
  {
    id: 'creeper_missile',
    name: '苦力怕聖經環',
    pairGroup: '爆破組',
    styleTag: '國王聖經・環繞護身',
    description: '如國王聖經般在角色周圍旋轉攻擊並強力擊退貼身怪物，進化為常駐雙環「邪惡晚禱」！',
    color: '#4caf50',
    accentColor: '#b9f6ca',
    baseDamage: 22,
    baseCooldown: 0.9,
    range: 150,
    pattern: 'orbital',
    iconShape: 'flail',
  },

  // Group 4: 虛空組
  {
    id: 'anvil_drop',
    name: '虛空魔力戰槌',
    pairGroup: '虛空組',
    styleTag: '魔力之歌・左右音波',
    description: '向角色左右兩側釋放寬廣橫向音波區域，具備穿透與強力擊退，清橫向怪群極順手！',
    color: '#788496',
    accentColor: '#cfd8e3',
    baseDamage: 28,
    baseCooldown: 1.42,
    range: 420,
    pattern: 'song_of_mana',
    iconShape: 'hammer',
  },
  {
    id: 'ender_boomerang',
    name: '終界十字迴旋鏢',
    pairGroup: '虛空組',
    styleTag: '十字架・折返穿透',
    description: '朝最近敵人丟出一段距離後折返並持續高速飛行、無限穿透往返敵群！',
    color: '#a855f7',
    accentColor: '#e9d5ff',
    baseDamage: 24,
    baseCooldown: 1.3,
    range: 440,
    pattern: 'cross_boomerang',
    iconShape: 'shuriken',
  },

  // Group 5: 深海組
  {
    id: 'trident_spear',
    name: '海洋三叉飛刃',
    pairGroup: '深海組',
    styleTag: '飛刀・走位直線',
    description: '朝角色目前移動的直線方向高速連擲三叉飛刃，高單體爆發、配合走位精準點殺！',
    color: '#06b6d4',
    accentColor: '#a5f3fc',
    baseDamage: 26,
    baseCooldown: 0.95,
    range: 460,
    pattern: 'knife_line',
    iconShape: 'trident',
  },
  {
    id: 'potion_flask',
    name: '深海聖水瓶',
    pairGroup: '深海組',
    styleTag: '聖水・持續水窪',
    description: '在畫面隨機位置投擲聖水生成持續傷害水窪，升級擴大範圍；進化為向角色聚攏的「拉博拉」！',
    color: '#84cc16',
    accentColor: '#d9f99d',
    baseDamage: 20,
    baseCooldown: 1.48,
    range: 380,
    pattern: 'santa_water',
    iconShape: 'potion',
    slow: true,
  },

  // Group 6: 死神組
  {
    id: 'wither_scythe',
    name: '凋零高拋戰斧',
    pairGroup: '死神組',
    styleTag: '斧頭・高拋貫穿',
    description: '往上方猛力拋出迴旋黑曜戰斧再重落劈斬，大弧線拋物線高穿透收割逼近怪群！',
    color: '#94a3b8',
    accentColor: '#f8fafc',
    baseDamage: 34,
    baseCooldown: 1.45,
    range: 360,
    pattern: 'axe_arc',
    iconShape: 'hook',
  },
  {
    id: 'amethyst_shard',
    name: '黑白雙鴿羽刃',
    pairGroup: '死神組',
    styleTag: '黑白鴿子・雙翼掃射',
    description: '黑白雙翼各自往不同方向輪轉射出密集羽彈，火力覆蓋面廣，進化後合體為全場「破壞者」！',
    color: '#d946ef',
    accentColor: '#f5d0fe',
    baseDamage: 20,
    baseCooldown: 1.1,
    range: 460,
    pattern: 'twin_doves',
    iconShape: 'crystal',
  },

  // Group 7: 彈幕組
  {
    id: 'emerald_turret',
    name: '綠寶石魔導槍',
    pairGroup: '彈幕組',
    styleTag: '魔杖・鎖近穿透',
    description: '自動鎖定距離最近的敵人連射魔導彈道，升級增加連發與穿透，點殺極穩！',
    color: '#10b981',
    accentColor: '#a7f3d0',
    baseDamage: 22,
    baseCooldown: 0.92,
    range: 480,
    pattern: 'magic_wand',
    iconShape: 'spear',
  },
  {
    id: 'slime_cannon',
    name: '符文彈射指虎',
    pairGroup: '彈幕組',
    styleTag: '符文追蹤・障礙反彈',
    description: '朝隨機方向射出可穿透敵人的符文彈幕，碰螢幕邊緣或場景障礙自動反彈，進化為「沒有未來」！',
    color: '#22c55e',
    accentColor: '#bbf7d0',
    baseDamage: 24,
    baseCooldown: 1.32,
    range: 440,
    pattern: 'runetracer',
    iconShape: 'knuckle',
  },

  // Group 8: 雷霆組
  {
    id: 'thunder_axe',
    name: '雷神高拋戰鉞',
    pairGroup: '雷霆組',
    styleTag: '斧頭・拋物穿透',
    description: '往上方拋出金色雙刃迴旋戰鉞再落下，高拋物線＋強力穿透劈裂成群逼近的敵人！',
    color: '#facc15',
    accentColor: '#fef9c3',
    baseDamage: 36,
    baseCooldown: 1.5,
    range: 380,
    pattern: 'axe_arc',
    iconShape: 'axe',
  },
  {
    id: 'magnet_coil',
    name: '雷霆電擊戒',
    pairGroup: '雷霆組',
    styleTag: '雷電戒指・高壓落雷',
    description: '隨機對畫面上的敵人降下高單點／小範圍雷擊，進化為連續雙重劈擊的「雷環」！',
    color: '#38bdf8',
    accentColor: '#e0f2fe',
    baseDamage: 32,
    baseCooldown: 1.42,
    range: 490,
    pattern: 'lightning',
    iconShape: 'crossbow',
    slow: true,
  },

  // Group 9: 星辰組
  {
    id: 'star_wand',
    name: '星辰奧術魔杖',
    pairGroup: '星辰組',
    styleTag: '魔杖・鎖近連射',
    description: '自動鎖定最近敵人快速連發星辰彈道，升級提升穿透與彈數，對單與控場極穩定！',
    color: '#818cf8',
    accentColor: '#e0e7ff',
    baseDamage: 23,
    baseCooldown: 0.95,
    range: 480,
    pattern: 'magic_wand',
    iconShape: 'staff',
  },
  {
    id: 'moon_chakram',
    name: '弦月十字飛輪',
    pairGroup: '星辰組',
    styleTag: '十字架・迴旋折返',
    description: '朝最近敵人擲出銀月十字輪，飛抵遠端後折返貫穿回掃，中遠距離橫掃極強！',
    color: '#60a5fa',
    accentColor: '#dbeafe',
    baseDamage: 25,
    baseCooldown: 1.28,
    range: 450,
    pattern: 'cross_boomerang',
    iconShape: 'shuriken',
  },

  // Group 10: 森羅組
  {
    id: 'thorn_whip',
    name: '荊棘毒藤鞭',
    pairGroup: '森羅組',
    styleTag: '鞭子・開路緩速',
    description: '往面向水平微上揮出翠綠荊棘長鞭，推開眼前敵群並附加緩速毒刺！',
    color: '#16a34a',
    accentColor: '#86efac',
    baseDamage: 25,
    baseCooldown: 1.0,
    range: 200,
    pattern: 'whip',
    iconShape: 'whip',
    slow: true,
  },
  {
    id: 'spore_bomb',
    name: '森羅聖水瓶',
    pairGroup: '森羅組',
    styleTag: '聖水・聚能領域',
    description: '在畫面隨機位置生成發光聖泉水窪造成持續傷害與減速，進化為向角色聚攏的「拉博拉」！',
    color: '#a3e635',
    accentColor: '#ecfccb',
    baseDamage: 21,
    baseCooldown: 1.46,
    range: 380,
    pattern: 'santa_water',
    iconShape: 'potion',
    slow: true,
  },

  // Group 11: 熔鍛組
  {
    id: 'magma_hammer',
    name: '熔岩魔力戰槌',
    pairGroup: '熔鍛組',
    styleTag: '魔力之歌・烈焰音波',
    description: '向角色左右兩側釋放熾熱橫向音波區域，穿透並擊退怪群；進化為超廣域「曼納加」！',
    color: '#ea580c',
    accentColor: '#fed7aa',
    baseDamage: 30,
    baseCooldown: 1.45,
    range: 420,
    pattern: 'song_of_mana',
    iconShape: 'hammer',
  },
  {
    id: 'blaze_chakram',
    name: '烈焰聖經火輪',
    pairGroup: '熔鍛組',
    styleTag: '國王聖經・炎輪護盾',
    description: '召喚燃燒聖環火輪高速環繞周身，強力近身防禦、擊退並貼身清怪！',
    color: '#f97316',
    accentColor: '#fef08a',
    baseDamage: 23,
    baseCooldown: 0.92,
    range: 155,
    pattern: 'orbital',
    iconShape: 'knuckle',
  },

  // Group 12: 幻影組
  {
    id: 'frost_dagger',
    name: '寒霜連發匕首',
    pairGroup: '幻影組',
    styleTag: '飛刀・直線高傷',
    description: '朝角色目前移動的直線方向極速連射匕首，單體傷害超高，走位狙擊怪群爽感十足！',
    color: '#67e8f9',
    accentColor: '#ecfeff',
    baseDamage: 24,
    baseCooldown: 0.85,
    range: 460,
    pattern: 'knife_line',
    iconShape: 'dagger',
    slow: true,
  },
  {
    id: 'prism_orb',
    name: '稜鏡魔導法杖',
    pairGroup: '幻影組',
    styleTag: '魔杖・鎖近光束',
    description: '自動鎖定最近敵人連發稜鏡穿透光彈，對付單體菁英與前方怪群極為穩定！',
    color: '#f472b6',
    accentColor: '#fce7f3',
    baseDamage: 23,
    baseCooldown: 0.95,
    range: 480,
    pattern: 'magic_wand',
    iconShape: 'crystal',
  },
];

// === 12 Exclusive Paired Super Fused Weapons (1-to-1 per Pair Group — Strictly No Cross-Group Fusion!) ===
type SuperSpec = [
  id: string,
  name: string,
  pairGroup: string,
  r1: string,
  r2: string,
  styleTag: string,
  pattern: WeaponPattern,
  iconShape: WeaponIconShape,
  color: string,
  accent: string,
  dmg: number,
  cd: number,
  slow?: boolean
];

const SUPER_SPECS: SuperSpec[] = [
  ['plasma_greatsword', '紅石電漿巨劍', '光刃組', 'diamond_sword', 'redstone_laser', '超武・十字星斬＋天雷', 'nova_cross', 'sword', '#ff2e93', '#64ffda', 54, 1.0],
  ['frostfire_storm', '菲拉吉冰火光束砲', '冰火組', 'fire_staff', 'ice_bow', '超武・菲拉吉旋轉光束', 'phieraggi', 'crossbow', '#ff6b9d', '#66e0ff', 48, 0.92, true],
  ['nuke_creeper', '邪惡晚禱聖典雙環', '爆破組', 'tnt_launcher', 'creeper_missile', '超武・邪惡晚禱常駐雙環', 'orbital', 'flail', '#76ff03', '#ffea00', 56, 1.0],
  ['void_hammer', '沒有未來虛空戰槌', '虛空組', 'anvil_drop', 'ender_boomerang', '超武・沒有未來反彈爆破', 'no_future', 'hammer', '#c084fc', '#38bdf8', 54, 1.1],
  ['acid_tsunami', '拉博拉深海聖潮戟', '深海組', 'trident_spear', 'potion_flask', '超武・拉博拉聚攏聖海', 'la_borra', 'trident', '#14b8a6', '#bef264', 52, 1.15, true],
  ['phantom_scythe', '破壞者雙翼死神鐮', '死神組', 'wither_scythe', 'amethyst_shard', '超武・破壞者全場轟炸', 'vandalier', 'hook', '#9333ea', '#f5d0fe', 52, 0.98],
  ['royal_slime_king', '沒有未來符文王砲', '彈幕組', 'emerald_turret', 'slime_cannon', '超武・沒有未來爆裂彈幕', 'no_future', 'knuckle', '#22c55e', '#fde047', 50, 1.05],
  ['mjolnir_storm', '雷環索爾雙重雷斧', '雷霆組', 'thunder_axe', 'magnet_coil', '超武・雷環雙重連劈', 'thunder_loop', 'axe', '#facc15', '#38bdf8', 58, 1.12, true],
  ['celestial_nova', '銀河星穹十字斬', '星辰組', 'star_wand', 'moon_chakram', '超武・銀河星芒十字斬', 'nova_cross', 'shuriken', '#818cf8', '#f0abfc', 55, 1.0],
  ['world_tree_wrath', '拉博拉世界樹聖林', '森羅組', 'thorn_whip', 'spore_bomb', '超武・拉博拉聚攏聖林', 'la_borra', 'whip', '#22c55e', '#bef264', 52, 1.15, true],
  ['volcano_titan', '曼納加火山音波槌', '熔鍛組', 'magma_hammer', 'blaze_chakram', '超武・曼納加超廣域音波', 'mannajja', 'hammer', '#ff3d00', '#ffca28', 58, 1.15, true],
  ['aurora_prism', '極光稜鏡掃射槍', '幻影組', 'frost_dagger', 'prism_orb', '超武・360°極光旋轉掃射', 'laser_spin', 'spear', '#00e5ff', '#f472b6', 54, 1.0, true],
];

// === 5 Elemental Set Synergies (2-Piece / 4-Piece BD Set Bonuses!) ===
export const ELEMENT_SETS: Record<WeaponElement, ElementSetDef> = {
  fire: {
    id: 'fire',
    name: '火焰',
    icon: '🔥',
    color: '#fb923c',
    bonus2Text: '全武器附加烈焰灼燒（額外 +15% 傷害）',
    bonus4Text: '怪物死亡引發 115px 烈焰自爆，連鎖清場！',
  },
  ice: {
    id: 'ice',
    name: '寒冰',
    icon: '❄️',
    color: '#38bdf8',
    bonus2Text: '全武器附帶緩速，且對緩速／冰凍目標傷害 +35%',
    bonus4Text: '擊殺緩速敵人炸出 4 枚追蹤冰晶碎片！',
  },
  thunder: {
    id: 'thunder',
    name: '雷霆',
    icon: '⚡',
    color: '#facc15',
    bonus2Text: '全武器冷卻時間 -15%（攻速大幅提升）',
    bonus4Text: '每發動 4 次武器自動降下全場連鎖天雷！',
  },
  blast: {
    id: 'blast',
    name: '爆破',
    icon: '💥',
    color: '#f43f5e',
    bonus2Text: '全武器攻擊範圍與爆炸半徑 +25%',
    bonus4Text: '任何武器暴擊時自動引發 115px 爆破震波！',
  },
  poison: {
    id: 'poison',
    name: '劇毒',
    icon: '☠️',
    color: '#4ade80',
    bonus2Text: '毒素與領域傷害 +25%、持續時間 +40%',
    bonus4Text: '命中疊加劇毒侵蝕，對 Boss 與恐龍傷害再 +30%！',
  },
};

export const ELEMENT_SET_IDS: WeaponElement[] = ['fire', 'ice', 'thunder', 'blast', 'poison'];

const BASE_WEAPON_ELEMENT_MAP: Record<WeaponId, WeaponElement> = {
  // 🔥 Fire (4)
  fire_staff: 'fire',
  magma_hammer: 'fire',
  blaze_chakram: 'fire',
  redstone_laser: 'fire',
  // ❄️ Ice (4)
  ice_bow: 'ice',
  frost_dagger: 'ice',
  prism_orb: 'ice',
  trident_spear: 'ice',
  // ⚡ Thunder (5)
  thunder_axe: 'thunder',
  magnet_coil: 'thunder',
  diamond_sword: 'thunder',
  star_wand: 'thunder',
  moon_chakram: 'thunder',
  // 💥 Blast (6)
  tnt_launcher: 'blast',
  creeper_missile: 'blast',
  anvil_drop: 'blast',
  ender_boomerang: 'blast',
  emerald_turret: 'blast',
  slime_cannon: 'blast',
  // ☠️ Poison (5)
  potion_flask: 'poison',
  wither_scythe: 'poison',
  amethyst_shard: 'poison',
  thorn_whip: 'poison',
  spore_bomb: 'poison',
};

// === 6 High-Risk / High-Reward Devil's Pact Altars ===
export const DEVIL_PACTS: Record<DevilPactId, DevilPactDef> = {
  glass_cannon: {
    id: 'glass_cannon',
    name: '玻璃大砲契約',
    icon: '💀',
    color: '#f43f5e',
    curseText: '最大血量永久鎖定為 3♥',
    blessingText: '所有武器傷害 +120%（超過雙倍火力！）',
  },
  greed_king: {
    id: 'greed_king',
    name: '貪婪魔王契約',
    icon: '👑',
    color: '#facc15',
    curseText: '怪物移動速度 +25%',
    blessingText: '金幣獲取 ×2 倍，且每持有 100G 攻擊 +4%（上限 +100%）',
  },
  lone_wolf: {
    id: 'lone_wolf',
    name: '孤狼極致契約',
    icon: '🐺',
    color: '#c084fc',
    curseText: '獻祭最弱的 1 把武器（若持有超過 1 把）',
    blessingText: '此後每空著 1 個武器格，全武器傷害 +30%、冷卻 -12%',
  },
  blood_frenzy: {
    id: 'blood_frenzy',
    name: '鮮血狂熱契約',
    icon: '🩸',
    color: '#ef4444',
    curseText: '立即獻祭目前一半血量（至少保留 1♥）',
    blessingText: '永久獲得全武器冷卻 -30%（極速連發）＋暴擊率 +25%',
  },
  chaos_swarm: {
    id: 'chaos_swarm',
    name: '狂暴怪潮契約',
    icon: '🌪️',
    color: '#38bdf8',
    curseText: '怪物移動速度 +20%',
    blessingText: '經驗值獲取 ×2 倍，且全武器攻擊範圍 +40%',
  },
  demon_forge: {
    id: 'demon_forge',
    name: '惡魔鍛造契約',
    icon: '🔥',
    color: '#fb923c',
    curseText: '立即扣除 2♥ 血量（至少保留 1♥）',
    blessingText: '隨機讓 2 把武器立即 +2 級（達雙 Lv.5 秒融超武）＋250G',
    repeatable: true,
  },
};

export const DEVIL_PACT_IDS: DevilPactId[] = [
  'glass_cannon',
  'greed_king',
  'lone_wolf',
  'blood_frenzy',
  'chaos_swarm',
  'demon_forge',
];

// Build pair partner lookup for base weapons
const PAIR_PARTNER_MAP: Record<WeaponId, WeaponId> = {};
for (const [, , , r1, r2] of SUPER_SPECS) {
  PAIR_PARTNER_MAP[r1] = r2;
  PAIR_PARTNER_MAP[r2] = r1;
}

const BASE_WEAPONS_LIST: WeaponDef[] = BASE_WEAPONS_RAW.map((w) => ({
  ...w,
  isSuper: false,
  pairPartnerId: PAIR_PARTNER_MAP[w.id],
  elements: [BASE_WEAPON_ELEMENT_MAP[w.id] ?? 'thunder'],
}));

const SUPER_WEAPONS_LIST: WeaponDef[] = SUPER_SPECS.map(
  ([id, name, pairGroup, r1, r2, styleTag, pattern, iconShape, color, accentColor, baseDamage, baseCooldown, slow]) => {
    const n1 = BASE_WEAPONS_LIST.find((w) => w.id === r1)?.name ?? r1;
    const n2 = BASE_WEAPONS_LIST.find((w) => w.id === r2)?.name ?? r2;
    const el1 = BASE_WEAPON_ELEMENT_MAP[r1] ?? 'thunder';
    const el2 = BASE_WEAPON_ELEMENT_MAP[r2] ?? 'thunder';
    return {
      id,
      name,
      pairGroup,
      styleTag,
      description: `【${pairGroup}專屬超武：${n1} + ${n2}】融合進階，釋放強化版「${styleTag.replace('超武・', '')}」！`,
      isSuper: true,
      elements: [el1, el2],
      color,
      accentColor,
      baseDamage,
      baseCooldown: Math.max(0.95, baseCooldown),
      range: 460,
      pattern,
      iconShape,
      slow,
      recipe: [r1, r2],
    };
  }
);

export const WEAPONS: Record<WeaponId, WeaponDef> = {};
for (const w of [...BASE_WEAPONS_LIST, ...SUPER_WEAPONS_LIST]) {
  WEAPONS[w.id] = w;
}

export function computeElementSets(weapons: { id: WeaponId }[]): ActiveElementSet[] {
  const counts: Record<WeaponElement, number> = {
    fire: 0,
    ice: 0,
    thunder: 0,
    blast: 0,
    poison: 0,
  };
  for (const w of weapons) {
    const def = WEAPONS[w.id];
    if (!def) continue;
    for (const el of def.elements) {
      counts[el] += 1;
    }
  }
  return ELEMENT_SET_IDS.map((id) => {
    const count = counts[id];
    const tier: 0 | 2 | 4 = count >= 4 ? 4 : count >= 2 ? 2 : 0;
    return { id, count, tier };
  }).filter((s) => s.count > 0);
}

export const BASE_WEAPON_IDS: WeaponId[] = BASE_WEAPONS_LIST.map((w) => w.id);
export const SUPER_WEAPON_IDS: WeaponId[] = SUPER_WEAPONS_LIST.map((w) => w.id);
export const ALL_WEAPON_IDS: WeaponId[] = [...BASE_WEAPON_IDS, ...SUPER_WEAPON_IDS];

export function getWeaponMaxLevel(id: WeaponId): number {
  return WEAPONS[id]?.isSuper ? MAX_SUPER_WEAPON_LEVEL : MAX_BASE_WEAPON_LEVEL;
}

// Strictly 1-to-1 paired fusion: only exact pair partners in the same group at Lv.5 can fuse into their group's Super Weapon!
export function findSuperFusionResult(a: WeaponId, b: WeaponId): WeaponId | null {
  for (const superId of SUPER_WEAPON_IDS) {
    const recipe = WEAPONS[superId].recipe;
    if (!recipe) continue;
    if ((recipe[0] === a && recipe[1] === b) || (recipe[0] === b && recipe[1] === a)) {
      return superId;
    }
  }
  return null;
}

export function canFuseWeapons(
  a: { id: WeaponId; level: number },
  b: { id: WeaponId; level: number }
): { canFuse: boolean; resultId?: WeaponId; resultLevel?: number; isSuper?: boolean; needLv5?: boolean } {
  // 1. Same weapon (identical ID) -> level up (Base max Lv.5, Super max Lv.10)
  const maxLv = getWeaponMaxLevel(a.id);
  if (a.id === b.id && Math.max(a.level, b.level) < maxLv) {
    const lv = Math.min(maxLv, Math.max(a.level, b.level) + 1);
    return { canFuse: true, resultId: a.id, resultLevel: lv, isSuper: WEAPONS[a.id]?.isSuper };
  }
  // 2. Exclusive pair partner in the exact same group -> must BOTH be Lv.5 to fuse into Super Weapon (starts Lv.1, max Lv.10)!
  const superId = findSuperFusionResult(a.id, b.id);
  if (superId) {
    if (a.level >= MAX_BASE_WEAPON_LEVEL && b.level >= MAX_BASE_WEAPON_LEVEL) {
      return { canFuse: true, resultId: superId, resultLevel: 1, isSuper: true };
    }
    return { canFuse: false, needLv5: true };
  }
  return { canFuse: false };
}

// === 8 Hidden Map Secrets (Explore the 4-Season World to Discover & Collect!) ===
export const HIDDEN_SECRETS: Record<
  import('./types').HiddenSecretId,
  import('./types').HiddenSecretDef
> = {
  sakura_jade: {
    id: 'sakura_jade',
    name: '櫻花古玉',
    icon: '🌸',
    color: '#f472b6',
    accentColor: '#fce7f3',
    seasonHint: 'spring',
    rewardText: '最大血量 +2♥ 並回滿血，額外獲得 +150G！',
  },
  summer_sunstone: {
    id: 'summer_sunstone',
    name: '盛夏太陽石',
    icon: '☀️',
    color: '#f59e0b',
    accentColor: '#fef08a',
    seasonHint: 'summer',
    rewardText: '本局攻擊力永久 +6%，額外獲得 +150G！',
  },
  autumn_chalice: {
    id: 'autumn_chalice',
    name: '金秋豐收盃',
    icon: '🍁',
    color: '#ea580c',
    accentColor: '#fed7aa',
    seasonHint: 'autumn',
    rewardText: '獲得 +300G 並瞬間吸取全圖金幣與經驗！',
  },
  winter_crystal: {
    id: 'winter_crystal',
    name: '永冬冰心晶',
    icon: '❄️',
    color: '#38bdf8',
    accentColor: '#e0f2fe',
    seasonHint: 'winter',
    rewardText: '本局移速永久 +6% 並凍結全場 5 秒，獲得 +150G！',
  },
  salmon_stele: {
    id: 'salmon_stele',
    name: '遠古鮭魚石碑',
    icon: '🏛️',
    color: '#34d399',
    accentColor: '#d1fae5',
    rewardText: '隨機一把持有武器立即 +1 級，獲得 +200G！',
  },
  ender_egg: {
    id: 'ender_egg',
    name: '失落終界龍蛋',
    icon: '💎',
    color: '#a855f7',
    accentColor: '#f3e8ff',
    rewardText: '本局額外獲得 +1 次復活（上限 3 次）＋250G！',
  },
  family_recipe: {
    id: 'family_recipe',
    name: '家族秘傳食譜',
    icon: '📜',
    color: '#eab308',
    accentColor: '#fef9c3',
    rewardText: '本局經驗獲取永久 +15%，獲得 +180G！',
  },
  golden_crown: {
    id: 'golden_crown',
    name: '黃金像素皇冠',
    icon: '👑',
    color: '#facc15',
    accentColor: '#fffbeb',
    rewardText: '獲得 +500G 並開啟免費金色武器寶箱！',
  },
};

export const HIDDEN_SECRET_IDS = Object.keys(HIDDEN_SECRETS) as import('./types').HiddenSecretId[];

export const ITEMS: Record<ItemId, ItemDef> = {
  revive: {
    id: 'revive',
    name: '復活圖騰',
    shortName: '復活',
    description: '放在道具格內即可在致命傷害（包含恐龍！）時自動復活並回復 50% 血量＋3 秒無敵。',
    color: '#ffd54f',
    accentColor: '#4caf50',
    autoTrigger: true,
  },
  heal: {
    id: 'heal',
    name: '附魔金蘋果',
    shortName: '回血',
    description: '立即回復 5 滴血量。',
    color: '#ffca28',
    accentColor: '#ff5252',
  },
  invincible: {
    id: 'invincible',
    name: '無敵星方塊',
    shortName: '10秒無敵',
    description: '10 秒內完全無敵（連恐龍也咬不死你！），並對碰觸的小怪造成衝撞傷害。',
    color: '#ffeb3b',
    accentColor: '#e040fb',
  },
  freeze: {
    id: 'freeze',
    name: '寒冰凍結鐘',
    shortName: '凍結',
    description: '凍結全場怪物與敵方彈幕 8 秒（恐龍也會被冰封緩速 5 秒）。',
    color: '#4fc3f7',
    accentColor: '#e1f5fe',
  },
  magnet: {
    id: 'magnet',
    name: '終界磁鐵塊',
    shortName: '磁鐵',
    description: '瞬間吸取整個地圖上掉落的所有經驗寶石與金幣！',
    color: '#ef5350',
    accentColor: '#90caf9',
  },
};

export const ITEM_IDS: ItemId[] = ['revive', 'heal', 'invincible', 'freeze', 'magnet'];

export const STAGES: StageDef[] = [
  {
    id: 1,
    name: '第 1 關：像素草原',
    subtitle: 'Overworld Plains',
    themeColor: '#5ea832',
    tileA: '#4f8f2d',
    tileB: '#468127',
    tileAccent: '#69b53d',
    difficultyMult: 1.0,
    goldMult: 1.0,
    description: '橡木森林、圓石巨岩與淺水池交錯的麥塊草原！善用障礙物擋下骷髏箭矢，撐過 10 分鐘！',
  },
  {
    id: 2,
    name: '第 2 關：地獄熔岩',
    subtitle: 'Nether Fortress',
    themeColor: '#c93b2b',
    tileA: '#54211e',
    tileB: '#471b18',
    tileAccent: '#ff6d00',
    difficultyMult: 1.45,
    goldMult: 1.4,
    description: '黑曜石柱、地獄磚斷牆與滾燙熔岩池！利用掩體閃避烈焰人與惡魂彈幕！',
  },
  {
    id: 3,
    name: '第 3 關：終界虛空',
    subtitle: 'The End Void',
    themeColor: '#8e44ad',
    tileA: '#2a2238',
    tileB: '#221b2e',
    tileAccent: '#c084fc',
    difficultyMult: 1.95,
    goldMult: 1.85,
    description: '終界黑曜石水晶塔與紫珀遺跡！踩上星塵加速道在彈幕雨中極限穿梭！',
  },
];

export const MAP_LAYOUTS: {
  id: import('./types').MapLayoutId;
  name: string;
  shortName: string;
  icon: string;
  description: string;
}[] = [
  {
    id: 'cross',
    name: '十字型大道',
    shortName: '十字型',
    icon: '➕',
    description: '南北與東西超長寬闊大道交會於中央廣場，四方突圍最刺激！',
  },
  {
    id: 'corridor',
    name: '超長條峽谷',
    shortName: '長條型',
    icon: '➖',
    description: '經典吸血鬼圖書館風格！超長橫向大長廊＋週期性大型戰鬥廳！',
  },
  {
    id: 'x_shape',
    name: 'X 型交叉古道',
    shortName: 'X 型',
    icon: '✖️',
    description: '兩條巨型斜向對角古道交錯，對角線拉怪風箏手感一流！',
  },
  {
    id: 'grid',
    name: '井字型堡壘街區',
    shortName: '井字型',
    icon: '#️⃣',
    description: '無限延伸的棋盤式城堡大道與轉角掩體，繞圈甩怪超爽快！',
  },
  {
    id: 'ring',
    name: '巨環型聖域',
    shortName: '巨環型',
    icon: '⭕',
    description: '多層同心巨型環狀跑道＋四方跨海大橋，無盡繞圈跑酷戰場！',
  },
];

export interface UpgradeDef {
  key: UpgradeKey;
  name: string;
  description: string;
  perLevelText: string;
  maxLevel: number;
  baseCost: number;
  color: string;
}

export const UPGRADE_DEFS: UpgradeDef[] = [
  {
    key: 'revive_count',
    name: '復活次數',
    description: '每局開始自動持有額外復活次數（同局上限 3 次），致命時觸發復活＋無敵',
    perLevelText: '+1 次復活 / 級（上限 3 次・價格每級 ×2）',
    maxLevel: 3,
    baseCost: 300,
    color: '#facc15',
  },
  {
    key: 'attack',
    name: '攻擊強化',
    description: '永久提升所有武器與超武攻擊力（1–10%）',
    perLevelText: '+1% 攻擊 / 級（最高 +10%・價格每級 ×2）',
    maxLevel: 10,
    baseCost: 100,
    color: '#f97316',
  },
  {
    key: 'move_speed',
    name: '移動加速',
    description: '永久提升角色與 AI 夥伴移動速度（1–15%）',
    perLevelText: '+1% 移速 / 級（最高 +15%・價格每級 ×2）',
    maxLevel: 15,
    baseCost: 80,
    color: '#38bdf8',
  },
  {
    key: 'max_hp',
    name: '紅心護甲',
    description: '永久提升每局初始最大血量',
    perLevelText: '+1 滴血 / 級（價格每級 ×2）',
    maxLevel: 10,
    baseCost: 80,
    color: '#ef4444',
  },
  {
    key: 'pickup_range',
    name: '經驗磁力',
    description: '永久擴大自動拾取經驗與金幣的範圍',
    perLevelText: '+15% 範圍 / 級（價格每級 ×2）',
    maxLevel: 8,
    baseCost: 70,
    color: '#a855f7',
  },
  {
    key: 'start_gold',
    name: '家族存錢筒',
    description: '永久增加開局攜帶的初始金錢（林爸爸再額外 +20%）',
    perLevelText: '+30 金幣 / 級（價格每級 ×2）',
    maxLevel: 10,
    baseCost: 110,
    color: '#eab308',
  },
  {
    key: 'xp_gain',
    name: '附魔之瓶',
    description: '永久提升擊殺怪物獲得的經驗值倍率',
    perLevelText: '+10% 經驗 / 級（價格每級 ×2）',
    maxLevel: 8,
    baseCost: 120,
    color: '#22c55e',
  },
];

// === #5: 命運塔羅／聖物卡組 (15 張流派核心卡，開局最多裝備 3 張) ===
export const MAX_EQUIPPED_RELICS = 3;
export const STARTER_RELIC_IDS: RelicId[] = ['golden_rush', 'giant_slayer', 'twin_bond'];

export const RELIC_LIST: RelicDef[] = [
  {
    id: 'golden_rush',
    roman: 'I',
    name: '黃金狂潮',
    icon: '💰',
    color: '#facc15',
    cost: 0,
    tag: '發財回血',
    description: '擊殺怪物 15% 額外掉落大金袋（+25 金幣），且有 4% 機率直接回復 1 滴血！',
  },
  {
    id: 'giant_slayer',
    roman: 'II',
    name: '巨神殺手',
    icon: '⚔️',
    color: '#f87171',
    cost: 0,
    tag: '屠龍專武',
    description: '對菁英怪、小 Boss 與大 Boss 恐龍傷害永久 +60%！',
  },
  {
    id: 'twin_bond',
    roman: 'III',
    name: '雙人合擊',
    icon: '🤝',
    color: '#38bdf8',
    cost: 0,
    tag: '隊友爆發',
    description: 'AI 夥伴攻擊力 +80%、攻速 +35%，且大招冷卻加速 +35%！',
  },
  {
    id: 'lone_wolf',
    roman: 'IV',
    name: '孤狼覺醒',
    icon: '🐺',
    color: '#fb923c',
    cost: 600,
    tag: '精兵極限',
    description: '身上持有武器 ≤ 3 把時，全武器傷害直接 ×2.2！（極限精兵流核心）',
  },
  {
    id: 'frost_fire',
    roman: 'V',
    name: '冰火交響',
    icon: '❄️',
    color: '#22d3ee',
    cost: 750,
    tag: '控場灼燒',
    description: '所有武器命中怪物時同步施加極寒緩速 35% 與高溫灼燒持續傷害！',
  },
  {
    id: 'vampiric_grail',
    roman: 'VI',
    name: '吸血聖杯',
    icon: '🍷',
    color: '#e11d48',
    cost: 900,
    tag: '永續續戰',
    description: '每擊殺 45 隻怪物自動回復 1 滴血（滿血時轉為 1 層免費護盾）！',
  },
  {
    id: 'berserk_heart',
    roman: 'VII',
    name: '狂戰嗜血',
    icon: '🔥',
    color: '#ef4444',
    cost: 850,
    tag: '殘血狂暴',
    description: '每損失 1 滴血，全武器傷害 +18%、冷卻縮短 6%（半血以下全面狂暴）！',
  },
  {
    id: 'gale_stride',
    roman: 'VIII',
    name: '疾風連斬',
    icon: '🌪️',
    color: '#34d399',
    cost: 700,
    tag: '走位輸出',
    description: '移動速度 +25%，且移動走位期間全武器傷害額外 +30%！',
  },
  {
    id: 'chrono_weaver',
    roman: 'IX',
    name: '時光織者',
    icon: '⏳',
    color: '#a78bfa',
    cost: 1000,
    tag: '極速連發',
    description: '全體武器冷卻縮短 22%，且無敵／冰凍等道具持續時間 +45%！',
  },
  {
    id: 'titan_aoe',
    roman: 'X',
    name: '巨幅轟炸',
    icon: '💥',
    color: '#f97316',
    cost: 950,
    tag: '全屏覆蓋',
    description: '所有武器攻擊範圍、爆炸半徑與彈幕覆蓋面積直接擴大 +35%！',
  },
  {
    id: 'aegis_fortress',
    roman: 'XI',
    name: '堅不可摧',
    icon: '🛡️',
    color: '#60a5fa',
    cost: 800,
    tag: '鐵壁護盾',
    description: '開局最大血量 +3、受傷無敵延長 +60%，且每 30 秒獲得 1 層免費護盾！',
  },
  {
    id: 'thunder_lord',
    roman: 'XII',
    name: '雷霆萬鈞',
    icon: '⚡',
    color: '#fde047',
    cost: 1100,
    tag: '天雷制裁',
    description: '每 1.8 秒自動對畫面內隨機 3 隻怪物降下高傷天雷（必定暴擊）！',
  },
  {
    id: 'magnet_king',
    roman: 'XIII',
    name: '幸運磁王',
    icon: '🧲',
    color: '#c084fc',
    cost: 650,
    tag: '光速升級',
    description: '拾取範圍 +120%、經驗倍率 +35%，且每局升級重選次數額外 +3 次！',
  },
  {
    id: 'four_seasons',
    roman: 'XIV',
    name: '四季旅人',
    icon: '🌸',
    color: '#f472b6',
    cost: 900,
    tag: '地貌祝福',
    description: '依所在季節觸發強化：春(每15秒回血)、夏(+35%攻)、秋(+50%金幣)、冬(+35%攻速)！',
  },
  {
    id: 'crit_overlord',
    roman: 'XV',
    name: '破界會心',
    icon: '💎',
    color: '#2dd4bf',
    cost: 1200,
    tag: '暴擊核爆',
    description: '暴擊率 +25%、暴擊傷害提升至 2.8 倍，且每次暴擊對周圍造成震盪濺射！',
  },
];

export const RELICS: Record<RelicId, RelicDef> = RELIC_LIST.reduce((acc, r) => {
  acc[r.id] = r;
  return acc;
}, {} as Record<RelicId, RelicDef>);

// === #7: 局外寵物／守護靈育成系統 (6 隻守護靈，Lv.1→10 三階外觀進化) ===
export const PET_LIST: PetDef[] = [
  {
    id: 'salmon_spirit',
    name: '小鮭魚靈',
    icon: '🐟',
    color: '#fb923c',
    accentColor: '#fed7aa',
    adoptCost: 300,
    upgradeBaseCost: 220,
    maxLevel: 10,
    passiveText: '拾取範圍 +12%/級',
    activeText: '定期釋放治癒水波（回血 1 滴或賜盾）並將周圍經驗球拉向玩家',
    evoNames: ['幼年期・氣泡小鮭', '成長期・靈泉鮭靈', '究級體・黃金海皇鮭'],
  },
  {
    id: 'lucky_shiba',
    name: '招財柴犬',
    icon: '🐕',
    color: '#facc15',
    accentColor: '#fef08a',
    adoptCost: 450,
    upgradeBaseCost: 260,
    maxLevel: 10,
    passiveText: '金幣收益 +8%/級',
    activeText: '自動吸附全場金幣，並定期挖出黃金骨頭大金袋（隨等級爆量加金幣）',
    evoNames: ['幼年期・元寶柴柴', '成長期・招財福犬', '究級體・金庫神犬'],
  },
  {
    id: 'mecha_dino',
    name: '機械小恐龍',
    icon: '🦖',
    color: '#34d399',
    accentColor: '#6ee7b7',
    adoptCost: 650,
    upgradeBaseCost: 300,
    maxLevel: 10,
    passiveText: '對菁英與 Boss 傷害 +5%/級',
    activeText: '鎖定最強菁英／Boss 發射穿透電漿雷射，高頻重擊高血目標',
    evoNames: ['幼年期・發條暴龍', '成長期・電漿機龍', '究級體・超導霸王龍'],
  },
  {
    id: 'frost_penguin',
    name: '雪地企鵝',
    icon: '🐧',
    color: '#38bdf8',
    accentColor: '#bae6fd',
    adoptCost: 550,
    upgradeBaseCost: 260,
    maxLevel: 10,
    passiveText: '周圍近戰怪移速 -15%',
    activeText: '定期釋放極寒冰環，造成範圍冰傷並凍結逼近的怪物 2.2 秒',
    evoNames: ['幼年期・雪球企鵝', '成長期・冰霜領主', '究級體・極光帝企鵝'],
  },
  {
    id: 'star_owl',
    name: '智慧貓頭鷹',
    icon: '🦉',
    color: '#a78bfa',
    accentColor: '#ddd6fe',
    adoptCost: 600,
    upgradeBaseCost: 280,
    maxLevel: 10,
    passiveText: '經驗 +6%/級・冷卻 -1.5%/級',
    activeText: '定期召喚星辰光束轟擊隨機敵群，加速清怪與光速升級',
    evoNames: ['幼年期・星塵幼鴞', '成長期・秘法靈鴞', '究級體・星穹賢者'],
  },
  {
    id: 'golden_dragon',
    name: '黃金幼龍',
    icon: '🐉',
    color: '#f59e0b',
    accentColor: '#fef3c7',
    adoptCost: 1200,
    upgradeBaseCost: 380,
    maxLevel: 10,
    passiveText: '全攻擊 +4%/級・暴擊 +1.5%/級',
    activeText: '噴吐黃金龍炎清場，並週期賜予 1 層「龍鱗護盾」直接擋下致命撞擊！',
    evoNames: ['幼年期・金鱗幼龍', '成長期・耀日飛龍', '究級體・永恆黃金古龍'],
  },
];

export const PETS: Record<PetId, PetDef> = PET_LIST.reduce((acc, p) => {
  acc[p.id] = p;
  return acc;
}, {} as Record<PetId, PetDef>);

export function getPetUpgradeCost(petId: PetId, currentLevel: number): number {
  const def = PETS[petId];
  if (!def) return 999999;
  if (currentLevel <= 0) return def.adoptCost;
  return Math.round(def.upgradeBaseCost * Math.pow(1.42, currentLevel - 1));
}

export function getPetEvoStage(level: number): 0 | 1 | 2 {
  if (level >= 8) return 2;
  if (level >= 4) return 1;
  return 0;
}

// === #8: 鮭魚金蛋無盡轉生＋恐龍核晶＋家族總戰力 ===
export const GOLDEN_EGG_GOLD_COST = 2000;
export const GOLDEN_EGGS_PER_CORE = 3;

export const EMPTY_GOLDEN_EGG_STATS: GoldenEggStats = {
  count: 0,
  attackPct: 0,
  hpBonus: 0,
  moveSpeedPct: 0,
  cooldownPct: 0,
  goldPct: 0,
  xpPct: 0,
  critPct: 0,
};

export function getGoldenEggsForChar(profile: PlayerProfile | null | undefined, characterId: CharacterId): GoldenEggStats {
  const raw = profile?.golden_eggs?.[characterId];
  if (!raw) return { ...EMPTY_GOLDEN_EGG_STATS };
  return {
    count: raw.count || 0,
    attackPct: raw.attackPct || 0,
    hpBonus: raw.hpBonus || 0,
    moveSpeedPct: raw.moveSpeedPct || 0,
    cooldownPct: raw.cooldownPct || 0,
    goldPct: raw.goldPct || 0,
    xpPct: raw.xpPct || 0,
    critPct: raw.critPct || 0,
  };
}

export function getTotalGoldenEggCount(profile: PlayerProfile | null | undefined): number {
  if (!profile?.golden_eggs) return 0;
  return Object.values(profile.golden_eggs).reduce((sum, e) => sum + (e?.count || 0), 0);
}

export function computeFamilyPower(profile: PlayerProfile | null | undefined): {
  score: number;
  title: string;
  color: string;
  totalEggs: number;
  totalPetLevels: number;
} {
  if (!profile) {
    return { score: 0, title: '鮭魚見習生', color: '#94a3b8', totalEggs: 0, totalPetLevels: 0 };
  }
  const upgradeSum = Object.values(profile.upgrades || {}).reduce((s, v) => s + (v || 0), 0);
  const relicCount = (profile.unlocked_relics?.length ?? STARTER_RELIC_IDS.length);
  const totalPetLevels = Object.values(profile.pet_levels || {}).reduce((s, v) => s + (v || 0), 0);
  const totalEggs = getTotalGoldenEggCount(profile);
  const skinCount = Object.values(profile.unlocked_char_skins || {}).reduce(
    (s, arr) => s + Math.max(0, (arr?.length || 1) - 1),
    0
  );
  const clearSum = Object.values(profile.stage_clears || {}).reduce((s, v) => s + (v || 0), 0);
  const score =
    upgradeSum * 120 +
    relicCount * 260 +
    totalPetLevels * 180 +
    totalEggs * 95 +
    skinCount * 140 +
    (profile.discovered_weapons?.length || 0) * 45 +
    (profile.dino_kills || 0) * 150 +
    clearSum * 320;

  let title = '🐟 鮭魚見習生';
  let color = '#94a3b8';
  if (score >= 25000) {
    title = '🌌 宇宙無盡霸主';
    color = '#f472b6';
  } else if (score >= 12000) {
    title = '👑 終極神話家族';
    color = '#facc15';
  } else if (score >= 6000) {
    title = '🐉 傳奇獵龍戰隊';
    color = '#fb923c';
  } else if (score >= 2800) {
    title = '⚔️ 雙人菁英勇者';
    color = '#38bdf8';
  } else if (score >= 1000) {
    title = '🔥 鮭魚冒險家';
    color = '#4ade80';
  }
  return { score, title, color, totalEggs, totalPetLevels };
}

