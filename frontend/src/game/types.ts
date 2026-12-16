export type CharacterId =
  | 'lin_dad'
  | 'lin_salmon'
  | 'lin_enyu'
  | 'lin_mom'
  | 'uncle_rourou'
  | 'uncle_ashe'
  | 'uncle_alin'
  | 'uncle_jianda'
  | 'uncle_lanzai';

export type WeaponId = string;

export type WeaponPattern =
  | 'whip'
  | 'magic_wand'
  | 'knife_line'
  | 'axe_arc'
  | 'cross_boomerang'
  | 'song_of_mana'
  | 'mannajja'
  | 'twin_doves'
  | 'vandalier'
  | 'dual_pistol_a'
  | 'dual_pistol_b'
  | 'phieraggi'
  | 'santa_water'
  | 'la_borra'
  | 'runetracer'
  | 'no_future'
  | 'thunder_loop'
  | 'fire_zone'
  | 'fan_arrow'
  | 'lightning'
  | 'gravity_arc'
  | 'orbital'
  | 'aura_anvil'
  | 'bounce'
  | 'trident'
  | 'scythe_ring'
  | 'turret_burst'
  | 'poison_zone'
  | 'split_bounce'
  | 'homing_burst'
  | 'spiral_storm'
  | 'laser_spin'
  | 'meteor_rain'
  | 'nova_cross';

export type WeaponIconShape =
  | 'sword'
  | 'axe'
  | 'dagger'
  | 'whip'
  | 'hammer'
  | 'staff'
  | 'bow'
  | 'crossbow'
  | 'spear'
  | 'flail'
  | 'hook'
  | 'knuckle'
  | 'shuriken'
  | 'laser'
  | 'tnt'
  | 'creeper'
  | 'anvil'
  | 'boomerang'
  | 'trident'
  | 'scythe'
  | 'turret'
  | 'potion'
  | 'slime'
  | 'crystal';

export type ItemId = 'revive' | 'heal' | 'invincible' | 'freeze' | 'magnet';

export type UpgradeKey =
  | 'revive_count'
  | 'attack'
  | 'move_speed'
  | 'max_hp'
  | 'pickup_range'
  | 'start_gold'
  | 'xp_gain';

export interface PlayerUpgrades {
  revive_count: number;
  max_hp: number;
  attack: number;
  move_speed: number;
  pickup_range: number;
  start_gold: number;
  xp_gain: number;
}

export type SkinId = 'classic' | 'sakura' | 'crimson' | 'frost' | 'cyber' | 'void' | 'golden';

export interface SkinDef {
  id: SkinId;
  name: string;
  icon: string;
  cost: number;
  unlockHint: string;
  primary: string;
  secondary: string;
  accent: string;
  auraColor: string;
  description: string;
}

export type DifficultyTier = 1 | 2 | 3 | 4 | 5;

export interface DifficultyDef {
  tier: DifficultyTier;
  name: string;
  shortName: string;
  icon: string;
  color: string;
  hpMult: number;
  speedMult: number;
  spawnMult: number;
  goldMult: number;
  description: string;
}

export type EliteAffix = 'armored' | 'explosive' | 'healer' | 'charger';

export type CalamityId =
  | 'brutal_hits'
  | 'twin_bosses'
  | 'no_healing'
  | 'hyper_bullets'
  | 'four_slots';

export interface CalamityDef {
  id: CalamityId;
  name: string;
  icon: string;
  color: string;
  goldBonusPct: number;
  description: string;
}

export type RelicId =
  | 'golden_rush'
  | 'giant_slayer'
  | 'twin_bond'
  | 'lone_wolf'
  | 'frost_fire'
  | 'vampiric_grail'
  | 'berserk_heart'
  | 'gale_stride'
  | 'chrono_weaver'
  | 'titan_aoe'
  | 'aegis_fortress'
  | 'thunder_lord'
  | 'magnet_king'
  | 'four_seasons'
  | 'crit_overlord';

export interface RelicDef {
  id: RelicId;
  roman: string;
  name: string;
  icon: string;
  color: string;
  cost: number; // 0 = starter unlocked
  tag: string;
  description: string;
}

export type PetId =
  | 'salmon_spirit'
  | 'lucky_shiba'
  | 'mecha_dino'
  | 'frost_penguin'
  | 'star_owl'
  | 'golden_dragon';

