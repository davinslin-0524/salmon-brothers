import { soundEngine } from './audio';
import {
  BASE_WEAPON_IDS,
  canFuseWeapons,
  CHARACTERS,
  ITEM_IDS,
  MAX_WEAPON_LEVEL,
  MAX_WEAPON_SLOTS,
  STAGE_DURATION_SECONDS,
  STAGES,
  WEAPONS,
} from './data';
import {
  drawCharacterSprite,
  drawEnemySprite,
  drawItemIcon,
  drawObstacleSprite,
  EnemyKind,
  ObstacleKind,
} from './sprites';
import {
  CharacterId,
  HudSnapshot,
  ItemId,
  LevelUpChoice,
  PlayerUpgrades,
  SerializableMidRunState,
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
  kind: 'water' | 'path' | 'soulsand' | 'lava' | 'speedpad' | 'chorus';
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
  hurtTimer: number;
  walkPhase: number;
  facingRight: boolean;
  isDino?: boolean;
  isElite?: boolean;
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
  splitOnHit?: boolean;
  leaveZone?: { radius: number; duration: number; color: string; slow?: boolean };
  knockback?: number;
  angle?: number;
  spinSpeed?: number;
  width?: number;
  height?: number;
  endX?: number;
  endY?: number;
  targetX?: number;
  targetY?: number;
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
}

interface EnemyBullet {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  color: string;
  life: number;
}

