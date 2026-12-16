import { soundEngine } from './audio';
import {
  BASE_WEAPON_IDS,
  calcNextLevelXp,
  canFuseWeapons,
  CHARACTERS,
  computeElementSets,
  DEVIL_PACT_IDS,
  DEVIL_PACTS,
  ELEMENT_SETS,
  ELITE_AFFIX_META,
  EMPTY_GOLDEN_EGG_STATS,
  getCalamityGoldMult,
  getDifficultyDef,
  getPairSynergy,
  getPetEvoStage,
  getWeaponMaxLevel,
  HIDDEN_SECRETS,
  ITEM_IDS,
  ITEMS,
  MAP_LAYOUTS,
  MAX_WEAPON_SLOTS,
  MINI_BOSS_INTERVAL_SECONDS,
  PETS,
  STAGE_DURATION_SECONDS,
  STAGES,
  WEAPONS,
} from './data';
import {
  drawCharacterSprite,
  drawEnemySprite,
  drawItemIcon,
  drawObstacleSprite,
  drawRealisticProjectile,
  drawWeaponIcon,
  EnemyKind,
  ObstacleKind,
} from './sprites';
import {
  BossChestEvent,
  BossChestRewardItem,
  CalamityId,
  CharacterId,
  DevilPactId,
  DifficultyTier,
  EliteAffix,
  GoldenEggStats,
  HiddenSecretId,
  HudSnapshot,
  ItemId,
  LevelUpChoice,
  MapLayoutChoice,
  MapLayoutId,
  PetId,
  PlayerUpgrades,
  RelicId,
  Season,
  SerializableMidRunState,
  SkinId,
  SynergyDef,
  WeaponElement,
  WeaponId,
  WeaponInstance,
} from './types';

interface Obstacle {
  x: number;
  y: number;
  w: number;
  h: number;
  kind: ObstacleKind;
}

interface TerrainPatch {
  x: number;
  y: number;
  w: number;
  h: number;
  kind:
    | 'water'
    | 'path'
    | 'soulsand'
    | 'lava'
    | 'speedpad'
    | 'chorus'
    | 'flower_bed'
    | 'wheat_field'
    | 'ice_lake'
    | 'campfire_pad'
    | 'ancient_plaza'
    | 'wood_bridge'
    | 'ender_portal'
    | 'village_shrine';
}

type WorldPropKind =
  | 'tulip'
  | 'sunflower'
  | 'mushroom'
  | 'pumpkin'
  | 'haybale'
  | 'snowman'
  | 'ice_crystal'
  | 'lantern'
  | 'stump'
  | 'lilypad';

interface WorldProp {
  x: number;
  y: number;
  kind: WorldPropKind;
  variant: number;
}

interface Enemy {
  id: number;
  kind: EnemyKind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  hp: number;
  maxHp: number;
  speed: number;
  xpValue: number;
  goldChance: number;
  shootTimer: number;
  slowTimer: number;
  burnTimer?: number;
  burnDps?: number;
  hurtTimer: number;
  walkPhase: number;
  facingRight: boolean;
  isDino?: boolean;
  dinoTier?: number;
  isElite?: boolean;
  isMiniBoss?: boolean;
  bossName?: string;
  bossSkillTimer?: number;
  bossSkillCount?: number;
  isTreasureGoblin?: boolean;
  fleeTimer?: number;
  kbVx?: number;
  kbVy?: number;
  hitSquash?: number;
  affixes?: EliteAffix[];
  healAuraTimer?: number;
  chargeState?: 'idle' | 'windup' | 'charging';
  chargeTimer?: number;
  chargeDirX?: number;
  chargeDirY?: number;
}

interface DeathBomb {
  x: number;
  y: number;
  radius: number;
  timer: number;
  maxTimer: number;
}

type SuperFusionStyle =
  | 'plasma_cross'
  | 'frostfire_vortex'
  | 'nuke_ring'
  | 'void_collapse'
  | 'acid_wave'
  | 'phantom_scythes'
  | 'slime_crown'
  | 'mjolnir_bolts'
  | 'celestial_star'
  | 'world_vines'
  | 'volcano_eruption'
  | 'aurora_prism';

interface SuperFusionAnim {
  weaponId: WeaponId;
  weaponName: string;
  color: string;
  accent: string;
  style: SuperFusionStyle;
  elapsed: number;
  duration: number;
}

interface PlayerProjectile {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  damage: number;
  color: string;
  accentColor: string;
  life: number;
  maxLife: number;
  pierce: number;
  hitIds: Set<number>;
  kind:
    | 'arrow'
    | 'fireball'
    | 'missile'
    | 'tnt'
    | 'boomerang'
    | 'whip'
    | 'mana_wave'
    | 'wand_bolt'
    | 'knife'
    | 'axe'
    | 'cross'
    | 'pistol_bolt'
    | 'dove_shot'
    | 'runetracer'
    | 'holy_flask'
    | 'slash'
    | 'laser'
    | 'lightning'
    | 'anvil'
    | 'meteor'
    | 'slime_ball'
    | 'scythe';
  explodeRadius?: number;
  slowDuration?: number;
  homing?: boolean;
  gravity?: number;
  bounceScreen?: boolean;
  bounceObstacles?: boolean;
  explodeOnBounce?: boolean;
  explodeOnHit?: boolean;
  hitExplodeCd?: number;
  boomerangAx?: number;
  boomerangAy?: number;
  boomerangInitVx?: number;
  boomerangInitVy?: number;
  boomerangReversed?: boolean;
  heavyHit?: boolean;
  splitOnHit?: boolean;
  leaveZone?: {
    radius: number;
    duration: number;
    color: string;
    slow?: boolean;
    pullTowardPlayer?: boolean;
    pullSpeed?: number;
    growRate?: number;
  };
  knockback?: number;
  angle?: number;
  spinSpeed?: number;
  width?: number;
  height?: number;
  endX?: number;
  endY?: number;
  targetX?: number;
  targetY?: number;
  elementTag?: 'fire' | 'ice' | 'thunder' | 'blast' | 'poison';
  prismSplitUsed?: boolean;
}

interface ImpactSlash {
  x: number;
  y: number;
  angle: number;
  size: number;
  color: string;
  life: number;
  maxLife: number;
  isCrit: boolean;
}

interface DelayedVolley {
  timer: number;
  fn: () => void;
}

interface GroundZone {
  x: number;
  y: number;
  radius: number;
  damage: number;
  color: string;
  life: number;
  maxLife: number;
  tickTimer: number;
  slow?: boolean;
  pullTowardPlayer?: boolean;
  pullSpeed?: number;
  growRate?: number;
}

interface EnemyBullet {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  color: string;
  life: number;
  damage?: number;
}

interface Pickup {
  x: number;
  y: number;
  kind: 'xp' | 'gold' | 'item' | 'weapon_chest';
  value: number;
  itemId?: ItemId;
  magnetized?: boolean;
  bobOffset: number;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  life: number;
  maxLife: number;
}

interface FloatingText {
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
  size: number;
}

interface Shockwave {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  color: string;
  life: number;
  maxLife: number;
}

const TILE_SIZE = 48;
const CHUNK_SIZE = TILE_SIZE * 12; // 576x576 per chunk
const LAYOUT_PERIOD = CHUNK_SIZE * 10; // 5,760px seamless repeating layout cell
const WORLD_SPAN_CHUNKS = 1400; // 1400 chunks = 806,400px (10x larger & exact multiple of LAYOUT_PERIOD!)
const WORLD_SPAN = WORLD_SPAN_CHUNKS * CHUNK_SIZE; // 806,400 x 806,400 seamless endless wrap-around world
const WORLD_HALF = WORLD_SPAN / 2; // 403,200px in every direction, wrapping seamlessly top<->bottom & left<->right!

const SEASON_PALETTES: Record<
  Season,
  { tileA: string; tileB: string; accent: string; label: string }
> = {
  spring: { tileA: '#65a844', tileB: '#5c9c3d', accent: '#f9a8d4', label: '🌸 春季・櫻花原野' },
  summer: { tileA: '#438929', tileB: '#3a7a22', accent: '#86efac', label: '☀️ 夏季・翠綠盛夏' },
  autumn: { tileA: '#b4692c', tileB: '#a35c23', accent: '#facc15', label: '🍁 秋季・楓紅金秋' },
  winter: { tileA: '#cbd5e1', tileB: '#dbeafe', accent: '#7dd3fc', label: '❄️ 冬季・銀白雪原' },
};

interface HiddenSecretNode {
  uid: string;
  secretId: HiddenSecretId;
  x: number;
  y: number;
}

interface TntBarrelNode {
  uid: string;
  x: number;
  y: number;
}

interface InteractiveNode {
  uid: string;
  x: number;
  y: number;
}

interface WeatherEvent {
  season: Season;
  timer: number;
  maxDuration: number;
  windDirX: number;
  windDirY: number;
  stormStrikeTimer: number;
  vortexes: { x: number; y: number; radius: number }[];
  campfires: { x: number; y: number; healTick: number }[];
}

interface MapDynamicEvent {
  uid: string;
  kind: 'capture_ring' | 'challenge_obelisk' | 'merchant_camp';
  x: number;
  y: number;
  radius: number;
  timeLeft: number;
  maxTime: number;
  progress: number;
  targetProgress: number;
  active: boolean;
  spawnedWave?: boolean;
  purchased?: boolean;
}

interface BossArena {
  cx: number;
  cy: number;
  radius: number;
  pillars: { x: number; y: number; w: number; h: number }[];
  color: string;
  isDino: boolean;
}

interface WorldChunk {
  obstacles: Obstacle[];
  patches: TerrainPatch[];
  props: WorldProp[];
  barrels: TntBarrelNode[];
  crates: InteractiveNode[];
  jumpPads: InteractiveNode[];
  prismPillars: InteractiveNode[];
  secret?: HiddenSecretNode;
  altar?: { uid: string; x: number; y: number };
}

const WAVE_NAMES = [
  '第 1 波・先鋒魔潮',
  '第 2 波・疾走與射手進化',
  '第 3 波・爆破與女巫彈幕',
  '第 4 波・重裝鐵魔像菁英',
  '第 5 波・深淵終極魔潮',
];

let uidCounter = 1;
function nextUid(prefix: string): string {
  return `${prefix}_${uidCounter++}_${Math.random().toString(36).slice(2, 6)}`;
}

// Deterministic pseudo-random for consistent chunk generation
function seededRandom(seed: number): () => number {
  let s = Math.abs(seed | 0) % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

export class GameEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private onHudUpdate: (hud: HudSnapshot) => void;

  private stageId: number;
  private characterId: CharacterId;
  private partnerId: CharacterId;
  private upgrades: PlayerUpgrades;
  private synergy: SynergyDef;
  private difficultyTier: DifficultyTier = 1;
  private skinId: SkinId = 'classic';
  private partnerSkinId: SkinId = 'classic';
  private worldSeed: number;
  private spawnSafeX = 0;
  private spawnSafeY = 0;

  private rafId: number | null = null;
  private lastTimestamp = 0;
  private hudAccumulator = 0;

  // Input (Keyboard + Touch Virtual Joystick for iPad / Phone)
  private keys = new Set<string>();
  private touchId: number | null = null;
  private joyOriginX = 0;
  private joyOriginY = 0;
  private joyCurX = 0;
  private joyCurY = 0;
  private joyDx = 0;
  private joyDy = 0;

  // On-demand Minecraft Chunks for 24,000 x 24,000 giant world
  private chunkCache = new Map<string, WorldChunk>();

  // Player & Partner
  private playerX = 0;
  private playerY = 0;
  private playerFacingRight = true;
  private playerMoveAngle = 0;
  private playerWalkPhase = 0;
  private hurtIFrames = 0;

  private partnerX = -48;
  private partnerY = 20;
  private partnerFacingRight = true;
  private partnerWalkPhase = 0;
  private partnerAttackTimer = 0.6;
  private partnerPassiveTimer = 12;

  // Stats
  private hp = 10;
  private maxHp = 10;
  private level = 1;
  private xp = 0;
  private xpToNext = calcNextLevelXp(1);
  private gold = 0;
  private kills = 0;
  private elapsedSeconds = 0;
  private currentWaveTier = 1;
  private stageCleared = false;
  private dinoActive = false;
  private dinoKilled = false;
  private dinoSpawnTimer = 30;
  private dinoWaveCount = 0;
  private postDinoBonusTimer = 0;
  private fusionAnims: SuperFusionAnim[] = [];

  // Weapons & Items
  private weapons: WeaponInstance[] = [];
  private items: (ItemId | null)[] = [null, null, null];
  private discoveredWeapons = new Set<WeaponId>();

  // Continuous VS-style weapon timers (Orbitals & Garlic Aura)
  private orbitalAngle = 0;
  private orbitalHitCooldowns = new Map<number, number>();
  private auraTickTimer = 0;

  // Ult & Buffs
  private ultCooldown = 0;
  private ultMaxCooldown = 20;
  private cryingAnimTimer = 0;
  private invincibleTimer = 0;
  private freezeTimer = 0;
  private revivesLeft = 0;

  // Hidden Map Secrets (exploration collectibles), Campfire healing, Ender Portals & TNT Barrels
  private collectedSecrets = new Set<string>();
  private explodedBarrels = new Set<string>();
  private secretAtkBonus = 0;
  private secretSpeedBonus = 0;
  private secretXpBonus = 0;
  private campfireHealTimer = 4;
  private portalCooldown = 0;
  private goblinEventTimer = 115;

  // Level-up & Boss Chest Roulette queue
  private pendingLevelUps = 0;
  private rerollsLeft = 3;
  private levelUpChoices: LevelUpChoice[] | null = null;
  private levelUpTitle: string | null = null;
  private bossChestEvent: BossChestEvent | null = null;
  private activePacts = new Set<DevilPactId>();
  private usedAltars = new Set<string>();
  private devilAltarChoices: DevilPactId[] | null = null;
  private thunderAttackCounter = 0;
  private inSetEffect = false;
  private lastSeason: Season | null = null;
  private lastAnnouncedMinute = 0;
  private charPassiveTimer = 20;

  // UI & State (NO screen shake for zero dizziness!)
  private paused = false;
  private gameOver = false;
  private gameOverReason = '';
  private bannerMessage: string | null = null;
  private bannerTimer = 0;
  private speedMult = 1;

  // Entities
  private enemyIdCounter = 1;
  private enemies: Enemy[] = [];
  private projectiles: PlayerProjectile[] = [];
  private groundZones: GroundZone[] = [];
  private enemyBullets: EnemyBullet[] = [];
  private pickups: Pickup[] = [];
  private particles: Particle[] = [];
  private texts: FloatingText[] = [];
  private shockwaves: Shockwave[] = [];
  private impactSlashes: ImpactSlash[] = [];
  private delayedVolleys: DelayedVolley[] = [];
  private doveSweepAngle = 0;
  private phieraggiAngle = 0;
  private spawnTimer = 0.2;
  private ringSpawnTimer = 26;
  private mapLayout: MapLayoutId = 'cross';
  // 1/2/3/5/7 Interactive Map Systems
  private brokenCrates = new Set<string>();
  private jumpPadCooldowns = new Map<string, number>();
  private playerDashVx = 0;
  private playerDashVy = 0;
  private playerDashTimer = 0;
  private terrainReactionCd = 0;
  private weatherCooldown = 48;
  private activeWeather: WeatherEvent | null = null;
  private mapEventCooldown = 35;
  private activeMapEvent: MapDynamicEvent | null = null;
  private merchantAtkBonus = 0;
  private nearCampfireBuff = false;
  private bossArena: BossArena | null = null;
  // 1/4/6 Challenge Systems: Elite Death Bombs, Tactical Formations, Stackable Calamities
  private activeCalamities = new Set<CalamityId>();
  private deathBombs: DeathBomb[] = [];
  private formationIndex = 0;

  // 5/7/8 Meta-Progression Systems: Tarot Relics, Guardian Pet & Golden Eggs
  private equippedRelics = new Set<RelicId>();
  private equippedPet: PetId | '' = '';
  private petLevel = 0;
  private goldenEggs: GoldenEggStats = { ...EMPTY_GOLDEN_EGG_STATS };
  private petX = 48;
  private petY = -20;
  private petBobPhase = 0;
  private petActionTimer = 2.8;
  private dragonShieldTimer = 20;
  private miniBossKills = 0;
  private shieldCharges = 0;
  private aegisTimer = 30;
  private thunderRelicTimer = 1.8;
  private springRelicHealTimer = 15;
  private vampiricKillCounter = 0;
  private isPlayerMoving = false;
  private petBeams: { x1: number; y1: number; x2: number; y2: number; color: string; life: number; maxLife: number }[] = [];

  constructor(
    canvas: HTMLCanvasElement,
    config: {
      stageId: number;
      characterId: CharacterId;
      partnerId: CharacterId;
      difficultyTier?: DifficultyTier;
      calamities?: CalamityId[];
      equippedRelics?: RelicId[];
      equippedPet?: PetId | '';
      petLevel?: number;
      goldenEggs?: GoldenEggStats;
      skinId?: SkinId;
      partnerSkinId?: SkinId;
      mapLayout?: MapLayoutChoice;
      upgrades: PlayerUpgrades;
      restoredState?: SerializableMidRunState | null;
      onHudUpdate: (hud: HudSnapshot) => void;
    }
  ) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('無法初始化 2D Canvas');
    this.ctx = ctx;
    this.onHudUpdate = config.onHudUpdate;

    this.stageId = config.restoredState ? config.restoredState.stageId : config.stageId;
    this.characterId = config.restoredState ? config.restoredState.characterId : config.characterId;
    this.partnerId = config.restoredState ? config.restoredState.partnerId : config.partnerId;
    this.difficultyTier = config.restoredState?.difficultyTier ?? config.difficultyTier ?? 1;
    this.activeCalamities = new Set(config.restoredState?.calamities ?? config.calamities ?? []);
    this.equippedRelics = new Set(config.restoredState?.equippedRelics ?? config.equippedRelics ?? []);
    this.equippedPet = config.restoredState?.equippedPet ?? config.equippedPet ?? '';
    this.petLevel = config.restoredState?.petLevel ?? config.petLevel ?? 0;
    this.goldenEggs = { ...EMPTY_GOLDEN_EGG_STATS, ...(config.goldenEggs ?? {}) };
    this.skinId = config.restoredState?.skinId ?? config.skinId ?? 'classic';
    this.partnerSkinId = config.restoredState?.partnerSkinId ?? config.partnerSkinId ?? 'classic';
    this.upgrades = config.upgrades;
    this.synergy = getPairSynergy(this.characterId, this.partnerId);
    this.ultMaxCooldown = this.synergy.id === 'brothers_bond' ? 17 : 20;
    this.worldSeed = config.restoredState?.worldSeed ?? Math.floor(Math.random() * 900000 + 10000);

    if (config.restoredState?.mapLayout) {
      this.mapLayout = config.restoredState.mapLayout;
    } else if (config.mapLayout && config.mapLayout !== 'random') {
      this.mapLayout = config.mapLayout;
    } else {
      const picked = MAP_LAYOUTS[Math.floor(Math.random() * MAP_LAYOUTS.length)];
      this.mapLayout = picked.id;
    }

    if (config.restoredState) {
      this.spawnSafeX = config.restoredState.playerX;
      this.spawnSafeY = config.restoredState.playerY;
      this.restoreState(config.restoredState);
    } else {
      this.initFreshRun();
    }

    this.bindEvents();
    this.emitHud();
  }

  private isPlayablePoint(x: number, y: number, margin = 0): boolean {
    // Endless, boundary-free seamless map: every layout tiles periodically in all 4 directions (top/bottom/left/right connected!)
    const P = LAYOUT_PERIOD; // 5,760px
    const halfP = P / 2;
    const lx = ((((x + halfP) % P) + P) % P) - halfP;
    const ly = ((((y + halfP) % P) + P) % P) - halfP;

    switch (this.mapLayout) {
      case 'cross': {
        // Endless Giant Cross Boulevards + Grand Central Plazas repeating seamlessly up/down/left/right
        const armHalf = 1480 - margin;
        return Math.abs(lx) <= armHalf || Math.abs(ly) <= armHalf || Math.hypot(lx, ly) <= 2350 - margin;
      }
      case 'corridor': {
        // Endless Wide Grand Corridors linked horizontally AND vertically with battle halls (no dead ends!)
        const halfH = Math.abs(lx) < 920 ? 1850 : 1220;
        const vertBridge = Math.abs(lx) <= 1020 - margin;
        return Math.abs(ly) <= halfH - margin || vertBridge;
      }
      case 'x_shape': {
        // Endless Seamless Diagonal X-Crossroads tiling top/bottom/left/right
        const d1 = Math.abs(lx - ly) * Math.SQRT1_2;
        const d2 = Math.abs(lx + ly) * Math.SQRT1_2;
        const armHalf = 1380 - margin;
        return d1 <= armHalf || d2 <= armHalf || Math.hypot(lx, ly) <= 2200 - margin;
      }
      case 'grid': {
        // Endless Citadel Avenues repeating seamlessly every 5,760px
        const armHalf = 1380 - margin;
        return Math.abs(lx) <= armHalf || Math.abs(ly) <= armHalf;
      }
      case 'ring': {
        // Endless Grand Ring Sanctuaries linked by 4 cardinal bridges in every repeating cell
        const r = Math.hypot(lx, ly);
        if (r <= 1900 - margin) return true;
        if (Math.abs(lx) <= 960 - margin || Math.abs(ly) <= 960 - margin) return true;
        return Math.abs(r - 2450) <= 780 - margin;
      }
    }
  }

  private pickRandomPlayableSpawn(): { x: number; y: number } {
    for (let attempt = 0; attempt < 80; attempt++) {
      // Spawn anywhere across the 10x expanded 806,400 x 806,400 endless world!
      const cellX = (Math.floor(Math.random() * 81) - 40) * LAYOUT_PERIOD;
      const cellY = (Math.floor(Math.random() * 81) - 40) * LAYOUT_PERIOD;
      const x = Math.round(cellX + (Math.random() * 2 - 1) * 1400);
      const y = Math.round(cellY + (Math.random() * 2 - 1) * 1400);
      if (this.isPlayablePoint(x, y, 120)) return { x, y };
    }
    return { x: 0, y: 0 };
  }

  private findNearbyPlayablePoint(
    cx: number,
    cy: number,
    minDist: number,
    maxDist: number,
    margin = 36
  ): { x: number; y: number } | null {
    for (let attempt = 0; attempt < 18; attempt++) {
      const ang = Math.random() * Math.PI * 2;
      const dist = minDist + Math.random() * (maxDist - minDist);
      const x = cx + Math.cos(ang) * dist;
      const y = cy + Math.sin(ang) * dist;
      if (this.isPlayablePoint(x, y, margin) && !this.pointHitsObstacle(x, y, margin * 0.5)) {
        return { x, y };
      }
    }
    return null;
  }

  // Smooth randomized 4-season biome field mathematically periodic across WORLD_SPAN (zero wrap seam!)
  private getSeasonAt(wx: number, wy: number): Season {
    const s1 = (this.worldSeed % 997) * 0.017;
    const s2 = ((this.worldSeed * 7) % 991) * 0.013;
    const fA = (Math.PI * 2 * 70) / WORLD_SPAN;
    const fB = (Math.PI * 2 * 41) / WORLD_SPAN;
    const fC = (Math.PI * 2 * 36) / WORLD_SPAN;
    const v =
      Math.sin(wx * fA + s1) * 0.55 +
      Math.cos(wy * fA + s2) * 0.55 +
      Math.sin((wx + wy) * fB - s1) * 0.45 +
      Math.cos((wx - wy) * fC + s2) * 0.35;
    if (v < -0.45) return 'winter';
    if (v < 0.05) return 'autumn';
    if (v < 0.52) return 'spring';
    return 'summer';
  }

  private getChunk(cx: number, cy: number): WorldChunk {
    const key = `${cx},${cy}`;
    const cached = this.chunkCache.get(key);
    if (cached) return cached;

    const chunk: WorldChunk = {
      obstacles: [],
      patches: [],
      props: [],
      barrels: [],
      crates: [],
      jumpPads: [],
      prismPillars: [],
    };
    // Wrap chunk seed modulo WORLD_SPAN_CHUNKS so top<->bottom and left<->right wrap seamlessly!
    const wcx = ((cx % WORLD_SPAN_CHUNKS) + WORLD_SPAN_CHUNKS) % WORLD_SPAN_CHUNKS;
    const wcy = ((cy % WORLD_SPAN_CHUNKS) + WORLD_SPAN_CHUNKS) % WORLD_SPAN_CHUNKS;
    const rand = seededRandom(this.worldSeed ^ (wcx * 73856093) ^ (wcy * 19349663) ^ (this.stageId * 83492791));
    const baseX = cx * CHUNK_SIZE;
    const baseY = cy * CHUNK_SIZE;
    const centerSeason = this.getSeasonAt(baseX + CHUNK_SIZE / 2, baseY + CHUNK_SIZE / 2);

    // 1. Rich Seasonal / Stage floor patches (1-2 per chunk: flower beds, wheat fields, ice lakes, campfires, plazas!)
    const patchCount = rand() < 0.45 ? 2 : 1;
    for (let pi = 0; pi < patchCount; pi++) {
      const pw = (2 + Math.floor(rand() * 3)) * TILE_SIZE;
      const ph = (2 + Math.floor(rand() * 3)) * TILE_SIZE;
      const px = baseX + Math.floor(rand() * 8) * TILE_SIZE;
      const py = baseY + Math.floor(rand() * 8) * TILE_SIZE;
      let kind: TerrainPatch['kind'] = 'path';
      const rRoll = rand();
      if (rRoll < 0.08) {
        kind = 'campfire_pad'; // Restoring campfire plaza!
      } else if (rRoll < 0.14) {
        kind = 'ender_portal'; // Ender warp portal!
      } else if (rRoll < 0.22) {
        kind = 'village_shrine'; // Pixel village shrine plaza!
      } else if (rRoll < 0.28) {
        kind = 'ancient_plaza';
      } else if (this.stageId === 2) {
        kind = rand() < 0.55 ? 'soulsand' : 'lava';
      } else if (this.stageId === 3) {
        kind = rand() < 0.55 ? 'speedpad' : 'chorus';
      } else {
        if (centerSeason === 'spring') {
          kind = rRoll < 0.52 ? 'flower_bed' : rRoll < 0.78 ? 'water' : 'path';
        } else if (centerSeason === 'summer') {
          kind = rRoll < 0.48 ? 'flower_bed' : rRoll < 0.74 ? 'water' : 'path';
        } else if (centerSeason === 'autumn') {
          kind = rRoll < 0.6 ? 'wheat_field' : rRoll < 0.8 ? 'path' : 'water';
        } else {
          kind = rRoll < 0.6 ? 'ice_lake' : rRoll < 0.82 ? 'speedpad' : 'ancient_plaza';
        }
      }
      const finalW =
        kind === 'campfire_pad'
          ? TILE_SIZE * 2
          : kind === 'ender_portal'
          ? TILE_SIZE * 1.5
          : kind === 'village_shrine'
          ? TILE_SIZE * 3
          : pw;
      const finalH =
        kind === 'campfire_pad'
          ? TILE_SIZE * 2
          : kind === 'ender_portal'
          ? TILE_SIZE * 1.5
          : kind === 'village_shrine'
          ? TILE_SIZE * 3
          : ph;
      chunk.patches.push({ x: px, y: py, w: finalW, h: finalH, kind });

      // 55% chance to build a wooden bridge spanning across water!
      if (kind === 'water' && rand() < 0.55) {
        const horiz = rand() < 0.5;
        if (horiz) {
          chunk.patches.push({
            x: px - 12,
            y: py + finalH / 2 - 20,
            w: finalW + 24,
            h: 40,
            kind: 'wood_bridge',
          });
        } else {
          chunk.patches.push({
            x: px + finalW / 2 - 20,
            y: py - 12,
            w: 40,
            h: finalH + 24,
            kind: 'wood_bridge',
          });
        }
      }
    }

    // 2. Solid seasonal obstacles (2 to 3 per chunk, spaced cleanly)
    const obsCount = 2 + (rand() < 0.5 ? 1 : 0);
    for (let i = 0; i < obsCount; i++) {
      let kind: ObstacleKind;
      if (this.stageId === 2) {
        const netherPool: ObstacleKind[] =
          centerSeason === 'winter'
            ? ['obsidian_pillar', 'ice_pillar', 'nether_wall']
            : ['obsidian_pillar', 'nether_wall', 'glowstone_tower'];
        kind = netherPool[Math.floor(rand() * netherPool.length)];
      } else if (this.stageId === 3) {
        const endPool: ObstacleKind[] =
          centerSeason === 'winter'
            ? ['end_pillar', 'ice_pillar', 'purpur_ruin']
            : ['end_pillar', 'purpur_ruin', 'obsidian_pillar'];
        kind = endPool[Math.floor(rand() * endPool.length)];
      } else {
        if (centerSeason === 'spring') {
          kind = rand() < 0.65 ? 'sakura_tree' : rand() < 0.5 ? 'cobble_rock' : 'wood_ruin';
        } else if (centerSeason === 'summer') {
          kind = rand() < 0.6 ? 'oak_tree' : rand() < 0.5 ? 'cobble_rock' : 'wood_ruin';
        } else if (centerSeason === 'autumn') {
          kind = rand() < 0.65 ? 'autumn_tree' : rand() < 0.5 ? 'wood_ruin' : 'cobble_rock';
        } else {
          kind = rand() < 0.55 ? 'snow_pine' : 'ice_pillar';
        }
      }

      const isWall = kind === 'wood_ruin' || kind === 'nether_wall' || kind === 'purpur_ruin';
      const ow = isWall ? (rand() < 0.5 ? TILE_SIZE * 2.2 : TILE_SIZE * 1.15) : TILE_SIZE * 1.2;
      const oh = isWall ? (ow > TILE_SIZE * 1.8 ? TILE_SIZE * 1.05 : TILE_SIZE * 2.2) : TILE_SIZE * 1.2;
      const ox = baseX + 48 + rand() * (CHUNK_SIZE - 96 - ow);
      const oy = baseY + 48 + rand() * (CHUNK_SIZE - 96 - oh);

      // Keep initial random spawn zone safe & clear
      if (Math.hypot(ox + ow / 2 - this.spawnSafeX, oy + oh / 2 - this.spawnSafeY) < 210) continue;

      let overlap = false;
      for (const existing of chunk.obstacles) {
        if (
          ox < existing.x + existing.w + 85 &&
          ox + ow + 85 > existing.x &&
          oy < existing.y + existing.h + 85 &&
          oy + oh + 85 > existing.y
        ) {
          overlap = true;
          break;
        }
      }
      if (!overlap) {
        chunk.obstacles.push({ x: ox, y: oy, w: ow, h: oh, kind });
      }
    }

    // 2.5 Rich Non-Blocking Seasonal Scenery Props (6-9 decorative props per chunk!)
    const propPools: Record<Season, WorldPropKind[]> = {
      spring: ['tulip', 'tulip', 'mushroom', 'lantern', 'stump'],
      summer: ['sunflower', 'tulip', 'mushroom', 'stump', 'lantern'],
      autumn: ['pumpkin', 'haybale', 'mushroom', 'stump', 'lantern'],
      winter: ['snowman', 'ice_crystal', 'ice_crystal', 'lantern', 'stump'],
    };
    const pool = propPools[centerSeason];
    const propCount = 6 + Math.floor(rand() * 4);
    for (let i = 0; i < propCount; i++) {
      const px = baseX + 26 + rand() * (CHUNK_SIZE - 52);
      const py = baseY + 26 + rand() * (CHUNK_SIZE - 52);
      const hitsObs = chunk.obstacles.some(
        (o) => px >= o.x - 14 && px <= o.x + o.w + 14 && py >= o.y - 14 && py <= o.y + o.h + 14
      );
      if (hitsObs) continue;
      const inWater = chunk.patches.some(
        (p) => p.kind === 'water' && px >= p.x + 10 && px <= p.x + p.w - 10 && py >= p.y + 10 && py <= p.y + p.h - 10
      );
      const pKind: WorldPropKind = inWater ? 'lilypad' : pool[Math.floor(rand() * pool.length)];
      chunk.props.push({ x: px, y: py, kind: pKind, variant: Math.floor(rand() * 3) });
    }

    // 2.8 Explodable Wild TNT Barrels (~38% chance per chunk, 1-2 barrels for chain-detonation fun!)
    if (rand() < 0.38) {
      const bCount = rand() < 0.4 ? 2 : 1;
      for (let bi = 0; bi < bCount; bi++) {
        const bx = baseX + 70 + rand() * (CHUNK_SIZE - 140);
        const by = baseY + 70 + rand() * (CHUNK_SIZE - 140);
        const farFromSpawn = Math.hypot(bx - this.spawnSafeX, by - this.spawnSafeY) > 260;
        const hitsObs = chunk.obstacles.some(
          (o) => bx >= o.x - 24 && bx <= o.x + o.w + 24 && by >= o.y - 24 && by <= o.y + o.h + 24
        );
        if (farFromSpawn && !hitsObs) {
          chunk.barrels.push({ uid: `tnt_${cx}_${cy}_${bi}`, x: bx, y: by });
        }
      }
    }

    // 2.9 Breakable Treasure Crates / Pots (1-2 per chunk: smash for gold, heal, XP, or mini-magnet!)
    if (rand() < 0.52) {
      const cCount = rand() < 0.45 ? 2 : 1;
      for (let ci = 0; ci < cCount; ci++) {
        const rx = baseX + 64 + rand() * (CHUNK_SIZE - 128);
        const ry = baseY + 64 + rand() * (CHUNK_SIZE - 128);
        const hitsObs = chunk.obstacles.some(
          (o) => rx >= o.x - 22 && rx <= o.x + o.w + 22 && ry >= o.y - 22 && ry <= o.y + o.h + 22
        );
        if (!hitsObs && this.isPlayablePoint(rx, ry, 40)) {
          chunk.crates.push({ uid: `crate_${cx}_${cy}_${ci}`, x: rx, y: ry });
        }
      }
    }

    // 2.95 Spring Jump Pads (~28% chance per chunk: step on to vault over monster swarms!)
    if (rand() < 0.28) {
      const jx = baseX + 90 + rand() * (CHUNK_SIZE - 180);
      const jy = baseY + 90 + rand() * (CHUNK_SIZE - 180);
      const hitsObs = chunk.obstacles.some(
        (o) => jx >= o.x - 28 && jx <= o.x + o.w + 28 && jy >= o.y - 28 && jy <= o.y + o.h + 28
      );
      if (!hitsObs && this.isPlayablePoint(jx, jy, 48)) {
        chunk.jumpPads.push({ uid: `jump_${cx}_${cy}`, x: jx, y: jy });
      }
    }

    // 2.98 Prism Crystal Refraction Pillars (~26% chance per chunk: splits projectiles into 2!)
    if (rand() < 0.26) {
      const px = baseX + 96 + rand() * (CHUNK_SIZE - 192);
      const py = baseY + 96 + rand() * (CHUNK_SIZE - 192);
      const farFromSpawn = Math.hypot(px - this.spawnSafeX, py - this.spawnSafeY) > 220;
      const hitsObs = chunk.obstacles.some(
        (o) => px >= o.x - 32 && px <= o.x + o.w + 32 && py >= o.y - 32 && py <= o.y + o.h + 32
      );
      if (farFromSpawn && !hitsObs && this.isPlayablePoint(px, py, 50)) {
        chunk.prismPillars.push({ uid: `prism_${cx}_${cy}`, x: px, y: py });
      }
    }

    // 3. Hidden Map Secret Shrine (~14% chance per chunk, away from spawn & obstacles!)
    if (rand() < 0.14) {
      const sx = baseX + 90 + rand() * (CHUNK_SIZE - 180);
      const sy = baseY + 90 + rand() * (CHUNK_SIZE - 180);
      const farFromSpawn = Math.hypot(sx - this.spawnSafeX, sy - this.spawnSafeY) > 360;
      const hitsObs = chunk.obstacles.some(
        (o) => sx >= o.x - 28 && sx <= o.x + o.w + 28 && sy >= o.y - 28 && sy <= o.y + o.h + 28
      );
      if (farFromSpawn && !hitsObs) {
        const seasonalMap: Record<Season, HiddenSecretId> = {
          spring: 'sakura_jade',
          summer: 'summer_sunstone',
          autumn: 'autumn_chalice',
          winter: 'winter_crystal',
        };
        const ancientPool: HiddenSecretId[] = ['salmon_stele', 'ender_egg', 'family_recipe', 'golden_crown'];
        const secretId: HiddenSecretId =
          rand() < 0.52 ? seasonalMap[centerSeason] : ancientPool[Math.floor(rand() * ancientPool.length)];
        chunk.secret = {
          uid: `sec_${cx}_${cy}`,
          secretId,
          x: sx,
          y: sy,
        };
      }
    }

    // 4. High-Risk / High-Reward Devil's Pact Altar (~8% chance per playable chunk without a secret!)
    if (!chunk.secret && rand() < 0.085) {
      const ax = baseX + 110 + rand() * (CHUNK_SIZE - 220);
      const ay = baseY + 110 + rand() * (CHUNK_SIZE - 220);
      const farFromSpawn = Math.hypot(ax - this.spawnSafeX, ay - this.spawnSafeY) > 420;
      const hitsObs = chunk.obstacles.some(
        (o) => ax >= o.x - 32 && ax <= o.x + o.w + 32 && ay >= o.y - 32 && ay <= o.y + o.h + 32
      );
      if (farFromSpawn && !hitsObs && this.isPlayablePoint(ax, ay, 72)) {
        chunk.altar = { uid: `altar_${cx}_${cy}`, x: ax, y: ay };
      }
    }

    // Cap cache size to keep memory tiny even after long exploration
    if (this.chunkCache.size > 260) {
      const firstKey = this.chunkCache.keys().next().value;
      if (firstKey !== undefined) this.chunkCache.delete(firstKey);
    }
    this.chunkCache.set(key, chunk);
    return chunk;
  }

  private getNearbyChunks(x: number, y: number): WorldChunk[] {
    const cx = Math.floor(x / CHUNK_SIZE);
    const cy = Math.floor(y / CHUNK_SIZE);
    const list: WorldChunk[] = [];
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        list.push(this.getChunk(cx + dx, cy + dy));
      }
    }
    return list;
  }

  private resolveObstacleCollision(x: number, y: number, radius: number): { x: number; y: number } {
    let rx = x;
    let ry = y;
    const chunks = this.getNearbyChunks(rx, ry);
    for (const ch of chunks) {
      for (const o of ch.obstacles) {
        const closestX = Math.max(o.x, Math.min(rx, o.x + o.w));
        const closestY = Math.max(o.y, Math.min(ry, o.y + o.h));
        const dx = rx - closestX;
        const dy = ry - closestY;
        const distSq = dx * dx + dy * dy;
        if (distSq < radius * radius) {
          const dist = Math.sqrt(distSq);
          if (dist > 0.001) {
            const push = radius - dist;
            rx += (dx / dist) * push;
            ry += (dy / dist) * push;
          } else {
            rx += radius;
          }
        }
      }
    }
    if (this.bossArena) {
      for (const o of this.bossArena.pillars) {
        const closestX = Math.max(o.x, Math.min(rx, o.x + o.w));
        const closestY = Math.max(o.y, Math.min(ry, o.y + o.h));
        const dx = rx - closestX;
        const dy = ry - closestY;
        const distSq = dx * dx + dy * dy;
        if (distSq < radius * radius) {
          const dist = Math.sqrt(distSq);
          if (dist > 0.001) {
            const push = radius - dist;
            rx += (dx / dist) * push;
            ry += (dy / dist) * push;
          } else {
            rx += radius;
          }
        }
      }
    }
    return { x: rx, y: ry };
  }

  private pointHitsObstacle(x: number, y: number, pad = 0): boolean {
    if (this.bossArena) {
      for (const o of this.bossArena.pillars) {
        if (x >= o.x - pad && x <= o.x + o.w + pad && y >= o.y - pad && y <= o.y + o.h + pad) {
          return true;
        }
      }
    }
    const cx = Math.floor(x / CHUNK_SIZE);
    const cy = Math.floor(y / CHUNK_SIZE);
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        const ch = this.getChunk(cx + dx, cy + dy);
        for (const o of ch.obstacles) {
          if (x >= o.x - pad && x <= o.x + o.w + pad && y >= o.y - pad && y <= o.y + o.h + pad) {
            return true;
          }
        }
      }
    }
    return false;
  }

  private getTerrainSpeedMult(x: number, y: number): number {
    const ch = this.getChunk(Math.floor(x / CHUNK_SIZE), Math.floor(y / CHUNK_SIZE));
    // Check wooden bridges first so walking across a bridge over water gives a speed boost!
    for (const p of ch.patches) {
      if (p.kind === 'wood_bridge' && x >= p.x && x <= p.x + p.w && y >= p.y && y <= p.y + p.h) {
        return 1.12;
      }
    }
    for (const p of ch.patches) {
      if (x >= p.x && x <= p.x + p.w && y >= p.y && y <= p.y + p.h) {
        if (p.kind === 'water' || p.kind === 'soulsand') return 0.78;
        if (p.kind === 'speedpad' || p.kind === 'ice_lake') return 1.28;
        if (p.kind === 'path' || p.kind === 'ancient_plaza' || p.kind === 'village_shrine') return 1.1;
        if (p.kind === 'wheat_field') return 1.05;
      }
    }
    return 1.0;
  }

  private isOnCampfire(x: number, y: number): boolean {
    const ch = this.getChunk(Math.floor(x / CHUNK_SIZE), Math.floor(y / CHUNK_SIZE));
    for (const p of ch.patches) {
      if (p.kind === 'campfire_pad' && x >= p.x && x <= p.x + p.w && y >= p.y && y <= p.y + p.h) {
        return true;
      }
    }
    return false;
  }

  private isOnEnderPortal(x: number, y: number): boolean {
    const ch = this.getChunk(Math.floor(x / CHUNK_SIZE), Math.floor(y / CHUNK_SIZE));
    for (const p of ch.patches) {
      if (p.kind === 'ender_portal' && x >= p.x + 8 && x <= p.x + p.w - 8 && y >= p.y + 8 && y <= p.y + p.h - 8) {
        return true;
      }
    }
    return false;
  }

  private initFreshRun() {
    // Random playable spawn location inside the 80,000 x 80,000 shaped world!
    const spawn = this.pickRandomPlayableSpawn();
    const spawnX = spawn.x;
    const spawnY = spawn.y;
    this.spawnSafeX = spawnX;
    this.spawnSafeY = spawnY;
    this.playerX = spawnX;
    this.playerY = spawnY;
    this.partnerX = spawnX - 48;
    this.partnerY = spawnY + 20;
    this.petX = spawnX + 48;
    this.petY = spawnY - 22;

    const charBaseHp = CHARACTERS[this.characterId]?.baseHp ?? 10;
    const eggHpBonus = Math.floor(this.goldenEggs.hpBonus || 0);
    const relicHpBonus = this.hasRelic('aegis_fortress') ? 3 : 0;
    const baseMaxHp =
      charBaseHp +
      (this.upgrades.max_hp || 0) +
      eggHpBonus +
      relicHpBonus +
      (this.synergy.id === 'parents_might' ? 3 : 0);
    this.maxHp = baseMaxHp;
    this.hp = baseMaxHp;
    this.shieldCharges =
      (this.hasRelic('aegis_fortress') ? 1 : 0) +
      (this.equippedPet === 'golden_dragon' && this.petLevel > 0 ? 1 : 0);
    this.miniBossKills = 0;
    this.aegisTimer = 30;
    this.thunderRelicTimer = 1.8;
    this.springRelicHealTimer = 15;
    this.vampiricKillCounter = 0;
    this.petActionTimer = 2.4;
    this.dragonShieldTimer = Math.max(16, 42 - this.petLevel * 2);
    if (this.synergy.id === 'parents_might') {
      this.invincibleTimer = Math.max(this.invincibleTimer, 4.0);
    }

    const rawStartGold =
      50 + (this.upgrades.start_gold || 0) * 30 + (this.synergy.id === 'old_classmates' ? 100 : 0);
    this.gold = this.characterId === 'lin_dad' ? Math.round(rawStartGold * 1.2) : rawStartGold;

    const starterId = CHARACTERS[this.characterId].starterWeapon;
    this.weapons = [
      {
        uid: nextUid('w'),
        id: starterId,
        level: 1,
        cooldownTimer: 0.2,
        maxCooldown: WEAPONS[starterId]?.baseCooldown ?? 1.0,
      },
    ];
    this.discoveredWeapons.add(starterId);

    this.items = [null, null, null];
    this.ultCooldown = 0;
    this.revivesLeft = Math.min(3, Math.max(0, this.upgrades.revive_count || 0));
    this.rerollsLeft = 3 + (this.hasRelic('magnet_king') ? 3 : 0);
    this.collectedSecrets.clear();
    this.explodedBarrels.clear();
    this.activePacts.clear();
    this.usedAltars.clear();
    this.devilAltarChoices = null;
    this.thunderAttackCounter = 0;
    this.secretAtkBonus = 0;
    this.secretSpeedBonus = 0;
    this.secretXpBonus = 0;
    this.goblinEventTimer = 115;
    this.charPassiveTimer = this.characterId === 'uncle_rourou' ? 20 : 30;
    this.currentWaveTier = 1;
    this.xpToNext = calcNextLevelXp(1);
    this.dinoSpawnTimer = 30;
    this.dinoWaveCount = 0;
    this.fusionAnims = [];
    const startSeason = this.getSeasonAt(spawnX, spawnY);
    const layoutDef = MAP_LAYOUTS.find((l) => l.id === this.mapLayout) ?? MAP_LAYOUTS[0];
    const diffDef = getDifficultyDef(this.difficultyTier);
    this.showBanner(
      `${diffDef.icon}【${diffDef.name}】・${layoutDef.icon}${layoutDef.name}・${this.synergy.icon}【${this.synergy.name}】・降落 ${SEASON_PALETTES[startSeason].label}`,
      4.5
    );
  }

  private hasCalamity(id: CalamityId): boolean {
    return this.activeCalamities.has(id);
  }

  private hasRelic(id: RelicId): boolean {
    return this.equippedRelics.has(id);
  }

  private getMaxWeaponSlots(): number {
    return this.hasCalamity('four_slots') ? 4 : MAX_WEAPON_SLOTS;
  }

  private getTotalGoldMult(): number {
    let mult =
      getDifficultyDef(this.difficultyTier).goldMult *
      getCalamityGoldMult(Array.from(this.activeCalamities));
    const eggGold = (this.goldenEggs.goldPct || 0) / 100;
    const petGold = this.equippedPet === 'lucky_shiba' && this.petLevel > 0 ? this.petLevel * 0.08 : 0;
    const autumnRelic =
      this.hasRelic('four_seasons') && this.getSeasonAt(this.playerX, this.playerY) === 'autumn' ? 0.5 : 0;
    mult *= 1 + eggGold + petGold + autumnRelic;
    return mult;
  }

  private restoreState(s: SerializableMidRunState) {
    this.playerX = s.playerX;
    this.playerY = s.playerY;
    this.partnerX = s.partnerX;
    this.partnerY = s.partnerY;
    this.petX = s.playerX + 48;
    this.petY = s.playerY - 22;
    this.miniBossKills = s.miniBossKills ?? 0;
    this.shieldCharges = s.shieldCharges ?? 0;
    this.hp = s.hp;
    this.maxHp = s.maxHp;
    this.level = s.level;
    this.xp = s.xp;
    this.xpToNext = s.xpToNext;
    this.gold = s.gold;
    this.kills = s.kills;
    this.elapsedSeconds = s.elapsedSeconds;
    this.currentWaveTier = Math.min(5, Math.floor(this.elapsedSeconds / MINI_BOSS_INTERVAL_SECONDS) + 1);
    this.stageCleared = s.stageCleared;
    this.dinoActive = s.dinoActive;
    this.dinoKilled = s.dinoKilled;
    this.dinoWaveCount = this.dinoActive ? Math.max(1, Math.floor(Math.max(0, this.elapsedSeconds - STAGE_DURATION_SECONDS) / 30) + 1) : 0;
    this.dinoSpawnTimer = 30;
    this.fusionAnims = [];
    this.weapons = s.weapons.filter((w) => Boolean(WEAPONS[w.id])).slice(0, this.getMaxWeaponSlots()).map((w) => ({ ...w }));
    this.items = [s.items[0] ?? null, s.items[1] ?? null, s.items[2] ?? null];
    this.ultCooldown = s.ultCooldown;
    this.invincibleTimer = s.invincibleTimer;
    this.freezeTimer = s.freezeTimer;
    this.revivesLeft =
      typeof s.revivesLeft === 'number'
        ? Math.min(3, Math.max(0, s.revivesLeft))
        : Math.min(3, Math.max(0, this.upgrades.revive_count || 0));
    this.rerollsLeft = typeof s.rerollsLeft === 'number' ? Math.max(0, s.rerollsLeft) : 3;
    this.collectedSecrets = new Set(s.collectedSecrets ?? []);
    this.activePacts = new Set(s.activePacts ?? []);
    this.usedAltars = new Set(s.usedAltars ?? []);
    this.devilAltarChoices = null;
    this.thunderAttackCounter = 0;
    this.discoveredWeapons = new Set(s.discoveredWeapons);

    if (this.dinoActive) {
      this.spawnDinosaur(s.dinoHp || undefined, Math.max(1, this.dinoWaveCount));
    }
    this.showBanner('已載入上次存檔，繼續戰鬥！', 3);
  }

  public serialize(): SerializableMidRunState {
    const dino = this.enemies.find((e) => e.isDino);
    return {
      version: 1,
      worldSeed: this.worldSeed,
      mapLayout: this.mapLayout,
      stageId: this.stageId,
      difficultyTier: this.difficultyTier,
      calamities: Array.from(this.activeCalamities),
      equippedRelics: Array.from(this.equippedRelics),
      equippedPet: this.equippedPet,
      petLevel: this.petLevel,
      miniBossKills: this.miniBossKills,
      shieldCharges: this.shieldCharges,
      characterId: this.characterId,
      partnerId: this.partnerId,
      skinId: this.skinId,
      partnerSkinId: this.partnerSkinId,
      playerX: this.playerX,
      playerY: this.playerY,
      partnerX: this.partnerX,
      partnerY: this.partnerY,
      hp: this.hp,
      maxHp: this.maxHp,
      level: this.level,
      xp: this.xp,
      xpToNext: this.xpToNext,
      gold: this.gold,
      kills: this.kills,
      elapsedSeconds: this.elapsedSeconds,
      stageCleared: this.stageCleared,
      dinoActive: this.dinoActive,
      dinoHp: dino ? dino.hp : 0,
      dinoMaxHp: dino ? dino.maxHp : 0,
      dinoKilled: this.dinoKilled,
      weapons: this.weapons.map((w) => ({ ...w })),
      items: [...this.items],
      ultCooldown: this.ultCooldown,
      invincibleTimer: this.invincibleTimer,
      freezeTimer: this.freezeTimer,
      revivesLeft: this.revivesLeft,
      rerollsLeft: this.rerollsLeft,
      collectedSecrets: Array.from(this.collectedSecrets),
      activePacts: Array.from(this.activePacts),
      usedAltars: Array.from(this.usedAltars),
      discoveredWeapons: Array.from(this.discoveredWeapons),
    };
  }

  public start() {
    this.lastTimestamp = performance.now();
    const initSeason = this.getSeasonAt(this.playerX, this.playerY);
    this.lastSeason = initSeason;
    soundEngine.setSeasonBgm(initSeason);
    const loop = (ts: number) => {
      const rawDt = Math.min(0.05, Math.max(0.001, (ts - this.lastTimestamp) / 1000));
      this.lastTimestamp = ts;

      if (!this.paused && !this.gameOver && !this.levelUpChoices && !this.bossChestEvent && !this.devilAltarChoices) {
        const dt = rawDt * this.speedMult;
        this.update(dt);
      }
      this.render();

      this.hudAccumulator += rawDt;
      if (this.hudAccumulator >= 0.1) {
        this.hudAccumulator = 0;
        this.emitHud();
      }
      this.rafId = requestAnimationFrame(loop);
    };
    this.rafId = requestAnimationFrame(loop);
  }

  public destroy() {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    soundEngine.stopBgm();
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    this.canvas.removeEventListener('touchstart', this.handleTouchStart);
    window.removeEventListener('touchmove', this.handleTouchMove);
    window.removeEventListener('touchend', this.handleTouchEnd);
    window.removeEventListener('touchcancel', this.handleTouchEnd);
  }

  public setPaused(p: boolean) {
    this.paused = p;
    this.emitHud();
  }

  public setSpeed(mult: 1 | 1.5 | 2) {
    this.speedMult = mult;
    this.emitHud();
  }

  public toggleSpeed() {
    const speeds: (1 | 1.5 | 2)[] = [1, 1.5, 2];
    const idx = speeds.indexOf(this.speedMult as 1 | 1.5 | 2);
    this.speedMult = speeds[(idx + 1) % speeds.length];
    this.emitHud();
  }

  public chooseLevelUpWeapon(choiceUid: string) {
    if (!this.levelUpChoices) return;
    const choice = this.levelUpChoices.find((c) => c.uid === choiceUid);
    if (!choice) return;

    if (choice.isBonusGold && choice.goldAmount) {
      this.gold += choice.goldAmount;
      this.hp = Math.min(this.maxHp, this.hp + 2);
      soundEngine.playCoin();
      this.addFloatingText(this.playerX, this.playerY - 30, `+${choice.goldAmount} 金幣 +2 血`, '#fde047', 16);
    } else if (choice.isItem && choice.itemId) {
      const emptyIdx = this.items.indexOf(null);
      if (emptyIdx !== -1) {
        this.items[emptyIdx] = choice.itemId;
        soundEngine.playPickup();
        this.addFloatingText(
          this.playerX,
          this.playerY - 30,
          `🎒 獲得道具【${ITEMS[choice.itemId].name}】！`,
          ITEMS[choice.itemId].color,
          15
        );
      } else if (choice.itemId === 'revive') {
        this.gold += 120;
        this.hp = Math.min(this.maxHp, this.hp + 2);
        soundEngine.playCoin();
        this.addFloatingText(this.playerX, this.playerY - 30, '道具格已滿：轉為 +120G +2♥', '#fde047', 15);
      } else {
        // Item slots full -> activate the chosen item immediately!
        this.applyImmediateItem(choice.itemId);
      }
    } else {
      // Strict uniqueness: each weapon type can occupy AT MOST 1 weapon slot; picking an owned weapon always upgrades it!
      const maxLv = getWeaponMaxLevel(choice.weaponId);
      const existing = this.weapons.find((w) => w.id === choice.weaponId);
      if (existing) {
        if (existing.level < maxLv) {
          existing.level = Math.min(maxLv, existing.level + 1);
          soundEngine.playFuse(false);
          this.addFloatingText(
            this.playerX,
            this.playerY - 30,
            `${WEAPONS[existing.id].name} 升級至 Lv.${existing.level}!`,
            '#fde047',
            15
          );
        } else {
          this.gold += 80;
          soundEngine.playCoin();
          this.addFloatingText(this.playerX, this.playerY - 30, '該武器已滿級：+80G', '#fde047', 14);
        }
      } else if (this.weapons.length < this.getMaxWeaponSlots()) {
        this.weapons.push({
          uid: nextUid('w'),
          id: choice.weaponId,
          level: 1,
          cooldownTimer: 0.1,
          maxCooldown: WEAPONS[choice.weaponId]?.baseCooldown ?? 1.0,
        });
        this.discoveredWeapons.add(choice.weaponId);
        soundEngine.playPickup();
        this.addFloatingText(
          this.playerX,
          this.playerY - 30,
          `獲得 ${WEAPONS[choice.weaponId].name} Lv.1`,
          WEAPONS[choice.weaponId].color,
          15
        );
      } else {
        this.gold += 60;
        soundEngine.playCoin();
      }
      this.checkAutoSuperFusion();
    }

    this.levelUpChoices = null;
    this.pendingLevelUps = Math.max(0, this.pendingLevelUps - 1);
    if (this.pendingLevelUps > 0) {
      this.openLevelUpModal();
    }
    this.emitHud();
  }

  public skipLevelUp() {
    if (!this.levelUpChoices) return;
    this.gold += 30;
    soundEngine.playCoin();
    this.addFloatingText(this.playerX, this.playerY - 30, '⏭ 跳過升級（+30G）', '#cbd5e1', 14);
    this.levelUpChoices = null;
    this.pendingLevelUps = Math.max(0, this.pendingLevelUps - 1);
    if (this.pendingLevelUps > 0) {
      this.openLevelUpModal();
    }
    this.emitHud();
  }

  public rerollLevelUp() {
    if (!this.levelUpChoices || this.rerollsLeft <= 0) return;
    this.rerollsLeft -= 1;
    soundEngine.playPickup();
    this.openLevelUpModal(this.levelUpTitle ?? undefined);
  }

  public closeBossChest() {
    if (!this.bossChestEvent) return;
    this.bossChestEvent = null;
    if (this.pendingLevelUps > 0 && !this.levelUpChoices) {
      this.openLevelUpModal();
    }
    this.emitHud();
  }

  private openDevilAltarModal(altarUid: string) {
    this.usedAltars.add(altarUid);
    const eligible = DEVIL_PACT_IDS.filter(
      (id) => DEVIL_PACTS[id].repeatable || !this.activePacts.has(id)
    );
    const pool = [...eligible];
    const choices: DevilPactId[] = [];
    while (choices.length < 3 && pool.length > 0) {
      const idx = Math.floor(Math.random() * pool.length);
      choices.push(pool.splice(idx, 1)[0]);
    }
    if (choices.length === 0) choices.push('demon_forge');
    this.devilAltarChoices = choices;
    soundEngine.playBossSpawn();
    this.emitHud();
  }

  public chooseDevilPact(pactId: DevilPactId | null) {
    if (!this.devilAltarChoices) return;
    this.devilAltarChoices = null;

    if (!pactId) {
      this.addFloatingText(this.playerX, this.playerY - 30, '🚶 拒絕惡魔契約', '#94a3b8', 14);
      this.emitHud();
      return;
    }

    const def = DEVIL_PACTS[pactId];
    if (!def) {
      this.emitHud();
      return;
    }

    if (!def.repeatable) {
      this.activePacts.add(pactId);
    }

    soundEngine.playFuse(true);
    this.shockwaves.push({
      x: this.playerX,
      y: this.playerY,
      radius: 16,
      maxRadius: 230,
      color: def.color,
      life: 0.6,
      maxLife: 0.6,
    });
    this.spawnBurst(this.playerX, this.playerY, def.color, 26);

    switch (pactId) {
      case 'glass_cannon':
        this.maxHp = 3;
        this.hp = Math.min(this.hp, 3);
        break;
      case 'greed_king':
        break;
      case 'lone_wolf':
        if (this.weapons.length > 1) {
          let weakestIdx = 0;
          for (let i = 1; i < this.weapons.length; i++) {
            const cur = this.weapons[i];
            const weak = this.weapons[weakestIdx];
            const curScore = (WEAPONS[cur.id]?.isSuper ? 20 : 0) + cur.level;
            const weakScore = (WEAPONS[weak.id]?.isSuper ? 20 : 0) + weak.level;
            if (curScore < weakScore) weakestIdx = i;
          }
          const [sacrificed] = this.weapons.splice(weakestIdx, 1);
          this.addFloatingText(
            this.playerX,
            this.playerY - 54,
            `🐺 獻祭【${WEAPONS[sacrificed.id]?.name ?? sacrificed.id}】！`,
            '#c084fc',
            15
          );
        }
        break;
      case 'blood_frenzy':
        this.hp = Math.max(1, Math.floor(this.hp / 2));
        break;
      case 'chaos_swarm':
        break;
      case 'demon_forge': {
        this.hp = Math.max(1, this.hp - 2);
        this.gold += 250;
        for (let k = 0; k < 2; k++) {
          const upgradable = this.weapons.filter((w) => w.level < getWeaponMaxLevel(w.id));
          if (upgradable.length === 0) break;
          const picked = upgradable[Math.floor(Math.random() * upgradable.length)];
          const maxLv = getWeaponMaxLevel(picked.id);
          picked.level = Math.min(maxLv, picked.level + 2);
          this.addFloatingText(
            this.playerX,
            this.playerY - 46 - k * 18,
            `🔥 ${WEAPONS[picked.id].name} → Lv.${picked.level}！`,
            '#fb923c',
            15
          );
        }
        this.checkAutoSuperFusion();
        break;
      }
    }

    this.showBanner(`😈 簽訂【${def.name}】！${def.blessingText}`, 4.5);
    this.emitHud();
  }

  private openBossChestRoulette() {
    // 60% 1-item Gold Chest, 30% 3-item Super Chest, 10% 5-item Legendary Jackpot!
    const roll = Math.random();
    const tier: 1 | 3 | 5 = roll < 0.1 ? 5 : roll < 0.4 ? 3 : 1;
    const bonusGold = tier === 5 ? 700 : tier === 3 ? 350 : 150;
    const title =
      tier === 5
        ? '傳說彩虹五連大獎！全部裝備狂升！'
        : tier === 3
        ? '豪華三連黃金寶箱！戰力大躍進！'
        : '黃金 Boss 寶箱開獎！';

    this.gold += bonusGold;
    const rewards: BossChestRewardItem[] = [];

    for (let i = 0; i < tier; i++) {
      const upgradeable = this.weapons.filter((w) => w.level < getWeaponMaxLevel(w.id));
      if (upgradeable.length > 0 && (this.weapons.length >= this.getMaxWeaponSlots() || Math.random() < 0.72)) {
        const picked = upgradeable[Math.floor(Math.random() * upgradeable.length)];
        const maxLv = getWeaponMaxLevel(picked.id);
        picked.level = Math.min(maxLv, picked.level + 1);
        rewards.push({
          uid: nextUid('rw'),
          kind: 'weapon_upgrade',
          weaponId: picked.id,
          newLevel: picked.level,
          label: `⬆ ${WEAPONS[picked.id].name} 強化至 Lv.${picked.level}！`,
        });
      } else if (this.weapons.length < this.getMaxWeaponSlots()) {
        const ownedIds = new Set(this.weapons.map((w) => w.id));
        const unowned = BASE_WEAPON_IDS.filter((id) => !ownedIds.has(id));
        if (unowned.length > 0) {
          const newId = unowned[Math.floor(Math.random() * unowned.length)];
          this.weapons.push({
            uid: nextUid('w'),
            id: newId,
            level: 1,
            cooldownTimer: 0.1,
            maxCooldown: WEAPONS[newId]?.baseCooldown ?? 1.0,
          });
          this.discoveredWeapons.add(newId);
          rewards.push({
            uid: nextUid('rw'),
            kind: 'weapon_new',
            weaponId: newId,
            newLevel: 1,
            label: `✨ 獲得新武器【${WEAPONS[newId].name}】Lv.1！`,
          });
        } else {
          this.rerollsLeft += 1;
          rewards.push({
            uid: nextUid('rw'),
            kind: 'reroll',
            amount: 1,
            label: '🔄 免費重選次數 +1！',
          });
        }
      } else {
        const extraG = 160;
        this.gold += extraG;
        rewards.push({
          uid: nextUid('rw'),
          kind: 'gold',
          amount: extraG,
          label: `🪙 滿級武器轉換：+${extraG} 金幣！`,
        });
      }
    }

    this.checkAutoSuperFusion();
    soundEngine.playBossChest();
    this.bossChestEvent = { tier, title, bonusGold, rewards };
    this.emitHud();
  }

  private applyImmediateItem(itemId: ItemId) {
    if (itemId === 'heal') {
      const before = this.hp;
      this.hp = Math.min(this.maxHp, this.hp + 5);
      soundEngine.playPickup();
      this.addFloatingText(this.playerX, this.playerY - 30, `立即回血 +${this.hp - before}♥！`, '#4ade80', 16);
    } else if (itemId === 'invincible') {
      this.invincibleTimer = Math.max(this.invincibleTimer, 10);
      soundEngine.playInvincible();
      this.addFloatingText(this.playerX, this.playerY - 30, '★ 立即啟動 10 秒無敵！', '#facc15', 16);
    } else if (itemId === 'freeze') {
      this.freezeTimer = Math.max(this.freezeTimer, 8);
      this.enemyBullets = [];
      soundEngine.playFreeze();
      this.addFloatingText(this.playerX, this.playerY - 30, '❄ 立即全場凍結 8 秒！', '#7dd3fc', 16);
    } else if (itemId === 'magnet') {
      for (const p of this.pickups) {
        if (p.kind === 'xp' || p.kind === 'gold') p.magnetized = true;
      }
      soundEngine.playPickup();
      this.addFloatingText(this.playerX, this.playerY - 30, '🧲 立即全圖吸取寶物！', '#f472b6', 16);
    }
  }

  public fuseWeaponSlots(indexA: number, indexB: number): boolean {
    if (indexA === indexB) return false;
    const wA = this.weapons[indexA];
    const wB = this.weapons[indexB];
    if (!wA || !wB) return false;

    const check = canFuseWeapons(wA, wB);
    if (!check.canFuse || !check.resultId || !check.resultLevel) {
      if (check.needLv5) {
        this.showBanner('⚠ 兩把同組基礎武器都必須升到 Lv.5 才能融合進化超武！', 2.8);
        this.emitHud();
      }
      return false;
    }

    const low = Math.min(indexA, indexB);
    const high = Math.max(indexA, indexB);
    this.weapons.splice(high, 1);
    this.weapons[low] = {
      uid: nextUid('w'),
      id: check.resultId,
      level: check.resultLevel,
      cooldownTimer: 0.1,
      maxCooldown: WEAPONS[check.resultId]?.baseCooldown ?? 1.0,
    };
    this.discoveredWeapons.add(check.resultId);
    soundEngine.playFuse(Boolean(check.isSuper));
    this.shockwaves.push({
      x: this.playerX,
      y: this.playerY,
      radius: 10,
      maxRadius: check.isSuper ? 240 : 120,
      color: WEAPONS[check.resultId].color,
      life: 0.5,
      maxLife: 0.5,
    });
    const label = check.isSuper
      ? `✨ 自動融合超武！【${WEAPONS[check.resultId].name}】`
      : `融合升級！${WEAPONS[check.resultId].name} Lv.${check.resultLevel}`;
    this.addFloatingText(this.playerX, this.playerY - 40, label, '#fde047', check.isSuper ? 19 : 16);
    if (check.isSuper) {
      this.triggerSuperFusionAnim(check.resultId);
      this.showBanner(`✨ 超武自動融合覺醒：【${WEAPONS[check.resultId].name}】！`, 3.4);
    }
    this.emitHud();
    return true;
  }

  private checkAutoSuperFusion() {
    let fusedAny = true;
    while (fusedAny) {
      fusedAny = false;
      for (let i = 0; i < this.weapons.length && !fusedAny; i++) {
        for (let j = i + 1; j < this.weapons.length; j++) {
          const check = canFuseWeapons(this.weapons[i], this.weapons[j]);
          if (check.canFuse && check.isSuper) {
            this.fuseWeaponSlots(i, j);
            fusedAny = true;
            break;
          }
        }
      }
    }
  }

  private triggerSuperFusionAnim(weaponId: WeaponId) {
    const def = WEAPONS[weaponId];
    if (!def) return;
    const styleMap: Record<string, SuperFusionStyle> = {
      plasma_greatsword: 'plasma_cross',
      frostfire_storm: 'frostfire_vortex',
      nuke_creeper: 'nuke_ring',
      void_hammer: 'void_collapse',
      acid_tsunami: 'acid_wave',
      phantom_scythe: 'phantom_scythes',
      royal_slime_king: 'slime_crown',
      mjolnir_storm: 'mjolnir_bolts',
      celestial_nova: 'celestial_star',
      world_tree_wrath: 'world_vines',
      volcano_titan: 'volcano_eruption',
      aurora_prism: 'aurora_prism',
    };
    const style: SuperFusionStyle = styleMap[weaponId] ?? 'celestial_star';
    this.fusionAnims.push({
      weaponId,
      weaponName: def.name,
      color: def.color,
      accent: def.accentColor,
      style,
      elapsed: 0,
      duration: 1.55,
    });
    // Celebratory radial particle burst using the super weapon's theme colors
    this.spawnBurst(this.playerX, this.playerY, def.color, 26);
    this.spawnBurst(this.playerX, this.playerY, def.accentColor, 18);
  }

  public useItemSlot(slotIndex: number) {
    if (this.gameOver || this.paused) return;
    const itemId = this.items[slotIndex];
    if (!itemId) return;

    if (itemId === 'revive') {
      this.addFloatingText(this.playerX, this.playerY - 35, '復活圖騰會在致命時自動觸發！', '#fde047', 13);
      return;
    }

    this.items[slotIndex] = null;

    if (itemId === 'heal') {
      const before = this.hp;
      this.hp = Math.min(this.maxHp, this.hp + 5);
      soundEngine.playPickup();
      this.addFloatingText(this.playerX, this.playerY - 30, `回復 +${this.hp - before} 血！`, '#4ade80', 17);
      this.spawnBurst(this.playerX, this.playerY, '#4ade80', 16);
    } else if (itemId === 'invincible') {
      this.invincibleTimer = Math.max(this.invincibleTimer, 10);
      soundEngine.playInvincible();
      this.addFloatingText(this.playerX, this.playerY - 30, '★ 10 秒無敵啟動！ ★', '#facc15', 18);
      this.shockwaves.push({
        x: this.playerX,
        y: this.playerY,
        radius: 10,
        maxRadius: 180,
        color: '#facc15',
        life: 0.45,
        maxLife: 0.45,
      });
    } else if (itemId === 'freeze') {
      this.freezeTimer = Math.max(this.freezeTimer, 8);
      this.enemyBullets = [];
      soundEngine.playFreeze();
      this.addFloatingText(this.playerX, this.playerY - 30, '❄ 全場凍結 8 秒！ ❄', '#7dd3fc', 18);
      this.shockwaves.push({
        x: this.playerX,
        y: this.playerY,
        radius: 15,
        maxRadius: 480,
        color: '#7dd3fc',
        life: 0.6,
        maxLife: 0.6,
      });
    } else if (itemId === 'magnet') {
      for (const p of this.pickups) {
        if (p.kind === 'xp' || p.kind === 'gold') {
          p.magnetized = true;
        }
      }
      soundEngine.playPickup();
      this.addFloatingText(this.playerX, this.playerY - 30, '🧲 全圖寶物吸取！', '#f472b6', 17);
    }
    this.emitHud();
  }

  public triggerUltimate() {
    if (this.gameOver || this.paused) return;
    if (this.characterId !== 'lin_enyu') return;
    if (this.ultCooldown > 0) return;

    this.ultCooldown = this.ultMaxCooldown;
    this.cryingAnimTimer = 2.0;
    soundEngine.playUltimate();
    this.enemyBullets = [];
    this.shockwaves.push({
      x: this.playerX,
      y: this.playerY,
      radius: 20,
      maxRadius: 760,
      color: '#38bdf8',
      life: 0.7,
      maxLife: 0.7,
    });

    let clearedCount = 0;
    const survivors: Enemy[] = [];
    for (const e of this.enemies) {
      if (e.isDino) {
        e.hp -= 400;
        e.hurtTimer = 0.2;
        this.addFloatingText(e.x, e.y - 30, '-400', '#38bdf8', 18);
        survivors.push(e);
      } else {
        clearedCount++;
        this.handleEnemyKilled(e);
      }
    }
    this.enemies = survivors;
    this.showBanner(`😭 林恩宇大招「爆哭淚海」！清除 ${clearedCount} 隻小怪！`, 2.5);
    this.emitHud();
  }

  private bindEvents() {
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    this.canvas.addEventListener('touchstart', this.handleTouchStart, { passive: false });
    this.canvas.addEventListener('touchmove', this.handleTouchMove, { passive: false });
    this.canvas.addEventListener('touchend', this.handleTouchEnd, { passive: false });
    this.canvas.addEventListener('touchcancel', this.handleTouchEnd, { passive: false });
  }

  private handleTouchStart = (e: TouchEvent) => {
    if (this.paused || this.gameOver || this.levelUpChoices) return;
    e.preventDefault();
    if (this.touchId !== null) return;
    const t = e.changedTouches[0];
    if (!t) return;
    const rect = this.canvas.getBoundingClientRect();
    this.touchId = t.identifier;
    this.joyOriginX = t.clientX - rect.left;
    this.joyOriginY = t.clientY - rect.top;
    this.joyCurX = this.joyOriginX;
    this.joyCurY = this.joyOriginY;
    this.joyDx = 0;
    this.joyDy = 0;
  };

  private handleTouchMove = (e: TouchEvent) => {
    if (this.touchId === null) return;
    e.preventDefault();
    const rect = this.canvas.getBoundingClientRect();
    for (let i = 0; i < e.changedTouches.length; i++) {
      const t = e.changedTouches[i];
      if (t.identifier === this.touchId) {
        const cx = t.clientX - rect.left;
        const cy = t.clientY - rect.top;
        const dx = cx - this.joyOriginX;
        const dy = cy - this.joyOriginY;
        const maxR = 54;
        const dist = Math.hypot(dx, dy);
        if (dist > 6) {
          const clamped = Math.min(dist, maxR);
          this.joyCurX = this.joyOriginX + (dx / dist) * clamped;
          this.joyCurY = this.joyOriginY + (dy / dist) * clamped;
          const strength = Math.min(1, dist / 28);
          this.joyDx = (dx / dist) * strength;
          this.joyDy = (dy / dist) * strength;
        } else {
          this.joyCurX = cx;
          this.joyCurY = cy;
          this.joyDx = 0;
          this.joyDy = 0;
        }
        break;
      }
    }
  };

  private handleTouchEnd = (e: TouchEvent) => {
    if (this.touchId === null) return;
    for (let i = 0; i < e.changedTouches.length; i++) {
      if (e.changedTouches[i].identifier === this.touchId) {
        this.touchId = null;
        this.joyDx = 0;
        this.joyDy = 0;
        break;
      }
    }
  };

  private handleKeyDown = (e: KeyboardEvent) => {
    const k = e.key.toLowerCase();
    this.keys.add(k);

    if (k === 'escape' && !this.gameOver && !this.levelUpChoices) {
      this.setPaused(!this.paused);
    } else if (k === '1') {
      this.useItemSlot(0);
    } else if (k === '2') {
      this.useItemSlot(1);
    } else if (k === '3') {
      this.useItemSlot(2);
    } else if (k === ' ' || e.code === 'Space') {
      if (!this.paused && !this.gameOver && !this.levelUpChoices) {
        e.preventDefault();
        this.triggerUltimate();
      }
    }
  };

  private handleKeyUp = (e: KeyboardEvent) => {
    this.keys.delete(e.key.toLowerCase());
  };

  private showBanner(msg: string, duration = 3) {
    this.bannerMessage = msg;
    this.bannerTimer = duration;
  }

  private getElementTier(el: WeaponElement): 0 | 2 | 4 {
    let count = 0;
    for (const w of this.weapons) {
      const def = WEAPONS[w.id];
      if (!def) continue;
      for (const e of def.elements) {
        if (e === el) count += 1;
      }
    }
    return count >= 4 ? 4 : count >= 2 ? 2 : 0;
  }

  private hasPact(id: DevilPactId): boolean {
    return this.activePacts.has(id);
  }

  private getCooldownMult(): number {
    let mult = this.synergy.id === 'old_classmates' ? 0.94 : 1;
    if (this.getElementTier('thunder') >= 2) mult *= 0.85;
    if (this.hasPact('blood_frenzy')) mult *= 0.7;
    if (this.hasPact('lone_wolf')) {
      const emptySlots = Math.max(0, this.getMaxWeaponSlots() - this.weapons.length);
      mult *= Math.max(0.45, 1 - emptySlots * 0.12);
    }
    if (this.hasRelic('chrono_weaver')) mult *= 0.78;
    if (this.hasRelic('berserk_heart')) {
      const missingHp = Math.max(0, this.maxHp - this.hp);
      mult *= Math.max(0.55, 1 - missingHp * 0.06);
    }
    if (this.hasRelic('four_seasons') && this.getSeasonAt(this.playerX, this.playerY) === 'winter') {
      mult *= 0.74;
    }
    if (this.equippedPet === 'star_owl' && this.petLevel > 0) {
      mult *= Math.max(0.75, 1 - this.petLevel * 0.015);
    }
    const eggCd = Math.min(45, this.goldenEggs.cooldownPct || 0);
    if (eggCd > 0) mult *= 1 - eggCd / 100;
    return Math.max(0.28, mult);
  }

  private getAreaMult(): number {
    let mult = this.synergy.id === 'uncles_party' ? 1.2 : 1;
    if (this.getElementTier('blast') >= 2) mult *= 1.25;
    if (this.hasPact('chaos_swarm')) mult *= 1.4;
    if (this.activeWeather?.season === 'spring') mult *= 1.18;
    if (this.hasRelic('titan_aoe')) mult *= 1.35;
    return mult;
  }

  private getEnemySpeedMult(): number {
    let mult = 1;
    if (this.hasPact('greed_king')) mult += 0.25;
    if (this.hasPact('chaos_swarm')) mult += 0.2;
    if (this.hasCalamity('hyper_bullets')) mult += 0.25;
    return mult;
  }

  private getCritChance(): number {
    let crit = this.synergy.id === 'brothers_bond' ? 0.31 : 0.16;
    if (this.hasPact('blood_frenzy')) crit += 0.25;
    if (this.hasRelic('crit_overlord')) crit += 0.25;
    if (this.equippedPet === 'golden_dragon' && this.petLevel > 0) crit += this.petLevel * 0.015;
    crit += Math.min(75, this.goldenEggs.critPct || 0) / 100;
    return Math.min(0.95, crit);
  }

  private getAttackMult(): number {
    const baseAtk = (CHARACTERS[this.characterId]?.baseAttackPct ?? 100) / 100;
    let mult =
      baseAtk +
      Math.min(10, this.upgrades.attack || 0) * 0.01 +
      (this.goldenEggs.attackPct || 0) / 100 +
      this.secretAtkBonus +
      this.merchantAtkBonus;
    if (this.characterId === 'uncle_ashe' && this.getSeasonAt(this.playerX, this.playerY) === 'winter') {
      mult += 0.1;
    }
    if (this.nearCampfireBuff) mult += 0.25;
    if (this.partnerId === 'uncle_lanzai') mult += 0.05;
    if (this.synergy.id === 'uncle_nephew') mult += 0.08;
    // Element Set Bonus: 🔥 Fire(2) -> +15% all weapon damage
    if (this.getElementTier('fire') >= 2) mult += 0.15;
    // Devil Pacts: 💀 Glass Cannon (+120%), 👑 Greed King (+4% per 100G, cap +100%), 🐺 Lone Wolf (+30% per empty slot)
    if (this.hasPact('glass_cannon')) mult += 1.2;
    if (this.hasPact('greed_king')) mult += Math.min(1.0, Math.floor(this.gold / 100) * 0.04);
    if (this.hasPact('lone_wolf')) {
      const emptySlots = Math.max(0, this.getMaxWeaponSlots() - this.weapons.length);
      mult += emptySlots * 0.3;
    }
    // Tarot Relics & Guardian Pet
    if (this.equippedPet === 'golden_dragon' && this.petLevel > 0) mult += this.petLevel * 0.04;
    if (this.hasRelic('berserk_heart')) mult += Math.max(0, this.maxHp - this.hp) * 0.18;
    if (this.hasRelic('gale_stride') && this.isPlayerMoving) mult += 0.3;
    if (this.hasRelic('four_seasons') && this.getSeasonAt(this.playerX, this.playerY) === 'summer') {
      mult += 0.35;
    }
    if (this.hasRelic('lone_wolf') && this.weapons.length <= 3) {
      mult *= 2.2;
    }
    return mult;
  }

  private getDefensePct(): number {
    return CHARACTERS[this.characterId]?.baseDefense ?? 0;
  }

  private getMoveSpeed(): number {
    const baseSpd = (CHARACTERS[this.characterId]?.baseSpeedPct ?? 100) / 100;
    let charMult = baseSpd + this.secretSpeedBonus;
    if (this.characterId === 'uncle_ashe' && this.getSeasonAt(this.playerX, this.playerY) === 'winter') {
      charMult += 0.1;
    }
    if (this.nearCampfireBuff && this.characterId === 'uncle_ashe') charMult += 0.1;
    if (this.partnerId === 'uncle_jianda') charMult += 0.05;
    if (this.synergy.id === 'uncle_nephew') charMult += 0.08;
    if (this.hasRelic('gale_stride')) charMult += 0.25;
    charMult += Math.min(60, this.goldenEggs.moveSpeedPct || 0) / 100;
    return 225 * (1 + Math.min(15, this.upgrades.move_speed || 0) * 0.01) * charMult;
  }

  private getPickupRadius(): number {
    let rad = 98 * (1 + (this.upgrades.pickup_range || 0) * 0.15);
    if (this.hasRelic('magnet_king')) rad *= 2.2;
    if (this.equippedPet === 'salmon_spirit' && this.petLevel > 0) {
      rad *= 1 + this.petLevel * 0.12;
    }
    return rad;
  }

  private getXpMult(): number {
    const partnerBonus = this.partnerId === 'lin_salmon' ? 0.1 : 0;
    const synBonus = this.synergy.id === 'family_outing' ? 0.15 : 0;
    const relicBonus = this.hasRelic('magnet_king') ? 0.35 : 0;
    const petBonus = this.equippedPet === 'star_owl' && this.petLevel > 0 ? this.petLevel * 0.06 : 0;
    const eggBonus = (this.goldenEggs.xpPct || 0) / 100;
    const base =
      1 + (this.upgrades.xp_gain || 0) * 0.1 + partnerBonus + this.secretXpBonus + synBonus + relicBonus + petBonus + eggBonus;
    return this.hasPact('chaos_swarm') ? base * 2 : base;
  }

  private updateHiddenSecrets(dt: number) {
    const chunks = this.getNearbyChunks(this.playerX, this.playerY);
    for (const ch of chunks) {
      const sec = ch.secret;
      if (sec && !this.collectedSecrets.has(sec.uid)) {
        if (Math.hypot(this.playerX - sec.x, this.playerY - sec.y) <= 38) {
          this.collectHiddenSecret(sec);
        }
      }
      const altar = ch.altar;
      if (altar && !this.usedAltars.has(altar.uid) && !this.devilAltarChoices) {
        if (Math.hypot(this.playerX - altar.x, this.playerY - altar.y) <= 42) {
          this.openDevilAltarModal(altar.uid);
          return;
        }
      }
    }

    // Warm Campfire Rest Zone: heal +1 HP every 4 seconds when standing by a campfire!
    if (this.hp < this.maxHp && this.isOnCampfire(this.playerX, this.playerY)) {
      this.campfireHealTimer -= dt;
      if (this.campfireHealTimer <= 0) {
        this.campfireHealTimer = 4;
        this.hp = Math.min(this.maxHp, this.hp + 1);
        soundEngine.playPickup();
        this.addFloatingText(this.playerX, this.playerY - 30, '🏕️ 營火休憩 +1♥', '#fde68a', 14);
      }
    } else {
      this.campfireHealTimer = Math.min(4, this.campfireHealTimer + dt * 0.5);
    }

    // Ender Warp Portal: teleports player & partner safely to a fresh seasonal spot with 2s invincibility!
    if (this.portalCooldown > 0) {
      this.portalCooldown = Math.max(0, this.portalCooldown - dt);
    } else if (this.isOnEnderPortal(this.playerX, this.playerY)) {
      this.portalCooldown = 12;
      const dest =
        this.findNearbyPlayablePoint(this.playerX, this.playerY, 1400, 3200, 80) ??
        this.pickRandomPlayableSpawn();
      const safe = this.resolveObstacleCollision(dest.x, dest.y, 24);
      this.playerX = safe.x;
      this.playerY = safe.y;
      this.partnerX = safe.x - 42;
      this.partnerY = safe.y + 18;
      this.invincibleTimer = Math.max(this.invincibleTimer, 2.0);
      this.enemyBullets = [];
      soundEngine.playFuse(true);
      this.shockwaves.push({
        x: safe.x,
        y: safe.y,
        radius: 14,
        maxRadius: 210,
        color: '#a855f7',
        life: 0.55,
        maxLife: 0.55,
      });
      const destSeason = this.getSeasonAt(safe.x, safe.y);
      this.showBanner(`🌀 終界傳送門躍遷！抵達 ${SEASON_PALETTES[destSeason].label}（2秒無敵）`, 3.4);
    }
  }

  private collectHiddenSecret(sec: HiddenSecretNode) {
    this.collectedSecrets.add(sec.uid);
    const def = HIDDEN_SECRETS[sec.secretId];
    if (!def) return;

    soundEngine.playBossChest();
    this.shockwaves.push({
      x: sec.x,
      y: sec.y,
      radius: 14,
      maxRadius: 210,
      color: def.color,
      life: 0.65,
      maxLife: 0.65,
    });
    this.spawnBurst(sec.x, sec.y, def.color, 26);

    switch (sec.secretId) {
      case 'sakura_jade':
        this.maxHp += 2;
        this.hp = this.maxHp;
        this.gold += 150;
        break;
      case 'summer_sunstone':
        this.secretAtkBonus += 0.06;
        this.gold += 150;
        break;
      case 'autumn_chalice':
        this.gold += 300;
        for (const p of this.pickups) {
          if (p.kind === 'xp' || p.kind === 'gold') p.magnetized = true;
        }
        break;
      case 'winter_crystal':
        this.secretSpeedBonus += 0.06;
        this.freezeTimer = Math.max(this.freezeTimer, 5);
        this.gold += 150;
        break;
      case 'salmon_stele': {
        this.gold += 200;
        const upgradable = this.weapons.filter((w) => w.level < getWeaponMaxLevel(w.id));
        if (upgradable.length > 0) {
          const picked = upgradable[Math.floor(Math.random() * upgradable.length)];
          const maxLv = getWeaponMaxLevel(picked.id);
          picked.level = Math.min(maxLv, picked.level + 1);
          this.addFloatingText(this.playerX, this.playerY - 52, `${WEAPONS[picked.id].name} Lv.${picked.level}!`, '#fde047', 16);
          this.checkAutoSuperFusion();
        }
        break;
      }
      case 'ender_egg':
        this.revivesLeft = Math.min(3, this.revivesLeft + 1);
        this.gold += 250;
        break;
      case 'family_recipe':
        this.secretXpBonus += 0.15;
        this.gold += 180;
        break;
      case 'golden_crown':
        this.gold += 500;
        this.pendingLevelUps += 1;
        if (!this.levelUpChoices) {
          this.openLevelUpModal('👑 隱藏秘寶【黃金像素皇冠】— 免費武器寶箱！');
        }
        break;
    }

    this.addFloatingText(sec.x, sec.y - 26, `${def.icon} 發現隱藏要素【${def.name}】！`, def.accentColor, 17);
    this.showBanner(`${def.icon} 發現地圖隱藏要素【${def.name}】！${def.rewardText}`, 4.5);
    this.emitHud();
  }

  private updateCharacterPassive(dt: number) {
    if (
      this.characterId !== 'lin_mom' &&
      this.characterId !== 'uncle_rourou' &&
      this.characterId !== 'uncle_alin'
    ) {
      return;
    }
    this.charPassiveTimer -= dt;
    if (this.charPassiveTimer > 0) return;

    if (this.characterId === 'lin_mom') {
      // Every 30s: heal 1% HP (at least +1) + 1s invincible shield!
      this.charPassiveTimer = 30;
      const healAmt = Math.max(1, Math.ceil(this.maxHp * 0.01));
      this.hp = Math.min(this.maxHp, this.hp + healAmt);
      this.invincibleTimer = Math.max(this.invincibleTimer, 1.0);
      soundEngine.playInvincible();
      this.shockwaves.push({
        x: this.playerX,
        y: this.playerY,
        radius: 12,
        maxRadius: 150,
        color: '#ec4899',
        life: 0.45,
        maxLife: 0.45,
      });
      this.addFloatingText(this.playerX, this.playerY - 34, `💖 媽媽護罩！+${healAmt}♥ (1s無敵)`, '#fbcfe8', 15);
    } else if (this.characterId === 'uncle_rourou') {
      // Every 20s: spend 1% gold to cast huge Gold Market AOE!
      this.charPassiveTimer = 20;
      if (this.gold >= 1) {
        const spend = Math.max(1, Math.floor(this.gold * 0.01));
        this.gold = Math.max(0, this.gold - spend);
        const aoeRadius = 330;
        const dmg = Math.round((75 + this.level * 12 + spend * 8) * this.getAttackMult());
        soundEngine.playExplosion();
        soundEngine.playCoin();
        this.shockwaves.push({
          x: this.playerX,
          y: this.playerY,
          radius: 18,
          maxRadius: aoeRadius,
          color: '#facc15',
          life: 0.55,
          maxLife: 0.55,
        });
        this.spawnBurst(this.playerX, this.playerY, '#facc15', 24);
        for (const e of this.enemies) {
          if (Math.hypot(e.x - this.playerX, e.y - this.playerY) <= aoeRadius + e.radius) {
            this.damageEnemy(e, dmg, '#facc15');
          }
        }
        this.addFloatingText(this.playerX, this.playerY - 36, `💰 撒幣投資 AOE (-${spend}G)!`, '#fde047', 16);
      }
    } else if (this.characterId === 'uncle_alin') {
      // Every 30s: summon 4 Kids (四寶小孩) bursting out in 4 directions with AOE!
      this.charPassiveTimer = 30;
      const dmg = Math.round((80 + this.level * 14) * this.getAttackMult());
      soundEngine.playExplosion();
      for (let i = 0; i < 4; i++) {
        const ang = (Math.PI / 2) * i + Math.PI / 4;
        const kx = this.playerX + Math.cos(ang) * 145;
        const ky = this.playerY + Math.sin(ang) * 145;
        this.triggerExplosion(kx, ky, 150, dmg, '#f97316');
        this.addFloatingText(kx, ky - 18, `👶四寶#${i + 1}!`, '#fed7aa', 14);
      }
      this.showBanner('👶 阿麟叔叔召喚四寶小孩！四方連環 AOE 爆擊！', 2.4);
    }
  }

  private update(dt: number) {
    this.elapsedSeconds += dt;

    if (this.bannerTimer > 0) {
      this.bannerTimer -= dt;
      if (this.bannerTimer <= 0) this.bannerMessage = null;
    }
    if (this.hurtIFrames > 0) this.hurtIFrames -= dt;
    if (this.ultCooldown > 0) {
      this.ultCooldown = Math.max(0, this.ultCooldown - dt * (this.hasRelic('twin_bond') ? 1.35 : 1));
    }
    if (this.cryingAnimTimer > 0) this.cryingAnimTimer -= dt;
    const buffDecay = this.hasRelic('chrono_weaver') ? dt / 1.45 : dt;
    if (this.invincibleTimer > 0) this.invincibleTimer = Math.max(0, this.invincibleTimer - buffDecay);
    if (this.freezeTimer > 0) this.freezeTimer = Math.max(0, this.freezeTimer - buffDecay);

    // Dynamic Seasonal BGM switching when exploring into a new season!
    const curSeason = this.getSeasonAt(this.playerX, this.playerY);
    if (curSeason !== this.lastSeason) {
      this.lastSeason = curSeason;
      soundEngine.setSeasonBgm(curSeason);
      const moodMap: Record<Season, string> = {
        spring: '🌸 進入春季・櫻花原野（輕快旋律）',
        summer: '☀️ 進入夏季・翠綠盛夏（動感節奏）',
        autumn: '🍁 進入秋季・楓紅金秋（柔和旋律）',
        winter:
          this.characterId === 'uncle_ashe'
            ? '❄️ 進入冬季・阿蛇叔叔冬眠覺醒！攻擊與速度 +10%！'
            : '❄️ 進入冬季・銀白雪原（晶瑩樂音）',
      };
      this.showBanner(moodMap[curSeason], 2.6);
    }

    // Every 1 minute (60s): Monster count, HP & speed ramp +5% per minute (capped at +50%!)
    const curMinute = Math.floor(this.elapsedSeconds / 60);
    if (curMinute > this.lastAnnouncedMinute) {
      this.lastAnnouncedMinute = curMinute;
      if (curMinute <= 9 && curMinute % 2 !== 0) {
        const pct = Math.min(50, curMinute * 5);
        this.showBanner(`🔥 第 ${curMinute} 分鐘！怪物數量、血量與速度漸強 +${pct}%（上限 +50%）`, 3.0);
      }
    }

    // Every 2 minutes (120s): Monster Wave Evolution + Named Mini-Boss (02:00 / 04:00 / 06:00 / 08:00!)
    const nextWave = Math.min(5, Math.floor(this.elapsedSeconds / MINI_BOSS_INTERVAL_SECONDS) + 1);
    if (nextWave > this.currentWaveTier && !this.dinoActive) {
      this.currentWaveTier = nextWave;
      soundEngine.playBossSpawn();
      const bossName = this.spawnWaveElite(nextWave, false);
      if (this.hasCalamity('twin_bosses')) {
        const secondBoss = this.spawnWaveElite(nextWave, true);
        this.showBanner(
          `👑👑 雙倍首領災厄！第 ${(nextWave - 1) * 2} 分鐘【${bossName}】＋【${secondBoss}】雙王聯手降臨！`,
          5.5
        );
      } else {
        this.showBanner(`👑 第 ${(nextWave - 1) * 2} 分鐘小Boss【${bossName}】降臨！擊殺掉落大量金錢、經驗與武器寶箱！`, 5.0);
      }
      this.spawnTacticalFormation(Math.round((16 + nextWave * 4) * this.getMinuteScale()));
    }

    // 10-minute mark: Stage Clear + Pure Dinosaur Boss Rush (clear all small mobs + stronger Dino every 30s!)
    if (!this.stageCleared && this.elapsedSeconds >= STAGE_DURATION_SECONDS) {
      this.stageCleared = true;
      this.dinoActive = true;
      this.dinoWaveCount = 1;
      this.dinoSpawnTimer = 30;
      // Clear all small mobs, elites, mini-bosses, and enemy bullets so only Dinosaurs remain!
      this.enemies = this.enemies.filter((e) => e.isDino);
      this.enemyBullets = [];
      soundEngine.playVictory();
      setTimeout(() => soundEngine.playDinoRoar(), 450);
      this.showBanner('🎉 撐過 10 分鐘！小怪全數退散！🦖 大Boss【遠古恐龍 Lv.1】降臨（重擊扣血・每 30 秒增援）！', 6);
      this.spawnDinosaur(undefined, 1);
    }

    if (this.dinoActive) {
      // Every 30 seconds, spawn another stronger Dinosaur Mega-Boss!
      this.dinoSpawnTimer -= dt;
      if (this.dinoSpawnTimer <= 0) {
        this.dinoSpawnTimer += 30;
        this.dinoWaveCount += 1;
        this.spawnDinosaur(undefined, this.dinoWaveCount);
        soundEngine.playDinoRoar();
        const aliveDinos = this.enemies.filter((e) => e.isDino).length;
        const hitDmg = 3 + (this.dinoWaveCount - 1);
        this.showBanner(
          `🦖 大Boss增援！【暴怒恐龍 Lv.${this.dinoWaveCount}】降臨（接觸 -${hitDmg}♥・場上共 ${aliveDinos} 隻）！`,
          4.8
        );
      }

      this.postDinoBonusTimer += dt;
      if (this.postDinoBonusTimer >= 10) {
        this.postDinoBonusTimer -= 10;
        const bonus = Math.round((50 + Math.max(0, this.dinoWaveCount - 1) * 15) * this.getTotalGoldMult());
        this.gold += bonus;
        this.addFloatingText(this.playerX, this.playerY - 40, `恐龍生存獎金 +${bonus}G!`, '#fde047', 16);
      }
    }

    this.updatePlayer(dt);
    this.updateInteractiveMapSystems(dt);
    this.updateHiddenSecrets(dt);
    this.updateCharacterPassive(dt);
    this.updatePartner(dt);
    this.updateRelicsAndPet(dt);
    this.updateWeapons(dt);
    this.updateDelayedVolleys(dt);
    this.updateOrbitalsAndAura(dt);
    this.updateGroundZones(dt);
    this.updateSpawning(dt);
    this.updateProjectiles(dt);
    this.updateEnemies(dt);
    this.updateEnemyBullets(dt);

    // Random Event: Fleeing Golden Slime King (逃跑黃金史萊姆王) every ~125s!
    this.goblinEventTimer -= dt;
    if (this.goblinEventTimer <= 0 && !this.dinoActive) {
      this.goblinEventTimer = 125;
      this.spawnTreasureGoblin();
    }

    // Switch to Epic Boss Battle BGM whenever a Mini-Boss or Dinosaur is active!
    const hasBossAlive = this.enemies.some((e) => e.isMiniBoss || e.isDino);
    soundEngine.setBossBgm(hasBossAlive);
    if (!hasBossAlive && this.bossArena) {
      this.shatterBossArena();
    }
    this.updatePickups(dt);
    this.updateEffects(dt);
  }

  private updateDelayedVolleys(dt: number) {
    if (this.delayedVolleys.length === 0) return;
    const remaining: DelayedVolley[] = [];
    for (const v of this.delayedVolleys) {
      v.timer -= dt;
      if (v.timer <= 0) {
        if (!this.gameOver) v.fn();
      } else {
        remaining.push(v);
      }
    }
    this.delayedVolleys = remaining;
  }

  private spawnTreasureGoblin() {
    const ang = Math.random() * Math.PI * 2;
    const sx = this.playerX + Math.cos(ang) * 320;
    const sy = this.playerY + Math.sin(ang) * 320;
    const maxHp = Math.round((320 + this.level * 55) * (STAGES[this.stageId - 1]?.difficultyMult ?? 1));
    this.enemies.push({
      id: this.enemyIdCounter++,
      kind: 'slime',
      x: sx,
      y: sy,
      vx: 0,
      vy: 0,
      radius: 24,
      hp: maxHp,
      maxHp,
      speed: 152,
      xpValue: 110,
      goldChance: 1.0,
      shootTimer: 99,
      slowTimer: 0,
      hurtTimer: 0,
      walkPhase: 0,
      facingRight: true,
      isElite: true,
      isTreasureGoblin: true,
      fleeTimer: 28,
    });
    soundEngine.playCoin();
    this.showBanner('💰 突發事件！【逃跑黃金史萊姆王】現身！28 秒內追殺可獲得大量金幣＋重選次數！', 4.5);
  }

  private updatePlayer(dt: number) {
    let dx = 0;
    let dy = 0;
    if (this.keys.has('w') || this.keys.has('arrowup')) dy -= 1;
    if (this.keys.has('s') || this.keys.has('arrowdown')) dy += 1;
    if (this.keys.has('a') || this.keys.has('arrowleft')) dx -= 1;
    if (this.keys.has('d') || this.keys.has('arrowright')) dx += 1;

    if (dx !== 0 || dy !== 0) {
      const len = Math.hypot(dx, dy);
      dx /= len;
      dy /= len;
    } else if (this.touchId !== null && (this.joyDx !== 0 || this.joyDy !== 0)) {
      dx = this.joyDx;
      dy = this.joyDy;
    }
    this.isPlayerMoving = this.playerDashTimer > 0 || Math.abs(dx) > 0.05 || Math.abs(dy) > 0.05;

    // Spring Jump-Pad smooth invulnerable vault glide!
    if (this.playerDashTimer > 0) {
      this.playerDashTimer = Math.max(0, this.playerDashTimer - dt);
      const nx = this.playerX + this.playerDashVx * dt;
      const ny = this.playerY + this.playerDashVy * dt;
      if (this.isPlayablePoint(nx, ny, 20)) {
        const res = this.resolveObstacleCollision(nx, ny, 14);
        this.playerX = res.x;
        this.playerY = res.y;
      }
      this.playerWalkPhase += dt * 16;
    } else if (dx !== 0 || dy !== 0) {
      const terrainMult = this.getTerrainSpeedMult(this.playerX, this.playerY);
      // Spring Tailwind weather: +35% speed when moving with the petal breeze!
      let windMult = 1;
      if (this.activeWeather?.season === 'spring') {
        const align = dx * this.activeWeather.windDirX + dy * this.activeWeather.windDirY;
        if (align > 0.25) windMult = 1.35;
        else if (align < -0.35) windMult = 0.92;
      }
      const spd = this.getMoveSpeed() * terrainMult * windMult;
      const candX = this.playerX + dx * spd * dt;
      const candY = this.playerY + dy * spd * dt;
      let nextX = this.playerX;
      let nextY = this.playerY;
      if (this.isPlayablePoint(candX, candY, 24)) {
        nextX = candX;
        nextY = candY;
      } else if (this.isPlayablePoint(candX, this.playerY, 24)) {
        nextX = candX;
      } else if (this.isPlayablePoint(this.playerX, candY, 24)) {
        nextY = candY;
      }
      const resolved = this.resolveObstacleCollision(nextX, nextY, 16);
      if (this.isPlayablePoint(resolved.x, resolved.y, 16)) {
        this.playerX = resolved.x;
        this.playerY = resolved.y;
      }
      if (Math.abs(dx) > 0.05) this.playerFacingRight = dx > 0;
      this.playerMoveAngle = Math.atan2(dy, dx);
      this.playerWalkPhase += dt * 11;
    }

    // Softly keep player inside active Boss Arena ring
    if (this.bossArena) {
      const d = Math.hypot(this.playerX - this.bossArena.cx, this.playerY - this.bossArena.cy);
      const maxR = this.bossArena.radius - 18;
      if (d > maxR && d > 1) {
        this.playerX = this.bossArena.cx + ((this.playerX - this.bossArena.cx) / d) * maxR;
        this.playerY = this.bossArena.cy + ((this.playerY - this.bossArena.cy) / d) * maxR;
      }
    }

    // Seamless toroidal wrap: crossing ±WORLD_HALF connects left<->right & top<->bottom with zero seam!
    this.wrapWorldIfNeeded();
  }

  private wrapWorldIfNeeded() {
    let shiftX = 0;
    let shiftY = 0;
    if (this.playerX > WORLD_HALF) shiftX = -WORLD_SPAN;
    else if (this.playerX < -WORLD_HALF) shiftX = WORLD_SPAN;
    if (this.playerY > WORLD_HALF) shiftY = -WORLD_SPAN;
    else if (this.playerY < -WORLD_HALF) shiftY = WORLD_SPAN;
    if (shiftX === 0 && shiftY === 0) return;

    this.playerX += shiftX;
    this.playerY += shiftY;
    this.partnerX += shiftX;
    this.partnerY += shiftY;
    this.petX += shiftX;
    this.petY += shiftY;
    for (const bm of this.petBeams) {
      bm.x1 += shiftX;
      bm.y1 += shiftY;
      bm.x2 += shiftX;
      bm.y2 += shiftY;
    }
    this.spawnSafeX += shiftX;
    this.spawnSafeY += shiftY;
    for (const e of this.enemies) {
      e.x += shiftX;
      e.y += shiftY;
    }
    for (const p of this.projectiles) {
      p.x += shiftX;
      p.y += shiftY;
      if (p.endX !== undefined) p.endX += shiftX;
      if (p.endY !== undefined) p.endY += shiftY;
      if (p.targetX !== undefined) p.targetX += shiftX;
      if (p.targetY !== undefined) p.targetY += shiftY;
    }
    for (const z of this.groundZones) {
      z.x += shiftX;
      z.y += shiftY;
    }
    for (const pk of this.pickups) {
      pk.x += shiftX;
      pk.y += shiftY;
    }
    for (const pt of this.particles) {
      pt.x += shiftX;
      pt.y += shiftY;
    }
    for (const t of this.texts) {
      t.x += shiftX;
      t.y += shiftY;
    }
    for (const sw of this.shockwaves) {
      sw.x += shiftX;
      sw.y += shiftY;
    }
    for (const s of this.impactSlashes) {
      s.x += shiftX;
      s.y += shiftY;
    }
    for (const b of this.deathBombs) {
      b.x += shiftX;
      b.y += shiftY;
    }
    if (this.bossArena) {
      this.bossArena.cx += shiftX;
      this.bossArena.cy += shiftY;
      for (const pl of this.bossArena.pillars) {
        pl.x += shiftX;
        pl.y += shiftY;
      }
    }
    if (this.activeMapEvent) {
      this.activeMapEvent.x += shiftX;
      this.activeMapEvent.y += shiftY;
    }
    if (this.activeWeather) {
      for (const v of this.activeWeather.vortexes) {
        v.x += shiftX;
        v.y += shiftY;
      }
      for (const cf of this.activeWeather.campfires) {
        cf.x += shiftX;
        cf.y += shiftY;
      }
    }
  }

  // === Interactive Map Systems: Jump Pads (1), Seasonal Weather (3), Dynamic Map Events (5), Boss Arena (7) ===
  private updateInteractiveMapSystems(dt: number) {
    if (this.terrainReactionCd > 0) this.terrainReactionCd = Math.max(0, this.terrainReactionCd - dt);

    // 1. Spring Jump Pads cooldowns & launch trigger
    for (const [uid, cd] of this.jumpPadCooldowns.entries()) {
      if (cd - dt <= 0) this.jumpPadCooldowns.delete(uid);
      else this.jumpPadCooldowns.set(uid, cd - dt);
    }
    if (this.playerDashTimer <= 0) {
      const chunks = this.getNearbyChunks(this.playerX, this.playerY);
      for (const ch of chunks) {
        for (const jp of ch.jumpPads) {
          if (this.jumpPadCooldowns.has(jp.uid)) continue;
          if (Math.hypot(this.playerX - jp.x, this.playerY - jp.y) <= 26) {
            this.jumpPadCooldowns.set(jp.uid, 4.0);
            const launchAng = this.playerMoveAngle;
            this.playerDashVx = Math.cos(launchAng) * 620;
            this.playerDashVy = Math.sin(launchAng) * 620;
            this.playerDashTimer = 0.42;
            this.hurtIFrames = Math.max(this.hurtIFrames, 0.55);
            soundEngine.playSpringJump();
            this.shockwaves.push({
              x: jp.x,
              y: jp.y,
              radius: 10,
              maxRadius: 95,
              color: '#38bdf8',
              life: 0.3,
              maxLife: 0.3,
            });
            this.spawnBurst(jp.x, jp.y, '#7dd3fc', 12);
            this.addFloatingText(jp.x, jp.y - 24, '🌀 彈簧跳板飛躍！', '#7dd3fc', 15);
            break;
          }
        }
      }
    }

    // 3. Seasonal Dynamic Weather Events (every ~72s, lasts 22s, zero dizziness!)
    this.nearCampfireBuff = false;
    if (this.activeWeather) {
      const w = this.activeWeather;
      w.timer -= dt;
      if (w.season === 'summer') {
        // Summer Thunderstorm: periodic natural sky lightning strikes on monsters (+40% boosted!)
        w.stormStrikeTimer -= dt;
        if (w.stormStrikeTimer <= 0) {
          w.stormStrikeTimer = 2.6;
          const inView = this.enemies.filter(
            (e) => Math.hypot(e.x - this.playerX, e.y - this.playerY) < 420
          );
          if (inView.length > 0) {
            const target = inView[Math.floor(Math.random() * inView.length)];
            const boltDmg = Math.round((48 + this.level * 8) * this.getAttackMult() * 1.4);
            soundEngine.playLightning();
            this.fireSkyLightning(target.x, target.y, boltDmg, '#38bdf8', '#fef08a', 85);
          }
        }
      } else if (w.season === 'autumn') {
        // Autumn Leaf Vortex: gently pulls nearby non-boss enemies toward vortex center for AOE harvest!
        for (const v of w.vortexes) {
          for (const e of this.enemies) {
            if (e.isDino || e.isMiniBoss) continue;
            const dx = v.x - e.x;
            const dy = v.y - e.y;
            const d = Math.hypot(dx, dy);
            if (d > 14 && d < v.radius) {
              const pull = (1 - d / v.radius) * 145 * dt;
              e.x += (dx / d) * pull;
              e.y += (dy / d) * pull;
            }
          }
        }
      } else if (w.season === 'winter') {
        // Winter Warm Campfires: heal +1♥ every 4s & +25% attack while near warmth!
        for (const cf of w.campfires) {
          if (Math.hypot(this.playerX - cf.x, this.playerY - cf.y) <= 108) {
            this.nearCampfireBuff = true;
            cf.healTick -= dt;
            if (cf.healTick <= 0) {
              cf.healTick = 4.0;
              if (this.hp < this.maxHp && !this.hasCalamity('no_healing')) {
                this.hp = Math.min(this.maxHp, this.hp + 1);
                soundEngine.playPickup();
                this.addFloatingText(this.playerX, this.playerY - 30, '🔥 營火暖身 +1♥！', '#fdba74', 14);
              }
            }
          }
        }
      }
      if (w.timer <= 0) {
        this.activeWeather = null;
        this.nearCampfireBuff = false;
        this.weatherCooldown = 68;
      }
    } else if (!this.dinoActive) {
      this.weatherCooldown -= dt;
      if (this.weatherCooldown <= 0) {
        this.spawnSeasonalWeather();
      }
    }

    // 1. Explosive Elite Death Bombs countdown & blast!
    if (this.deathBombs.length > 0) {
      const remainingBombs: DeathBomb[] = [];
      for (const b of this.deathBombs) {
        b.timer -= dt;
        if (b.timer <= 0) {
          soundEngine.playExplosion();
          this.shockwaves.push({
            x: b.x,
            y: b.y,
            radius: 12,
            maxRadius: b.radius,
            color: '#ef4444',
            life: 0.34,
            maxLife: 0.34,
          });
          this.spawnBurst(b.x, b.y, '#f97316', 18);
          if (Math.hypot(this.playerX - b.x, this.playerY - b.y) <= b.radius + 8) {
            if (this.invincibleTimer <= 0 && this.hurtIFrames <= 0) {
              this.handlePlayerHit(false, 2, '被自爆菁英臨死大爆炸重創倒下！');
            }
          }
        } else {
          remainingBombs.push(b);
        }
      }
      this.deathBombs = remainingBombs;
    }

    // 5. Timed Dynamic Map Events (Capture Ring / Challenge Obelisk / Wandering Merchant)
    if (this.activeMapEvent) {
      const ev = this.activeMapEvent;
      ev.timeLeft -= dt;
      const dist = Math.hypot(this.playerX - ev.x, this.playerY - ev.y);
      const inside = dist <= ev.radius;

      if (ev.kind === 'capture_ring') {
        if (inside) {
          ev.active = true;
          ev.progress += dt;
          if (ev.progress >= ev.targetProgress) {
            this.completeMapEvent(ev);
            this.activeMapEvent = null;
          }
        }
      } else if (ev.kind === 'challenge_obelisk') {
        if (!ev.active && inside) {
          ev.active = true;
          ev.timeLeft = Math.max(ev.timeLeft, ev.targetProgress + 2);
          soundEngine.playBossSpawn();
          this.showBanner('⚔️ 狂暴挑戰碑啟動！撐過 12 秒菁英怪潮即可領取豐厚戰利品！', 3.5);
          // Spawn 4 elites around the obelisk!
          for (let i = 0; i < 4; i++) {
            const a = (Math.PI * 2 * i) / 4 + Math.random() * 0.4;
            const kind = this.pickEnemyKind(Math.min(5, this.currentWaveTier + 1));
            this.spawnSingleEnemy(kind, ev.x + Math.cos(a) * 190, ev.y + Math.sin(a) * 190, this.currentWaveTier, true);
          }
        } else if (ev.active) {
          ev.progress += dt;
          if (ev.progress >= ev.targetProgress) {
            this.completeMapEvent(ev);
            this.activeMapEvent = null;
          }
        }
      } else if (ev.kind === 'merchant_camp') {
        const cost = 150;
        if (inside && !ev.purchased) {
          if (this.gold >= cost) {
            ev.progress += dt;
            if (ev.progress >= ev.targetProgress) {
              this.gold -= cost;
              ev.purchased = true;
              this.merchantAtkBonus += 0.08;
              const noHeal = this.hasCalamity('no_healing');
              if (!noHeal) this.hp = Math.min(this.maxHp, this.hp + 2);
              soundEngine.playEventComplete();
              this.spawnBurst(ev.x, ev.y, '#facc15', 18);
              this.addFloatingText(
                this.playerX,
                this.playerY - 34,
                noHeal ? '🏕️ 神秘補給！攻擊+8%（禁藥）' : '🏕️ 神秘補給！+2♥ & 攻擊+8%！',
                '#fde047',
                16
              );
              this.showBanner(
                noHeal
                  ? '🏕️ 流浪商人交易成功！本局全武器攻擊永久 +8%（禁藥試煉不回血）！'
                  : '🏕️ 流浪商人交易成功！回復 2♥ 且本局全武器攻擊永久 +8%！',
                3.8
              );
              this.activeMapEvent = null;
              this.emitHud();
            }
          } else {
            ev.progress = 0;
          }
        } else {
          ev.progress = Math.max(0, ev.progress - dt * 0.8);
        }
      }

      if (this.activeMapEvent && this.activeMapEvent.timeLeft <= 0) {
        this.activeMapEvent = null;
        this.mapEventCooldown = 52;
      }
    } else if (!this.dinoActive) {
      this.mapEventCooldown -= dt;
      if (this.mapEventCooldown <= 0) {
        this.spawnDynamicMapEvent();
      }
    }
  }

  private spawnSeasonalWeather() {
    const season = this.getSeasonAt(this.playerX, this.playerY);
    const windAng = Math.random() < 0.5 ? 0 : Math.PI;
    const vortexes: { x: number; y: number; radius: number }[] = [];
    const campfires: { x: number; y: number; healTick: number }[] = [];

    if (season === 'autumn') {
      for (let i = 0; i < 2; i++) {
        const a = Math.random() * Math.PI * 2;
        const d = 140 + Math.random() * 110;
        vortexes.push({ x: this.playerX + Math.cos(a) * d, y: this.playerY + Math.sin(a) * d, radius: 190 });
      }
    } else if (season === 'winter') {
      for (let i = 0; i < 2; i++) {
        const a = i * Math.PI + (Math.random() - 0.5) * 0.8;
        const d = 125 + Math.random() * 80;
        campfires.push({ x: this.playerX + Math.cos(a) * d, y: this.playerY + Math.sin(a) * d, healTick: 2.0 });
      }
    }

    this.activeWeather = {
      season,
      timer: 22,
      maxDuration: 22,
      windDirX: Math.cos(windAng),
      windDirY: Math.sin(windAng),
      stormStrikeTimer: 1.5,
      vortexes,
      campfires,
    };

    const labels: Record<Season, string> = {
      spring: '🌸 天候事件【花瓣順風】！順風移動 +35%、武器範圍 +18%！',
      summer: '⛈️ 天候事件【盛夏雷陣雨】！雷電傷害 +40% 且天雷自動助陣！',
      autumn: '🍂 天候事件【落葉旋風】！金色氣流自動聚怪，快用範圍技收割！',
      winter: '🔥 天候事件【雪原暖營火】！靠近營火持續回血且攻擊力 +25%！',
    };
    this.showBanner(labels[season], 4.2);
  }

  private spawnDynamicMapEvent() {
    const pt =
      this.findNearbyPlayablePoint(this.playerX, this.playerY, 270, 440, 46) ??
      { x: this.playerX + (this.playerFacingRight ? 300 : -300), y: this.playerY };
    const kinds: MapDynamicEvent['kind'][] = ['capture_ring', 'challenge_obelisk', 'merchant_camp'];
    const kind = kinds[Math.floor(Math.random() * kinds.length)];
    this.activeMapEvent = {
      uid: nextUid('ev'),
      kind,
      x: pt.x,
      y: pt.y,
      radius: kind === 'capture_ring' ? 88 : 66,
      timeLeft: 38,
      maxTime: 38,
      progress: 0,
      targetProgress: kind === 'capture_ring' ? 9 : kind === 'challenge_obelisk' ? 12 : 1.4,
      active: false,
    };
    const msgMap: Record<MapDynamicEvent['kind'], string> = {
      capture_ring: '🔮 地圖事件【佔領守護光圈】出現！依箭頭前往撐滿 9 秒贏得免費升級寶箱！',
      challenge_obelisk: '⚔️ 地圖事件【狂暴挑戰碑】出現！踩踏挑戰菁英潮贏取海量金幣＋道具！',
      merchant_camp: '🏕️ 地圖事件【流浪商人營地】出現！停留 1.4 秒花 150G 購買永久攻擊 +8% & 回血！',
    };
    soundEngine.playPickup();
    this.showBanner(msgMap[kind], 4.2);
  }

  private completeMapEvent(ev: MapDynamicEvent) {
    soundEngine.playEventComplete();
    this.mapEventCooldown = 58;
    this.shockwaves.push({
      x: ev.x,
      y: ev.y,
      radius: 16,
      maxRadius: 240,
      color: '#fde047',
      life: 0.5,
      maxLife: 0.5,
    });
    this.spawnBurst(ev.x, ev.y, '#fde047', 26);

    if (ev.kind === 'capture_ring') {
      const bonusGold = Math.round(120 * this.getTotalGoldMult());
      this.gold += bonusGold;
      this.pickups.push({ x: ev.x, y: ev.y, kind: 'weapon_chest', value: 1, bobOffset: 0 });
      this.addFloatingText(ev.x, ev.y - 28, `🔮 佔領成功！+${bonusGold}G & 武器寶箱！`, '#fde047', 16);
      this.showBanner(`🔮 守護光圈佔領完成！獲得 +${bonusGold}G 與金色武器寶箱！`, 4.0);
    } else if (ev.kind === 'challenge_obelisk') {
      const bonusGold = Math.round(240 * this.getTotalGoldMult());
      this.gold += bonusGold;
      for (let i = 0; i < 8; i++) {
        const a = (Math.PI * 2 * i) / 8;
        this.pickups.push({
          x: ev.x + Math.cos(a) * 44,
          y: ev.y + Math.sin(a) * 44,
          kind: 'xp',
          value: 45 + this.level * 10,
          bobOffset: i,
        });
      }
      this.pickups.push({ x: ev.x, y: ev.y, kind: 'item', value: 1, itemId: 'magnet', bobOffset: 0 });
      this.addFloatingText(ev.x, ev.y - 28, `⚔️ 挑戰成功！+${bonusGold}G & 磁鐵！`, '#fde047', 16);
      this.showBanner(`⚔️ 狂暴挑戰碑制霸！獎勵 +${bonusGold}G、大量經驗與全場磁鐵！`, 4.2);
    }
    this.emitHud();
  }

  private triggerBossArena(cx: number, cy: number, isDino: boolean) {
    const radius = isDino ? 480 : 410;
    const pillars: { x: number; y: number; w: number; h: number }[] = [];
    const pillarDist = radius * 0.48;
    for (let i = 0; i < 4; i++) {
      const ang = Math.PI / 4 + (Math.PI / 2) * i;
      const px = cx + Math.cos(ang) * pillarDist - 22;
      const py = cy + Math.sin(ang) * pillarDist - 22;
      // Don't spawn a pillar right on top of the player
      if (Math.hypot(px + 22 - this.playerX, py + 22 - this.playerY) > 75) {
        pillars.push({ x: px, y: py, w: 44, h: 44 });
      }
    }
    this.bossArena = {
      cx,
      cy,
      radius,
      pillars,
      color: isDino ? '#ef4444' : '#c084fc',
      isDino,
    };
    soundEngine.playArenaSummon();
    this.shockwaves.push({
      x: cx,
      y: cy,
      radius: 30,
      maxRadius: radius,
      color: this.bossArena.color,
      life: 0.6,
      maxLife: 0.6,
    });
  }

  private shatterBossArena() {
    if (!this.bossArena) return;
    const arena = this.bossArena;
    this.bossArena = null;
    soundEngine.playArenaShatter();
    this.shockwaves.push({
      x: arena.cx,
      y: arena.cy,
      radius: arena.radius * 0.5,
      maxRadius: arena.radius * 1.1,
      color: '#fde047',
      life: 0.55,
      maxLife: 0.55,
    });
    for (const pl of arena.pillars) {
      this.spawnBurst(pl.x + pl.w / 2, pl.y + pl.h / 2, '#fde047', 12);
    }
    // Auto-magnetize all nearby gold & XP pickups on arena shatter!
    for (const pk of this.pickups) {
      if (pk.kind === 'xp' || pk.kind === 'gold') {
        pk.magnetized = true;
      }
    }
    this.addFloatingText(this.playerX, this.playerY - 46, '✨ 結界碎裂・全場戰利品磁力回收！', '#fde047', 15);
  }

  private updatePartner(dt: number) {
    const angle = this.elapsedSeconds * 1.1;
    let targetX = this.playerX + Math.cos(angle) * 62;
    let targetY = this.playerY + Math.sin(angle) * 62;

    const nearest = this.findNearestEnemy(this.partnerX, this.partnerY, 120);
    if (nearest) {
      const awayX = this.partnerX - nearest.x;
      const awayY = this.partnerY - nearest.y;
      const d = Math.hypot(awayX, awayY) || 1;
      targetX += (awayX / d) * 35;
      targetY += (awayY / d) * 35;
    }

    const dx = targetX - this.partnerX;
    const dy = targetY - this.partnerY;
    const dist = Math.hypot(dx, dy);
    if (dist > 6) {
      const spd = this.getMoveSpeed() * 1.15;
      const step = Math.min(dist, spd * dt);
      this.partnerX += (dx / dist) * step;
      this.partnerY += (dy / dist) * step;
      if (Math.abs(dx) > 2) this.partnerFacingRight = dx > 0;
      this.partnerWalkPhase += dt * 10;
    }

    const twinBond = this.hasRelic('twin_bond');
    this.partnerAttackTimer -= dt * (twinBond ? 1.35 : 1);
    if (this.partnerAttackTimer <= 0) {
      const target = this.findNearestEnemy(this.partnerX, this.partnerY, 440);
      if (target) {
        const ang = Math.atan2(target.y - this.partnerY, target.x - this.partnerX);
        const dmg = Math.round((16 + this.level * 2.2) * this.getAttackMult() * (twinBond ? 1.8 : 1));
        this.projectiles.push({
          x: this.partnerX,
          y: this.partnerY,
          vx: Math.cos(ang) * 460,
          vy: Math.sin(ang) * 460,
          radius: 7,
          damage: dmg,
          color: CHARACTERS[this.partnerId].primaryColor,
          accentColor: CHARACTERS[this.partnerId].accentColor,
          life: 1.0,
          maxLife: 1.0,
          pierce: twinBond ? 3 : 2,
          hitIds: new Set(),
          kind: this.partnerId === 'lin_salmon' ? 'missile' : 'arrow',
          homing: this.partnerId === 'lin_salmon',
        });
        this.partnerAttackTimer = 0.78;
      } else {
        this.partnerAttackTimer = 0.25;
      }
    }

    this.partnerPassiveTimer -= dt;
    if (this.partnerPassiveTimer <= 0) {
      if (this.partnerId === 'lin_dad') {
        const allowance = Math.round(18 + this.level * 2);
        this.gold += allowance;
        soundEngine.playCoin();
        this.addFloatingText(this.partnerX, this.partnerY - 26, `爸爸零用錢 +${allowance}G`, '#fde047', 13);
        this.partnerPassiveTimer = 15;
      } else if (this.partnerId === 'lin_enyu') {
        this.shockwaves.push({
          x: this.partnerX,
          y: this.partnerY,
          radius: 10,
          maxRadius: 190,
          color: '#38bdf8',
          life: 0.45,
          maxLife: 0.45,
        });
        const dmg = Math.round((28 + this.level * 4) * this.getAttackMult());
        for (const e of this.enemies) {
          if (e.isDino) continue;
          const d = Math.hypot(e.x - this.partnerX, e.y - this.partnerY);
          if (d < 190) {
            this.damageEnemy(e, dmg, '#38bdf8');
            const ang = Math.atan2(e.y - this.partnerY, e.x - this.partnerX);
            e.x += Math.cos(ang) * 50;
            e.y += Math.sin(ang) * 50;
          }
        }
        this.addFloatingText(this.partnerX, this.partnerY - 26, '嗚哇！哭哭震波', '#7dd3fc', 13);
        this.partnerPassiveTimer = 18;
      } else if (this.partnerId === 'lin_mom') {
        this.hp = Math.min(this.maxHp, this.hp + 1);
        this.invincibleTimer = Math.max(this.invincibleTimer, 1.0);
        soundEngine.playInvincible();
        this.shockwaves.push({
          x: this.playerX,
          y: this.playerY,
          radius: 10,
          maxRadius: 130,
          color: '#ec4899',
          life: 0.4,
          maxLife: 0.4,
        });
        this.addFloatingText(this.partnerX, this.partnerY - 26, '💖 媽媽護罩 +1♥', '#fbcfe8', 13);
        this.partnerPassiveTimer = 30;
      } else if (this.partnerId === 'uncle_rourou') {
        const dmg = Math.round((55 + this.level * 7) * this.getAttackMult());
        this.triggerExplosion(this.partnerX, this.partnerY, 210, dmg, '#facc15');
        this.addFloatingText(this.partnerX, this.partnerY - 26, '💰 肉肉撒幣波！', '#fde047', 13);
        this.partnerPassiveTimer = 24;
      } else if (this.partnerId === 'uncle_ashe') {
        const inWinter = this.getSeasonAt(this.partnerX, this.partnerY) === 'winter';
        const shots = inWinter ? 6 : 3;
        const dmg = Math.round((24 + this.level * 3.5) * (inWinter ? 1.35 : 1) * this.getAttackMult());
        for (let i = 0; i < shots; i++) {
          const ang = (Math.PI * 2 * i) / shots + this.elapsedSeconds;
          this.projectiles.push({
            x: this.partnerX,
            y: this.partnerY,
            vx: Math.cos(ang) * 440,
            vy: Math.sin(ang) * 440,
            radius: 8,
            damage: dmg,
            color: '#16a34a',
            accentColor: '#86efac',
            life: 1.2,
            maxLife: 1.2,
            pierce: 3,
            hitIds: new Set(),
            kind: 'arrow',
            slowDuration: 2.2,
          });
        }
        this.partnerPassiveTimer = inWinter ? 5.5 : 8.5;
      } else if (this.partnerId === 'uncle_alin') {
        const dmg = Math.round((50 + this.level * 7) * this.getAttackMult());
        for (let i = 0; i < 4; i++) {
          const ang = (Math.PI / 2) * i + Math.PI / 4;
          const kx = this.partnerX + Math.cos(ang) * 115;
          const ky = this.partnerY + Math.sin(ang) * 115;
          this.triggerExplosion(kx, ky, 115, dmg, '#f97316');
        }
        this.addFloatingText(this.partnerX, this.partnerY - 26, '👶 四寶支援出擊！', '#fed7aa', 13);
        this.partnerPassiveTimer = 32;
      } else if (this.partnerId === 'uncle_jianda') {
        const dmg = Math.round((26 + this.level * 4) * this.getAttackMult());
        for (let i = 0; i < 3; i++) {
          const ang = (Math.PI * 2 * i) / 3 + this.elapsedSeconds;
          this.projectiles.push({
            x: this.partnerX,
            y: this.partnerY,
            vx: Math.cos(ang) * 480,
            vy: Math.sin(ang) * 480,
            radius: 10,
            damage: dmg,
            color: '#dc2626',
            accentColor: '#fde047',
            life: 1.6,
            maxLife: 1.6,
            pierce: 4,
            hitIds: new Set(),
            kind: 'slime_ball',
            bounceScreen: true,
          });
        }
        this.addFloatingText(this.partnerX, this.partnerY - 26, '🏀 三分灌籃彈！', '#fca5a5', 13);
        this.partnerPassiveTimer = 8;
      } else if (this.partnerId === 'uncle_lanzai') {
        const target = this.findNearestEnemy(this.partnerX, this.partnerY, 360);
        const tx = target ? target.x : this.partnerX + 80;
        const ty = target ? target.y : this.partnerY;
        const dmg = Math.round((68 + this.level * 9) * this.getAttackMult());
        this.triggerExplosion(tx, ty, 145, dmg, '#2563eb');
        this.addFloatingText(this.partnerX, this.partnerY - 26, '🍔 重量級重擊！', '#93c5fd', 13);
        this.partnerPassiveTimer = 9;
      } else {
        // Lin Salmon partner: 4 homing enchanted arrows
        for (let i = 0; i < 4; i++) {
          const ang = (Math.PI * 2 * i) / 4 + this.elapsedSeconds;
          this.projectiles.push({
            x: this.partnerX,
            y: this.partnerY,
            vx: Math.cos(ang) * 390,
            vy: Math.sin(ang) * 390,
            radius: 7,
            damage: Math.round((24 + this.level * 3) * this.getAttackMult()),
            color: '#ff7b54',
            accentColor: '#ffe0b5',
            life: 1.5,
            maxLife: 1.5,
            pierce: 2,
            hitIds: new Set(),
            kind: 'missile',
            homing: true,
          });
        }
        this.partnerPassiveTimer = 7.5;
      }
    }
  }

  private updateRelicsAndPet(dt: number) {
    // Decay pet laser/starlight beams
    if (this.petBeams.length > 0) {
      this.petBeams = this.petBeams.filter((b) => {
        b.life -= dt;
        return b.life > 0;
      });
    }

    // === #5 Tarot Relic Periodic Effects ===
    // XI. Aegis Fortress: +1 free shield every 30s (up to 3 charges)
    if (this.hasRelic('aegis_fortress')) {
      this.aegisTimer -= dt;
      if (this.aegisTimer <= 0) {
        this.aegisTimer = 30;
        if (this.shieldCharges < 3) {
          this.shieldCharges += 1;
          this.shockwaves.push({
            x: this.playerX,
            y: this.playerY,
            radius: 12,
            maxRadius: 95,
            color: '#60a5fa',
            life: 0.35,
            maxLife: 0.35,
          });
          this.addFloatingText(this.playerX, this.playerY - 34, '🛡️ 鐵壁護盾 +1', '#93c5fd', 14);
        }
      }
    }

    // XII. Thunder Lord: every 1.8s strike 3 random nearby enemies with guaranteed crit lightning!
    if (this.hasRelic('thunder_lord')) {
      this.thunderRelicTimer -= dt;
      if (this.thunderRelicTimer <= 0) {
        this.thunderRelicTimer = 1.8;
        const candidates = this.enemies.filter(
          (e) => e.hp > 0 && Math.hypot(e.x - this.playerX, e.y - this.playerY) <= 480
        );
        if (candidates.length > 0) {
          const strikes = Math.min(3, candidates.length);
          const boltDmg = Math.round((55 + this.level * 9) * this.getAttackMult() * 1.65);
          for (let i = 0; i < strikes; i++) {
            const idx = Math.floor(Math.random() * candidates.length);
            const target = candidates.splice(idx, 1)[0];
            this.damageEnemy(target, boltDmg, '#fde047', { heavy: true });
            this.petBeams.push({
              x1: target.x + (Math.random() - 0.5) * 24,
              y1: target.y - 260,
              x2: target.x,
              y2: target.y,
              color: '#fde047',
              life: 0.24,
              maxLife: 0.24,
            });
            this.shockwaves.push({
              x: target.x,
              y: target.y,
              radius: 8,
              maxRadius: 58,
              color: '#fde047',
              life: 0.24,
              maxLife: 0.24,
            });
          }
          soundEngine.playHit(true, true);
        }
      }
    }

    // XIV. Four Seasons Traveler: Spring heals +1 HP every 15s
    if (this.hasRelic('four_seasons') && this.getSeasonAt(this.playerX, this.playerY) === 'spring') {
      this.springRelicHealTimer -= dt;
      if (this.springRelicHealTimer <= 0) {
        this.springRelicHealTimer = 15;
        if (!this.hasCalamity('no_healing') && this.hp < this.maxHp) {
          this.hp = Math.min(this.maxHp, this.hp + 1);
          this.addFloatingText(this.playerX, this.playerY - 34, '🌸 春季祝福 +1♥', '#f472b6', 14);
        }
      }
    }

    // === #7 Guardian Pet Follow & Active Skills ===
    if (!this.equippedPet || this.petLevel <= 0) return;
    const lv = this.petLevel;
    this.petBobPhase += dt * 4.2;

    // Smooth orbit on the opposite flank from the AI partner
    const orbitAng = -this.elapsedSeconds * 1.35 + Math.PI * 0.7;
    const targetX = this.playerX + Math.cos(orbitAng) * 56;
    const targetY = this.playerY + Math.sin(orbitAng) * 44 - 8;
    const pdx = targetX - this.petX;
    const pdy = targetY - this.petY;
    const pdist = Math.hypot(pdx, pdy);
    if (pdist > 2) {
      const pSpd = Math.max(260, this.getMoveSpeed() * 1.35);
      const step = Math.min(pdist, pSpd * dt);
      this.petX += (pdx / pdist) * step;
      this.petY += (pdy / pdist) * step;
    }

    // Frost Penguin passive chill aura (slows close melee enemies!)
    if (this.equippedPet === 'frost_penguin') {
      for (const e of this.enemies) {
        if (e.hp > 0 && Math.hypot(e.x - this.playerX, e.y - this.playerY) <= 165) {
          e.slowTimer = Math.max(e.slowTimer, 0.4);
        }
      }
    }

    // Golden Dragon periodic Dragon Scale Shield!
    if (this.equippedPet === 'golden_dragon') {
      this.dragonShieldTimer -= dt;
      if (this.dragonShieldTimer <= 0) {
        this.dragonShieldTimer = Math.max(16, 42 - lv * 2);
        if (this.shieldCharges < 3) {
          this.shieldCharges += 1;
          this.shockwaves.push({
            x: this.playerX,
            y: this.playerY,
            radius: 12,
            maxRadius: 110,
            color: '#f59e0b',
            life: 0.4,
            maxLife: 0.4,
          });
          this.addFloatingText(this.petX, this.petY - 22, '🐉 龍鱗護盾 +1', '#fde68a', 14);
        }
      }
    }

    this.petActionTimer -= dt;
    if (this.petActionTimer > 0) return;

    if (this.equippedPet === 'salmon_spirit') {
      // Healing aqua wave + XP pull!
      this.petActionTimer = Math.max(7.5, 16 - lv * 0.7);
      if (!this.hasCalamity('no_healing') && this.hp < this.maxHp) {
        this.hp = Math.min(this.maxHp, this.hp + 1);
        this.addFloatingText(this.petX, this.petY - 22, '🐟 治癒水波 +1♥', '#fed7aa', 14);
      } else if (this.shieldCharges < 3) {
        this.shieldCharges += 1;
        this.addFloatingText(this.petX, this.petY - 22, '🐟 鮭靈水盾 +1', '#7dd3fc', 14);
      }
      for (const pk of this.pickups) {
        if (pk.kind === 'xp' && Math.hypot(pk.x - this.playerX, pk.y - this.playerY) <= 360 + lv * 25) {
          pk.magnetized = true;
        }
      }
      this.shockwaves.push({
        x: this.petX,
        y: this.petY,
        radius: 10,
        maxRadius: 140,
        color: '#38bdf8',
        life: 0.42,
        maxLife: 0.42,
      });
    } else if (this.equippedPet === 'lucky_shiba') {
      // Magnetize all gold on map + dig up golden bone bag!
      this.petActionTimer = Math.max(5.5, 11 - lv * 0.5);
      for (const pk of this.pickups) {
        if (pk.kind === 'gold') pk.magnetized = true;
      }
      const bonus = Math.round((20 + lv * 12) * this.getTotalGoldMult());
      this.gold += bonus;
      soundEngine.playCoin();
      this.spawnBurst(this.petX, this.petY, '#facc15', 12);
      this.addFloatingText(this.petX, this.petY - 22, `🐕 挖出金骨 +${bonus}G!`, '#fde047', 14);
    } else if (this.equippedPet === 'mecha_dino') {
      // Prioritize Dino > MiniBoss > Elite > nearest enemy, fire piercing plasma beam!
      this.petActionTimer = Math.max(1.35, 3.2 - lv * 0.16);
      let best: Enemy | null = null;
      let bestScore = -1;
      for (const e of this.enemies) {
        if (e.hp <= 0) continue;
        const d = Math.hypot(e.x - this.petX, e.y - this.petY);
        if (d > 540) continue;
        const prio = e.isDino ? 10000 : e.isMiniBoss ? 5000 : e.isElite ? 1200 : 100;
        const sc = prio - d;
        if (sc > bestScore) {
          bestScore = sc;
          best = e;
        }
      }
      if (best) {
        const dmg = Math.round((75 + lv * 42) * this.getAttackMult());
        this.damageEnemy(best, dmg, '#34d399', { heavy: true });
        this.petBeams.push({
          x1: this.petX,
          y1: this.petY,
          x2: best.x,
          y2: best.y,
          color: '#34d399',
          life: 0.25,
          maxLife: 0.25,
        });
        this.spawnBurst(best.x, best.y, '#6ee7b7', 10);
      } else {
        this.petActionTimer = 0.5;
      }
    } else if (this.equippedPet === 'frost_penguin') {
      // Polar Frost Ring: AoE ice dmg + 2.2s chill/freeze!
      this.petActionTimer = Math.max(3.2, 6.5 - lv * 0.3);
      const rad = (155 + lv * 12) * this.getAreaMult();
      const dmg = Math.round((40 + lv * 18) * this.getAttackMult());
      let hitAny = false;
      for (const e of this.enemies) {
        if (e.hp > 0 && Math.hypot(e.x - this.playerX, e.y - this.playerY) <= rad) {
          this.damageEnemy(e, dmg, '#38bdf8');
          e.slowTimer = Math.max(e.slowTimer, 2.2 + lv * 0.15);
          hitAny = true;
        }
      }
      if (hitAny) {
        soundEngine.playFreeze();
        this.shockwaves.push({
          x: this.playerX,
          y: this.playerY,
          radius: 16,
          maxRadius: rad,
          color: '#38bdf8',
          life: 0.4,
          maxLife: 0.4,
        });
        this.addFloatingText(this.petX, this.petY - 22, '🐧 極寒冰環！', '#bae6fd', 13);
      } else {
        this.petActionTimer = 0.8;
      }
    } else if (this.equippedPet === 'star_owl') {
      // Starlight beams hitting random nearby enemies!
      this.petActionTimer = Math.max(2.0, 4.2 - lv * 0.2);
      const pool = this.enemies.filter(
        (e) => e.hp > 0 && Math.hypot(e.x - this.playerX, e.y - this.playerY) <= 480
      );
      if (pool.length > 0) {
        const count = Math.min(pool.length, 2 + Math.floor(lv / 3));
        const dmg = Math.round((52 + lv * 24) * this.getAttackMult());
        for (let i = 0; i < count; i++) {
          const idx = Math.floor(Math.random() * pool.length);
          const target = pool.splice(idx, 1)[0];
          this.damageEnemy(target, dmg, '#c084fc', { heavy: true });
          this.petBeams.push({
            x1: target.x,
            y1: target.y - 240,
            x2: target.x,
            y2: target.y,
            color: '#c084fc',
            life: 0.28,
            maxLife: 0.28,
          });
          this.shockwaves.push({
            x: target.x,
            y: target.y,
            radius: 6,
            maxRadius: 60,
            color: '#a78bfa',
            life: 0.25,
            maxLife: 0.25,
          });
        }
      } else {
        this.petActionTimer = 0.7;
      }
    } else if (this.equippedPet === 'golden_dragon') {
      // Golden Flame Nova sweeping all nearby enemies!
      this.petActionTimer = Math.max(2.0, 4.0 - lv * 0.18);
      const rad = (195 + lv * 12) * this.getAreaMult();
      const dmg = Math.round((65 + lv * 30) * this.getAttackMult());
      let hitAny = false;
      for (const e of this.enemies) {
        if (e.hp > 0 && Math.hypot(e.x - this.petX, e.y - this.petY) <= rad) {
          this.damageEnemy(e, dmg, '#f59e0b', { heavy: true });
          hitAny = true;
        }
      }
      if (hitAny) {
        this.shockwaves.push({
          x: this.petX,
          y: this.petY,
          radius: 16,
          maxRadius: rad,
          color: '#f59e0b',
          life: 0.4,
          maxLife: 0.4,
        });
        this.spawnBurst(this.petX, this.petY, '#fde047', 14);
        this.addFloatingText(this.petX, this.petY - 24, '🐉 黃金龍炎！', '#fef08a', 14);
      } else {
        this.petActionTimer = 0.7;
      }
    }
  }

  private getOrbitalSpecs(): {
    weaponId: WeaponId;
    count: number;
    radius: number;
    damage: number;
    color: string;
    accentColor: string;
    isSuper: boolean;
  }[] {
    const specs: {
      weaponId: WeaponId;
      count: number;
      radius: number;
      damage: number;
      color: string;
      accentColor: string;
      isSuper: boolean;
    }[] = [];
    let ringIdx = 0;
    for (const w of this.weapons) {
      const def = WEAPONS[w.id];
      if (!def || def.pattern !== 'orbital') continue;
      const lvMult = 1 + (w.level - 1) * 0.15;
      const baseDmg = Math.round(def.baseDamage * lvMult * this.getAttackMult());
      if (def.isSuper) {
        // 邪惡晚禱 (Unholy Vespers): permanent dual-layered counter-rotating fortress rings!
        const innerCount = Math.min(8, 4 + Math.floor(w.level / 2));
        const outerCount = Math.min(10, 5 + Math.floor((w.level + 1) / 2));
        specs.push({
          weaponId: w.id,
          count: innerCount,
          radius: 92 + ringIdx * 24 + w.level * 5,
          damage: baseDmg,
          color: def.color,
          accentColor: def.accentColor,
          isSuper: true,
        });
        ringIdx++;
        specs.push({
          weaponId: w.id,
          count: outerCount,
          radius: 148 + ringIdx * 18 + w.level * 6,
          damage: Math.round(baseDmg * 0.85),
          color: def.accentColor,
          accentColor: def.color,
          isSuper: true,
        });
        ringIdx++;
      } else {
        specs.push({
          weaponId: w.id,
          count: Math.min(10, 2 + Math.floor((w.level + 1) / 2)),
          radius: 94 + ringIdx * 36 + w.level * 8,
          damage: baseDmg,
          color: def.color,
          accentColor: def.accentColor,
          isSuper: false,
        });
        ringIdx++;
      }
    }
    return specs;
  }

  private getGarlicAuraSpec(): { radius: number; damage: number; color: string } | null {
    let best: { radius: number; damage: number; color: string } | null = null;
    for (const w of this.weapons) {
      const def = WEAPONS[w.id];
      if (!def) continue;
      if (def.pattern === 'aura_anvil' || w.id === 'void_hammer') {
        const rad = (def.isSuper ? 120 : 84) + w.level * 10;
        const dmg = Math.round((def.isSuper ? 22 : 12) * (1 + (w.level - 1) * 0.14) * this.getAttackMult());
        if (!best || rad > best.radius) {
          best = { radius: rad, damage: dmg, color: def.color };
        }
      }
    }
    return best;
  }

  private updateOrbitalsAndAura(dt: number) {
    // King Bible & Unholy Vespers brisk protective rotation!
    this.orbitalAngle += dt * 4.45;
    for (const [eid, cd] of this.orbitalHitCooldowns.entries()) {
      if (cd - dt <= 0) this.orbitalHitCooldowns.delete(eid);
      else this.orbitalHitCooldowns.set(eid, cd - dt);
    }

    const orbitals = this.getOrbitalSpecs();
    for (let sIdx = 0; sIdx < orbitals.length; sIdx++) {
      const spec = orbitals[sIdx];
      const dir = sIdx % 2 === 0 ? 1 : -1.25;
      for (let i = 0; i < spec.count; i++) {
        const ang = this.orbitalAngle * dir + (Math.PI * 2 * i) / spec.count;
        const ox = this.playerX + Math.cos(ang) * spec.radius;
        const oy = this.playerY + Math.sin(ang) * spec.radius;
        const orbRad = spec.isSuper ? 23 : 18;
        for (const e of this.enemies) {
          if (this.orbitalHitCooldowns.has(e.id)) continue;
          if (Math.hypot(e.x - ox, e.y - oy) <= e.radius + orbRad) {
            this.orbitalHitCooldowns.set(e.id, spec.isSuper ? 0.24 : 0.36);
            soundEngine.playOrbitalHit();
            const pushAng = Math.atan2(e.y - this.playerY, e.x - this.playerX);
            this.damageEnemy(e, spec.damage, spec.color, {
              hitAngle: pushAng,
              knockbackSpeed: spec.isSuper ? 340 : 290,
              heavy: spec.isSuper,
            });
          }
        }
      }
    }

    const aura = this.getGarlicAuraSpec();
    if (aura) {
      this.auraTickTimer -= dt;
      if (this.auraTickTimer <= 0) {
        this.auraTickTimer = 0.6;
        for (const e of this.enemies) {
          const d = Math.hypot(e.x - this.playerX, e.y - this.playerY);
          if (d <= aura.radius + e.radius) {
            const pushAng = Math.atan2(e.y - this.playerY, e.x - this.playerX);
            this.damageEnemy(e, aura.damage, aura.color, {
              hitAngle: pushAng,
              knockbackSpeed: 150,
            });
          }
        }
      }
    }
  }

  private updateGroundZones(dt: number) {
    const alive: GroundZone[] = [];
    for (const z of this.groundZones) {
      z.life -= dt;
      if (z.life <= 0) continue;
      // 拉博拉 (La Borra): expanding holy pools steadily drift and converge toward the player!
      if (z.pullTowardPlayer) {
        const dx = this.playerX - z.x;
        const dy = this.playerY - z.y;
        const dist = Math.hypot(dx, dy);
        if (dist > 28) {
          const pullSpd = z.pullSpeed ?? 76;
          z.x += (dx / dist) * pullSpd * dt;
          z.y += (dy / dist) * pullSpd * dt;
        }
      }
      if (z.growRate) {
        z.radius = Math.min(185, z.radius + z.growRate * dt);
      }
      z.tickTimer -= dt;
      if (z.tickTimer <= 0) {
        z.tickTimer = z.pullTowardPlayer ? 0.36 : 0.44;
        for (const e of this.enemies) {
          if (Math.hypot(e.x - z.x, e.y - z.y) <= z.radius + e.radius) {
            this.damageEnemy(e, z.damage, z.color);
            if (z.slow) e.slowTimer = Math.max(e.slowTimer, 1.5);
          }
        }
      }
      alive.push(z);
    }
    this.groundZones = alive;
  }

  private updateWeapons(dt: number) {
    for (const w of this.weapons) {
      const def = WEAPONS[w.id];
      if (!def) continue;
      if (def.pattern === 'orbital' && !def.isSuper) {
        w.cooldownTimer = 0;
        w.maxCooldown = def.baseCooldown;
        continue;
      }
      w.cooldownTimer -= dt;
      if (w.cooldownTimer <= 0) {
        // Modest steady cooldown improvement per level + Thunder(2) / Devil Pact cooldown bonuses
        const cdScale = Math.max(0.62, 1 - (w.level - 1) * 0.04);
        const cdMult = this.getCooldownMult();
        const minCd = def.isSuper ? 0.55 : 0.4;
        const cd = Math.max(minCd, def.baseCooldown * cdScale * cdMult);
        this.fireWeapon(w);
        w.maxCooldown = cd;
        w.cooldownTimer = cd;

        // ⚡ Thunder(4) Set Bonus: every 4 weapon casts, call down Chain Lightning on 2 nearby enemies!
        if (this.getElementTier('thunder') >= 4) {
          this.thunderAttackCounter += 1;
          if (this.thunderAttackCounter >= 4) {
            this.thunderAttackCounter = 0;
            const targets = this.enemies
              .filter((e) => e.hp > 0 && Math.hypot(e.x - this.playerX, e.y - this.playerY) <= 560)
              .slice(0, 2);
            const boltDmg = Math.round((42 + this.level * 6) * this.getAttackMult());
            for (const t of targets) {
              this.damageEnemy(t, boltDmg, '#facc15', { heavy: true });
              this.shockwaves.push({
                x: t.x,
                y: t.y,
                radius: 8,
                maxRadius: 85 * this.getAreaMult(),
                color: '#facc15',
                life: 0.3,
                maxLife: 0.3,
              });
              this.spawnBurst(t.x, t.y, '#38bdf8', 8);
            }
          }
        }
      }
    }
  }

  private fireWeapon(w: WeaponInstance) {
    const def = WEAPONS[w.id];
    if (!def) return;
    const lvMult = 1 + (w.level - 1) * 0.14;
    const poisonMult =
      this.getElementTier('poison') >= 2 && (def.pattern === 'poison_zone' || def.elements.includes('poison'))
        ? 1.25
        : 1;
    const dmg = Math.round(def.baseDamage * lvMult * this.getAttackMult() * poisonMult);
    const rangeMult = this.getAreaMult();
    const target = this.findNearestEnemy(this.playerX, this.playerY, (def.range + 220 + w.level * 22) * rangeMult);
    const baseAngle = target
      ? Math.atan2(target.y - this.playerY, target.x - this.playerX)
      : this.playerFacingRight
      ? 0
      : Math.PI;
    const slowDur = def.slow || this.getElementTier('ice') >= 2 ? 2.4 : undefined;

    switch (def.pattern) {
      case 'whip': {
        // 鞭子 (Whip): Horizontal strike in facing direction shifted slightly UPWARD, strong path-clearing knockback,
        // with crisp staggered multi-lash combos as it levels up!
        const faceDir = this.playerFacingRight ? 1 : -1;
        const slashW = ((def.isSuper ? 210 : 158) + w.level * 24) * rangeMult;
        const slashH = ((def.isSuper ? 54 : 42) + w.level * 5) * rangeMult;
        const lashPlan: { dir: number; yOff: number; delay: number; dmgScale: number }[] = [
          { dir: faceDir, yOff: -14, delay: 0, dmgScale: 1.0 },
        ];
        if (w.level >= 2 || def.isSuper) {
          lashPlan.push({ dir: -faceDir, yOff: -26, delay: 0.1, dmgScale: 1.0 });
        }
        if (w.level >= 5 || def.isSuper) {
          lashPlan.push({ dir: faceDir, yOff: -42, delay: 0.2, dmgScale: 1.05 });
        }
        if (w.level >= 8 || def.isSuper) {
          lashPlan.push({ dir: -faceDir, yOff: -54, delay: 0.3, dmgScale: 1.1 });
        }
        for (const lash of lashPlan) {
          const spawnLash = () => {
            soundEngine.playWhip();
            this.projectiles.push({
              x: this.playerX + lash.dir * (slashW * 0.56),
              y: this.playerY + lash.yOff,
              vx: lash.dir * 85,
              vy: -14,
              radius: slashH * 0.68,
              width: slashW,
              height: slashH,
              damage: Math.round(dmg * lash.dmgScale),
              color: def.color,
              accentColor: def.accentColor,
              life: 0.24,
              maxLife: 0.24,
              pierce: 99,
              hitIds: new Set(),
              kind: 'whip',
              knockback: 380,
              heavyHit: true,
              slowDuration: slowDur,
            });
          };
          if (lash.delay <= 0) spawnLash();
          else this.delayedVolleys.push({ timer: lash.delay, fn: spawnLash });
        }
        break;
      }
      case 'magic_wand': {
        // 魔杖 (Magic Wand): Rapid staggered arcane bolts strictly auto-locking onto the NEAREST enemy,
        // gaining extra pierce & bolts as you level up for rock-solid single/frontline control!
        const boltCount = (def.isSuper ? 3 : 1) + Math.floor((w.level + 1) / 2);
        const pierceCount = 1 + Math.floor(w.level / 2) + (def.isSuper ? 2 : 0);
        for (let i = 0; i < boltCount; i++) {
          const shootBolt = () => {
            soundEngine.playWand();
            const nearest = this.findNearestEnemy(this.playerX, this.playerY, (def.range + 280) * rangeMult);
            const ang = nearest
              ? Math.atan2(nearest.y - this.playerY, nearest.x - this.playerX)
              : this.playerMoveAngle;
            this.projectiles.push({
              x: this.playerX + Math.cos(ang) * 14,
              y: this.playerY + Math.sin(ang) * 14,
              vx: Math.cos(ang) * 610,
              vy: Math.sin(ang) * 610,
              radius: def.isSuper ? 12 : 9,
              damage: dmg,
              color: def.color,
              accentColor: def.accentColor,
              life: 1.15,
              maxLife: 1.15,
              pierce: pierceCount,
              hitIds: new Set(),
              kind: 'wand_bolt',
              knockback: 210,
              slowDuration: slowDur,
            });
          };
          if (i === 0) shootBolt();
          else this.delayedVolleys.push({ timer: i * 0.085, fn: shootBolt });
        }
        break;
      }
      case 'knife_line': {
        // 飛刀 (Knife): Rapid-fire razor stream directly along the player's current MOVEMENT direction!
        // High single-target burst damage — rewards skilled positioning & strafing into packs!
        const knifeCount = (def.isSuper ? 4 : 2) + Math.floor(w.level * 0.85);
        const knifeDmg = Math.round(dmg * 1.32);
        const pierceCount = 1 + Math.floor(w.level / 3) + (def.isSuper ? 2 : 0);
        for (let i = 0; i < knifeCount; i++) {
          const throwKnife = () => {
            soundEngine.playKnife();
            const ang = this.playerMoveAngle;
            const perpX = -Math.sin(ang);
            const perpY = Math.cos(ang);
            const laneOffset = ((i % 3) - 1) * 8;
            this.projectiles.push({
              x: this.playerX + Math.cos(ang) * 16 + perpX * laneOffset,
              y: this.playerY + Math.sin(ang) * 16 + perpY * laneOffset,
              vx: Math.cos(ang) * 760,
              vy: Math.sin(ang) * 760,
              radius: def.isSuper ? 10 : 8,
              damage: knifeDmg,
              color: def.color,
              accentColor: def.accentColor,
              life: 0.85,
              maxLife: 0.85,
              pierce: pierceCount,
              hitIds: new Set(),
              kind: 'knife',
              knockback: 185,
              slowDuration: slowDur,
            });
          };
          if (i === 0) throwKnife();
          else this.delayedVolleys.push({ timer: i * 0.055, fn: throwKnife });
        }
        break;
      }
      case 'axe_arc': {
        // 斧頭 (Axe): Thrown HIGH UPWARD then crashing down in a heavy parabolic arc with high pierce!
        const axeCount = (def.isSuper ? 3 : 1) + Math.floor((w.level + 1) / 2);
        const pierceCount = 4 + w.level + (def.isSuper ? 4 : 0);
        const faceDir = this.playerFacingRight ? 1 : -1;
        for (let i = 0; i < axeCount; i++) {
          const tossAxe = () => {
            soundEngine.playAxeThrow();
            const spreadIdx = i - (axeCount - 1) / 2;
            const vx = spreadIdx * 82 + faceDir * 68 + (Math.random() - 0.5) * 45;
            const vy = -585 - Math.random() * 75;
            this.projectiles.push({
              x: this.playerX,
              y: this.playerY - 14,
              vx,
              vy,
              gravity: 960,
              radius: (def.isSuper ? 21 : 17) * Math.min(1.4, rangeMult),
              damage: Math.round(dmg * 1.18),
              color: def.color,
              accentColor: def.accentColor,
              life: 1.65,
              maxLife: 1.65,
              pierce: pierceCount,
              hitIds: new Set(),
              kind: 'axe',
              angle: 0,
              spinSpeed: faceDir * 16.5,
              knockback: 260,
              heavyHit: true,
              slowDuration: slowDur,
            });
          };
          if (i === 0) tossAxe();
          else this.delayedVolleys.push({ timer: i * 0.095, fn: tossAxe });
        }
        break;
      }
      case 'cross_boomerang': {
        // 十字架 (Cross): Thrown toward nearest enemy, decelerates smoothly to apex, REVERSES direction
        // (resetting hitIds so enemies get shredded TWICE!), and keeps flying infinitely past the player!
        const crossCount = (def.isSuper ? 2 : 1) + Math.floor(w.level / 2);
        for (let i = 0; i < crossCount; i++) {
          const throwCross = () => {
            soundEngine.playCross();
            const nearest = this.findNearestEnemy(this.playerX, this.playerY, (def.range + 260) * rangeMult);
            const spread = (i - (crossCount - 1) / 2) * 0.24;
            const ang = (nearest ? Math.atan2(nearest.y - this.playerY, nearest.x - this.playerX) : this.playerMoveAngle) + spread;
            const speed = 570;
            const ivx = Math.cos(ang) * speed;
            const ivy = Math.sin(ang) * speed;
            const revAccel = 1040;
            this.projectiles.push({
              x: this.playerX,
              y: this.playerY,
              vx: ivx,
              vy: ivy,
              boomerangAx: -Math.cos(ang) * revAccel,
              boomerangAy: -Math.sin(ang) * revAccel,
              boomerangInitVx: ivx,
              boomerangInitVy: ivy,
              boomerangReversed: false,
              radius: (def.isSuper ? 20 : 15) * Math.min(1.4, rangeMult),
              damage: dmg,
              color: def.color,
              accentColor: def.accentColor,
              life: 2.35,
              maxLife: 2.35,
              pierce: 99,
              hitIds: new Set(),
              kind: 'cross',
              angle: ang,
              spinSpeed: 15,
              knockback: 220,
              heavyHit: true,
              slowDuration: slowDur,
            });
          };
          if (i === 0) throwCross();
          else this.delayedVolleys.push({ timer: i * 0.12, fn: throwCross });
        }
        break;
      }
      case 'song_of_mana':
      case 'mannajja': {
        // 魔力之歌 (Song of Mana) & 曼納加 (Mannajja): wide horizontal sonic wave bands sweeping LEFT & RIGHT with piercing + knockback!
        const isMannajja = def.pattern === 'mannajja';
        const waveW = (isMannajja ? 235 : 160) * rangeMult + w.level * (isMannajja ? 16 : 12);
        const waveH = (isMannajja ? 84 : 52) * rangeMult + w.level * (isMannajja ? 6 : 4);
        const speed = isMannajja ? 410 : 350;
        const life = isMannajja ? 0.68 : 0.56;
        const waveCount = isMannajja ? 2 : w.level >= 6 ? 2 : 1;

        for (let pulse = 0; pulse < waveCount; pulse++) {
          const spawnPair = () => {
            soundEngine.playManaWave(isMannajja);
            for (const dir of [-1, 1]) {
              this.projectiles.push({
                x: this.playerX + dir * (waveW * 0.32),
                y: this.playerY,
                vx: dir * speed,
                vy: 0,
                radius: waveH * 0.5,
                width: waveW,
                height: waveH,
                damage: dmg,
                color: def.color,
                accentColor: def.accentColor,
                life,
                maxLife: life,
                pierce: 99,
                hitIds: new Set(),
                kind: 'mana_wave',
                knockback: isMannajja ? 330 : 265,
                heavyHit: isMannajja,
                slowDuration: isMannajja ? 2.6 : slowDur,
              });
            }
          };
          if (pulse === 0) spawnPair();
          else this.delayedVolleys.push({ timer: pulse * 0.17, fn: spawnPair });
        }
        break;
      }
      case 'dual_pistol_a':
      case 'dual_pistol_b': {
        // 雙槍 (紅槍／藍槍): Red Pistol fires NE/SW diagonal streams; Blue Pistol fires NW/SE diagonal streams!
        const isBlue = def.pattern === 'dual_pistol_b';
        const baseAngles = isBlue
          ? [(-3 * Math.PI) / 4, Math.PI / 4] // 西北 + 東南
          : [-Math.PI / 4, (3 * Math.PI) / 4]; // 東北 + 西南
        const bursts = 2 + Math.floor(w.level / 2);
        const speed = 640 + w.level * 18;
        const pierce = 2 + Math.floor(w.level / 3);
        const angles =
          w.level >= 4
            ? [...baseAngles, baseAngles[0] + (isBlue ? -0.18 : 0.18), baseAngles[1] + (isBlue ? -0.18 : 0.18)]
            : baseAngles;

        for (let b = 0; b < bursts; b++) {
          const fireBurst = () => {
            soundEngine.playPistolShot(isBlue);
            for (const ang of angles) {
              const jitter = (Math.random() - 0.5) * 0.06;
              const a = ang + jitter;
              this.projectiles.push({
                x: this.playerX + Math.cos(a) * 14,
                y: this.playerY + Math.sin(a) * 14,
                vx: Math.cos(a) * speed,
                vy: Math.sin(a) * speed,
                radius: 7.5 + Math.min(3, w.level * 0.3),
                damage: Math.round(dmg * 1.1),
                color: def.color,
                accentColor: def.accentColor,
                life: 0.95,
                maxLife: 0.95,
                pierce,
                hitIds: new Set(),
                kind: 'pistol_bolt',
                knockback: 135,
                slowDuration: slowDur,
              });
            }
          };
          if (b === 0) fireBurst();
          else this.delayedVolleys.push({ timer: b * 0.08, fn: fireBurst });
        }
        break;
      }
      case 'phieraggi': {
        // 菲拉吉 (Phieraggi): Rotating multi-beam high-power crimson-cyan laser rays sweeping around the player!
        const beams = 4 + Math.min(2, Math.floor(w.level / 3));
        const len = (def.range + 90 + w.level * 32) * rangeMult;
        const pulses = 3;
        for (let p = 0; p < pulses; p++) {
          const sweepPulse = () => {
            soundEngine.playPhieraggiBeam();
            this.phieraggiAngle += 0.24;
            for (let i = 0; i < beams; i++) {
              const ang = this.phieraggiAngle + (Math.PI * 2 * i) / beams;
              const endX = this.playerX + Math.cos(ang) * len;
              const endY = this.playerY + Math.sin(ang) * len;
              const col = i % 2 === 0 ? def.color : def.accentColor;
              this.fireLaserLine(
                this.playerX,
                this.playerY,
                endX,
                endY,
                Math.round(dmg * 0.72),
                col,
                '#ffffff',
                20,
                slowDur
              );
            }
          };
          if (p === 0) sweepPulse();
          else this.delayedVolleys.push({ timer: p * 0.16, fn: sweepPulse });
        }
        break;
      }
      case 'twin_doves':
      case 'vandalier': {
        // 黑白鴿子 (Twin Doves) & 破壞者 (Vandalier): Opposing CW & CCW winged streams sweeping the battlefield!
        const isVandalier = def.pattern === 'vandalier';
        const shotsPerWing = (isVandalier ? 4 : 2) + Math.floor((w.level + 1) / 2);
        const speed = isVandalier ? 460 : 410;
        const startAng = this.doveSweepAngle;
        this.doveSweepAngle += isVandalier ? 0.95 : 0.72;

        for (let s = 0; s < shotsPerWing; s++) {
          const fireWingShot = () => {
            soundEngine.playDoveWing();
            const step = s * (isVandalier ? 0.34 : 0.28);
            const whiteAng = startAng + step;
            const blackAng = -startAng + Math.PI - step;
            const pairList: [number, string, string][] = [
              [whiteAng, '#f8fafc', '#fef08a'],
              [blackAng, '#a855f7', '#f5d0fe'],
            ];
            if (isVandalier) {
              pairList.push([whiteAng + Math.PI, '#38bdf8', '#e0f2fe']);
              pairList.push([blackAng + Math.PI, '#f43f5e', '#fecdd3']);
            }
            for (const [ang, col, acc] of pairList) {
              this.projectiles.push({
                x: this.playerX + Math.cos(ang) * 18,
                y: this.playerY + Math.sin(ang) * 18,
                vx: Math.cos(ang) * speed,
                vy: Math.sin(ang) * speed,
                radius: isVandalier ? 10 : 8,
                damage: dmg,
                color: col,
                accentColor: acc,
                life: isVandalier ? 1.35 : 1.15,
                maxLife: isVandalier ? 1.35 : 1.15,
                pierce: isVandalier ? 4 : 2,
                hitIds: new Set(),
                kind: 'dove_shot',
                explodeRadius: isVandalier ? 62 * rangeMult : undefined,
                knockback: 140,
                slowDuration: slowDur,
              });
            }
          };
          if (s === 0) fireWingShot();
          else this.delayedVolleys.push({ timer: s * 0.085, fn: fireWingShot });
        }
        break;
      }
      case 'santa_water':
      case 'la_borra': {
        // 聖水 (Santa Water) & 拉博拉 (La Borra): Tosses flasks to random on-screen spots; La Borra pools grow & converge toward the player!
        const isLaBorra = def.pattern === 'la_borra';
        const flasks = (isLaBorra ? 3 : 2) + Math.floor(w.level / 2);
        const zoneRad = (isLaBorra ? 92 : 68) * rangeMult + w.level * (isLaBorra ? 11 : 9);
        const zoneDur = (isLaBorra ? 5.2 : 4.2) * (this.getElementTier('poison') >= 2 ? 1.35 : 1);
        const halfW = Math.min(340, this.canvas.width * 0.4);
        const halfH = Math.min(240, this.canvas.height * 0.38);

        for (let i = 0; i < flasks; i++) {
          const tossFlask = () => {
            soundEngine.playShoot();
            const tx = this.playerX + (Math.random() * 2 - 1) * halfW;
            const ty = this.playerY + (Math.random() * 2 - 1) * halfH;
            const flightTime = 0.42;
            this.projectiles.push({
              x: this.playerX,
              y: this.playerY - 14,
              vx: (tx - this.playerX) / flightTime,
              vy: (ty - (this.playerY - 14)) / flightTime - 190,
              gravity: 900,
              radius: isLaBorra ? 13 : 11,
              damage: Math.round(dmg * (isLaBorra ? 0.62 : 0.48)),
              color: def.color,
              accentColor: def.accentColor,
              life: flightTime,
              maxLife: flightTime,
              pierce: 99,
              hitIds: new Set(),
              kind: 'holy_flask',
              angle: 0,
              spinSpeed: 12,
              targetX: tx,
              targetY: ty,
              explodeRadius: zoneRad,
              leaveZone: {
                radius: zoneRad,
                duration: zoneDur,
                color: def.color,
                slow: def.slow || isLaBorra,
                pullTowardPlayer: isLaBorra,
                pullSpeed: isLaBorra ? 78 : undefined,
                growRate: isLaBorra ? 13 : 4,
              },
            });
          };
          if (i === 0) tossFlask();
          else this.delayedVolleys.push({ timer: i * 0.1, fn: tossFlask });
        }
        break;
      }
      case 'runetracer':
      case 'no_future': {
        // 符文追蹤器 (Runetracer) & 沒有未來 (No Future): Random-angle piercing bolts bouncing off screen edges AND map obstacles!
        // No Future triggers explosive AoE blasts on bounce and collision!
        const isNoFuture = def.pattern === 'no_future';
        const count = (isNoFuture ? 3 : 2) + Math.floor((w.level + 1) / 2);
        const speed = (isNoFuture ? 560 : 490) + w.level * 22;
        const duration = (isNoFuture ? 4.2 : 3.2) + w.level * 0.42;

        for (let i = 0; i < count; i++) {
          const launchRune = () => {
            soundEngine.playRunetracer();
            const ang = Math.random() * Math.PI * 2;
            this.projectiles.push({
              x: this.playerX,
              y: this.playerY,
              vx: Math.cos(ang) * speed,
              vy: Math.sin(ang) * speed,
              radius: (isNoFuture ? 13 : 10) * Math.min(1.4, rangeMult),
              damage: dmg,
              color: def.color,
              accentColor: def.accentColor,
              life: duration,
              maxLife: duration,
              pierce: 99,
              hitIds: new Set(),
              kind: 'runetracer',
              bounceScreen: true,
              bounceObstacles: true,
              explodeOnBounce: isNoFuture,
              explodeOnHit: isNoFuture,
              explodeRadius: isNoFuture ? (86 + w.level * 8) * rangeMult : undefined,
              knockback: 185,
              heavyHit: isNoFuture,
              slowDuration: slowDur,
            });
          };
          if (i === 0) launchRune();
          else this.delayedVolleys.push({ timer: i * 0.09, fn: launchRune });
        }
        break;
      }
      case 'thunder_loop': {
        // 雷環 (Thunder Loop): Random sky lightning strikes on enemies that IMMEDIATELY strike a SECOND time with an expanding electric ring!
        const strikes = 4 + w.level;
        const inView = this.enemies.filter(
          (e) =>
            Math.abs(e.x - this.playerX) < this.canvas.width * 0.52 &&
            Math.abs(e.y - this.playerY) < this.canvas.height * 0.52
        );
        const coords: { x: number; y: number }[] = [];
        soundEngine.playLightning();
        const rad1 = (78 + w.level * 9) * rangeMult;
        for (let i = 0; i < strikes; i++) {
          const chosen = inView.length > 0 ? inView[Math.floor(Math.random() * inView.length)] : null;
          const tx = chosen ? chosen.x : this.playerX + (Math.random() - 0.5) * 440;
          const ty = chosen ? chosen.y : this.playerY + (Math.random() - 0.5) * 340;
          coords.push({ x: tx, y: ty });
          this.fireSkyLightning(tx, ty, dmg, def.color, def.accentColor, rad1);
        }
        // Second consecutive strike (Thunder Loop double-strike!)
        this.delayedVolleys.push({
          timer: 0.19,
          fn: () => {
            soundEngine.playLightning();
            const rad2 = rad1 * 1.25;
            for (const c of coords) {
              this.fireSkyLightning(c.x, c.y, Math.round(dmg * 0.9), def.accentColor, '#ffffff', rad2);
              this.shockwaves.push({
                x: c.x,
                y: c.y,
                radius: 10,
                maxRadius: rad2,
                color: def.color,
                life: 0.28,
                maxLife: 0.28,
              });
            }
          },
        });
        break;
      }
      case 'fire_zone': {
        soundEngine.playFireball();
        const count = (def.isSuper ? 2 : 1) + Math.floor((w.level - 1) / 2);
        for (let i = 0; i < count; i++) {
          const spread = (i - (count - 1) / 2) * 0.28;
          const ang = baseAngle + spread;
          this.projectiles.push({
            x: this.playerX,
            y: this.playerY,
            vx: Math.cos(ang) * 355,
            vy: Math.sin(ang) * 355,
            radius: 11 + w.level,
            damage: dmg,
            color: def.color,
            accentColor: def.accentColor,
            life: 1.2,
            maxLife: 1.2,
            pierce: 1,
            hitIds: new Set(),
            kind: 'fireball',
            explodeRadius: (def.isSuper ? 90 : 68) + w.level * 10,
            leaveZone: { radius: (def.isSuper ? 85 : 66) + w.level * 10, duration: 3.3, color: def.color, slow: def.slow },
          });
        }
        break;
      }
      case 'fan_arrow': {
        soundEngine.playArrow();
        const count = (def.isSuper ? 4 : 2) + w.level;
        for (let i = 0; i < count; i++) {
          const spread = (i - (count - 1) / 2) * 0.13;
          const ang = baseAngle + spread;
          this.projectiles.push({
            x: this.playerX,
            y: this.playerY,
            vx: Math.cos(ang) * 560,
            vy: Math.sin(ang) * 560,
            radius: 7,
            damage: dmg,
            color: def.color,
            accentColor: def.accentColor,
            life: 1.0,
            maxLife: 1.0,
            pierce: 2 + Math.floor(w.level / 2),
            hitIds: new Set(),
            kind: 'arrow',
            slowDuration: slowDur,
          });
        }
        break;
      }
      case 'lightning': {
        soundEngine.playLightning();
        const strikes = (def.isSuper ? 4 : 2) + w.level;
        const inView = this.enemies.filter(
          (e) =>
            Math.abs(e.x - this.playerX) < this.canvas.width * 0.52 &&
            Math.abs(e.y - this.playerY) < this.canvas.height * 0.52
        );
        for (let i = 0; i < strikes; i++) {
          const chosen = inView.length > 0 ? inView[Math.floor(Math.random() * inView.length)] : null;
          const tx = chosen ? chosen.x : this.playerX + (Math.random() - 0.5) * 420;
          const ty = chosen ? chosen.y : this.playerY + (Math.random() - 0.5) * 320;
          this.fireSkyLightning(tx, ty, dmg, def.color, def.accentColor, (def.isSuper ? 85 : 65) + w.level * 10);
        }
        break;
      }
      case 'gravity_arc': {
        soundEngine.playShoot();
        const count = (def.isSuper ? 2 : 1) + Math.floor((w.level + 1) / 2);
        for (let i = 0; i < count; i++) {
          const vx = (Math.random() - 0.5) * 300 + (this.playerFacingRight ? 75 : -75);
          const vy = -440 - Math.random() * 120;
          this.projectiles.push({
            x: this.playerX,
            y: this.playerY - 10,
            vx,
            vy,
            gravity: 780,
            radius: 14,
            damage: dmg,
            color: def.color,
            accentColor: def.accentColor,
            life: 1.25,
            maxLife: 1.25,
            pierce: 5,
            hitIds: new Set(),
            kind: 'tnt',
            explodeRadius: (def.isSuper ? 130 : 108) + w.level * 14,
          });
        }
        break;
      }
      case 'orbital': {
        // Super orbital weapons also launch homing missiles!
        soundEngine.playShoot();
        const count = 2 + Math.floor(w.level / 2);
        for (let i = 0; i < count; i++) {
          const ang = baseAngle + (i - (count - 1) / 2) * 0.6;
          this.projectiles.push({
            x: this.playerX,
            y: this.playerY,
            vx: Math.cos(ang) * 350,
            vy: Math.sin(ang) * 350,
            radius: 13,
            damage: dmg,
            color: def.color,
            accentColor: def.accentColor,
            life: 2.3,
            maxLife: 2.3,
            pierce: 1,
            hitIds: new Set(),
            kind: 'missile',
            homing: true,
            explodeRadius: 130 + w.level * 14,
          });
        }
        break;
      }
      case 'aura_anvil': {
        const count = (def.isSuper ? 2 : 1) + Math.floor(w.level / 2);
        for (let i = 0; i < count; i++) {
          const e = this.enemies.length > 0 ? this.enemies[Math.floor(Math.random() * this.enemies.length)] : null;
          const tx = e ? e.x : this.playerX + (Math.random() - 0.5) * 280;
          const ty = e ? e.y : this.playerY + (Math.random() - 0.5) * 280;
          this.projectiles.push({
            x: tx,
            y: ty - 230,
            vx: 0,
            vy: 660,
            radius: 22,
            damage: dmg,
            color: def.color,
            accentColor: def.accentColor,
            life: 0.35,
            maxLife: 0.35,
            pierce: 99,
            hitIds: new Set(),
            kind: 'anvil',
            targetX: tx,
            targetY: ty,
            explodeRadius: (def.isSuper ? 115 : 90) + w.level * 12,
          });
        }
        break;
      }
      case 'bounce': {
        soundEngine.playShoot();
        const count = (def.isSuper ? 2 : 1) + Math.floor((w.level + 1) / 2);
        for (let i = 0; i < count; i++) {
          const ang = baseAngle + (i - (count - 1) / 2) * 0.55;
          this.projectiles.push({
            x: this.playerX,
            y: this.playerY,
            vx: Math.cos(ang) * 470,
            vy: Math.sin(ang) * 470,
            radius: def.isSuper ? 16 : 13,
            damage: dmg,
            color: def.color,
            accentColor: def.accentColor,
            life: (def.isSuper ? 3.2 : 2.5) + w.level * 0.35,
            maxLife: (def.isSuper ? 3.2 : 2.5) + w.level * 0.35,
            pierce: 99,
            hitIds: new Set(),
            kind: 'boomerang',
            bounceScreen: true,
            slowDuration: slowDur,
          });
        }
        break;
      }
      case 'trident': {
        soundEngine.playSword();
        const count = (def.isSuper ? 4 : 2) + Math.floor(w.level / 2);
        for (let i = 0; i < count; i++) {
          const spread = (i - (count - 1) / 2) * 0.22;
          const ang = baseAngle + spread;
          this.projectiles.push({
            x: this.playerX,
            y: this.playerY,
            vx: Math.cos(ang) * 620,
            vy: Math.sin(ang) * 620,
            radius: 10,
            damage: dmg,
            color: def.color,
            accentColor: def.accentColor,
            life: 0.9,
            maxLife: 0.9,
            pierce: 6 + w.level,
            hitIds: new Set(),
            kind: 'arrow',
            knockback: 26,
            slowDuration: slowDur,
          });
        }
        break;
      }
      case 'scythe_ring': {
        soundEngine.playSword();
        const count = (def.isSuper ? 5 : 3) + w.level;
        const rot = this.elapsedSeconds * 2;
        for (let i = 0; i < count; i++) {
          const ang = rot + (Math.PI * 2 * i) / count;
          this.projectiles.push({
            x: this.playerX,
            y: this.playerY,
            vx: Math.cos(ang) * 320,
            vy: Math.sin(ang) * 320,
            radius: def.isSuper ? 17 : 13,
            damage: dmg,
            color: def.color,
            accentColor: def.accentColor,
            life: 1.35,
            maxLife: 1.35,
            pierce: 99,
            hitIds: new Set(),
            kind: 'scythe',
            angle: ang,
            spinSpeed: 14,
          });
        }
        break;
      }
      case 'turret_burst': {
        soundEngine.playShoot();
        const count = (def.isSuper ? 3 : 2) + Math.floor(w.level / 2);
        for (let i = 0; i < count; i++) {
          const jitter = (Math.random() - 0.5) * 0.14;
          const ang = baseAngle + jitter;
          this.projectiles.push({
            x: this.playerX,
            y: this.playerY,
            vx: Math.cos(ang) * 640,
            vy: Math.sin(ang) * 640,
            radius: 7,
            damage: dmg,
            color: def.color,
            accentColor: def.accentColor,
            life: 0.9,
            maxLife: 0.9,
            pierce: def.isSuper ? 4 : 2,
            hitIds: new Set(),
            kind: 'arrow',
            slowDuration: slowDur,
          });
        }
        break;
      }
      case 'poison_zone': {
        soundEngine.playShoot();
        const count = (def.isSuper ? 3 : 2) + Math.floor(w.level / 2);
        for (let i = 0; i < count; i++) {
          const ang = Math.random() * Math.PI * 2;
          const dist = 110 + Math.random() * 190;
          const tx = this.playerX + Math.cos(ang) * dist;
          const ty = this.playerY + Math.sin(ang) * dist;
          this.groundZones.push({
            x: tx,
            y: ty,
            radius: (def.isSuper ? 95 : 70) + w.level * 10,
            damage: Math.round(dmg * 0.45),
            color: def.color,
            life: 4.0,
            maxLife: 4.0,
            tickTimer: 0.1,
            slow: true,
          });
          this.spawnBurst(tx, ty, def.accentColor, 8);
        }
        break;
      }
      case 'split_bounce': {
        soundEngine.playShoot();
        const count = (def.isSuper ? 3 : 2) + Math.floor((w.level - 1) / 2);
        for (let i = 0; i < count; i++) {
          const ang = baseAngle + (i - (count - 1) / 2) * 0.35;
          this.projectiles.push({
            x: this.playerX,
            y: this.playerY,
            vx: Math.cos(ang) * 390,
            vy: Math.sin(ang) * 390,
            radius: def.isSuper ? 14 : 11,
            damage: dmg,
            color: def.color,
            accentColor: def.accentColor,
            life: 1.8,
            maxLife: 1.8,
            pierce: 3,
            hitIds: new Set(),
            kind: 'slime_ball',
            splitOnHit: true,
            bounceScreen: true,
            slowDuration: slowDur,
          });
        }
        break;
      }
      case 'homing_burst': {
        soundEngine.playShoot();
        const count = (def.isSuper ? 4 : 3) + w.level;
        for (let i = 0; i < count; i++) {
          const ang = (Math.PI * 2 * i) / count + this.elapsedSeconds;
          this.projectiles.push({
            x: this.playerX,
            y: this.playerY,
            vx: Math.cos(ang) * 360,
            vy: Math.sin(ang) * 360,
            radius: 8,
            damage: dmg,
            color: def.color,
            accentColor: def.accentColor,
            life: 2.0,
            maxLife: 2.0,
            pierce: def.isSuper ? 2 : 1,
            hitIds: new Set(),
            kind: 'missile',
            homing: true,
            slowDuration: slowDur,
          });
        }
        break;
      }
      case 'spiral_storm': {
        soundEngine.playShoot();
        const count = 6 + w.level * 2;
        const rot = this.elapsedSeconds * 2.8;
        for (let i = 0; i < count; i++) {
          const ang = rot + (Math.PI * 2 * i) / count;
          const isAlt = i % 2 === 0;
          this.projectiles.push({
            x: this.playerX,
            y: this.playerY,
            vx: Math.cos(ang) * 430,
            vy: Math.sin(ang) * 430,
            radius: 10,
            damage: dmg,
            color: isAlt ? def.color : def.accentColor,
            accentColor: '#ffffff',
            life: 1.35,
            maxLife: 1.35,
            pierce: isAlt ? 2 : 5,
            hitIds: new Set(),
            kind: isAlt ? 'fireball' : 'arrow',
            explodeRadius: isAlt ? 72 : undefined,
            slowDuration: slowDur,
            leaveZone: isAlt ? { radius: 70, duration: 2.8, color: def.color, slow: def.slow } : undefined,
          });
        }
        break;
      }
      case 'laser_spin': {
        soundEngine.playShoot();
        const beams = 4 + w.level;
        const len = def.range + w.level * 40;
        const spin = this.elapsedSeconds * 1.4;
        for (let i = 0; i < beams; i++) {
          const ang = spin + (Math.PI * 2 * i) / beams;
          const endX = this.playerX + Math.cos(ang) * len;
          const endY = this.playerY + Math.sin(ang) * len;
          this.fireLaserLine(this.playerX, this.playerY, endX, endY, dmg, def.color, def.accentColor, 18, slowDur);
        }
        break;
      }
      case 'meteor_rain': {
        const count = 3 + w.level;
        for (let i = 0; i < count; i++) {
          const e = this.enemies.length > 0 ? this.enemies[Math.floor(Math.random() * this.enemies.length)] : null;
          const tx = e ? e.x + (Math.random() - 0.5) * 60 : this.playerX + (Math.random() - 0.5) * 400;
          const ty = e ? e.y + (Math.random() - 0.5) * 60 : this.playerY + (Math.random() - 0.5) * 400;
          this.projectiles.push({
            x: tx + 110,
            y: ty - 260,
            vx: -260,
            vy: 620,
            radius: 20,
            damage: dmg,
            color: def.color,
            accentColor: def.accentColor,
            life: 0.42,
            maxLife: 0.42,
            pierce: 99,
            hitIds: new Set(),
            kind: 'meteor',
            targetX: tx,
            targetY: ty,
            explodeRadius: 120 + w.level * 14,
            leaveZone: { radius: 88, duration: 3.4, color: def.color },
          });
        }
        break;
      }
      case 'nova_cross': {
        soundEngine.playSword();
        this.projectiles.push({
          x: this.playerX,
          y: this.playerY,
          vx: 0,
          vy: 0,
          radius: 135 + w.level * 16,
          damage: dmg,
          color: def.color,
          accentColor: def.accentColor,
          life: 0.25,
          maxLife: 0.25,
          pierce: 99,
          hitIds: new Set(),
          kind: 'slash',
          angle: baseAngle,
          knockback: 45,
        });
        for (let i = 0; i < 3 + w.level; i++) {
          const ang = Math.random() * Math.PI * 2;
          const dist = 100 + Math.random() * 240;
          this.fireSkyLightning(
            this.playerX + Math.cos(ang) * dist,
            this.playerY + Math.sin(ang) * dist,
            Math.round(dmg * 0.85),
            def.color,
            def.accentColor,
            80
          );
        }
        break;
      }
    }
  }

  private fireSkyLightning(x: number, y: number, damage: number, color: string, accentColor: string, radius: number) {
    const stormMult = this.activeWeather?.season === 'summer' ? 1.4 : 1;
    const finalDmg = Math.round(damage * stormMult);
    this.projectiles.push({
      x,
      y: y - 340,
      vx: 0,
      vy: 0,
      radius: 14,
      damage: 0,
      color,
      accentColor,
      life: 0.22,
      maxLife: 0.22,
      pierce: 99,
      hitIds: new Set(),
      kind: 'lightning',
      endX: x,
      endY: y,
    });
    this.shockwaves.push({
      x,
      y,
      radius: 8,
      maxRadius: radius,
      color,
      life: 0.26,
      maxLife: 0.26,
    });
    this.spawnBurst(x, y, accentColor, 10);
    for (const e of this.enemies) {
      if (Math.hypot(e.x - x, e.y - y) <= radius + e.radius) {
        this.damageEnemy(e, finalDmg, color);
      }
    }
    this.checkElementalTerrainReaction(x, y, 'thunder', finalDmg);
  }

  private fireLaserLine(
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    damage: number,
    color: string,
    accentColor: string,
    width: number,
    slowDuration?: number
  ) {
    this.projectiles.push({
      x: x1,
      y: y1,
      vx: 0,
      vy: 0,
      radius: width,
      damage: 0,
      color,
      accentColor,
      life: 0.22,
      maxLife: 0.22,
      pierce: 99,
      hitIds: new Set(),
      kind: 'laser',
      endX: x2,
      endY: y2,
    });

    const dx = x2 - x1;
    const dy = y2 - y1;
    const lenSq = dx * dx + dy * dy || 1;
    for (const e of this.enemies) {
      const t = Math.max(0, Math.min(1, ((e.x - x1) * dx + (e.y - y1) * dy) / lenSq));
      const px = x1 + t * dx;
      const py = y1 + t * dy;
      const dist = Math.hypot(e.x - px, e.y - py);
      if (dist <= e.radius + width * 0.65) {
        this.damageEnemy(e, damage, color);
        if (slowDuration) e.slowTimer = Math.max(e.slowTimer, slowDuration);
      }
    }
  }

  private updateProjectiles(dt: number) {
    const alive: PlayerProjectile[] = [];
    const spawned: PlayerProjectile[] = [];
    const halfW = this.canvas.width / 2 - 14;
    const halfH = this.canvas.height / 2 - 14;

    for (const p of this.projectiles) {
      p.life -= dt;

      if (p.kind === 'laser' || p.kind === 'lightning') {
        if (p.life > 0) alive.push(p);
        continue;
      }

      if (p.kind === 'anvil' || p.kind === 'meteor') {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        if (p.life <= 0) {
          const ex = p.targetX ?? p.x;
          const ey = p.targetY ?? p.y;
          this.triggerExplosion(ex, ey, p.explodeRadius ?? 90, p.damage, p.color);
          if (p.leaveZone) {
            this.groundZones.push({
              x: ex,
              y: ey,
              radius: p.leaveZone.radius,
              damage: Math.round(p.damage * 0.35),
              color: p.leaveZone.color,
              life: p.leaveZone.duration,
              maxLife: p.leaveZone.duration,
              tickTimer: 0.1,
              slow: p.leaveZone.slow,
            });
          }
          continue;
        }
        alive.push(p);
        continue;
      }

      if (p.kind === 'holy_flask') {
        if (p.gravity) p.vy += p.gravity * dt;
        if (p.spinSpeed && p.angle !== undefined) p.angle += p.spinSpeed * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        if (p.life <= 0) {
          const ex = p.targetX ?? p.x;
          const ey = p.targetY ?? p.y;
          soundEngine.playHolySplash();
          this.spawnBurst(ex, ey, p.accentColor, 10);
          this.shockwaves.push({
            x: ex,
            y: ey,
            radius: 10,
            maxRadius: (p.leaveZone?.radius ?? 75) * 0.9,
            color: p.color,
            life: 0.28,
            maxLife: 0.28,
          });
          if (p.leaveZone) {
            this.groundZones.push({
              x: ex,
              y: ey,
              radius: p.leaveZone.radius,
              damage: p.damage,
              color: p.leaveZone.color,
              life: p.leaveZone.duration,
              maxLife: p.leaveZone.duration,
              tickTimer: 0.06,
              slow: p.leaveZone.slow,
              pullTowardPlayer: p.leaveZone.pullTowardPlayer,
              pullSpeed: p.leaveZone.pullSpeed,
              growRate: p.leaveZone.growRate,
            });
          }
          continue;
        }
        alive.push(p);
        continue;
      }

      if (p.hitExplodeCd && p.hitExplodeCd > 0) {
        p.hitExplodeCd = Math.max(0, p.hitExplodeCd - dt);
      }

      if (p.gravity) {
        p.vy += p.gravity * dt;
      }
      if (p.boomerangAx !== undefined && p.boomerangAy !== undefined) {
        p.vx += p.boomerangAx * dt;
        p.vy += p.boomerangAy * dt;
        if (!p.boomerangReversed && p.boomerangInitVx !== undefined && p.boomerangInitVy !== undefined) {
          const dot = p.vx * p.boomerangInitVx + p.vy * p.boomerangInitVy;
          if (dot <= 0) {
            p.boomerangReversed = true;
            p.hitIds.clear(); // Shreds enemies a SECOND time on the return flight!
            this.spawnBurst(p.x, p.y, p.accentColor, 6);
          }
        }
      }
      if (p.spinSpeed && p.angle !== undefined) {
        p.angle += p.spinSpeed * dt;
      }

      if (p.homing) {
        const nearest = this.findNearestEnemy(p.x, p.y, 520);
        if (nearest) {
          const desired = Math.atan2(nearest.y - p.y, nearest.x - p.x);
          const curSpeed = Math.hypot(p.vx, p.vy) || 320;
          const curAng = Math.atan2(p.vy, p.vx);
          let diff = desired - curAng;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          const nextAng = curAng + Math.max(-dt * 5.8, Math.min(dt * 5.8, diff));
          p.vx = Math.cos(nextAng) * curSpeed;
          p.vy = Math.sin(nextAng) * curSpeed;
        }
      }

      p.x += p.vx * dt;
      p.y += p.vy * dt;

      let didBounce = false;
      if (p.bounceScreen) {
        if (p.x < this.playerX - halfW && p.vx < 0) {
          p.vx = -p.vx;
          didBounce = true;
        } else if (p.x > this.playerX + halfW && p.vx > 0) {
          p.vx = -p.vx;
          didBounce = true;
        }
        if (p.y < this.playerY - halfH && p.vy < 0) {
          p.vy = -p.vy;
          didBounce = true;
        } else if (p.y > this.playerY + halfH && p.vy > 0) {
          p.vy = -p.vy;
          didBounce = true;
        }
      }
      if (p.bounceObstacles) {
        const chunks = this.getNearbyChunks(p.x, p.y);
        let obsBounced = false;
        for (const ch of chunks) {
          for (const obs of ch.obstacles) {
            if (
              p.x + p.radius > obs.x &&
              p.x - p.radius < obs.x + obs.w &&
              p.y + p.radius > obs.y &&
              p.y - p.radius < obs.y + obs.h
            ) {
              const penLeft = p.x + p.radius - obs.x;
              const penRight = obs.x + obs.w - (p.x - p.radius);
              const penTop = p.y + p.radius - obs.y;
              const penBottom = obs.y + obs.h - (p.y - p.radius);
              const minPen = Math.min(penLeft, penRight, penTop, penBottom);
              if (minPen === penLeft || minPen === penRight) {
                p.vx = -p.vx;
                p.x += minPen === penLeft ? -penLeft - 1 : penRight + 1;
              } else {
                p.vy = -p.vy;
                p.y += minPen === penTop ? -penTop - 1 : penBottom + 1;
              }
              didBounce = true;
              obsBounced = true;
              break;
            }
          }
          if (obsBounced) break;
        }
        if (!obsBounced && this.bossArena) {
          for (const obs of this.bossArena.pillars) {
            if (
              p.x + p.radius > obs.x &&
              p.x - p.radius < obs.x + obs.w &&
              p.y + p.radius > obs.y &&
              p.y - p.radius < obs.y + obs.h
            ) {
              const penLeft = p.x + p.radius - obs.x;
              const penRight = obs.x + obs.w - (p.x - p.radius);
              const penTop = p.y + p.radius - obs.y;
              const penBottom = obs.y + obs.h - (p.y - p.radius);
              const minPen = Math.min(penLeft, penRight, penTop, penBottom);
              if (minPen === penLeft || minPen === penRight) {
                p.vx = -p.vx;
                p.x += minPen === penLeft ? -penLeft - 1 : penRight + 1;
              } else {
                p.vy = -p.vy;
                p.y += minPen === penTop ? -penTop - 1 : penBottom + 1;
              }
              didBounce = true;
              break;
            }
          }
        }
      }
      if (didBounce) {
        p.hitIds.clear();
        soundEngine.playBounce();
        this.spawnBurst(p.x, p.y, p.accentColor, 6);
        if (p.explodeOnBounce) {
          this.triggerExplosion(p.x, p.y, p.explodeRadius ?? 85, Math.round(p.damage * 0.8), p.color);
        }
      }

      if (p.kind === 'tnt' && p.life <= 0) {
        this.triggerExplosion(p.x, p.y, p.explodeRadius ?? 115, p.damage, '#ff5722');
        continue;
      }

      let consumed = false;
      for (const e of this.enemies) {
        if (p.hitIds.has(e.id)) continue;
        let hit = false;
        if ((p.kind === 'whip' || p.kind === 'mana_wave') && p.width && p.height) {
          hit =
            Math.abs(e.x - p.x) <= p.width / 2 + e.radius &&
            Math.abs(e.y - p.y) <= p.height / 2 + e.radius;
        } else {
          hit = Math.hypot(e.x - p.x, e.y - p.y) <= e.radius + p.radius;
        }

        if (hit) {
          p.hitIds.add(e.id);
          const strikeAng =
            p.kind === 'whip'
              ? p.vx >= 0
                ? -0.08
                : Math.PI + 0.08
              : p.kind === 'mana_wave'
              ? p.vx >= 0
                ? 0
                : Math.PI
              : Math.hypot(p.vx, p.vy) > 5
              ? Math.atan2(p.vy, p.vx)
              : Math.atan2(e.y - this.playerY, e.x - this.playerX);
          const kbSpd = p.knockback ? (p.knockback < 80 ? p.knockback * 6.5 : p.knockback) : undefined;
          if (p.explodeOnHit) {
            this.damageEnemy(e, p.damage, p.color, {
              hitAngle: strikeAng,
              knockbackSpeed: kbSpd,
              heavy: p.heavyHit,
            });
            if (!p.hitExplodeCd || p.hitExplodeCd <= 0) {
              p.hitExplodeCd = 0.16;
              this.triggerExplosion(p.x, p.y, p.explodeRadius ?? 85, Math.round(p.damage * 0.65), p.color);
            }
          } else if (p.explodeRadius && p.kind !== 'tnt') {
            this.triggerExplosion(p.x, p.y, p.explodeRadius, p.damage, p.color);
          } else {
            this.damageEnemy(e, p.damage, p.color, {
              hitAngle: strikeAng,
              knockbackSpeed: kbSpd,
              heavy: p.heavyHit,
            });
          }
          if (p.splitOnHit && spawned.length < 24) {
            p.splitOnHit = false;
            for (let k = -1; k <= 1; k += 2) {
              const ang = Math.atan2(p.vy, p.vx) + k * 0.7;
              spawned.push({
                x: p.x,
                y: p.y,
                vx: Math.cos(ang) * 360,
                vy: Math.sin(ang) * 360,
                radius: Math.max(6, p.radius * 0.65),
                damage: Math.round(p.damage * 0.65),
                color: p.color,
                accentColor: p.accentColor,
                life: 0.9,
                maxLife: 0.9,
                pierce: 2,
                hitIds: new Set([e.id]),
                kind: 'slime_ball',
                slowDuration: p.slowDuration,
              });
            }
          }
          if (p.leaveZone) {
            this.groundZones.push({
              x: p.x,
              y: p.y,
              radius: p.leaveZone.radius,
              damage: Math.round(p.damage * 0.35),
              color: p.leaveZone.color,
              life: p.leaveZone.duration,
              maxLife: p.leaveZone.duration,
              tickTimer: 0.1,
              slow: p.leaveZone.slow,
            });
          }
          if (p.slowDuration) {
            e.slowTimer = Math.max(e.slowTimer, p.slowDuration);
          }
          p.pierce -= 1;
          if (p.pierce <= 0) {
            consumed = true;
            break;
          }
        }
      }

      // Detonate wild TNT barrels if projectile passes near one!
      if (this.checkBarrelDetonation(p.x, p.y, p.radius + 14)) {
        consumed = true;
      }

      // 1. Smash Breakable Treasure Crates for gold / heal / XP / mini-magnet!
      this.checkCrateSmash(p.x, p.y, p.radius + 12);

      // 2. Prism Crystal Pillars refract & split qualifying projectiles into 2!
      if (!p.prismSplitUsed && spawned.length < 30) {
        this.checkPrismRefraction(p, spawned);
      }

      // 2. Elemental Terrain Reactions (Water+Ice -> Freeze, Water+Thunder -> Conduct, Grass/Flower+Fire -> Blaze!)
      if (
        this.terrainReactionCd <= 0 &&
        (p.kind === 'fireball' ||
          p.slowDuration ||
          p.color === '#ff5d22' ||
          p.color === '#ea580c' ||
          p.color === '#f97316' ||
          p.color === '#facc15' ||
          p.color === '#38bdf8')
      ) {
        const elem: 'fire' | 'ice' | 'thunder' | null =
          p.kind === 'fireball' || p.color === '#ff5d22' || p.color === '#ea580c' || p.color === '#f97316'
            ? 'fire'
            : p.slowDuration
            ? 'ice'
            : p.color === '#facc15' || p.color === '#38bdf8'
            ? 'thunder'
            : null;
        if (elem) {
          this.checkElementalTerrainReaction(p.x, p.y, elem, p.damage);
        }
      }

      if (!consumed && p.life > 0) {
        alive.push(p);
      }
    }
    this.projectiles = alive.concat(spawned);
  }

  private checkCrateSmash(x: number, y: number, hitRadius: number) {
    const ch = this.getChunk(Math.floor(x / CHUNK_SIZE), Math.floor(y / CHUNK_SIZE));
    for (const c of ch.crates) {
      if (this.brokenCrates.has(c.uid)) continue;
      if (Math.hypot(c.x - x, c.y - y) <= hitRadius + 14) {
        this.brokenCrates.add(c.uid);
        soundEngine.playCrateBreak();
        this.spawnBurst(c.x, c.y, '#d97706', 10);
        const roll = Math.random();
        if (roll < 0.45 || (roll < 0.72 && this.hasCalamity('no_healing'))) {
          const goldVal = Math.round((28 + this.level * 4) * this.getTotalGoldMult());
          this.pickups.push({ x: c.x, y: c.y, kind: 'gold', value: goldVal, bobOffset: Math.random() * 6 });
          this.addFloatingText(c.x, c.y - 18, `📦 寶箱金幣 +${goldVal}G`, '#fde047', 13);
        } else if (roll < 0.72) {
          this.pickups.push({ x: c.x, y: c.y, kind: 'item', value: 1, itemId: 'heal', bobOffset: 0 });
          this.addFloatingText(c.x, c.y - 18, '📦 掉落回血烤魚！', '#4ade80', 13);
        } else if (roll < 0.88) {
          this.pickups.push({ x: c.x, y: c.y, kind: 'xp', value: 35 + this.level * 8, bobOffset: 0 });
          this.addFloatingText(c.x, c.y - 18, '📦 發現大經驗寶石！', '#38bdf8', 13);
        } else {
          this.pickups.push({ x: c.x, y: c.y, kind: 'item', value: 1, itemId: 'magnet', bobOffset: 0 });
          this.addFloatingText(c.x, c.y - 18, '📦 發現全場吸金磁鐵！', '#c084fc', 13);
        }
        return;
      }
    }
  }

  private checkPrismRefraction(p: PlayerProjectile, spawned: PlayerProjectile[]) {
    if (
      p.kind !== 'knife' &&
      p.kind !== 'cross' &&
      p.kind !== 'runetracer' &&
      p.kind !== 'wand_bolt' &&
      p.kind !== 'pistol_bolt' &&
      p.kind !== 'arrow' &&
      p.kind !== 'dove_shot'
    ) {
      return;
    }
    const ch = this.getChunk(Math.floor(p.x / CHUNK_SIZE), Math.floor(p.y / CHUNK_SIZE));
    for (const pr of ch.prismPillars) {
      if (Math.hypot(pr.x - p.x, pr.y - p.y) <= p.radius + 18) {
        p.prismSplitUsed = true;
        soundEngine.playPrismSplit();
        this.spawnBurst(pr.x, pr.y, '#38bdf8', 9);
        this.addFloatingText(pr.x, pr.y - 24, '💎 稜鏡折射分裂！', '#7dd3fc', 12);
        const spd = Math.hypot(p.vx, p.vy) || 440;
        const baseAng = Math.atan2(p.vy, p.vx);
        const leftAng = baseAng - 0.3;
        const rightAng = baseAng + 0.3;
        p.vx = Math.cos(leftAng) * spd * 1.08;
        p.vy = Math.sin(leftAng) * spd * 1.08;
        spawned.push({
          ...p,
          vx: Math.cos(rightAng) * spd * 1.08,
          vy: Math.sin(rightAng) * spd * 1.08,
          hitIds: new Set(p.hitIds),
          prismSplitUsed: true,
        });
        return;
      }
    }
  }

  private checkElementalTerrainReaction(x: number, y: number, elem: 'fire' | 'ice' | 'thunder', baseDmg: number) {
    if (this.terrainReactionCd > 0) return;
    const ch = this.getChunk(Math.floor(x / CHUNK_SIZE), Math.floor(y / CHUNK_SIZE));
    for (const patch of ch.patches) {
      if (x < patch.x || x > patch.x + patch.w || y < patch.y || y > patch.y + patch.h) continue;
      const cx = patch.x + patch.w / 2;
      const cy = patch.y + patch.h / 2;
      const rad = Math.max(patch.w, patch.h) * 0.58;

      if ((patch.kind === 'water' || patch.kind === 'ice_lake') && elem === 'thunder') {
        this.terrainReactionCd = 0.65;
        const shockDmg = Math.round(Math.max(24, baseDmg * 0.85));
        soundEngine.playLightning();
        this.shockwaves.push({ x: cx, y: cy, radius: 14, maxRadius: rad, color: '#38bdf8', life: 0.35, maxLife: 0.35 });
        this.addFloatingText(cx, cy - 18, '⚡ 水面導電連鎖！', '#7dd3fc', 14);
        for (const e of this.enemies) {
          if (Math.hypot(e.x - cx, e.y - cy) <= rad + e.radius) {
            this.damageEnemy(e, shockDmg, '#38bdf8');
            e.slowTimer = Math.max(e.slowTimer, 1.2);
          }
        }
        return;
      }
      if (patch.kind === 'water' && elem === 'ice') {
        this.terrainReactionCd = 0.75;
        soundEngine.playFreeze();
        this.shockwaves.push({ x: cx, y: cy, radius: 14, maxRadius: rad, color: '#e0f2fe', life: 0.35, maxLife: 0.35 });
        this.addFloatingText(cx, cy - 18, '❄️ 水面極寒凍結！', '#bae6fd', 14);
        for (const e of this.enemies) {
          if (Math.hypot(e.x - cx, e.y - cy) <= rad + e.radius) {
            e.slowTimer = Math.max(e.slowTimer, 2.6);
            this.damageEnemy(e, Math.round(Math.max(16, baseDmg * 0.45)), '#7dd3fc');
          }
        }
        return;
      }
      if ((patch.kind === 'flower_bed' || patch.kind === 'wheat_field') && elem === 'fire') {
        this.terrainReactionCd = 0.9;
        soundEngine.playFireball();
        this.addFloatingText(x, y - 18, '🔥 草地烈焰蔓延！', '#fb923c', 14);
        this.groundZones.push({
          x,
          y,
          radius: 78 * this.getAreaMult(),
          damage: Math.round(Math.max(18, baseDmg * 0.55)),
          color: '#f97316',
          life: 3.2,
          maxLife: 3.2,
          tickTimer: 0.1,
        });
        return;
      }
    }
  }

  private checkBarrelDetonation(x: number, y: number, hitRadius: number): boolean {
    const ch = this.getChunk(Math.floor(x / CHUNK_SIZE), Math.floor(y / CHUNK_SIZE));
    for (const b of ch.barrels) {
      if (this.explodedBarrels.has(b.uid)) continue;
      if (Math.hypot(b.x - x, b.y - y) <= hitRadius + 16) {
        this.explodedBarrels.add(b.uid);
        const dmg = Math.round((180 + this.level * 24) * this.getAttackMult());
        this.addFloatingText(b.x, b.y - 24, '🧨 TNT 連鎖大爆破！', '#fde047', 16);
        this.triggerExplosion(b.x, b.y, 230, dmg, '#f97316');
        return true;
      }
    }
    return false;
  }

  private triggerExplosion(x: number, y: number, radius: number, damage: number, color: string) {
    soundEngine.playExplosion();
    this.shockwaves.push({
      x,
      y,
      radius: 10,
      maxRadius: radius,
      color,
      life: 0.32,
      maxLife: 0.32,
    });
    this.spawnBurst(x, y, color, 14);
    for (const e of this.enemies) {
      if (Math.hypot(e.x - x, e.y - y) <= radius + e.radius) {
        this.damageEnemy(e, damage, color);
      }
    }
    // Chain-detonate any other TNT barrels inside the blast radius!
    const chunks = this.getNearbyChunks(x, y);
    for (const ch of chunks) {
      for (const b of ch.barrels) {
        if (this.explodedBarrels.has(b.uid)) continue;
        if (Math.hypot(b.x - x, b.y - y) <= radius) {
          this.explodedBarrels.add(b.uid);
          const chainDmg = Math.round((180 + this.level * 24) * this.getAttackMult());
          this.addFloatingText(b.x, b.y - 24, '🧨 連鎖爆破！', '#fde047', 16);
          this.triggerExplosion(b.x, b.y, 230, chainDmg, '#ef4444');
        }
      }
    }
  }

  // +5% per minute, capped at +50% (1.50x max) for monster count, HP, and speed
  private getMinuteScale(): number {
    const mins = Math.floor(this.elapsedSeconds / 60);
    return 1 + Math.min(0.5, mins * 0.05);
  }

  private updateSpawning(dt: number) {
    // Once the 10-minute Dinosaur arrives, no normal mobs spawn on the field!
    if (this.dinoActive) return;

    const minScale = this.getMinuteScale();
    const diff = getDifficultyDef(this.difficultyTier);
    const maxCap = Math.round(320 * minScale * diff.spawnMult);

    // Tactical Swarm Formations every 26 seconds (Pincer Walls / Corner Assassins / Shrinking Ring)!
    this.ringSpawnTimer -= dt;
    if (this.ringSpawnTimer <= 0) {
      this.ringSpawnTimer = 26;
      this.spawnTacticalFormation(Math.round((14 + this.currentWaveTier * 4) * minScale * diff.spawnMult));
    }

    if (this.enemies.length >= maxCap) return;
    this.spawnTimer -= dt;
    if (this.spawnTimer > 0) return;

    const wave = this.currentWaveTier;
    const baseBatch = 5 + wave * 2 + Math.floor(Math.random() * 2);
    const batchCount = Math.max(1, Math.round(baseBatch * minScale * diff.spawnMult));

    for (let i = 0; i < batchCount; i++) {
      if (this.enemies.length >= maxCap) break;
      const pt = this.findNearbyPlayablePoint(this.playerX, this.playerY, 410, 580, 26);
      if (!pt) continue;
      const kind = this.pickEnemyKind(wave);
      const isElite = (wave >= 2 || this.difficultyTier >= 3) && Math.random() < 0.045 * wave * diff.spawnMult;
      this.spawnSingleEnemy(kind, pt.x, pt.y, wave, isElite);
    }

    // Relentless spawn cadence scaled up to +50% faster + difficulty density!
    const baseInterval = Math.max(0.22, 0.62 - (wave - 1) * 0.09);
    this.spawnTimer = baseInterval / (minScale * Math.sqrt(diff.spawnMult));
  }

  private spawnTacticalFormation(count: number) {
    const wave = this.currentWaveTier;
    const diff = getDifficultyDef(this.difficultyTier);
    const maxCap = Math.round(330 * this.getMinuteScale() * diff.spawnMult);
    const kind = this.pickEnemyKind(wave);
    const mode = this.formationIndex % 3;
    this.formationIndex += 1;

    if (mode === 0) {
      // ⚔️ Formation 1: Pincer Walls (左右夾擊人牆)
      const perSide = Math.max(6, Math.floor(count * 0.55));
      for (const side of [-1, 1]) {
        for (let i = 0; i < perSide; i++) {
          if (this.enemies.length >= maxCap) break;
          const frac = perSide > 1 ? i / (perSide - 1) - 0.5 : 0;
          const sx = this.playerX + side * 370;
          const sy = this.playerY + frac * 480;
          if (!this.isPlayablePoint(sx, sy, 26) || this.pointHitsObstacle(sx, sy, 18)) continue;
          const isLeader = i === Math.floor(perSide / 2);
          this.spawnSingleEnemy(kind, sx, sy, wave, isLeader, { hpMult: 1.3, speedMult: 0.94 });
        }
      }
      this.showBanner('⚔️ 戰術魔潮【左右夾擊人牆】壓境！快用水平開路技或彈簧跳板突圍！', 3.4);
    } else if (mode === 1) {
      // 🗡️ Formation 2: Four-Corner Assassin Squads (四角高速刺客隊)
      const perCorner = Math.max(3, Math.floor(count / 4));
      const corners: [number, number][] = [
        [-340, -250],
        [340, -250],
        [-340, 250],
        [340, 250],
      ];
      for (const [cx, cy] of corners) {
        for (let i = 0; i < perCorner; i++) {
          if (this.enemies.length >= maxCap) break;
          const jitterX = (Math.random() - 0.5) * 65;
          const jitterY = (Math.random() - 0.5) * 65;
          const sx = this.playerX + cx + jitterX;
          const sy = this.playerY + cy + jitterY;
          if (!this.isPlayablePoint(sx, sy, 26) || this.pointHitsObstacle(sx, sy, 18)) continue;
          const fastKind: EnemyKind = wave >= 3 ? 'enderman' : 'spider';
          this.spawnSingleEnemy(fastKind, sx, sy, wave, i === 0, { hpMult: 0.72, speedMult: 1.52 });
        }
      }
      this.showBanner('🗡️ 戰術魔潮【四角高速刺客隊】突襲！小心四方高速衝撞！', 3.4);
    } else {
      // 🌀 Formation 3: Shrinking Surround Ring (壓縮包圍陣)
      const radius = 385;
      for (let i = 0; i < count; i++) {
        if (this.enemies.length >= maxCap) break;
        const ang = (Math.PI * 2 * i) / count;
        const sx = this.playerX + Math.cos(ang) * radius;
        const sy = this.playerY + Math.sin(ang) * radius;
        if (!this.isPlayablePoint(sx, sy, 26) || this.pointHitsObstacle(sx, sy, 18)) continue;
        const isRingElite = i === 0 || i === Math.floor(count / 2);
        this.spawnSingleEnemy(kind, sx, sy, wave, isRingElite);
      }
      this.showBanner('🌀 戰術魔潮【壓縮包圍陣】合圍！菁英領隊現身！', 3.2);
    }
  }

  private spawnWaveElite(wave: number, isTwin = false): string {
    const minScale = this.getMinuteScale();
    const diff = getDifficultyDef(this.difficultyTier);
    const bossConfigs: { kind: EnemyKind; name: string; hpMult: number; speed: number }[] = [
      { kind: 'creeper', name: '巨型苦力怕王', hpMult: 28, speed: 138 },
      { kind: 'witch', name: '暗影女巫領主', hpMult: 38, speed: 132 },
      { kind: 'golem', name: '遠古鐵魔像將軍', hpMult: 50, speed: 126 },
      { kind: 'warden', name: '深淵守望者霸主', hpMult: 65, speed: 148 },
    ];
    const baseIdx = Math.min(bossConfigs.length - 1, Math.max(0, wave - 2));
    const idx = isTwin ? (baseIdx + 1) % bossConfigs.length : baseIdx;
    const cfg = bossConfigs[idx];
    const pt =
      this.findNearbyPlayablePoint(this.playerX, this.playerY, 220, 290, 38) ??
      this.findNearbyPlayablePoint(this.playerX, this.playerY, 150, 230, 24);
    const sx = isTwin
      ? this.playerX + (this.playerFacingRight ? -220 : 220)
      : pt
      ? pt.x
      : this.playerX + (this.playerFacingRight ? 210 : -210);
    const sy = pt ? pt.y : this.playerY;
    const stage = STAGES[this.stageId - 1] || STAGES[0];
    const maxHp = Math.round(173 * cfg.hpMult * stage.difficultyMult * diff.hpMult * minScale * (isTwin ? 0.85 : 1));
    this.enemies.push({
      id: this.enemyIdCounter++,
      kind: cfg.kind,
      x: sx,
      y: sy,
      vx: 0,
      vy: 0,
      radius: 40,
      hp: maxHp,
      maxHp,
      speed: cfg.speed * 1.06 * diff.speedMult * minScale,
      xpValue: 200 * wave,
      goldChance: 1.0,
      shootTimer: 0.9,
      slowTimer: 0,
      hurtTimer: 0,
      walkPhase: 0,
      facingRight: true,
      isElite: true,
      isMiniBoss: true,
      bossName: cfg.name,
      bossSkillTimer: isTwin ? 2.8 : 2.0,
      bossSkillCount: 0,
    });
    this.shockwaves.push({
      x: sx,
      y: sy,
      radius: 14,
      maxRadius: 210,
      color: '#c084fc',
      life: 0.65,
      maxLife: 0.65,
    });
    this.spawnBurst(sx, sy, '#c084fc', 24);
    if (!isTwin) {
      this.triggerBossArena((this.playerX + sx) / 2, (this.playerY + sy) / 2, false);
    }
    return cfg.name;
  }

  private spawnSingleEnemy(
    kind: EnemyKind,
    sx: number,
    sy: number,
    wave: number,
    isElite: boolean,
    overrides?: { hpMult?: number; speedMult?: number }
  ) {
    const stage = STAGES[this.stageId - 1] || STAGES[0];
    const diff = getDifficultyDef(this.difficultyTier);
    const minScale = this.getMinuteScale();
    const waveHpMult = 1 + (wave - 1) * 0.72;
    let hpScale =
      stage.difficultyMult * diff.hpMult * waveHpMult * minScale * (isElite ? 4.0 : 1) * (overrides?.hpMult ?? 1);
    const spdScale = (1.05 + (wave - 1) * 0.06) * diff.speedMult * minScale * (overrides?.speedMult ?? 1);

    let baseHp = 24;
    let speed = 82;
    let radius = 15;
    let xpValue = 7;

    switch (kind) {
      case 'slime':
        baseHp = 20; speed = 74; radius = 14; xpValue = 6; break;
      case 'zombie':
        baseHp = 28; speed = 84; radius = 15; xpValue = 8; break;
      case 'spider':
        baseHp = 22; speed = 126; radius = 14; xpValue = 9; break;
      case 'skeleton':
        baseHp = 28; speed = 76; radius = 15; xpValue = 11; break;
      case 'creeper':
        baseHp = 38; speed = 98; radius = 16; xpValue = 13; break;
      case 'witch':
        baseHp = 44; speed = 78; radius = 16; xpValue = 16; break;
      case 'blaze':
        baseHp = 46; speed = 84; radius = 16; xpValue = 15; break;
      case 'magma':
        baseHp = 52; speed = 76; radius = 18; xpValue = 14; break;
      case 'ghast':
        baseHp = 65; speed = 68; radius = 21; xpValue = 20; break;
      case 'golem':
        baseHp = 105; speed = 64; radius = 22; xpValue = 26; break;
      case 'enderman':
        baseHp = 58; speed = 116; radius = 17; xpValue = 19; break;
      case 'shulker':
        baseHp = 74; speed = 62; radius = 18; xpValue = 22; break;
      case 'warden':
        baseHp = 140; speed = 88; radius = 24; xpValue = 36; break;
    }

    // 1. Roll 1–2 Tactical Affixes for Elite Monsters!
    let affixes: EliteAffix[] | undefined;
    if (isElite) {
      radius = Math.round(radius * 1.35);
      xpValue *= 4;
      const pool: EliteAffix[] = ['armored', 'explosive', 'healer', 'charger'];
      const first = pool[Math.floor(Math.random() * pool.length)];
      affixes = [first];
      if (this.difficultyTier >= 3 || this.activeCalamities.size >= 2) {
        const rest = pool.filter((a) => a !== first);
        affixes.push(rest[Math.floor(Math.random() * rest.length)]);
      }
      if (affixes.includes('armored')) {
        hpScale *= 1.35;
      }
    }

    this.enemies.push({
      id: this.enemyIdCounter++,
      kind,
      x: sx,
      y: sy,
      vx: 0,
      vy: 0,
      radius,
      hp: Math.round(baseHp * hpScale),
      maxHp: Math.round(baseHp * hpScale),
      speed: speed * spdScale,
      xpValue,
      goldChance: isElite ? 1.0 : 0.24,
      shootTimer: 1.1 + Math.random() * 1.4,
      slowTimer: 0,
      hurtTimer: 0,
      walkPhase: Math.random() * 6,
      facingRight: true,
      isElite,
      affixes,
      healAuraTimer: affixes?.includes('healer') ? 2.0 : undefined,
      chargeState: affixes?.includes('charger') ? 'idle' : undefined,
      chargeTimer: affixes?.includes('charger') ? 2.8 + Math.random() * 1.2 : undefined,
    });
  }

  private pickEnemyKind(wave: number): EnemyKind {
    const poolsByStage: Record<number, EnemyKind[][]> = {
      1: [
        ['slime', 'zombie', 'spider'],
        ['zombie', 'spider', 'skeleton', 'creeper'],
        ['skeleton', 'creeper', 'witch', 'spider', 'zombie'],
        ['creeper', 'witch', 'golem', 'skeleton', 'blaze'],
        ['golem', 'witch', 'warden', 'creeper', 'shulker'],
      ],
      2: [
        ['magma', 'skeleton', 'spider'],
        ['magma', 'blaze', 'skeleton', 'creeper'],
        ['blaze', 'ghast', 'witch', 'magma'],
        ['ghast', 'golem', 'blaze', 'witch', 'creeper'],
        ['warden', 'ghast', 'golem', 'blaze', 'shulker'],
      ],
      3: [
        ['enderman', 'spider', 'skeleton'],
        ['enderman', 'shulker', 'blaze', 'witch'],
        ['enderman', 'shulker', 'ghast', 'witch'],
        ['shulker', 'golem', 'enderman', 'ghast', 'warden'],
        ['warden', 'shulker', 'enderman', 'golem', 'ghast'],
      ],
    };
    const stagePools = poolsByStage[this.stageId] || poolsByStage[1];
    const pool = stagePools[Math.min(stagePools.length - 1, wave - 1)];
    return pool[Math.floor(Math.random() * pool.length)];
  }

  private spawnDinosaur(overrideHp?: number, tier = 1) {
    const ang = Math.random() * Math.PI * 2;
    const sx = this.playerX + Math.cos(ang) * 430;
    const sy = this.playerY + Math.sin(ang) * 430;
    const stage = STAGES[this.stageId - 1] || STAGES[0];
    const diff = getDifficultyDef(this.difficultyTier);
    const hpScale = 1 + (tier - 1) * 0.75;
    const spdScale = 1 + Math.min(1.4, (tier - 1) * 0.14);
    const maxHp = Math.round(18000 * stage.difficultyMult * diff.hpMult * hpScale);
    this.enemies.push({
      id: this.enemyIdCounter++,
      kind: 'dino',
      x: sx,
      y: sy,
      vx: 0,
      vy: 0,
      radius: Math.min(72, 50 + (tier - 1) * 4),
      hp: overrideHp ?? maxHp,
      maxHp,
      speed: Math.round((210 + this.stageId * 16) * spdScale * diff.speedMult),
      xpValue: 800 + (tier - 1) * 300,
      goldChance: 1,
      shootTimer: 99,
      slowTimer: 0,
      hurtTimer: 0,
      walkPhase: 0,
      facingRight: true,
      isDino: true,
      dinoTier: tier,
      bossSkillTimer: 3.0,
      bossSkillCount: 0,
    });
    if (!this.bossArena) {
      this.triggerBossArena(this.playerX, this.playerY, true);
    }
  }

  private updateEnemies(dt: number) {
    const isFrozen = this.freezeTimer > 0;
    const alive: Enemy[] = [];
    const total = this.enemies.length;

    for (let i = 0; i < total; i++) {
      const e = this.enemies[i];
      if (e.hp <= 0) {
        this.handleEnemyKilled(e);
        continue;
      }
      if (e.hurtTimer > 0) e.hurtTimer -= dt;
      if (e.slowTimer > 0) e.slowTimer -= dt;
      if (e.burnTimer && e.burnTimer > 0) {
        e.burnTimer = Math.max(0, e.burnTimer - dt);
        e.hp -= (e.burnDps || 18) * dt;
        if (e.hp <= 0) {
          this.handleEnemyKilled(e);
          continue;
        }
      }
      if (e.hitSquash && e.hitSquash > 0) {
        e.hitSquash = Math.max(0, e.hitSquash - dt * 8.5);
      }
      if ((e.kbVx || e.kbVy) && !e.isDino) {
        const kbDecay = Math.exp(-13 * dt);
        const kx = e.x + (e.kbVx ?? 0) * dt;
        const ky = e.y + (e.kbVy ?? 0) * dt;
        if (this.isPlayablePoint(kx, ky, e.radius)) {
          const res = this.resolveObstacleCollision(kx, ky, e.radius);
          e.x = res.x;
          e.y = res.y;
        }
        e.kbVx = (e.kbVx ?? 0) * kbDecay;
        e.kbVy = (e.kbVy ?? 0) * kbDecay;
        if (Math.abs(e.kbVx) < 4) e.kbVx = 0;
        if (Math.abs(e.kbVy) < 4) e.kbVy = 0;
      }

      const dx = this.playerX - e.x;
      const dy = this.playerY - e.y;
      const dist = Math.hypot(dx, dy) || 1;
      e.facingRight = dx >= 0;

      // Treasure Goblin fleeing timer & escape
      if (e.isTreasureGoblin) {
        e.fleeTimer = (e.fleeTimer ?? 28) - dt;
        if (e.fleeTimer <= 0) {
          this.addFloatingText(e.x, e.y - 20, '💨 黃金史萊姆王逃跑了！', '#fde047', 14);
          continue;
        }
      }

      // Despawn very far stragglers so fresh hordes keep surging around the player
      if (!e.isDino && !e.isElite && dist > 1150) {
        continue;
      }

      // If player runs far away (or uses a warp portal), Mini-Boss teleports ahead to continue the chase!
      if (e.isMiniBoss && dist > 780) {
        const reloc = this.findNearbyPlayablePoint(this.playerX, this.playerY, 260, 360, 36);
        if (reloc) {
          e.x = reloc.x;
          e.y = reloc.y;
          this.shockwaves.push({
            x: e.x,
            y: e.y,
            radius: 12,
            maxRadius: 130,
            color: '#c084fc',
            life: 0.4,
            maxLife: 0.4,
          });
        }
      }

      let moveMult = 1;
      if (isFrozen) {
        moveMult = e.isDino ? 0.45 : e.isMiniBoss ? 0.35 : 0;
      } else if (e.slowTimer > 0) {
        moveMult = e.isDino ? 0.85 : e.isMiniBoss ? 0.8 : 0.45;
      }

      // 1. Elite Affix: 💚 Healer Aura (heals nearby allies 10% every 2.2s!)
      if (!isFrozen && e.affixes?.includes('healer') && dist < 680) {
        e.healAuraTimer = (e.healAuraTimer ?? 2.2) - dt;
        if (e.healAuraTimer <= 0) {
          e.healAuraTimer = 2.2;
          let healedAny = false;
          for (const ally of this.enemies) {
            if (ally.hp > 0 && ally.hp < ally.maxHp && !ally.isDino && Math.hypot(ally.x - e.x, ally.y - e.y) <= 150) {
              ally.hp = Math.min(ally.maxHp, ally.hp + Math.round(ally.maxHp * 0.1));
              healedAny = true;
            }
          }
          if (healedAny) {
            this.shockwaves.push({
              x: e.x,
              y: e.y,
              radius: 14,
              maxRadius: 150,
              color: '#4ade80',
              life: 0.32,
              maxLife: 0.32,
            });
            this.addFloatingText(e.x, e.y - e.radius - 16, '💚 治療靈氣!', '#4ade80', 12);
          }
        }
      }

      // 1. Elite Affix: ⚡ Charger (telegraphed red aim line windup -> 3.4x burst dash!)
      let chargerOverrideDir: { x: number; y: number; spdMult: number } | null = null;
      if (!isFrozen && e.affixes?.includes('charger') && dist < 520) {
        e.chargeTimer = (e.chargeTimer ?? 3.6) - dt;
        if (e.chargeState === 'windup') {
          moveMult = 0; // Pause briefly while aiming red telegraph line
          if (e.chargeTimer <= 0) {
            e.chargeState = 'charging';
            e.chargeTimer = 0.52;
            soundEngine.playSword();
          }
        } else if (e.chargeState === 'charging') {
          chargerOverrideDir = {
            x: e.chargeDirX ?? dx / dist,
            y: e.chargeDirY ?? dy / dist,
            spdMult: 3.4,
          };
          if (e.chargeTimer <= 0) {
            e.chargeState = 'idle';
            e.chargeTimer = 4.2;
          }
        } else if (e.chargeTimer <= 0 && dist > 60 && dist < 390) {
          e.chargeState = 'windup';
          e.chargeTimer = 0.85;
          e.chargeDirX = dx / dist;
          e.chargeDirY = dy / dist;
          moveMult = 0;
        }
      }

      if (moveMult > 0) {
        const spd = e.speed * moveMult * this.getEnemySpeedMult() * (chargerOverrideDir?.spdMult ?? 1);
        let dirX = chargerOverrideDir ? chargerOverrideDir.x : dx / dist;
        let dirY = chargerOverrideDir ? chargerOverrideDir.y : dy / dist;
        if (e.isTreasureGoblin) {
          // Flee away from player while curving tangentially so it stays chaseable!
          const fleeAng = Math.atan2(-dy, -dx) + (dist > 360 ? 1.15 : 0.45);
          dirX = Math.cos(fleeAng);
          dirY = Math.sin(fleeAng);
        }
        let nx = e.x + dirX * spd * dt;
        let ny = e.y + dirY * spd * dt;

        // Lightweight neighbor separation so monsters form a dense surging wall instead of stacking on 1 point
        if (!e.isDino && !e.isMiniBoss && !chargerOverrideDir && i > 0) {
          const checkStart = Math.max(0, i - 6);
          for (let j = checkStart; j < i; j++) {
            const o = this.enemies[j];
            const sdx = nx - o.x;
            const sdy = ny - o.y;
            const minD = e.radius + o.radius - 4;
            const dSq = sdx * sdx + sdy * sdy;
            if (dSq > 0.1 && dSq < minD * minD) {
              const d = Math.sqrt(dSq);
              const push = (minD - d) * 0.35;
              nx += (sdx / d) * push;
              ny += (sdy / d) * push;
            }
          }
        }

        const canFly = e.isDino || e.isMiniBoss || e.kind === 'ghast' || e.kind === 'blaze';
        if (canFly) {
          e.x = nx;
          e.y = ny;
        } else {
          let tx = e.x;
          let ty = e.y;
          if (this.isPlayablePoint(nx, ny, e.radius)) {
            tx = nx;
            ty = ny;
          } else if (this.isPlayablePoint(nx, e.y, e.radius)) {
            tx = nx;
          } else if (this.isPlayablePoint(e.x, ny, e.radius)) {
            ty = ny;
          }
          const resolved = this.resolveObstacleCollision(tx, ty, e.radius);
          e.x = resolved.x;
          e.y = resolved.y;
        }
        e.walkPhase += dt * (e.isDino ? 8 : 7);
      }

      const skillCdMult = this.hasCalamity('hyper_bullets') ? 1.4 : 1;

      // Final Mega-Boss Dinosaur Skills (Pure Melee Stomp Surge + T-Rex Charge Lunge!)
      if (e.isDino && !isFrozen && dist < 880) {
        const tier = e.dinoTier ?? 1;
        e.bossSkillTimer = (e.bossSkillTimer ?? 3.2) - dt * skillCdMult;
        if (e.bossSkillTimer <= 0) {
          e.bossSkillTimer = Math.max(2.2, 3.6 - (tier - 1) * 0.25);
          this.triggerDinoBossSkill(e, dx, dy, dist);
        }
      }

      // Challenging Mini-Boss Special Skills (Pure Melee Lunges, Heavy Slams & Guard Summons!)
      if (e.isMiniBoss && !isFrozen && dist < 760) {
        e.bossSkillTimer = (e.bossSkillTimer ?? 2.1) - dt * skillCdMult;
        if (e.bossSkillTimer <= 0) {
          e.bossSkillTimer = 2.1;
          this.triggerMiniBossSkill(e, dx, dy, dist);
        }
      }

      if (dist < e.radius + 15) {
        if (this.invincibleTimer > 0) {
          if (!e.isDino) {
            this.damageEnemy(e, 70 * dt * 10, '#facc15');
          }
        } else if (this.hurtIFrames <= 0) {
          if (e.isDino) {
            const tier = e.dinoTier ?? 1;
            const dinoDmg = 3 + (tier - 1);
            this.handlePlayerHit(false, dinoDmg, `被大Boss【恐龍 Lv.${tier}】重擊倒下！`);
          } else {
            const contactDmg = this.hasCalamity('brutal_hits') ? 2 : 1;
            this.handlePlayerHit(false, contactDmg);
          }
        }
      }

      if (e.hp > 0) alive.push(e);
      else this.handleEnemyKilled(e);
    }

    this.enemies = alive;
  }

  private triggerDinoBossSkill(e: Enemy, dx: number, dy: number, dist: number) {
    e.bossSkillCount = (e.bossSkillCount ?? 0) + 1;
    const aim = Math.atan2(dy, dx);

    if (e.bossSkillCount % 2 === 1) {
      // Skill 1: Ancient Stomp Surge (pure melee forward lunge + ground shockwave)
      const lunge = Math.min(115, Math.max(0, dist - 70));
      e.x += Math.cos(aim) * lunge;
      e.y += Math.sin(aim) * lunge;
      this.shockwaves.push({
        x: e.x,
        y: e.y,
        radius: 20,
        maxRadius: 210,
        color: '#ef4444',
        life: 0.48,
        maxLife: 0.48,
      });
      this.spawnBurst(e.x, e.y, '#ef4444', 16);
      this.addFloatingText(e.x, e.y - e.radius - 16, '🦖 遠古重踏衝擊！', '#f87171', 15);
    } else {
      // Skill 2: T-Rex Heavy Charge Lunge (pure melee high-speed lunge!)
      const lunge = Math.min(165, Math.max(0, dist - 65));
      e.x += Math.cos(aim) * lunge;
      e.y += Math.sin(aim) * lunge;
      this.shockwaves.push({
        x: e.x,
        y: e.y,
        radius: 18,
        maxRadius: 185,
        color: '#fb923c',
        life: 0.42,
        maxLife: 0.42,
      });
      this.spawnBurst(e.x, e.y, '#fb923c', 20);
      this.addFloatingText(e.x, e.y - e.radius - 16, '💨 霸王重踏衝鋒！', '#fde047', 15);
    }
    soundEngine.playExplosion();
  }

  private triggerMiniBossSkill(e: Enemy, dx: number, dy: number, dist: number) {
    e.bossSkillCount = (e.bossSkillCount ?? 0) + 1;
    const safeDist = Math.max(1, dist);
    const dirX = dx / safeDist;
    const dirY = dy / safeDist;
    const spinOffset = e.bossSkillCount * 0.35;

    if (e.kind === 'creeper') {
      // Giant Creeper King: Aggressive melee pounce lunge + green shockwave
      const lunge = Math.min(130, dist * 0.5);
      const res = this.resolveObstacleCollision(e.x + dirX * lunge, e.y + dirY * lunge, e.radius);
      e.x = res.x;
      e.y = res.y;
      this.shockwaves.push({
        x: e.x,
        y: e.y,
        radius: 16,
        maxRadius: 165,
        color: '#4ade80',
        life: 0.4,
        maxLife: 0.4,
      });
      this.spawnBurst(e.x, e.y, '#4ade80', 14);
      this.addFloatingText(e.x, e.y - 44, '💥 苦力怕猛撲！', '#86efac', 14);
    } else if (e.kind === 'witch') {
      // Shadow Witch Lord: Shadow blink lunge + summon 4 melee guard minions
      const lunge = Math.min(105, dist * 0.4);
      const res = this.resolveObstacleCollision(e.x + dirX * lunge, e.y + dirY * lunge, e.radius);
      e.x = res.x;
      e.y = res.y;
      this.shockwaves.push({
        x: e.x,
        y: e.y,
        radius: 16,
        maxRadius: 160,
        color: '#c084fc',
        life: 0.4,
        maxLife: 0.4,
      });
      if (this.enemies.length < 180) {
        for (let m = 0; m < 4; m++) {
          const ma = (Math.PI / 2) * m + spinOffset;
          this.spawnSingleEnemy(
            m % 2 === 0 ? 'spider' : 'zombie',
            e.x + Math.cos(ma) * 65,
            e.y + Math.sin(ma) * 65,
            this.currentWaveTier,
            false
          );
        }
        this.addFloatingText(e.x, e.y - 44, '🧙 召喚暗影護衛！', '#e879f9', 14);
      } else {
        this.addFloatingText(e.x, e.y - 44, '🔮 暗影疾襲！', '#c084fc', 14);
      }
    } else if (e.kind === 'golem') {
      // Ancient Iron Golem General: Heavy titan charge lunge + ground slam wave
      const lunge = Math.min(125, dist * 0.45);
      const res = this.resolveObstacleCollision(e.x + dirX * lunge, e.y + dirY * lunge, e.radius);
      e.x = res.x;
      e.y = res.y;
      this.shockwaves.push({
        x: e.x,
        y: e.y,
        radius: 20,
        maxRadius: 210,
        color: '#fb923c',
        life: 0.45,
        maxLife: 0.45,
      });
      this.spawnBurst(e.x, e.y, '#fb923c', 16);
      this.addFloatingText(e.x, e.y - 44, '🔨 泰坦衝撞重踏！', '#fed7aa', 14);
    } else {
      // Abyss Warden Overlord: Rapid abyssal melee blitz dash toward player
      const lunge = Math.min(165, dist * 0.55);
      const res = this.resolveObstacleCollision(e.x + dirX * lunge, e.y + dirY * lunge, e.radius);
      e.x = res.x;
      e.y = res.y;
      this.shockwaves.push({
        x: e.x,
        y: e.y,
        radius: 18,
        maxRadius: 220,
        color: '#22d3ee',
        life: 0.45,
        maxLife: 0.45,
      });
      this.spawnBurst(e.x, e.y, '#22d3ee', 16);
      this.addFloatingText(e.x, e.y - 44, '⚡ 深淵音爆突襲！', '#67e8f9', 15);
    }
    soundEngine.playExplosion();
  }

  private updateEnemyBullets(dt: number) {
    const alive: EnemyBullet[] = [];
    const frozen = this.freezeTimer > 0;
    const spdMult = this.hasCalamity('hyper_bullets') ? 1.5 : 1;
    for (const b of this.enemyBullets) {
      b.life -= dt;
      if (b.life <= 0) continue;
      if (!frozen) {
        b.x += b.vx * spdMult * dt;
        b.y += b.vy * spdMult * dt;
      }
      // Solid terrain obstacles block enemy bullets (tactical cover!)
      if (this.pointHitsObstacle(b.x, b.y, b.radius * 0.5)) {
        this.spawnBurst(b.x, b.y, b.color, 4);
        continue;
      }
      if (Math.hypot(b.x - this.playerX, b.y - this.playerY) <= b.radius + 14) {
        if (this.invincibleTimer <= 0 && this.hurtIFrames <= 0) {
          const dmg = b.damage ?? 1;
          this.handlePlayerHit(false, dmg, dmg > 1 ? '被大Boss恐龍龍息重創倒下！' : undefined);
        }
        continue;
      }
      alive.push(b);
    }
    this.enemyBullets = alive;
  }

  private handlePlayerHit(instantKill: boolean, damage = 1, customReason?: string) {
    if (this.gameOver) return;

    if (instantKill) {
      if (this.revivesLeft > 0) {
        this.triggerMetaRevive('✨ 局外復活發動！擋下了恐龍必殺一擊！');
        return;
      }
      const reviveIdx = this.items.indexOf('revive');
      if (reviveIdx !== -1) {
        this.consumeReviveTotem(reviveIdx, '復活圖騰擋下了恐龍一擊！');
        return;
      }
      this.hp = 0;
      this.triggerGameOver('被 10 分鐘清場恐龍一口吃掉了！');
      return;
    }

    // Shield Charges (from Aegis Fortress Relic, Golden Dragon Pet, Vampiric Grail, or Salmon Spirit) absorb hits!
    if (this.shieldCharges > 0) {
      this.shieldCharges -= 1;
      this.hurtIFrames = 1.25;
      soundEngine.playInvincible();
      this.shockwaves.push({
        x: this.playerX,
        y: this.playerY,
        radius: 14,
        maxRadius: 150,
        color: '#60a5fa',
        life: 0.4,
        maxLife: 0.4,
      });
      this.addFloatingText(this.playerX, this.playerY - 32, `🛡️ 護盾抵擋！(剩 ${this.shieldCharges})`, '#93c5fd', 16);
      this.emitHud();
      return;
    }

    const defPct = this.getDefensePct();
    const dmg = Math.max(1, Math.round(damage));
    this.hp = Math.max(0, this.hp - dmg);
    const aegisMult = this.hasRelic('aegis_fortress') ? 1.6 : 1;
    const baseIFrames = (0.45 + defPct * 0.022) * aegisMult;
    this.hurtIFrames = this.hasCalamity('brutal_hits') ? baseIFrames * 0.5 : baseIFrames;
    soundEngine.playHurt();
    this.addFloatingText(
      this.playerX,
      this.playerY - 28,
      dmg > 1 ? `💥 -${dmg} ♥` : '-1 ♥',
      dmg > 1 ? '#f87171' : '#ef4444',
      dmg > 1 ? 20 : 16
    );

    if (this.hp <= 0) {
      if (this.revivesLeft > 0) {
        this.triggerMetaRevive('✨ 局外復活發動！重獲新生！');
        return;
      }
      const reviveIdx = this.items.indexOf('revive');
      if (reviveIdx !== -1) {
        this.consumeReviveTotem(reviveIdx, '✨ 復活圖騰發動！重獲新生！');
        return;
      }
      this.triggerGameOver(customReason ?? '血量歸零，倒在像素怪物海之中！');
    }
  }

  private triggerMetaRevive(prefix: string) {
    this.revivesLeft = Math.max(0, this.revivesLeft - 1);
    this.hp = Math.max(3, Math.ceil(this.maxHp * 0.5));
    this.invincibleTimer = Math.max(this.invincibleTimer, 3.2);
    this.enemyBullets = [];
    soundEngine.playRevive();
    this.shockwaves.push({
      x: this.playerX,
      y: this.playerY,
      radius: 15,
      maxRadius: 280,
      color: '#fde047',
      life: 0.6,
      maxLife: 0.6,
    });
    this.showBanner(`${prefix}（本局剩餘 ${this.revivesLeft} 次復活）`, 3.2);
    this.emitHud();
  }

  private consumeReviveTotem(slotIdx: number, message: string) {
    this.items[slotIdx] = null;
    this.hp = Math.max(3, Math.ceil(this.maxHp * 0.5));
    this.invincibleTimer = Math.max(this.invincibleTimer, 3.2);
    this.enemyBullets = [];
    soundEngine.playRevive();
    this.shockwaves.push({
      x: this.playerX,
      y: this.playerY,
      radius: 15,
      maxRadius: 260,
      color: '#fde047',
      life: 0.6,
      maxLife: 0.6,
    });
    this.showBanner(message, 3);
    this.emitHud();
  }

  private triggerGameOver(reason: string) {
    this.gameOver = true;
    this.gameOverReason = reason;
    soundEngine.stopBgm();
    if (this.stageCleared) {
      soundEngine.playVictory();
    } else {
      soundEngine.playGameOver();
    }
    this.emitHud();
  }

  private damageEnemy(
    e: Enemy,
    amount: number,
    color: string,
    opts?: { hitAngle?: number; knockbackSpeed?: number; heavy?: boolean }
  ) {
    const critChance = this.getCritChance();
    const isCrit = Math.random() < critChance;
    const isHeavy = Boolean(opts?.heavy);

    const critMult = this.hasRelic('crit_overlord') ? 2.8 : this.goldenEggs.count > 0 ? 2.0 : 1.65;
    let dmgMult = isCrit ? critMult : 1;
    // ❄️ Ice(2): all hits slow briefly & deal +35% dmg to slowed/frozen enemies!
    if (this.getElementTier('ice') >= 2) {
      if (e.slowTimer > 0 || this.freezeTimer > 0) dmgMult *= 1.35;
      e.slowTimer = Math.max(e.slowTimer, 1.5);
    }
    // ☠️ Poison(4): +30% erosion damage to Mini-Bosses & Dinosaurs!
    if (this.getElementTier('poison') >= 4 && (e.isMiniBoss || e.isDino)) {
      dmgMult *= 1.3;
    }
    // ⚔️ Tarot II Giant Slayer & 🦖 Mecha Dino Pet vs Elites / Mini-Bosses / Dinosaurs!
    if (e.isElite || e.isMiniBoss || e.isDino) {
      if (this.hasRelic('giant_slayer')) dmgMult *= 1.6;
      if (this.equippedPet === 'mecha_dino' && this.petLevel > 0) {
        dmgMult *= 1 + this.petLevel * 0.05;
      }
    }
    // ❄️🔥 Tarot V Frost-Fire Symphony: apply both chill slow & burn DoT!
    if (this.hasRelic('frost_fire')) {
      e.slowTimer = Math.max(e.slowTimer, 2.0);
      e.burnTimer = Math.max(e.burnTimer ?? 0, 2.6);
      e.burnDps = Math.max(e.burnDps ?? 0, Math.round((16 + this.level * 3.5) * this.getAttackMult()));
    }

    const finalDmg = Math.max(1, Math.round(amount * dmgMult));
    e.hp -= finalDmg;
    e.hurtTimer = isCrit ? 0.16 : isHeavy ? 0.13 : 0.1;
    e.hitSquash = Math.min(1.15, (e.hitSquash ?? 0) + (isCrit ? 0.95 : isHeavy ? 0.78 : 0.58));
    soundEngine.playHit(isCrit, isHeavy);

    // Smooth directional velocity knockback (zero camera shake, super tactile flinch!)
    const strikeAng = opts?.hitAngle ?? Math.atan2(e.y - this.playerY, e.x - this.playerX);
    if (!e.isDino) {
      const resist = e.isMiniBoss
        ? 0.22
        : e.affixes?.includes('armored')
        ? 0.15
        : e.isElite
        ? 0.55
        : 1.0;
      const baseKb = opts?.knockbackSpeed ?? (isCrit ? 195 : isHeavy ? 180 : 115);
      const kb = baseKb * (isCrit ? 1.25 : 1) * resist;
      e.kbVx = Math.cos(strikeAng) * kb;
      e.kbVy = Math.sin(strikeAng) * kb;
    }

    // Crisp directional impact slash-cross right at the hit contact point!
    if (this.impactSlashes.length < 55) {
      this.impactSlashes.push({
        x: e.x + (Math.random() - 0.5) * 6,
        y: e.y + (Math.random() - 0.5) * 6,
        angle: strikeAng,
        size: (isCrit ? 22 : isHeavy ? 18 : 13) + Math.min(10, e.radius * 0.25),
        color: isCrit ? '#fef08a' : color,
        life: isCrit ? 0.18 : 0.13,
        maxLife: isCrit ? 0.18 : 0.13,
        isCrit,
      });
    }

    // Crisp hit impact sparks!
    this.spawnBurst(e.x, e.y, isCrit ? '#fef08a' : isHeavy ? color : '#ffffff', isCrit ? 7 : isHeavy ? 5 : 3);

    // 💥 Blast(4) & 💎 Crit Overlord: Critical hits trigger AoE splash shockwave!
    if (isCrit && !this.inSetEffect && (this.getElementTier('blast') >= 4 || this.hasRelic('crit_overlord'))) {
      this.inSetEffect = true;
      const isBlast4 = this.getElementTier('blast') >= 4;
      const blastR = (isBlast4 ? 115 : 88) * this.getAreaMult();
      const blastDmg = Math.max(12, Math.round(finalDmg * (isBlast4 ? 0.55 : 0.42)));
      this.shockwaves.push({
        x: e.x,
        y: e.y,
        radius: 10,
        maxRadius: blastR,
        color: isBlast4 ? '#f43f5e' : '#2dd4bf',
        life: 0.28,
        maxLife: 0.28,
      });
      for (const other of this.enemies) {
        if (other !== e && other.hp > 0 && Math.hypot(other.x - e.x, other.y - e.y) <= blastR) {
          other.hp -= blastDmg;
          other.hurtTimer = 0.1;
        }
      }
      this.inSetEffect = false;
    }

    this.addFloatingText(
      e.x + (Math.random() - 0.5) * 18,
      e.y - e.radius - (isCrit ? 8 : 2),
      isCrit ? `💥${finalDmg}!` : `${finalDmg}`,
      isCrit ? '#facc15' : color,
      isCrit ? 18 : isHeavy ? 14 : e.isDino || e.isMiniBoss || e.isElite ? 15 : 12
    );
  }

  private handleEnemyKilled(e: Enemy) {
    this.kills += 1;
    // 🍷 Tarot VI Vampiric Grail: every 45 kills heal +1 HP (or +1 shield when full!)
    if (this.hasRelic('vampiric_grail')) {
      this.vampiricKillCounter += 1;
      if (this.vampiricKillCounter >= 45) {
        this.vampiricKillCounter = 0;
        if (!this.hasCalamity('no_healing') && this.hp < this.maxHp) {
          this.hp = Math.min(this.maxHp, this.hp + 1);
          this.addFloatingText(this.playerX, this.playerY - 34, '🍷 吸血聖杯 +1♥', '#fb7185', 14);
        } else if (this.shieldCharges < 3) {
          this.shieldCharges += 1;
          this.addFloatingText(this.playerX, this.playerY - 34, '🍷 血盾充能 +1', '#fda4af', 14);
        }
      }
    }
    // 💰 Tarot I Golden Rush: 15% extra +25G gold bag, 4% chance heal +1 HP
    if (this.hasRelic('golden_rush')) {
      if (Math.random() < 0.15) {
        const bagVal = Math.round(25 * this.getTotalGoldMult());
        this.pickups.push({
          x: e.x + (Math.random() - 0.5) * 18,
          y: e.y + (Math.random() - 0.5) * 18,
          kind: 'gold',
          value: bagVal,
          bobOffset: Math.random() * 6,
        });
      }
      if (!this.hasCalamity('no_healing') && this.hp < this.maxHp && Math.random() < 0.04) {
        this.hp = Math.min(this.maxHp, this.hp + 1);
        this.addFloatingText(this.playerX, this.playerY - 30, '💰 黃金治癒 +1♥', '#fde047', 13);
      }
    }
    soundEngine.playKillPop();
    const popColor = e.isDino
      ? '#22c55e'
      : e.isMiniBoss || e.isTreasureGoblin
      ? '#facc15'
      : e.isElite
      ? '#fde047'
      : '#a3e635';
    this.spawnBurst(
      e.x,
      e.y,
      popColor,
      e.isDino ? 45 : e.isMiniBoss || e.isTreasureGoblin ? 34 : e.isElite ? 18 : 9
    );
    if (this.shockwaves.length < 36) {
      this.shockwaves.push({
        x: e.x,
        y: e.y,
        radius: Math.max(6, e.radius * 0.5),
        maxRadius: e.isElite || e.isMiniBoss ? e.radius * 2.4 : e.radius * 1.65,
        color: popColor,
        life: 0.18,
        maxLife: 0.18,
      });
    }

    // 🔥 Fire(4): Enemies explode in flames on death (115px AoE)!
    if (!this.inSetEffect && this.getElementTier('fire') >= 4) {
      this.inSetEffect = true;
      const fireR = 115 * this.getAreaMult();
      const fireDmg = Math.round((34 + this.level * 5) * this.getAttackMult());
      this.shockwaves.push({
        x: e.x,
        y: e.y,
        radius: 8,
        maxRadius: fireR,
        color: '#fb923c',
        life: 0.28,
        maxLife: 0.28,
      });
      for (const other of this.enemies) {
        if (other !== e && other.hp > 0 && Math.hypot(other.x - e.x, other.y - e.y) <= fireR) {
          other.hp -= fireDmg;
          other.hurtTimer = 0.1;
        }
      }
      this.inSetEffect = false;
    }

    // ❄️ Ice(4): Killing slowed/frozen enemies bursts out 4 homing ice shards!
    if ((e.slowTimer > 0 || this.freezeTimer > 0) && this.getElementTier('ice') >= 4 && this.projectiles.length < 240) {
      const shardDmg = Math.round((24 + this.level * 4) * this.getAttackMult());
      for (let i = 0; i < 4; i++) {
        const ang = (Math.PI * 2 * i) / 4 + Math.random() * 0.4;
        this.projectiles.push({
          x: e.x,
          y: e.y,
          vx: Math.cos(ang) * 380,
          vy: Math.sin(ang) * 380,
          radius: 7,
          damage: shardDmg,
          color: '#38bdf8',
          accentColor: '#e0f2fe',
          life: 1.1,
          maxLife: 1.1,
          pierce: 2,
          hitIds: new Set([e.id]),
          kind: 'arrow',
          homing: true,
          slowDuration: 1.5,
        });
      }
    }

    // 1. Elite Affix: 💥 Explosive spawns a 1.25s red warning bomb on death!
    if (e.affixes?.includes('explosive')) {
      this.deathBombs.push({
        x: e.x,
        y: e.y,
        radius: 96,
        timer: 1.25,
        maxTimer: 1.25,
      });
      this.addFloatingText(e.x, e.y - e.radius - 12, '💥 自爆預警！快閃開！', '#f97316', 14);
    }

    if (e.isDino) {
      this.dinoKilled = true;
      const tier = e.dinoTier ?? 1;
      const bonus = Math.round(800 * this.stageId * tier * this.getTotalGoldMult());
      this.gold += bonus;
      soundEngine.playVictory();
      this.showBanner(`🦖 屠龍成功！擊殺大Boss【恐龍 Lv.${tier}】獲得屠龍賞金 +${bonus}G！`, 5);
      return;
    }

    const stage = STAGES[this.stageId - 1] || STAGES[0];
    const diffGoldMult = this.getTotalGoldMult();

    // Random Event: Treasure Goblin Defeated -> Gold Fountain + Free Reroll!
    if (e.isTreasureGoblin) {
      this.rerollsLeft += 1;
      soundEngine.playBossChest();
      this.shockwaves.push({
        x: e.x,
        y: e.y,
        radius: 14,
        maxRadius: 210,
        color: '#facc15',
        life: 0.55,
        maxLife: 0.55,
      });
      for (let i = 0; i < 16; i++) {
        const ang = (Math.PI * 2 * i) / 16 + Math.random() * 0.25;
        const d = 18 + Math.random() * 56;
        this.pickups.push({
          x: e.x + Math.cos(ang) * d,
          y: e.y + Math.sin(ang) * d,
          kind: 'gold',
          value: Math.round((20 + this.level * 2) * stage.goldMult * diffGoldMult),
          bobOffset: Math.random() * 6,
        });
      }
      this.showBanner('💰 擊敗【逃跑黃金史萊姆王】！狂噴 16 枚大金幣＋免費重選 +1 次！', 4.5);
      this.emitHud();
      return;
    }

    // 2-Minute Mini-Boss Defeated -> Massive Gold Shower + XP Shower + Golden Weapon Chest + Dino Core!
    if (e.isMiniBoss) {
      this.miniBossKills += 1;
      soundEngine.playBossChest();
      this.shockwaves.push({
        x: e.x,
        y: e.y,
        radius: 15,
        maxRadius: 240,
        color: '#facc15',
        life: 0.6,
        maxLife: 0.6,
      });
      // Shower of 12 big gold coins
      for (let i = 0; i < 12; i++) {
        const ang = (Math.PI * 2 * i) / 12 + Math.random() * 0.3;
        const d = 22 + Math.random() * 48;
        this.pickups.push({
          x: e.x + Math.cos(ang) * d,
          y: e.y + Math.sin(ang) * d,
          kind: 'gold',
          value: Math.round((22 + this.currentWaveTier * 6) * stage.goldMult * diffGoldMult),
          bobOffset: Math.random() * 6,
        });
      }
      // Shower of 10 rich XP gems
      for (let i = 0; i < 10; i++) {
        const ang = (Math.PI * 2 * i) / 10 + Math.random() * 0.3;
        const d = 28 + Math.random() * 55;
        this.pickups.push({
          x: e.x + Math.cos(ang) * d,
          y: e.y + Math.sin(ang) * d,
          kind: 'xp',
          value: Math.round(e.xpValue / 4),
          bobOffset: Math.random() * 6,
        });
      }
      // Drop Golden Weapon Chest right where the Mini-Boss fell!
      this.pickups.push({
        x: e.x,
        y: e.y,
        kind: 'weapon_chest',
        value: 1,
        bobOffset: 0,
      });
      this.showBanner(`🎉 擊敗小Boss【${e.bossName || '首領'}】！掉落大量金錢、經驗與金色武器寶箱！`, 4.5);
      return;
    }

    this.pickups.push({
      x: e.x,
      y: e.y,
      kind: 'xp',
      value: e.xpValue,
      bobOffset: Math.random() * 6,
    });

    if (Math.random() < e.goldChance) {
      this.pickups.push({
        x: e.x + (Math.random() - 0.5) * 18,
        y: e.y + (Math.random() - 0.5) * 18,
        kind: 'gold',
        value: Math.round((e.isElite ? 35 : 5 + Math.random() * 6) * stage.goldMult * diffGoldMult),
        bobOffset: Math.random() * 6,
      });
    }

    // Lowered item drop rate (0.5% normal mobs, 14% elites) so items feel rare & valuable
    const itemDropChance = e.isElite ? 0.14 : 0.005;
    if (Math.random() < itemDropChance) {
      const itemId = this.rollRandomItemId();
      this.pickups.push({
        x: e.x,
        y: e.y,
        kind: 'item',
        value: 1,
        itemId,
        bobOffset: Math.random() * 6,
      });
    }
  }

  // Weighted item roll: Revive Totem is much rarer (~4% base, ~1% if already holding one)
  // vs ~24% each for heal / invincible / freeze / magnet (heal disabled under no_healing Calamity!).
  private rollRandomItemId(): ItemId {
    const alreadyHasRevive = this.items.includes('revive');
    const noHeal = this.hasCalamity('no_healing');
    const weights: Record<ItemId, number> = {
      revive: alreadyHasRevive ? 1 : 4,
      heal: noHeal ? 0 : 24,
      invincible: 24,
      freeze: 24,
      magnet: 24,
    };
    let total = 0;
    for (const id of ITEM_IDS) total += weights[id];
    let r = Math.random() * total;
    for (const id of ITEM_IDS) {
      r -= weights[id];
      if (r <= 0) return id;
    }
    return noHeal ? 'magnet' : 'heal';
  }

  private updatePickups(dt: number) {
    const pickupRadius = this.getPickupRadius();
    const alive: Pickup[] = [];

    for (const p of this.pickups) {
      const dx = this.playerX - p.x;
      const dy = this.playerY - p.y;
      const dist = Math.hypot(dx, dy);

      const partnerDist = Math.hypot(this.partnerX - p.x, this.partnerY - p.y);
      if (this.partnerId === 'lin_dad' && p.kind === 'gold' && partnerDist < 130) {
        p.magnetized = true;
      }

      if (p.kind !== 'item' && p.kind !== 'weapon_chest' && (dist < pickupRadius || p.magnetized)) {
        const pullSpeed = p.magnetized ? 580 : 360;
        if (dist > 1) {
          p.x += (dx / dist) * pullSpeed * dt;
          p.y += (dy / dist) * pullSpeed * dt;
        }
      }

      if (dist < (p.kind === 'weapon_chest' ? 32 : 24)) {
        if (p.kind === 'xp') {
          this.gainXp(Math.round(p.value * this.getXpMult()));
        } else if (p.kind === 'gold') {
          let goldVal = this.synergy.id === 'uncles_party' ? Math.round(p.value * 1.25) : p.value;
          if (this.hasPact('greed_king')) goldVal *= 2;
          this.gold += goldVal;
          soundEngine.playCoin();
          this.addFloatingText(this.playerX, this.playerY - 22, `+${goldVal}G`, '#fde047', 12);
        } else if (p.kind === 'weapon_chest') {
          // Trigger Vampire Survivors-style Slot-Machine Roulette Celebration (1 / 3 / 5-item jackpot)!
          this.openBossChestRoulette();
        } else if (p.kind === 'item' && p.itemId) {
          const emptyIdx = this.items.indexOf(null);
          if (emptyIdx !== -1) {
            this.items[emptyIdx] = p.itemId;
            soundEngine.playPickup();
            this.addFloatingText(this.playerX, this.playerY - 28, `撿到道具！`, '#38bdf8', 14);
          } else {
            this.gold += 25;
            soundEngine.playCoin();
            this.addFloatingText(this.playerX, this.playerY - 28, '道具格滿 +25G', '#fde047', 12);
          }
        }
        continue;
      }

      alive.push(p);
    }

    if (alive.length > 360) {
      // Never evict weapon chests!
      const chests = alive.filter((p) => p.kind === 'weapon_chest');
      const rest = alive.filter((p) => p.kind !== 'weapon_chest').slice(-340);
      this.pickups = rest.concat(chests);
    } else {
      this.pickups = alive;
    }
  }

  private gainXp(amount: number) {
    this.xp += amount;
    while (this.xp >= this.xpToNext) {
      this.xp -= this.xpToNext;
      this.level += 1;
      this.xpToNext = calcNextLevelXp(this.level);

      this.maxHp += 1;
      if (!this.hasCalamity('no_healing')) {
        this.hp = Math.min(this.maxHp, this.hp + 1);
      }

      const diffGoldMult = this.getTotalGoldMult();
      const baseLvGold = Math.round((20 + this.level * 3) * diffGoldMult);
      const lvGold = this.characterId === 'lin_dad' ? Math.round(baseLvGold * 1.1) : baseLvGold;
      this.gold += lvGold;

      soundEngine.playLevelUp();
      this.addFloatingText(this.playerX, this.playerY - 34, `LEVEL UP! +1♥ +${lvGold}G`, '#fde047', 16);
      this.pendingLevelUps += 1;
    }

    if (this.pendingLevelUps > 0 && !this.levelUpChoices) {
      this.openLevelUpModal();
    }
  }

  private openLevelUpModal(customTitle?: string) {
    // 3 choices (2 weapons + 1 item); Lin Salmon passive adds +1 weapon choice (3 weapons + 1 item)
    const weaponChoiceTarget = this.characterId === 'lin_salmon' ? 3 : 2;
    const choices: LevelUpChoice[] = [];
    this.levelUpTitle = customTitle ?? null;

    const ownedMap = new Map<WeaponId, WeaponInstance>();
    for (const w of this.weapons) {
      ownedMap.set(w.id, w);
    }

    const upgradeableOwned = this.weapons
      .filter((w) => w.level < getWeaponMaxLevel(w.id))
      .sort(() => Math.random() - 0.5);

    const usedIds = new Set<WeaponId>();

    if (this.weapons.length >= this.getMaxWeaponSlots()) {
      // All 6 slots full -> only offer upgrades for owned weapons below max level
      for (const w of upgradeableOwned) {
        if (choices.length >= weaponChoiceTarget) break;
        if (usedIds.has(w.id)) continue;
        usedIds.add(w.id);
        const maxLv = getWeaponMaxLevel(w.id);
        choices.push({
          uid: nextUid('choice'),
          weaponId: w.id,
          displayLevel: Math.min(maxLv, w.level + 1),
          isUpgrade: true,
        });
      }
      // If all owned weapons are already max level, fill remaining weapon slots with gold supply packs
      while (choices.length < weaponChoiceTarget) {
        choices.push({
          uid: nextUid('choice'),
          weaponId: BASE_WEAPON_IDS[0],
          displayLevel: 1,
          isBonusGold: true,
          goldAmount: 100 + this.level * 6,
        });
      }
    } else {
      // 1. Offer 1 owned-weapon upgrade (so players can reliably level base weapons to Lv.5 and super weapons to Lv.10!)
      if (upgradeableOwned.length > 0 && Math.random() < 0.78) {
        const target = upgradeableOwned[0];
        const maxLv = getWeaponMaxLevel(target.id);
        usedIds.add(target.id);
        choices.push({
          uid: nextUid('choice'),
          weaponId: target.id,
          displayLevel: Math.min(maxLv, target.level + 1),
          isUpgrade: true,
        });
      }

      // 2. Offer an unowned pair partner of an owned base weapon (~50% chance) to reward paired fusion planning
      const partnerCandidates: WeaponId[] = [];
      for (const w of this.weapons) {
        const pid = WEAPONS[w.id]?.pairPartnerId;
        if (pid && !ownedMap.has(pid) && !usedIds.has(pid)) {
          partnerCandidates.push(pid);
        }
      }
      if (partnerCandidates.length > 0 && choices.length < weaponChoiceTarget && Math.random() < 0.5) {
        const pId = partnerCandidates[Math.floor(Math.random() * partnerCandidates.length)];
        usedIds.add(pId);
        choices.push({ uid: nextUid('choice'), weaponId: pId, displayLevel: 1, isUpgrade: false });
      }

      // 3. Fill remaining weapon slots with unowned base weapons (strict 1-slot-per-weapon uniqueness!)
      const unownedBasePool = BASE_WEAPON_IDS.filter((id) => !ownedMap.has(id) && !usedIds.has(id)).sort(
        () => Math.random() - 0.5
      );
      while (choices.length < weaponChoiceTarget && unownedBasePool.length > 0) {
        const wId = unownedBasePool.pop()!;
        usedIds.add(wId);
        choices.push({ uid: nextUid('choice'), weaponId: wId, displayLevel: 1, isUpgrade: false });
      }

      // 4. Fallback to another upgradeable owned weapon if needed
      for (const w of upgradeableOwned) {
        if (choices.length >= weaponChoiceTarget) break;
        if (usedIds.has(w.id)) continue;
        usedIds.add(w.id);
        const maxLv = getWeaponMaxLevel(w.id);
        choices.push({
          uid: nextUid('choice'),
          weaponId: w.id,
          displayLevel: Math.min(maxLv, w.level + 1),
          isUpgrade: true,
        });
      }
    }

    // Final slot is ALWAYS 1 Item choice (Revive Totem has lowered weighted probability)!
    const pickedItemId = this.rollRandomItemId();
    choices.push({
      uid: nextUid('choice'),
      weaponId: BASE_WEAPON_IDS[0],
      displayLevel: 1,
      isItem: true,
      itemId: pickedItemId,
    });

    this.levelUpChoices = choices;
    this.emitHud();
  }

  private updateEffects(dt: number) {
    this.particles = this.particles.filter((p) => {
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      return p.life > 0;
    });
    this.texts = this.texts.filter((t) => {
      t.life -= dt;
      t.y -= 28 * dt;
      return t.life > 0;
    });
    this.shockwaves = this.shockwaves.filter((s) => {
      s.life -= dt;
      const t = 1 - s.life / s.maxLife;
      s.radius = s.maxRadius * t;
      return s.life > 0;
    });
    this.impactSlashes = this.impactSlashes.filter((s) => {
      s.life -= dt;
      return s.life > 0;
    });
    this.fusionAnims = this.fusionAnims.filter((fa) => {
      fa.elapsed += dt;
      return fa.elapsed < fa.duration;
    });
  }

  private spawnBurst(x: number, y: number, color: string, count: number) {
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 40 + Math.random() * 140;
      this.particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        size: 4 + Math.random() * 4,
        color,
        life: 0.25 + Math.random() * 0.25,
        maxLife: 0.5,
      });
    }
  }

  private addFloatingText(x: number, y: number, text: string, color: string, size = 14) {
    if (this.texts.length > 65) this.texts.shift();
    this.texts.push({ x, y, text, color, life: 0.72, maxLife: 0.72, size });
  }

  private findNearestEnemy(x: number, y: number, maxRange: number): Enemy | null {
    let best: Enemy | null = null;
    let bestDist = maxRange;
    for (const e of this.enemies) {
      const d = Math.hypot(e.x - x, e.y - y);
      if (d < bestDist) {
        bestDist = d;
        best = e;
      }
    }
    return best;
  }

  private render() {
    const ctx = this.ctx;
    const w = this.canvas.width;
    const h = this.canvas.height;
    const stage = STAGES[this.stageId - 1] || STAGES[0];

    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, w, h);

    ctx.save();
    // Completely smooth, rock-steady camera (NO screen shake!)
    const camX = Math.round(this.playerX - w / 2);
    const camY = Math.round(this.playerY - h / 2);

    // 1. Seasonal Minecraft Voxel Ground Tiles (Spring / Summer / Autumn / Winter!)
    const startCol = Math.floor(camX / TILE_SIZE) - 1;
    const endCol = Math.ceil((camX + w) / TILE_SIZE) + 1;
    const startRow = Math.floor(camY / TILE_SIZE) - 1;
    const endRow = Math.ceil((camY + h) / TILE_SIZE) + 1;

    for (let r = startRow; r <= endRow; r++) {
      for (let c = startCol; c <= endCol; c++) {
        const wx = c * TILE_SIZE;
        const wy = r * TILE_SIZE;
        const sx = wx - camX;
        const sy = wy - camY;

        const outOfBounds = !this.isPlayablePoint(wx + TILE_SIZE / 2, wy + TILE_SIZE / 2, 0);
        if (outOfBounds) {
          ctx.fillStyle = (c + r) % 2 === 0 ? '#141720' : '#1b1f2c';
          ctx.fillRect(sx, sy, TILE_SIZE, TILE_SIZE);
          // Subtle raised bedrock block pattern along corridor walls
          ctx.fillStyle = 'rgba(148, 163, 184, 0.08)';
          ctx.fillRect(sx + 2, sy + 2, TILE_SIZE - 4, 4);
          ctx.fillRect(sx + 2, sy + 2, 4, TILE_SIZE - 4);
          continue;
        }

        const tileSeason = this.getSeasonAt(wx, wy);
        const pal = SEASON_PALETTES[tileSeason];
        if (this.stageId === 1) {
          ctx.fillStyle = (c + r) % 2 === 0 ? pal.tileA : pal.tileB;
        } else {
          // Stage 2 (Nether) & Stage 3 (End) keep biome identity while reflecting seasonal accents
          ctx.fillStyle =
            tileSeason === 'winter'
              ? (c + r) % 2 === 0
                ? '#334155'
                : '#1e293b'
              : (c + r) % 2 === 0
              ? stage.tileA
              : stage.tileB;
        }
        ctx.fillRect(sx, sy, TILE_SIZE, TILE_SIZE);

        const hash = Math.abs((c * 73856093) ^ (r * 19349663)) % 17;
        if (hash < 3) {
          ctx.fillStyle = this.stageId === 1 ? pal.accent : tileSeason === 'spring' ? '#f472b6' : tileSeason === 'autumn' ? '#f59e0b' : tileSeason === 'winter' ? '#7dd3fc' : stage.tileAccent;
          ctx.fillRect(sx + (hash + 2) * 8, sy + ((hash * 5) % 4) * 10 + 4, 8, 8);
        }
      }
    }

    ctx.translate(-camX, -camY);

    // Gather visible chunks for floor patches & obstacles
    const minCx = Math.floor((camX - 80) / CHUNK_SIZE);
    const maxCx = Math.floor((camX + w + 80) / CHUNK_SIZE);
    const minCy = Math.floor((camY - 80) / CHUNK_SIZE);
    const maxCy = Math.floor((camY + h + 80) / CHUNK_SIZE);
    const visibleChunks: WorldChunk[] = [];
    for (let cy = minCy; cy <= maxCy; cy++) {
      for (let cx = minCx; cx <= maxCx; cx++) {
        visibleChunks.push(this.getChunk(cx, cy));
      }
    }

    // 1.5 Diverse Seasonal Floor Patches (Flower beds, Wheat fields, Ice lakes, Campfires, Ancient plazas!)
    const nowSec = Date.now() / 1000;
    for (const ch of visibleChunks) {
      for (const p of ch.patches) {
        if (p.kind === 'water') {
          ctx.fillStyle = '#0284c7';
          ctx.fillRect(p.x, p.y, p.w, p.h);
          ctx.strokeStyle = '#38bdf8';
          ctx.lineWidth = 3;
          ctx.strokeRect(p.x + 3, p.y + 3, p.w - 6, p.h - 6);
          // Subtle calm water ripples
          ctx.fillStyle = 'rgba(186, 230, 253, 0.35)';
          ctx.fillRect(p.x + 14, p.y + 18, 18, 3);
          ctx.fillRect(p.x + p.w - 34, p.y + p.h - 20, 20, 3);
        } else if (p.kind === 'path') {
          ctx.fillStyle = '#9ca3af';
          ctx.fillRect(p.x, p.y, p.w, p.h);
          ctx.strokeStyle = '#6b7280';
          ctx.lineWidth = 2;
          ctx.strokeRect(p.x, p.y, p.w, p.h);
        } else if (p.kind === 'flower_bed') {
          ctx.fillStyle = 'rgba(74, 222, 128, 0.28)';
          ctx.fillRect(p.x, p.y, p.w, p.h);
          const cols = Math.max(2, Math.floor(p.w / 28));
          const rows = Math.max(2, Math.floor(p.h / 28));
          const flowerColors = ['#f472b6', '#fde047', '#ffffff', '#c084fc'];
          for (let fy = 0; fy < rows; fy++) {
            for (let fx = 0; fx < cols; fx++) {
              const bx = p.x + 14 + fx * 28;
              const by = p.y + 14 + fy * 28;
              ctx.fillStyle = '#15803d';
              ctx.fillRect(bx - 1, by, 2, 6);
              ctx.fillStyle = flowerColors[(fx * 3 + fy * 5) % flowerColors.length];
              ctx.fillRect(bx - 3, by - 3, 6, 6);
            }
          }
        } else if (p.kind === 'wheat_field') {
          ctx.fillStyle = '#a16207';
          ctx.fillRect(p.x, p.y, p.w, p.h);
          ctx.fillStyle = '#eab308';
          for (let wy = p.y + 6; wy < p.y + p.h - 6; wy += 14) {
            ctx.fillRect(p.x + 5, wy, p.w - 10, 6);
          }
          ctx.strokeStyle = '#78350f';
          ctx.lineWidth = 2;
          ctx.strokeRect(p.x, p.y, p.w, p.h);
        } else if (p.kind === 'ice_lake') {
          ctx.fillStyle = '#7dd3fc';
          ctx.fillRect(p.x, p.y, p.w, p.h);
          ctx.fillStyle = 'rgba(240, 249, 255, 0.55)';
          ctx.fillRect(p.x + 8, p.y + 8, p.w - 16, 6);
          ctx.fillRect(p.x + 14, p.y + p.h - 20, p.w * 0.45, 4);
          ctx.strokeStyle = '#e0f2fe';
          ctx.lineWidth = 3;
          ctx.strokeRect(p.x + 2, p.y + 2, p.w - 4, p.h - 4);
        } else if (p.kind === 'ancient_plaza') {
          ctx.fillStyle = '#475569';
          ctx.fillRect(p.x, p.y, p.w, p.h);
          ctx.strokeStyle = '#94a3b8';
          ctx.lineWidth = 2;
          ctx.strokeRect(p.x + 4, p.y + 4, p.w - 8, p.h - 8);
          ctx.strokeStyle = '#334155';
          for (let px = p.x + 24; px < p.x + p.w; px += 24) {
            ctx.beginPath();
            ctx.moveTo(px, p.y);
            ctx.lineTo(px, p.y + p.h);
            ctx.stroke();
          }
          for (let py = p.y + 24; py < p.y + p.h; py += 24) {
            ctx.beginPath();
            ctx.moveTo(p.x, py);
            ctx.lineTo(p.x + p.w, py);
            ctx.stroke();
          }
        } else if (p.kind === 'campfire_pad') {
          const cx = p.x + p.w / 2;
          const cy = p.y + p.h / 2;
          // Soft warm healing glow
          const glow = ctx.createRadialGradient(cx, cy, 6, cx, cy, p.w * 0.65);
          glow.addColorStop(0, 'rgba(251, 146, 60, 0.35)');
          glow.addColorStop(1, 'rgba(251, 146, 60, 0)');
          ctx.fillStyle = glow;
          ctx.beginPath();
          ctx.arc(cx, cy, p.w * 0.65, 0, Math.PI * 2);
          ctx.fill();
          // Stone ring
          ctx.strokeStyle = '#64748b';
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.arc(cx, cy, 20, 0, Math.PI * 2);
          ctx.stroke();
          // Crossed pixel logs
          ctx.fillStyle = '#78350f';
          ctx.fillRect(cx - 12, cy + 2, 24, 5);
          ctx.fillRect(cx - 9, cy - 3, 18, 5);
          // Gentle warm flame
          const fH = 11 + Math.sin(nowSec * 3.5) * 2;
          ctx.fillStyle = '#f97316';
          ctx.beginPath();
          ctx.moveTo(cx - 8, cy + 2);
          ctx.lineTo(cx, cy - fH);
          ctx.lineTo(cx + 8, cy + 2);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = '#fde047';
          ctx.beginPath();
          ctx.moveTo(cx - 4, cy + 2);
          ctx.lineTo(cx, cy - fH * 0.6);
          ctx.lineTo(cx + 4, cy + 2);
          ctx.closePath();
          ctx.fill();
        } else if (p.kind === 'soulsand') {
          ctx.fillStyle = '#3f2e21';
          ctx.fillRect(p.x, p.y, p.w, p.h);
          ctx.strokeStyle = '#5c4033';
          ctx.lineWidth = 3;
          ctx.strokeRect(p.x + 2, p.y + 2, p.w - 4, p.h - 4);
        } else if (p.kind === 'lava') {
          ctx.fillStyle = '#ea580c';
          ctx.fillRect(p.x, p.y, p.w, p.h);
          ctx.fillStyle = '#facc15';
          ctx.fillRect(p.x + 12, p.y + 12, p.w - 24, p.h - 24);
        } else if (p.kind === 'speedpad') {
          ctx.fillStyle = 'rgba(56, 189, 248, 0.32)';
          ctx.fillRect(p.x, p.y, p.w, p.h);
          ctx.strokeStyle = '#7dd3fc';
          ctx.lineWidth = 3;
          ctx.strokeRect(p.x + 2, p.y + 2, p.w - 4, p.h - 4);
        } else if (p.kind === 'wood_bridge') {
          // Pixel wooden plank bridge with side railings over water!
          ctx.fillStyle = '#92400e';
          ctx.fillRect(p.x, p.y, p.w, p.h);
          const horiz = p.w >= p.h;
          ctx.fillStyle = '#b45309';
          if (horiz) {
            for (let bx = p.x + 4; bx < p.x + p.w - 4; bx += 12) {
              ctx.fillRect(bx, p.y + 4, 8, p.h - 8);
            }
            ctx.fillStyle = '#451a03';
            ctx.fillRect(p.x, p.y, p.w, 4);
            ctx.fillRect(p.x, p.y + p.h - 4, p.w, 4);
          } else {
            for (let by = p.y + 4; by < p.y + p.h - 4; by += 12) {
              ctx.fillRect(p.x + 4, by, p.w - 8, 8);
            }
            ctx.fillStyle = '#451a03';
            ctx.fillRect(p.x, p.y, 4, p.h);
            ctx.fillRect(p.x + p.w - 4, p.y, 4, p.h);
          }
        } else if (p.kind === 'ender_portal') {
          // Swirling soft purple Ender Warp Portal
          const cx = p.x + p.w / 2;
          const cy = p.y + p.h / 2;
          const r = Math.min(p.w, p.h) * 0.45;
          ctx.fillStyle = '#1e1b4b';
          ctx.fillRect(p.x, p.y, p.w, p.h);
          ctx.strokeStyle = '#a855f7';
          ctx.lineWidth = 3;
          ctx.strokeRect(p.x + 2, p.y + 2, p.w - 4, p.h - 4);
          const pg = ctx.createRadialGradient(cx, cy, 4, cx, cy, r);
          pg.addColorStop(0, '#f0abfc');
          pg.addColorStop(0.55, '#9333ea');
          pg.addColorStop(1, 'rgba(30, 27, 75, 0)');
          ctx.fillStyle = pg;
          ctx.beginPath();
          ctx.arc(cx, cy, r, 0, Math.PI * 2);
          ctx.fill();
          ctx.save();
          ctx.strokeStyle = '#e9d5ff';
          ctx.lineWidth = 2;
          ctx.setLineDash([5, 6]);
          ctx.beginPath();
          ctx.arc(cx, cy, r * 0.72, nowSec * 1.1, nowSec * 1.1 + Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        } else if (p.kind === 'village_shrine') {
          // Cozy Minecraft Village Shrine Plaza with cobblestone border & central golden altar
          ctx.fillStyle = '#64748b';
          ctx.fillRect(p.x, p.y, p.w, p.h);
          ctx.fillStyle = '#94a3b8';
          ctx.fillRect(p.x + 8, p.y + 8, p.w - 16, p.h - 16);
          ctx.strokeStyle = '#334155';
          ctx.lineWidth = 3;
          ctx.strokeRect(p.x + 2, p.y + 2, p.w - 4, p.h - 4);
          // 4 corner wooden pillars
          ctx.fillStyle = '#78350f';
          ctx.fillRect(p.x + 10, p.y + 10, 12, 12);
          ctx.fillRect(p.x + p.w - 22, p.y + 10, 12, 12);
          ctx.fillRect(p.x + 10, p.y + p.h - 22, 12, 12);
          ctx.fillRect(p.x + p.w - 22, p.y + p.h - 22, 12, 12);
          // Central warm golden carpet & lantern emblem
          const cx = p.x + p.w / 2;
          const cy = p.y + p.h / 2;
          ctx.fillStyle = '#b91c1c';
          ctx.fillRect(cx - 22, cy - 22, 44, 44);
          ctx.strokeStyle = '#facc15';
          ctx.lineWidth = 2;
          ctx.strokeRect(cx - 22, cy - 22, 44, 44);
          ctx.fillStyle = '#fde047';
          ctx.fillRect(cx - 6, cy - 6, 12, 12);
        } else if (p.kind === 'chorus') {
          ctx.fillStyle = 'rgba(147, 51, 234, 0.35)';
          ctx.fillRect(p.x, p.y, p.w, p.h);
        }
      }
    }

    // 1.7 Non-Blocking Seasonal Scenery Props (Tulips, Sunflowers, Pumpkins, Snowmen, Lanterns, Lilypads!)
    for (const ch of visibleChunks) {
      for (const pr of ch.props) {
        const px = pr.x;
        const py = pr.y;
        if (pr.kind === 'tulip') {
          ctx.fillStyle = '#15803d';
          ctx.fillRect(px - 1, py - 2, 2, 8);
          ctx.fillStyle = pr.variant === 0 ? '#f472b6' : pr.variant === 1 ? '#fde047' : '#fb7185';
          ctx.fillRect(px - 4, py - 7, 8, 6);
        } else if (pr.kind === 'sunflower') {
          ctx.fillStyle = '#15803d';
          ctx.fillRect(px - 1.5, py - 4, 3, 12);
          ctx.fillStyle = '#facc15';
          ctx.fillRect(px - 6, py - 12, 12, 10);
          ctx.fillStyle = '#78350f';
          ctx.fillRect(px - 3, py - 9, 6, 4);
        } else if (pr.kind === 'mushroom') {
          ctx.fillStyle = '#f8fafc';
          ctx.fillRect(px - 2, py, 4, 6);
          ctx.fillStyle = pr.variant === 0 ? '#ef4444' : '#a16207';
          ctx.fillRect(px - 6, py - 5, 12, 6);
          if (pr.variant === 0) {
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(px - 3, py - 3, 2, 2);
            ctx.fillRect(px + 2, py - 4, 2, 2);
          }
        } else if (pr.kind === 'pumpkin') {
          ctx.fillStyle = '#ea580c';
          ctx.fillRect(px - 7, py - 6, 14, 12);
          ctx.fillStyle = '#15803d';
          ctx.fillRect(px - 2, py - 9, 4, 3);
          ctx.fillStyle = '#fde047';
          ctx.fillRect(px - 4, py - 2, 3, 3);
          ctx.fillRect(px + 1, py - 2, 3, 3);
          ctx.fillRect(px - 3, py + 2, 6, 2);
        } else if (pr.kind === 'haybale') {
          ctx.fillStyle = '#ca8a04';
          ctx.fillRect(px - 9, py - 6, 18, 12);
          ctx.fillStyle = '#dc2626';
          ctx.fillRect(px - 9, py - 1, 18, 2);
          ctx.strokeStyle = '#854d0e';
          ctx.lineWidth = 1.5;
          ctx.strokeRect(px - 9, py - 6, 18, 12);
        } else if (pr.kind === 'snowman') {
          ctx.fillStyle = '#f8fafc';
          ctx.fillRect(px - 6, py, 12, 10);
          ctx.fillRect(px - 5, py - 9, 10, 9);
          ctx.fillStyle = '#f97316';
          ctx.fillRect(px, py - 5, 5, 2);
          ctx.fillStyle = '#0f172a';
          ctx.fillRect(px - 3, py - 7, 2, 2);
          ctx.fillRect(px + 1, py - 7, 2, 2);
        } else if (pr.kind === 'ice_crystal') {
          ctx.fillStyle = '#38bdf8';
          ctx.beginPath();
          ctx.moveTo(px, py - 12);
          ctx.lineTo(px + 6, py + 2);
          ctx.lineTo(px - 6, py + 2);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = '#e0f2fe';
          ctx.fillRect(px - 1, py - 8, 2, 7);
        } else if (pr.kind === 'lantern') {
          ctx.fillStyle = '#475569';
          ctx.fillRect(px - 4, py - 10, 8, 14);
          ctx.fillStyle = '#fde047';
          ctx.fillRect(px - 2.5, py - 7, 5, 6);
          ctx.fillStyle = 'rgba(253, 224, 71, 0.22)';
          ctx.beginPath();
          ctx.arc(px, py - 4, 14, 0, Math.PI * 2);
          ctx.fill();
        } else if (pr.kind === 'stump') {
          ctx.fillStyle = '#78350f';
          ctx.fillRect(px - 7, py - 4, 14, 9);
          ctx.fillStyle = '#d6a26c';
          ctx.fillRect(px - 5, py - 5, 10, 4);
        } else if (pr.kind === 'lilypad') {
          ctx.fillStyle = '#16a34a';
          ctx.beginPath();
          ctx.arc(px, py, 8, 0.25, Math.PI * 2 - 0.25);
          ctx.lineTo(px, py);
          ctx.closePath();
          ctx.fill();
        }
      }
    }

    // 2. Ground Burning / Frost / Holy Water / La Borra Pools (Soft radial gradient + gentle rising bubbles)
    for (const z of this.groundZones) {
      ctx.save();
      const fade = Math.min(1, z.life / Math.max(0.2, z.maxLife * 0.35));
      const g = ctx.createRadialGradient(z.x, z.y, z.radius * 0.12, z.x, z.y, z.radius);
      g.addColorStop(0, z.color);
      g.addColorStop(0.75, z.color);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.globalAlpha = (z.pullTowardPlayer ? 0.36 : 0.28) * fade;
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(z.x, z.y, z.radius, 0, Math.PI * 2);
      ctx.fill();

      ctx.globalAlpha = (z.pullTowardPlayer ? 0.62 : 0.42) * fade;
      ctx.strokeStyle = z.pullTowardPlayer ? '#fef08a' : z.slow ? '#bef264' : '#fde68a';
      ctx.lineWidth = z.pullTowardPlayer ? 2.4 : 1.8;
      ctx.setLineDash([7, 6]);
      ctx.beginPath();
      ctx.arc(z.x, z.y, z.radius * 0.94, 0, Math.PI * 2);
      ctx.stroke();
      if (z.pullTowardPlayer) {
        ctx.globalAlpha = 0.42 * fade;
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.4;
        ctx.setLineDash([]);
        ctx.beginPath();
        ctx.arc(z.x, z.y, z.radius * 0.58, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.setLineDash([]);

      // 3 gentle floating bubbles/embers inside zone (slow, calming motion)
      ctx.fillStyle = z.slow ? '#d9f99d' : '#fef08a';
      ctx.globalAlpha = 0.48 * fade;
      for (let b = 0; b < 3; b++) {
        const ang = nowSec * 0.9 + b * 2.1 + z.x * 0.01;
        const br = z.radius * (0.28 + (b % 3) * 0.2);
        const bx = z.x + Math.cos(ang) * br;
        const by = z.y + Math.sin(ang) * br - ((nowSec * 14 + b * 9) % 14);
        ctx.beginPath();
        ctx.arc(bx, by, z.slow ? 3.5 : 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // 3. Garlic-style Gravity Aura (Slow, calming breathing gradient)
    const aura = this.getGarlicAuraSpec();
    if (aura) {
      ctx.save();
      const pulse = 0.12 + Math.sin(nowSec * 2.4) * 0.03;
      const g = ctx.createRadialGradient(
        this.playerX,
        this.playerY,
        aura.radius * 0.25,
        this.playerX,
        this.playerY,
        aura.radius
      );
      g.addColorStop(0, 'rgba(255,255,255,0)');
      g.addColorStop(1, aura.color);
      ctx.fillStyle = g;
      ctx.globalAlpha = pulse;
      ctx.beginPath();
      ctx.arc(this.playerX, this.playerY, aura.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 0.36;
      ctx.strokeStyle = aura.color;
      ctx.lineWidth = 2.2;
      ctx.setLineDash([10, 8]);
      ctx.stroke();
      ctx.restore();
    }

    // 4. Solid Seasonal Minecraft Obstacles (Sakura, Oak, Maple, Snow Pine, Ice, Ruins, Pillars)
    for (const ch of visibleChunks) {
      for (const o of ch.obstacles) {
        drawObstacleSprite(ctx, o.kind, o.x, o.y, o.w, o.h);
      }
    }

    // 4.2 Explodable Wild TNT Barrels (Shoot or lure monsters near to trigger chain explosions!)
    for (const ch of visibleChunks) {
      for (const b of ch.barrels) {
        if (this.explodedBarrels.has(b.uid)) continue;
        ctx.save();
        ctx.fillStyle = 'rgba(2, 6, 23, 0.35)';
        ctx.beginPath();
        ctx.ellipse(b.x, b.y + 13, 12, 4, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#dc2626';
        ctx.strokeStyle = '#450a0a';
        ctx.lineWidth = 2;
        ctx.fillRect(b.x - 11, b.y - 11, 22, 22);
        ctx.strokeRect(b.x - 11, b.y - 11, 22, 22);
        ctx.fillStyle = '#f8fafc';
        ctx.fillRect(b.x - 11, b.y - 4, 22, 8);
        ctx.fillStyle = '#111827';
        ctx.font = 'bold 8px monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('TNT', b.x, b.y + 0.5);
        // Gentle fuse & warm spark
        ctx.fillStyle = '#fde047';
        ctx.beginPath();
        ctx.arc(b.x + 2, b.y - 14, 3, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }

    // 4.25 Breakable Treasure Crates, Spring Jump Pads & Prism Refraction Pillars!
    for (const ch of visibleChunks) {
      // Breakable Treasure Crates (📦)
      for (const c of ch.crates) {
        if (this.brokenCrates.has(c.uid)) continue;
        ctx.save();
        ctx.fillStyle = 'rgba(2, 6, 23, 0.3)';
        ctx.beginPath();
        ctx.ellipse(c.x, c.y + 12, 11, 4, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#a1622e';
        ctx.strokeStyle = '#2c1c12';
        ctx.lineWidth = 2;
        ctx.fillRect(c.x - 10, c.y - 10, 20, 20);
        ctx.strokeRect(c.x - 10, c.y - 10, 20, 20);
        // Diagonal plank & gold metal corner bands
        ctx.strokeStyle = '#e5a93c';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(c.x - 9, c.y - 9);
        ctx.lineTo(c.x + 9, c.y + 9);
        ctx.moveTo(c.x - 10, c.y);
        ctx.lineTo(c.x + 10, c.y);
        ctx.stroke();
        ctx.fillStyle = '#fde047';
        ctx.fillRect(c.x - 2, c.y - 2, 4, 4);
        ctx.restore();
      }

      // Spring Jump Pads (🌀)
      for (const jp of ch.jumpPads) {
        const onCd = this.jumpPadCooldowns.has(jp.uid);
        ctx.save();
        ctx.globalAlpha = onCd ? 0.42 : 0.92;
        ctx.fillStyle = 'rgba(14, 165, 233, 0.22)';
        ctx.beginPath();
        ctx.arc(jp.x, jp.y, 19, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#0284c7';
        ctx.strokeStyle = '#e0f2fe';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(jp.x, jp.y, 14, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        // Pulsing upward launch chevrons
        const lift = onCd ? 0 : Math.sin(nowSec * 6) * 2.5;
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(jp.x - 6, jp.y + 3 - lift);
        ctx.lineTo(jp.x, jp.y - 4 - lift);
        ctx.lineTo(jp.x + 6, jp.y + 3 - lift);
        ctx.stroke();
        ctx.restore();
      }

      // Prism Crystal Refraction Pillars (💎)
      for (const pr of ch.prismPillars) {
        ctx.save();
        const glow = 0.24 + Math.sin(nowSec * 3.5 + pr.x) * 0.08;
        ctx.fillStyle = `rgba(56, 189, 248, ${glow})`;
        ctx.beginPath();
        ctx.arc(pr.x, pr.y, 24, 0, Math.PI * 2);
        ctx.fill();
        // Pedestal + faceted diamond crystal
        ctx.fillStyle = '#334155';
        ctx.fillRect(pr.x - 11, pr.y + 5, 22, 8);
        ctx.fillStyle = '#38bdf8';
        ctx.strokeStyle = '#e0f2fe';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(pr.x, pr.y - 18);
        ctx.lineTo(pr.x + 11, pr.y - 2);
        ctx.lineTo(pr.x + 7, pr.y + 8);
        ctx.lineTo(pr.x - 7, pr.y + 8);
        ctx.lineTo(pr.x - 11, pr.y - 2);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.moveTo(pr.x, pr.y - 13);
        ctx.lineTo(pr.x + 4, pr.y - 2);
        ctx.lineTo(pr.x, pr.y + 4);
        ctx.lineTo(pr.x - 4, pr.y - 2);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
    }

    // 4.28 Seasonal Weather World Features (Autumn Vortexes & Winter Warm Campfires)
    if (this.activeWeather) {
      for (const v of this.activeWeather.vortexes) {
        ctx.save();
        ctx.translate(v.x, v.y);
        ctx.rotate(nowSec * 1.8);
        ctx.strokeStyle = 'rgba(251, 146, 60, 0.45)';
        ctx.lineWidth = 3;
        ctx.setLineDash([14, 10]);
        ctx.beginPath();
        ctx.arc(0, 0, v.radius * 0.55, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = 'rgba(250, 204, 21, 0.32)';
        ctx.beginPath();
        ctx.arc(0, 0, v.radius * 0.9, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();
      }
      for (const cf of this.activeWeather.campfires) {
        ctx.save();
        const cg = ctx.createRadialGradient(cf.x, cf.y, 8, cf.x, cf.y, 108);
        cg.addColorStop(0, 'rgba(251, 146, 60, 0.34)');
        cg.addColorStop(0.65, 'rgba(249, 115, 22, 0.14)');
        cg.addColorStop(1, 'rgba(249, 115, 22, 0)');
        ctx.fillStyle = cg;
        ctx.beginPath();
        ctx.arc(cf.x, cf.y, 108, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(253, 186, 116, 0.55)';
        ctx.lineWidth = 2;
        ctx.setLineDash([8, 6]);
        ctx.stroke();
        ctx.setLineDash([]);
        // Logs & warm dancing flame
        ctx.fillStyle = '#78350f';
        ctx.fillRect(cf.x - 12, cf.y + 2, 24, 6);
        ctx.fillStyle = '#f97316';
        ctx.beginPath();
        ctx.arc(cf.x, cf.y - 3, 9 + Math.sin(nowSec * 9) * 1.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fef08a';
        ctx.beginPath();
        ctx.arc(cf.x, cf.y - 5, 4.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.font = '900 10px "Noto Sans TC", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#fed7aa';
        ctx.fillText('🔥 暖營火 (+25%攻/回血)', cf.x, cf.y - 20);
        ctx.restore();
      }
    }

    // 4.30 Timed Dynamic Map Event (Capture Ring / Challenge Obelisk / Wandering Merchant)
    if (this.activeMapEvent) {
      const ev = this.activeMapEvent;
      const pct = Math.min(1, ev.progress / Math.max(0.01, ev.targetProgress));
      const col =
        ev.kind === 'capture_ring' ? '#a855f7' : ev.kind === 'challenge_obelisk' ? '#ef4444' : '#facc15';
      ctx.save();
      ctx.fillStyle = col;
      ctx.globalAlpha = 0.14;
      ctx.beginPath();
      ctx.arc(ev.x, ev.y, ev.radius, 0, Math.PI * 2);
      ctx.fill();

      ctx.globalAlpha = 0.72;
      ctx.strokeStyle = col;
      ctx.lineWidth = 3;
      ctx.setLineDash([10, 7]);
      ctx.beginPath();
      ctx.arc(ev.x, ev.y, ev.radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      // Progress arc around the ring!
      if (pct > 0.01) {
        ctx.globalAlpha = 0.95;
        ctx.strokeStyle = '#fef08a';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.arc(ev.x, ev.y, ev.radius + 4, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * pct);
        ctx.stroke();
      }

      // Center landmark icon + clear label
      ctx.globalAlpha = 1;
      ctx.font = '900 12px "Noto Sans TC", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#0f172a';
      const label =
        ev.kind === 'capture_ring'
          ? `🔮 守護光圈 (${Math.round(pct * 100)}%)`
          : ev.kind === 'challenge_obelisk'
          ? ev.active
            ? `⚔️ 挑戰進行中 (${Math.ceil(ev.targetProgress - ev.progress)}s)`
            : '⚔️ 狂暴挑戰碑 (踩踏啟動)'
          : `🏕️ 流浪商人 (150G: +2♥ 攻+8%)`;
      ctx.fillText(label, ev.x + 1, ev.y - ev.radius - 9);
      ctx.fillStyle = '#fef08a';
      ctx.fillText(label, ev.x, ev.y - ev.radius - 10);
      ctx.restore();
    }

    // 4.32 Boss Arena Tactical Perimeter & Rune Stone Pillars!
    if (this.bossArena) {
      const ar = this.bossArena;
      ctx.save();
      ctx.strokeStyle = ar.color;
      ctx.globalAlpha = 0.55;
      ctx.lineWidth = 5;
      ctx.setLineDash([18, 10]);
      ctx.beginPath();
      ctx.arc(ar.cx, ar.cy, ar.radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.globalAlpha = 1;
      for (const pl of ar.pillars) {
        // Carved tactical Boss Arena pillar with glowing rune cap
        ctx.fillStyle = '#334155';
        ctx.strokeStyle = ar.color;
        ctx.lineWidth = 2.5;
        ctx.fillRect(pl.x, pl.y, pl.w, pl.h);
        ctx.strokeRect(pl.x, pl.y, pl.w, pl.h);
        ctx.fillStyle = '#475569';
        ctx.fillRect(pl.x + 5, pl.y + 5, pl.w - 10, pl.h - 10);
        ctx.fillStyle = ar.color;
        ctx.beginPath();
        ctx.arc(pl.x + pl.w / 2, pl.y + pl.h / 2, 6, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // 4.4 High-Risk / High-Reward Devil's Pact Altars (😈 惡魔契約祭壇)
    for (const ch of visibleChunks) {
      const altar = ch.altar;
      if (!altar || this.usedAltars.has(altar.uid)) continue;
      const pulse = 0.72 + Math.sin(nowSec * 3.2 + altar.x * 0.01) * 0.18;
      ctx.save();
      // Soft dark-crimson aura
      const ag = ctx.createRadialGradient(altar.x, altar.y, 4, altar.x, altar.y, 42);
      ag.addColorStop(0, 'rgba(244, 63, 94, 0.45)');
      ag.addColorStop(0.55, 'rgba(147, 51, 234, 0.25)');
      ag.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = ag;
      ctx.beginPath();
      ctx.arc(altar.x, altar.y, 42, 0, Math.PI * 2);
      ctx.fill();

      // Obsidian pedestal + crimson rune border
      ctx.fillStyle = '#181024';
      ctx.fillRect(altar.x - 18, altar.y - 4, 36, 16);
      ctx.strokeStyle = '#f43f5e';
      ctx.lineWidth = 2;
      ctx.strokeRect(altar.x - 18, altar.y - 4, 36, 16);

      // Pulsing outer rune ring
      ctx.globalAlpha = pulse * 0.75;
      ctx.strokeStyle = '#c084fc';
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.arc(altar.x, altar.y, 28, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      // Floating Devil Emblem & Label
      ctx.globalAlpha = 1;
      ctx.font = '20px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('😈', altar.x, altar.y - 16 + Math.sin(nowSec * 2.8) * 3);
      ctx.font = '900 10px "Noto Sans TC", sans-serif';
      ctx.fillStyle = '#fda4af';
      ctx.fillText('惡魔契約祭壇', altar.x, altar.y + 22);
      ctx.restore();
    }

    // 4.5 Hidden Map Secret Shrines (Soft glowing collectible relics scattered across the 4-season world!)
    let nearestSecret: { x: number; y: number; dist: number; color: string } | null = null;
    for (const ch of visibleChunks) {
      const sec = ch.secret;
      if (!sec || this.collectedSecrets.has(sec.uid)) continue;
      const def = HIDDEN_SECRETS[sec.secretId];
      if (!def) continue;

      const sDist = Math.hypot(sec.x - this.playerX, sec.y - this.playerY);
      if (sDist < 540 && (!nearestSecret || sDist < nearestSecret.dist)) {
        nearestSecret = { x: sec.x, y: sec.y, dist: sDist, color: def.color };
      }

      const bob = Math.sin(nowSec * 2.6 + sec.x * 0.02) * 3;
      ctx.save();
      // Soft radial aura
      const sg = ctx.createRadialGradient(sec.x, sec.y, 4, sec.x, sec.y, 32);
      sg.addColorStop(0, def.accentColor);
      sg.addColorStop(0.5, def.color);
      sg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.globalAlpha = 0.34;
      ctx.fillStyle = sg;
      ctx.beginPath();
      ctx.arc(sec.x, sec.y, 32, 0, Math.PI * 2);
      ctx.fill();

      // Ancient stone pedestal
      ctx.globalAlpha = 0.95;
      ctx.fillStyle = '#334155';
      ctx.fillRect(sec.x - 14, sec.y + 4, 28, 10);
      ctx.fillStyle = '#64748b';
      ctx.fillRect(sec.x - 11, sec.y + 1, 22, 4);
      ctx.strokeStyle = def.color;
      ctx.lineWidth = 1.5;
      ctx.strokeRect(sec.x - 14, sec.y + 4, 28, 10);

      // Gentle dashed ring
      ctx.globalAlpha = 0.5;
      ctx.setLineDash([4, 5]);
      ctx.beginPath();
      ctx.arc(sec.x, sec.y, 22, nowSec * 0.6, nowSec * 0.6 + Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      // Floating relic icon & subtle label when close
      ctx.globalAlpha = 1;
      ctx.font = '18px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(def.icon, sec.x, sec.y - 6 + bob);
      if (sDist < 260) {
        ctx.font = 'bold 10px monospace';
        ctx.fillStyle = '#0f172a';
        ctx.fillText(`✨${def.name}`, sec.x + 1, sec.y - 25 + bob);
        ctx.fillStyle = def.accentColor;
        ctx.fillText(`✨${def.name}`, sec.x, sec.y - 26 + bob);
      }
      ctx.restore();
    }

    // Subtle exploration compass arrow near player when a hidden secret is within 540px
    if (nearestSecret && nearestSecret.dist > 56) {
      const ang = Math.atan2(nearestSecret.y - this.playerY, nearestSecret.x - this.playerX);
      const ax = this.playerX + Math.cos(ang) * 48;
      const ay = this.playerY + Math.sin(ang) * 48;
      ctx.save();
      ctx.translate(ax, ay);
      ctx.rotate(ang);
      ctx.globalAlpha = 0.65;
      ctx.fillStyle = nearestSecret.color;
      ctx.beginPath();
      ctx.moveTo(8, 0);
      ctx.lineTo(-5, -5);
      ctx.lineTo(-2, 0);
      ctx.lineTo(-5, 5);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // 5. Shockwaves (Soft smooth fade)
    for (const s of this.shockwaves) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, s.life / s.maxLife) * 0.45;
      ctx.strokeStyle = s.color;
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // 5b. Distinct Super Weapon Auto-Fusion Animations (12 unique themes, smooth & eye-friendly!)
    for (const fa of this.fusionAnims) {
      const p = Math.min(1, fa.elapsed / fa.duration);
      const easeOut = 1 - Math.pow(1 - p, 3);
      const fade = p < 0.15 ? p / 0.15 : p > 0.72 ? Math.max(0, (1 - p) / 0.28) : 1;
      const cx = this.playerX;
      const cy = this.playerY;

      ctx.save();
      ctx.translate(cx, cy);
      ctx.globalAlpha = fade * 0.85;

      // Soft ambient aura backdrop
      const auraR = 30 + easeOut * 145;
      const grad = ctx.createRadialGradient(0, 0, 6, 0, 0, auraR);
      grad.addColorStop(0, `${fa.accent}44`);
      grad.addColorStop(0.55, `${fa.color}28`);
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(0, 0, auraR, 0, Math.PI * 2);
      ctx.fill();

      switch (fa.style) {
        case 'plasma_cross': {
          // Twin neon plasma cross-slashes rotating smoothly
          ctx.rotate(easeOut * 0.65);
          const len = 35 + easeOut * 165;
          for (let i = 0; i < 4; i++) {
            ctx.rotate(Math.PI / 2);
            ctx.strokeStyle = i % 2 === 0 ? fa.color : fa.accent;
            ctx.lineWidth = 7 * (1 - p * 0.45);
            ctx.beginPath();
            ctx.moveTo(-len, 0);
            ctx.lineTo(len, 0);
            ctx.stroke();
          }
          ctx.strokeStyle = fa.accent;
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(0, 0, 26 + easeOut * 115, 0, Math.PI * 2);
          ctx.stroke();
          break;
        }
        case 'frostfire_vortex': {
          // Twin fire & frost spiral arms
          for (let arm = 0; arm < 2; arm++) {
            ctx.strokeStyle = arm === 0 ? '#ff6b6b' : '#38bdf8';
            ctx.lineWidth = 5;
            ctx.beginPath();
            for (let step = 0; step <= 26; step++) {
              const t = step / 26;
              const ang = arm * Math.PI + t * Math.PI * 3.2 + p * 5.2;
              const r = t * (35 + easeOut * 135);
              const px = Math.cos(ang) * r;
              const py = Math.sin(ang) * r;
              if (step === 0) ctx.moveTo(px, py);
              else ctx.lineTo(px, py);
            }
            ctx.stroke();
          }
          break;
        }
        case 'nuke_ring': {
          // Expanding radioactive hex ring + inner core
          for (let ring = 0; ring < 2; ring++) {
            const rr = 28 + easeOut * (ring === 0 ? 155 : 95);
            ctx.strokeStyle = ring === 0 ? fa.color : fa.accent;
            ctx.lineWidth = ring === 0 ? 5 : 3;
            ctx.beginPath();
            for (let k = 0; k <= 6; k++) {
              const a = (k * Math.PI) / 3 + p * (ring === 0 ? 1.4 : -1.8);
              const px = Math.cos(a) * rr;
              const py = Math.sin(a) * rr;
              if (k === 0) ctx.moveTo(px, py);
              else ctx.lineTo(px, py);
            }
            ctx.stroke();
          }
          break;
        }
        case 'void_collapse': {
          // Gravity implosion -> expanding cyan-purple shock rings
          const implR = p < 0.35 ? 120 * (1 - p / 0.35) + 18 : 18 + ((p - 0.35) / 0.65) * 155;
          ctx.strokeStyle = fa.color;
          ctx.lineWidth = 5;
          ctx.beginPath();
          ctx.arc(0, 0, implR, 0, Math.PI * 2);
          ctx.stroke();
          for (let k = 0; k < 8; k++) {
            const a = (Math.PI * 2 * k) / 8 + p * 2.4;
            ctx.fillStyle = fa.accent;
            ctx.beginPath();
            ctx.arc(Math.cos(a) * implR, Math.sin(a) * implR, 5, 0, Math.PI * 2);
            ctx.fill();
          }
          break;
        }
        case 'acid_wave': {
          // 3 concentric emerald-teal tsunami ripples + bubbles
          for (let rIdx = 0; rIdx < 3; rIdx++) {
            const rr = 22 + easeOut * (70 + rIdx * 42);
            ctx.strokeStyle = rIdx % 2 === 0 ? fa.color : fa.accent;
            ctx.lineWidth = 4 - rIdx * 0.7;
            ctx.beginPath();
            ctx.arc(0, 0, rr, 0, Math.PI * 2);
            ctx.stroke();
          }
          for (let b = 0; b < 10; b++) {
            const a = (Math.PI * 2 * b) / 10 + p * 1.6;
            const br = 30 + easeOut * (85 + (b % 3) * 26);
            ctx.fillStyle = fa.accent;
            ctx.beginPath();
            ctx.arc(Math.cos(a) * br, Math.sin(a) * br, 4.5, 0, Math.PI * 2);
            ctx.fill();
          }
          break;
        }
        case 'phantom_scythes': {
          // 6 orbiting spectral crescent scythe arcs
          const orbitR = 32 + easeOut * 118;
          for (let k = 0; k < 6; k++) {
            const a = (Math.PI * 2 * k) / 6 + p * 4.5;
            ctx.save();
            ctx.rotate(a);
            ctx.strokeStyle = k % 2 === 0 ? fa.color : fa.accent;
            ctx.lineWidth = 6;
            ctx.beginPath();
            ctx.arc(orbitR * 0.5, 0, 42, -0.85, 0.85);
            ctx.stroke();
            ctx.restore();
          }
          break;
        }
        case 'slime_crown': {
          // Bouncing emerald slime orbs + golden crown ring
          const r = 26 + easeOut * 125;
          for (let k = 0; k < 8; k++) {
            const a = (Math.PI * 2 * k) / 8 + p * 2.2;
            const bounce = Math.abs(Math.sin(p * Math.PI * 3 + k)) * 18;
            ctx.fillStyle = k % 2 === 0 ? fa.color : fa.accent;
            ctx.beginPath();
            ctx.arc(Math.cos(a) * (r + bounce), Math.sin(a) * (r + bounce), 8, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.strokeStyle = '#fde047';
          ctx.lineWidth = 3.5;
          ctx.beginPath();
          ctx.arc(0, 0, r * 0.65, 0, Math.PI * 2);
          ctx.stroke();
          break;
        }
        case 'mjolnir_bolts': {
          // 8 radial jagged thunderbolts striking outward
          const len = 35 + easeOut * 145;
          ctx.strokeStyle = fa.color;
          ctx.lineWidth = 3.5;
          for (let k = 0; k < 8; k++) {
            const a = (Math.PI * 2 * k) / 8 + p * 0.7;
            ctx.save();
            ctx.rotate(a);
            ctx.beginPath();
            ctx.moveTo(14, 0);
            ctx.lineTo(len * 0.4, -10);
            ctx.lineTo(len * 0.68, 9);
            ctx.lineTo(len, 0);
            ctx.stroke();
            ctx.restore();
          }
          break;
        }
        case 'celestial_star': {
          // Rotating 8-point starlight constellation
          ctx.rotate(p * 1.9);
          const outer = 34 + easeOut * 138;
          const inner = outer * 0.42;
          ctx.strokeStyle = fa.accent;
          ctx.fillStyle = `${fa.color}33`;
          ctx.lineWidth = 3.5;
          ctx.beginPath();
          for (let k = 0; k < 16; k++) {
            const r = k % 2 === 0 ? outer : inner;
            const a = (Math.PI * k) / 8;
            const px = Math.cos(a) * r;
            const py = Math.sin(a) * r;
            if (k === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          break;
        }
        case 'world_vines': {
          // 8 blooming emerald vine curves + glowing leaves
          const maxLen = 30 + easeOut * 135;
          for (let k = 0; k < 8; k++) {
            const a = (Math.PI * 2 * k) / 8;
            ctx.save();
            ctx.rotate(a);
            ctx.strokeStyle = fa.color;
            ctx.lineWidth = 4;
            ctx.beginPath();
            ctx.moveTo(10, 0);
            ctx.quadraticCurveTo(maxLen * 0.5, 22 * Math.sin(p * 4 + k), maxLen, 0);
            ctx.stroke();
            ctx.fillStyle = fa.accent;
            ctx.beginPath();
            ctx.arc(maxLen, 0, 5.5, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          }
          break;
        }
        case 'volcano_eruption': {
          // Fiery magma ring + 6 orbiting ember meteors
          const r = 28 + easeOut * 132;
          ctx.strokeStyle = fa.color;
          ctx.lineWidth = 6;
          ctx.beginPath();
          ctx.arc(0, 0, r, 0, Math.PI * 2);
          ctx.stroke();
          for (let k = 0; k < 6; k++) {
            const a = (Math.PI * 2 * k) / 6 + p * 3.4;
            ctx.fillStyle = fa.accent;
            ctx.beginPath();
            ctx.arc(Math.cos(a) * r, Math.sin(a) * r, 7.5, 0, Math.PI * 2);
            ctx.fill();
          }
          break;
        }
        case 'aurora_prism': {
          // 6 rotating prismatic light beams
          const prismColors = ['#00e5ff', '#818cf8', '#f472b6', '#4ade80', '#facc15', '#38bdf8'];
          const len = 40 + easeOut * 150;
          ctx.rotate(p * 2.2);
          for (let k = 0; k < 6; k++) {
            ctx.rotate(Math.PI / 3);
            ctx.strokeStyle = prismColors[k];
            ctx.lineWidth = 5;
            ctx.beginPath();
            ctx.moveTo(16, 0);
            ctx.lineTo(len, 0);
            ctx.stroke();
          }
          break;
        }
      }

      // Crisp rising Super Weapon Awakening Title
      ctx.globalAlpha = fade;
      ctx.font = '900 15px "Noto Sans TC", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#0c0e14';
      const ty = -54 - easeOut * 22;
      ctx.fillText(`✨ 超武覺醒：${fa.weaponName} ✨`, 1, ty + 1);
      ctx.fillStyle = '#fef08a';
      ctx.fillText(`✨ 超武覺醒：${fa.weaponName} ✨`, 0, ty);
      ctx.restore();
    }

    // 6. Pickups (High-contrast distinct silhouettes so XP & Gold NEVER blend into map terrain!)
    for (const p of this.pickups) {
      if (Math.abs(p.x - this.playerX) > w * 0.65 || Math.abs(p.y - this.playerY) > h * 0.65) continue;
      const bob = Math.sin(nowSec * 3.6 + p.bobOffset) * 2.5;
      const py = p.y + bob;

      if (p.kind === 'xp') {
        // Faceted Diamond XP Crystal (Bright Cyan-Blue, or Violet-Blue for big XP gems) with dark outline & shadow
        const isBig = p.value >= 20;
        const rx = isBig ? 7.5 : 5.5;
        const ry = isBig ? 9.5 : 7.5;

        // Ground shadow
        ctx.fillStyle = 'rgba(2, 6, 23, 0.35)';
        ctx.beginPath();
        ctx.ellipse(p.x, p.y + 8, rx * 0.85, 3, 0, 0, Math.PI * 2);
        ctx.fill();

        // Soft outer glow halo
        ctx.fillStyle = isBig ? 'rgba(192, 132, 252, 0.28)' : 'rgba(56, 189, 248, 0.26)';
        ctx.beginPath();
        ctx.arc(p.x, py, ry + 3.5, 0, Math.PI * 2);
        ctx.fill();

        // Diamond gem body with bold dark outline
        ctx.fillStyle = isBig ? '#a855f7' : '#0ea5e9';
        ctx.strokeStyle = '#020617';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(p.x, py - ry);
        ctx.lineTo(p.x + rx, py);
        ctx.lineTo(p.x, py + ry);
        ctx.lineTo(p.x - rx, py);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Bright crystalline inner facet & white specular glint
        ctx.fillStyle = isBig ? '#f0abfc' : '#bae6fd';
        ctx.beginPath();
        ctx.moveTo(p.x, py - ry * 0.65);
        ctx.lineTo(p.x + rx * 0.45, py - ry * 0.05);
        ctx.lineTo(p.x, py + ry * 0.25);
        ctx.lineTo(p.x - rx * 0.45, py - ry * 0.05);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(p.x - 1.5, py - ry * 0.55, 2.5, 2.5);
      } else if (p.kind === 'gold') {
        // Round Stamped "$" Gold Coin with bold dark outline, shadow & warm shine!
        const r = p.value >= 20 ? 9.5 : 8;

        // Ground shadow
        ctx.fillStyle = 'rgba(2, 6, 23, 0.38)';
        ctx.beginPath();
        ctx.ellipse(p.x, p.y + 8, r * 0.85, 3, 0, 0, Math.PI * 2);
        ctx.fill();

        // Outer coin rim & dark border
        ctx.fillStyle = '#f59e0b';
        ctx.strokeStyle = '#0c0a09';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(p.x, py, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Inner bright gold face
        ctx.fillStyle = '#fde047';
        ctx.beginPath();
        ctx.arc(p.x, py, r - 2.3, 0, Math.PI * 2);
        ctx.fill();

        // Crisp embossed "$" symbol
        ctx.fillStyle = '#92400e';
        ctx.font = `900 ${r >= 9 ? 11 : 10}px monospace`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('$', p.x, py + 0.5);

        // White coin sheen highlight
        ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
        ctx.fillRect(p.x - r * 0.5, py - r * 0.55, 2.5, 2.5);
      } else if (p.kind === 'weapon_chest') {
        // Glowing Vampire Survivors Golden Weapon Chest!
        const pulse = 20 + Math.sin(nowSec * 4.5) * 3;
        ctx.save();
        ctx.fillStyle = 'rgba(250, 204, 21, 0.28)';
        ctx.beginPath();
        ctx.arc(p.x, py, pulse, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#78350f';
        ctx.fillRect(p.x - 14, py - 11, 28, 22);
        ctx.fillStyle = '#facc15';
        ctx.fillRect(p.x - 14, py - 3, 28, 5);
        ctx.fillRect(p.x - 3, py - 5, 6, 9);
        ctx.strokeStyle = '#fef08a';
        ctx.lineWidth = 2;
        ctx.strokeRect(p.x - 14, py - 11, 28, 22);
        ctx.font = 'bold 10px monospace';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#fef08a';
        ctx.fillText('🎁武器寶箱', p.x, py - 16);
        ctx.restore();
      } else if (p.kind === 'item' && p.itemId) {
        // High-contrast glowing circular medallion behind rare item drops
        ctx.save();
        ctx.fillStyle = 'rgba(15, 23, 42, 0.82)';
        ctx.strokeStyle = '#fef08a';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(p.x, py, 16, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        drawItemIcon(ctx, p.itemId, p.x, py, 22);
        ctx.restore();
      }
    }

    // 6.9 Explosive Elite Death Bomb Warning Zones (1.25s red countdown telegraph!)
    for (const b of this.deathBombs) {
      const progress = 1 - b.timer / Math.max(0.01, b.maxTimer);
      ctx.save();
      ctx.fillStyle = 'rgba(239, 68, 68, 0.16)';
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
      ctx.fill();
      // Expanding inner detonation progress ring
      ctx.fillStyle = 'rgba(249, 115, 22, 0.28)';
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.radius * progress, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 2.6;
      ctx.setLineDash([8, 5]);
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.font = '900 12px "Noto Sans TC", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#fef08a';
      ctx.fillText(`💥 ${b.timer.toFixed(1)}s`, b.x, b.y + 4);
      ctx.restore();
    }

    // 7. Enemies
    const isFrozen = this.freezeTimer > 0;
    let activeMiniBoss: Enemy | null = null;
    for (const e of this.enemies) {
      if (e.isMiniBoss && !activeMiniBoss) activeMiniBoss = e;
      if (!e.isDino && !e.isMiniBoss && (Math.abs(e.x - this.playerX) > w * 0.65 || Math.abs(e.y - this.playerY) > h * 0.65)) {
        continue;
      }
      if (e.isMiniBoss) {
        // Glowing purple-gold Boss aura ring beneath every 2-minute Mini-Boss!
        ctx.save();
        ctx.strokeStyle = '#c084fc';
        ctx.lineWidth = 3;
        ctx.globalAlpha = 0.65;
        ctx.beginPath();
        ctx.ellipse(e.x, e.y + e.radius * 0.55, e.radius * 1.18, e.radius * 0.45, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
      // 1. Elite Affix visual telegraphs (Healer aura, Armored shield ring, Charger red aiming line!)
      if (e.affixes && e.affixes.length > 0) {
        if (e.affixes.includes('healer')) {
          ctx.save();
          ctx.strokeStyle = 'rgba(74, 222, 128, 0.36)';
          ctx.lineWidth = 2;
          ctx.setLineDash([8, 8]);
          ctx.beginPath();
          ctx.arc(e.x, e.y, 148, 0, Math.PI * 2);
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.restore();
        }
        if (e.affixes.includes('armored')) {
          ctx.save();
          ctx.strokeStyle = '#cbd5e1';
          ctx.lineWidth = 3;
          ctx.globalAlpha = 0.72;
          ctx.beginPath();
          ctx.arc(e.x, e.y, e.radius + 5, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }
        if (e.affixes.includes('charger') && e.chargeState === 'windup' && e.chargeDirX !== undefined && e.chargeDirY !== undefined) {
          ctx.save();
          ctx.strokeStyle = 'rgba(239, 68, 68, 0.85)';
          ctx.lineWidth = 3.5;
          ctx.setLineDash([10, 6]);
          ctx.beginPath();
          ctx.moveTo(e.x, e.y);
          ctx.lineTo(e.x + e.chargeDirX * 260, e.y + e.chargeDirY * 260);
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.restore();
        }
      }
      if (e.hitSquash && e.hitSquash > 0.02) {
        ctx.save();
        ctx.translate(e.x, e.y);
        ctx.scale(1 + e.hitSquash * 0.24, 1 - e.hitSquash * 0.2);
        ctx.translate(-e.x, -e.y);
        drawEnemySprite(ctx, e.kind, e.x, e.y, e.radius, e.walkPhase, {
          hurtFlash: e.hurtTimer > 0,
          frozen: isFrozen || e.slowTimer > 0,
          facingRight: e.facingRight,
          isElite: e.isElite,
        });
        ctx.restore();
      } else {
        drawEnemySprite(ctx, e.kind, e.x, e.y, e.radius, e.walkPhase, {
          hurtFlash: e.hurtTimer > 0,
          frozen: isFrozen || e.slowTimer > 0,
          facingRight: e.facingRight,
          isElite: e.isElite,
        });
      }
      if (e.hp < e.maxHp || e.isDino || e.isMiniBoss || e.isElite) {
        const bw = e.isDino ? 90 : e.isMiniBoss ? 78 : e.isElite ? 42 : 24;
        const bh = e.isDino ? 8 : e.isMiniBoss ? 7 : 4;
        const bx = e.x - bw / 2;
        const by = e.y - e.radius - (e.isDino ? 22 : e.isMiniBoss ? 22 : e.isElite ? 16 : 9);
        ctx.fillStyle = '#18181b';
        ctx.fillRect(bx - 1, by - 1, bw + 2, bh + 2);
        ctx.fillStyle = e.isDino ? '#ef4444' : e.isMiniBoss ? '#c084fc' : e.isElite ? '#facc15' : '#4ade80';
        ctx.fillRect(bx, by, Math.max(0, (e.hp / e.maxHp) * bw), bh);
        if (e.isDino) {
          ctx.font = '900 11px "Noto Sans TC", sans-serif';
          ctx.textAlign = 'center';
          ctx.fillStyle = '#fef08a';
          ctx.fillText(`🦖 恐龍 Lv.${e.dinoTier ?? 1}`, e.x, by - 4);
        } else if (e.isMiniBoss) {
          ctx.font = '900 11px "Noto Sans TC", sans-serif';
          ctx.textAlign = 'center';
          ctx.fillStyle = '#f5d0fe';
          ctx.fillText(`👑 ${e.bossName ?? '小Boss'}`, e.x, by - 4);
        } else if (e.affixes && e.affixes.length > 0) {
          const badge = e.affixes.map((af) => `${ELITE_AFFIX_META[af].icon}${ELITE_AFFIX_META[af].name}`).join(' ');
          ctx.font = '900 10px "Noto Sans TC", sans-serif';
          ctx.textAlign = 'center';
          ctx.fillStyle = ELITE_AFFIX_META[e.affixes[0]].color;
          ctx.fillText(badge, e.x, by - 3);
        }
      }
    }

    // Glowing directional boss arrow near player when a 3-minute Mini-Boss is outside immediate view
    if (activeMiniBoss) {
      const bDist = Math.hypot(activeMiniBoss.x - this.playerX, activeMiniBoss.y - this.playerY);
      if (bDist > 210) {
        const ang = Math.atan2(activeMiniBoss.y - this.playerY, activeMiniBoss.x - this.playerX);
        const ax = this.playerX + Math.cos(ang) * 62;
        const ay = this.playerY + Math.sin(ang) * 62;
        ctx.save();
        ctx.translate(ax, ay);
        ctx.rotate(ang);
        ctx.fillStyle = '#c084fc';
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(12, 0);
        ctx.lineTo(-6, -7);
        ctx.lineTo(-2, 0);
        ctx.lineTo(-6, 7);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();

        ctx.save();
        ctx.font = '900 10px "Noto Sans TC", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#fde047';
        ctx.fillText(`👑小Boss`, ax, ay - 11);
        ctx.restore();
      }
    }

    // Glowing directional arrow near player when a Timed Map Event is outside immediate view!
    if (this.activeMapEvent) {
      const ev = this.activeMapEvent;
      const eDist = Math.hypot(ev.x - this.playerX, ev.y - this.playerY);
      if (eDist > 180) {
        const ang = Math.atan2(ev.y - this.playerY, ev.x - this.playerX);
        const ax = this.playerX + Math.cos(ang) * 76;
        const ay = this.playerY + Math.sin(ang) * 76;
        const col = ev.kind === 'capture_ring' ? '#a855f7' : ev.kind === 'challenge_obelisk' ? '#ef4444' : '#facc15';
        const tag = ev.kind === 'capture_ring' ? '🔮光圈' : ev.kind === 'challenge_obelisk' ? '⚔️挑戰' : '🏕️商人';
        ctx.save();
        ctx.translate(ax, ay);
        ctx.rotate(ang);
        ctx.fillStyle = col;
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(11, 0);
        ctx.lineTo(-5, -6);
        ctx.lineTo(-1, 0);
        ctx.lineTo(-5, 6);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();

        ctx.save();
        ctx.font = '900 10px "Noto Sans TC", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#fef08a';
        ctx.fillText(tag, ax, ay - 10);
        ctx.restore();
      }
    }

    // 8. King Bible Protective Orbiting Barrier (glowing ring + crisp trailing arcs)
    const orbitals = this.getOrbitalSpecs();
    for (let sIdx = 0; sIdx < orbitals.length; sIdx++) {
      const spec = orbitals[sIdx];
      const dir = sIdx % 2 === 0 ? 1 : -1.2;
      ctx.save();
      ctx.globalAlpha = 0.22;
      ctx.strokeStyle = spec.color;
      ctx.lineWidth = 2;
      ctx.setLineDash([7, 7]);
      ctx.beginPath();
      ctx.arc(this.playerX, this.playerY, spec.radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      for (let i = 0; i < spec.count; i++) {
        const ang = this.orbitalAngle * dir + (Math.PI * 2 * i) / spec.count;
        const ox = this.playerX + Math.cos(ang) * spec.radius;
        const oy = this.playerY + Math.sin(ang) * spec.radius;
        const sz = spec.isSuper ? 31 : 26;

        // Luminous King Bible trailing sweep arc behind each orbiting barrier item
        const trailLen = 0.55;
        ctx.save();
        ctx.lineCap = 'round';
        ctx.globalAlpha = 0.22;
        ctx.strokeStyle = spec.color;
        ctx.lineWidth = spec.isSuper ? 10 : 8;
        ctx.beginPath();
        if (dir > 0) {
          ctx.arc(this.playerX, this.playerY, spec.radius, ang - trailLen, ang);
        } else {
          ctx.arc(this.playerX, this.playerY, spec.radius, ang, ang + trailLen);
        }
        ctx.stroke();

        ctx.globalAlpha = 0.52;
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        if (dir > 0) {
          ctx.arc(this.playerX, this.playerY, spec.radius, ang - trailLen * 0.65, ang);
        } else {
          ctx.arc(this.playerX, this.playerY, spec.radius, ang, ang + trailLen * 0.65);
        }
        ctx.stroke();
        ctx.restore();

        ctx.save();
        ctx.translate(ox, oy);
        ctx.rotate(ang + Math.PI / 2);
        drawWeaponIcon(ctx, spec.weaponId, 0, 0, sz);
        ctx.restore();
      }
    }

    // 9. AI Partner, Guardian Pet & Main Player (smooth gentle translucency on hurt, zero harsh strobe!)
    drawCharacterSprite(
      ctx,
      this.partnerId,
      this.partnerX,
      this.partnerY,
      32,
      this.partnerFacingRight,
      this.partnerWalkPhase,
      { isPartner: true, skinId: this.partnerSkinId }
    );

    // Draw Pet / Tarot Thunder beams
    if (this.petBeams.length > 0) {
      ctx.save();
      ctx.lineCap = 'round';
      for (const bm of this.petBeams) {
        const a = Math.max(0, bm.life / bm.maxLife);
        ctx.globalAlpha = a * 0.45;
        ctx.strokeStyle = bm.color;
        ctx.lineWidth = 10;
        ctx.beginPath();
        ctx.moveTo(bm.x1, bm.y1);
        ctx.lineTo(bm.x2, bm.y2);
        ctx.stroke();

        ctx.globalAlpha = a * 0.95;
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(bm.x1, bm.y1);
        ctx.lineTo(bm.x2, bm.y2);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Draw Evolving Guardian Pet (#7)
    if (this.equippedPet && this.petLevel > 0) {
      this.drawGuardianPet(ctx);
    }

    ctx.save();
    if (this.hurtIFrames > 0) {
      ctx.globalAlpha = 0.65;
    }
    drawCharacterSprite(
      ctx,
      this.characterId,
      this.playerX,
      this.playerY,
      38,
      this.playerFacingRight,
      this.playerWalkPhase,
      {
        hurtFlash: this.hurtIFrames > 0.65,
        invincible: this.invincibleTimer > 0,
        crying: this.cryingAnimTimer > 0,
        skinId: this.skinId,
      }
    );
    ctx.restore();

    // Energy Shield Ring when shieldCharges > 0
    if (this.shieldCharges > 0) {
      ctx.save();
      const pulse = 26 + Math.sin(this.elapsedSeconds * 5) * 2;
      ctx.strokeStyle = this.equippedPet === 'golden_dragon' ? 'rgba(250, 204, 21, 0.78)' : 'rgba(96, 165, 250, 0.78)';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(this.playerX, this.playerY, pulse, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = 'rgba(96, 165, 250, 0.12)';
      ctx.fill();
      ctx.restore();
    }

    // Subtle movement-direction aim chevron when wielding any Knife-style straight-line weapon
    if (this.weapons.some((w) => WEAPONS[w.id]?.pattern === 'knife_line')) {
      const aimDist = 30;
      const cx = this.playerX + Math.cos(this.playerMoveAngle) * aimDist;
      const cy = this.playerY + Math.sin(this.playerMoveAngle) * aimDist;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(this.playerMoveAngle);
      ctx.globalAlpha = 0.58;
      ctx.strokeStyle = '#7dd3fc';
      ctx.fillStyle = '#e0f2fe';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(7, 0);
      ctx.lineTo(-3, -5);
      ctx.lineTo(-0.5, 0);
      ctx.lineTo(-3, 5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // 10. Realistic Player Projectiles!
    for (const p of this.projectiles) {
      drawRealisticProjectile(ctx, p);
    }

    // 10.5. Crisp Directional Impact Slash Marks (high-feedback hit juice without screen shake)
    for (const s of this.impactSlashes) {
      const t = 1 - s.life / s.maxLife;
      const alpha = Math.max(0, 1 - t);
      const len = s.size * (0.75 + t * 0.65);
      ctx.save();
      ctx.translate(s.x, s.y);
      ctx.rotate(s.angle);
      ctx.globalAlpha = alpha * 0.92;
      ctx.lineCap = 'round';
      // Primary directional slash
      ctx.strokeStyle = s.color;
      ctx.lineWidth = s.isCrit ? 3.8 : 2.6;
      ctx.beginPath();
      ctx.moveTo(-len, 0);
      ctx.lineTo(len, 0);
      ctx.stroke();
      // White-hot inner core
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = s.isCrit ? 1.8 : 1.2;
      ctx.beginPath();
      ctx.moveTo(-len * 0.68, 0);
      ctx.lineTo(len * 0.68, 0);
      ctx.stroke();
      // Cross-cut accent spark
      ctx.strokeStyle = s.isCrit ? '#fde047' : s.color;
      ctx.lineWidth = s.isCrit ? 2.4 : 1.6;
      ctx.beginPath();
      ctx.moveTo(0, -len * 0.45);
      ctx.lineTo(0, len * 0.45);
      ctx.stroke();
      // Golden impact ring burst on crits
      if (s.isCrit) {
        ctx.globalAlpha = alpha * 0.72;
        ctx.strokeStyle = '#fef08a';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, s.size * (0.45 + t * 0.95), 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    }

    // 11. Enemy Bullets
    for (const b of this.enemyBullets) {
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.radius + 1.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = b.color;
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
      ctx.fill();
    }

    // 12. Particles & Floating Texts
    for (const pt of this.particles) {
      ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
      ctx.fillStyle = pt.color;
      ctx.fillRect(pt.x - pt.size / 2, pt.y - pt.size / 2, pt.size, pt.size);
    }
    ctx.globalAlpha = 1;

    ctx.textAlign = 'center';
    for (const t of this.texts) {
      ctx.globalAlpha = Math.max(0, t.life / t.maxLife);
      ctx.font = `bold ${t.size}px monospace`;
      ctx.fillStyle = '#000000';
      ctx.fillText(t.text, t.x + 1, t.y + 1);
      ctx.fillStyle = t.color;
      ctx.fillText(t.text, t.x, t.y);
    }
    ctx.globalAlpha = 1;

    ctx.restore();

    // Gentle, calming seasonal ambient particles (petals / fireflies / autumn leaves / snow — low alpha, zero dizziness)
    const curSeasonNow = this.getSeasonAt(this.playerX, this.playerY);
    ctx.save();
    for (let i = 0; i < 24; i++) {
      const seedA = (i * 197 + 31) % 1000;
      const seedB = (i * 353 + 73) % 1000;
      const speedY = curSeasonNow === 'summer' ? 12 : curSeasonNow === 'winter' ? 26 : 22;
      const driftX = curSeasonNow === 'summer' ? Math.sin(nowSec * 0.9 + i) * 18 : nowSec * 14;
      const px = ((seedA / 1000) * w + driftX + w * 4) % w;
      const py =
        curSeasonNow === 'summer'
          ? ((seedB / 1000) * h - nowSec * speedY + h * 4) % h
          : ((seedB / 1000) * h + nowSec * speedY) % h;
      if (curSeasonNow === 'spring') {
        ctx.fillStyle = i % 2 === 0 ? 'rgba(249, 168, 212, 0.42)' : 'rgba(255, 241, 242, 0.42)';
        ctx.fillRect(px, py, 5, 3);
      } else if (curSeasonNow === 'summer') {
        ctx.fillStyle = 'rgba(254, 240, 138, 0.32)';
        ctx.beginPath();
        ctx.arc(px, py, 2.2, 0, Math.PI * 2);
        ctx.fill();
      } else if (curSeasonNow === 'autumn') {
        ctx.fillStyle = i % 2 === 0 ? 'rgba(249, 115, 22, 0.42)' : 'rgba(234, 179, 8, 0.38)';
        ctx.fillRect(px, py, 6, 4);
      } else {
        ctx.fillStyle = 'rgba(241, 245, 249, 0.48)';
        ctx.beginPath();
        ctx.arc(px, py, 2.2 + (i % 2), 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();

    // Gentle, zero-dizziness active Seasonal Weather overlay + subtle status tag
    if (this.activeWeather) {
      const aw = this.activeWeather;
      ctx.save();
      if (aw.season === 'spring') {
        ctx.strokeStyle = 'rgba(249, 168, 212, 0.34)';
        ctx.lineWidth = 2;
        for (let i = 0; i < 10; i++) {
          const wy = ((i * 97 + 45) % h);
          const wx = (((i * 211) + nowSec * 220 * aw.windDirX) % w + w) % w;
          ctx.beginPath();
          ctx.moveTo(wx, wy);
          ctx.lineTo(wx + 48 * aw.windDirX, wy);
          ctx.stroke();
        }
      } else if (aw.season === 'summer') {
        ctx.strokeStyle = 'rgba(125, 211, 252, 0.32)';
        ctx.lineWidth = 1.6;
        for (let i = 0; i < 26; i++) {
          const rx = ((i * 137 + nowSec * 90) % w);
          const ry = ((i * 89 + nowSec * 420) % h);
          ctx.beginPath();
          ctx.moveTo(rx, ry);
          ctx.lineTo(rx - 7, ry + 18);
          ctx.stroke();
        }
      }
      // Subtle weather pill at bottom-center (never blocks top HUD or controls)
      const wLabel =
        aw.season === 'spring'
          ? `🌸 花瓣順風 (${Math.ceil(aw.timer)}s) 移速+35% 範圍+18%`
          : aw.season === 'summer'
          ? `⛈️ 盛夏雷陣雨 (${Math.ceil(aw.timer)}s) 雷傷+40%`
          : aw.season === 'autumn'
          ? `🍂 落葉旋風 (${Math.ceil(aw.timer)}s) 漩渦自動聚怪`
          : `🔥 雪原暖營火 (${Math.ceil(aw.timer)}s) 靠近回血+25%攻`;
      ctx.font = 'bold 11px "Noto Sans TC", sans-serif';
      const tw = ctx.measureText(wLabel).width + 20;
      ctx.fillStyle = 'rgba(15, 23, 42, 0.65)';
      ctx.beginPath();
      ctx.roundRect(w / 2 - tw / 2, h - 34, tw, 22, 11);
      ctx.fill();
      ctx.fillStyle = '#fef08a';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(wLabel, w / 2, h - 23);
      ctx.restore();
    }

    if (this.freezeTimer > 0) {
      ctx.fillStyle = 'rgba(56, 189, 248, 0.12)';
      ctx.fillRect(0, 0, w, h);
    } else if (this.dinoActive && !this.dinoKilled) {
      const pulse = (Math.sin(Date.now() / 220) + 1) * 0.04;
      ctx.fillStyle = `rgba(220, 38, 38, ${pulse})`;
      ctx.fillRect(0, 0, w, h);
    }

    // Floating Virtual Joystick overlay for iPad / Phone touch play
    if (this.touchId !== null) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(this.joyOriginX, this.joyOriginY, 54, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(15, 23, 42, 0.35)';
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = 'rgba(250, 204, 21, 0.72)';
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(this.joyCurX, this.joyCurY, 22, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(250, 204, 21, 0.85)';
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#0c0e14';
      ctx.stroke();
      ctx.restore();
    }

    // Compact Semi-Transparent Bottom-Right Mini-Map Radar (Shows Map Shape, Seasons, Bosses, Campfires, Portals, Secrets!)
    const mmSize = w < 640 ? 94 : w < 1100 ? 124 : 138;
    const mmX = w - mmSize - 12;
    const mmY = h - mmSize - 12;
    const mmRange = 2200; // wider world radius shown on radar to visualize Cross / Corridor / X / Grid / Ring!
    const mmScale = (mmSize / 2) / mmRange;
    const mmCx = mmX + mmSize / 2;
    const mmCy = mmY + mmSize / 2;

    ctx.save();
    ctx.fillStyle = 'rgba(6, 9, 15, 0.82)';
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.6)';
    ctx.lineWidth = 2;
    ctx.fillRect(mmX, mmY, mmSize, mmSize);
    ctx.strokeRect(mmX, mmY, mmSize, mmSize);

    // Clip inside minimap box
    ctx.beginPath();
    ctx.rect(mmX + 2, mmY + 2, mmSize - 4, mmSize - 4);
    ctx.clip();

    // 12x12 shape-accurate playable corridor & season grid on minimap
    const mmGrid = 12;
    const cell = (mmSize - 4) / mmGrid;
    for (let gy = 0; gy < mmGrid; gy++) {
      for (let gx = 0; gx < mmGrid; gx++) {
        const sampleX = this.playerX + (((gx + 0.5) / mmGrid) * 2 - 1) * mmRange;
        const sampleY = this.playerY + (((gy + 0.5) / mmGrid) * 2 - 1) * mmRange;
        if (!this.isPlayablePoint(sampleX, sampleY, 0)) {
          ctx.fillStyle = 'rgba(2, 4, 8, 0.72)';
        } else {
          const s = this.getSeasonAt(sampleX, sampleY);
          ctx.fillStyle =
            s === 'spring'
              ? 'rgba(244, 114, 182, 0.34)'
              : s === 'summer'
              ? 'rgba(74, 222, 128, 0.32)'
              : s === 'autumn'
              ? 'rgba(251, 146, 60, 0.34)'
              : 'rgba(125, 211, 252, 0.36)';
        }
        ctx.fillRect(mmX + 2 + gx * cell, mmY + 2 + gy * cell, cell + 0.5, cell + 0.5);
      }
    }

    // Tiny map layout tag at top-left of minimap
    const mmLayoutDef = MAP_LAYOUTS.find((l) => l.id === this.mapLayout) ?? MAP_LAYOUTS[0];
    ctx.fillStyle = 'rgba(15, 23, 42, 0.78)';
    ctx.fillRect(mmX + 3, mmY + 3, 52, 14);
    ctx.font = '800 9px "Noto Sans TC", sans-serif';
    ctx.fillStyle = '#fde047';
    ctx.textAlign = 'left';
    ctx.fillText(`${mmLayoutDef.icon}${mmLayoutDef.shortName}`, mmX + 5, mmY + 13);

    // Plot nearby Campfires, Portals, Hidden Secrets & TNT Barrels from nearby chunks
    const pCx = Math.floor(this.playerX / CHUNK_SIZE);
    const pCy = Math.floor(this.playerY / CHUNK_SIZE);
    for (let dy = -2; dy <= 2; dy++) {
      for (let dx = -2; dx <= 2; dx++) {
        const ch = this.getChunk(pCx + dx, pCy + dy);
        for (const p of ch.patches) {
          if (p.kind === 'campfire_pad') {
            const rx = mmCx + (p.x + p.w / 2 - this.playerX) * mmScale;
            const ry = mmCy + (p.y + p.h / 2 - this.playerY) * mmScale;
            ctx.fillStyle = '#fb923c';
            ctx.fillRect(rx - 2, ry - 2, 4, 4);
          } else if (p.kind === 'ender_portal') {
            const rx = mmCx + (p.x + p.w / 2 - this.playerX) * mmScale;
            const ry = mmCy + (p.y + p.h / 2 - this.playerY) * mmScale;
            ctx.fillStyle = '#c084fc';
            ctx.beginPath();
            ctx.arc(rx, ry, 2.8, 0, Math.PI * 2);
            ctx.fill();
          }
        }
        for (const b of ch.barrels) {
          if (this.explodedBarrels.has(b.uid)) continue;
          const rx = mmCx + (b.x - this.playerX) * mmScale;
          const ry = mmCy + (b.y - this.playerY) * mmScale;
          ctx.fillStyle = 'rgba(239, 68, 68, 0.75)';
          ctx.fillRect(rx - 1.2, ry - 1.2, 2.4, 2.4);
        }
        if (ch.secret && !this.collectedSecrets.has(ch.secret.uid)) {
          const rx = mmCx + (ch.secret.x - this.playerX) * mmScale;
          const ry = mmCy + (ch.secret.y - this.playerY) * mmScale;
          ctx.fillStyle = '#38bdf8';
          ctx.beginPath();
          ctx.arc(rx, ry, 3, 0, Math.PI * 2);
          ctx.fill();
        }
        if (ch.altar && !this.usedAltars.has(ch.altar.uid)) {
          const rx = mmCx + (ch.altar.x - this.playerX) * mmScale;
          const ry = mmCy + (ch.altar.y - this.playerY) * mmScale;
          ctx.fillStyle = '#f43f5e';
          ctx.beginPath();
          ctx.moveTo(rx, ry - 4);
          ctx.lineTo(rx + 4, ry);
          ctx.lineTo(rx, ry + 4);
          ctx.lineTo(rx - 4, ry);
          ctx.closePath();
          ctx.fill();
        }
      }
    }

    // Plot Bosses, Dino & Treasure Goblin on minimap!
    for (const e of this.enemies) {
      if (!e.isMiniBoss && !e.isDino && !e.isTreasureGoblin) continue;
      const rx = mmCx + (e.x - this.playerX) * mmScale;
      const ry = mmCy + (e.y - this.playerY) * mmScale;
      ctx.fillStyle = e.isTreasureGoblin ? '#facc15' : '#ef4444';
      ctx.beginPath();
      ctx.arc(rx, ry, e.isDino ? 4.5 : 3.8, 0, Math.PI * 2);
      ctx.fill();
    }

    // Player center dot
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(mmCx, mmCy, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  private drawGuardianPet(ctx: CanvasRenderingContext2D) {
    if (!this.equippedPet || this.petLevel <= 0) return;
    const def = PETS[this.equippedPet];
    if (!def) return;
    const evo = getPetEvoStage(this.petLevel);
    const bob = Math.sin(this.petBobPhase) * 4;
    const px = this.petX;
    const py = this.petY + bob;
    const radius = 12 + evo * 2.5;

    ctx.save();
    // Ground shadow
    ctx.fillStyle = 'rgba(0,0,0,0.32)';
    ctx.beginPath();
    ctx.ellipse(px, this.petY + 14, radius * 0.85, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Evolution Tier 1+ (Lv.4+): Luminous aura ring
    if (evo >= 1) {
      ctx.strokeStyle = def.color;
      ctx.globalAlpha = 0.45 + Math.sin(this.elapsedSeconds * 4) * 0.15;
      ctx.lineWidth = evo === 2 ? 3 : 2;
      ctx.beginPath();
      ctx.arc(px, py, radius + 5 + evo * 2, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }

    // Evolution Tier 2 (Lv.8-10): Ethereal golden wings!
    if (evo === 2) {
      const flap = Math.sin(this.elapsedSeconds * 8) * 4;
      ctx.fillStyle = 'rgba(253, 224, 71, 0.72)';
      ctx.beginPath();
      ctx.moveTo(px - radius + 2, py);
      ctx.quadraticCurveTo(px - radius - 14, py - 10 + flap, px - radius - 10, py + 6);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(px + radius - 2, py);
      ctx.quadraticCurveTo(px + radius + 14, py - 10 + flap, px + radius + 10, py + 6);
      ctx.closePath();
      ctx.fill();
    }

    // Cute glowing orb body + accent rim
    ctx.fillStyle = def.color;
    ctx.beginPath();
    ctx.arc(px, py, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = def.accentColor;
    ctx.lineWidth = 2.2;
    ctx.stroke();

    // Pet emoji icon centered cleanly
    ctx.font = `${Math.round(14 + evo * 2.5)}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(def.icon, px, py + 1);

    // Evolution Tier 2 (Lv.8-10): Golden Crown on top!
    if (evo === 2) {
      ctx.fillStyle = '#facc15';
      ctx.beginPath();
      ctx.moveTo(px - 6, py - radius + 1);
      ctx.lineTo(px - 5, py - radius - 6);
      ctx.lineTo(px - 1.5, py - radius - 2);
      ctx.lineTo(px, py - radius - 8);
      ctx.lineTo(px + 1.5, py - radius - 2);
      ctx.lineTo(px + 5, py - radius - 6);
      ctx.lineTo(px + 6, py - radius + 1);
      ctx.closePath();
      ctx.fill();
    }

    // Compact level tag
    ctx.font = 'bold 9px sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2.5;
    const tag = `Lv.${this.petLevel}`;
    ctx.strokeText(tag, px, py + radius + 9);
    ctx.fillText(tag, px, py + radius + 9);
    ctx.restore();
  }

  private emitHud() {
    const dinos = this.enemies.filter((e) => e.isDino);
    const totalDinoHp = dinos.reduce((sum, d) => sum + Math.max(0, Math.round(d.hp)), 0);
    const totalDinoMaxHp = dinos.reduce((sum, d) => sum + d.maxHp, 0);
    const boss = this.enemies.find((e) => e.isMiniBoss);
    this.onHudUpdate({
      hp: this.hp,
      maxHp: this.maxHp,
      level: this.level,
      xp: this.xp,
      xpToNext: this.xpToNext,
      gold: this.gold,
      kills: this.kills,
      elapsedSeconds: this.elapsedSeconds,
      stageDuration: STAGE_DURATION_SECONDS,
      difficultyTier: this.difficultyTier,
      waveTier: this.currentWaveTier,
      waveName: WAVE_NAMES[this.currentWaveTier - 1] || WAVE_NAMES[0],
      season: this.getSeasonAt(this.playerX, this.playerY),
      stageCleared: this.stageCleared,
      dinoActive: this.dinoActive,
      dinoHp: totalDinoHp,
      dinoMaxHp: totalDinoMaxHp,
      dinoCount: dinos.length,
      dinoKilled: this.dinoKilled,
      bossName: boss ? boss.bossName ?? '區域小Boss' : null,
      bossHp: boss ? Math.max(0, Math.round(boss.hp)) : 0,
      bossMaxHp: boss ? boss.maxHp : 0,
      weapons: this.weapons.map((w) => ({ ...w })),
      items: [...this.items],
      ultCooldown: this.ultCooldown,
      ultMaxCooldown: this.ultMaxCooldown,
      hasActiveUlt: this.characterId === 'lin_enyu',
      invincibleTimer: this.invincibleTimer,
      freezeTimer: this.freezeTimer,
      revivesLeft: this.revivesLeft,
      secretsFound: this.collectedSecrets.size,
      rerollsLeft: this.rerollsLeft,
      synergy: this.synergy,
      bossChestEvent: this.bossChestEvent,
      pendingLevelUps: this.pendingLevelUps,
      levelUpChoices: this.levelUpChoices ? [...this.levelUpChoices] : null,
      levelUpTitle: this.levelUpTitle,
      bannerMessage: this.bannerMessage,
      paused: this.paused,
      gameOver: this.gameOver,
      gameOverReason: this.gameOverReason,
      discoveredWeapons: Array.from(this.discoveredWeapons),
      speedMult: this.speedMult,
      attackPct: Math.round(this.getAttackMult() * 100),
      defensePct: this.getDefensePct(),
      speedPct: Math.round((this.getMoveSpeed() / 225) * 100),
      activeElementSets: computeElementSets(this.weapons),
      activePacts: Array.from(this.activePacts),
      devilAltarChoices: this.devilAltarChoices ? [...this.devilAltarChoices] : null,
      activeCalamities: Array.from(this.activeCalamities),
      maxWeaponSlots: this.getMaxWeaponSlots(),
      miniBossKills: this.miniBossKills,
      equippedRelics: Array.from(this.equippedRelics),
      equippedPet: this.equippedPet,
      petLevel: this.petLevel,
      shieldCharges: this.shieldCharges,
      goldenEggCount: this.goldenEggs.count,
      critPct: Math.round(this.getCritChance() * 100),
    });
  }
}