export interface PetDef {
  id: PetId;
  name: string;
  icon: string;
  color: string;
  accentColor: string;
  adoptCost: number;
  upgradeBaseCost: number;
  maxLevel: number;
  passiveText: string;
  activeText: string;
  evoNames: [string, string, string]; // Lv1-3, Lv4-7, Lv8-10
}

export interface GoldenEggStats {
  count: number;
  attackPct: number;
  hpBonus: number;
  moveSpeedPct: number;
  cooldownPct: number;
  goldPct: number;
  xpPct: number;
  critPct: number;
}

export interface RunRecord {
  stage_id: number;
  difficulty_tier?: number;
  character_id: CharacterId;
  partner_id: CharacterId;
  survived_seconds: number;
  kills: number;
  gold_earned: number;
  cleared: number;
  killed_dino: number;
  created_at: string;
}

export interface AwardedSkinDrop {
  character_id: CharacterId;
  skin_id: SkinId;
  already_all_owned?: boolean;
  bonus_gold?: number;
}

export interface PlayerProfile {
  username: string;
  gold: number;
  dino_cores?: number;
  unlocked_stages: number[];
  stage_clears?: Record<string, number>;
  unlocked_skins?: SkinId[];
  unlocked_char_skins?: Record<string, SkinId[]>;
  equipped_skins?: Record<string, SkinId>;
  unlocked_relics?: RelicId[];
  equipped_relics?: RelicId[];
  pet_levels?: Partial<Record<PetId, number>>;
  equipped_pet?: PetId | '';
  golden_eggs?: Record<string, GoldenEggStats>;
  awarded_skin?: AwardedSkinDrop | null;
  awarded_dino_cores?: number;
  upgrades: PlayerUpgrades;
  discovered_weapons: WeaponId[];
  total_kills: number;
  total_runs: number;
  dino_kills: number;
  has_mid_run_save: boolean;
  mid_run_saved_at: string | null;
  recent_records: RunRecord[];
}

export interface CharacterDef {
  id: CharacterId;
  name: string;
  title: string;
  personality: string;
  specialText: string;
  partnerText: string;
  primaryColor: string;
  accentColor: string;
  skinColor: string;
  hairColor: string;
  starterWeapon: WeaponId;
  baseHp: number;
  baseAttackPct: number;
  baseDefense: number;
  baseSpeedPct: number;
}

export type WeaponElement = 'fire' | 'ice' | 'thunder' | 'blast' | 'poison';

export interface ElementSetDef {
  id: WeaponElement;
  name: string;
  icon: string;
  color: string;
  bonus2Text: string;
  bonus4Text: string;
}

export interface ActiveElementSet {
  id: WeaponElement;
  count: number;
  tier: 0 | 2 | 4;
}

export type DevilPactId =
  | 'glass_cannon'
  | 'greed_king'
  | 'lone_wolf'
  | 'blood_frenzy'
  | 'chaos_swarm'
  | 'demon_forge';

export interface DevilPactDef {
  id: DevilPactId;
  name: string;
  icon: string;
  color: string;
  curseText: string;
  blessingText: string;
  repeatable?: boolean;
}

export interface WeaponDef {
  id: WeaponId;
  name: string;
  styleTag: string;
  description: string;
  isSuper: boolean;
  pairGroup: string;
  pairPartnerId?: WeaponId;
  elements: WeaponElement[]; // Base weapons have 1; Super Weapons carry 2 (or [el, el] if same element) so auto-fusing preserves set counts!
  color: string;
  accentColor: string;
  baseDamage: number;
  baseCooldown: number; // seconds
  range: number;
  pattern: WeaponPattern;
  iconShape: WeaponIconShape;
  slow?: boolean;
  recipe?: [WeaponId, WeaponId];
}

export type HiddenSecretId =
  | 'sakura_jade'
  | 'summer_sunstone'
  | 'autumn_chalice'
  | 'winter_crystal'
  | 'salmon_stele'
  | 'ender_egg'
  | 'family_recipe'
  | 'golden_crown';

export interface HiddenSecretDef {
  id: HiddenSecretId;
  name: string;
  icon: string;
  color: string;
  accentColor: string;
  seasonHint?: Season;
  rewardText: string;
}

export interface WeaponInstance {
  uid: string;
  id: WeaponId;
  level: number; // 1 to 10
  cooldownTimer: number;
  maxCooldown?: number;
}

export interface ItemDef {
  id: ItemId;
  name: string;
  shortName: string;
  description: string;
  color: string;
  accentColor: string;
  autoTrigger?: boolean;
}

