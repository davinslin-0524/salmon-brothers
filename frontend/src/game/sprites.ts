import { CHARACTERS, ITEMS, WEAPONS } from './data';
import { CharacterId, ItemId, WeaponId } from './types';

// Helper to draw crisp pixel blocks (Minecraft voxel aesthetic)
function px(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  color: string
) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

export function drawCharacterSprite(
  ctx: CanvasRenderingContext2D,
  charId: CharacterId,
  x: number,
  y: number,
  size: number,
  facingRight: boolean,
  walkPhase: number,
  opts?: { isPartner?: boolean; hurtFlash?: boolean; invincible?: boolean; crying?: boolean }
) {
  const def = CHARACTERS[charId];
  const s = size / 16; // 16x16 pixel grid
  const bob = Math.sin(walkPhase) * s * 1.1;

  ctx.save();
  ctx.translate(x, y + bob);

  // Shadow
  ctx.fillStyle = 'rgba(0,0,0,0.32)';
  ctx.fillRect(-size * 0.42, size * 0.36 - bob, size * 0.84, size * 0.22);

  // Invincible rainbow aura
  if (opts?.invincible) {
    const hue = (Date.now() / 5) % 360;
    ctx.strokeStyle = `hsl(${hue}, 100%, 60%)`;
    ctx.lineWidth = 3;
    ctx.strokeRect(-size * 0.58, -size * 0.58, size * 1.16, size * 1.16);
  }

  if (!facingRight) {
    ctx.scale(-1, 1);
  }

  const ox = -size / 2;
  const oy = -size / 2;

  // Outline block
  px(ctx, ox + 2 * s, oy + 0 * s, 12 * s, 16 * s, '#18181b');

  // Legs (animated)
  const legShift = Math.sin(walkPhase) * s * 1.5;
  px(ctx, ox + 4 * s, oy + 12 * s + legShift * 0.5, 3.5 * s, 3.5 * s, '#2e3a4e');
  px(ctx, ox + 8.5 * s, oy + 12 * s - legShift * 0.5, 3.5 * s, 3.5 * s, '#253042');

  // Torso (Minecraft blocky shirt)
  px(ctx, ox + 3 * s, oy + 7 * s, 10 * s, 5.5 * s, opts?.hurtFlash ? '#ffffff' : def.primaryColor);
  // Shirt detail
  if (charId === 'lin_dad') {
    // Dad's tie & collar
    px(ctx, ox + 7 * s, oy + 7 * s, 2 * s, 4.5 * s, '#e53935');
    px(ctx, ox + 6 * s, oy + 7 * s, 4 * s, 1.2 * s, '#f8fafc');
  } else if (charId === 'lin_salmon') {
    // Salmon emblem on hoodie
    px(ctx, ox + 5.5 * s, oy + 8.5 * s, 5 * s, 2.5 * s, def.accentColor);
    px(ctx, ox + 9.5 * s, oy + 9 * s, 1 * s, 1 * s, '#18181b');
  } else {
    // Enyu overalls straps
    px(ctx, ox + 4 * s, oy + 7 * s, 1.5 * s, 5 * s, '#2563eb');
    px(ctx, ox + 10.5 * s, oy + 7 * s, 1.5 * s, 5 * s, '#2563eb');
    px(ctx, ox + 4 * s, oy + 10.5 * s, 8 * s, 2 * s, '#2563eb');
  }

  // Arms
  px(ctx, ox + 1.5 * s, oy + 7.5 * s - legShift * 0.4, 2 * s, 4.5 * s, def.skinColor);
  px(ctx, ox + 12.5 * s, oy + 7.5 * s + legShift * 0.4, 2 * s, 4.5 * s, def.skinColor);

  // Head (square Minecraft head)
  px(ctx, ox + 3 * s, oy + 1 * s, 10 * s, 6.5 * s, opts?.hurtFlash ? '#ffffff' : def.skinColor);
  // Hair
  px(ctx, ox + 3 * s, oy + 1 * s, 10 * s, 2.2 * s, def.hairColor);
  px(ctx, ox + 3 * s, oy + 1 * s, 1.8 * s, 4 * s, def.hairColor);

  // Eyes
  px(ctx, ox + 5.5 * s, oy + 4 * s, 1.5 * s, 1.5 * s, '#111827');
  px(ctx, ox + 9.5 * s, oy + 4 * s, 1.5 * s, 1.5 * s, '#111827');

  // Character-specific facial details
  if (charId === 'lin_dad') {
    // Glasses + calm mustache
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = Math.max(1, s * 0.6);
    ctx.strokeRect(ox + 4.8 * s, oy + 3.6 * s, 2.8 * s, 2.2 * s);
    ctx.strokeRect(ox + 8.8 * s, oy + 3.6 * s, 2.8 * s, 2.2 * s);
    px(ctx, ox + 6.5 * s, oy + 6 * s, 3.5 * s, 0.9 * s, def.hairColor);
  } else if (charId === 'lin_salmon') {
    // Smart headband
    px(ctx, ox + 3 * s, oy + 2.3 * s, 10 * s, 1 * s, '#ff7b54');
    // Calm smile
    px(ctx, ox + 7 * s, oy + 6 * s, 2.5 * s, 0.8 * s, '#7c2d12');
  } else {
    // Enyu cute tears!
    const tearLen = opts?.crying ? 3.2 : 1.6;
    px(ctx, ox + 5.5 * s, oy + 5.5 * s, 1.2 * s, tearLen * s, '#38bdf8');
    px(ctx, ox + 9.8 * s, oy + 5.5 * s, 1.2 * s, tearLen * s, '#38bdf8');
  }

  ctx.restore();

  // Partner badge
  if (opts?.isPartner) {
    ctx.save();
    ctx.font = 'bold 10px monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(0,0,0,0.65)';
    ctx.fillRect(x - 18, y - size * 0.95, 36, 13);
    ctx.fillStyle = '#fde047';
    ctx.fillText('夥伴', x, y - size * 0.95 + 10);
    ctx.restore();
  }
}

