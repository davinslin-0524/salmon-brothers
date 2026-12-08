import {
  CharacterDef,
  CharacterId,
  ItemDef,
  ItemId,
  StageDef,
  UpgradeKey,
  WeaponDef,
  WeaponIconShape,
  WeaponId,
  WeaponPattern,
} from './types';

export const STAGE_DURATION_SECONDS = 15 * 60; // 15 minutes = 900 seconds
export const MAX_WEAPON_SLOTS = 6;
export const MAX_WEAPON_LEVEL = 10;
export const MAX_ITEM_SLOTS = 3;

export const CHARACTERS: Record<CharacterId, CharacterDef> = {
  lin_dad: {
    id: 'lin_dad',
    name: '林爸爸',
    title: '家中的支柱',
    personality: '兩兄弟的爸爸，個性冷靜、沉穩可靠',
    specialText: '初始金錢 +20%，每次升級拿到金錢 +10%',
    partnerText: '夥伴技能：每 15 秒發放零用錢金幣，並幫忙自動撿取周圍金幣與攻擊怪物',
    primaryColor: '#3b6ea5',
    accentColor: '#f5c542',
    skinColor: '#f0c49a',
    hairColor: '#2d2d34',
    starterWeapon: 'anvil_drop',
  },
  lin_salmon: {
    id: 'lin_salmon',
    name: '林鮭魚',
    title: '聰明的哥哥',
    personality: '兄弟中的哥哥，個性溫和但頭腦聰明',
    specialText: '每次選擇武器多 1 個選項可選（升級變成 4 選 1！）',
    partnerText: '夥伴技能：自動發射追蹤附魔箭支援，並讓全隊獲得經驗值 +10%',
    primaryColor: '#ff7b54',
    accentColor: '#ffe0b5',
    skinColor: '#f5cca6',
    hairColor: '#4a2c1d',
    starterWeapon: 'diamond_sword',
  },
  lin_enyu: {
    id: 'lin_enyu',
    name: '林恩宇',
    title: '愛哭的弟弟',
    personality: '兄弟中的弟弟，個性活潑但很愛哭',
    specialText: '每 20 秒可施放大招「爆哭淚海」，瞬間清除全場小怪！',
    partnerText: '夥伴技能：每 20 秒自動釋放小型哭哭淚波，擊退並重創周圍小怪',
    primaryColor: '#48b8d0',
    accentColor: '#b8f2ff',
    skinColor: '#f7d2b0',
    hairColor: '#3a2a20',
    starterWeapon: 'ice_bow',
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
  },
  uncle_lanzai: {
    id: 'uncle_lanzai',
    name: '藍仔叔叔',
    title: '重量級吃貨',
    personality: '林爸爸的同學，愛吃所以比較胖!?',
    specialText: '初始移動速度 -15%，但所有武器攻擊力增加 10%！',
    partnerText: '夥伴技能：替全隊提供 +5% 攻擊光環，並發射重量級爆破重擊彈',
    primaryColor: '#2563eb',
    accentColor: '#93c5fd',
    skinColor: '#f5caa3',
    hairColor: '#1e293b',
    starterWeapon: 'tnt_launcher',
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

// === 14 Base Weapons ===
const BASE_WEAPONS_LIST: WeaponDef[] = [
  {
    id: 'diamond_sword',
    name: '鑽石像素劍',
    styleTag: '橫掃・鞭擊型',
    description: '水平揮出寬廣鑽石劍氣橫掃擊退，Lv.3起左右雙向斬擊。',
    isSuper: false,
    color: '#38e8d8',
    accentColor: '#a6fff8',
    baseDamage: 26,
    baseCooldown: 0.95,
    range: 175,
    pattern: 'whip',
    iconShape: 'sword',
  },
  {
    id: 'fire_staff',
    name: '烈焰火球杖',
    styleTag: '火球・燃燒地帶',
    description: '發射爆裂火球並在命中處留下持續灼燒的像素熔岩火海。',
    isSuper: false,
    color: '#ff5d22',
    accentColor: '#ffd24c',
    baseDamage: 22,
    baseCooldown: 1.3,
    range: 360,
    pattern: 'fire_zone',
    iconShape: 'staff',
  },
  {
    id: 'ice_bow',
    name: '寒冰附魔弓',
    styleTag: '連發・冰凍穿透',
    description: '高速連射多支穿透寒冰箭，命中使怪物大幅減速凍結。',
    isSuper: false,
    color: '#52c7ff',
    accentColor: '#d9f6ff',
    baseDamage: 18,
    baseCooldown: 1.05,
    range: 440,
    pattern: 'fan_arrow',
    iconShape: 'bow',
    slow: true,
  },
  {
    id: 'redstone_laser',
    name: '紅石雷射砲',
    styleTag: '天降・連鎖閃電',
    description: '召喚多道紅石閃電從天劈落畫面內隨機敵人並範圍電擊。',
    isSuper: false,
    color: '#ff2442',
    accentColor: '#ff9aa8',
    baseDamage: 30,
    baseCooldown: 1.55,
    range: 480,
    pattern: 'lightning',
    iconShape: 'laser',
  },
  {
    id: 'tnt_launcher',
    name: 'TNT 爆破彈',
    styleTag: '高拋・弧線重爆',
    description: '朝上方拋物線甩出重力方塊 TNT，沿途砸傷並大範圍引爆。',
    isSuper: false,
    color: '#e53935',
    accentColor: '#ffffff',
    baseDamage: 38,
    baseCooldown: 1.85,
    range: 340,
    pattern: 'gravity_arc',
    iconShape: 'tnt',
  },
  {
    id: 'creeper_missile',
    name: '苦力怕環繞陣',
    styleTag: '環繞・護盾聖經',
    description: '召喚迷你像素苦力怕高速環繞主角旋轉，撞飛靠近的小怪。',
    isSuper: false,
    color: '#4caf50',
    accentColor: '#b9f6ca',
    baseDamage: 20,
    baseCooldown: 0.9,
    range: 140,
    pattern: 'orbital',
    iconShape: 'creeper',
  },
  {
    id: 'anvil_drop',
    name: '鐵砧重力場',
    styleTag: '力場・天降重擊',
    description: '常駐周身重力震盪波擊退貼身怪，並定時砸落巨型鐵砧。',
    isSuper: false,
    color: '#788496',
    accentColor: '#cfd8e3',
    baseDamage: 32,
    baseCooldown: 1.5,
    range: 360,
    pattern: 'aura_anvil',
    iconShape: 'anvil',
  },
  {
    id: 'ender_boomerang',
    name: '終界彈射鏢',
    styleTag: '彈射・邊界反彈',
    description: '擲出終界珍珠光鏢，碰到螢幕四邊會高速反彈來回切割。',
    isSuper: false,
    color: '#a855f7',
    accentColor: '#e9d5ff',
    baseDamage: 19,
    baseCooldown: 1.35,
    range: 420,
    pattern: 'bounce',
    iconShape: 'boomerang',
  },
  {
    id: 'trident_spear',
    name: '海洋三叉戟',
    styleTag: '激流・三向貫穿',
    description: '擲出帶海洋激流的三叉戟，高速貫穿一排怪物並觸發水花衝擊。',
    isSuper: false,
    color: '#06b6d4',
    accentColor: '#a5f3fc',
    baseDamage: 25,
    baseCooldown: 1.2,
    range: 440,
    pattern: 'trident',
    iconShape: 'trident',
  },
  {
    id: 'wither_scythe',
    name: '凋零黑曜鐮',
    styleTag: '旋轉・死神鐮刀',
    description: '朝四周甩出旋轉凋零鐮刀，大範圍收割周遭怪物。',
    isSuper: false,
    color: '#64748b',
    accentColor: '#e2e8f0',
    baseDamage: 27,
    baseCooldown: 1.45,
    range: 320,
    pattern: 'scythe_ring',
    iconShape: 'scythe',
  },
  {
    id: 'emerald_turret',
    name: '綠寶石連珠砲',
    styleTag: '連射・精準點殺',
    description: '向最近敵人連續掃射高射速綠寶石彈幕，專克高血量菁英。',
    isSuper: false,
    color: '#10b981',
    accentColor: '#a7f3d0',
    baseDamage: 17,
    baseCooldown: 0.95,
    range: 460,
    pattern: 'turret_burst',
    iconShape: 'turret',
  },
  {
    id: 'potion_flask',
    name: '劇毒藥水瓶',
    styleTag: '毒霧・範圍腐蝕',
    description: '朝周圍隨機投擲女巫劇毒藥水，擴散出持續腐蝕減速的毒霧池。',
    isSuper: false,
    color: '#84cc16',
    accentColor: '#d9f99d',
    baseDamage: 18,
    baseCooldown: 1.55,
    range: 340,
    pattern: 'poison_zone',
    iconShape: 'potion',
    slow: true,
  },
  {
    id: 'slime_cannon',
    name: '史萊姆彈跳砲',
    styleTag: '分裂・彈跳綠球',
    description: '發射彈性十足的巨大史萊姆球，撞擊敵人後彈跳分裂！',
    isSuper: false,
    color: '#22c55e',
    accentColor: '#bbf7d0',
    baseDamage: 21,
    baseCooldown: 1.3,
    range: 400,
    pattern: 'split_bounce',
    iconShape: 'slime',
  },
  {
    id: 'amethyst_shard',
    name: '紫水晶追蹤雨',
    styleTag: '追蹤・水晶散射',
    description: '釋放多枚自動鎖定追蹤的紫水晶碎片，靈活繞過障礙物打擊敵人。',
    isSuper: false,
    color: '#d946ef',
    accentColor: '#f5d0fe',
    baseDamage: 18,
    baseCooldown: 1.15,
    range: 460,
    pattern: 'homing_burst',
    iconShape: 'crystal',
  },
];

// === 42 Branching Super Fused Weapons (14 Base + 42 Super = 56 Total Weapons!) ===
type SuperSpec = [
  id: string,
  name: string,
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
  // Branch Group A: Sword & Melee Evolutions
  ['plasma_greatsword', '紅石電漿巨劍', 'diamond_sword', 'redstone_laser', '超武・360°斬＋天雷', 'nova_cross', 'sword', '#ff2e93', '#64ffda', 50, 0.85],
  ['flame_blade', '烈焰獄炎大劍', 'diamond_sword', 'fire_staff', '超武・烈焰橫掃＋火海', 'fire_zone', 'sword', '#ff6b00', '#fef08a', 46, 0.88],
  ['frost_katana', '極冰鑽石太刀', 'diamond_sword', 'ice_bow', '超武・寒冰劍雨斬', 'fan_arrow', 'sword', '#38bdf8', '#e0f2fe', 42, 0.62, true],
  ['tnt_cleaver', '爆破斬鐵巨斧', 'diamond_sword', 'tnt_launcher', '超武・爆裂拋物斬', 'gravity_arc', 'sword', '#ef4444', '#fde047', 56, 1.1],
  ['creeper_blade_ring', '苦力怕劍陣環', 'diamond_sword', 'creeper_missile', '超武・飛劍環繞護盾', 'orbital', 'sword', '#22c55e', '#a7f3d0', 44, 0.25],
  ['titanic_greatsword', '泰坦鐵砧巨劍', 'diamond_sword', 'anvil_drop', '超武・重力劍氣場', 'aura_anvil', 'sword', '#94a3b8', '#38e8d8', 52, 0.95],
  ['ender_katana', '終界瞬斬光劍', 'diamond_sword', 'ender_boomerang', '超武・彈射次元刃', 'bounce', 'sword', '#c084fc', '#67e8f9', 48, 0.9],
  ['abyss_trident_blade', '海皇斬浪神劍', 'diamond_sword', 'trident_spear', '超武・巨浪貫穿斬', 'trident', 'sword', '#0ea5e9', '#bae6fd', 49, 0.82],
  ['reaper_greatsword', '凋零滅世魔劍', 'diamond_sword', 'wither_scythe', '超武・死神旋風斬', 'scythe_ring', 'sword', '#475569', '#f43f5e', 54, 0.9],

  // Branch Group B: Fire, Ice & Elemental Storms
  ['frostfire_storm', '冰火雙極風暴', 'fire_staff', 'ice_bow', '超武・冰火螺旋＋火海', 'spiral_storm', 'staff', '#ff6b9d', '#66e0ff', 40, 0.72, true],
  ['magma_meteor', '熔岩隕石天災', 'fire_staff', 'tnt_launcher', '超武・隕石雨＋岩漿池', 'meteor_rain', 'staff', '#ff3d00', '#ffca28', 60, 1.12],
  ['solar_lightning', '太陽神雷法杖', 'fire_staff', 'redstone_laser', '超武・熾熱天雷轟頂', 'lightning', 'staff', '#f97316', '#fef08a', 54, 1.0],
  ['inferno_orbit', '地獄業火環陣', 'fire_staff', 'creeper_missile', '超武・火球護盾環', 'orbital', 'staff', '#ea580c', '#fde047', 46, 0.25],
  ['volcano_anvil', '火山鍛造重錘', 'fire_staff', 'anvil_drop', '超武・熔岩重力場', 'aura_anvil', 'staff', '#dc2626', '#fb923c', 55, 1.05],
  ['plague_inferno', '煉獄毒炎法杖', 'fire_staff', 'potion_flask', '超武・劇毒烈焰沼澤', 'poison_zone', 'staff', '#f59e0b', '#84cc16', 44, 0.95, true],
  ['phoenix_crystal', '鳳凰追蹤炎羽', 'fire_staff', 'amethyst_shard', '超武・炎鳳追蹤連彈', 'homing_burst', 'staff', '#fb7185', '#fde047', 42, 0.72],

  // Branch Group C: Ice, Laser & Precision Beams
  ['prism_beam', '稜鏡極光掃射砲', 'ice_bow', 'redstone_laser', '超武・360°極光旋轉掃射', 'laser_spin', 'laser', '#00e5ff', '#ff80ab', 48, 0.88, true],
  ['blizzard_trident', '極地暴雪三叉戟', 'ice_bow', 'trident_spear', '超武・貫穿冰河激流', 'trident', 'trident', '#38bdf8', '#ffffff', 46, 0.75, true],
  ['glacier_turret', '冰晶機槍連射砲', 'ice_bow', 'emerald_turret', '超武・極速寒冰加特林', 'turret_burst', 'turret', '#06b6d4', '#cffafe', 36, 0.42, true],
  ['frost_shatter_slime', '冰霜分裂彈跳球', 'ice_bow', 'slime_cannon', '超武・冰凍彈跳分裂', 'split_bounce', 'slime', '#67e8f9', '#bbf7d0', 42, 0.85, true],
  ['crystal_blizzard', '紫冰晶暴追蹤弓', 'ice_bow', 'amethyst_shard', '超武・追蹤冰晶箭雨', 'homing_burst', 'bow', '#818cf8', '#a5f3fc', 40, 0.68, true],
  ['cryo_boomerang', '永凍彈射冰輪', 'ice_bow', 'ender_boomerang', '超武・極寒邊界彈射', 'bounce', 'boomerang', '#0ea5e9', '#e0f2fe', 44, 0.9, true],

  // Branch Group D: Redstone, Lightning & Tech Evolutions
  ['storm_trident', '雷神波賽頓之戟', 'redstone_laser', 'trident_spear', '超武・閃電三叉戟', 'lightning', 'trident', '#22d3ee', '#facc15', 56, 0.92],
  ['railgun_emerald', '紅石電磁軌道砲', 'redstone_laser', 'emerald_turret', '超武・旋轉電磁光束', 'laser_spin', 'laser', '#10b981', '#ef4444', 52, 0.85],
  ['tesla_creeper', '特斯拉電網苦力怕', 'redstone_laser', 'creeper_missile', '超武・高壓電環護盾', 'orbital', 'creeper', '#f43f5e', '#fde047', 48, 0.25],
  ['ion_meteor', '軌道離子轟炸機', 'redstone_laser', 'tnt_launcher', '超武・紅石軌道砲擊', 'meteor_rain', 'laser', '#e11d48', '#fda4af', 62, 1.1],
  ['volt_scythe', '雷霆死神收割鐮', 'redstone_laser', 'wither_scythe', '超武・電漿鐮刀風暴', 'scythe_ring', 'scythe', '#fb7185', '#fef08a', 52, 0.88],

  // Branch Group E: TNT, Creeper & Demolition Evolutions
  ['nuke_creeper', '核能苦力怕艦隊', 'tnt_launcher', 'creeper_missile', '超武・核爆護盾環＋追蹤彈', 'orbital', 'creeper', '#76ff03', '#ffea00', 58, 0.95],
  ['cluster_slime_tnt', '彈跳集束炸彈砲', 'tnt_launcher', 'slime_cannon', '超武・分裂彈跳爆破', 'split_bounce', 'tnt', '#f97316', '#84cc16', 50, 0.95],
  ['toxic_nuke', '生化劇毒核彈筒', 'tnt_launcher', 'potion_flask', '超武・毒霧核爆拋射', 'poison_zone', 'potion', '#a3e635', '#ef4444', 54, 1.05, true],
  ['quake_anvil_tnt', '裂地鐵砧爆破鎚', 'tnt_launcher', 'anvil_drop', '超武・地震重力天降', 'aura_anvil', 'anvil', '#dc2626', '#cbd5e1', 60, 1.0],
  ['wither_bomber', '凋零骷髏轟炸陣', 'tnt_launcher', 'wither_scythe', '超武・凋零爆破隕石', 'meteor_rain', 'tnt', '#71717a', '#ef4444', 58, 1.05],

  // Branch Group F: Gravity, Void & Cosmic Evolutions
  ['void_hammer', '虛空雷神重力錘', 'anvil_drop', 'ender_boomerang', '超武・虛空力場＋彈射巨錘', 'bounce', 'anvil', '#c084fc', '#38bdf8', 54, 0.95],
  ['blackhole_aura', '黑洞奇點重力場', 'anvil_drop', 'wither_scythe', '超武・超大重力絞肉場', 'aura_anvil', 'anvil', '#6366f1', '#1e1b4b', 58, 0.95],
  ['crystal_meteor', '紫晶星墜天降陣', 'anvil_drop', 'amethyst_shard', '超武・水晶流星轟炸', 'meteor_rain', 'crystal', '#d946ef', '#e9d5ff', 56, 1.0],
  ['ender_storm_ring', '終界龍息螺旋陣', 'ender_boomerang', 'amethyst_shard', '超武・終界螺旋彈幕', 'spiral_storm', 'crystal', '#a855f7', '#f0abfc', 46, 0.72],
  ['phantom_scythe', '幻影次元彈射鐮', 'ender_boomerang', 'wither_scythe', '超武・邊界彈射死神鐮', 'bounce', 'scythe', '#9333ea', '#e2e8f0', 52, 0.9],
  ['warp_turret', '空間折躍綠寶石砲', 'ender_boomerang', 'emerald_turret', '超武・極速貫穿綠光砲', 'turret_burst', 'turret', '#34d399', '#c084fc', 44, 0.48],

  // Branch Group G: Ocean, Poison, Slime & Crystal Hybrid Evolutions
  ['acid_tsunami', '深海劇毒海嘯戟', 'trident_spear', 'potion_flask', '超武・毒浪三叉戟', 'poison_zone', 'trident', '#14b8a6', '#bef264', 48, 0.9, true],
  ['royal_slime_king', '史萊姆之王彈幕砲', 'slime_cannon', 'emerald_turret', '超武・分裂綠寶石風暴', 'spiral_storm', 'slime', '#22c55e', '#fde047', 44, 0.75],
  ['venom_slime_orb', '劇毒史萊姆護盾', 'slime_cannon', 'potion_flask', '超武・毒液史萊姆彈跳', 'split_bounce', 'slime', '#84cc16', '#a855f7', 46, 0.85, true],
  ['astral_prism_crown', '星界紫晶極光冠', 'amethyst_shard', 'emerald_turret', '超武・星界追蹤十字斬', 'nova_cross', 'crystal', '#e879f9', '#34d399', 54, 0.82],
];

const SUPER_WEAPONS_LIST: WeaponDef[] = SUPER_SPECS.map(
  ([id, name, r1, r2, styleTag, pattern, iconShape, color, accentColor, baseDamage, baseCooldown, slow]) => {
    const n1 = BASE_WEAPONS_LIST.find((w) => w.id === r1)?.name ?? r1;
    const n2 = BASE_WEAPONS_LIST.find((w) => w.id === r2)?.name ?? r2;
    return {
      id,
      name,
      styleTag,
      description: `【${n1} + ${n2}】融合進階超武，釋放強化版「${styleTag.replace('超武・', '')}」毀滅敵群！`,
      isSuper: true,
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

export const BASE_WEAPON_IDS: WeaponId[] = BASE_WEAPONS_LIST.map((w) => w.id);
export const SUPER_WEAPON_IDS: WeaponId[] = SUPER_WEAPONS_LIST.map((w) => w.id);
export const ALL_WEAPON_IDS: WeaponId[] = [...BASE_WEAPON_IDS, ...SUPER_WEAPON_IDS];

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
): { canFuse: boolean; resultId?: WeaponId; resultLevel?: number; isSuper?: boolean } {
  const superId = findSuperFusionResult(a.id, b.id);
  if (superId) {
    const lv = Math.min(MAX_WEAPON_LEVEL, Math.ceil((a.level + b.level) / 2) + 1);
    return { canFuse: true, resultId: superId, resultLevel: lv, isSuper: true };
  }
  if (a.id === b.id && Math.max(a.level, b.level) < MAX_WEAPON_LEVEL) {
    const lv = Math.min(MAX_WEAPON_LEVEL, Math.max(a.level, b.level) + 1);
    return { canFuse: true, resultId: a.id, resultLevel: lv, isSuper: WEAPONS[a.id]?.isSuper };
  }
  return { canFuse: false };
}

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
    description: '橡木森林、圓石巨岩與淺水池交錯的麥塊草原！善用障礙物擋下骷髏箭矢，撐過 15 分鐘！',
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