export interface StageDef {
  id: number;
  name: string;
  subtitle: string;
  themeColor: string;
  tileA: string;
  tileB: string;
  tileAccent: string;
  difficultyMult: number;
  goldMult: number;
  description: string;
}

export interface LevelUpChoice {
  uid: string;
  weaponId: WeaponId;
  displayLevel: number;
  isUpgrade?: boolean;
  isItem?: boolean;
  itemId?: ItemId;
  isBonusGold?: boolean;
  goldAmount?: number;
}

export type Season = 'spring' | 'summer' | 'autumn' | 'winter';

export interface SynergyDef {
  id: string;
  name: string;
  icon: string;
  color: string;
  description: string;
}

export interface BossChestRewardItem {
  uid: string;
  kind: 'weapon_upgrade' | 'weapon_new' | 'gold' | 'reroll';
  weaponId?: WeaponId;
  newLevel?: number;
  amount?: number;
  label: string;
}

export interface BossChestEvent {
  tier: 1 | 3 | 5;
  title: string;
  bonusGold: number;
  rewards: BossChestRewardItem[];
}

export interface HudSnapshot {
  hp: number;
  maxHp: number;
  level: number;
  xp: number;
  xpToNext: number;
  gold: number;
  kills: number;
  elapsedSeconds: number;
  stageDuration: number; // 900s = 15 minutes
  waveTier: number; // 1 to 5 (upgrades every 3 minutes)
  waveName: string;
  season: Season;
  stageCleared: boolean;
  dinoActive: boolean;
  dinoHp: number;
  dinoMaxHp: number;
  dinoCount: number;
  dinoKilled: boolean;
  bossName: string | null;
  bossHp: number;
  bossMaxHp: number;
  weapons: WeaponInstance[];
  items: (ItemId | null)[];
  ultCooldown: number;
  ultMaxCooldown: number;
  hasActiveUlt: boolean;
  invincibleTimer: number;
  freezeTimer: number;
  revivesLeft: number;
  secretsFound: number;
  rerollsLeft: number;
  synergy: SynergyDef | null;
  bossChestEvent: BossChestEvent | null;
  pendingLevelUps: number;
  levelUpChoices: LevelUpChoice[] | null;
  levelUpTitle: string | null;
  bannerMessage: string | null;
  paused: boolean;
  gameOver: boolean;
  gameOverReason: string;
  discoveredWeapons: WeaponId[];
  speedMult: number;
  attackPct: number;
  defensePct: number;
  speedPct: number;
  activeElementSets: ActiveElementSet[];
  activePacts: DevilPactId[];
  devilAltarChoices: DevilPactId[] | null;
  difficultyTier: DifficultyTier;
  activeCalamities: CalamityId[];
  maxWeaponSlots: number;
  miniBossKills: number;
  equippedRelics: RelicId[];
  equippedPet: PetId | '';
  petLevel: number;
  shieldCharges: number;
  goldenEggCount: number;
  critPct: number;
}

export type MapLayoutId = 'cross' | 'corridor' | 'x_shape' | 'grid' | 'ring';
export type MapLayoutChoice = 'random' | MapLayoutId;

export interface SerializableMidRunState {
  version: number;
  worldSeed?: number;
  mapLayout?: MapLayoutId;
  stageId: number;
  difficultyTier?: DifficultyTier;
  calamities?: CalamityId[];
  equippedRelics?: RelicId[];
  equippedPet?: PetId | '';
  petLevel?: number;
  miniBossKills?: number;
  shieldCharges?: number;
  characterId: CharacterId;
  partnerId: CharacterId;
  skinId?: SkinId;
  partnerSkinId?: SkinId;
  playerX: number;
  playerY: number;
  partnerX: number;
  partnerY: number;
  hp: number;
  maxHp: number;
  level: number;
  xp: number;
  xpToNext: number;
  gold: number;
  kills: number;
  elapsedSeconds: number;
  stageCleared: boolean;
  dinoActive: boolean;
  dinoHp: number;
  dinoMaxHp: number;
  dinoKilled: boolean;
  weapons: WeaponInstance[];
  items: (ItemId | null)[];
  ultCooldown: number;
  invincibleTimer: number;
  freezeTimer: number;
  revivesLeft?: number;
  rerollsLeft?: number;
  collectedSecrets?: string[];
  activePacts?: DevilPactId[];
  usedAltars?: string[];
  discoveredWeapons: WeaponId[];
}