export type EnemyKind =
  | 'zombie'
  | 'slime'
  | 'spider'
  | 'skeleton'
  | 'creeper'
  | 'witch'
  | 'blaze'
  | 'magma'
  | 'ghast'
  | 'golem'
  | 'enderman'
  | 'shulker'
  | 'warden'
  | 'dino';

export function drawEnemySprite(
  ctx: CanvasRenderingContext2D,
  kind: EnemyKind,
  x: number,
  y: number,
  radius: number,
  walkPhase: number,
  opts?: { hurtFlash?: boolean; frozen?: boolean; facingRight?: boolean; isElite?: boolean }
) {
  ctx.save();
  ctx.translate(x, y);

  if (kind === 'dino') {
    drawDinosaurSprite(ctx, radius, walkPhase, opts);
    ctx.restore();
    return;
  }

  const size = radius * 2;
  const s = size / 12;
  const bob = Math.sin(walkPhase) * s * 0.8;

  // Shadow
  ctx.fillStyle = 'rgba(0,0,0,0.32)';
  ctx.fillRect(-radius * 0.75, radius * 0.65, radius * 1.5, radius * 0.35);

  // Elite golden aura ring
  if (opts?.isElite) {
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 2.5;
    ctx.strokeRect(-radius - 3, -radius - 3, size + 6, size + 6);
  }

  ctx.translate(0, bob);
  if (opts?.facingRight === false) ctx.scale(-1, 1);

  const ox = -radius;
  const oy = -radius;

  const flash = opts?.hurtFlash;

  switch (kind) {
    case 'zombie':
      px(ctx, ox, oy, size, size, '#142615');
      px(ctx, ox + s, oy + s, size - 2 * s, size - 2 * s, flash ? '#fff' : '#4a8c3f');
      px(ctx, ox + 2 * s, oy + 7 * s, 8 * s, 4 * s, flash ? '#fff' : '#2563eb');
      px(ctx, ox + 2.5 * s, oy + 3 * s, 2 * s, 2 * s, '#111');
      px(ctx, ox + 7.5 * s, oy + 3 * s, 2 * s, 2 * s, '#111');
      break;
    case 'slime':
      px(ctx, ox, oy + s, size, size - s, '#1b4332');
      px(ctx, ox + s, oy + 2 * s, size - 2 * s, size - 3 * s, flash ? '#fff' : '#65d654');
      px(ctx, ox + 2.5 * s, oy + 3.5 * s, 7 * s, 6 * s, flash ? '#fff' : '#40b832');
      px(ctx, ox + 3 * s, oy + 4.5 * s, 1.8 * s, 1.8 * s, '#111');
      px(ctx, ox + 7.2 * s, oy + 4.5 * s, 1.8 * s, 1.8 * s, '#111');
      break;
    case 'spider':
      // Fast dark spider with glowing red eyes
      px(ctx, ox - 2 * s, oy + 3 * s, size + 4 * s, 2 * s, '#18181b');
      px(ctx, ox - 2 * s, oy + 7 * s, size + 4 * s, 2 * s, '#18181b');
      px(ctx, ox + s, oy + 2 * s, size - 2 * s, size - 4 * s, flash ? '#fff' : '#27272a');
      px(ctx, ox + 2.5 * s, oy + 4 * s, 1.8 * s, 1.8 * s, '#ef4444');
      px(ctx, ox + 5 * s, oy + 4.5 * s, 1.8 * s, 1.8 * s, '#ef4444');
      px(ctx, ox + 7.8 * s, oy + 4 * s, 1.8 * s, 1.8 * s, '#ef4444');
      break;
    case 'skeleton':
      px(ctx, ox + s, oy, size - 2 * s, size, '#1f2937');
      px(ctx, ox + 2 * s, oy + s, size - 4 * s, size - 2 * s, flash ? '#fff' : '#e5e7eb');
      px(ctx, ox + 3 * s, oy + 3.5 * s, 2 * s, 2 * s, '#111');
      px(ctx, ox + 7 * s, oy + 3.5 * s, 2 * s, 2 * s, '#111');
      px(ctx, ox + 3.5 * s, oy + 7 * s, 5 * s, 1.2 * s, '#374151');
      px(ctx, ox + 10 * s, oy + 3 * s, 1.5 * s, 6 * s, '#92400e');
      break;
    case 'creeper':
      px(ctx, ox, oy, size, size, '#0f2912');
      px(ctx, ox + s, oy + s, size - 2 * s, size - 2 * s, flash ? '#fff' : '#3eb83e');
      px(ctx, ox + 2.5 * s, oy + 2.5 * s, 2.2 * s, 2.2 * s, '#111');
      px(ctx, ox + 7.3 * s, oy + 2.5 * s, 2.2 * s, 2.2 * s, '#111');
      px(ctx, ox + 4.5 * s, oy + 4.8 * s, 3 * s, 3 * s, '#111');
      px(ctx, ox + 3.2 * s, oy + 6.5 * s, 1.5 * s, 2.5 * s, '#111');
      px(ctx, ox + 7.3 * s, oy + 6.5 * s, 1.5 * s, 2.5 * s, '#111');
      break;
    case 'witch':
      // Purple hat + potion robe
      px(ctx, ox + s, oy + 2 * s, size - 2 * s, size - 2 * s, flash ? '#fff' : '#581c87');
      px(ctx, ox + 2.5 * s, oy + 3.5 * s, 7 * s, 4 * s, flash ? '#fff' : '#d6b48c');
      px(ctx, ox + 3 * s, oy + 4.5 * s, 1.8 * s, 1.5 * s, '#16a34a');
      px(ctx, ox + 7.2 * s, oy + 4.5 * s, 1.8 * s, 1.5 * s, '#16a34a');
      // Pointy witch hat
      px(ctx, ox, oy + 2 * s, size, 1.8 * s, '#1e1b4b');
      px(ctx, ox + 2.5 * s, oy - 1 * s, 7 * s, 3 * s, '#312e81');
      px(ctx, ox + 4.5 * s, oy - 3 * s, 3 * s, 2 * s, '#4338ca');
      break;
    case 'blaze':
      px(ctx, ox + s, oy + s, size - 2 * s, size - 2 * s, flash ? '#fff' : '#f59e0b');
      px(ctx, ox + 2.5 * s, oy + 2.5 * s, 7 * s, 6 * s, flash ? '#fff' : '#fbbf24');
      px(ctx, ox + 3 * s, oy + 4 * s, 2 * s, 1.6 * s, '#7c2d12');
      px(ctx, ox + 7 * s, oy + 4 * s, 2 * s, 1.6 * s, '#7c2d12');
      px(ctx, ox - s, oy + 3 * s, 1.5 * s, 6 * s, '#fde047');
      px(ctx, ox + size - 0.5 * s, oy + 3 * s, 1.5 * s, 6 * s, '#fde047');
      break;
    case 'magma':
      px(ctx, ox, oy, size, size, '#3b0a0a');
      px(ctx, ox + s, oy + s, size - 2 * s, size - 2 * s, flash ? '#fff' : '#7f1d1d');
      px(ctx, ox + 2 * s, oy + 5 * s, 8 * s, 2 * s, '#ff6d00');
      px(ctx, ox + 3 * s, oy + 3 * s, 2 * s, 1.5 * s, '#fde047');
      px(ctx, ox + 7 * s, oy + 3 * s, 2 * s, 1.5 * s, '#fde047');
      break;
    case 'ghast':
      px(ctx, ox, oy, size, size * 0.85, '#cbd5e1');
      px(ctx, ox + s, oy + s, size - 2 * s, size * 0.85 - 2 * s, flash ? '#fff' : '#f8fafc');
      px(ctx, ox + 2.5 * s, oy + 3.5 * s, 2 * s, 1.6 * s, '#dc2626');
      px(ctx, ox + 7.5 * s, oy + 3.5 * s, 2 * s, 1.6 * s, '#dc2626');
      px(ctx, ox + 4.8 * s, oy + 6 * s, 2.4 * s, 2 * s, '#991b1b');
      px(ctx, ox + 2 * s, oy + size * 0.85, 1.5 * s, 2.5 * s, '#e2e8f0');
      px(ctx, ox + 5.2 * s, oy + size * 0.85, 1.5 * s, 3 * s, '#e2e8f0');
      px(ctx, ox + 8.5 * s, oy + size * 0.85, 1.5 * s, 2.5 * s, '#e2e8f0');
      break;
    case 'golem':
      // Heavy Iron Golem tank
      px(ctx, ox - s, oy - s, size + 2 * s, size + 2 * s, '#334155');
      px(ctx, ox, oy, size, size, flash ? '#fff' : '#cbd5e1');
      px(ctx, ox + 1.5 * s, oy + 7 * s, 9 * s, 3 * s, '#64748b');
      px(ctx, ox + 2.5 * s, oy + 3 * s, 2.2 * s, 1.8 * s, '#ef4444');
      px(ctx, ox + 7.3 * s, oy + 3 * s, 2.2 * s, 1.8 * s, '#ef4444');
      // Moss vines
      px(ctx, ox + s, oy + 2 * s, 2 * s, 4 * s, '#22c55e');
      break;
    case 'enderman':
      px(ctx, ox + s, oy - 2 * s, size - 2 * s, size + 2 * s, '#09090b');
      px(ctx, ox + 2 * s, oy - s, size - 4 * s, size, flash ? '#fff' : '#18181b');
      px(ctx, ox + 2.5 * s, oy + 1.5 * s, 2.5 * s, 1.5 * s, '#e879f9');
      px(ctx, ox + 7 * s, oy + 1.5 * s, 2.5 * s, 1.5 * s, '#e879f9');
      break;
    case 'shulker':
      px(ctx, ox, oy, size, size, '#3b0764');
      px(ctx, ox + s, oy + s, size - 2 * s, size - 2 * s, flash ? '#fff' : '#9333ea');
      px(ctx, ox + 2.5 * s, oy + 4 * s, 7 * s, 4 * s, '#fef08a');
      px(ctx, ox + 3.5 * s, oy + 5 * s, 1.5 * s, 1.5 * s, '#111');
      px(ctx, ox + 7 * s, oy + 5 * s, 1.5 * s, 1.5 * s, '#111');
      break;
    case 'warden':
      // Deep Dark Warden elite!
      px(ctx, ox - s, oy - s, size + 2 * s, size + 2 * s, '#022c22');
      px(ctx, ox, oy, size, size, flash ? '#fff' : '#0f3d3e');
      // Sonic horns
      px(ctx, ox - 2 * s, oy - 2 * s, 3 * s, 3 * s, '#2dd4bf');
      px(ctx, ox + size - s, oy - 2 * s, 3 * s, 3 * s, '#2dd4bf');
      // Glowing cyan ribcage
      px(ctx, ox + 3 * s, oy + 5 * s, 6 * s, 4.5 * s, '#22d3ee');
      px(ctx, ox + 4.5 * s, oy + 6 * s, 3 * s, 2.5 * s, '#083344');
      break;
  }

  // Elite golden pixel crown on top
  if (opts?.isElite) {
    px(ctx, ox + 3 * s, oy - 3.5 * s, 6 * s, 2.2 * s, '#facc15');
    px(ctx, ox + 3 * s, oy - 4.8 * s, 1.4 * s, 1.4 * s, '#fde047');
    px(ctx, ox + 5.3 * s, oy - 5.2 * s, 1.4 * s, 1.8 * s, '#fde047');
    px(ctx, ox + 7.6 * s, oy - 4.8 * s, 1.4 * s, 1.4 * s, '#fde047');
  }

  // Frozen ice overlay
  if (opts?.frozen) {
    ctx.fillStyle = 'rgba(125, 211, 252, 0.55)';
    ctx.fillRect(ox - 2, oy - 2, size + 4, size + 4);
    ctx.strokeStyle = '#e0f2fe';
    ctx.lineWidth = 2;
    ctx.strokeRect(ox - 2, oy - 2, size + 4, size + 4);
  }

  ctx.restore();
}