interface Pickup {
  x: number;
  y: number;
  kind: 'xp' | 'gold' | 'item';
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

const WORLD_HALF = 2000;
const TILE_SIZE = 48;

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

// Deterministic pseudo-random for consistent biome map layout per stage
function seededRandom(seed: number): () => number {
  let s = seed % 2147483647;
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

  // Terrain & Obstacles
  private obstacles: Obstacle[] = [];
  private patches: TerrainPatch[] = [];

  // Player & Partner
  private playerX = 0;
  private playerY = 0;
  private playerFacingRight = true;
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
  private xpToNext = 22;
  private gold = 0;
  private kills = 0;
  private elapsedSeconds = 0;
  private currentWaveTier = 1;
  private stageCleared = false;
  private dinoActive = false;
  private dinoKilled = false;
  private postDinoBonusTimer = 0;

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
  private readonly ultMaxCooldown = 20;
  private cryingAnimTimer = 0;
  private invincibleTimer = 0;
  private freezeTimer = 0;

  // Level-up queue
  private pendingLevelUps = 0;
  private levelUpChoices: LevelUpChoice[] | null = null;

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
  private spawnTimer = 0.2;
  private ringSpawnTimer = 38;

  constructor(
    canvas: HTMLCanvasElement,
    config: {
      stageId: number;
      characterId: CharacterId;
      partnerId: CharacterId;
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
    this.upgrades = config.upgrades;

    this.generateTerrain();

    if (config.restoredState) {
      this.restoreState(config.restoredState);
    } else {
      this.initFreshRun();
    }

    this.bindEvents();
    this.emitHud();
  }

  private generateTerrain() {
    this.obstacles = [];
    this.patches = [];
    const rand = seededRandom(this.stageId * 9187 + 1337);

    // 1. Floor Terrain Patches (paths, ponds, soul sand, speed pads)
    const patchKinds: TerrainPatch['kind'][] =
      this.stageId === 1
        ? ['water', 'path', 'path']
        : this.stageId === 2
        ? ['soulsand', 'lava', 'soulsand']
        : ['speedpad', 'chorus', 'speedpad'];

    for (let i = 0; i < 42; i++) {
      const w = (2 + Math.floor(rand() * 4)) * TILE_SIZE;
      const h = (2 + Math.floor(rand() * 4)) * TILE_SIZE;
      const x = Math.round(((rand() * 2 - 1) * (WORLD_HALF - 260)) / TILE_SIZE) * TILE_SIZE;
      const y = Math.round(((rand() * 2 - 1) * (WORLD_HALF - 260)) / TILE_SIZE) * TILE_SIZE;
      // Keep center spawn zone clear
      if (Math.hypot(x + w / 2, y + h / 2) < 220) continue;
      this.patches.push({
        x,
        y,
        w,
        h,
        kind: patchKinds[Math.floor(rand() * patchKinds.length)],
      });
    }

    // 2. Solid Minecraft Obstacles (provide real bullet cover & pathing variety!)
    const obsKinds: ObstacleKind[] =
      this.stageId === 1
        ? ['oak_tree', 'oak_tree', 'cobble_rock', 'wood_ruin']
        : this.stageId === 2
        ? ['obsidian_pillar', 'nether_wall', 'glowstone_tower']
        : ['end_pillar', 'purpur_ruin', 'end_pillar'];

    let attempts = 0;
    while (this.obstacles.length < 64 && attempts < 400) {
      attempts++;
      const kind = obsKinds[Math.floor(rand() * obsKinds.length)];
      const isWall = kind === 'wood_ruin' || kind === 'nether_wall' || kind === 'purpur_ruin';
      const w = isWall ? (rand() < 0.5 ? TILE_SIZE * 2.5 : TILE_SIZE * 1.2) : TILE_SIZE * 1.25;
      const h = isWall ? (w > TILE_SIZE * 2 ? TILE_SIZE * 1.1 : TILE_SIZE * 2.5) : TILE_SIZE * 1.25;
      const x = (rand() * 2 - 1) * (WORLD_HALF - 200);
      const y = (rand() * 2 - 1) * (WORLD_HALF - 200);

      // Keep spawn area around (0,0) clear
      if (Math.hypot(x + w / 2, y + h / 2) < 230) continue;

      // Keep generous spacing between obstacles so player never gets trapped
      let tooClose = false;
      for (const o of this.obstacles) {
        if (
          x < o.x + o.w + 95 &&
          x + w + 95 > o.x &&
          y < o.y + o.h + 95 &&
          y + h + 95 > o.y
        ) {
          tooClose = true;
          break;
        }
      }
      if (!tooClose) {
        this.obstacles.push({ x, y, w, h, kind });
      }
    }
  }

  private resolveObstacleCollision(x: number, y: number, radius: number): { x: number; y: number } {
    let rx = x;
    let ry = y;
    for (const o of this.obstacles) {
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
    return { x: rx, y: ry };
  }

  private pointHitsObstacle(x: number, y: number, pad = 0): boolean {
    for (const o of this.obstacles) {
      if (x >= o.x - pad && x <= o.x + o.w + pad && y >= o.y - pad && y <= o.y + o.h + pad) {
        return true;
      }
    }
    return false;
  }

  private getTerrainSpeedMult(x: number, y: number): number {
    for (const p of this.patches) {
      if (x >= p.x && x <= p.x + p.w && y >= p.y && y <= p.y + p.h) {
        if (p.kind === 'water' || p.kind === 'soulsand') return 0.78;
        if (p.kind === 'speedpad') return 1.28;
        if (p.kind === 'path') return 1.1;
      }
    }
    return 1.0;
  }

  private initFreshRun() {
    const baseMaxHp = 10 + (this.upgrades.max_hp || 0);
    this.maxHp = baseMaxHp;
    this.hp = baseMaxHp;

    const rawStartGold = 50 + (this.upgrades.start_gold || 0) * 30;
    this.gold = this.characterId === 'lin_dad' ? Math.round(rawStartGold * 1.2) : rawStartGold;

    const starterId = CHARACTERS[this.characterId].starterWeapon;
    const startLv = this.characterId === 'lin_salmon' ? 2 : 1;
    this.weapons = [
      {
        uid: nextUid('w'),
        id: starterId,
        level: Math.min(MAX_WEAPON_LEVEL, startLv),
        cooldownTimer: 0.2,
      },
    ];
    this.discoveredWeapons.add(starterId);

    this.items = [null, null, null];
    this.ultCooldown = 0;
    this.currentWaveTier = 1;
    this.showBanner(`第 ${this.stageId} 關開始！善用地形掩體，收集 56 種武器分支！`, 3.5);
  }

  private restoreState(s: SerializableMidRunState) {
    this.playerX = s.playerX;
    this.playerY = s.playerY;
    this.partnerX = s.partnerX;
    this.partnerY = s.partnerY;
    this.hp = s.hp;
    this.maxHp = s.maxHp;
    this.level = s.level;
    this.xp = s.xp;
    this.xpToNext = s.xpToNext;
    this.gold = s.gold;
    this.kills = s.kills;
    this.elapsedSeconds = s.elapsedSeconds;
    this.currentWaveTier = Math.min(5, Math.floor(this.elapsedSeconds / 180) + 1);
    this.stageCleared = s.stageCleared;
    this.dinoActive = s.dinoActive;
    this.dinoKilled = s.dinoKilled;
    this.weapons = s.weapons.filter((w) => Boolean(WEAPONS[w.id])).map((w) => ({ ...w }));
    this.items = [s.items[0] ?? null, s.items[1] ?? null, s.items[2] ?? null];
    this.ultCooldown = s.ultCooldown;
    this.invincibleTimer = s.invincibleTimer;
    this.freezeTimer = s.freezeTimer;
    this.discoveredWeapons = new Set(s.discoveredWeapons);

    if (this.dinoActive && !this.dinoKilled) {
      this.spawnDinosaur(s.dinoHp || undefined);
    }
    this.showBanner('已載入上次存檔，繼續戰鬥！', 3);
  }

  public serialize(): SerializableMidRunState {
    const dino = this.enemies.find((e) => e.isDino);
    return {
      version: 1,
      stageId: this.stageId,
      characterId: this.characterId,
      partnerId: this.partnerId,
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
      discoveredWeapons: Array.from(this.discoveredWeapons),
    };
  }

  public start() {
    this.lastTimestamp = performance.now();
    soundEngine.startBgm(this.stageId);
    const loop = (ts: number) => {
      const rawDt = Math.min(0.05, Math.max(0.001, (ts - this.lastTimestamp) / 1000));
      this.lastTimestamp = ts;

      if (!this.paused && !this.gameOver && !this.levelUpChoices) {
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

  public toggleSpeed() {
    this.speedMult = this.speedMult === 1 ? 2 : 1;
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
    } else if (this.weapons.length < MAX_WEAPON_SLOTS) {
      this.weapons.push({
        uid: nextUid('w'),
        id: choice.weaponId,
        level: choice.displayLevel,
        cooldownTimer: 0.1,
      });
      this.discoveredWeapons.add(choice.weaponId);
      soundEngine.playPickup();
      this.addFloatingText(
        this.playerX,
        this.playerY - 30,
        `獲得 ${WEAPONS[choice.weaponId].name} Lv.${choice.displayLevel}`,
        WEAPONS[choice.weaponId].color,
        15
      );
    } else {
      const existing = this.weapons.find((w) => w.id === choice.weaponId && w.level < MAX_WEAPON_LEVEL);
      if (existing) {
        existing.level = Math.min(MAX_WEAPON_LEVEL, existing.level + 1);
        soundEngine.playFuse(false);
        this.addFloatingText(
          this.playerX,
          this.playerY - 30,
          `${WEAPONS[existing.id].name} 升級至 Lv.${existing.level}!`,
          '#fde047',
          15
        );
      } else {
        this.gold += 50;
        soundEngine.playCoin();
      }
    }

    this.levelUpChoices = null;
    this.pendingLevelUps = Math.max(0, this.pendingLevelUps - 1);
    if (this.pendingLevelUps > 0) {
      this.openLevelUpModal();
    }
    this.emitHud();
  }

  public fuseWeaponSlots(indexA: number, indexB: number): boolean {
    if (indexA === indexB) return false;
    const wA = this.weapons[indexA];
    const wB = this.weapons[indexB];
    if (!wA || !wB) return false;

    const check = canFuseWeapons(wA, wB);
    if (!check.canFuse || !check.resultId || !check.resultLevel) return false;

    const low = Math.min(indexA, indexB);
    const high = Math.max(indexA, indexB);
    this.weapons.splice(high, 1);
    this.weapons[low] = {
      uid: nextUid('w'),
      id: check.resultId,
      level: check.resultLevel,
      cooldownTimer: 0.1,
    };
    this.discoveredWeapons.add(check.resultId);
    soundEngine.playFuse(Boolean(check.isSuper));
    this.shockwaves.push({
      x: this.playerX,
      y: this.playerY,
      radius: 10,
      maxRadius: check.isSuper ? 220 : 120,
      color: WEAPONS[check.resultId].color,
      life: 0.45,
      maxLife: 0.45,
    });
    const label = check.isSuper
      ? `超武融合！${WEAPONS[check.resultId].name} Lv.${check.resultLevel}`
      : `融合升級！${WEAPONS[check.resultId].name} Lv.${check.resultLevel}`;
    this.addFloatingText(this.playerX, this.playerY - 40, label, '#fde047', check.isSuper ? 19 : 16);
    if (check.isSuper) {
      this.showBanner(`✨ 超武誕生：${WEAPONS[check.resultId].name}！`, 2.6);
    }
    this.emitHud();
    return true;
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

  private getAttackMult(): number {
    return 1 + (this.upgrades.attack || 0) * 0.1;
  }

  private getMoveSpeed(): number {
    return 225 * (1 + (this.upgrades.move_speed || 0) * 0.06);
  }

  private getPickupRadius(): number {
    return 98 * (1 + (this.upgrades.pickup_range || 0) * 0.15);
  }

  private getXpMult(): number {
    const partnerBonus = this.partnerId === 'lin_salmon' ? 0.1 : 0;
    return 1 + (this.upgrades.xp_gain || 0) * 0.1 + partnerBonus;
  }

  private update(dt: number) {
    this.elapsedSeconds += dt;

    if (this.bannerTimer > 0) {
      this.bannerTimer -= dt;
      if (this.bannerTimer <= 0) this.bannerMessage = null;
    }
    if (this.hurtIFrames > 0) this.hurtIFrames -= dt;
    if (this.ultCooldown > 0) this.ultCooldown = Math.max(0, this.ultCooldown - dt);
    if (this.cryingAnimTimer > 0) this.cryingAnimTimer -= dt;
    if (this.invincibleTimer > 0) this.invincibleTimer = Math.max(0, this.invincibleTimer - dt);
    if (this.freezeTimer > 0) this.freezeTimer = Math.max(0, this.freezeTimer - dt);

    // Every 3 minutes (180s): Monster Wave Evolution!
    const nextWave = Math.min(5, Math.floor(this.elapsedSeconds / 180) + 1);
    if (nextWave > this.currentWaveTier) {
      this.currentWaveTier = nextWave;
      soundEngine.playDinoRoar();
      this.showBanner(`⚠️ ${WAVE_NAMES[nextWave - 1]}！怪物全面進化升級，菁英首領登場！`, 4.5);
      this.spawnWaveElite(nextWave);
      this.spawnSurroundRing(20 + nextWave * 5);
    }

    // 15-minute mark: Stage Clear + Dinosaur Climax!
    if (!this.stageCleared && this.elapsedSeconds >= STAGE_DURATION_SECONDS) {
      this.stageCleared = true;
      this.dinoActive = true;
      soundEngine.playVictory();
      setTimeout(() => soundEngine.playDinoRoar(), 450);
      this.showBanner('🎉 撐過 15 分鐘！關卡突破！警告：巨型恐龍來清場了（碰到即死）！', 6);
      this.spawnDinosaur();
    }

    if (this.dinoActive && !this.dinoKilled) {
      this.postDinoBonusTimer += dt;
      if (this.postDinoBonusTimer >= 10) {
        this.postDinoBonusTimer -= 10;
        const bonus = 50;
        this.gold += bonus;
        this.addFloatingText(this.playerX, this.playerY - 40, `恐龍追擊生存獎金 +${bonus}G!`, '#fde047', 16);
      }
    }

    this.updatePlayer(dt);
    this.updatePartner(dt);
    this.updateWeapons(dt);
    this.updateOrbitalsAndAura(dt);
    this.updateGroundZones(dt);
    this.updateSpawning(dt);
    this.updateProjectiles(dt);
    this.updateEnemies(dt);
    this.updateEnemyBullets(dt);
    this.updatePickups(dt);
    this.updateEffects(dt);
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

    if (dx !== 0 || dy !== 0) {
      const terrainMult = this.getTerrainSpeedMult(this.playerX, this.playerY);
      const spd = this.getMoveSpeed() * terrainMult;
      const nextX = Math.max(-WORLD_HALF + 32, Math.min(WORLD_HALF - 32, this.playerX + dx * spd * dt));
      const nextY = Math.max(-WORLD_HALF + 32, Math.min(WORLD_HALF - 32, this.playerY + dy * spd * dt));
      const resolved = this.resolveObstacleCollision(nextX, nextY, 16);
      this.playerX = resolved.x;
      this.playerY = resolved.y;
      if (Math.abs(dx) > 0.05) this.playerFacingRight = dx > 0;
      this.playerWalkPhase += dt * 11;
    }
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

    this.partnerAttackTimer -= dt;
    if (this.partnerAttackTimer <= 0) {
      const target = this.findNearestEnemy(this.partnerX, this.partnerY, 400);
      if (target) {
        const ang = Math.atan2(target.y - this.partnerY, target.x - this.partnerX);
        const dmg = Math.round((16 + this.level * 2.2) * this.getAttackMult());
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
          pierce: 2,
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
      } else {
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

  private getOrbitalSpecs(): {
    count: number;
    radius: number;
    damage: number;
    color: string;
    accentColor: string;
    isSuper: boolean;
  }[] {
    const specs: {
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
      const lvMult = 1 + (w.level - 1) * 0.36;
      specs.push({
        count: Math.min(14, (def.isSuper ? 4 : 2) + w.level),
        radius: 88 + ringIdx * 34 + w.level * 12,
        damage: Math.round(def.baseDamage * lvMult * this.getAttackMult()),
        color: def.color,
        accentColor: def.accentColor,
        isSuper: def.isSuper,
      });
      ringIdx++;
    }
    return specs;
  }

  private getGarlicAuraSpec(): { radius: number; damage: number; color: string } | null {
    let best: { radius: number; damage: number; color: string } | null = null;
    for (const w of this.weapons) {
      const def = WEAPONS[w.id];
      if (!def) continue;
      if (def.pattern === 'aura_anvil' || w.id === 'void_hammer') {
        const rad = (def.isSuper ? 124 : 84) + w.level * 16;
        const dmg = Math.round((def.isSuper ? 22 : 12) * (1 + (w.level - 1) * 0.34) * this.getAttackMult());
        if (!best || rad > best.radius) {
          best = { radius: rad, damage: dmg, color: def.color };
        }
      }
    }
    return best;
  }

  private updateOrbitalsAndAura(dt: number) {
    this.orbitalAngle += dt * 3.6;
    for (const [eid, cd] of this.orbitalHitCooldowns.entries()) {
      if (cd - dt <= 0) this.orbitalHitCooldowns.delete(eid);
      else this.orbitalHitCooldowns.set(eid, cd - dt);
    }

    const orbitals = this.getOrbitalSpecs();
    for (let sIdx = 0; sIdx < orbitals.length; sIdx++) {
      const spec = orbitals[sIdx];
      const dir = sIdx % 2 === 0 ? 1 : -1.2;
      for (let i = 0; i < spec.count; i++) {
        const ang = this.orbitalAngle * dir + (Math.PI * 2 * i) / spec.count;
        const ox = this.playerX + Math.cos(ang) * spec.radius;
        const oy = this.playerY + Math.sin(ang) * spec.radius;
        const orbRad = spec.isSuper ? 19 : 15;
        for (const e of this.enemies) {
          if (this.orbitalHitCooldowns.has(e.id)) continue;
          if (Math.hypot(e.x - ox, e.y - oy) <= e.radius + orbRad) {
            this.orbitalHitCooldowns.set(e.id, 0.22);
            this.damageEnemy(e, spec.damage, spec.color);
            if (!e.isDino) {
              const pushAng = Math.atan2(e.y - this.playerY, e.x - this.playerX);
              e.x += Math.cos(pushAng) * 24;
              e.y += Math.sin(pushAng) * 24;
            }
          }
        }
      }
    }

    const aura = this.getGarlicAuraSpec();
    if (aura) {
      this.auraTickTimer -= dt;
      if (this.auraTickTimer <= 0) {
        this.auraTickTimer = 0.4;
        for (const e of this.enemies) {
          const d = Math.hypot(e.x - this.playerX, e.y - this.playerY);
          if (d <= aura.radius + e.radius) {
            this.damageEnemy(e, aura.damage, aura.color);
            if (!e.isDino && d > 1) {
              e.x += ((e.x - this.playerX) / d) * 18;
              e.y += ((e.y - this.playerY) / d) * 18;
            }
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
      z.tickTimer -= dt;
      if (z.tickTimer <= 0) {
        z.tickTimer = 0.35;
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
      if (def.pattern === 'orbital' && !def.isSuper) continue;
      w.cooldownTimer -= dt;
      if (w.cooldownTimer <= 0) {
        // Smooth cooldown reduction all the way to Lv.10!
        const cdScale = Math.max(0.32, 1 - (w.level - 1) * 0.075);
        this.fireWeapon(w);
        w.cooldownTimer = def.baseCooldown * cdScale;
      }
    }
  }

  private fireWeapon(w: WeaponInstance) {
    const def = WEAPONS[w.id];
    if (!def) return;
    const lvMult = 1 + (w.level - 1) * 0.36;
    const dmg = Math.round(def.baseDamage * lvMult * this.getAttackMult());
    const target = this.findNearestEnemy(this.playerX, this.playerY, def.range + 220 + w.level * 22);
    const baseAngle = target
      ? Math.atan2(target.y - this.playerY, target.x - this.playerX)
      : this.playerFacingRight
      ? 0
      : Math.PI;
    const slowDur = def.slow ? 2.4 : undefined;

    switch (def.pattern) {
      case 'whip': {
        soundEngine.playSword();
        const dir = this.playerFacingRight ? 1 : -1;
        const slashW = (def.isSuper ? 175 : 130) + w.level * 24;
        const slashH = (def.isSuper ? 46 : 36) + w.level * 5;
        const dirs = w.level >= 3 || def.isSuper ? [dir, -dir] : [dir];
        dirs.forEach((d, idx) => {
          this.projectiles.push({
            x: this.playerX + d * (slashW * 0.55),
            y: this.playerY + (idx === 1 ? -10 : 0),
            vx: d * 45,
            vy: 0,
            radius: slashH * 0.65,
            width: slashW,
            height: slashH,
            damage: dmg,
            color: def.color,
            accentColor: def.accentColor,
            life: 0.24,
            maxLife: 0.24,
            pierce: 99,
            hitIds: new Set(),
            kind: 'whip',
            knockback: 40,
            slowDuration: slowDur,
          });
        });
        // Lv.6+ adds upper/lower shockwave slashes for massive area coverage!
        if (w.level >= 6) {
          const yOffsets = w.level >= 9 ? [-slashH * 1.15, slashH * 1.15] : [-slashH * 1.1];
          yOffsets.forEach((yo) => {
            this.projectiles.push({
              x: this.playerX,
              y: this.playerY + yo,
              vx: 0,
              vy: 0,
              radius: slashH * 0.6,
              width: slashW * 1.25,
              height: slashH * 0.85,
              damage: Math.round(dmg * 0.85),
              color: def.color,
              accentColor: def.accentColor,
              life: 0.24,
              maxLife: 0.24,
              pierce: 99,
              hitIds: new Set(),
              kind: 'whip',
              knockback: 35,
              slowDuration: slowDur,
            });
          });
        }
        break;
      }
      case 'fire_zone': {
        soundEngine.playShoot();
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
        soundEngine.playShoot();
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
        soundEngine.playShoot();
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
        this.damageEnemy(e, damage, color);
      }
    }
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

      if (p.gravity) {
        p.vy += p.gravity * dt;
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

      if (p.bounceScreen) {
        let bounced = false;
        if (p.x < this.playerX - halfW && p.vx < 0) {
          p.vx = -p.vx;
          bounced = true;
        } else if (p.x > this.playerX + halfW && p.vx > 0) {
          p.vx = -p.vx;
          bounced = true;
        }
        if (p.y < this.playerY - halfH && p.vy < 0) {
          p.vy = -p.vy;
          bounced = true;
        } else if (p.y > this.playerY + halfH && p.vy > 0) {
          p.vy = -p.vy;
          bounced = true;
        }
        if (bounced) {
          p.hitIds.clear();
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
        if (p.kind === 'whip' && p.width && p.height) {
          hit =
            Math.abs(e.x - p.x) <= p.width / 2 + e.radius &&
            Math.abs(e.y - p.y) <= p.height / 2 + e.radius;
        } else {
          hit = Math.hypot(e.x - p.x, e.y - p.y) <= e.radius + p.radius;
        }

        if (hit) {
          p.hitIds.add(e.id);
          if (p.explodeRadius && p.kind !== 'tnt') {
            this.triggerExplosion(p.x, p.y, p.explodeRadius, p.damage, p.color);
          } else {
            this.damageEnemy(e, p.damage, p.color);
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
          if (p.knockback && !e.isDino) {
            const ang = Math.atan2(e.y - this.playerY, e.x - this.playerX);
            e.x += Math.cos(ang) * p.knockback;
            e.y += Math.sin(ang) * p.knockback;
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

      if (!consumed && p.life > 0) {
        alive.push(p);
      }
    }
    this.projectiles = alive.concat(spawned);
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
  }

  private updateSpawning(dt: number) {
    // Frequent surging surround rings every 26 seconds for genuine challenge!
    this.ringSpawnTimer -= dt;
    if (this.ringSpawnTimer <= 0) {
      this.ringSpawnTimer = 26;
      this.spawnSurroundRing(18 + this.currentWaveTier * 5);
    }

    // High-density monster cap (480!)
    if (this.enemies.length >= 480) return;
    this.spawnTimer -= dt;
    if (this.spawnTimer > 0) return;

    const wave = this.currentWaveTier;
    const batchCount = 6 + wave * 3 + Math.floor(Math.random() * 3); // 9 -> 23 monsters per wave pulse!

    for (let i = 0; i < batchCount; i++) {
      if (this.enemies.length >= 480) break;
      const ang = Math.random() * Math.PI * 2;
      const dist = 410 + Math.random() * 170;
      const sx = Math.max(-WORLD_HALF + 40, Math.min(WORLD_HALF - 40, this.playerX + Math.cos(ang) * dist));
      const sy = Math.max(-WORLD_HALF + 40, Math.min(WORLD_HALF - 40, this.playerY + Math.sin(ang) * dist));
      if (this.pointHitsObstacle(sx, sy, 18)) continue;
      const kind = this.pickEnemyKind(wave);
      const isElite = wave >= 2 && Math.random() < 0.04 * wave;
      this.spawnSingleEnemy(kind, sx, sy, wave, isElite);
    }

    // Relentless spawn cadence (0.58s at Wave 1 -> 0.18s at Wave 5)
    this.spawnTimer = Math.max(0.18, 0.58 - (wave - 1) * 0.1);
  }

  private spawnSurroundRing(count: number) {
    const wave = this.currentWaveTier;
    const radius = 385;
    const kind = this.pickEnemyKind(wave);
    for (let i = 0; i < count; i++) {
      if (this.enemies.length >= 480) break;
      const ang = (Math.PI * 2 * i) / count;
      const sx = Math.max(-WORLD_HALF + 40, Math.min(WORLD_HALF - 40, this.playerX + Math.cos(ang) * radius));
      const sy = Math.max(-WORLD_HALF + 40, Math.min(WORLD_HALF - 40, this.playerY + Math.sin(ang) * radius));
      if (this.pointHitsObstacle(sx, sy, 18)) continue;
      this.spawnSingleEnemy(kind, sx, sy, wave, false);
    }
  }

  private spawnWaveElite(wave: number) {
    const eliteKinds: EnemyKind[] = ['creeper', 'witch', 'golem', 'warden', 'warden'];
    const kind = eliteKinds[Math.min(eliteKinds.length - 1, wave - 1)];
    const ang = Math.random() * Math.PI * 2;
    const sx = Math.max(-WORLD_HALF + 60, Math.min(WORLD_HALF - 60, this.playerX + Math.cos(ang) * 380));
    const sy = Math.max(-WORLD_HALF + 60, Math.min(WORLD_HALF - 60, this.playerY + Math.sin(ang) * 380));
    this.spawnSingleEnemy(kind, sx, sy, wave, true);
  }

  private spawnSingleEnemy(kind: EnemyKind, sx: number, sy: number, wave: number, isElite: boolean) {
    const stage = STAGES[this.stageId - 1] || STAGES[0];
    const waveHpMult = 1 + (wave - 1) * 0.85;
    const hpScale = stage.difficultyMult * waveHpMult * (isElite ? 4.0 : 1);
    const spdScale = 1.15 + (wave - 1) * 0.1;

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

    if (isElite) {
      radius = Math.round(radius * 1.35);
      xpValue *= 4;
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

  private spawnDinosaur(overrideHp?: number) {
    const ang = Math.random() * Math.PI * 2;
    const sx = this.playerX + Math.cos(ang) * 420;
    const sy = this.playerY + Math.sin(ang) * 420;
    const stage = STAGES[this.stageId - 1] || STAGES[0];
    const maxHp = Math.round(9000 * stage.difficultyMult);
    this.enemies.push({
      id: this.enemyIdCounter++,
      kind: 'dino',
      x: sx,
      y: sy,
      vx: 0,
      vy: 0,
      radius: 44,
      hp: overrideHp ?? maxHp,
      maxHp,
      speed: 192 + this.stageId * 14,
      xpValue: 500,
      goldChance: 1,
      shootTimer: 99,
      slowTimer: 0,
      hurtTimer: 0,
      walkPhase: 0,
      facingRight: true,
      isDino: true,
    });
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

      const dx = this.playerX - e.x;
      const dy = this.playerY - e.y;
      const dist = Math.hypot(dx, dy) || 1;
      e.facingRight = dx >= 0;

      // Despawn very far stragglers so fresh hordes keep surging around the player
      if (!e.isDino && !e.isElite && dist > 1150) {
        continue;
      }

      let moveMult = 1;
      if (isFrozen) {
        moveMult = e.isDino ? 0.22 : 0;
      } else if (e.slowTimer > 0) {
        moveMult = e.isDino ? 0.75 : 0.45;
      }

      if (moveMult > 0) {
        const spd = e.speed * moveMult;
        let nx = e.x + (dx / dist) * spd * dt;
        let ny = e.y + (dy / dist) * spd * dt;

        // Lightweight neighbor separation so monsters form a dense surging wall instead of stacking on 1 point
        if (!e.isDino && i > 0) {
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

        const canFly = e.isDino || e.kind === 'ghast' || e.kind === 'blaze';
        if (canFly) {
          e.x = nx;
          e.y = ny;
        } else {
          const resolved = this.resolveObstacleCollision(nx, ny, e.radius);
          e.x = resolved.x;
          e.y = resolved.y;
        }
        e.walkPhase += dt * (e.isDino ? 8 : 7);
      }

      if (!isFrozen && !e.isDino && dist < 480) {
        if (
          e.kind === 'skeleton' ||
          e.kind === 'witch' ||
          e.kind === 'blaze' ||
          e.kind === 'ghast' ||
          e.kind === 'shulker' ||
          e.kind === 'warden'
        ) {
          e.shootTimer -= dt;
          if (e.shootTimer <= 0) {
            this.fireEnemyBullets(e, Math.atan2(dy, dx));
            e.shootTimer =
              e.kind === 'shulker' ? 2.0 : e.kind === 'warden' ? 2.1 : e.kind === 'witch' ? 2.3 : 2.6;
          }
        }
      }

      if (dist < e.radius + 15) {
        if (this.invincibleTimer > 0) {
          if (!e.isDino) {
            this.damageEnemy(e, 70 * dt * 10, '#facc15');
          }
        } else if (e.isDino) {
          this.handlePlayerHit(true);
        } else if (this.hurtIFrames <= 0) {
          this.handlePlayerHit(false);
        }
      }

      if (e.hp > 0) alive.push(e);
      else this.handleEnemyKilled(e);
    }

    this.enemies = alive;
  }

  private fireEnemyBullets(e: Enemy, aimAngle: number) {
    if (this.enemyBullets.length > 260) return;
    if (e.kind === 'skeleton') {
      this.enemyBullets.push({
        x: e.x, y: e.y,
        vx: Math.cos(aimAngle) * 215, vy: Math.sin(aimAngle) * 215,
        radius: 5, color: '#f8fafc', life: 3.2,
      });
    } else if (e.kind === 'witch') {
      for (let i = 0; i < 4; i++) {
        const a = aimAngle + (Math.PI / 2) * i;
        this.enemyBullets.push({
          x: e.x, y: e.y,
          vx: Math.cos(a) * 185, vy: Math.sin(a) * 185,
          radius: 6, color: '#a855f7', life: 3.0,
        });
      }
    } else if (e.kind === 'blaze') {
      for (let i = -1; i <= 1; i++) {
        const a = aimAngle + i * 0.24;
        this.enemyBullets.push({
          x: e.x, y: e.y,
          vx: Math.cos(a) * 200, vy: Math.sin(a) * 200,
          radius: 6, color: '#fb923c', life: 3.2,
        });
      }
    } else if (e.kind === 'ghast') {
      this.enemyBullets.push({
        x: e.x, y: e.y,
        vx: Math.cos(aimAngle) * 180, vy: Math.sin(aimAngle) * 180,
        radius: 9, color: '#f43f5e', life: 3.8,
      });
    } else if (e.kind === 'shulker') {
      for (let i = 0; i < 6; i++) {
        const a = aimAngle + (Math.PI * 2 * i) / 6;
        this.enemyBullets.push({
          x: e.x, y: e.y,
          vx: Math.cos(a) * 165, vy: Math.sin(a) * 165,
          radius: 6, color: '#e879f9', life: 3.5,
        });
      }
    } else if (e.kind === 'warden') {
      for (let i = -1; i <= 1; i++) {
        const a = aimAngle + i * 0.14;
        this.enemyBullets.push({
          x: e.x, y: e.y,
          vx: Math.cos(a) * 260, vy: Math.sin(a) * 260,
          radius: 7, color: '#22d3ee', life: 3.0,
        });
      }
    }
  }

  private updateEnemyBullets(dt: number) {
    const alive: EnemyBullet[] = [];
    const frozen = this.freezeTimer > 0;
    for (const b of this.enemyBullets) {
      b.life -= dt;
      if (b.life <= 0) continue;
      if (!frozen) {
        b.x += b.vx * dt;
        b.y += b.vy * dt;
      }
      // Solid terrain obstacles block enemy bullets (tactical cover!)
      if (this.pointHitsObstacle(b.x, b.y, b.radius * 0.5)) {
        this.spawnBurst(b.x, b.y, b.color, 4);
        continue;
      }
      if (Math.hypot(b.x - this.playerX, b.y - this.playerY) <= b.radius + 14) {
        if (this.invincibleTimer <= 0 && this.hurtIFrames <= 0) {
          this.handlePlayerHit(false);
        }
        continue;
      }
      alive.push(b);
    }
    this.enemyBullets = alive;
  }

  private handlePlayerHit(instantKill: boolean) {
    if (this.gameOver) return;

    if (instantKill) {
      const reviveIdx = this.items.indexOf('revive');
      if (reviveIdx !== -1) {
        this.consumeReviveTotem(reviveIdx, '復活圖騰擋下了恐龍一擊！');
        return;
      }
      this.hp = 0;
      this.triggerGameOver('被 15 分鐘清場恐龍一口吃掉了！');
      return;
    }

    this.hp = Math.max(0, this.hp - 1);
    this.hurtIFrames = 0.85;
    soundEngine.playHurt();
    this.addFloatingText(this.playerX, this.playerY - 26, '-1 ♥', '#ef4444', 16);

    if (this.hp <= 0) {
      const reviveIdx = this.items.indexOf('revive');
      if (reviveIdx !== -1) {
        this.consumeReviveTotem(reviveIdx, '✨ 復活圖騰發動！重獲新生！');
        return;
      }
      this.triggerGameOver('血量歸零，倒在像素怪物海之中！');
    }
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

  private damageEnemy(e: Enemy, amount: number, color: string) {
    e.hp -= amount;
    e.hurtTimer = 0.1;
    soundEngine.playHit();
    this.addFloatingText(
      e.x + (Math.random() - 0.5) * 16,
      e.y - e.radius,
      `${Math.round(amount)}`,
      color,
      e.isDino || e.isElite ? 15 : 12
    );
  }

  private handleEnemyKilled(e: Enemy) {
    this.kills += 1;
    this.spawnBurst(
      e.x,
      e.y,
      e.isDino ? '#22c55e' : e.isElite ? '#facc15' : '#a3e635',
      e.isDino ? 40 : e.isElite ? 18 : 7
    );

    if (e.isDino) {
      this.dinoKilled = true;
      const bonus = 500 * this.stageId;
      this.gold += bonus;
      soundEngine.playVictory();
      this.showBanner(`🦖 不可思議！你竟然擊殺了清場恐龍！獲得屠龍賞金 +${bonus}G！`, 6);
      return;
    }

    const stage = STAGES[this.stageId - 1] || STAGES[0];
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
        value: Math.round((e.isElite ? 35 : 5 + Math.random() * 6) * stage.goldMult),
        bobOffset: Math.random() * 6,
      });
    }

    if (e.isElite || Math.random() < 0.03) {
      const itemId = ITEM_IDS[Math.floor(Math.random() * ITEM_IDS.length)];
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

      if (p.kind !== 'item' && (dist < pickupRadius || p.magnetized)) {
        const pullSpeed = p.magnetized ? 580 : 360;
        if (dist > 1) {
          p.x += (dx / dist) * pullSpeed * dt;
          p.y += (dy / dist) * pullSpeed * dt;
        }
      }

      if (dist < 24) {
        if (p.kind === 'xp') {
          this.gainXp(Math.round(p.value * this.getXpMult()));
        } else if (p.kind === 'gold') {
          this.gold += p.value;
          soundEngine.playCoin();
          this.addFloatingText(this.playerX, this.playerY - 22, `+${p.value}G`, '#fde047', 12);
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

    if (alive.length > 320) {
      alive.splice(0, alive.length - 320);
    }
    this.pickups = alive;
  }

  private gainXp(amount: number) {
    this.xp += amount;
    while (this.xp >= this.xpToNext) {
      this.xp -= this.xpToNext;
      this.level += 1;
      this.xpToNext = Math.round(22 + this.level * 15 + Math.pow(this.level, 1.35) * 4);

      this.maxHp += 1;
      this.hp = Math.min(this.maxHp, this.hp + 1);

      const baseLvGold = 20 + this.level * 3;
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

  private openLevelUpModal() {
    const baseLv = this.characterId === 'lin_salmon' ? 2 : 1;
    let choices: LevelUpChoice[] = [];

    if (this.weapons.length >= MAX_WEAPON_SLOTS) {
      // Offer up to 2 owned weapons under Lv.10 so players can smoothly upgrade to Lv.10!
      const upgradeable = this.weapons
        .filter((w) => w.level < MAX_WEAPON_LEVEL)
        .sort(() => Math.random() - 0.5);
      const uniqueIds: WeaponId[] = [];
      for (const w of upgradeable) {
        if (!uniqueIds.includes(w.id)) uniqueIds.push(w.id);
        if (uniqueIds.length >= 2) break;
      }
      choices = uniqueIds.map((wId) => {
        const owned = this.weapons.find((w) => w.id === wId && w.level < MAX_WEAPON_LEVEL)!;
        return {
          uid: nextUid('choice'),
          weaponId: wId,
          displayLevel: Math.min(MAX_WEAPON_LEVEL, owned.level + 1),
        };
      });
      // Fill remaining choices with base weapons or Gold+Heal pack
      const extras = [...BASE_WEAPON_IDS].sort(() => Math.random() - 0.5);
      while (choices.length < 2) {
        const wId = extras.pop() || BASE_WEAPON_IDS[0];
        choices.push({ uid: nextUid('choice'), weaponId: wId, displayLevel: baseLv });
      }
      choices.push({
        uid: nextUid('choice'),
        weaponId: extras[0] || BASE_WEAPON_IDS[0],
        displayLevel: baseLv,
        isBonusGold: true,
        goldAmount: 90 + this.level * 6,
      });
    } else {
      const pool = [...BASE_WEAPON_IDS].sort(() => Math.random() - 0.5).slice(0, 3);
      choices = pool.map((wId) => ({
        uid: nextUid('choice'),
        weaponId: wId,
        displayLevel: Math.min(MAX_WEAPON_LEVEL, baseLv),
      }));
    }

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

    // 1. Minecraft Voxel Ground Tiles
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

        const outOfBounds =
          wx < -WORLD_HALF || wx >= WORLD_HALF || wy < -WORLD_HALF || wy >= WORLD_HALF;
        if (outOfBounds) {
          ctx.fillStyle = (c + r) % 2 === 0 ? '#18181b' : '#27272a';
          ctx.fillRect(sx, sy, TILE_SIZE, TILE_SIZE);
          continue;
        }

        ctx.fillStyle = (c + r) % 2 === 0 ? stage.tileA : stage.tileB;
        ctx.fillRect(sx, sy, TILE_SIZE, TILE_SIZE);

        const hash = Math.abs((c * 73856093) ^ (r * 19349663)) % 17;
        if (hash < 3) {
          ctx.fillStyle = stage.tileAccent;
          ctx.fillRect(sx + (hash + 2) * 8, sy + ((hash * 5) % 4) * 10 + 4, 8, 8);
        }
      }
    }

    ctx.translate(-camX, -camY);

    // 1.5 Diverse Biome Floor Patches (Ponds, Paths, Soul Sand, Lava, End Speed Pads)
    for (const p of this.patches) {
      if (p.x + p.w < camX - 50 || p.x > camX + w + 50 || p.y + p.h < camY - 50 || p.y > camY + h + 50) {
        continue;
      }
      if (p.kind === 'water') {
        ctx.fillStyle = '#0284c7';
        ctx.fillRect(p.x, p.y, p.w, p.h);
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 3;
        ctx.strokeRect(p.x + 3, p.y + 3, p.w - 6, p.h - 6);
      } else if (p.kind === 'path') {
        ctx.fillStyle = '#9ca3af';
        ctx.fillRect(p.x, p.y, p.w, p.h);
        ctx.strokeStyle = '#6b7280';
        ctx.lineWidth = 2;
        ctx.strokeRect(p.x, p.y, p.w, p.h);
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
        ctx.fillStyle = 'rgba(56, 189, 248, 0.28)';
        ctx.fillRect(p.x, p.y, p.w, p.h);
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 3;
        ctx.strokeRect(p.x + 2, p.y + 2, p.w - 4, p.h - 4);
      } else if (p.kind === 'chorus') {
        ctx.fillStyle = 'rgba(147, 51, 234, 0.35)';
        ctx.fillRect(p.x, p.y, p.w, p.h);
      }
    }

    // 2. Ground Burning / Frost / Poison Zones
    for (const z of this.groundZones) {
      ctx.save();
      ctx.globalAlpha = Math.min(0.45, (z.life / z.maxLife) * 0.55);
      ctx.fillStyle = z.color;
      ctx.beginPath();
      ctx.arc(z.x, z.y, z.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();
    }

    // 3. Garlic-style Gravity Aura
    const aura = this.getGarlicAuraSpec();
    if (aura) {
      ctx.save();
      const pulse = 0.16 + Math.sin(Date.now() / 160) * 0.05;
      ctx.fillStyle = aura.color;
      ctx.globalAlpha = pulse;
      ctx.beginPath();
      ctx.arc(this.playerX, this.playerY, aura.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 0.5;
      ctx.strokeStyle = aura.color;
      ctx.lineWidth = 3;
      ctx.setLineDash([8, 6]);
      ctx.stroke();
      ctx.restore();
    }

    // 4. Solid Minecraft Obstacles (Trees, Rocks, Ruins, Pillars)
    for (const o of this.obstacles) {
      if (o.x + o.w < camX - 60 || o.x > camX + w + 60 || o.y + o.h < camY - 60 || o.y > camY + h + 60) {
        continue;
      }
      drawObstacleSprite(ctx, o.kind, o.x, o.y, o.w, o.h);
    }

    // 5. Shockwaves
    for (const s of this.shockwaves) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, s.life / s.maxLife) * 0.65;
      ctx.strokeStyle = s.color;
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // 6. Pickups
    const nowSec = Date.now() / 1000;
    for (const p of this.pickups) {
      const bob = Math.sin(nowSec * 5 + p.bobOffset) * 3;
      if (p.kind === 'xp') {
        ctx.fillStyle = '#065f46';
        ctx.fillRect(p.x - 5, p.y - 5 + bob, 10, 10);
        ctx.fillStyle = '#34d399';
        ctx.fillRect(p.x - 3, p.y - 3 + bob, 6, 6);
      } else if (p.kind === 'gold') {
        ctx.fillStyle = '#92400e';
        ctx.fillRect(p.x - 6, p.y - 6 + bob, 12, 12);
        ctx.fillStyle = '#facc15';
        ctx.fillRect(p.x - 4, p.y - 4 + bob, 8, 8);
      } else if (p.kind === 'item' && p.itemId) {
        ctx.fillStyle = 'rgba(255,255,255,0.22)';
        ctx.fillRect(p.x - 14, p.y - 14 + bob, 28, 28);
        drawItemIcon(ctx, p.itemId, p.x, p.y + bob, 22);
      }
    }

    // 7. Enemies
    const isFrozen = this.freezeTimer > 0;
    for (const e of this.enemies) {
      drawEnemySprite(ctx, e.kind, e.x, e.y, e.radius, e.walkPhase, {
        hurtFlash: e.hurtTimer > 0,
        frozen: isFrozen || e.slowTimer > 0,
        facingRight: e.facingRight,
        isElite: e.isElite,
      });
      if (e.hp < e.maxHp || e.isDino || e.isElite) {
        const bw = e.isDino ? 90 : e.isElite ? 42 : 24;
        const bh = e.isDino ? 8 : 4;
        const bx = e.x - bw / 2;
        const by = e.y - e.radius - (e.isDino ? 22 : e.isElite ? 16 : 9);
        ctx.fillStyle = '#18181b';
        ctx.fillRect(bx - 1, by - 1, bw + 2, bh + 2);
        ctx.fillStyle = e.isDino ? '#ef4444' : e.isElite ? '#facc15' : '#4ade80';
        ctx.fillRect(bx, by, Math.max(0, (e.hp / e.maxHp) * bw), bh);
      }
    }

    // 8. Orbitals
    const orbitals = this.getOrbitalSpecs();
    for (let sIdx = 0; sIdx < orbitals.length; sIdx++) {
      const spec = orbitals[sIdx];
      const dir = sIdx % 2 === 0 ? 1 : -1.2;
      for (let i = 0; i < spec.count; i++) {
        const ang = this.orbitalAngle * dir + (Math.PI * 2 * i) / spec.count;
        const ox = this.playerX + Math.cos(ang) * spec.radius;
        const oy = this.playerY + Math.sin(ang) * spec.radius;
        const sz = spec.isSuper ? 22 : 18;
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(ox - sz / 2 - 2, oy - sz / 2 - 2, sz + 4, sz + 4);
        ctx.fillStyle = spec.color;
        ctx.fillRect(ox - sz / 2, oy - sz / 2, sz, sz);
        ctx.fillStyle = spec.accentColor;
        ctx.fillRect(ox - 4, oy - 4, 8, 8);
      }
    }

    // 9. AI Partner & Main Player
    drawCharacterSprite(
      ctx,
      this.partnerId,
      this.partnerX,
      this.partnerY,
      32,
      this.partnerFacingRight,
      this.partnerWalkPhase,
      { isPartner: true }
    );

    const blinkHide = this.hurtIFrames > 0 && Math.floor(this.hurtIFrames * 16) % 2 === 0;
    if (!blinkHide) {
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
        }
      );
    }

    // 10. Player Projectiles
    for (const p of this.projectiles) {
      ctx.save();
      if ((p.kind === 'laser' || p.kind === 'lightning') && p.endX !== undefined && p.endY !== undefined) {
        ctx.strokeStyle = p.color;
        ctx.lineWidth = p.radius;
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        if (p.kind === 'lightning') {
          const midY = (p.y + p.endY) / 2;
          ctx.lineTo(p.x + (Math.random() - 0.5) * 32, midY - 40);
          ctx.lineTo(p.x + (Math.random() - 0.5) * 32, midY + 40);
        }
        ctx.lineTo(p.endX, p.endY);
        ctx.stroke();
        ctx.strokeStyle = p.accentColor;
        ctx.lineWidth = Math.max(3, p.radius * 0.4);
        ctx.stroke();
      } else if (p.kind === 'whip' && p.width && p.height) {
        ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
        ctx.fillStyle = p.color;
        ctx.fillRect(p.x - p.width / 2, p.y - p.height / 2, p.width, p.height);
        ctx.fillStyle = p.accentColor;
        ctx.fillRect(p.x - p.width / 2 + 6, p.y - p.height / 4, p.width - 12, p.height / 2);
      } else if (p.kind === 'slash') {
        ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
        ctx.strokeStyle = p.color;
        ctx.lineWidth = 12;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.stroke();
      } else if (p.kind === 'scythe') {
        ctx.translate(p.x, p.y);
        ctx.rotate(p.angle ?? 0);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.radius, -4, p.radius * 2, 8);
        ctx.fillStyle = p.accentColor;
        ctx.fillRect(p.radius * 0.2, -p.radius * 0.8, 7, p.radius * 1.4);
      } else if (p.kind === 'anvil' || p.kind === 'meteor') {
        if (p.targetX !== undefined && p.targetY !== undefined) {
          ctx.fillStyle = 'rgba(239, 68, 68, 0.35)';
          ctx.beginPath();
          ctx.arc(p.targetX, p.targetY, p.explodeRadius ?? 60, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = p.color;
        ctx.fillRect(p.x - p.radius, p.y - p.radius, p.radius * 2, p.radius * 2);
        ctx.fillStyle = p.accentColor;
        ctx.fillRect(p.x - p.radius * 0.5, p.y - p.radius * 0.5, p.radius, p.radius);
      } else {
        ctx.fillStyle = '#18181b';
        ctx.fillRect(p.x - p.radius - 1, p.y - p.radius - 1, p.radius * 2 + 2, p.radius * 2 + 2);
        ctx.fillStyle = p.color;
        ctx.fillRect(p.x - p.radius, p.y - p.radius, p.radius * 2, p.radius * 2);
        ctx.fillStyle = p.accentColor;
        ctx.fillRect(p.x - p.radius * 0.45, p.y - p.radius * 0.45, p.radius * 0.9, p.radius * 0.9);
      }
      ctx.restore();
    }

    // 11. Enemy Bullets
    for (const b of this.enemyBullets) {
      ctx.fillStyle = '#18181b';
      ctx.fillRect(b.x - b.radius - 1, b.y - b.radius - 1, b.radius * 2 + 2, b.radius * 2 + 2);
      ctx.fillStyle = b.color;
      ctx.fillRect(b.x - b.radius, b.y - b.radius, b.radius * 2, b.radius * 2);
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
  }

  private emitHud() {
    const dino = this.enemies.find((e) => e.isDino);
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
      waveTier: this.currentWaveTier,
      waveName: WAVE_NAMES[this.currentWaveTier - 1] || WAVE_NAMES[0],
      stageCleared: this.stageCleared,
      dinoActive: this.dinoActive,
      dinoHp: dino ? Math.max(0, Math.round(dino.hp)) : 0,
      dinoMaxHp: dino ? dino.maxHp : 0,
      dinoKilled: this.dinoKilled,
      weapons: this.weapons.map((w) => ({ ...w })),
      items: [...this.items],
      ultCooldown: this.ultCooldown,
      ultMaxCooldown: this.ultMaxCooldown,
      hasActiveUlt: this.characterId === 'lin_enyu',
      invincibleTimer: this.invincibleTimer,
      freezeTimer: this.freezeTimer,
      pendingLevelUps: this.pendingLevelUps,
      levelUpChoices: this.levelUpChoices ? [...this.levelUpChoices] : null,
      bannerMessage: this.bannerMessage,
      paused: this.paused,
      gameOver: this.gameOver,
      gameOverReason: this.gameOverReason,
      discoveredWeapons: Array.from(this.discoveredWeapons),
      speedMult: this.speedMult,
    });
  }
}