function drawDinosaurSprite(
  ctx: CanvasRenderingContext2D,
  radius: number,
  walkPhase: number,
  opts?: { hurtFlash?: boolean; frozen?: boolean; facingRight?: boolean }
) {
  const s = (radius * 2) / 24;
  const stomp = Math.abs(Math.sin(walkPhase * 1.4)) * s * 2;

  // Menacing shadow
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.fillRect(-radius * 1.05, radius * 0.72, radius * 2.1, radius * 0.42);

  // Red danger ring
  ctx.strokeStyle = 'rgba(239, 68, 68, 0.75)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, 0, radius * 1.12 + Math.sin(Date.now() / 120) * 4, 0, Math.PI * 2);
  ctx.stroke();

  ctx.translate(0, -stomp);
  if (opts?.facingRight === false) ctx.scale(-1, 1);

  const bodyCol = opts?.hurtFlash ? '#ffffff' : '#15803d';
  const darkCol = opts?.hurtFlash ? '#e2e8f0' : '#14532d';
  const bellyCol = opts?.hurtFlash ? '#ffffff' : '#86efac';

  // Tail
  px(ctx, -14 * s, -2 * s, 7 * s, 5 * s, darkCol);
  px(ctx, -17 * s, -1 * s, 4 * s, 3 * s, bodyCol);

  // Legs
  const legA = Math.sin(walkPhase * 1.4) * 2.5 * s;
  px(ctx, -5 * s, 6 * s + legA, 4 * s, 6 * s, darkCol);
  px(ctx, 1 * s, 6 * s - legA, 4 * s, 6 * s, bodyCol);

  // Huge blocky body
  px(ctx, -8 * s, -6 * s, 14 * s, 13 * s, '#052e16');
  px(ctx, -7 * s, -5 * s, 12 * s, 11 * s, bodyCol);
  px(ctx, -2 * s, -1 * s, 7 * s, 6 * s, bellyCol);

  // Spikes along back
  px(ctx, -8 * s, -8 * s, 3 * s, 3 * s, '#ef4444');
  px(ctx, -4 * s, -9 * s, 3 * s, 3 * s, '#ef4444');
  px(ctx, 0 * s, -10 * s, 3 * s, 3 * s, '#ef4444');

  // Tiny T-Rex arms
  px(ctx, 5 * s, 0 * s, 3.5 * s, 2 * s, darkCol);

  // Giant blocky T-Rex Head
  px(ctx, 1 * s, -14 * s, 13 * s, 10 * s, '#052e16');
  px(ctx, 2 * s, -13 * s, 11 * s, 8 * s, bodyCol);
  // Glowing red eyes
  px(ctx, 7 * s, -11.5 * s, 3 * s, 2.5 * s, '#ef4444');
  px(ctx, 8.5 * s, -11 * s, 1.2 * s, 1.2 * s, '#fef08a');
  // Open jaw & sharp white pixel teeth
  px(ctx, 5 * s, -6 * s, 9 * s, 3 * s, '#7f1d1d');
  px(ctx, 6 * s, -6.5 * s, 1.5 * s, 1.5 * s, '#ffffff');
  px(ctx, 9 * s, -6.5 * s, 1.5 * s, 1.5 * s, '#ffffff');
  px(ctx, 12 * s, -6.5 * s, 1.5 * s, 1.5 * s, '#ffffff');

  if (opts?.frozen) {
    ctx.fillStyle = 'rgba(125, 211, 252, 0.45)';
    ctx.fillRect(-radius, -radius, radius * 2, radius * 2);
  }
}

export type ObstacleKind =
  | 'oak_tree'
  | 'cobble_rock'
  | 'wood_ruin'
  | 'obsidian_pillar'
  | 'nether_wall'
  | 'glowstone_tower'
  | 'end_pillar'
  | 'purpur_ruin';

export function drawObstacleSprite(
  ctx: CanvasRenderingContext2D,
  kind: ObstacleKind,
  x: number,
  y: number,
  w: number,
  h: number
) {
  ctx.save();
  // Drop shadow
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.fillRect(x + 5, y + 7, w, h);

  switch (kind) {
    case 'oak_tree':
      // Dark outline + Minecraft bushy oak canopy + wood trunk hint
      px(ctx, x, y, w, h, '#143312');
      px(ctx, x + 3, y + 3, w - 6, h - 6, '#2d6a27');
      px(ctx, x + 8, y + 8, w - 16, h - 16, '#3f8f34');
      px(ctx, x + 12, y + 10, 10, 10, '#58b347');
      px(ctx, x + w - 20, y + h - 18, 10, 8, '#1e4d1a');
      // Wood trunk peeking at bottom
      px(ctx, x + w * 0.36, y + h - 6, w * 0.28, 8, '#6b4226');
      break;
    case 'cobble_rock':
      px(ctx, x, y, w, h, '#1f2937');
      px(ctx, x + 3, y + 3, w - 6, h - 6, '#64748b');
      px(ctx, x + 6, y + 6, w * 0.4, h * 0.38, '#94a3b8');
      px(ctx, x + w * 0.5, y + h * 0.45, w * 0.38, h * 0.4, '#475569');
      px(ctx, x + 8, y + h * 0.55, w * 0.32, h * 0.3, '#475569');
      break;
    case 'wood_ruin':
      px(ctx, x, y, w, h, '#2c1810');
      px(ctx, x + 3, y + 3, w - 6, h - 6, '#8d5b32');
      px(ctx, x + 3, y + h * 0.33, w - 6, 3, '#5c3a21');
      px(ctx, x + 3, y + h * 0.66, w - 6, 3, '#5c3a21');
      px(ctx, x + 8, y + 8, 12, 8, '#a97142');
      break;
    case 'obsidian_pillar':
      px(ctx, x, y, w, h, '#09090b');
      px(ctx, x + 3, y + 3, w - 6, h - 6, '#1e1b4b');
      px(ctx, x + 7, y + 7, w - 14, h - 14, '#312e81');
      px(ctx, x + 10, y + 10, 8, 8, '#6366f1');
      break;
    case 'nether_wall':
      px(ctx, x, y, w, h, '#220909');
      px(ctx, x + 3, y + 3, w - 6, h - 6, '#5c1919');
      px(ctx, x + 3, y + h * 0.5, w - 6, 3, '#2c0b0b');
      px(ctx, x + w * 0.5, y + 3, 3, h * 0.5, '#2c0b0b');
      px(ctx, x + w * 0.25, y + h * 0.5, 3, h * 0.5 - 3, '#2c0b0b');
      break;
    case 'glowstone_tower':
      px(ctx, x, y, w, h, '#451a03');
      px(ctx, x + 3, y + 3, w - 6, h - 6, '#f59e0b');
      px(ctx, x + 7, y + 7, w - 14, h - 14, '#fde047');
      px(ctx, x + 12, y + 12, w - 24, h - 24, '#fef9c3');
      break;
    case 'end_pillar':
      px(ctx, x, y, w, h, '#09090b');
      px(ctx, x + 3, y + 3, w - 6, h - 6, '#18181b');
      px(ctx, x + 8, y + 8, w - 16, h - 16, '#27272a');
      // Glowing End Crystal on top
      px(ctx, x + w * 0.32, y + h * 0.32, w * 0.36, h * 0.36, '#e879f9');
      px(ctx, x + w * 0.4, y + h * 0.4, w * 0.2, h * 0.2, '#ffffff');
      break;
    case 'purpur_ruin':
      px(ctx, x, y, w, h, '#2e1065');
      px(ctx, x + 3, y + 3, w - 6, h - 6, '#9333ea');
      px(ctx, x + 6, y + 6, w * 0.4, h * 0.4, '#c084fc');
      px(ctx, x + w * 0.5, y + h * 0.5, w * 0.38, h * 0.38, '#7e22ce');
      break;
  }
  ctx.restore();
}

export function drawWeaponIcon(
  ctx: CanvasRenderingContext2D,
  weaponId: WeaponId,
  x: number,
  y: number,
  size: number
) {
  const def = WEAPONS[weaponId];
  if (!def) return;
  const s = size / 12;
  const ox = x - size / 2;
  const oy = y - size / 2;

  ctx.save();
  if (def.isSuper) {
    ctx.fillStyle = 'rgba(250, 204, 21, 0.24)';
    ctx.fillRect(ox, oy, size, size);
  }

  switch (def.iconShape) {
    case 'sword':
      px(ctx, ox + 2 * s, oy + 8.5 * s, 2.5 * s, 2.5 * s, '#78350f');
      px(ctx, ox + 3.5 * s, oy + 7 * s, 3 * s, 1.5 * s, '#fbbf24');
      px(ctx, ox + 5 * s, oy + 5 * s, 2.5 * s, 2.5 * s, def.color);
      px(ctx, ox + 7 * s, oy + 3 * s, 2.5 * s, 2.5 * s, def.color);
      px(ctx, ox + 8.5 * s, oy + 1.5 * s, 2.5 * s, 2.5 * s, def.accentColor);
      break;
    case 'staff':
      px(ctx, ox + 5 * s, oy + 5 * s, 2 * s, 6.5 * s, '#78350f');
      px(ctx, ox + 3 * s, oy + 1.5 * s, 6 * s, 5 * s, def.color);
      px(ctx, ox + 4.5 * s, oy + 2.5 * s, 3 * s, 3 * s, def.accentColor);
      break;
    case 'bow':
      px(ctx, ox + 3 * s, oy + 2 * s, 2 * s, 8 * s, def.color);
      px(ctx, ox + 5 * s, oy + 1.5 * s, 3 * s, 2 * s, def.accentColor);
      px(ctx, ox + 5 * s, oy + 8.5 * s, 3 * s, 2 * s, def.accentColor);
      px(ctx, ox + 7.5 * s, oy + 3.5 * s, 1.2 * s, 5 * s, '#e2e8f0');
      px(ctx, ox + 4 * s, oy + 5.2 * s, 6.5 * s, 1.5 * s, def.accentColor);
      break;
    case 'laser':
      px(ctx, ox + 1.5 * s, oy + 4 * s, 5 * s, 4 * s, '#475569');
      px(ctx, ox + 6 * s, oy + 4.5 * s, 5 * s, 3 * s, def.color);
      px(ctx, ox + 7 * s, oy + 5.2 * s, 3.5 * s, 1.6 * s, def.accentColor);
      break;
    case 'tnt':
      px(ctx, ox + 2 * s, oy + 2 * s, 8 * s, 8 * s, def.color);
      px(ctx, ox + 2 * s, oy + 4.5 * s, 8 * s, 3 * s, '#f8fafc');
      px(ctx, ox + 3.5 * s, oy + 5.3 * s, 5 * s, 1.4 * s, '#111827');
      break;
    case 'creeper':
      px(ctx, ox + 2 * s, oy + 2 * s, 8 * s, 8 * s, def.color);
      px(ctx, ox + 3.5 * s, oy + 3.5 * s, 1.8 * s, 1.8 * s, '#111');
      px(ctx, ox + 6.7 * s, oy + 3.5 * s, 1.8 * s, 1.8 * s, '#111');
      px(ctx, ox + 5 * s, oy + 5.5 * s, 2 * s, 2.5 * s, '#111');
      break;
    case 'anvil':
      px(ctx, ox + 1.5 * s, oy + 2.5 * s, 9 * s, 3.5 * s, def.color);
      px(ctx, ox + 4 * s, oy + 6 * s, 4 * s, 2 * s, def.accentColor);
      px(ctx, ox + 2 * s, oy + 8 * s, 8 * s, 2.5 * s, def.color);
      break;
    case 'boomerang':
      px(ctx, ox + 2 * s, oy + 2 * s, 8 * s, 2.5 * s, def.color);
      px(ctx, ox + 7.5 * s, oy + 2 * s, 2.5 * s, 8 * s, def.color);
      px(ctx, ox + 7.5 * s, oy + 2 * s, 2.5 * s, 2.5 * s, def.accentColor);
      break;
    case 'trident':
      px(ctx, ox + 5.2 * s, oy + 4 * s, 1.8 * s, 7 * s, def.color);
      px(ctx, ox + 2.5 * s, oy + 1.5 * s, 1.5 * s, 4 * s, def.accentColor);
      px(ctx, ox + 5.2 * s, oy + 1 * s, 1.8 * s, 4.5 * s, def.accentColor);
      px(ctx, ox + 8 * s, oy + 1.5 * s, 1.5 * s, 4 * s, def.accentColor);
      px(ctx, ox + 2.5 * s, oy + 4.5 * s, 7 * s, 1.5 * s, def.color);
      break;
    case 'scythe':
      px(ctx, ox + 3 * s, oy + 3 * s, 1.8 * s, 8 * s, '#78350f');
      px(ctx, ox + 3 * s, oy + 2 * s, 7.5 * s, 2.2 * s, def.color);
      px(ctx, ox + 8 * s, oy + 4 * s, 2.5 * s, 3 * s, def.accentColor);
      break;
    case 'turret':
      px(ctx, ox + 2 * s, oy + 6.5 * s, 8 * s, 4 * s, '#334155');
      px(ctx, ox + 3 * s, oy + 2.5 * s, 6 * s, 5 * s, def.color);
      px(ctx, ox + 8 * s, oy + 3.5 * s, 3 * s, 2.5 * s, def.accentColor);
      break;
    case 'potion':
      px(ctx, ox + 4.5 * s, oy + 1.5 * s, 3 * s, 2.5 * s, '#94a3b8');
      px(ctx, ox + 2.5 * s, oy + 4 * s, 7 * s, 6.5 * s, def.color);
      px(ctx, ox + 4 * s, oy + 5.5 * s, 4 * s, 3.5 * s, def.accentColor);
      break;
    case 'slime':
      px(ctx, ox + 2 * s, oy + 2.5 * s, 8 * s, 8 * s, def.color);
      px(ctx, ox + 3.5 * s, oy + 4 * s, 5 * s, 5 * s, def.accentColor);
      px(ctx, ox + 4 * s, oy + 5 * s, 1.4 * s, 1.4 * s, '#111');
      px(ctx, ox + 6.8 * s, oy + 5 * s, 1.4 * s, 1.4 * s, '#111');
      break;
    case 'crystal':
      px(ctx, ox + 5 * s, oy + 1 * s, 2.5 * s, 10 * s, def.color);
      px(ctx, ox + 3 * s, oy + 3 * s, 6.5 * s, 6 * s, def.color);
      px(ctx, ox + 4.5 * s, oy + 3.5 * s, 3 * s, 5 * s, def.accentColor);
      break;
  }
  ctx.restore();
}

export function drawItemIcon(
  ctx: CanvasRenderingContext2D,
  itemId: ItemId,
  x: number,
  y: number,
  size: number
) {
  const def = ITEMS[itemId];
  const s = size / 12;
  const ox = x - size / 2;
  const oy = y - size / 2;

  ctx.save();
  switch (itemId) {
    case 'revive':
      // Totem of Undying
      px(ctx, ox + 3.5 * s, oy + 1.5 * s, 5 * s, 4 * s, def.color);
      px(ctx, ox + 1.5 * s, oy + 4.5 * s, 9 * s, 2.5 * s, def.color);
      px(ctx, ox + 4 * s, oy + 5.5 * s, 4 * s, 5 * s, '#f59e0b');
      px(ctx, ox + 4.3 * s, oy + 2.8 * s, 1.2 * s, 1.2 * s, def.accentColor);
      px(ctx, ox + 6.5 * s, oy + 2.8 * s, 1.2 * s, 1.2 * s, def.accentColor);
      break;
    case 'heal':
      // Golden Apple
      px(ctx, ox + 5.5 * s, oy + 1.5 * s, 1.5 * s, 2 * s, '#78350f');
      px(ctx, ox + 2.5 * s, oy + 3.5 * s, 7 * s, 6.5 * s, def.color);
      px(ctx, ox + 4 * s, oy + 5 * s, 2 * s, 2 * s, '#fef9c3');
      break;
    case 'invincible':
      // Star block
      px(ctx, ox + 4.5 * s, oy + 1.5 * s, 3 * s, 9 * s, def.color);
      px(ctx, ox + 1.5 * s, oy + 4.5 * s, 9 * s, 3 * s, def.color);
      px(ctx, ox + 4.5 * s, oy + 4.5 * s, 3 * s, 3 * s, def.accentColor);
      break;
    case 'freeze':
      // Ice clock / snowflake
      px(ctx, ox + 2 * s, oy + 2 * s, 8 * s, 8 * s, def.color);
      px(ctx, ox + 3.5 * s, oy + 3.5 * s, 5 * s, 5 * s, def.accentColor);
      px(ctx, ox + 5.5 * s, oy + 4 * s, 1 * s, 2.5 * s, '#0284c7');
      px(ctx, ox + 5.5 * s, oy + 5.8 * s, 2 * s, 1 * s, '#0284c7');
      break;
    case 'magnet':
      // U-Magnet
      px(ctx, ox + 2 * s, oy + 2 * s, 2.5 * s, 7 * s, def.color);
      px(ctx, ox + 7.5 * s, oy + 2 * s, 2.5 * s, 7 * s, def.color);
      px(ctx, ox + 2 * s, oy + 7.5 * s, 8 * s, 2.5 * s, def.color);
      px(ctx, ox + 2 * s, oy + 2 * s, 2.5 * s, 2 * s, '#e2e8f0');
      px(ctx, ox + 7.5 * s, oy + 2 * s, 2.5 * s, 2 * s, '#e2e8f0');
      break;
  }
  ctx.restore();
}
