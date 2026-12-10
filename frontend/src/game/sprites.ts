import { ITEMS, SKINS, WEAPONS } from './data';
import { CharacterId, ItemId, SkinId, WeaponId } from './types';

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

function drawSkinBackdropAura(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  skinId?: SkinId
) {
  if (!skinId || skinId === 'classic') return;
  const skin = SKINS[skinId];
  if (!skin) return;
  const r = size * 0.72;
  ctx.save();
  const g = ctx.createRadialGradient(x, y, r * 0.15, x, y, r);
  g.addColorStop(0, skin.auraColor);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawSkinCosmeticAccessory(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  skinId?: SkinId
) {
  if (!skinId || skinId === 'classic') return;
  const r = size * 0.56;
  const t = Date.now() * 0.003;
  const topY = y - r * 1.06;

  ctx.save();
  if (skinId === 'golden') {
    // Floating Royal Golden Crown!
    const cy = topY - Math.sin(t) * 1.5;
    ctx.fillStyle = '#facc15';
    ctx.strokeStyle = '#854d0e';
    ctx.lineWidth = Math.max(1.2, r * 0.045);
    ctx.beginPath();
    ctx.moveTo(x - r * 0.34, cy + r * 0.14);
    ctx.lineTo(x - r * 0.38, cy - r * 0.18);
    ctx.lineTo(x - r * 0.14, cy - r * 0.02);
    ctx.lineTo(x, cy - r * 0.28);
    ctx.lineTo(x + r * 0.14, cy - r * 0.02);
    ctx.lineTo(x + r * 0.38, cy - r * 0.18);
    ctx.lineTo(x + r * 0.34, cy + r * 0.14);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.arc(x, cy + r * 0.02, r * 0.06, 0, Math.PI * 2);
    ctx.fill();
  } else if (skinId === 'sakura') {
    // Cute Sakura Blossom Hair Ornament + floating petals!
    const bx = x + r * 0.42;
    const by = topY + r * 0.28;
    for (let i = 0; i < 5; i++) {
      const a = (Math.PI * 2 * i) / 5 + t * 0.3;
      ctx.fillStyle = i % 2 === 0 ? '#f9a8d4' : '#fbcfe8';
      ctx.beginPath();
      ctx.ellipse(bx + Math.cos(a) * r * 0.12, by + Math.sin(a) * r * 0.12, r * 0.09, r * 0.06, a, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.arc(bx, by, r * 0.055, 0, Math.PI * 2);
    ctx.fill();
  } else if (skinId === 'frost') {
    // Floating Ice Crystal Star Halo
    const cy = topY - r * 0.06;
    ctx.strokeStyle = '#e0f2fe';
    ctx.lineWidth = Math.max(1.3, r * 0.05);
    for (let i = 0; i < 3; i++) {
      const a = (Math.PI * i) / 3 + t * 0.4;
      ctx.beginPath();
      ctx.moveTo(x - Math.cos(a) * r * 0.2, cy - Math.sin(a) * r * 0.2);
      ctx.lineTo(x + Math.cos(a) * r * 0.2, cy + Math.sin(a) * r * 0.2);
      ctx.stroke();
    }
  } else if (skinId === 'crimson') {
    // Blazing Flame Crest
    const cy = topY;
    ctx.fillStyle = '#f97316';
    ctx.beginPath();
    ctx.moveTo(x - r * 0.18, cy + r * 0.06);
    ctx.quadraticCurveTo(x - r * 0.22, cy - r * 0.22, x, cy - r * 0.34);
    ctx.quadraticCurveTo(x + r * 0.22, cy - r * 0.22, x + r * 0.18, cy + r * 0.06);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.arc(x, cy - r * 0.06, r * 0.075, 0, Math.PI * 2);
    ctx.fill();
  } else if (skinId === 'cyber') {
    // Neon Holographic Halo Ring
    ctx.strokeStyle = '#22d3ee';
    ctx.lineWidth = Math.max(1.8, r * 0.065);
    ctx.beginPath();
    ctx.ellipse(x, topY - r * 0.04, r * 0.44, r * 0.12, 0, 0, Math.PI * 2);
    ctx.stroke();
  } else if (skinId === 'void') {
    // Orbiting Ender Void Diamonds
    for (let i = 0; i < 2; i++) {
      const a = t * 1.4 + i * Math.PI;
      const dx = x + Math.cos(a) * r * 0.64;
      const dy = y - r * 0.35 + Math.sin(a) * r * 0.18;
      ctx.fillStyle = '#e879f9';
      ctx.beginPath();
      ctx.moveTo(dx, dy - r * 0.11);
      ctx.lineTo(dx + r * 0.09, dy);
      ctx.lineTo(dx, dy + r * 0.11);
      ctx.lineTo(dx - r * 0.09, dy);
      ctx.closePath();
      ctx.fill();
    }
  }
  ctx.restore();
}

// Custom Chibi 3D-style Hero Sprite for Lin Salmon (Blue Helmet + Goggles + Golden Winged Crest + Sword & Shield!)
function drawLinSalmonHeroSprite(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  facingRight: boolean,
  walkPhase: number,
  opts?: { isPartner?: boolean; hurtFlash?: boolean; invincible?: boolean; skinId?: SkinId }
) {
  const skin = opts?.skinId && opts.skinId !== 'classic' ? SKINS[opts.skinId] : null;
  const colMain = skin ? skin.primary : '#3b82f6';
  const colDeep = skin ? skin.secondary : '#1d4ed8';
  const colDark = skin ? skin.secondary : '#1e3a8a';
  const colAccent = skin ? skin.accent : '#facc15';

  const r = size * 0.56;
  const bob = Math.sin(walkPhase) * r * 0.08;
  const legSwing = Math.sin(walkPhase) * r * 0.14;
  const armSwing = Math.sin(walkPhase) * 0.12;
  const hurt = Boolean(opts?.hurtFlash);

  drawSkinBackdropAura(ctx, x, y + bob, size, opts?.skinId);

  ctx.save();
  ctx.translate(x, y + bob);

  // Soft circular ground shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.34)';
  ctx.beginPath();
  ctx.ellipse(0, r * 0.96 - bob, r * 0.68, r * 0.22, 0, 0, Math.PI * 2);
  ctx.fill();

  // Invincible rainbow aura
  if (opts?.invincible) {
    const hue = (Date.now() / 5) % 360;
    ctx.strokeStyle = `hsl(${hue}, 100%, 62%)`;
    ctx.lineWidth = Math.max(2.5, r * 0.1);
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.15, 0, Math.PI * 2);
    ctx.stroke();
  }

  if (!facingRight) {
    ctx.scale(-1, 1);
  }

  // === 1. Legs & Blue Hero Boots with White Folded Cuffs ===
  const drawBoot = (bx: number, by: number) => {
    // Dark charcoal pants
    ctx.fillStyle = hurt ? '#ffffff' : '#27272a';
    ctx.fillRect(bx - r * 0.16, by - r * 0.28, r * 0.32, r * 0.26);
    // White cuff
    ctx.fillStyle = hurt ? '#ffffff' : '#e2e8f0';
    ctx.fillRect(bx - r * 0.18, by - r * 0.06, r * 0.36, r * 0.11);
    // Royal blue boot
    ctx.fillStyle = hurt ? '#ffffff' : '#2563eb';
    ctx.beginPath();
    ctx.roundRect(bx - r * 0.18, by + r * 0.04, r * 0.38, r * 0.24, r * 0.08);
    ctx.fill();
    ctx.strokeStyle = '#172554';
    ctx.lineWidth = Math.max(1, r * 0.04);
    ctx.stroke();
  };
  drawBoot(-r * 0.21, r * 0.68 + legSwing * 0.5);
  drawBoot(r * 0.21, r * 0.68 - legSwing * 0.5);

  // === 2. Right Hand (Back-Right) + Silver Broadsword with Gold Crossguard ===
  ctx.save();
  ctx.translate(-r * 0.44, r * 0.26);
  ctx.rotate(0.42 + armSwing);
  // Dark sleeve
  ctx.fillStyle = hurt ? '#ffffff' : '#27272a';
  ctx.beginPath();
  ctx.roundRect(-r * 0.14, -r * 0.1, r * 0.24, r * 0.32, r * 0.08);
  ctx.fill();
  // Blue gauntlet
  ctx.fillStyle = hurt ? '#ffffff' : '#2563eb';
  ctx.beginPath();
  ctx.roundRect(-r * 0.15, r * 0.14, r * 0.26, r * 0.2, r * 0.07);
  ctx.fill();
  // Broadsword blade pointing down-outward
  ctx.save();
  ctx.translate(-r * 0.04, r * 0.28);
  ctx.rotate(0.62);
  // Pommel & grip
  ctx.fillStyle = '#ca8a04';
  ctx.beginPath();
  ctx.arc(0, -r * 0.16, r * 0.07, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#1e3a8a';
  ctx.fillRect(-r * 0.045, -r * 0.12, r * 0.09, r * 0.16);
  // Silver blade
  const bladeGrad = ctx.createLinearGradient(-r * 0.08, 0, r * 0.08, 0);
  bladeGrad.addColorStop(0, '#cbd5e1');
  bladeGrad.addColorStop(0.5, '#f8fafc');
  bladeGrad.addColorStop(1, '#64748b');
  ctx.fillStyle = hurt ? '#ffffff' : bladeGrad;
  ctx.beginPath();
  ctx.moveTo(-r * 0.09, r * 0.06);
  ctx.lineTo(r * 0.09, r * 0.06);
  ctx.lineTo(r * 0.07, r * 0.68);
  ctx.lineTo(0, r * 0.86);
  ctx.lineTo(-r * 0.07, r * 0.68);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = Math.max(1, r * 0.035);
  ctx.stroke();
  // Golden crossguard + red gem
  ctx.fillStyle = '#eab308';
  ctx.beginPath();
  ctx.roundRect(-r * 0.18, r * 0.01, r * 0.36, r * 0.1, r * 0.04);
  ctx.fill();
  ctx.strokeStyle = '#854d0e';
  ctx.stroke();
  ctx.fillStyle = '#dc2626';
  ctx.beginPath();
  ctx.arc(0, r * 0.06, r * 0.04, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.restore();

  // === 3. Hero Tunic + Brown Leather Diagonal Strap & Gold Buckle Belt ===
  const tunicGrad = ctx.createLinearGradient(-r * 0.4, r * 0.08, r * 0.4, r * 0.65);
  tunicGrad.addColorStop(0, colMain);
  tunicGrad.addColorStop(1, colDeep);
  ctx.fillStyle = hurt ? '#ffffff' : tunicGrad;
  ctx.beginPath();
  ctx.moveTo(-r * 0.34, r * 0.08);
  ctx.lineTo(r * 0.34, r * 0.08);
  ctx.lineTo(r * 0.42, r * 0.58);
  ctx.quadraticCurveTo(0, r * 0.66, -r * 0.42, r * 0.58);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#172554';
  ctx.lineWidth = Math.max(1.2, r * 0.045);
  ctx.stroke();

  if (!hurt) {
    // Dark undershirt collar
    ctx.fillStyle = '#27272a';
    ctx.beginPath();
    ctx.ellipse(0, r * 0.1, r * 0.18, r * 0.07, 0, 0, Math.PI * 2);
    ctx.fill();
    // Diagonal brown leather chest strap
    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = Math.max(2.2, r * 0.11);
    ctx.beginPath();
    ctx.moveTo(-r * 0.24, r * 0.11);
    ctx.lineTo(r * 0.2, r * 0.44);
    ctx.stroke();
    // Waist leather belt
    ctx.fillStyle = '#78350f';
    ctx.fillRect(-r * 0.38, r * 0.36, r * 0.76, r * 0.11);
    // Round golden belt buckle
    ctx.fillStyle = colAccent;
    ctx.beginPath();
    ctx.arc(0, r * 0.415, r * 0.085, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#854d0e';
    ctx.lineWidth = Math.max(1, r * 0.035);
    ctx.stroke();
    // Side brown pouch
    ctx.fillStyle = '#92400e';
    ctx.beginPath();
    ctx.roundRect(r * 0.12, r * 0.38, r * 0.16, r * 0.17, r * 0.04);
    ctx.fill();
  }

  // === 4. Chibi Head, Dark Bangs, Cute Big Eyes & Smile ===
  // Face circle
  const faceGrad = ctx.createRadialGradient(-r * 0.1, -r * 0.36, r * 0.08, 0, -r * 0.3, r * 0.56);
  faceGrad.addColorStop(0, '#fde4cf');
  faceGrad.addColorStop(1, '#f0be99');
  ctx.fillStyle = hurt ? '#ffffff' : faceGrad;
  ctx.beginPath();
  ctx.arc(0, -r * 0.26, r * 0.48, 0, Math.PI * 2);
  ctx.fill();

  if (!hurt) {
    // Dark spiky bangs peeking beneath helmet
    ctx.fillStyle = '#1f1916';
    ctx.beginPath();
    ctx.moveTo(-r * 0.44, -r * 0.46);
    ctx.lineTo(-r * 0.32, -r * 0.26);
    ctx.lineTo(-r * 0.2, -r * 0.4);
    ctx.lineTo(-r * 0.06, -r * 0.24);
    ctx.lineTo(r * 0.06, -r * 0.38);
    ctx.lineTo(r * 0.22, -r * 0.26);
    ctx.lineTo(r * 0.44, -r * 0.46);
    ctx.lineTo(r * 0.46, -r * 0.62);
    ctx.lineTo(-r * 0.46, -r * 0.62);
    ctx.closePath();
    ctx.fill();

    // Rosy chibi cheeks
    ctx.fillStyle = 'rgba(251, 113, 133, 0.32)';
    ctx.beginPath();
    ctx.ellipse(-r * 0.28, -r * 0.1, r * 0.1, r * 0.06, 0, 0, Math.PI * 2);
    ctx.ellipse(r * 0.28, -r * 0.1, r * 0.1, r * 0.06, 0, 0, Math.PI * 2);
    ctx.fill();

    // Big bright dark-brown eyes with white specular highlights
    for (const ex of [-r * 0.2, r * 0.2]) {
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.ellipse(ex, -r * 0.2, r * 0.125, r * 0.135, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#291a12';
      ctx.beginPath();
      ctx.arc(ex + r * 0.01, -r * 0.19, r * 0.095, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(ex - r * 0.025, -r * 0.23, r * 0.036, 0, Math.PI * 2);
      ctx.fill();
    }

    // Gentle happy smile
    ctx.strokeStyle = '#9a5a3a';
    ctx.lineWidth = Math.max(1.2, r * 0.04);
    ctx.beginPath();
    ctx.arc(0, -r * 0.09, r * 0.1, 0.22 * Math.PI, 0.78 * Math.PI);
    ctx.stroke();
  }

  // === 5. Iconic Hero Helmet + Golden Ear Guards + Aviator Goggles + Winged Crest ===
  const helmGrad = ctx.createRadialGradient(-r * 0.18, -r * 0.82, r * 0.1, 0, -r * 0.52, r * 0.72);
  helmGrad.addColorStop(0, skin ? colAccent : '#60a5fa');
  helmGrad.addColorStop(0.45, colMain);
  helmGrad.addColorStop(1, colDark);
  ctx.fillStyle = hurt ? '#ffffff' : helmGrad;
  ctx.beginPath();
  // Dome + cheek guards wrapping the sides of the head
  ctx.arc(0, -r * 0.42, r * 0.62, Math.PI * 1.05, Math.PI * -0.05, false);
  ctx.lineTo(r * 0.57, -r * 0.12);
  ctx.quadraticCurveTo(r * 0.56, r * 0.05, r * 0.44, r * 0.02);
  ctx.lineTo(r * 0.42, -r * 0.34);
  ctx.quadraticCurveTo(0, -r * 0.52, -r * 0.42, -r * 0.34);
  ctx.lineTo(-r * 0.44, r * 0.02);
  ctx.quadraticCurveTo(-r * 0.56, r * 0.05, -r * 0.57, -r * 0.12);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#172554';
  ctx.lineWidth = Math.max(1.3, r * 0.045);
  ctx.stroke();

  if (!hurt) {
    // Golden ear guards on both sides
    for (const side of [-1, 1]) {
      ctx.fillStyle = colAccent;
      ctx.beginPath();
      ctx.ellipse(side * r * 0.58, -r * 0.22, r * 0.09, r * 0.15, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#854d0e';
      ctx.lineWidth = Math.max(1, r * 0.035);
      ctx.stroke();
    }

    // Golden winged forehead crest + tiny red gem
    ctx.fillStyle = colAccent;
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.85);
    ctx.lineTo(-r * 0.2, -r * 0.96);
    ctx.lineTo(-r * 0.14, -r * 0.84);
    ctx.lineTo(0, -r * 0.8);
    ctx.lineTo(r * 0.14, -r * 0.84);
    ctx.lineTo(r * 0.2, -r * 0.96);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#dc2626';
    ctx.beginPath();
    ctx.arc(0, -r * 0.86, r * 0.04, 0, Math.PI * 2);
    ctx.fill();

    // Brown leather aviator goggles strap + twin green-teal glass lenses!
    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = Math.max(2.2, r * 0.11);
    ctx.beginPath();
    ctx.arc(0, -r * 0.44, r * 0.58, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();

    for (const gx of [-r * 0.23, r * 0.23]) {
      ctx.fillStyle = '#78350f';
      ctx.beginPath();
      ctx.ellipse(gx, -r * 0.62, r * 0.21, r * 0.15, gx < 0 ? -0.14 : 0.14, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#cbd5e1';
      ctx.beginPath();
      ctx.ellipse(gx, -r * 0.62, r * 0.165, r * 0.115, gx < 0 ? -0.14 : 0.14, 0, Math.PI * 2);
      ctx.fill();
      const lensGrad = ctx.createRadialGradient(gx - r * 0.04, -r * 0.66, r * 0.02, gx, -r * 0.62, r * 0.14);
      lensGrad.addColorStop(0, '#a7f3d0');
      lensGrad.addColorStop(0.6, '#34d399');
      lensGrad.addColorStop(1, '#065f46');
      ctx.fillStyle = lensGrad;
      ctx.beginPath();
      ctx.ellipse(gx, -r * 0.62, r * 0.135, r * 0.09, gx < 0 ? -0.14 : 0.14, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.78)';
      ctx.beginPath();
      ctx.ellipse(gx - r * 0.04, -r * 0.65, r * 0.045, r * 0.024, -0.3, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // === 6. Iconic Winged Kite Shield on Left Arm (Front-Right) ===
  ctx.save();
  ctx.translate(r * 0.48, r * 0.26 - armSwing * r * 0.4);
  ctx.rotate(-0.12 - armSwing * 0.6);
  const shGrad = ctx.createLinearGradient(-r * 0.24, -r * 0.34, r * 0.26, r * 0.38);
  shGrad.addColorStop(0, colMain);
  shGrad.addColorStop(1, colDark);
  ctx.fillStyle = hurt ? '#ffffff' : shGrad;
  ctx.beginPath();
  ctx.moveTo(0, -r * 0.38);
  ctx.quadraticCurveTo(r * 0.32, -r * 0.28, r * 0.28, r * 0.06);
  ctx.quadraticCurveTo(r * 0.22, r * 0.34, 0, r * 0.46);
  ctx.quadraticCurveTo(-r * 0.22, r * 0.34, -r * 0.28, r * 0.06);
  ctx.quadraticCurveTo(-r * 0.32, -r * 0.28, 0, -r * 0.38);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = colAccent;
  ctx.lineWidth = Math.max(2, r * 0.085);
  ctx.stroke();

  if (!hurt) {
    ctx.fillStyle = colAccent;
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.16);
    ctx.lineTo(-r * 0.19, -r * 0.06);
    ctx.lineTo(-r * 0.13, r * 0.1);
    ctx.lineTo(0, r * 0.24);
    ctx.lineTo(r * 0.13, r * 0.1);
    ctx.lineTo(r * 0.19, -r * 0.06);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#dc2626';
    ctx.beginPath();
    ctx.arc(0, r * 0.02, r * 0.06, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  ctx.restore();
  drawSkinCosmeticAccessory(ctx, x, y + bob, size, opts?.skinId);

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

// Custom Chibi 3D-style Hero Sprite for Lin Enyu (Spiky Orange Hair + Green Goggles + Orange Cape + Green Armor + Double Battle Axe!)
function drawLinEnyuHeroSprite(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  facingRight: boolean,
  walkPhase: number,
  opts?: { isPartner?: boolean; hurtFlash?: boolean; invincible?: boolean; crying?: boolean; skinId?: SkinId }
) {
  const skin = opts?.skinId && opts.skinId !== 'classic' ? SKINS[opts.skinId] : null;
  const colArmor = skin ? skin.primary : '#22c55e';
  const colArmorDeep = skin ? skin.secondary : '#15803d';
  const colCapeTop = skin ? skin.accent : '#fb923c';
  const colCapeMid = skin ? skin.primary : '#ea580c';
  const colCapeBot = skin ? skin.secondary : '#c2410c';

  const r = size * 0.56;
  const bob = Math.sin(walkPhase) * r * 0.08;
  const legSwing = Math.sin(walkPhase) * r * 0.14;
  const armSwing = Math.sin(walkPhase) * 0.12;
  const hurt = Boolean(opts?.hurtFlash);

  drawSkinBackdropAura(ctx, x, y + bob, size, opts?.skinId);

  ctx.save();
  ctx.translate(x, y + bob);

  // Soft circular ground shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.34)';
  ctx.beginPath();
  ctx.ellipse(0, r * 0.96 - bob, r * 0.68, r * 0.22, 0, 0, Math.PI * 2);
  ctx.fill();

  // Invincible rainbow aura
  if (opts?.invincible) {
    const hue = (Date.now() / 5) % 360;
    ctx.strokeStyle = `hsl(${hue}, 100%, 62%)`;
    ctx.lineWidth = Math.max(2.5, r * 0.1);
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.15, 0, Math.PI * 2);
    ctx.stroke();
  }

  if (!facingRight) {
    ctx.scale(-1, 1);
  }

  // === 1. Flowing Cape (Behind body) ===
  const capeWave = Math.sin(walkPhase * 1.1) * r * 0.08;
  const capeGrad = ctx.createLinearGradient(-r * 0.4, r * 0.05, r * 0.72, r * 0.78);
  capeGrad.addColorStop(0, colCapeTop);
  capeGrad.addColorStop(0.55, colCapeMid);
  capeGrad.addColorStop(1, colCapeBot);
  ctx.fillStyle = hurt ? '#ffffff' : capeGrad;
  ctx.beginPath();
  ctx.moveTo(-r * 0.32, r * 0.06);
  ctx.lineTo(r * 0.36, r * 0.06);
  ctx.quadraticCurveTo(r * 0.72 + capeWave, r * 0.38, r * 0.78 + capeWave, r * 0.72);
  ctx.quadraticCurveTo(r * 0.48, r * 0.62, r * 0.36, r * 0.74);
  ctx.lineTo(-r * 0.46, r * 0.7);
  ctx.quadraticCurveTo(-r * 0.56 - capeWave * 0.4, r * 0.42, -r * 0.32, r * 0.06);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#7c2d12';
  ctx.lineWidth = Math.max(1.1, r * 0.04);
  ctx.stroke();

  // === 2. Legs & Boots with White Cuffs & Gold Trim ===
  const drawBoot = (bx: number, by: number) => {
    ctx.fillStyle = hurt ? '#ffffff' : '#3f3f46';
    ctx.fillRect(bx - r * 0.16, by - r * 0.28, r * 0.32, r * 0.24);
    ctx.fillStyle = hurt ? '#ffffff' : '#e2e8f0';
    ctx.fillRect(bx - r * 0.18, by - r * 0.06, r * 0.36, r * 0.11);
    ctx.fillStyle = hurt ? '#ffffff' : colArmorDeep;
    ctx.beginPath();
    ctx.roundRect(bx - r * 0.19, by + r * 0.04, r * 0.39, r * 0.24, r * 0.08);
    ctx.fill();
    ctx.strokeStyle = '#eab308';
    ctx.lineWidth = Math.max(1, r * 0.038);
    ctx.stroke();
  };
  drawBoot(-r * 0.21, r * 0.68 + legSwing * 0.5);
  drawBoot(r * 0.21, r * 0.68 - legSwing * 0.5);

  // === 3. Right Arm & Ornate Double-Headed Silver/Gold Battle Axe ===
  ctx.save();
  ctx.translate(-r * 0.44, r * 0.24);
  ctx.rotate(0.28 + armSwing);
  ctx.fillStyle = hurt ? '#ffffff' : '#64748b';
  ctx.beginPath();
  ctx.roundRect(-r * 0.13, -r * 0.08, r * 0.24, r * 0.24, r * 0.07);
  ctx.fill();
  ctx.fillStyle = hurt ? '#ffffff' : colArmor;
  ctx.beginPath();
  ctx.roundRect(-r * 0.15, r * 0.12, r * 0.26, r * 0.22, r * 0.07);
  ctx.fill();
  ctx.strokeStyle = '#ca8a04';
  ctx.lineWidth = Math.max(1, r * 0.035);
  ctx.stroke();

  // Ornate Double-Headed Battle Axe
  ctx.save();
  ctx.translate(-r * 0.08, r * 0.22);
  ctx.rotate(-0.62);
  ctx.fillStyle = '#78350f';
  ctx.fillRect(-r * 0.05, -r * 0.62, r * 0.1, r * 0.94);
  ctx.fillStyle = '#eab308';
  ctx.beginPath();
  ctx.arc(0, r * 0.34, r * 0.075, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#cbd5e1';
  ctx.beginPath();
  ctx.moveTo(0, -r * 0.8);
  ctx.lineTo(r * 0.075, -r * 0.58);
  ctx.lineTo(-r * 0.075, -r * 0.58);
  ctx.closePath();
  ctx.fill();
  for (const side of [-1, 1]) {
    const bGrad = ctx.createLinearGradient(0, -r * 0.6, side * r * 0.4, -r * 0.35);
    bGrad.addColorStop(0, '#475569');
    bGrad.addColorStop(0.65, '#cbd5e1');
    bGrad.addColorStop(1, '#f8fafc');
    ctx.fillStyle = hurt ? '#ffffff' : bGrad;
    ctx.beginPath();
    ctx.moveTo(side * r * 0.05, -r * 0.52);
    ctx.quadraticCurveTo(side * r * 0.26, -r * 0.68, side * r * 0.42, -r * 0.58);
    ctx.quadraticCurveTo(side * r * 0.48, -r * 0.36, side * r * 0.36, -r * 0.14);
    ctx.quadraticCurveTo(side * r * 0.22, -r * 0.24, side * r * 0.05, -r * 0.32);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#ca8a04';
    ctx.lineWidth = Math.max(1.1, r * 0.04);
    ctx.stroke();
  }
  ctx.fillStyle = '#eab308';
  ctx.fillRect(-r * 0.075, -r * 0.56, r * 0.15, r * 0.26);
  ctx.restore();
  ctx.restore();

  // === 4. Hero Tunic + Gold Hem + White Winged Crest + Shoulder Pauldrons ===
  const tunicGrad = ctx.createLinearGradient(-r * 0.38, r * 0.08, r * 0.38, r * 0.64);
  tunicGrad.addColorStop(0, colArmor);
  tunicGrad.addColorStop(1, colArmorDeep);
  ctx.fillStyle = hurt ? '#ffffff' : tunicGrad;
  ctx.beginPath();
  ctx.moveTo(-r * 0.35, r * 0.08);
  ctx.lineTo(r * 0.35, r * 0.08);
  ctx.lineTo(r * 0.43, r * 0.58);
  ctx.quadraticCurveTo(0, r * 0.67, -r * 0.43, r * 0.58);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#eab308';
  ctx.lineWidth = Math.max(1.3, r * 0.048);
  ctx.stroke();

  if (!hurt) {
    // Orange cape collar clasps
    ctx.fillStyle = '#ea580c';
    ctx.beginPath();
    ctx.ellipse(-r * 0.24, r * 0.08, r * 0.14, r * 0.08, -0.2, 0, Math.PI * 2);
    ctx.ellipse(r * 0.24, r * 0.08, r * 0.14, r * 0.08, 0.2, 0, Math.PI * 2);
    ctx.fill();
    // Green shoulder pauldrons with gold rim
    for (const side of [-1, 1]) {
      ctx.fillStyle = '#15803d';
      ctx.beginPath();
      ctx.ellipse(side * r * 0.38, r * 0.15, r * 0.16, r * 0.1, side * 0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#eab308';
      ctx.lineWidth = Math.max(1.1, r * 0.04);
      ctx.stroke();
    }
    // Iconic White Winged Crest + Red Jewel on chest!
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.moveTo(0, r * 0.14);
    ctx.lineTo(-r * 0.22, r * 0.18);
    ctx.lineTo(-r * 0.16, r * 0.32);
    ctx.lineTo(0, r * 0.35);
    ctx.lineTo(r * 0.16, r * 0.32);
    ctx.lineTo(r * 0.22, r * 0.18);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#dc2626';
    ctx.beginPath();
    ctx.arc(0, r * 0.25, r * 0.055, 0, Math.PI * 2);
    ctx.fill();
    // Brown leather waist belt + brass buckle + side pouch
    ctx.fillStyle = '#78350f';
    ctx.fillRect(-r * 0.39, r * 0.36, r * 0.78, r * 0.11);
    ctx.strokeStyle = '#eab308';
    ctx.lineWidth = Math.max(1.4, r * 0.05);
    ctx.strokeRect(-r * 0.08, r * 0.365, r * 0.16, r * 0.1);
    ctx.fillStyle = '#92400e';
    ctx.beginPath();
    ctx.roundRect(r * 0.17, r * 0.37, r * 0.17, r * 0.18, r * 0.04);
    ctx.fill();
  }

  // Left arm (front-right, green gauntlet with rivets)
  ctx.save();
  ctx.translate(r * 0.44, r * 0.25);
  ctx.rotate(-0.22 - armSwing);
  ctx.fillStyle = hurt ? '#ffffff' : '#64748b';
  ctx.beginPath();
  ctx.roundRect(-r * 0.1, -r * 0.06, r * 0.22, r * 0.22, r * 0.06);
  ctx.fill();
  ctx.fillStyle = hurt ? '#ffffff' : '#16a34a';
  ctx.beginPath();
  ctx.roundRect(-r * 0.11, r * 0.1, r * 0.24, r * 0.24, r * 0.07);
  ctx.fill();
  ctx.strokeStyle = '#eab308';
  ctx.lineWidth = Math.max(1, r * 0.035);
  ctx.stroke();
  ctx.restore();

  // === 5. Iconic Spiky Vibrant Orange Flame Hair Bursting Behind & Above Headgear! ===
  if (!hurt) {
    const spikes: [number, number, number][] = [
      [-2.65, 0.96, 0.25],
      [-2.32, 1.06, 0.26],
      [-1.98, 1.12, 0.28],
      [-1.58, 1.18, 0.29],
      [-1.2, 1.13, 0.27],
      [-0.84, 1.05, 0.26],
      [-0.5, 0.96, 0.24],
    ];
    for (const [ang, len, spread] of spikes) {
      const hGrad = ctx.createLinearGradient(0, -r * 0.45, Math.cos(ang) * r * len, -r * 0.45 + Math.sin(ang) * r * len);
      hGrad.addColorStop(0, '#c2410c');
      hGrad.addColorStop(0.55, '#f97316');
      hGrad.addColorStop(1, '#fdba74');
      ctx.fillStyle = hGrad;
      ctx.beginPath();
      ctx.moveTo(Math.cos(ang - spread) * r * 0.46, -r * 0.44 + Math.sin(ang - spread) * r * 0.44);
      ctx.lineTo(Math.cos(ang) * r * len, -r * 0.44 + Math.sin(ang) * r * len);
      ctx.lineTo(Math.cos(ang + spread) * r * 0.46, -r * 0.44 + Math.sin(ang + spread) * r * 0.44);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#9a3412';
      ctx.lineWidth = Math.max(0.9, r * 0.03);
      ctx.stroke();
    }
  }

  // === 6. Chibi Face, Dark Bangs, Big Eyes & Optional Crying Tears ===
  const faceGrad = ctx.createRadialGradient(-r * 0.1, -r * 0.34, r * 0.08, 0, -r * 0.26, r * 0.56);
  faceGrad.addColorStop(0, '#fde4cf');
  faceGrad.addColorStop(1, '#f0be99');
  ctx.fillStyle = hurt ? '#ffffff' : faceGrad;
  ctx.beginPath();
  ctx.arc(0, -r * 0.25, r * 0.48, 0, Math.PI * 2);
  ctx.fill();

  if (!hurt) {
    // Dark bangs under leather band
    ctx.fillStyle = '#1f1916';
    ctx.beginPath();
    ctx.moveTo(-r * 0.42, -r * 0.46);
    ctx.lineTo(-r * 0.26, -r * 0.3);
    ctx.lineTo(-r * 0.14, -r * 0.42);
    ctx.lineTo(0, -r * 0.29);
    ctx.lineTo(r * 0.14, -r * 0.42);
    ctx.lineTo(r * 0.28, -r * 0.31);
    ctx.lineTo(r * 0.42, -r * 0.46);
    ctx.lineTo(r * 0.44, -r * 0.58);
    ctx.lineTo(-r * 0.44, -r * 0.58);
    ctx.closePath();
    ctx.fill();

    // Rosy cheeks
    ctx.fillStyle = 'rgba(251, 113, 133, 0.34)';
    ctx.beginPath();
    ctx.ellipse(-r * 0.28, -r * 0.09, r * 0.1, r * 0.06, 0, 0, Math.PI * 2);
    ctx.ellipse(r * 0.28, -r * 0.09, r * 0.1, r * 0.06, 0, 0, Math.PI * 2);
    ctx.fill();

    // Big bright chibi eyes
    for (const ex of [-r * 0.2, r * 0.2]) {
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.ellipse(ex, -r * 0.19, r * 0.125, r * 0.135, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#291a12';
      ctx.beginPath();
      ctx.arc(ex + r * 0.01, -r * 0.18, r * 0.092, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(ex - r * 0.025, -r * 0.22, r * 0.036, 0, Math.PI * 2);
      ctx.fill();
    }

    // Crying Ult Tears when active!
    if (opts?.crying) {
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(-r * 0.24, -r * 0.08, r * 0.09, r * 0.34);
      ctx.fillRect(r * 0.15, -r * 0.08, r * 0.09, r * 0.34);
    }

    // Cute smile
    ctx.strokeStyle = '#9a5a3a';
    ctx.lineWidth = Math.max(1.2, r * 0.04);
    ctx.beginPath();
    ctx.arc(0, -r * 0.08, r * 0.095, 0.22 * Math.PI, 0.78 * Math.PI);
    ctx.stroke();

    // === 7. Brown Leather Aviator Headband + Ear Guards + Green-Rimmed Goggles ===
    ctx.fillStyle = '#78350f';
    ctx.beginPath();
    ctx.arc(0, -r * 0.38, r * 0.56, Math.PI * 1.08, Math.PI * -0.08, false);
    ctx.lineTo(r * 0.54, -r * 0.08);
    ctx.quadraticCurveTo(r * 0.52, r * 0.04, r * 0.43, r * 0.01);
    ctx.lineTo(r * 0.42, -r * 0.35);
    ctx.quadraticCurveTo(0, -r * 0.54, -r * 0.42, -r * 0.35);
    ctx.lineTo(-r * 0.43, r * 0.01);
    ctx.quadraticCurveTo(-r * 0.52, r * 0.04, -r * 0.54, -r * 0.08);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#451a03';
    ctx.lineWidth = Math.max(1.1, r * 0.04);
    ctx.stroke();

    // Vertical center leather strap over forehead
    ctx.fillStyle = '#92400e';
    ctx.fillRect(-r * 0.09, -r * 0.9, r * 0.18, r * 0.28);

    // Golden round ear guards
    for (const side of [-1, 1]) {
      ctx.fillStyle = '#eab308';
      ctx.beginPath();
      ctx.ellipse(side * r * 0.55, -r * 0.2, r * 0.085, r * 0.145, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#854d0e';
      ctx.lineWidth = Math.max(1, r * 0.035);
      ctx.stroke();
    }

    // Twin Green-Rimmed Aviator Goggles with Emerald Lenses!
    for (const gx of [-r * 0.22, r * 0.22]) {
      ctx.fillStyle = '#15803d';
      ctx.beginPath();
      ctx.ellipse(gx, -r * 0.59, r * 0.21, r * 0.155, gx < 0 ? -0.14 : 0.14, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ca8a04';
      ctx.lineWidth = Math.max(1.1, r * 0.04);
      ctx.stroke();

      const lensGrad = ctx.createRadialGradient(gx - r * 0.04, -r * 0.63, r * 0.02, gx, -r * 0.59, r * 0.13);
      lensGrad.addColorStop(0, '#bbf7d0');
      lensGrad.addColorStop(0.6, '#22c55e');
      lensGrad.addColorStop(1, '#14532d');
      ctx.fillStyle = lensGrad;
      ctx.beginPath();
      ctx.ellipse(gx, -r * 0.59, r * 0.14, r * 0.095, gx < 0 ? -0.14 : 0.14, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
      ctx.beginPath();
      ctx.ellipse(gx - r * 0.04, -r * 0.62, r * 0.045, r * 0.024, -0.3, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.restore();
  drawSkinCosmeticAccessory(ctx, x, y + bob, size, opts?.skinId);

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

// Custom Chibi 3D-style Archmage Sprite for Lin Dad (Purple Winged Hood + Round Glasses + White/Purple Gold-Trimmed Robe + Winged Ruby Staff!)
function drawLinDadMageSprite(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  facingRight: boolean,
  walkPhase: number,
  opts?: { isPartner?: boolean; hurtFlash?: boolean; invincible?: boolean; skinId?: SkinId }
) {
  const skin = opts?.skinId && opts.skinId !== 'classic' ? SKINS[opts.skinId] : null;
  const colHoodTop = skin ? skin.primary : '#9333ea';
  const colHoodMid = skin ? skin.primary : '#7e22ce';
  const colHoodDeep = skin ? skin.secondary : '#4c1d95';
  const colTrim = skin ? skin.accent : '#eab308';

  const r = size * 0.56;
  const bob = Math.sin(walkPhase) * r * 0.07;
  const legSwing = Math.sin(walkPhase) * r * 0.12;
  const armSwing = Math.sin(walkPhase) * 0.1;
  const hurt = Boolean(opts?.hurtFlash);

  drawSkinBackdropAura(ctx, x, y + bob, size, opts?.skinId);

  ctx.save();
  ctx.translate(x, y + bob);

  // Soft circular ground shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.34)';
  ctx.beginPath();
  ctx.ellipse(0, r * 0.96 - bob, r * 0.72, r * 0.22, 0, 0, Math.PI * 2);
  ctx.fill();

  // Invincible rainbow aura
  if (opts?.invincible) {
    const hue = (Date.now() / 5) % 360;
    ctx.strokeStyle = `hsl(${hue}, 100%, 62%)`;
    ctx.lineWidth = Math.max(2.5, r * 0.1);
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.15, 0, Math.PI * 2);
    ctx.stroke();
  }

  if (!facingRight) {
    ctx.scale(-1, 1);
  }

  // === 1. Flowing Mage Cloak (Behind body) ===
  const capeWave = Math.sin(walkPhase * 1.0) * r * 0.06;
  const cloakGrad = ctx.createLinearGradient(-r * 0.55, r * 0.05, r * 0.55, r * 0.8);
  cloakGrad.addColorStop(0, colHoodMid);
  cloakGrad.addColorStop(1, colHoodDeep);
  ctx.fillStyle = hurt ? '#ffffff' : cloakGrad;
  ctx.beginPath();
  ctx.moveTo(-r * 0.36, r * 0.06);
  ctx.lineTo(r * 0.36, r * 0.06);
  ctx.lineTo(r * 0.68 + capeWave, r * 0.72);
  ctx.quadraticCurveTo(0, r * 0.62, -r * 0.68 - capeWave, r * 0.72);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = colTrim;
  ctx.lineWidth = Math.max(1.2, r * 0.045);
  ctx.stroke();

  // === 2. Mage Boots with Gold Trim ===
  const drawBoot = (bx: number, by: number) => {
    ctx.fillStyle = hurt ? '#ffffff' : colHoodDeep;
    ctx.beginPath();
    ctx.roundRect(bx - r * 0.17, by, r * 0.34, r * 0.24, r * 0.08);
    ctx.fill();
    ctx.strokeStyle = colTrim;
    ctx.lineWidth = Math.max(1, r * 0.038);
    ctx.stroke();
  };
  drawBoot(-r * 0.2, r * 0.7 + legSwing * 0.4);
  drawBoot(r * 0.2, r * 0.7 - legSwing * 0.4);

  // === 3. White Robe with Crimson Hem, Gold Border & Central Tabard ===
  const robeGrad = ctx.createLinearGradient(-r * 0.42, r * 0.06, r * 0.42, r * 0.76);
  robeGrad.addColorStop(0, '#ffffff');
  robeGrad.addColorStop(1, '#e2e8f0');
  ctx.fillStyle = hurt ? '#ffffff' : robeGrad;
  ctx.beginPath();
  ctx.moveTo(-r * 0.34, r * 0.06);
  ctx.lineTo(r * 0.34, r * 0.06);
  ctx.lineTo(r * 0.48, r * 0.74);
  ctx.quadraticCurveTo(0, r * 0.82, -r * 0.48, r * 0.74);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = skin ? colHoodMid : '#b91c1c';
  ctx.lineWidth = Math.max(1.6, r * 0.055);
  ctx.stroke();

  if (!hurt) {
    ctx.fillStyle = colHoodMid;
    ctx.beginPath();
    ctx.moveTo(-r * 0.14, r * 0.1);
    ctx.lineTo(r * 0.14, r * 0.1);
    ctx.lineTo(r * 0.19, r * 0.64);
    ctx.lineTo(0, r * 0.77);
    ctx.lineTo(-r * 0.19, r * 0.64);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = colTrim;
    ctx.lineWidth = Math.max(1.2, r * 0.042);
    ctx.stroke();

    ctx.fillStyle = colTrim;
    ctx.beginPath();
    ctx.moveTo(0, r * 0.16);
    ctx.lineTo(-r * 0.11, r * 0.2);
    ctx.lineTo(0, r * 0.28);
    ctx.lineTo(r * 0.11, r * 0.2);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#dc2626';
    ctx.beginPath();
    ctx.arc(0, r * 0.21, r * 0.032, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = colHoodMid;
    ctx.beginPath();
    ctx.ellipse(0, r * 0.11, r * 0.4, r * 0.11, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = colTrim;
    ctx.lineWidth = Math.max(1.1, r * 0.04);
    ctx.stroke();
    ctx.fillStyle = colTrim;
    ctx.beginPath();
    ctx.arc(-r * 0.11, r * 0.11, r * 0.04, 0, Math.PI * 2);
    ctx.arc(r * 0.11, r * 0.11, r * 0.04, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#78350f';
    ctx.fillRect(-r * 0.4, r * 0.34, r * 0.8, r * 0.1);
    ctx.strokeStyle = colTrim;
    ctx.lineWidth = Math.max(1.3, r * 0.045);
    ctx.strokeRect(-r * 0.075, r * 0.345, r * 0.15, r * 0.09);

    ctx.fillStyle = '#fef3c7';
    ctx.strokeStyle = '#92400e';
    ctx.lineWidth = Math.max(0.9, r * 0.03);
    ctx.beginPath();
    ctx.roundRect(r * 0.18, r * 0.4, r * 0.24, r * 0.09, r * 0.03);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.roundRect(r * 0.21, r * 0.48, r * 0.24, r * 0.09, r * 0.03);
    ctx.fill();
    ctx.stroke();
  }

  // === 4. Right Arm Holding Golden-Winged Ruby Magic Staff ===
  ctx.save();
  ctx.translate(-r * 0.48, r * 0.24);
  ctx.rotate(0.14 + armSwing);
  ctx.fillStyle = hurt ? '#ffffff' : '#f8fafc';
  ctx.beginPath();
  ctx.roundRect(-r * 0.18, -r * 0.08, r * 0.28, r * 0.3, r * 0.08);
  ctx.fill();
  ctx.strokeStyle = skin ? colHoodMid : '#b91c1c';
  ctx.lineWidth = Math.max(1.5, r * 0.055);
  ctx.stroke();
  ctx.fillStyle = '#f8d7be';
  ctx.beginPath();
  ctx.arc(-r * 0.14, r * 0.14, r * 0.09, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.translate(-r * 0.16, r * 0.14);
  ctx.rotate(-0.18);
  ctx.fillStyle = '#78350f';
  ctx.fillRect(-r * 0.04, -r * 0.72, r * 0.08, r * 1.38);
  ctx.fillStyle = colTrim;
  ctx.beginPath();
  ctx.moveTo(0, r * 0.76);
  ctx.lineTo(r * 0.06, r * 0.64);
  ctx.lineTo(-r * 0.06, r * 0.64);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = colTrim;
  ctx.strokeStyle = '#a16207';
  ctx.lineWidth = Math.max(1, r * 0.032);
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.64);
    ctx.quadraticCurveTo(side * r * 0.26, -r * 0.7, side * r * 0.3, -r * 0.92);
    ctx.quadraticCurveTo(side * r * 0.14, -r * 0.84, 0, -r * 0.72);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  const orbGlow = ctx.createRadialGradient(0, -r * 0.86, r * 0.04, 0, -r * 0.86, r * 0.34);
  orbGlow.addColorStop(0, 'rgba(251, 113, 133, 0.75)');
  orbGlow.addColorStop(1, 'rgba(244, 63, 94, 0)');
  ctx.fillStyle = orbGlow;
  ctx.beginPath();
  ctx.arc(0, -r * 0.86, r * 0.34, 0, Math.PI * 2);
  ctx.fill();

  const rubyGrad = ctx.createRadialGradient(-r * 0.05, -r * 0.91, r * 0.02, 0, -r * 0.86, r * 0.16);
  rubyGrad.addColorStop(0, '#fecdd3');
  rubyGrad.addColorStop(0.5, '#f43f5e');
  rubyGrad.addColorStop(1, '#9f1239');
  ctx.fillStyle = hurt ? '#ffffff' : rubyGrad;
  ctx.beginPath();
  ctx.arc(0, -r * 0.86, r * 0.155, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#fde047';
  ctx.lineWidth = Math.max(1, r * 0.035);
  ctx.stroke();
  ctx.restore();
  ctx.restore();

  // Left arm raised in gentle casting pose + sparkle
  ctx.save();
  ctx.translate(r * 0.44, r * 0.2);
  ctx.rotate(-0.45 - armSwing);
  ctx.fillStyle = hurt ? '#ffffff' : '#f8fafc';
  ctx.beginPath();
  ctx.roundRect(-r * 0.1, -r * 0.1, r * 0.28, r * 0.24, r * 0.08);
  ctx.fill();
  ctx.strokeStyle = skin ? colHoodMid : '#b91c1c';
  ctx.lineWidth = Math.max(1.5, r * 0.055);
  ctx.stroke();
  ctx.fillStyle = '#f8d7be';
  ctx.beginPath();
  ctx.arc(r * 0.2, r * 0.02, r * 0.085, 0, Math.PI * 2);
  ctx.fill();
  if (!hurt) {
    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.arc(r * 0.24, -r * 0.16, r * 0.06, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // === 5. Iconic Mage Hood (Back Outer Shell) ===
  const hoodGrad = ctx.createRadialGradient(-r * 0.15, -r * 0.72, r * 0.1, 0, -r * 0.36, r * 0.78);
  hoodGrad.addColorStop(0, colHoodTop);
  hoodGrad.addColorStop(0.6, colHoodMid);
  hoodGrad.addColorStop(1, colHoodDeep);
  ctx.fillStyle = hurt ? '#ffffff' : hoodGrad;
  ctx.beginPath();
  ctx.moveTo(0, -r * 1.06);
  ctx.quadraticCurveTo(r * 0.68, -r * 0.94, r * 0.66, -r * 0.24);
  ctx.quadraticCurveTo(r * 0.62, r * 0.12, 0, r * 0.14);
  ctx.quadraticCurveTo(-r * 0.62, r * 0.12, -r * 0.66, -r * 0.24);
  ctx.quadraticCurveTo(-r * 0.68, -r * 0.94, 0, -r * 1.06);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = colTrim;
  ctx.lineWidth = Math.max(1.4, r * 0.048);
  ctx.stroke();

  // === 6. Warm Chibi Face, Dark Hair Bangs & Iconic Round Glasses ===
  const faceGrad = ctx.createRadialGradient(-r * 0.1, -r * 0.34, r * 0.08, 0, -r * 0.26, r * 0.52);
  faceGrad.addColorStop(0, '#fde7d4');
  faceGrad.addColorStop(1, '#f0c09b');
  ctx.fillStyle = hurt ? '#ffffff' : faceGrad;
  ctx.beginPath();
  ctx.arc(0, -r * 0.25, r * 0.45, 0, Math.PI * 2);
  ctx.fill();

  if (!hurt) {
    ctx.fillStyle = '#1f1916';
    ctx.beginPath();
    ctx.moveTo(-r * 0.42, -r * 0.42);
    ctx.lineTo(-r * 0.22, -r * 0.28);
    ctx.lineTo(-r * 0.08, -r * 0.4);
    ctx.lineTo(r * 0.08, -r * 0.28);
    ctx.lineTo(r * 0.24, -r * 0.4);
    ctx.lineTo(r * 0.42, -r * 0.42);
    ctx.lineTo(r * 0.44, -r * 0.62);
    ctx.lineTo(-r * 0.44, -r * 0.62);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = 'rgba(251, 113, 133, 0.28)';
    ctx.beginPath();
    ctx.ellipse(-r * 0.26, -r * 0.09, r * 0.095, r * 0.055, 0, 0, Math.PI * 2);
    ctx.ellipse(r * 0.26, -r * 0.09, r * 0.095, r * 0.055, 0, 0, Math.PI * 2);
    ctx.fill();

    for (const ex of [-r * 0.19, r * 0.19]) {
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.ellipse(ex, -r * 0.2, r * 0.11, r * 0.12, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#291a12';
      ctx.beginPath();
      ctx.arc(ex + r * 0.01, -r * 0.19, r * 0.08, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(ex - r * 0.025, -r * 0.22, r * 0.032, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.strokeStyle = '#3b2416';
    ctx.lineWidth = Math.max(1.5, r * 0.055);
    ctx.beginPath();
    ctx.arc(-r * 0.19, -r * 0.2, r * 0.165, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(r * 0.19, -r * 0.2, r * 0.165, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-r * 0.025, -r * 0.21);
    ctx.lineTo(r * 0.025, -r * 0.21);
    ctx.stroke();

    ctx.strokeStyle = '#9a5a3a';
    ctx.lineWidth = Math.max(1.2, r * 0.04);
    ctx.beginPath();
    ctx.arc(0, -r * 0.08, r * 0.095, 0.22 * Math.PI, 0.78 * Math.PI);
    ctx.stroke();

    // === 7. Hood Forehead Flap + Iconic White Winged Emblem & Red Jewel! ===
    ctx.fillStyle = colHoodMid;
    ctx.beginPath();
    ctx.moveTo(0, -r * 1.04);
    ctx.quadraticCurveTo(r * 0.54, -r * 0.92, r * 0.5, -r * 0.48);
    ctx.quadraticCurveTo(0, -r * 0.64, -r * 0.5, -r * 0.48);
    ctx.quadraticCurveTo(-r * 0.54, -r * 0.92, 0, -r * 1.04);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = colTrim;
    ctx.lineWidth = Math.max(1.5, r * 0.05);
    ctx.stroke();

    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.88);
    ctx.lineTo(-r * 0.26, -r * 0.94);
    ctx.lineTo(-r * 0.19, -r * 0.72);
    ctx.lineTo(0, -r * 0.67);
    ctx.lineTo(r * 0.19, -r * 0.72);
    ctx.lineTo(r * 0.26, -r * 0.94);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#dc2626';
    ctx.beginPath();
    ctx.arc(0, -r * 0.79, r * 0.06, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
  drawSkinCosmeticAccessory(ctx, x, y + bob, size, opts?.skinId);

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

/**
 * Custom Chibi RPG Hero Cleric sprite for 林媽媽 (Lin Mom), faithfully matching uploaded Image 1:
 * - Royal purple hood & cape with gold trim + cream inner band featuring golden winged ruby emblem
 * - Shoulder-length warm dark-brown hair, big cheerful brown eyes, rosy cheeks & joyful smile
 * - Cream-white priestess robe with crimson-gold cuffs/hem, purple winged tabard, green & pink potion vials, pouch
 * - Golden Holy Staff with glowing ruby-orange healing orb + floating golden sparkles!
 */
function drawLinMomClericSprite(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  facingRight: boolean,
  walkPhase: number,
  opts?: { isPartner?: boolean; hurtFlash?: boolean; invincible?: boolean; crying?: boolean; skinId?: SkinId }
) {
  const r = size * 0.54;
  const bob = Math.sin(walkPhase) * size * 0.065;
  const legSwing = Math.sin(walkPhase) * r * 0.14;
  const armSwing = Math.sin(walkPhase) * 0.12;
  const hurt = Boolean(opts?.hurtFlash);
  const skin = opts?.skinId && opts.skinId !== 'classic' ? SKINS[opts.skinId] : null;

  const colPurpleDark = hurt ? '#ffffff' : skin ? skin.secondary : '#4c2470';
  const colPurpleMid = hurt ? '#ffffff' : skin ? skin.primary : '#6d3b96';
  const colTrim = hurt ? '#ffffff' : skin ? skin.accent : '#eab308';
  const colCrimson = hurt ? '#ffffff' : skin ? skin.secondary : '#b91c1c';
  const colRobe = hurt ? '#ffffff' : '#f8f4ea';

  drawSkinBackdropAura(ctx, x, y + bob, size, opts?.skinId);

  ctx.save();
  ctx.translate(x, y + bob);

  // Ground shadow
  ctx.fillStyle = 'rgba(0,0,0,0.34)';
  ctx.beginPath();
  ctx.ellipse(0, r * 0.84 - bob, r * 0.66, r * 0.22, 0, 0, Math.PI * 2);
  ctx.fill();

  if (opts?.invincible) {
    const hue = (Date.now() / 5) % 360;
    ctx.strokeStyle = `hsl(${hue}, 100%, 62%)`;
    ctx.lineWidth = Math.max(2.5, size * 0.065);
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.18, 0, Math.PI * 2);
    ctx.stroke();
  }

  if (!facingRight) {
    ctx.scale(-1, 1);
  }

  // === 1. Back Flowing Royal Purple Cloak ===
  ctx.fillStyle = colPurpleDark;
  ctx.strokeStyle = colTrim;
  ctx.lineWidth = Math.max(1.3, r * 0.045);
  ctx.beginPath();
  ctx.moveTo(-r * 0.42, r * 0.08);
  ctx.quadraticCurveTo(-r * 0.72, r * 0.46, -r * 0.68, r * 0.72);
  ctx.lineTo(r * 0.68, r * 0.72);
  ctx.quadraticCurveTo(r * 0.72, r * 0.46, r * 0.42, r * 0.08);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // === 2. Purple Priestess Boots ===
  const drawBoot = (bx: number, by: number) => {
    ctx.fillStyle = colPurpleMid;
    ctx.strokeStyle = '#1e1b4b';
    ctx.lineWidth = Math.max(1.1, r * 0.036);
    ctx.beginPath();
    ctx.roundRect(bx - r * 0.14, by - r * 0.09, r * 0.28, r * 0.21, r * 0.08);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = colTrim;
    ctx.fillRect(bx - r * 0.12, by - r * 0.06, r * 0.24, r * 0.038);
  };
  drawBoot(-r * 0.19, r * 0.72 + legSwing * 0.4);
  drawBoot(r * 0.19, r * 0.72 - legSwing * 0.4);

  // === 3. Cream-White Cleric Robe + Crimson-Gold Hem + Purple Winged Tabard ===
  ctx.fillStyle = colRobe;
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = Math.max(1.2, r * 0.038);
  ctx.beginPath();
  ctx.moveTo(-r * 0.34, r * 0.08);
  ctx.lineTo(r * 0.34, r * 0.08);
  ctx.lineTo(r * 0.56, r * 0.68);
  ctx.quadraticCurveTo(0, r * 0.78, -r * 0.56, r * 0.68);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  if (!hurt) {
    // Crimson bottom hem + gold trim line
    ctx.fillStyle = colCrimson;
    ctx.beginPath();
    ctx.moveTo(-r * 0.53, r * 0.59);
    ctx.quadraticCurveTo(0, r * 0.69, r * 0.53, r * 0.59);
    ctx.lineTo(r * 0.56, r * 0.68);
    ctx.quadraticCurveTo(0, r * 0.78, -r * 0.56, r * 0.68);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = colTrim;
    ctx.lineWidth = Math.max(1.1, r * 0.035);
    ctx.beginPath();
    ctx.moveTo(-r * 0.52, r * 0.59);
    ctx.quadraticCurveTo(0, r * 0.69, r * 0.52, r * 0.59);
    ctx.stroke();

    // Center Purple Tabard with Gold Trim & Winged Emblem
    ctx.fillStyle = colPurpleMid;
    ctx.beginPath();
    ctx.moveTo(-r * 0.16, r * 0.08);
    ctx.lineTo(r * 0.16, r * 0.08);
    ctx.lineTo(r * 0.21, r * 0.61);
    ctx.lineTo(0, r * 0.72);
    ctx.lineTo(-r * 0.21, r * 0.61);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = colTrim;
    ctx.lineWidth = Math.max(1.2, r * 0.04);
    ctx.stroke();

    // Winged emblem on chest
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(0, r * 0.15);
    ctx.lineTo(-r * 0.13, r * 0.18);
    ctx.lineTo(-r * 0.09, r * 0.26);
    ctx.lineTo(0, r * 0.29);
    ctx.lineTo(r * 0.09, r * 0.26);
    ctx.lineTo(r * 0.13, r * 0.18);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.arc(0, r * 0.21, r * 0.032, 0, Math.PI * 2);
    ctx.fill();

    // Gold lower filigree V on tabard
    ctx.strokeStyle = colTrim;
    ctx.lineWidth = Math.max(1.0, r * 0.034);
    ctx.beginPath();
    ctx.moveTo(-r * 0.11, r * 0.48);
    ctx.lineTo(0, r * 0.62);
    ctx.lineTo(r * 0.11, r * 0.48);
    ctx.stroke();

    // Purple Shoulder Mantle with Gold Chain Clasp
    ctx.fillStyle = colPurpleMid;
    ctx.beginPath();
    ctx.ellipse(0, r * 0.1, r * 0.43, r * 0.11, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = colTrim;
    ctx.lineWidth = Math.max(1.2, r * 0.04);
    ctx.stroke();
    ctx.fillStyle = colTrim;
    ctx.beginPath();
    ctx.arc(-r * 0.13, r * 0.1, r * 0.04, 0, Math.PI * 2);
    ctx.arc(r * 0.13, r * 0.1, r * 0.04, 0, Math.PI * 2);
    ctx.fill();

    // Leather Belt + Round Gold Buckle + Glowing Green & Pink Potion Vials + Leather Pouch
    ctx.fillStyle = '#78350f';
    ctx.fillRect(-r * 0.42, r * 0.34, r * 0.84, r * 0.095);
    ctx.fillStyle = colTrim;
    ctx.beginPath();
    ctx.arc(0, r * 0.388, r * 0.075, 0, Math.PI * 2);
    ctx.fill();

    // Glowing Pink & Green Potion Vials (left hip)
    ctx.fillStyle = '#f472b6';
    ctx.beginPath();
    ctx.arc(-r * 0.36, r * 0.49, r * 0.075, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#4ade80';
    ctx.beginPath();
    ctx.arc(-r * 0.25, r * 0.51, r * 0.08, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.75)';
    ctx.lineWidth = Math.max(0.8, r * 0.025);
    ctx.stroke();

    // Tan Leather Pouch (right hip)
    ctx.fillStyle = '#a1805b';
    ctx.strokeStyle = '#5c4028';
    ctx.lineWidth = Math.max(0.9, r * 0.03);
    ctx.beginPath();
    ctx.roundRect(r * 0.24, r * 0.4, r * 0.21, r * 0.19, r * 0.05);
    ctx.fill();
    ctx.stroke();
  }

  // === 4. Right Arm Holding Glowing Ruby-Orb Holy Staff ===
  ctx.save();
  ctx.translate(-r * 0.46, r * 0.24);
  ctx.rotate(0.1 + armSwing);
  ctx.fillStyle = colRobe;
  ctx.strokeStyle = colCrimson;
  ctx.lineWidth = Math.max(1.5, r * 0.05);
  ctx.beginPath();
  ctx.roundRect(-r * 0.18, -r * 0.08, r * 0.28, r * 0.28, r * 0.08);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#fde2c8';
  ctx.beginPath();
  ctx.arc(-r * 0.15, r * 0.13, r * 0.09, 0, Math.PI * 2);
  ctx.fill();

  // Tall Golden-Capped Holy Staff
  ctx.save();
  ctx.translate(-r * 0.18, r * 0.12);
  ctx.rotate(-0.12);
  ctx.fillStyle = '#713f12';
  ctx.fillRect(-r * 0.038, -r * 0.72, r * 0.076, r * 1.42);
  // Bottom gold tip
  ctx.fillStyle = colTrim;
  ctx.beginPath();
  ctx.moveTo(0, r * 0.79);
  ctx.lineTo(r * 0.055, r * 0.67);
  ctx.lineTo(-r * 0.055, r * 0.67);
  ctx.closePath();
  ctx.fill();
  // Golden ornate crescent cradle
  ctx.strokeStyle = colTrim;
  ctx.lineWidth = Math.max(2, r * 0.068);
  ctx.beginPath();
  ctx.arc(0, -r * 0.85, r * 0.21, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.stroke();
  // Soft warm healing aura + glowing ruby-orange orb
  const orbGrad = ctx.createRadialGradient(-r * 0.04, -r * 0.88, r * 0.02, 0, -r * 0.85, r * 0.23);
  orbGrad.addColorStop(0, '#fff7ed');
  orbGrad.addColorStop(0.45, '#fb923c');
  orbGrad.addColorStop(0.85, '#ef4444');
  orbGrad.addColorStop(1, 'rgba(251, 146, 60, 0)');
  ctx.fillStyle = orbGrad;
  ctx.beginPath();
  ctx.arc(0, -r * 0.85, r * 0.24, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.restore();

  // === 5. Left Outstretched Hand Casting Healing Sparkles ===
  ctx.save();
  ctx.translate(r * 0.45, r * 0.24);
  ctx.rotate(-0.18 - armSwing);
  ctx.fillStyle = colRobe;
  ctx.strokeStyle = colCrimson;
  ctx.lineWidth = Math.max(1.5, r * 0.05);
  ctx.beginPath();
  ctx.roundRect(-r * 0.08, -r * 0.08, r * 0.28, r * 0.26, r * 0.08);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#fde2c8';
  ctx.beginPath();
  ctx.arc(r * 0.2, r * 0.09, r * 0.095, 0, Math.PI * 2);
  ctx.fill();

  if (!hurt) {
    const pulse = 0.75 + Math.sin(Date.now() * 0.008) * 0.25;
    ctx.fillStyle = `rgba(254, 240, 138, ${0.85 * pulse})`;
    ctx.beginPath();
    ctx.arc(r * 0.26, -r * 0.11, r * 0.09 * pulse, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(r * 0.24, -r * 0.21, r * 0.04, r * 0.2);
    ctx.fillRect(r * 0.16, -r * 0.13, r * 0.2, r * 0.04);
  }
  ctx.restore();

  // === 6. Royal Purple Hood Backdrop + Shoulder-Length Brown Hair ===
  ctx.fillStyle = colPurpleMid;
  ctx.strokeStyle = colTrim;
  ctx.lineWidth = Math.max(1.5, r * 0.05);
  ctx.beginPath();
  ctx.arc(0, -r * 0.34, r * 0.72, Math.PI * 0.85, Math.PI * 2.15);
  ctx.lineTo(r * 0.74, r * 0.06);
  ctx.lineTo(-r * 0.74, r * 0.06);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Shoulder-length dark brown hair behind & around face
  ctx.fillStyle = hurt ? '#ffffff' : '#4a2f20';
  ctx.beginPath();
  ctx.ellipse(0, -r * 0.26, r * 0.57, r * 0.52, 0, 0, Math.PI * 2);
  ctx.fill();

  // Chibi Face
  ctx.fillStyle = hurt ? '#ffffff' : '#fde2c8';
  ctx.strokeStyle = '#7c5338';
  ctx.lineWidth = Math.max(1.1, r * 0.036);
  ctx.beginPath();
  ctx.ellipse(0, -r * 0.26, r * 0.45, r * 0.4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  if (!hurt) {
    // Warm soft brown bangs
    ctx.fillStyle = '#4a2f20';
    ctx.beginPath();
    ctx.arc(0, -r * 0.36, r * 0.46, Math.PI * 1.05, Math.PI * 1.95);
    ctx.lineTo(r * 0.34, -r * 0.34);
    ctx.lineTo(r * 0.16, -r * 0.47);
    ctx.lineTo(0, -r * 0.34);
    ctx.lineTo(-r * 0.15, -r * 0.46);
    ctx.lineTo(-r * 0.32, -r * 0.34);
    ctx.closePath();
    ctx.fill();

    // Big cheerful glossy brown eyes
    for (const ex of [-r * 0.19, r * 0.19]) {
      ctx.fillStyle = '#3b1f14';
      ctx.beginPath();
      ctx.ellipse(ex, -r * 0.23, r * 0.095, r * 0.115, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#7c4529';
      ctx.beginPath();
      ctx.arc(ex, -r * 0.2, r * 0.055, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(ex - r * 0.03, -r * 0.27, r * 0.036, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(ex + r * 0.03, -r * 0.18, r * 0.018, 0, Math.PI * 2);
      ctx.fill();
    }

    // Rosy cheeks
    ctx.fillStyle = 'rgba(244, 114, 182, 0.38)';
    ctx.beginPath();
    ctx.ellipse(-r * 0.28, -r * 0.12, r * 0.08, r * 0.045, 0, 0, Math.PI * 2);
    ctx.ellipse(r * 0.28, -r * 0.12, r * 0.08, r * 0.045, 0, 0, Math.PI * 2);
    ctx.fill();

    // Cheerful open smile
    ctx.fillStyle = '#e11d48';
    ctx.beginPath();
    ctx.arc(0, -r * 0.09, r * 0.11, 0.08 * Math.PI, 0.92 * Math.PI);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#fda4af';
    ctx.beginPath();
    ctx.ellipse(0, -r * 0.03, r * 0.06, r * 0.03, 0, 0, Math.PI * 2);
    ctx.fill();

    // === 7. Cream-White Inner Headband + Ornate Golden Winged Ruby Emblem! ===
    ctx.fillStyle = '#faf5e8';
    ctx.strokeStyle = colTrim;
    ctx.lineWidth = Math.max(1.4, r * 0.045);
    ctx.beginPath();
    ctx.arc(0, -r * 0.35, r * 0.56, Math.PI * 1.12, Math.PI * 1.88);
    ctx.arc(0, -r * 0.35, r * 0.45, Math.PI * 1.88, Math.PI * 1.12, true);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Iconic Winged Forehead Emblem + Ruby Gem
    ctx.fillStyle = '#fffbeb';
    ctx.strokeStyle = colTrim;
    ctx.lineWidth = Math.max(1.2, r * 0.04);
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.96);
    ctx.lineTo(-r * 0.28, -r * 0.98);
    ctx.lineTo(-r * 0.2, -r * 0.78);
    ctx.lineTo(0, -r * 0.72);
    ctx.lineTo(r * 0.2, -r * 0.78);
    ctx.lineTo(r * 0.28, -r * 0.98);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#dc2626';
    ctx.beginPath();
    ctx.arc(0, -r * 0.85, r * 0.065, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
  drawSkinCosmeticAccessory(ctx, x, y + bob, size, opts?.skinId);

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

/**
 * Custom Chibi RPG Bard sprite for 肉肉叔叔 (Uncle Rourou), faithfully matching uploaded Image 2:
 * - Emerald-green & navy feathered Bard cap with gold-trimmed brim, jewel brooch & white + coral feathers
 * - Fluffy chestnut-brown tousled hair, big joyful brown eyes & cheerful singing smile
 * - Emerald-green doublet with gold trim, crimson Bard cape, striped red-gold sleeves, leather boots & hip dagger
 * - Carved wooden Lute held diagonally across his torso + floating golden musical notes!
 */
function drawUncleRourouBardSprite(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  facingRight: boolean,
  walkPhase: number,
  opts?: { isPartner?: boolean; hurtFlash?: boolean; invincible?: boolean; crying?: boolean; skinId?: SkinId }
) {
  const r = size * 0.54;
  const bob = Math.sin(walkPhase) * size * 0.068;
  const legSwing = Math.sin(walkPhase) * r * 0.16;
  const hurt = Boolean(opts?.hurtFlash);
  const skin = opts?.skinId && opts.skinId !== 'classic' ? SKINS[opts.skinId] : null;

  const colGreen = hurt ? '#ffffff' : skin ? skin.primary : '#2a7350';
  const colGreenDark = hurt ? '#ffffff' : skin ? skin.secondary : '#1d573b';
  const colCape = hurt ? '#ffffff' : skin ? skin.secondary : '#a3323e';
  const colTrim = hurt ? '#ffffff' : skin ? skin.accent : '#eab308';
  const colHatAccent = hurt ? '#ffffff' : skin ? skin.secondary : '#2c5282';

  drawSkinBackdropAura(ctx, x, y + bob, size, opts?.skinId);

  ctx.save();
  ctx.translate(x, y + bob);

  // Ground shadow
  ctx.fillStyle = 'rgba(0,0,0,0.34)';
  ctx.beginPath();
  ctx.ellipse(0, r * 0.84 - bob, r * 0.64, r * 0.21, 0, 0, Math.PI * 2);
  ctx.fill();

  if (opts?.invincible) {
    const hue = (Date.now() / 5) % 360;
    ctx.strokeStyle = `hsl(${hue}, 100%, 62%)`;
    ctx.lineWidth = Math.max(2.5, size * 0.065);
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.18, 0, Math.PI * 2);
    ctx.stroke();
  }

  if (!facingRight) {
    ctx.scale(-1, 1);
  }

  // === 1. Flowing Crimson Bard Cape (Sweeping behind) ===
  ctx.fillStyle = colCape;
  ctx.strokeStyle = colTrim;
  ctx.lineWidth = Math.max(1.3, r * 0.045);
  ctx.beginPath();
  ctx.moveTo(-r * 0.36, r * 0.06);
  ctx.lineTo(r * 0.42, r * 0.06);
  ctx.quadraticCurveTo(r * 0.82, r * 0.38, r * 0.86, r * 0.68);
  ctx.quadraticCurveTo(r * 0.46, r * 0.62, r * 0.2, r * 0.64);
  ctx.lineTo(-r * 0.46, r * 0.56);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // === 2. Breeches & Cuffed Brown Leather Adventurer Boots ===
  const drawBoot = (bx: number, by: number) => {
    ctx.fillStyle = '#4b4437';
    ctx.fillRect(bx - r * 0.13, by - r * 0.24, r * 0.26, r * 0.16);
    ctx.fillStyle = '#7c4a24';
    ctx.strokeStyle = '#3b2210';
    ctx.lineWidth = Math.max(1.1, r * 0.036);
    ctx.beginPath();
    ctx.roundRect(bx - r * 0.15, by - r * 0.09, r * 0.3, r * 0.23, r * 0.07);
    ctx.fill();
    ctx.stroke();
    // Leather cuff + gold buckle
    ctx.fillStyle = '#9a6133';
    ctx.fillRect(bx - r * 0.16, by - r * 0.11, r * 0.32, r * 0.075);
    ctx.fillStyle = colTrim;
    ctx.fillRect(bx - r * 0.045, by + r * 0.02, r * 0.09, r * 0.055);
  };
  drawBoot(-r * 0.21, r * 0.72 + legSwing * 0.45);
  drawBoot(r * 0.21, r * 0.72 - legSwing * 0.45);

  // === 3. Emerald-Green Bard Doublet + Striped Sleeves + Hip Dagger ===
  ctx.fillStyle = colGreen;
  ctx.strokeStyle = colTrim;
  ctx.lineWidth = Math.max(1.2, r * 0.04);
  ctx.beginPath();
  ctx.roundRect(-r * 0.38, r * 0.06, r * 0.76, r * 0.54, r * 0.12);
  ctx.fill();
  ctx.stroke();

  if (!hurt) {
    // Center cream shirt + golden cord lacing
    ctx.fillStyle = '#fef3c7';
    ctx.fillRect(-r * 0.1, r * 0.08, r * 0.2, r * 0.34);
    ctx.strokeStyle = colTrim;
    ctx.lineWidth = Math.max(1, r * 0.034);
    for (const ly of [0.14, 0.22, 0.3]) {
      ctx.beginPath();
      ctx.moveTo(-r * 0.1, r * ly);
      ctx.lineTo(r * 0.1, r * ly);
      ctx.stroke();
    }

    // Crimson cape collar + gold buttons
    ctx.fillStyle = colCape;
    ctx.beginPath();
    ctx.ellipse(0, r * 0.09, r * 0.42, r * 0.1, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = colTrim;
    ctx.beginPath();
    ctx.arc(-r * 0.18, r * 0.1, r * 0.045, 0, Math.PI * 2);
    ctx.arc(r * 0.18, r * 0.1, r * 0.045, 0, Math.PI * 2);
    ctx.fill();

    // Puffed red-gold striped shoulders
    for (const sx of [-r * 0.42, r * 0.42]) {
      ctx.fillStyle = colCape;
      ctx.beginPath();
      ctx.arc(sx, r * 0.2, r * 0.15, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = colTrim;
      ctx.lineWidth = Math.max(1, r * 0.036);
      ctx.beginPath();
      ctx.moveTo(sx - r * 0.05, r * 0.07);
      ctx.lineTo(sx - r * 0.05, r * 0.33);
      ctx.moveTo(sx + r * 0.05, r * 0.07);
      ctx.lineTo(sx + r * 0.05, r * 0.33);
      ctx.stroke();
    }

    // Diagonal leather strap + waist belt + sheathed dagger
    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = Math.max(2, r * 0.075);
    ctx.beginPath();
    ctx.moveTo(r * 0.28, r * 0.08);
    ctx.lineTo(-r * 0.28, r * 0.44);
    ctx.stroke();
    ctx.fillStyle = '#78350f';
    ctx.fillRect(-r * 0.39, r * 0.39, r * 0.78, r * 0.085);

    // Ornate hip dagger
    ctx.save();
    ctx.translate(r * 0.28, r * 0.46);
    ctx.rotate(-0.45);
    ctx.fillStyle = '#7f1d1d';
    ctx.fillRect(-r * 0.035, 0, r * 0.07, r * 0.28);
    ctx.fillStyle = colTrim;
    ctx.fillRect(-r * 0.075, -r * 0.02, r * 0.15, r * 0.04);
    ctx.restore();
  }

  // === 4. Carved Wooden Lute Held Across Body ===
  ctx.save();
  ctx.translate(-r * 0.02, r * 0.34);
  ctx.rotate(-0.46 + Math.sin(walkPhase) * 0.05);
  // Wooden pear-shaped lute body
  ctx.fillStyle = hurt ? '#ffffff' : '#c28546';
  ctx.strokeStyle = '#5c3415';
  ctx.lineWidth = Math.max(1.4, r * 0.045);
  ctx.beginPath();
  ctx.ellipse(-r * 0.28, r * 0.02, r * 0.34, r * 0.24, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  // Soundhole & bridge
  if (!hurt) {
    ctx.fillStyle = '#3b1d0a';
    ctx.beginPath();
    ctx.arc(-r * 0.22, r * 0.02, r * 0.085, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#5c3415';
    ctx.fillRect(-r * 0.48, -r * 0.07, r * 0.055, r * 0.18);
  }
  // Fretted wooden neck + headstock
  ctx.fillStyle = hurt ? '#ffffff' : '#7c4b22';
  ctx.fillRect(-r * 0.02, -r * 0.06, r * 0.66, r * 0.12);
  ctx.strokeRect(-r * 0.02, -r * 0.06, r * 0.66, r * 0.12);
  ctx.fillStyle = hurt ? '#ffffff' : '#925829';
  ctx.beginPath();
  ctx.roundRect(r * 0.62, -r * 0.09, r * 0.22, r * 0.18, r * 0.04);
  ctx.fill();
  ctx.stroke();
  // Strings
  ctx.strokeStyle = 'rgba(254, 243, 199, 0.7)';
  ctx.lineWidth = Math.max(0.7, r * 0.018);
  ctx.beginPath();
  ctx.moveTo(-r * 0.44, -r * 0.02);
  ctx.lineTo(r * 0.64, -r * 0.02);
  ctx.moveTo(-r * 0.44, r * 0.02);
  ctx.lineTo(r * 0.64, r * 0.02);
  ctx.stroke();
  // Strumming hands
  ctx.fillStyle = '#fde2c8';
  ctx.beginPath();
  ctx.arc(-r * 0.32, r * 0.03, r * 0.095, 0, Math.PI * 2);
  ctx.arc(r * 0.36, r * 0.02, r * 0.09, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // === 5. Fluffy Chestnut Hair & Joyful Singing Chibi Face ===
  ctx.fillStyle = hurt ? '#ffffff' : '#8c5a32';
  ctx.beginPath();
  ctx.ellipse(0, -r * 0.34, r * 0.56, r * 0.44, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = hurt ? '#ffffff' : '#fde2c8';
  ctx.strokeStyle = '#7c5338';
  ctx.lineWidth = Math.max(1.1, r * 0.036);
  ctx.beginPath();
  ctx.ellipse(0, -r * 0.26, r * 0.45, r * 0.39, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  if (!hurt) {
    // Tousled bangs
    ctx.fillStyle = '#8c5a32';
    ctx.beginPath();
    ctx.moveTo(-r * 0.46, -r * 0.42);
    ctx.lineTo(-r * 0.32, -r * 0.34);
    ctx.lineTo(-r * 0.2, -r * 0.52);
    ctx.lineTo(-r * 0.06, -r * 0.33);
    ctx.lineTo(r * 0.08, -r * 0.52);
    ctx.lineTo(r * 0.22, -r * 0.34);
    ctx.lineTo(r * 0.46, -r * 0.42);
    ctx.arc(0, -r * 0.42, r * 0.46, 0, Math.PI, true);
    ctx.closePath();
    ctx.fill();

    // Big bright joyful brown eyes
    for (const ex of [-r * 0.19, r * 0.19]) {
      ctx.fillStyle = '#3b1f14';
      ctx.beginPath();
      ctx.ellipse(ex, -r * 0.24, r * 0.095, r * 0.115, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(ex - r * 0.03, -r * 0.28, r * 0.036, 0, Math.PI * 2);
      ctx.fill();
    }

    // Rosy cheeks + cheerful open singing smile
    ctx.fillStyle = 'rgba(244, 114, 182, 0.35)';
    ctx.beginPath();
    ctx.ellipse(-r * 0.28, -r * 0.13, r * 0.08, r * 0.045, 0, 0, Math.PI * 2);
    ctx.ellipse(r * 0.28, -r * 0.13, r * 0.08, r * 0.045, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#dc2626';
    ctx.beginPath();
    ctx.arc(0, -r * 0.1, r * 0.12, 0.08 * Math.PI, 0.92 * Math.PI);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#fda4af';
    ctx.beginPath();
    ctx.ellipse(0, -r * 0.035, r * 0.065, r * 0.03, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // === 6. Iconic Emerald & Navy Feathered Bard Hat + Sweeping White & Coral Feathers ===
  // Sweeping feathers behind hat edge
  if (!hurt) {
    // White plume
    ctx.fillStyle = '#f8fafc';
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = Math.max(0.9, r * 0.028);
    ctx.beginPath();
    ctx.moveTo(r * 0.34, -r * 0.78);
    ctx.quadraticCurveTo(r * 0.65, -r * 1.24, r * 0.88, -r * 1.02);
    ctx.quadraticCurveTo(r * 0.62, -r * 0.94, r * 0.4, -r * 0.72);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Coral-red plume
    ctx.fillStyle = '#e05a47';
    ctx.beginPath();
    ctx.moveTo(r * 0.38, -r * 0.74);
    ctx.quadraticCurveTo(r * 0.86, -r * 0.94, r * 0.84, -r * 0.64);
    ctx.quadraticCurveTo(r * 0.66, -r * 0.74, r * 0.4, -r * 0.68);
    ctx.closePath();
    ctx.fill();
  }

  // Hat crown (emerald green + navy side panel)
  ctx.fillStyle = colGreen;
  ctx.strokeStyle = colGreenDark;
  ctx.lineWidth = Math.max(1.3, r * 0.042);
  ctx.beginPath();
  ctx.ellipse(0, -r * 0.74, r * 0.56, r * 0.34, -0.08, Math.PI, Math.PI * 2);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Folded gold-trimmed hat brim
  ctx.fillStyle = colHatAccent;
  ctx.strokeStyle = colTrim;
  ctx.lineWidth = Math.max(1.5, r * 0.05);
  ctx.beginPath();
  ctx.moveTo(-r * 0.6, -r * 0.62);
  ctx.quadraticCurveTo(-r * 0.25, -r * 0.86, 0, -r * 0.68);
  ctx.quadraticCurveTo(r * 0.25, -r * 0.86, r * 0.6, -r * 0.62);
  ctx.lineTo(r * 0.54, -r * 0.48);
  ctx.quadraticCurveTo(0, -r * 0.64, -r * 0.54, -r * 0.48);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Amber jewel brooch holding the feathers
  if (!hurt) {
    ctx.fillStyle = colTrim;
    ctx.beginPath();
    ctx.ellipse(r * 0.38, -r * 0.7, r * 0.085, r * 0.11, 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f97316';
    ctx.beginPath();
    ctx.ellipse(r * 0.38, -r * 0.7, r * 0.045, r * 0.065, 0.2, 0, Math.PI * 2);
    ctx.fill();

    // Floating golden musical note ♪
    const noteY = -r * 0.24 + Math.sin(Date.now() * 0.006) * r * 0.08;
    ctx.fillStyle = '#fde047';
    ctx.font = `bold ${Math.max(10, Math.round(r * 0.42))}px sans-serif`;
    ctx.fillText('♪', -r * 0.85, noteY);
  }

  ctx.restore();
  drawSkinCosmeticAccessory(ctx, x, y + bob, size, opts?.skinId);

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

/**
 * Custom Chibi RPG Barbarian Warrior sprite for 藍仔叔叔 (Uncle Lanzai), faithfully matching uploaded Image 3:
 * - Wild spiky dark-brown hair + studded fur-lined leather headband + twin curved ivory Viking horns!
 * - Fierce confident eyebrows, tribal cheek stripes & bold toothy grin
 * - Shaggy brown fur shoulder mantle & tattered cape, crossed leather chest straps with bronze lion medallion
 * - Studded belt with bone fangs, olive-green fur-trimmed battle kilt, spiked bracers & fur-cuffed boots
 * - Massive Double-Headed Nordic Battleaxe with golden Celtic rune engravings!
 */
function drawUncleLanzaiBarbarianSprite(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  facingRight: boolean,
  walkPhase: number,
  opts?: { isPartner?: boolean; hurtFlash?: boolean; invincible?: boolean; crying?: boolean; skinId?: SkinId }
) {
  const r = size * 0.55;
  const bob = Math.sin(walkPhase) * size * 0.065;
  const legSwing = Math.sin(walkPhase) * r * 0.15;
  const armSwing = Math.sin(walkPhase) * 0.14;
  const hurt = Boolean(opts?.hurtFlash);
  const skin = opts?.skinId && opts.skinId !== 'classic' ? SKINS[opts.skinId] : null;

  const colFur = hurt ? '#ffffff' : skin ? skin.secondary : '#6b4428';
  const colFurDark = hurt ? '#ffffff' : '#4a2d18';
  const colKilt = hurt ? '#ffffff' : skin ? skin.primary : '#4a6b48';
  const colTrim = hurt ? '#ffffff' : skin ? skin.accent : '#d99b38';
  const colLeather = hurt ? '#ffffff' : '#7c4a2a';

  drawSkinBackdropAura(ctx, x, y + bob, size, opts?.skinId);

  ctx.save();
  ctx.translate(x, y + bob);

  // Ground shadow
  ctx.fillStyle = 'rgba(0,0,0,0.36)';
  ctx.beginPath();
  ctx.ellipse(0, r * 0.84 - bob, r * 0.68, r * 0.22, 0, 0, Math.PI * 2);
  ctx.fill();

  if (opts?.invincible) {
    const hue = (Date.now() / 5) % 360;
    ctx.strokeStyle = `hsl(${hue}, 100%, 62%)`;
    ctx.lineWidth = Math.max(2.5, size * 0.065);
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.2, 0, Math.PI * 2);
    ctx.stroke();
  }

  if (!facingRight) {
    ctx.scale(-1, 1);
  }

  // === 1. Shaggy Tattered Wolf-Fur Back Cape ===
  ctx.fillStyle = colFurDark;
  ctx.strokeStyle = '#2c180c';
  ctx.lineWidth = Math.max(1.2, r * 0.038);
  ctx.beginPath();
  ctx.moveTo(-r * 0.48, r * 0.02);
  ctx.lineTo(r * 0.48, r * 0.02);
  ctx.lineTo(r * 0.66, r * 0.68);
  ctx.lineTo(r * 0.42, r * 0.6);
  ctx.lineTo(r * 0.2, r * 0.7);
  ctx.lineTo(0, r * 0.62);
  ctx.lineTo(-r * 0.24, r * 0.7);
  ctx.lineTo(-r * 0.66, r * 0.68);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // === 2. Sturdy Fur-Cuffed Boots with Steel Knee Guards ===
  const drawBoot = (bx: number, by: number) => {
    ctx.fillStyle = hurt ? '#ffffff' : '#f0be96';
    ctx.fillRect(bx - r * 0.13, by - r * 0.26, r * 0.26, r * 0.18);
    // Fur boot cuff
    ctx.fillStyle = '#c9b394';
    ctx.beginPath();
    ctx.roundRect(bx - r * 0.16, by - r * 0.14, r * 0.32, r * 0.09, r * 0.04);
    ctx.fill();
    // Leather boot
    ctx.fillStyle = colLeather;
    ctx.strokeStyle = '#3b2210';
    ctx.lineWidth = Math.max(1.1, r * 0.036);
    ctx.beginPath();
    ctx.roundRect(bx - r * 0.15, by - r * 0.07, r * 0.3, r * 0.22, r * 0.07);
    ctx.fill();
    ctx.stroke();
    // Steel knee plate
    if (!hurt) {
      ctx.fillStyle = '#94a3b8';
      ctx.beginPath();
      ctx.arc(bx, by - r * 0.1, r * 0.075, 0, Math.PI * 2);
      ctx.fill();
    }
  };
  drawBoot(-r * 0.22, r * 0.72 + legSwing * 0.45);
  drawBoot(r * 0.22, r * 0.72 - legSwing * 0.45);

  // === 3. Muscular Chibi Torso + Crossed Straps + Bronze Lion Medallion + Fur Battle Kilt ===
  // Bare torso
  ctx.fillStyle = hurt ? '#ffffff' : '#f0be96';
  ctx.strokeStyle = '#8c5a38';
  ctx.lineWidth = Math.max(1.1, r * 0.036);
  ctx.beginPath();
  ctx.roundRect(-r * 0.38, r * 0.04, r * 0.76, r * 0.42, r * 0.12);
  ctx.fill();
  ctx.stroke();

  // Olive-green tattered battle kilt with fur trim
  ctx.fillStyle = colKilt;
  ctx.strokeStyle = '#2c3d2b';
  ctx.lineWidth = Math.max(1.1, r * 0.036);
  ctx.beginPath();
  ctx.moveTo(-r * 0.42, r * 0.42);
  ctx.lineTo(r * 0.42, r * 0.42);
  ctx.lineTo(r * 0.48, r * 0.66);
  ctx.lineTo(0, r * 0.61);
  ctx.lineTo(-r * 0.48, r * 0.66);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  if (!hurt) {
    // Shaggy fur shoulder mantle
    ctx.fillStyle = colFur;
    ctx.strokeStyle = '#3b2210';
    ctx.lineWidth = Math.max(1.2, r * 0.04);
    ctx.beginPath();
    ctx.ellipse(0, r * 0.08, r * 0.56, r * 0.16, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Twin gold shoulder clasps
    ctx.fillStyle = colTrim;
    ctx.beginPath();
    ctx.arc(-r * 0.24, r * 0.1, r * 0.06, 0, Math.PI * 2);
    ctx.arc(r * 0.24, r * 0.1, r * 0.06, 0, Math.PI * 2);
    ctx.fill();

    // Crossed studded leather chest straps
    ctx.strokeStyle = colLeather;
    ctx.lineWidth = Math.max(2.4, r * 0.09);
    ctx.beginPath();
    ctx.moveTo(-r * 0.3, r * 0.12);
    ctx.lineTo(r * 0.3, r * 0.4);
    ctx.moveTo(r * 0.3, r * 0.12);
    ctx.lineTo(-r * 0.3, r * 0.4);
    ctx.stroke();

    // Central Bronze Lion-Head Medallion
    ctx.fillStyle = colTrim;
    ctx.strokeStyle = '#713f12';
    ctx.lineWidth = Math.max(1.1, r * 0.036);
    ctx.beginPath();
    ctx.arc(0, r * 0.25, r * 0.115, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Thick studded waist belt + brass buckle + bone fangs
    ctx.fillStyle = colLeather;
    ctx.fillRect(-r * 0.42, r * 0.38, r * 0.84, r * 0.11);
    ctx.strokeStyle = colTrim;
    ctx.lineWidth = Math.max(1.5, r * 0.05);
    ctx.strokeRect(-r * 0.1, r * 0.385, r * 0.2, r * 0.1);
    // Hanging ivory bone fangs
    ctx.fillStyle = '#f5ebd6';
    for (const fx of [-r * 0.28, -r * 0.21, -r * 0.14]) {
      ctx.beginPath();
      ctx.moveTo(fx - r * 0.025, r * 0.49);
      ctx.lineTo(fx + r * 0.025, r * 0.49);
      ctx.lineTo(fx, r * 0.61);
      ctx.closePath();
      ctx.fill();
    }
  }

  // === 4. Right Arm Wielding Massive Double-Headed Nordic Battleaxe! ===
  ctx.save();
  ctx.translate(-r * 0.48, r * 0.24);
  ctx.rotate(0.12 + armSwing);
  // Muscular arm + spiked leather bracer
  ctx.fillStyle = hurt ? '#ffffff' : '#f0be96';
  ctx.beginPath();
  ctx.roundRect(-r * 0.16, -r * 0.06, r * 0.24, r * 0.26, r * 0.08);
  ctx.fill();
  ctx.fillStyle = colLeather;
  ctx.fillRect(-r * 0.17, r * 0.02, r * 0.22, r * 0.14);
  ctx.fillStyle = '#cbd5e1';
  ctx.beginPath();
  ctx.arc(-r * 0.11, r * 0.09, r * 0.03, 0, Math.PI * 2);
  ctx.arc(-r * 0.02, r * 0.09, r * 0.03, 0, Math.PI * 2);
  ctx.fill();

  // Giant Double-Headed Nordic Battleaxe
  ctx.save();
  ctx.translate(-r * 0.14, r * 0.12);
  ctx.rotate(-0.14);
  // Wrapped wooden shaft + steel pommel
  ctx.fillStyle = '#6b3e1f';
  ctx.fillRect(-r * 0.048, -r * 0.86, r * 0.096, r * 1.56);
  ctx.fillStyle = '#94a3b8';
  ctx.beginPath();
  ctx.moveTo(0, r * 0.8);
  ctx.lineTo(r * 0.06, r * 0.68);
  ctx.lineTo(-r * 0.06, r * 0.68);
  ctx.closePath();
  ctx.fill();
  // Top spear spike
  ctx.beginPath();
  ctx.moveTo(0, -r * 1.04);
  ctx.lineTo(r * 0.08, -r * 0.78);
  ctx.lineTo(-r * 0.08, -r * 0.78);
  ctx.closePath();
  ctx.fill();

  // Twin curved steel axe blades + golden Celtic knot trim
  for (const side of [-1, 1]) {
    ctx.fillStyle = hurt ? '#ffffff' : '#cbd5e1';
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = Math.max(1.3, r * 0.042);
    ctx.beginPath();
    ctx.moveTo(side * r * 0.05, -r * 0.74);
    ctx.quadraticCurveTo(side * r * 0.24, -r * 0.78, side * r * 0.42, -r * 0.94);
    ctx.quadraticCurveTo(side * r * 0.56, -r * 0.6, side * r * 0.4, -r * 0.26);
    ctx.quadraticCurveTo(side * r * 0.22, -r * 0.44, side * r * 0.05, -r * 0.48);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    if (!hurt) {
      // Golden rune engraving on axe head
      ctx.fillStyle = '#64748b';
      ctx.beginPath();
      ctx.moveTo(side * r * 0.08, -r * 0.7);
      ctx.lineTo(side * r * 0.3, -r * 0.78);
      ctx.lineTo(side * r * 0.3, -r * 0.44);
      ctx.lineTo(side * r * 0.08, -r * 0.52);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = colTrim;
      ctx.lineWidth = Math.max(1.1, r * 0.036);
      ctx.stroke();
    }
  }
  ctx.restore();
  ctx.restore();

  // === 5. Left Muscular Arm with Spiked Bracer & Clenched Fist ===
  ctx.save();
  ctx.translate(r * 0.48, r * 0.24);
  ctx.rotate(-0.14 - armSwing);
  ctx.fillStyle = hurt ? '#ffffff' : '#f0be96';
  ctx.beginPath();
  ctx.roundRect(-r * 0.08, -r * 0.06, r * 0.24, r * 0.28, r * 0.08);
  ctx.fill();
  ctx.fillStyle = colLeather;
  ctx.fillRect(-r * 0.06, r * 0.03, r * 0.22, r * 0.14);
  ctx.fillStyle = '#cbd5e1';
  ctx.beginPath();
  ctx.arc(r * 0.04, r * 0.1, r * 0.03, 0, Math.PI * 2);
  ctx.arc(r * 0.12, r * 0.1, r * 0.03, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = hurt ? '#ffffff' : '#f0be96';
  ctx.beginPath();
  ctx.arc(r * 0.06, r * 0.23, r * 0.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // === 6. Twin Curved Viking Horns + Wild Spiky Hair + Fierce Barbarian Face ===
  // Curved ivory bull horns jutting from both sides
  for (const side of [-1, 1]) {
    ctx.fillStyle = hurt ? '#ffffff' : '#efe4cd';
    ctx.strokeStyle = '#6b5b43';
    ctx.lineWidth = Math.max(1.2, r * 0.04);
    ctx.beginPath();
    ctx.moveTo(side * r * 0.44, -r * 0.56);
    ctx.quadraticCurveTo(side * r * 0.84, -r * 0.62, side * r * 0.76, -r * 1.02);
    ctx.quadraticCurveTo(side * r * 0.62, -r * 0.74, side * r * 0.4, -r * 0.68);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // Wild spiky dark-brown hair
  ctx.fillStyle = hurt ? '#ffffff' : '#523220';
  ctx.strokeStyle = '#29170d';
  ctx.lineWidth = Math.max(1.1, r * 0.036);
  ctx.beginPath();
  ctx.moveTo(-r * 0.52, -r * 0.34);
  ctx.lineTo(-r * 0.68, -r * 0.62);
  ctx.lineTo(-r * 0.46, -r * 0.64);
  ctx.lineTo(-r * 0.56, -r * 0.96);
  ctx.lineTo(-r * 0.24, -r * 0.84);
  ctx.lineTo(-r * 0.08, -r * 1.16);
  ctx.lineTo(r * 0.1, -r * 0.88);
  ctx.lineTo(r * 0.36, -r * 1.04);
  ctx.lineTo(r * 0.34, -r * 0.76);
  ctx.lineTo(r * 0.64, -r * 0.78);
  ctx.lineTo(r * 0.52, -r * 0.34);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Face
  ctx.fillStyle = hurt ? '#ffffff' : '#f5c7a3';
  ctx.strokeStyle = '#7c5338';
  ctx.lineWidth = Math.max(1.1, r * 0.036);
  ctx.beginPath();
  ctx.ellipse(0, -r * 0.26, r * 0.45, r * 0.38, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Studded fur-lined leather Viking headband
  ctx.fillStyle = colLeather;
  ctx.strokeStyle = '#3b2210';
  ctx.lineWidth = Math.max(1.2, r * 0.04);
  ctx.beginPath();
  ctx.roundRect(-r * 0.5, -r * 0.66, r * 1.0, r * 0.16, r * 0.06);
  ctx.fill();
  ctx.stroke();
  if (!hurt) {
    ctx.fillStyle = '#cbd5e1';
    for (const rx of [-r * 0.32, -r * 0.12, r * 0.12, r * 0.32]) {
      ctx.beginPath();
      ctx.arc(rx, -r * 0.58, r * 0.036, 0, Math.PI * 2);
      ctx.fill();
    }

    // Spiky bangs under headband
    ctx.fillStyle = '#523220';
    ctx.beginPath();
    ctx.moveTo(-r * 0.38, -r * 0.5);
    ctx.lineTo(-r * 0.22, -r * 0.36);
    ctx.lineTo(-r * 0.06, -r * 0.49);
    ctx.lineTo(r * 0.06, -r * 0.35);
    ctx.lineTo(r * 0.22, -r * 0.49);
    ctx.lineTo(r * 0.38, -r * 0.5);
    ctx.closePath();
    ctx.fill();

    // Fierce determined eyebrows + intense eyes
    ctx.strokeStyle = '#29170d';
    ctx.lineWidth = Math.max(1.8, r * 0.062);
    ctx.beginPath();
    ctx.moveTo(-r * 0.3, -r * 0.38);
    ctx.lineTo(-r * 0.08, -r * 0.32);
    ctx.moveTo(r * 0.3, -r * 0.38);
    ctx.lineTo(r * 0.08, -r * 0.32);
    ctx.stroke();

    for (const ex of [-r * 0.19, r * 0.19]) {
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.ellipse(ex, -r * 0.24, r * 0.1, r * 0.11, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#29170d';
      ctx.beginPath();
      ctx.arc(ex + r * 0.015, -r * 0.24, r * 0.065, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(ex - r * 0.02, -r * 0.27, r * 0.025, 0, Math.PI * 2);
      ctx.fill();
    }

    // Tribal cheek war-paint stripes
    ctx.strokeStyle = '#7c4a2a';
    ctx.lineWidth = Math.max(1.1, r * 0.036);
    ctx.beginPath();
    ctx.moveTo(-r * 0.37, -r * 0.16);
    ctx.lineTo(-r * 0.24, -r * 0.14);
    ctx.moveTo(r * 0.37, -r * 0.16);
    ctx.lineTo(r * 0.24, -r * 0.14);
    ctx.stroke();

    // Confident toothy barbarian grin!
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#7c4a2a';
    ctx.lineWidth = Math.max(1.1, r * 0.035);
    ctx.beginPath();
    ctx.roundRect(-r * 0.16, -r * 0.12, r * 0.32, r * 0.11, r * 0.05);
    ctx.fill();
    ctx.stroke();
  }

  ctx.restore();
  drawSkinCosmeticAccessory(ctx, x, y + bob, size, opts?.skinId);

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

/**
 * Custom Chibi RPG Winged Knight sprite for 建達叔叔 (Uncle Jianda), faithfully matching uploaded Image 1:
 * - Polished silver steel helmet with raised slotted visor, twin sweeping silver wings & crimson crest plume
 * - Gleaming silver plate armor with gold filigree, lion pauldrons, royal cobalt-blue tabard & crimson cape
 * - Right hand wielding silver broadsword with golden ruby hilt; left arm holding blue-gold phoenix kite shield!
 */
function drawUncleJiandaKnightSprite(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  facingRight: boolean,
  walkPhase: number,
  opts?: { isPartner?: boolean; hurtFlash?: boolean; invincible?: boolean; crying?: boolean; skinId?: SkinId }
) {
  const r = size * 0.55;
  const bob = Math.sin(walkPhase) * size * 0.065;
  const legSwing = Math.sin(walkPhase) * r * 0.16;
  const armSwing = Math.sin(walkPhase) * 0.14;
  const hurt = Boolean(opts?.hurtFlash);
  const skin = opts?.skinId && opts.skinId !== 'classic' ? SKINS[opts.skinId] : null;

  const colArmorLight = hurt ? '#ffffff' : skin ? '#e2e8f0' : '#dbe3ec';
  const colArmorMid = hurt ? '#ffffff' : skin ? skin.primary : '#94a3b8';
  const colArmorDark = hurt ? '#ffffff' : '#475569';
  const colCape = hurt ? '#ffffff' : skin ? skin.secondary : '#b91c1c';
  const colBlue = hurt ? '#ffffff' : skin ? skin.secondary : '#254b8c';
  const colTrim = hurt ? '#ffffff' : skin ? skin.accent : '#eab308';

  drawSkinBackdropAura(ctx, x, y + bob, size, opts?.skinId);

  ctx.save();
  ctx.translate(x, y + bob);

  // Ground shadow
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.ellipse(0, r * 0.84 - bob, r * 0.66, r * 0.22, 0, 0, Math.PI * 2);
  ctx.fill();

  if (opts?.invincible) {
    const hue = (Date.now() / 5) % 360;
    ctx.strokeStyle = `hsl(${hue}, 100%, 62%)`;
    ctx.lineWidth = Math.max(2.5, size * 0.065);
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.2, 0, Math.PI * 2);
    ctx.stroke();
  }

  if (!facingRight) {
    ctx.scale(-1, 1);
  }

  // === 1. Crimson Knight Cape ===
  ctx.fillStyle = colCape;
  ctx.strokeStyle = colTrim;
  ctx.lineWidth = Math.max(1.3, r * 0.042);
  ctx.beginPath();
  ctx.moveTo(-r * 0.42, r * 0.06);
  ctx.lineTo(r * 0.42, r * 0.06);
  ctx.quadraticCurveTo(r * 0.72, r * 0.44, r * 0.66, r * 0.72);
  ctx.lineTo(-r * 0.66, r * 0.72);
  ctx.quadraticCurveTo(-r * 0.72, r * 0.44, -r * 0.42, r * 0.06);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // === 2. Armored Silver Greaves & Sabatons ===
  const drawGreave = (gx: number, gy: number) => {
    ctx.fillStyle = colArmorMid;
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = Math.max(1.1, r * 0.036);
    ctx.beginPath();
    ctx.roundRect(gx - r * 0.14, gy - r * 0.24, r * 0.28, r * 0.36, r * 0.08);
    ctx.fill();
    ctx.stroke();
    if (!hurt) {
      ctx.fillStyle = colArmorLight;
      ctx.beginPath();
      ctx.arc(gx, gy - r * 0.14, r * 0.09, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = colTrim;
      ctx.lineWidth = Math.max(1, r * 0.03);
      ctx.stroke();
    }
  };
  drawGreave(-r * 0.21, r * 0.72 + legSwing * 0.45);
  drawGreave(r * 0.21, r * 0.72 - legSwing * 0.45);

  // === 3. Silver Plate Breastplate + Royal Blue Gold-Trimmed Tabard + Lion Pauldrons ===
  ctx.fillStyle = colArmorMid;
  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = Math.max(1.2, r * 0.04);
  ctx.beginPath();
  ctx.roundRect(-r * 0.38, r * 0.06, r * 0.76, r * 0.48, r * 0.12);
  ctx.fill();
  ctx.stroke();

  if (!hurt) {
    // Gleaming chest plate highlight + gold scroll filigree
    ctx.fillStyle = colArmorLight;
    ctx.beginPath();
    ctx.ellipse(0, r * 0.2, r * 0.28, r * 0.12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = colTrim;
    ctx.lineWidth = Math.max(1.1, r * 0.036);
    ctx.beginPath();
    ctx.moveTo(-r * 0.18, r * 0.22);
    ctx.quadraticCurveTo(0, r * 0.14, r * 0.18, r * 0.22);
    ctx.stroke();

    // Royal blue knight tabard
    ctx.fillStyle = colBlue;
    ctx.beginPath();
    ctx.moveTo(-r * 0.15, r * 0.38);
    ctx.lineTo(r * 0.15, r * 0.38);
    ctx.lineTo(r * 0.17, r * 0.65);
    ctx.lineTo(0, r * 0.74);
    ctx.lineTo(-r * 0.17, r * 0.65);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = colTrim;
    ctx.lineWidth = Math.max(1.1, r * 0.038);
    ctx.stroke();

    // Brown leather waist belt + gold buckle
    ctx.fillStyle = '#78350f';
    ctx.fillRect(-r * 0.4, r * 0.36, r * 0.8, r * 0.095);
    ctx.strokeStyle = colTrim;
    ctx.lineWidth = Math.max(1.3, r * 0.042);
    ctx.strokeRect(-r * 0.08, r * 0.365, r * 0.16, r * 0.085);

    // Twin Silver & Gold Lion Pauldrons
    for (const pxPos of [-r * 0.42, r * 0.42]) {
      ctx.fillStyle = colArmorLight;
      ctx.strokeStyle = colTrim;
      ctx.lineWidth = Math.max(1.3, r * 0.042);
      ctx.beginPath();
      ctx.arc(pxPos, r * 0.15, r * 0.17, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = colTrim;
      ctx.beginPath();
      ctx.arc(pxPos, r * 0.15, r * 0.065, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // === 4. Right Armored Arm Holding Silver Broadsword with Ruby Crossguard ===
  ctx.save();
  ctx.translate(-r * 0.46, r * 0.28);
  ctx.rotate(0.28 + armSwing);
  ctx.fillStyle = colArmorMid;
  ctx.beginPath();
  ctx.roundRect(-r * 0.14, -r * 0.06, r * 0.24, r * 0.24, r * 0.07);
  ctx.fill();
  // Broadsword angled outward
  ctx.save();
  ctx.translate(-r * 0.1, r * 0.14);
  ctx.rotate(2.25);
  // Steel blade
  ctx.fillStyle = hurt ? '#ffffff' : '#e2e8f0';
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = Math.max(1.1, r * 0.034);
  ctx.beginPath();
  ctx.moveTo(-r * 0.065, 0);
  ctx.lineTo(r * 0.065, 0);
  ctx.lineTo(r * 0.05, -r * 0.72);
  ctx.lineTo(0, -r * 0.88);
  ctx.lineTo(-r * 0.05, -r * 0.72);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // Golden crossguard + ruby jewel + hilt
  ctx.fillStyle = colTrim;
  ctx.fillRect(-r * 0.18, -r * 0.04, r * 0.36, r * 0.075);
  ctx.fillStyle = '#1e3a8a';
  ctx.fillRect(-r * 0.045, r * 0.035, r * 0.09, r * 0.18);
  if (!hurt) {
    ctx.fillStyle = '#dc2626';
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.04, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  ctx.restore();

  // === 5. Left Arm Carrying Royal Blue & Gold Phoenix Kite Shield! ===
  ctx.save();
  ctx.translate(r * 0.5, r * 0.32);
  ctx.rotate(-0.14 - armSwing * 0.7);
  ctx.fillStyle = colBlue;
  ctx.strokeStyle = colTrim;
  ctx.lineWidth = Math.max(2, r * 0.068);
  ctx.beginPath();
  ctx.moveTo(0, -r * 0.34);
  ctx.lineTo(r * 0.3, -r * 0.22);
  ctx.quadraticCurveTo(r * 0.28, r * 0.18, 0, r * 0.38);
  ctx.quadraticCurveTo(-r * 0.28, r * 0.18, -r * 0.3, -r * 0.22);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  if (!hurt) {
    // Golden winged phoenix crest + ruby center
    ctx.fillStyle = colTrim;
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.14);
    ctx.lineTo(-r * 0.18, -r * 0.18);
    ctx.lineTo(-r * 0.12, r * 0.06);
    ctx.lineTo(0, r * 0.18);
    ctx.lineTo(r * 0.12, r * 0.06);
    ctx.lineTo(r * 0.18, -r * 0.18);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#dc2626';
    ctx.beginPath();
    ctx.arc(0, -r * 0.02, r * 0.048, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // === 6. Heroic Chibi Face + Silver Winged Knight Helmet + Crimson Plume! ===
  // Crimson horsehair crest plume atop helmet
  ctx.fillStyle = colCape;
  ctx.strokeStyle = '#7f1d1d';
  ctx.lineWidth = Math.max(1.1, r * 0.036);
  ctx.beginPath();
  ctx.moveTo(-r * 0.06, -r * 0.96);
  ctx.quadraticCurveTo(-r * 0.24, -r * 1.38, r * 0.14, -r * 1.44);
  ctx.quadraticCurveTo(r * 0.42, -r * 1.24, r * 0.34, -r * 0.88);
  ctx.quadraticCurveTo(r * 0.14, -r * 0.98, -r * 0.06, -r * 0.96);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Twin sweeping silver helmet wings
  for (const side of [-1, 1]) {
    ctx.fillStyle = colArmorLight;
    ctx.strokeStyle = colArmorDark;
    ctx.lineWidth = Math.max(1.1, r * 0.036);
    ctx.beginPath();
    ctx.moveTo(side * r * 0.46, -r * 0.46);
    ctx.quadraticCurveTo(side * r * 0.78, -r * 0.62, side * r * 0.72, -r * 1.02);
    ctx.quadraticCurveTo(side * r * 0.56, -r * 0.84, side * r * 0.48, -r * 0.66);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // Helmet back shell
  ctx.fillStyle = colArmorMid;
  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = Math.max(1.3, r * 0.042);
  ctx.beginPath();
  ctx.arc(0, -r * 0.38, r * 0.56, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Face inside open helmet
  ctx.fillStyle = hurt ? '#ffffff' : '#fde2c8';
  ctx.beginPath();
  ctx.ellipse(0, -r * 0.25, r * 0.42, r * 0.35, 0, 0, Math.PI * 2);
  ctx.fill();

  if (!hurt) {
    // Spiky brown bangs peeking out
    ctx.fillStyle = '#5c3419';
    ctx.beginPath();
    ctx.moveTo(-r * 0.38, -r * 0.42);
    ctx.lineTo(-r * 0.2, -r * 0.28);
    ctx.lineTo(-r * 0.05, -r * 0.44);
    ctx.lineTo(r * 0.08, -r * 0.3);
    ctx.lineTo(r * 0.24, -r * 0.44);
    ctx.lineTo(r * 0.38, -r * 0.4);
    ctx.lineTo(r * 0.38, -r * 0.52);
    ctx.lineTo(-r * 0.38, -r * 0.52);
    ctx.closePath();
    ctx.fill();

    // Bright heroic brown eyes + warm confident smile
    for (const ex of [-r * 0.18, r * 0.18]) {
      ctx.fillStyle = '#3b1f14';
      ctx.beginPath();
      ctx.ellipse(ex, -r * 0.24, r * 0.09, r * 0.11, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(ex - r * 0.028, -r * 0.28, r * 0.034, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = '#9a5a3a';
    ctx.lineWidth = Math.max(1.2, r * 0.04);
    ctx.beginPath();
    ctx.arc(0, -r * 0.1, r * 0.1, 0.18 * Math.PI, 0.82 * Math.PI);
    ctx.stroke();
  }

  // Raised Slotted Silver Helmet Visor with Gold Rim
  ctx.fillStyle = colArmorLight;
  ctx.strokeStyle = colTrim;
  ctx.lineWidth = Math.max(1.5, r * 0.048);
  ctx.beginPath();
  ctx.moveTo(-r * 0.52, -r * 0.44);
  ctx.quadraticCurveTo(0, -r * 0.62, r * 0.52, -r * 0.44);
  ctx.lineTo(r * 0.48, -r * 0.72);
  ctx.quadraticCurveTo(0, -r * 1.02, -r * 0.48, -r * 0.72);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  if (!hurt) {
    // Slotted visor vents
    ctx.fillStyle = '#1e293b';
    for (const vx of [-r * 0.3, -r * 0.18, -r * 0.07, r * 0.07, r * 0.18, r * 0.3]) {
      ctx.fillRect(vx - r * 0.025, -r * 0.72, r * 0.05, r * 0.15);
    }
  }

  ctx.restore();
  drawSkinCosmeticAccessory(ctx, x, y + bob, size, opts?.skinId);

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

/**
 * Custom Chibi RPG Forest Ranger sprite for 阿蛇叔叔 (Uncle Ashe), faithfully matching uploaded Image 2:
 * - Forest-green ranger hood cap with curved leather brim, striped hawk feather & twin green leaves
 * - Spiky brown hair, bright energetic eyes & cheerful grin + warm golden scarf
 * - Forest-green ranger cloak, leather chest harness, arrow quiver over back shoulder, fur-cuffed boots
 * - Tall curved wooden Recurve Longbow with golden limb inlays & taut bowstring!
 */
function drawUncleAsheRangerSprite(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  facingRight: boolean,
  walkPhase: number,
  opts?: { isPartner?: boolean; hurtFlash?: boolean; invincible?: boolean; crying?: boolean; skinId?: SkinId }
) {
  const r = size * 0.54;
  const bob = Math.sin(walkPhase) * size * 0.068;
  const legSwing = Math.sin(walkPhase) * r * 0.16;
  const armSwing = Math.sin(walkPhase) * 0.13;
  const hurt = Boolean(opts?.hurtFlash);
  const skin = opts?.skinId && opts.skinId !== 'classic' ? SKINS[opts.skinId] : null;

  const colGreen = hurt ? '#ffffff' : skin ? skin.primary : '#4c7c48';
  const colGreenDark = hurt ? '#ffffff' : skin ? skin.secondary : '#2f542d';
  const colTrim = hurt ? '#ffffff' : skin ? skin.accent : '#eab308';
  const colLeather = hurt ? '#ffffff' : '#7c4a26';

  drawSkinBackdropAura(ctx, x, y + bob, size, opts?.skinId);

  ctx.save();
  ctx.translate(x, y + bob);

  // Ground shadow
  ctx.fillStyle = 'rgba(0,0,0,0.34)';
  ctx.beginPath();
  ctx.ellipse(0, r * 0.84 - bob, r * 0.64, r * 0.21, 0, 0, Math.PI * 2);
  ctx.fill();

  if (opts?.invincible) {
    const hue = (Date.now() / 5) % 360;
    ctx.strokeStyle = `hsl(${hue}, 100%, 62%)`;
    ctx.lineWidth = Math.max(2.5, size * 0.065);
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.18, 0, Math.PI * 2);
    ctx.stroke();
  }

  if (!facingRight) {
    ctx.scale(-1, 1);
  }

  // === 1. Arrow Quiver Peeking Over Back Shoulder + Flowing Forest Cloak ===
  if (!hurt) {
    ctx.save();
    ctx.translate(-r * 0.36, -r * 0.05);
    ctx.rotate(-0.52);
    ctx.fillStyle = colLeather;
    ctx.fillRect(-r * 0.1, -r * 0.25, r * 0.2, r * 0.4);
    for (const ax of [-r * 0.06, 0, r * 0.06]) {
      ctx.fillStyle = '#d97706';
      ctx.fillRect(ax - r * 0.015, -r * 0.44, r * 0.03, r * 0.22);
      ctx.fillStyle = ax === 0 ? '#ef4444' : '#f8fafc';
      ctx.fillRect(ax - r * 0.04, -r * 0.48, r * 0.08, r * 0.09);
    }
    ctx.restore();
  }

  ctx.fillStyle = colGreenDark;
  ctx.strokeStyle = '#1b3519';
  ctx.lineWidth = Math.max(1.2, r * 0.04);
  ctx.beginPath();
  ctx.moveTo(-r * 0.4, r * 0.06);
  ctx.lineTo(r * 0.4, r * 0.06);
  ctx.quadraticCurveTo(r * 0.56, r * 0.46, r * 0.54, r * 0.72);
  ctx.lineTo(-r * 0.78, r * 0.68);
  ctx.quadraticCurveTo(-r * 0.82, r * 0.38, -r * 0.4, r * 0.06);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // === 2. Knee-Padded Trousers & Fur-Cuffed Laced Leather Boots ===
  const drawBoot = (bx: number, by: number) => {
    ctx.fillStyle = '#5c4734';
    ctx.fillRect(bx - r * 0.14, by - r * 0.26, r * 0.28, r * 0.18);
    // Fur cuff
    ctx.fillStyle = '#cbb999';
    ctx.beginPath();
    ctx.roundRect(bx - r * 0.16, by - r * 0.13, r * 0.32, r * 0.085, r * 0.04);
    ctx.fill();
    // Laced leather boot
    ctx.fillStyle = colLeather;
    ctx.strokeStyle = '#3b2210';
    ctx.lineWidth = Math.max(1.1, r * 0.036);
    ctx.beginPath();
    ctx.roundRect(bx - r * 0.15, by - r * 0.06, r * 0.3, r * 0.22, r * 0.07);
    ctx.fill();
    ctx.stroke();
  };
  drawBoot(-r * 0.21, r * 0.72 + legSwing * 0.45);
  drawBoot(r * 0.21, r * 0.72 - legSwing * 0.45);

  // === 3. Forest-Green Ranger Tunic + Brown Leather Chest Harness + Golden Scarf ===
  ctx.fillStyle = colGreen;
  ctx.strokeStyle = '#1b3519';
  ctx.lineWidth = Math.max(1.2, r * 0.04);
  ctx.beginPath();
  ctx.roundRect(-r * 0.38, r * 0.06, r * 0.76, r * 0.54, r * 0.12);
  ctx.fill();
  ctx.stroke();

  if (!hurt) {
    // Brown leather vest/harness + diagonal quiver strap
    ctx.fillStyle = colLeather;
    ctx.beginPath();
    ctx.roundRect(-r * 0.34, r * 0.08, r * 0.68, r * 0.3, r * 0.08);
    ctx.fill();
    ctx.strokeStyle = '#3b2210';
    ctx.lineWidth = Math.max(1.5, r * 0.055);
    ctx.beginPath();
    ctx.moveTo(-r * 0.26, r * 0.1);
    ctx.lineTo(r * 0.26, r * 0.4);
    ctx.stroke();

    // Warm Golden Woven Scarf around neck
    ctx.fillStyle = colTrim;
    ctx.strokeStyle = '#a16207';
    ctx.lineWidth = Math.max(1.1, r * 0.036);
    ctx.beginPath();
    ctx.ellipse(0, r * 0.1, r * 0.34, r * 0.11, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Waist belt + pouch
    ctx.fillStyle = '#5c3415';
    ctx.fillRect(-r * 0.4, r * 0.38, r * 0.8, r * 0.09);
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(-r * 0.065, r * 0.39, r * 0.13, r * 0.07);
    ctx.fillStyle = colLeather;
    ctx.beginPath();
    ctx.roundRect(-r * 0.36, r * 0.42, r * 0.2, r * 0.18, r * 0.04);
    ctx.fill();
  }

  // === 4. Right Hand on Hip (Confident Ranger Pose) ===
  ctx.save();
  ctx.translate(-r * 0.45, r * 0.26);
  ctx.rotate(0.2 + armSwing * 0.4);
  ctx.fillStyle = hurt ? '#ffffff' : '#fde2c8';
  ctx.beginPath();
  ctx.roundRect(-r * 0.12, -r * 0.06, r * 0.2, r * 0.24, r * 0.07);
  ctx.fill();
  ctx.fillStyle = colLeather;
  ctx.fillRect(-r * 0.13, r * 0.04, r * 0.22, r * 0.14);
  ctx.restore();

  // === 5. Left Arm Holding Tall Wooden Recurve Longbow! ===
  ctx.save();
  ctx.translate(r * 0.48, r * 0.25);
  ctx.rotate(-0.14 - armSwing * 0.5);
  ctx.fillStyle = hurt ? '#ffffff' : '#fde2c8';
  ctx.beginPath();
  ctx.roundRect(-r * 0.08, -r * 0.07, r * 0.26, r * 0.18, r * 0.06);
  ctx.fill();
  ctx.fillStyle = colLeather;
  ctx.fillRect(0, -r * 0.07, r * 0.15, r * 0.18);

  // Curved Wooden Recurve Longbow + Taut Bowstring
  ctx.save();
  ctx.translate(r * 0.26, r * 0.02);
  // Taut bowstring
  ctx.strokeStyle = 'rgba(241, 245, 249, 0.85)';
  ctx.lineWidth = Math.max(1, r * 0.028);
  ctx.beginPath();
  ctx.moveTo(-r * 0.12, -r * 0.82);
  ctx.lineTo(-r * 0.12, r * 0.72);
  ctx.stroke();

  // Curved bow stave
  ctx.strokeStyle = hurt ? '#ffffff' : '#8c582b';
  ctx.lineWidth = Math.max(2.6, r * 0.095);
  ctx.beginPath();
  ctx.moveTo(-r * 0.12, -r * 0.82);
  ctx.quadraticCurveTo(r * 0.22, -r * 0.42, r * 0.08, -r * 0.04);
  ctx.quadraticCurveTo(r * 0.22, r * 0.36, -r * 0.12, r * 0.72);
  ctx.stroke();

  // Gold bow limb accents
  if (!hurt) {
    ctx.strokeStyle = colTrim;
    ctx.lineWidth = Math.max(1.2, r * 0.04);
    ctx.beginPath();
    ctx.moveTo(r * 0.12, -r * 0.24);
    ctx.lineTo(r * 0.08, -r * 0.04);
    ctx.lineTo(r * 0.12, r * 0.16);
    ctx.stroke();
  }
  ctx.restore();
  ctx.restore();

  // === 6. Forest-Green Ranger Hood + Spiky Hair + Hawk Feather & Twin Leaves ===
  // Hood backdrop
  ctx.fillStyle = colGreen;
  ctx.strokeStyle = colGreenDark;
  ctx.lineWidth = Math.max(1.4, r * 0.046);
  ctx.beginPath();
  ctx.ellipse(0, -r * 0.34, r * 0.62, r * 0.56, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Spiky brown hair peeking out
  ctx.fillStyle = hurt ? '#ffffff' : '#52311d';
  ctx.beginPath();
  ctx.moveTo(-r * 0.48, -r * 0.36);
  ctx.lineTo(-r * 0.66, -r * 0.52);
  ctx.lineTo(-r * 0.48, -r * 0.64);
  ctx.lineTo(-r * 0.58, -r * 0.86);
  ctx.lineTo(-r * 0.2, -r * 0.76);
  ctx.lineTo(r * 0.46, -r * 0.62);
  ctx.lineTo(r * 0.48, -r * 0.34);
  ctx.closePath();
  ctx.fill();

  // Face
  ctx.fillStyle = hurt ? '#ffffff' : '#fde2c8';
  ctx.strokeStyle = '#7c5338';
  ctx.lineWidth = Math.max(1.1, r * 0.036);
  ctx.beginPath();
  ctx.ellipse(0, -r * 0.26, r * 0.44, r * 0.38, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  if (!hurt) {
    // Spiky bangs
    ctx.fillStyle = '#52311d';
    ctx.beginPath();
    ctx.moveTo(-r * 0.42, -r * 0.46);
    ctx.lineTo(-r * 0.24, -r * 0.32);
    ctx.lineTo(-r * 0.08, -r * 0.52);
    ctx.lineTo(r * 0.08, -r * 0.32);
    ctx.lineTo(r * 0.26, -r * 0.5);
    ctx.lineTo(r * 0.42, -r * 0.44);
    ctx.lineTo(r * 0.42, -r * 0.62);
    ctx.lineTo(-r * 0.42, -r * 0.62);
    ctx.closePath();
    ctx.fill();

    // Bright energetic brown eyes + rosy cheeks + wide happy grin
    for (const ex of [-r * 0.18, r * 0.18]) {
      ctx.fillStyle = '#3b1f14';
      ctx.beginPath();
      ctx.ellipse(ex, -r * 0.23, r * 0.095, r * 0.115, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(ex - r * 0.03, -r * 0.27, r * 0.036, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = 'rgba(244, 114, 182, 0.34)';
    ctx.beginPath();
    ctx.ellipse(-r * 0.28, -r * 0.12, r * 0.075, r * 0.042, 0, 0, Math.PI * 2);
    ctx.ellipse(r * 0.28, -r * 0.12, r * 0.075, r * 0.042, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#dc2626';
    ctx.beginPath();
    ctx.arc(0, -r * 0.1, r * 0.115, 0.08 * Math.PI, 0.92 * Math.PI);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(-r * 0.09, -r * 0.095, r * 0.18, r * 0.035);
  }

  // Ranger Hood Crown + Curved Brown Leather Hat Brim + Striped Hawk Feather & Leaves
  ctx.fillStyle = colGreen;
  ctx.strokeStyle = colGreenDark;
  ctx.lineWidth = Math.max(1.3, r * 0.042);
  ctx.beginPath();
  ctx.moveTo(-r * 0.5, -r * 0.64);
  ctx.quadraticCurveTo(0, -r * 1.18, r * 0.5, -r * 0.64);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Curved leather brim
  ctx.fillStyle = colLeather;
  ctx.strokeStyle = '#3b2210';
  ctx.lineWidth = Math.max(1.3, r * 0.042);
  ctx.beginPath();
  ctx.moveTo(-r * 0.52, -r * 0.62);
  ctx.quadraticCurveTo(0, -r * 0.84, r * 0.54, -r * 0.54);
  ctx.lineTo(r * 0.48, -r * 0.44);
  ctx.quadraticCurveTo(0, -r * 0.72, -r * 0.48, -r * 0.54);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  if (!hurt) {
    // Striped brown-and-white hawk feather + twin fresh green leaves!
    ctx.fillStyle = '#f8fafc';
    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = Math.max(1, r * 0.032);
    ctx.beginPath();
    ctx.moveTo(r * 0.34, -r * 0.68);
    ctx.quadraticCurveTo(r * 0.46, -r * 1.16, r * 0.66, -r * 1.24);
    ctx.quadraticCurveTo(r * 0.62, -r * 0.96, r * 0.42, -r * 0.66);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Brown feather tip stripe
    ctx.fillStyle = '#92400e';
    ctx.beginPath();
    ctx.moveTo(r * 0.5, -r * 1.06);
    ctx.lineTo(r * 0.66, -r * 1.24);
    ctx.lineTo(r * 0.61, -r * 1.02);
    ctx.closePath();
    ctx.fill();
    // Twin fresh green leaves
    ctx.fillStyle = '#84cc16';
    ctx.beginPath();
    ctx.ellipse(r * 0.56, -r * 0.82, r * 0.11, r * 0.055, -0.5, 0, Math.PI * 2);
    ctx.ellipse(r * 0.58, -r * 0.72, r * 0.09, r * 0.045, 0.3, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
  drawSkinCosmeticAccessory(ctx, x, y + bob, size, opts?.skinId);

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

/**
 * Custom Chibi RPG Starlight Wizard sprite for 阿麟叔叔 (Uncle Alin), faithfully matching uploaded Image 3:
 * - Tall bent indigo-blue Wizard Hat speckled with gold stars & crescent moon, wide gold-trimmed brim & dangling star charm
 * - Indigo-purple rune-trimmed wizard robe, crimson shoulder capelet, belt grimoire spellbook, cyan & magenta potions, curled wizard boots
 * - Golden Winged Crystal Staff with shimmering iridescent pearl orb + swirling cyan-gold arcane stardust!
 */
function drawUncleAlinWizardSprite(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  facingRight: boolean,
  walkPhase: number,
  opts?: { isPartner?: boolean; hurtFlash?: boolean; invincible?: boolean; crying?: boolean; skinId?: SkinId }
) {
  const r = size * 0.54;
  const bob = Math.sin(walkPhase) * size * 0.065;
  const legSwing = Math.sin(walkPhase) * r * 0.15;
  const armSwing = Math.sin(walkPhase) * 0.12;
  const hurt = Boolean(opts?.hurtFlash);
  const skin = opts?.skinId && opts.skinId !== 'classic' ? SKINS[opts.skinId] : null;

  const colIndigo = hurt ? '#ffffff' : skin ? skin.primary : '#464b91';
  const colIndigoDark = hurt ? '#ffffff' : skin ? skin.secondary : '#2d3166';
  const colCape = hurt ? '#ffffff' : skin ? skin.secondary : '#b91c1c';
  const colTrim = hurt ? '#ffffff' : skin ? skin.accent : '#facc15';

  drawSkinBackdropAura(ctx, x, y + bob, size, opts?.skinId);

  ctx.save();
  ctx.translate(x, y + bob);

  // Ground shadow
  ctx.fillStyle = 'rgba(0,0,0,0.34)';
  ctx.beginPath();
  ctx.ellipse(0, r * 0.84 - bob, r * 0.65, r * 0.21, 0, 0, Math.PI * 2);
  ctx.fill();

  if (opts?.invincible) {
    const hue = (Date.now() / 5) % 360;
    ctx.strokeStyle = `hsl(${hue}, 100%, 62%)`;
    ctx.lineWidth = Math.max(2.5, size * 0.065);
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.18, 0, Math.PI * 2);
    ctx.stroke();
  }

  if (!facingRight) {
    ctx.scale(-1, 1);
  }

  // === 1. Crimson-Lined Flowing Wizard Cape ===
  ctx.fillStyle = colCape;
  ctx.strokeStyle = colTrim;
  ctx.lineWidth = Math.max(1.3, r * 0.042);
  ctx.beginPath();
  ctx.moveTo(-r * 0.42, r * 0.06);
  ctx.lineTo(r * 0.42, r * 0.06);
  ctx.quadraticCurveTo(r * 0.72, r * 0.42, r * 0.66, r * 0.7);
  ctx.lineTo(-r * 0.66, r * 0.7);
  ctx.quadraticCurveTo(-r * 0.72, r * 0.42, -r * 0.42, r * 0.06);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // === 2. Charcoal Trousers & Curled-Toe Pointed Wizard Boots ===
  const drawWizardBoot = (bx: number, by: number, dir: number) => {
    ctx.fillStyle = '#3f3b4a';
    ctx.fillRect(bx - r * 0.13, by - r * 0.26, r * 0.26, r * 0.18);
    ctx.fillStyle = '#262336';
    ctx.strokeStyle = colTrim;
    ctx.lineWidth = Math.max(1.1, r * 0.036);
    ctx.beginPath();
    ctx.moveTo(bx - dir * r * 0.14, by - r * 0.08);
    ctx.lineTo(bx + dir * r * 0.14, by - r * 0.08);
    ctx.lineTo(bx + dir * r * 0.22, by + r * 0.12);
    ctx.lineTo(bx - dir * r * 0.14, by + r * 0.14);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  };
  drawWizardBoot(-r * 0.2, r * 0.72 + legSwing * 0.45, -1);
  drawWizardBoot(r * 0.2, r * 0.72 - legSwing * 0.45, 1);

  // === 3. Indigo Starlight Wizard Robe + Crimson Capelet + Belt Spellbook & Potions ===
  ctx.fillStyle = colIndigo;
  ctx.strokeStyle = colTrim;
  ctx.lineWidth = Math.max(1.2, r * 0.04);
  ctx.beginPath();
  ctx.moveTo(-r * 0.36, r * 0.06);
  ctx.lineTo(r * 0.36, r * 0.06);
  ctx.lineTo(r * 0.48, r * 0.64);
  ctx.lineTo(0, r * 0.56);
  ctx.lineTo(-r * 0.48, r * 0.64);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  if (!hurt) {
    // Center purple-gold robe clasps
    ctx.strokeStyle = colTrim;
    ctx.lineWidth = Math.max(1.2, r * 0.04);
    ctx.beginPath();
    ctx.moveTo(-r * 0.07, r * 0.12);
    ctx.lineTo(-r * 0.07, r * 0.38);
    ctx.moveTo(r * 0.07, r * 0.12);
    ctx.lineTo(r * 0.07, r * 0.38);
    ctx.stroke();

    // Crimson shoulder capelet with jewel clasps
    ctx.fillStyle = colCape;
    ctx.beginPath();
    ctx.ellipse(0, r * 0.09, r * 0.44, r * 0.11, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = colTrim;
    ctx.lineWidth = Math.max(1.1, r * 0.036);
    ctx.stroke();
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(-r * 0.19, r * 0.06, r * 0.07, r * 0.07);
    ctx.fillStyle = '#f472b6';
    ctx.fillRect(r * 0.12, r * 0.06, r * 0.07, r * 0.07);

    // Woven brown belt + Spellbook Grimoire + Glowing Blue & Pink Mana Potions!
    ctx.fillStyle = '#78350f';
    ctx.fillRect(-r * 0.41, r * 0.35, r * 0.82, r * 0.095);
    ctx.strokeStyle = colTrim;
    ctx.lineWidth = Math.max(1.2, r * 0.04);
    ctx.strokeRect(-r * 0.08, r * 0.355, r * 0.16, r * 0.085);

    // Chained Grimoire Spellbook (left hip)
    ctx.fillStyle = '#925829';
    ctx.strokeStyle = colTrim;
    ctx.lineWidth = Math.max(1, r * 0.032);
    ctx.beginPath();
    ctx.roundRect(-r * 0.44, r * 0.4, r * 0.22, r * 0.23, r * 0.04);
    ctx.fill();
    ctx.stroke();

    // Glowing Cyan & Magenta Mana Potions (right hip)
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath();
    ctx.arc(r * 0.26, r * 0.51, r * 0.085, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ec4899';
    ctx.beginPath();
    ctx.arc(r * 0.38, r * 0.49, r * 0.072, 0, Math.PI * 2);
    ctx.fill();
  }

  // === 4. Right Arm Holding Golden Winged Pearl-Orb Staff! ===
  ctx.save();
  ctx.translate(-r * 0.48, r * 0.24);
  ctx.rotate(0.12 + armSwing);
  ctx.fillStyle = colIndigo;
  ctx.strokeStyle = colTrim;
  ctx.lineWidth = Math.max(1.3, r * 0.045);
  ctx.beginPath();
  ctx.roundRect(-r * 0.18, -r * 0.08, r * 0.28, r * 0.26, r * 0.08);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#fde2c8';
  ctx.beginPath();
  ctx.arc(-r * 0.16, r * 0.11, r * 0.09, 0, Math.PI * 2);
  ctx.fill();

  // Golden Winged Crystal Staff
  ctx.save();
  ctx.translate(-r * 0.2, r * 0.1);
  ctx.rotate(-0.14);
  ctx.fillStyle = '#78350f';
  ctx.fillRect(-r * 0.038, -r * 0.72, r * 0.076, r * 1.44);
  // Twin golden wings at staff head
  ctx.fillStyle = colTrim;
  ctx.strokeStyle = '#a16207';
  ctx.lineWidth = Math.max(1, r * 0.032);
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.68);
    ctx.quadraticCurveTo(side * r * 0.26, -r * 0.74, side * r * 0.3, -r * 0.94);
    ctx.quadraticCurveTo(side * r * 0.14, -r * 0.86, 0, -r * 0.74);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  // Shimmering iridescent pearl/rainbow crystal orb
  const pearlGrad = ctx.createRadialGradient(-r * 0.05, -r * 0.9, r * 0.02, 0, -r * 0.86, r * 0.21);
  pearlGrad.addColorStop(0, '#ffffff');
  pearlGrad.addColorStop(0.45, '#e0f2fe');
  pearlGrad.addColorStop(0.78, '#c084fc');
  pearlGrad.addColorStop(1, 'rgba(56, 189, 248, 0.25)');
  ctx.fillStyle = pearlGrad;
  ctx.beginPath();
  ctx.arc(0, -r * 0.86, r * 0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.restore();

  // === 5. Left Arm Conjuring Swirling Cyan-Gold Arcane Stardust! ===
  ctx.save();
  ctx.translate(r * 0.46, r * 0.24);
  ctx.rotate(-0.2 - armSwing);
  ctx.fillStyle = colIndigo;
  ctx.strokeStyle = colTrim;
  ctx.lineWidth = Math.max(1.3, r * 0.045);
  ctx.beginPath();
  ctx.roundRect(-r * 0.08, -r * 0.08, r * 0.28, r * 0.26, r * 0.08);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#fde2c8';
  ctx.beginPath();
  ctx.arc(r * 0.2, r * 0.08, r * 0.095, 0, Math.PI * 2);
  ctx.fill();

  if (!hurt) {
    const t = Date.now() * 0.006;
    ctx.strokeStyle = 'rgba(125, 211, 252, 0.75)';
    ctx.lineWidth = Math.max(1.4, r * 0.045);
    ctx.beginPath();
    ctx.arc(r * 0.24, -r * 0.08, r * 0.22, t % (Math.PI * 2), (t % (Math.PI * 2)) + Math.PI * 1.2);
    ctx.stroke();
    ctx.fillStyle = '#e0f2fe';
    ctx.beginPath();
    ctx.arc(r * 0.24, -r * 0.08, r * 0.085, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // === 6. Messy Dark Hair + Joyful Chibi Face ===
  ctx.fillStyle = hurt ? '#ffffff' : '#2c2019';
  ctx.beginPath();
  ctx.ellipse(0, -r * 0.34, r * 0.54, r * 0.42, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = hurt ? '#ffffff' : '#fde2c8';
  ctx.strokeStyle = '#7c5338';
  ctx.lineWidth = Math.max(1.1, r * 0.036);
  ctx.beginPath();
  ctx.ellipse(0, -r * 0.25, r * 0.44, r * 0.37, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  if (!hurt) {
    ctx.fillStyle = '#2c2019';
    ctx.beginPath();
    ctx.moveTo(-r * 0.44, -r * 0.42);
    ctx.lineTo(-r * 0.26, -r * 0.3);
    ctx.lineTo(-r * 0.1, -r * 0.48);
    ctx.lineTo(r * 0.06, -r * 0.3);
    ctx.lineTo(r * 0.24, -r * 0.48);
    ctx.lineTo(r * 0.44, -r * 0.4);
    ctx.lineTo(r * 0.44, -r * 0.56);
    ctx.lineTo(-r * 0.44, -r * 0.56);
    ctx.closePath();
    ctx.fill();

    for (const ex of [-r * 0.18, r * 0.18]) {
      ctx.fillStyle = '#3b1f14';
      ctx.beginPath();
      ctx.ellipse(ex, -r * 0.23, r * 0.095, r * 0.115, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(ex - r * 0.03, -r * 0.27, r * 0.036, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = 'rgba(244, 114, 182, 0.36)';
    ctx.beginPath();
    ctx.ellipse(-r * 0.28, -r * 0.12, r * 0.075, r * 0.042, 0, 0, Math.PI * 2);
    ctx.ellipse(r * 0.28, -r * 0.12, r * 0.075, r * 0.042, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#dc2626';
    ctx.beginPath();
    ctx.arc(0, -r * 0.1, r * 0.12, 0.08 * Math.PI, 0.92 * Math.PI);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#fda4af';
    ctx.beginPath();
    ctx.ellipse(0, -r * 0.035, r * 0.065, r * 0.03, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // === 7. Iconic Wide-Brimmed Bent Starlight Wizard Hat + Dangling Gold Star Charm! ===
  // Wide curved hat brim
  ctx.fillStyle = colIndigo;
  ctx.strokeStyle = colTrim;
  ctx.lineWidth = Math.max(1.5, r * 0.048);
  ctx.beginPath();
  ctx.ellipse(0, -r * 0.54, r * 0.92, r * 0.24, 0.02, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Tall bent wizard cone
  ctx.fillStyle = colIndigo;
  ctx.strokeStyle = colIndigoDark;
  ctx.lineWidth = Math.max(1.3, r * 0.042);
  ctx.beginPath();
  ctx.moveTo(-r * 0.48, -r * 0.58);
  ctx.quadraticCurveTo(-r * 0.22, -r * 1.18, r * 0.18, -r * 1.38);
  ctx.quadraticCurveTo(r * 0.44, -r * 1.24, r * 0.56, -r * 0.96);
  ctx.lineTo(r * 0.46, -r * 0.58);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  if (!hurt) {
    // Brown hatband + golden diamond emblem
    ctx.fillStyle = '#78350f';
    ctx.beginPath();
    ctx.roundRect(-r * 0.48, -r * 0.72, r * 0.96, r * 0.14, r * 0.05);
    ctx.fill();
    ctx.fillStyle = colTrim;
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.84);
    ctx.lineTo(r * 0.13, -r * 0.66);
    ctx.lineTo(0, -r * 0.56);
    ctx.lineTo(-r * 0.13, -r * 0.66);
    ctx.closePath();
    ctx.fill();

    // Golden stars & crescent moon on hat
    ctx.fillStyle = colTrim;
    ctx.beginPath();
    ctx.arc(-r * 0.16, -r * 0.94, r * 0.055, 0, Math.PI * 2);
    ctx.arc(r * 0.08, -r * 1.12, r * 0.048, 0, Math.PI * 2);
    ctx.fill();
    // Crescent moon
    ctx.beginPath();
    ctx.arc(r * 0.26, -r * 0.88, r * 0.075, 0.3, Math.PI * 1.6);
    ctx.fill();

    // Dangling golden star charm off the drooping hat tip!
    ctx.fillStyle = colTrim;
    ctx.strokeStyle = '#a16207';
    ctx.lineWidth = Math.max(0.9, r * 0.028);
    ctx.beginPath();
    const sx = r * 0.6;
    const sy = -r * 0.86;
    for (let i = 0; i < 10; i++) {
      const ang = (i * Math.PI) / 5 - Math.PI / 2;
      const rad = i % 2 === 0 ? r * 0.12 : r * 0.052;
      const px2 = sx + Math.cos(ang) * rad;
      const py2 = sy + Math.sin(ang) * rad;
      if (i === 0) ctx.moveTo(px2, py2);
      else ctx.lineTo(px2, py2);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  ctx.restore();
  drawSkinCosmeticAccessory(ctx, x, y + bob, size, opts?.skinId);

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

export function drawCharacterSprite(
  ctx: CanvasRenderingContext2D,
  charId: CharacterId,
  x: number,
  y: number,
  size: number,
  facingRight: boolean,
  walkPhase: number,
  opts?: { isPartner?: boolean; hurtFlash?: boolean; invincible?: boolean; crying?: boolean; skinId?: SkinId }
) {
  switch (charId) {
    case 'lin_salmon':
      drawLinSalmonHeroSprite(ctx, x, y, size, facingRight, walkPhase, opts);
      return;
    case 'lin_enyu':
      drawLinEnyuHeroSprite(ctx, x, y, size, facingRight, walkPhase, opts);
      return;
    case 'lin_dad':
      drawLinDadMageSprite(ctx, x, y, size, facingRight, walkPhase, opts);
      return;
    case 'lin_mom':
      drawLinMomClericSprite(ctx, x, y, size, facingRight, walkPhase, opts);
      return;
    case 'uncle_rourou':
      drawUncleRourouBardSprite(ctx, x, y, size, facingRight, walkPhase, opts);
      return;
    case 'uncle_lanzai':
      drawUncleLanzaiBarbarianSprite(ctx, x, y, size, facingRight, walkPhase, opts);
      return;
    case 'uncle_jianda':
      drawUncleJiandaKnightSprite(ctx, x, y, size, facingRight, walkPhase, opts);
      return;
    case 'uncle_ashe':
      drawUncleAsheRangerSprite(ctx, x, y, size, facingRight, walkPhase, opts);
      return;
    case 'uncle_alin':
      drawUncleAlinWizardSprite(ctx, x, y, size, facingRight, walkPhase, opts);
      return;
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
  | 'sakura_tree'
  | 'autumn_tree'
  | 'snow_pine'
  | 'ice_pillar'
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
  ctx.fillStyle = 'rgba(0,0,0,0.34)';
  ctx.fillRect(x + 5, y + 7, w, h);

  switch (kind) {
    case 'oak_tree':
      px(ctx, x, y, w, h, '#143312');
      px(ctx, x + 3, y + 3, w - 6, h - 6, '#2d6a27');
      px(ctx, x + 8, y + 8, w - 16, h - 16, '#3f8f34');
      px(ctx, x + 12, y + 10, 10, 10, '#58b347');
      px(ctx, x + w * 0.36, y + h - 6, w * 0.28, 8, '#6b4226');
      break;
    case 'sakura_tree':
      // Spring pink cherry blossom tree!
      px(ctx, x, y, w, h, '#831843');
      px(ctx, x + 3, y + 3, w - 6, h - 6, '#f472b6');
      px(ctx, x + 8, y + 8, w - 16, h - 16, '#f9a8d4');
      px(ctx, x + 10, y + 10, 10, 10, '#fce7f3');
      px(ctx, x + w - 22, y + h - 22, 10, 10, '#ec4899');
      px(ctx, x + w * 0.36, y + h - 6, w * 0.28, 8, '#5c3a21');
      break;
    case 'autumn_tree':
      // Autumn maple crimson & golden canopy!
      px(ctx, x, y, w, h, '#7c2d12');
      px(ctx, x + 3, y + 3, w - 6, h - 6, '#ea580c');
      px(ctx, x + 8, y + 8, w - 16, h - 16, '#f59e0b');
      px(ctx, x + 10, y + 12, 12, 10, '#dc2626');
      px(ctx, x + w - 22, y + 12, 10, 10, '#fde047');
      px(ctx, x + w * 0.36, y + h - 6, w * 0.28, 8, '#451a03');
      break;
    case 'snow_pine':
      // Winter snow-capped pine tree!
      px(ctx, x, y, w, h, '#0f2922');
      px(ctx, x + 3, y + 3, w - 6, h - 6, '#1e4d3b');
      px(ctx, x + 6, y + 6, w - 12, h * 0.52, '#e2e8f0');
      px(ctx, x + 10, y + 10, w - 20, h * 0.32, '#ffffff');
      px(ctx, x + w * 0.36, y + h - 6, w * 0.28, 8, '#4a2e1b');
      break;
    case 'ice_pillar':
      // Winter translucent glacier crystal block!
      px(ctx, x, y, w, h, '#0369a1');
      px(ctx, x + 3, y + 3, w - 6, h - 6, '#38bdf8');
      px(ctx, x + 7, y + 7, w - 14, h - 14, '#7dd3fc');
      px(ctx, x + 10, y + 10, w * 0.35, h * 0.35, '#e0f2fe');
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

// Hand-drawn Fantasy RPG Armory weapon icon renderer (ink outlines, 2-tone beveled steel, ornate gold wings & gem inlays!)
export function drawWeaponIcon(
  ctx: CanvasRenderingContext2D,
  weaponId: WeaponId,
  x: number,
  y: number,
  size: number
) {
  const def = WEAPONS[weaponId];
  if (!def) return;
  const r = size * 0.46;
  const ink = '#2c1c12';
  const steelHi = '#f1f5f9';
  const steelMid = '#b8c6d8';
  const steelLo = '#7a8ba3';
  const goldHi = '#fef08a';
  const goldMid = '#e5a93c';
  const goldLo = '#9a6318';
  const wood = '#8c5830';
  const leather = '#5b3419';
  const lw = Math.max(1.3, size * 0.052);

  const drawGem = (gx: number, gy: number, gr: number, col = def.color, hi = def.accentColor) => {
    ctx.fillStyle = col;
    ctx.strokeStyle = ink;
    ctx.lineWidth = Math.max(1, lw * 0.72);
    ctx.beginPath();
    ctx.arc(gx, gy, gr, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = hi;
    ctx.beginPath();
    ctx.arc(gx - gr * 0.28, gy - gr * 0.28, gr * 0.36, 0, Math.PI * 2);
    ctx.fill();
  };

  ctx.save();
  ctx.translate(x, y);

  // Subtle warm parchment/aura halo behind super weapons (no harsh flash)
  if (def.isSuper) {
    const grad = ctx.createRadialGradient(0, 0, r * 0.12, 0, 0, r * 1.15);
    grad.addColorStop(0, 'rgba(254, 240, 138, 0.48)');
    grad.addColorStop(0.6, 'rgba(229, 169, 60, 0.22)');
    grad.addColorStop(1, 'rgba(229, 169, 60, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.1, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.strokeStyle = ink;
  ctx.lineWidth = lw;

  switch (def.iconShape) {
    case 'sword': {
      // 「劍」 Winged Golden Crossguard RPG Sword with beveled steel blade & ruby/elemental gem
      ctx.rotate(-Math.PI / 4);
      // Two-tone beveled blade (left light steel, right shaded steel)
      ctx.fillStyle = steelHi;
      ctx.beginPath();
      ctx.moveTo(0, -r * 1.06);
      ctx.lineTo(-r * 0.22, -r * 0.62);
      ctx.lineTo(-r * 0.19, r * 0.28);
      ctx.lineTo(0, r * 0.28);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = steelMid;
      ctx.beginPath();
      ctx.moveTo(0, -r * 1.06);
      ctx.lineTo(r * 0.22, -r * 0.62);
      ctx.lineTo(r * 0.19, r * 0.28);
      ctx.lineTo(0, r * 0.28);
      ctx.closePath();
      ctx.fill();
      // Outline blade + elemental fuller ridge
      ctx.beginPath();
      ctx.moveTo(0, -r * 1.06);
      ctx.lineTo(r * 0.22, -r * 0.62);
      ctx.lineTo(r * 0.19, r * 0.28);
      ctx.lineTo(-r * 0.19, r * 0.28);
      ctx.lineTo(-r * 0.22, -r * 0.62);
      ctx.closePath();
      ctx.stroke();
      ctx.strokeStyle = def.color;
      ctx.lineWidth = Math.max(1.2, lw * 0.8);
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.78);
      ctx.lineTo(0, r * 0.18);
      ctx.stroke();
      ctx.strokeStyle = ink;
      ctx.lineWidth = lw;

      // Golden Winged Crossguard
      ctx.fillStyle = goldMid;
      ctx.beginPath();
      ctx.moveTo(-r * 0.56, r * 0.18);
      ctx.quadraticCurveTo(-r * 0.32, r * 0.24, 0, r * 0.22);
      ctx.quadraticCurveTo(r * 0.32, r * 0.24, r * 0.56, r * 0.18);
      ctx.lineTo(r * 0.44, r * 0.42);
      ctx.lineTo(-r * 0.44, r * 0.42);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Leather-wrapped grip
      ctx.fillStyle = leather;
      ctx.fillRect(-r * 0.11, r * 0.42, r * 0.22, r * 0.42);
      ctx.strokeRect(-r * 0.11, r * 0.42, r * 0.22, r * 0.42);
      // Golden pommel + guard gem
      ctx.fillStyle = goldHi;
      ctx.beginPath();
      ctx.arc(0, r * 0.9, r * 0.16, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      drawGem(0, r * 0.31, r * 0.14);
      break;
    }

    case 'axe': {
      // 「鉞」 Ornate Double-Bladed Gold-Filigree Battleaxe on leather-wrapped wooden haft
      ctx.rotate(-Math.PI / 5);
      // Wooden haft + leather grip bands
      ctx.fillStyle = wood;
      ctx.beginPath();
      ctx.roundRect(-r * 0.11, -r * 0.92, r * 0.22, r * 1.88, r * 0.08);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = leather;
      ctx.fillRect(-r * 0.11, r * 0.32, r * 0.22, r * 0.46);
      ctx.strokeRect(-r * 0.11, r * 0.32, r * 0.22, r * 0.46);
      // Top spear finial & bottom gold pommel
      ctx.fillStyle = goldMid;
      ctx.beginPath();
      ctx.moveTo(0, -r * 1.08);
      ctx.lineTo(r * 0.15, -r * 0.78);
      ctx.lineTo(-r * 0.15, -r * 0.78);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, r * 0.92, r * 0.15, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Twin ornate engraved crescent blades
      for (const side of [-1, 1]) {
        ctx.fillStyle = steelMid;
        ctx.beginPath();
        ctx.moveTo(side * r * 0.11, -r * 0.56);
        ctx.quadraticCurveTo(side * r * 0.72, -r * 0.9, side * r * 0.92, -r * 0.48);
        ctx.quadraticCurveTo(side * r * 0.98, -r * 0.2, side * r * 0.84, r * 0.08);
        ctx.quadraticCurveTo(side * r * 0.54, -r * 0.12, side * r * 0.11, -r * 0.14);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Bright razor bevel + gold filigree trim
        ctx.strokeStyle = steelHi;
        ctx.lineWidth = Math.max(1.2, lw * 0.85);
        ctx.beginPath();
        ctx.moveTo(side * r * 0.82, -r * 0.62);
        ctx.quadraticCurveTo(side * r * 0.92, -r * 0.26, side * r * 0.78, 0);
        ctx.stroke();
        ctx.strokeStyle = goldMid;
        ctx.lineWidth = Math.max(1, lw * 0.75);
        ctx.beginPath();
        ctx.moveTo(side * r * 0.22, -r * 0.44);
        ctx.quadraticCurveTo(side * r * 0.56, -r * 0.52, side * r * 0.54, -r * 0.22);
        ctx.stroke();
        ctx.strokeStyle = ink;
        ctx.lineWidth = lw;
      }
      drawGem(0, -r * 0.35, r * 0.15);
      break;
    }

    case 'dagger': {
      // 「匕首」 Jeweled Curved RPG Dagger with ornate gold S-guard & leather grip
      ctx.rotate(-Math.PI / 4);
      // Curved leaf steel blade
      ctx.fillStyle = steelHi;
      ctx.beginPath();
      ctx.moveTo(0, -r * 1.0);
      ctx.quadraticCurveTo(r * 0.36, -r * 0.42, r * 0.22, r * 0.22);
      ctx.lineTo(-r * 0.2, r * 0.22);
      ctx.quadraticCurveTo(-r * 0.32, -r * 0.35, 0, -r * 1.0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Shaded right half + elemental glint
      ctx.fillStyle = steelMid;
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.92);
      ctx.quadraticCurveTo(r * 0.3, -r * 0.42, r * 0.18, r * 0.18);
      ctx.lineTo(0, r * 0.18);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = def.color;
      ctx.lineWidth = Math.max(1, lw * 0.75);
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.72);
      ctx.lineTo(0, r * 0.12);
      ctx.stroke();
      ctx.strokeStyle = ink;
      ctx.lineWidth = lw;

      // Golden S-guard
      ctx.fillStyle = goldMid;
      ctx.beginPath();
      ctx.roundRect(-r * 0.44, r * 0.18, r * 0.88, r * 0.18, r * 0.09);
      ctx.fill();
      ctx.stroke();
      // Wood/leather grip + jeweled pommel
      ctx.fillStyle = wood;
      ctx.fillRect(-r * 0.12, r * 0.36, r * 0.24, r * 0.42);
      ctx.strokeRect(-r * 0.12, r * 0.36, r * 0.24, r * 0.42);
      drawGem(0, r * 0.84, r * 0.17);
      break;
    }

    case 'whip': {
      // 「鞭」 Coiled Braided Leather Bullwhip with golden studs & handle rings
      // Coiled leather loops
      ctx.strokeStyle = ink;
      ctx.lineWidth = Math.max(4.8, size * 0.18);
      ctx.beginPath();
      ctx.arc(r * 0.15, -r * 0.08, r * 0.56, -Math.PI * 0.9, Math.PI * 0.72);
      ctx.stroke();
      ctx.strokeStyle = wood;
      ctx.lineWidth = Math.max(3, size * 0.11);
      ctx.stroke();

      ctx.strokeStyle = ink;
      ctx.lineWidth = Math.max(4.2, size * 0.15);
      ctx.beginPath();
      ctx.arc(r * 0.18, -r * 0.06, r * 0.32, -Math.PI * 0.6, Math.PI * 0.95);
      ctx.stroke();
      ctx.strokeStyle = '#a1622e';
      ctx.lineWidth = Math.max(2.4, size * 0.09);
      ctx.stroke();

      // Braided leather handle + golden end rings
      ctx.save();
      ctx.rotate(-Math.PI * 0.22);
      ctx.fillStyle = leather;
      ctx.strokeStyle = ink;
      ctx.lineWidth = lw;
      ctx.beginPath();
      ctx.roundRect(-r * 0.72, r * 0.15, r * 0.24, r * 0.72, r * 0.08);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = goldMid;
      ctx.fillRect(-r * 0.74, r * 0.16, r * 0.28, r * 0.13);
      ctx.strokeRect(-r * 0.74, r * 0.16, r * 0.28, r * 0.13);
      ctx.fillRect(-r * 0.74, r * 0.74, r * 0.28, r * 0.13);
      ctx.strokeRect(-r * 0.74, r * 0.74, r * 0.28, r * 0.13);
      ctx.restore();

      // Elemental thorn/glow studs along lash
      drawGem(r * 0.64, -r * 0.22, r * 0.14);
      drawGem(-r * 0.22, -r * 0.52, r * 0.12);
      break;
    }

    case 'hammer':
    case 'anvil': {
      // 「槌」 Massive Golden Lion-Crest Warhammer with riveted plates & leather wooden haft
      ctx.rotate(-Math.PI / 5);
      // Wooden handle + leather grip
      ctx.fillStyle = wood;
      ctx.beginPath();
      ctx.roundRect(-r * 0.12, -r * 0.6, r * 0.24, r * 1.54, r * 0.08);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = leather;
      ctx.fillRect(-r * 0.12, r * 0.28, r * 0.24, r * 0.48);
      ctx.strokeRect(-r * 0.12, r * 0.28, r * 0.24, r * 0.48);
      // Gold pommel
      ctx.fillStyle = goldMid;
      ctx.beginPath();
      ctx.arc(0, r * 0.92, r * 0.16, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Heavy ornate Golden Warhammer Head
      ctx.fillStyle = goldMid;
      ctx.beginPath();
      ctx.roundRect(-r * 0.74, -r * 0.76, r * 1.48, r * 0.74, r * 0.14);
      ctx.fill();
      ctx.stroke();
      // Top bevel highlight
      ctx.fillStyle = goldHi;
      ctx.fillRect(-r * 0.66, -r * 0.7, r * 1.32, r * 0.16);
      // Side riveted steel striking plates
      ctx.fillStyle = steelMid;
      ctx.fillRect(-r * 0.84, -r * 0.7, r * 0.18, r * 0.62);
      ctx.strokeRect(-r * 0.84, -r * 0.7, r * 0.18, r * 0.62);
      ctx.fillRect(r * 0.66, -r * 0.7, r * 0.18, r * 0.62);
      ctx.strokeRect(r * 0.66, -r * 0.7, r * 0.18, r * 0.62);
      // Center crest medallion + elemental gem
      drawGem(0, -r * 0.39, r * 0.22);
      break;
    }

    case 'spear':
    case 'turret': {
      // 「槍 / 標槍」 Winged Steel RPG Lance with flowing pennant ribbon & gold ferrule
      ctx.rotate(-Math.PI / 4);
      // Blue/wooden polearm shaft
      ctx.fillStyle = wood;
      ctx.beginPath();
      ctx.roundRect(-r * 0.08, -r * 0.32, r * 0.16, r * 1.28, r * 0.06);
      ctx.fill();
      ctx.stroke();
      // Flowing ribbon banner tied below spearhead
      ctx.fillStyle = def.color;
      ctx.beginPath();
      ctx.moveTo(-r * 0.06, -r * 0.16);
      ctx.quadraticCurveTo(-r * 0.52, r * 0.04, -r * 0.42, r * 0.46);
      ctx.lineTo(-r * 0.18, r * 0.24);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Golden wings at spear collar
      ctx.fillStyle = goldMid;
      ctx.beginPath();
      ctx.moveTo(-r * 0.46, -r * 0.34);
      ctx.quadraticCurveTo(-r * 0.2, -r * 0.15, 0, -r * 0.22);
      ctx.quadraticCurveTo(r * 0.2, -r * 0.15, r * 0.46, -r * 0.34);
      ctx.lineTo(r * 0.28, -r * 0.1);
      ctx.lineTo(-r * 0.28, -r * 0.1);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Leaf-shaped 2-tone steel spearhead
      ctx.fillStyle = steelHi;
      ctx.beginPath();
      ctx.moveTo(0, -r * 1.06);
      ctx.lineTo(r * 0.24, -r * 0.5);
      ctx.lineTo(0, -r * 0.24);
      ctx.lineTo(-r * 0.24, -r * 0.5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = steelMid;
      ctx.beginPath();
      ctx.moveTo(0, -r * 1.02);
      ctx.lineTo(r * 0.2, -r * 0.5);
      ctx.lineTo(0, -r * 0.26);
      ctx.closePath();
      ctx.fill();
      drawGem(0, -r * 0.24, r * 0.12);
      break;
    }

    case 'trident': {
      // 「叉」 Ornate Golden Coiled-Serpent Trident with 3 beveled prongs
      ctx.rotate(-Math.PI / 4);
      // Ornate shaft
      ctx.fillStyle = '#0e7490';
      ctx.beginPath();
      ctx.roundRect(-r * 0.09, -r * 0.25, r * 0.18, r * 1.2, r * 0.06);
      ctx.fill();
      ctx.stroke();
      // Golden coiled trim on shaft
      ctx.strokeStyle = goldMid;
      ctx.lineWidth = Math.max(1.5, lw);
      ctx.beginPath();
      ctx.moveTo(-r * 0.12, r * 0.05);
      ctx.lineTo(r * 0.12, r * 0.25);
      ctx.moveTo(-r * 0.12, r * 0.38);
      ctx.lineTo(r * 0.12, r * 0.58);
      ctx.stroke();
      ctx.strokeStyle = ink;
      ctx.lineWidth = lw;

      // Golden curved trident cradle + 3 prongs
      ctx.fillStyle = goldMid;
      ctx.beginPath();
      ctx.moveTo(-r * 0.52, -r * 0.78);
      ctx.quadraticCurveTo(-r * 0.56, -r * 0.18, 0, -r * 0.18);
      ctx.quadraticCurveTo(r * 0.56, -r * 0.18, r * 0.52, -r * 0.78);
      ctx.lineTo(r * 0.34, -r * 0.64);
      ctx.quadraticCurveTo(r * 0.34, -r * 0.32, 0, -r * 0.32);
      ctx.quadraticCurveTo(-r * 0.34, -r * 0.32, -r * 0.34, -r * 0.64);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Center tall golden-steel spear prong
      ctx.fillStyle = goldHi;
      ctx.beginPath();
      ctx.moveTo(0, -r * 1.06);
      ctx.lineTo(r * 0.18, -r * 0.56);
      ctx.lineTo(r * 0.09, -r * 0.24);
      ctx.lineTo(-r * 0.09, -r * 0.24);
      ctx.lineTo(-r * 0.18, -r * 0.56);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      drawGem(0, -r * 0.26, r * 0.14);
      break;
    }

    case 'flail':
    case 'creeper': {
      // 「鏈」 Spiked Steel Morning-Star Flail on golden chain with banded grip
      ctx.rotate(-Math.PI / 10);
      // Iron-banded wooden grip (left)
      ctx.save();
      ctx.translate(-r * 0.42, r * 0.28);
      ctx.rotate(-0.42);
      ctx.fillStyle = leather;
      ctx.beginPath();
      ctx.roundRect(-r * 0.14, -r * 0.45, r * 0.28, r * 0.92, r * 0.09);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = goldMid;
      ctx.fillRect(-r * 0.16, -r * 0.44, r * 0.32, r * 0.16);
      ctx.strokeRect(-r * 0.16, -r * 0.44, r * 0.32, r * 0.16);
      ctx.restore();

      // Golden chain arch linking handle to spiked ball
      ctx.strokeStyle = ink;
      ctx.lineWidth = Math.max(3.6, size * 0.13);
      ctx.beginPath();
      ctx.moveTo(-r * 0.56, -r * 0.16);
      ctx.quadraticCurveTo(-r * 0.12, -r * 0.95, r * 0.36, -r * 0.28);
      ctx.stroke();
      ctx.strokeStyle = goldMid;
      ctx.lineWidth = Math.max(1.8, size * 0.065);
      ctx.setLineDash([r * 0.2, r * 0.12]);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.strokeStyle = ink;
      ctx.lineWidth = lw;

      // Spiked steel morning-star ball (right)
      const bx = r * 0.34;
      const by = r * 0.12;
      const br = r * 0.44;
      ctx.fillStyle = steelHi;
      for (let i = 0; i < 6; i++) {
        const a = (Math.PI * 2 * i) / 6;
        ctx.beginPath();
        ctx.moveTo(bx + Math.cos(a) * (br + r * 0.26), by + Math.sin(a) * (br + r * 0.26));
        ctx.lineTo(bx + Math.cos(a - 0.32) * br * 0.85, by + Math.sin(a - 0.32) * br * 0.85);
        ctx.lineTo(bx + Math.cos(a + 0.32) * br * 0.85, by + Math.sin(a + 0.32) * br * 0.85);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
      ctx.fillStyle = steelLo;
      ctx.beginPath();
      ctx.arc(bx, by, br, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      drawGem(bx, by, r * 0.2);
      break;
    }

    case 'hook':
    case 'scythe': {
      // 「鉤 / 戟」 Chained Crescent War-Hook / Crimson Halberd with golden collar
      ctx.rotate(-Math.PI / 8);
      // Wooden handle with golden bands
      ctx.fillStyle = wood;
      ctx.beginPath();
      ctx.roundRect(-r * 0.56, r * 0.04, r * 0.22, r * 0.82, r * 0.08);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = goldMid;
      ctx.fillRect(-r * 0.59, r * 0.04, r * 0.28, r * 0.15);
      ctx.strokeRect(-r * 0.59, r * 0.04, r * 0.28, r * 0.15);

      // Sweeping crescent steel hook blade
      ctx.fillStyle = steelHi;
      ctx.beginPath();
      ctx.moveTo(-r * 0.44, r * 0.05);
      ctx.quadraticCurveTo(-r * 0.42, -r * 0.92, r * 0.52, -r * 0.72);
      ctx.quadraticCurveTo(r * 0.88, -r * 0.52, r * 0.62, r * 0.12);
      ctx.quadraticCurveTo(r * 0.46, -r * 0.45, -r * 0.12, -r * 0.32);
      ctx.quadraticCurveTo(-r * 0.24, -r * 0.16, -r * 0.24, r * 0.05);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Elemental inner edge sheen + dangling chain ring
      ctx.strokeStyle = def.color;
      ctx.lineWidth = Math.max(1.3, lw * 0.85);
      ctx.beginPath();
      ctx.moveTo(-r * 0.14, -r * 0.56);
      ctx.quadraticCurveTo(r * 0.45, -r * 0.64, r * 0.58, -r * 0.15);
      ctx.stroke();
      ctx.strokeStyle = ink;
      ctx.lineWidth = lw;
      drawGem(-r * 0.45, r * 0.12, r * 0.13);
      break;
    }

    case 'knuckle':
    case 'slime': {
      // 「指虎」 Ornate Golden Winged Knuckles with spiked jewel crest
      ctx.fillStyle = goldMid;
      ctx.beginPath();
      ctx.roundRect(-r * 0.86, -r * 0.48, r * 1.72, r * 0.96, r * 0.36);
      ctx.fill();
      ctx.stroke();
      // Top gold studs/spikes
      for (const sx of [-r * 0.52, -r * 0.18, r * 0.18, r * 0.52]) {
        ctx.fillStyle = goldHi;
        ctx.beginPath();
        ctx.moveTo(sx, -r * 0.74);
        ctx.lineTo(sx + r * 0.14, -r * 0.44);
        ctx.lineTo(sx - r * 0.14, -r * 0.44);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
      // 4 finger rings (dark cutouts)
      ctx.fillStyle = '#1e293b';
      for (const fx of [-r * 0.52, -r * 0.18, r * 0.18, r * 0.52]) {
        ctx.beginPath();
        ctx.arc(fx, -r * 0.08, r * 0.15, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      // Palm bar + central elemental crest gem
      ctx.fillStyle = goldLo;
      ctx.beginPath();
      ctx.roundRect(-r * 0.62, r * 0.18, r * 1.24, r * 0.34, r * 0.14);
      ctx.fill();
      ctx.stroke();
      drawGem(0, r * 0.35, r * 0.18);
      break;
    }

    case 'bow': {
      // 「弓」 Golden-Winged Recurve RPG Bow with wooden limbs, taut string & fletched arrow
      // Curved carved wooden limbs
      ctx.strokeStyle = ink;
      ctx.lineWidth = Math.max(5, size * 0.18);
      ctx.beginPath();
      ctx.arc(-r * 0.24, 0, r * 0.8, -Math.PI * 0.44, Math.PI * 0.44);
      ctx.stroke();
      ctx.strokeStyle = wood;
      ctx.lineWidth = Math.max(3, size * 0.11);
      ctx.stroke();
      // Golden wing overlays at center riser
      ctx.fillStyle = goldMid;
      ctx.strokeStyle = ink;
      ctx.lineWidth = lw;
      ctx.beginPath();
      ctx.moveTo(r * 0.56, -r * 0.34);
      ctx.lineTo(r * 0.82, -r * 0.14);
      ctx.lineTo(r * 0.56, r * 0.34);
      ctx.lineTo(r * 0.36, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Taut string
      ctx.strokeStyle = '#f8fafc';
      ctx.lineWidth = Math.max(1.2, lw * 0.75);
      ctx.beginPath();
      ctx.moveTo(-r * 0.08, -r * 0.78);
      ctx.lineTo(-r * 0.46, 0);
      ctx.lineTo(-r * 0.08, r * 0.78);
      ctx.stroke();

      // Nocked steel-tipped arrow with elemental feathers
      ctx.strokeStyle = ink;
      ctx.lineWidth = Math.max(2.6, lw * 1.3);
      ctx.beginPath();
      ctx.moveTo(-r * 0.52, 0);
      ctx.lineTo(r * 0.86, 0);
      ctx.stroke();
      ctx.strokeStyle = goldHi;
      ctx.lineWidth = Math.max(1.3, lw * 0.65);
      ctx.stroke();

      // Arrowhead & fletching
      ctx.fillStyle = steelHi;
      ctx.strokeStyle = ink;
      ctx.lineWidth = lw * 0.85;
      ctx.beginPath();
      ctx.moveTo(r * 1.02, 0);
      ctx.lineTo(r * 0.64, -r * 0.22);
      ctx.lineTo(r * 0.64, r * 0.22);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      drawGem(r * 0.54, 0, r * 0.14);
      break;
    }

    case 'crossbow':
    case 'laser': {
      // 「弩」 Heavy Fantasy Wooden Crossbow with steel prod, brass trim & glowing rune bolt
      ctx.rotate(-Math.PI / 8);
      // Curved steel bow prod across front
      ctx.strokeStyle = ink;
      ctx.lineWidth = Math.max(4.6, size * 0.16);
      ctx.beginPath();
      ctx.arc(r * 0.42, 0, r * 0.68, Math.PI * 0.6, Math.PI * 1.4);
      ctx.stroke();
      ctx.strokeStyle = steelHi;
      ctx.lineWidth = Math.max(2.4, size * 0.085);
      ctx.stroke();

      // Carved wooden stock body
      ctx.fillStyle = wood;
      ctx.strokeStyle = ink;
      ctx.lineWidth = lw;
      ctx.beginPath();
      ctx.moveTo(-r * 0.86, -r * 0.12);
      ctx.lineTo(r * 0.68, -r * 0.18);
      ctx.lineTo(r * 0.68, r * 0.18);
      ctx.lineTo(-r * 0.24, r * 0.22);
      ctx.lineTo(-r * 0.72, r * 0.58);
      ctx.lineTo(-r * 0.9, r * 0.36);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Brass stirrup & trigger guard + loaded glowing bolt
      ctx.fillStyle = goldMid;
      ctx.fillRect(r * 0.22, -r * 0.22, r * 0.22, r * 0.44);
      ctx.strokeRect(r * 0.22, -r * 0.22, r * 0.22, r * 0.44);
      ctx.fillStyle = def.color;
      ctx.beginPath();
      ctx.moveTo(r * 1.02, 0);
      ctx.lineTo(r * 0.62, -r * 0.18);
      ctx.lineTo(r * 0.62, r * 0.18);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      drawGem(-r * 0.15, 0, r * 0.15);
      break;
    }

    case 'shuriken':
    case 'boomerang': {
      // 「暗器」 Gleaming 4-Point Beveled Steel Shuriken Cross with gold inlays & center gem
      ctx.rotate(Math.PI / 8);
      for (let i = 0; i < 4; i++) {
        ctx.rotate(Math.PI / 2);
        // Light bevel half
        ctx.fillStyle = steelHi;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(r * 0.98, 0);
        ctx.lineTo(r * 0.28, -r * 0.28);
        ctx.closePath();
        ctx.fill();
        // Shaded bevel half
        ctx.fillStyle = steelMid;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(r * 0.98, 0);
        ctx.lineTo(r * 0.28, r * 0.28);
        ctx.closePath();
        ctx.fill();
        // Crisp ink outline
        ctx.beginPath();
        ctx.moveTo(r * 0.28, -r * 0.28);
        ctx.lineTo(r * 0.98, 0);
        ctx.lineTo(r * 0.28, r * 0.28);
        ctx.stroke();
      }
      // Golden central ring + elemental jewel
      ctx.fillStyle = goldMid;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.34, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      drawGem(0, 0, r * 0.18);
      break;
    }

    case 'staff': {
      // 「棍 / 法杖」 Gold-Capped Wooden RPG Staff crowned with golden wings & arcane orb
      ctx.rotate(-Math.PI / 5);
      // Warm carved staff shaft
      ctx.fillStyle = wood;
      ctx.beginPath();
      ctx.roundRect(-r * 0.11, -r * 0.28, r * 0.22, r * 1.24, r * 0.08);
      ctx.fill();
      ctx.stroke();
      // Gold ferrules & bottom cap
      ctx.fillStyle = goldMid;
      ctx.fillRect(-r * 0.14, -r * 0.24, r * 0.28, r * 0.18);
      ctx.strokeRect(-r * 0.14, -r * 0.24, r * 0.28, r * 0.18);
      ctx.beginPath();
      ctx.arc(0, r * 0.94, r * 0.15, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Golden wing cradle around glowing gem orb
      ctx.fillStyle = goldMid;
      ctx.beginPath();
      ctx.moveTo(-r * 0.56, -r * 0.58);
      ctx.quadraticCurveTo(-r * 0.42, -r * 0.16, 0, -r * 0.22);
      ctx.quadraticCurveTo(r * 0.42, -r * 0.16, r * 0.56, -r * 0.58);
      ctx.lineTo(r * 0.32, -r * 0.36);
      ctx.lineTo(-r * 0.32, -r * 0.36);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      drawGem(0, -r * 0.62, r * 0.34);
      break;
    }

    case 'tnt': {
      // 「棒」 Iron-Banded Studded Wooden War Club with glowing rune core
      ctx.rotate(-Math.PI / 4);
      // Tapered wooden war-club body
      ctx.fillStyle = wood;
      ctx.beginPath();
      ctx.moveTo(-r * 0.32, -r * 0.88);
      ctx.lineTo(r * 0.32, -r * 0.88);
      ctx.lineTo(r * 0.18, r * 0.45);
      ctx.lineTo(r * 0.13, r * 0.92);
      ctx.lineTo(-r * 0.13, r * 0.92);
      ctx.lineTo(-r * 0.18, r * 0.45);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Riveted iron bands + spikes
      ctx.fillStyle = steelMid;
      ctx.fillRect(-r * 0.34, -r * 0.78, r * 0.68, r * 0.2);
      ctx.strokeRect(-r * 0.34, -r * 0.78, r * 0.68, r * 0.2);
      ctx.fillRect(-r * 0.28, -r * 0.32, r * 0.56, r * 0.18);
      ctx.strokeRect(-r * 0.28, -r * 0.32, r * 0.56, r * 0.18);
      // Leather grip wrap
      ctx.fillStyle = leather;
      ctx.fillRect(-r * 0.14, r * 0.42, r * 0.28, r * 0.42);
      ctx.strokeRect(-r * 0.14, r * 0.42, r * 0.28, r * 0.42);
      // Glowing elemental rune core
      drawGem(0, -r * 0.52, r * 0.18);
      break;
    }

    case 'potion': {
      // Medieval RPG Holy-Water Flask with leather harness, brass collar & cork
      // Cork stopper
      ctx.fillStyle = '#a1622e';
      ctx.beginPath();
      ctx.roundRect(-r * 0.18, -r * 0.96, r * 0.36, r * 0.26, r * 0.06);
      ctx.fill();
      ctx.stroke();
      // Glass neck + gold filigree collar
      ctx.fillStyle = steelHi;
      ctx.fillRect(-r * 0.24, -r * 0.72, r * 0.48, r * 0.3);
      ctx.strokeRect(-r * 0.24, -r * 0.72, r * 0.48, r * 0.3);
      ctx.fillStyle = goldMid;
      ctx.fillRect(-r * 0.28, -r * 0.54, r * 0.56, r * 0.14);
      ctx.strokeRect(-r * 0.28, -r * 0.54, r * 0.56, r * 0.14);

      // Round glass body filled with luminous potion
      ctx.fillStyle = def.color;
      ctx.beginPath();
      ctx.arc(0, r * 0.22, r * 0.64, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Leather cross-strap & brass emblem
      ctx.strokeStyle = leather;
      ctx.lineWidth = Math.max(2.2, lw * 1.15);
      ctx.beginPath();
      ctx.moveTo(-r * 0.58, r * 0.22);
      ctx.lineTo(r * 0.58, r * 0.22);
      ctx.stroke();
      ctx.strokeStyle = ink;
      ctx.lineWidth = lw;
      // Glass specular sheen
      ctx.fillStyle = '#ffffff';
      ctx.globalAlpha = 0.75;
      ctx.beginPath();
      ctx.ellipse(-r * 0.24, 0, r * 0.16, r * 0.09, -0.55, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
      drawGem(0, r * 0.22, r * 0.16, goldHi, '#ffffff');
      break;
    }

    case 'crystal': {
      // Winged Golden Twin-Crest Relic (雙翼魔導紋章)
      // Spread gold/silver wings behind faceted arcane jewel
      for (const side of [-1, 1]) {
        ctx.fillStyle = side < 0 ? '#f8fafc' : '#cbd5e1';
        ctx.beginPath();
        ctx.moveTo(side * r * 0.18, r * 0.18);
        ctx.quadraticCurveTo(side * r * 0.96, -r * 0.56, side * r * 0.88, -r * 0.82);
        ctx.quadraticCurveTo(side * r * 0.52, -r * 0.48, side * r * 0.22, -r * 0.28);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
      // Golden mount & faceted crystal
      ctx.fillStyle = def.color;
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.88);
      ctx.lineTo(r * 0.44, -r * 0.06);
      ctx.lineTo(0, r * 0.86);
      ctx.lineTo(-r * 0.44, -r * 0.06);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Inner light facet
      ctx.fillStyle = def.accentColor;
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.66);
      ctx.lineTo(r * 0.2, -r * 0.06);
      ctx.lineTo(0, r * 0.46);
      ctx.lineTo(-r * 0.2, -r * 0.06);
      ctx.closePath();
      ctx.fill();
      // Gold clasp at base
      ctx.fillStyle = goldMid;
      ctx.beginPath();
      ctx.arc(0, r * 0.62, r * 0.16, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      break;
    }
  }
  ctx.restore();
}

// Detailed realistic in-world projectile renderer (varied, smooth, eye-friendly — zero harsh flashing!)
export function drawRealisticProjectile(
  ctx: CanvasRenderingContext2D,
  p: {
    x: number;
    y: number;
    vx: number;
    vy: number;
    radius: number;
    color: string;
    accentColor: string;
    life: number;
    maxLife: number;
    kind: string;
    angle?: number;
    width?: number;
    height?: number;
    endX?: number;
    endY?: number;
    targetX?: number;
    targetY?: number;
    explodeRadius?: number;
  }
) {
  ctx.save();
  const lifeRatio = Math.max(0.12, Math.min(1, p.life / Math.max(0.01, p.maxLife)));

  if ((p.kind === 'laser' || p.kind === 'lightning') && p.endX !== undefined && p.endY !== undefined) {
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    if (p.kind === 'lightning') {
      // Deterministic gentle zigzag (no per-frame random strobe!) + soft impact ripple
      const seed = Math.abs(Math.sin(p.endX * 0.13 + p.endY * 0.07));
      const off1 = (seed - 0.5) * 34;
      const off2 = (0.5 - seed) * 28;
      const midY = (p.y + p.endY) / 2;

      // Soft outer glow
      ctx.globalAlpha = lifeRatio * 0.35;
      ctx.strokeStyle = p.color;
      ctx.lineWidth = p.radius * 2.1;
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(p.x + off1, midY - 36);
      ctx.lineTo(p.x + off2, midY + 36);
      ctx.lineTo(p.endX, p.endY);
      ctx.stroke();

      // Main bolt
      ctx.globalAlpha = lifeRatio * 0.9;
      ctx.strokeStyle = p.color;
      ctx.lineWidth = Math.max(3, p.radius * 0.85);
      ctx.stroke();

      // Gentle bright core
      ctx.globalAlpha = lifeRatio * 0.85;
      ctx.strokeStyle = p.accentColor;
      ctx.lineWidth = Math.max(1.8, p.radius * 0.32);
      ctx.stroke();

      // Soft concentric ripple at strike point
      const ripR = (1 - lifeRatio) * 36 + 10;
      ctx.globalAlpha = lifeRatio * 0.5;
      ctx.strokeStyle = p.accentColor;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(p.endX, p.endY, ripR, 0, Math.PI * 2);
      ctx.stroke();
    } else {
      // Smooth 3-layer aurora laser beam (soft outer halo + main color + gentle core)
      ctx.globalAlpha = lifeRatio * 0.28;
      ctx.strokeStyle = p.color;
      ctx.lineWidth = p.radius * 2.2;
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(p.endX, p.endY);
      ctx.stroke();

      ctx.globalAlpha = lifeRatio * 0.82;
      ctx.strokeStyle = p.color;
      ctx.lineWidth = p.radius;
      ctx.stroke();

      ctx.globalAlpha = lifeRatio * 0.88;
      ctx.strokeStyle = '#f8fafc';
      ctx.lineWidth = Math.max(2, p.radius * 0.32);
      ctx.stroke();
    }
    ctx.restore();
    return;
  }

  if (p.kind === 'whip' && p.width && p.height) {
    // Expressive Vampire-Survivors-style expanding horizontal-upward whip crack lash!
    const progress = 1 - lifeRatio; // 0 -> 1
    const extend = Math.min(1, progress * 3.8 + 0.35);
    ctx.globalAlpha = Math.min(1, lifeRatio * 1.15);
    ctx.translate(p.x, p.y);
    const dir = p.vx >= 0 ? 1 : -1;
    ctx.scale(dir, 1);
    ctx.rotate(-0.08); // Slight upward slash tilt!
    const hw = (p.width / 2) * extend;
    const hh = p.height / 2;

    // Soft outer whip aura
    const grad = ctx.createLinearGradient(-hw, 0, hw, 0);
    grad.addColorStop(0, 'rgba(255,255,255,0)');
    grad.addColorStop(0.35, p.color);
    grad.addColorStop(0.82, p.accentColor);
    grad.addColorStop(1, '#ffffff');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(-hw, hh * 0.2);
    ctx.quadraticCurveTo(hw * 0.05, -hh * 1.55, hw, -hh * 0.15);
    ctx.quadraticCurveTo(hw * 0.05, hh * 0.45, -hw, hh * 0.2);
    ctx.closePath();
    ctx.fill();

    // Crisp leading white-hot whip edge
    ctx.strokeStyle = '#ffffff';
    ctx.globalAlpha = Math.min(1, lifeRatio * 1.2);
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(-hw * 0.72, hh * 0.05);
    ctx.quadraticCurveTo(hw * 0.12, -hh * 1.25, hw * 0.98, -hh * 0.15);
    ctx.stroke();

    // Whip-crack starburst flash right at the lash tip!
    ctx.fillStyle = '#ffffff';
    ctx.globalAlpha = lifeRatio * 0.9;
    const tipR = hh * 0.38 * lifeRatio;
    ctx.beginPath();
    ctx.moveTo(hw, -hh * 0.15 - tipR);
    ctx.lineTo(hw + tipR * 0.45, -hh * 0.15);
    ctx.lineTo(hw, -hh * 0.15 + tipR);
    ctx.lineTo(hw - tipR * 0.45, -hh * 0.15);
    ctx.closePath();
    ctx.fill();

    // Secondary trailing shock ribbon
    ctx.strokeStyle = p.accentColor;
    ctx.globalAlpha = lifeRatio * 0.55;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(-hw * 0.85, hh * 0.25);
    ctx.quadraticCurveTo(0, -hh * 0.65, hw * 0.78, -hh * 0.08);
    ctx.stroke();
    ctx.restore();
    return;
  }

  if (p.kind === 'mana_wave' && p.width && p.height) {
    // 魔力之歌 / 曼納加 (Song of Mana / Mannajja): luminous expanding horizontal sonic wave bar!
    const progress = 1 - lifeRatio;
    const alpha = Math.min(1, lifeRatio * 1.35) * Math.min(1, progress * 6 + 0.35);
    const hw = p.width / 2;
    const hh = p.height / 2;
    ctx.translate(p.x, p.y);

    // Soft glowing sonic band gradient
    const g = ctx.createLinearGradient(0, -hh, 0, hh);
    g.addColorStop(0, 'rgba(255,255,255,0)');
    g.addColorStop(0.25, p.color);
    g.addColorStop(0.5, p.accentColor);
    g.addColorStop(0.75, p.color);
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.globalAlpha = alpha * 0.42;
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.roundRect(-hw, -hh, p.width, p.height, hh * 0.65);
    ctx.fill();

    // Crisp outer acoustic wave border + glowing sine-wave chord line
    ctx.globalAlpha = alpha * 0.85;
    ctx.strokeStyle = p.color;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.roundRect(-hw, -hh * 0.78, p.width, p.height * 0.78, hh * 0.55);
    ctx.stroke();

    // Harmonic musical pulse wave running across the horizontal zone
    ctx.globalAlpha = alpha * 0.95;
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    const steps = 16;
    for (let i = 0; i <= steps; i++) {
      const f = i / steps;
      const wx = -hw + f * p.width;
      const amp = Math.sin(f * Math.PI) * hh * 0.45;
      const wy = Math.sin(f * Math.PI * 4 + progress * 14) * amp;
      if (i === 0) ctx.moveTo(wx, wy);
      else ctx.lineTo(wx, wy);
    }
    ctx.stroke();

    // Outward sonic push chevrons on left & right ends
    ctx.strokeStyle = p.accentColor;
    ctx.lineWidth = 2.6;
    const dir = p.vx >= 0 ? 1 : -1;
    for (const offset of [0.68, 0.9]) {
      const cx = dir * hw * offset;
      ctx.beginPath();
      ctx.moveTo(cx - dir * 10, -hh * 0.52);
      ctx.lineTo(cx + dir * 6, 0);
      ctx.lineTo(cx - dir * 10, hh * 0.52);
      ctx.stroke();
    }
    ctx.restore();
    return;
  }

  if (p.kind === 'slash') {
    // Elegant 4-point star-nova ring slash (soft fade, never glaring)
    ctx.translate(p.x, p.y);
    ctx.globalAlpha = lifeRatio * 0.28;
    ctx.strokeStyle = p.color;
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.arc(0, 0, p.radius, 0, Math.PI * 2);
    ctx.stroke();

    ctx.globalAlpha = lifeRatio * 0.85;
    ctx.strokeStyle = p.color;
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.arc(0, 0, p.radius * 0.94, 0, Math.PI * 2);
    ctx.stroke();

    // 4 graceful starlight cross arcs
    ctx.strokeStyle = p.accentColor;
    ctx.lineWidth = 2.5;
    for (let i = 0; i < 4; i++) {
      const a = (Math.PI / 2) * i + (1 - lifeRatio) * 0.5;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * p.radius * 0.35, Math.sin(a) * p.radius * 0.35);
      ctx.lineTo(Math.cos(a) * p.radius * 1.05, Math.sin(a) * p.radius * 1.05);
      ctx.stroke();
    }
    ctx.restore();
    return;
  }

  if (p.kind === 'anvil' || p.kind === 'meteor') {
    if (p.targetX !== undefined && p.targetY !== undefined) {
      const er = p.explodeRadius ?? 60;
      const g = ctx.createRadialGradient(p.targetX, p.targetY, er * 0.15, p.targetX, p.targetY, er);
      g.addColorStop(0, 'rgba(251, 146, 60, 0.06)');
      g.addColorStop(0.8, 'rgba(251, 146, 60, 0.18)');
      g.addColorStop(1, 'rgba(248, 113, 113, 0.32)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(p.targetX, p.targetY, er, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(254, 215, 170, 0.45)';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([5, 5]);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    ctx.translate(p.x, p.y);
    const r = p.radius;
    if (p.kind === 'anvil') {
      // Soft vertical wind streaks behind falling anvil
      ctx.strokeStyle = 'rgba(226, 232, 240, 0.45)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-r * 0.55, -r * 0.7);
      ctx.lineTo(-r * 0.55, -r * 2.2);
      ctx.moveTo(r * 0.55, -r * 0.7);
      ctx.lineTo(r * 0.55, -r * 2.0);
      ctx.stroke();

      ctx.fillStyle = p.color;
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-r, -r * 0.55);
      ctx.lineTo(r * 0.95, -r * 0.55);
      ctx.lineTo(r * 0.72, 0);
      ctx.lineTo(r * 0.38, r * 0.18);
      ctx.lineTo(r * 0.8, r * 0.75);
      ctx.lineTo(-r * 0.8, r * 0.75);
      ctx.lineTo(-r * 0.38, r * 0.18);
      ctx.lineTo(-r * 0.65, -r * 0.15);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = p.accentColor;
      ctx.fillRect(-r * 0.72, -r * 0.45, r * 1.35, r * 0.14);
    } else {
      // Warm glowing meteor comet with smooth flame tail
      const tailAng = Math.atan2(-p.vy, -p.vx);
      ctx.save();
      ctx.rotate(tailAng);
      const tGrad = ctx.createLinearGradient(0, 0, r * 3.8, 0);
      tGrad.addColorStop(0, p.accentColor);
      tGrad.addColorStop(0.5, p.color);
      tGrad.addColorStop(1, 'rgba(255, 100, 0, 0)');
      ctx.fillStyle = tGrad;
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.95);
      ctx.lineTo(r * 3.8, 0);
      ctx.lineTo(0, r * 0.95);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(0, 0, r * 1.12, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = p.accentColor;
      ctx.beginPath();
      ctx.arc(-r * 0.18, -r * 0.18, r * 0.62, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    return;
  }

  // Oriented / Spinning weapons
  ctx.translate(p.x, p.y);
  const velAng = Math.atan2(p.vy, p.vx);
  const r = p.radius;

  if (p.kind === 'arrow') {
    ctx.rotate(velAng);
    const isTrident = r >= 8.5;
    if (isTrident) {
      // Ocean Trident with flowing water wake arcs!
      ctx.globalAlpha = 0.42;
      ctx.strokeStyle = p.accentColor;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(-r * 2.8, -r * 0.65);
      ctx.quadraticCurveTo(-r * 1.2, 0, -r * 2.8, r * 0.65);
      ctx.stroke();
      ctx.globalAlpha = 1;

      ctx.strokeStyle = p.color;
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(-r * 2.1, 0);
      ctx.lineTo(r * 1.5, 0);
      ctx.stroke();
      // 3 prongs
      ctx.strokeStyle = p.accentColor;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(r * 0.6, -r * 0.72);
      ctx.lineTo(r * 1.75, -r * 0.45);
      ctx.moveTo(r * 0.6, r * 0.72);
      ctx.lineTo(r * 1.75, r * 0.45);
      ctx.moveTo(r * 0.9, 0);
      ctx.lineTo(r * 2.15, 0);
      ctx.stroke();
    } else {
      // Sleek frost / emerald arrow with soft ribbon trail
      const trail = ctx.createLinearGradient(-r * 3.6, 0, r, 0);
      trail.addColorStop(0, 'rgba(255,255,255,0)');
      trail.addColorStop(1, p.color);
      ctx.strokeStyle = trail;
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(-r * 3.4, 0);
      ctx.lineTo(r * 1.2, 0);
      ctx.stroke();

      // Fletching feathers
      ctx.strokeStyle = p.accentColor;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-r * 1.9, -r * 0.6);
      ctx.lineTo(-r * 1.15, 0);
      ctx.lineTo(-r * 1.9, r * 0.6);
      ctx.stroke();
      // Pointed crystalline tip
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.moveTo(r * 2.0, 0);
      ctx.lineTo(r * 0.75, -r * 0.58);
      ctx.lineTo(r * 0.75, r * 0.58);
      ctx.closePath();
      ctx.fill();
    }
  } else if (p.kind === 'fireball') {
    // Blazing comet orb with warm smooth flame tail
    ctx.rotate(velAng);
    const tail = ctx.createLinearGradient(-r * 3.4, 0, 0, 0);
    tail.addColorStop(0, 'rgba(255, 93, 34, 0)');
    tail.addColorStop(0.6, p.color);
    tail.addColorStop(1, p.accentColor);
    ctx.fillStyle = tail;
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.95);
    ctx.lineTo(-r * 3.4, 0);
    ctx.lineTo(0, r * 0.95);
    ctx.closePath();
    ctx.fill();

    const grad = ctx.createRadialGradient(0, 0, r * 0.15, 0, 0, r * 1.3);
    grad.addColorStop(0, '#fffbeb');
    grad.addColorStop(0.5, p.accentColor);
    grad.addColorStop(1, p.color);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.25, 0, Math.PI * 2);
    ctx.fill();
  } else if (p.kind === 'tnt') {
    // Gentle smooth spin (comfortable speed, no eye strain)
    ctx.rotate((Date.now() / 220) % (Math.PI * 2));
    ctx.fillStyle = p.color;
    ctx.strokeStyle = '#450a0a';
    ctx.lineWidth = 2;
    ctx.fillRect(-r, -r, r * 2, r * 2);
    ctx.strokeRect(-r, -r, r * 2, r * 2);
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(-r, -r * 0.28, r * 2, r * 0.56);
    ctx.fillStyle = '#111827';
    ctx.fillRect(-r * 0.55, -r * 0.1, r * 1.1, r * 0.2);
    // Warm steady fuse spark
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.arc(r * 0.35, -r * 1.15, r * 0.38, 0, Math.PI * 2);
    ctx.fill();
  } else if (p.kind === 'scythe') {
    // Smooth spinning twin-crescent reaper scythe with soft motion ring
    const ang = p.angle ?? (Date.now() / 130) % (Math.PI * 2);
    ctx.globalAlpha = 0.26;
    ctx.strokeStyle = p.accentColor;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.18, 0, Math.PI * 2);
    ctx.stroke();

    ctx.globalAlpha = 1;
    ctx.rotate(ang);
    ctx.fillStyle = p.color;
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.2, -Math.PI * 0.78, Math.PI * 0.38);
    ctx.quadraticCurveTo(0, 0, Math.cos(-Math.PI * 0.78) * r * 1.2, Math.sin(-Math.PI * 0.78) * r * 1.2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = p.accentColor;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.04, -Math.PI * 0.68, Math.PI * 0.3);
    ctx.stroke();
  } else if (p.kind === 'boomerang') {
    // Ender 4-wing star glaive with soft violet aura ring
    const ang = p.angle ?? (Date.now() / 120) % (Math.PI * 2);
    ctx.globalAlpha = 0.28;
    ctx.strokeStyle = p.color;
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.22, 0, Math.PI * 2);
    ctx.stroke();

    ctx.globalAlpha = 1;
    ctx.rotate(ang);
    ctx.fillStyle = p.color;
    for (let i = 0; i < 4; i++) {
      ctx.rotate(Math.PI / 2);
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.26);
      ctx.quadraticCurveTo(r * 0.75, -r * 0.45, r * 1.28, 0);
      ctx.quadraticCurveTo(r * 0.75, r * 0.25, 0, r * 0.26);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = p.accentColor;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.42, 0, Math.PI * 2);
    ctx.fill();
  } else if (p.kind === 'missile') {
    ctx.rotate(velAng);
    // Crystalline homing shard with smooth pastel ribbon wake
    const wake = ctx.createLinearGradient(-r * 3.0, 0, 0, 0);
    wake.addColorStop(0, 'rgba(217, 70, 239, 0)');
    wake.addColorStop(1, p.accentColor);
    ctx.strokeStyle = wake;
    ctx.lineWidth = r * 0.75;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-r * 2.8, 0);
    ctx.lineTo(-r * 0.4, 0);
    ctx.stroke();

    ctx.fillStyle = p.color;
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(r * 1.55, 0);
    ctx.lineTo(0, -r * 0.76);
    ctx.lineTo(-r * 1.2, -r * 0.42);
    ctx.lineTo(-r * 0.8, 0);
    ctx.lineTo(-r * 1.2, r * 0.42);
    ctx.lineTo(0, r * 0.76);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = p.accentColor;
    ctx.beginPath();
    ctx.arc(r * 0.22, 0, r * 0.34, 0, Math.PI * 2);
    ctx.fill();
  } else if (p.kind === 'slime_ball') {
    // Bouncy translucent jelly orb with directional squash & inner bubble highlight
    ctx.rotate(velAng);
    ctx.scale(1.14, 0.9);
    const grad = ctx.createRadialGradient(-r * 0.25, -r * 0.25, r * 0.15, 0, 0, r * 1.15);
    grad.addColorStop(0, p.accentColor);
    grad.addColorStop(0.65, p.color);
    grad.addColorStop(1, '#15803d');
    ctx.fillStyle = grad;
    ctx.strokeStyle = '#14532d';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.65)';
    ctx.beginPath();
    ctx.arc(-r * 0.32, -r * 0.32, r * 0.28, 0, Math.PI * 2);
    ctx.fill();
  } else if (p.kind === 'wand_bolt') {
    // Magic Wand: radiant arcane comet bolt with sparkling star-core & smooth tail
    ctx.rotate(velAng);
    const tail = ctx.createLinearGradient(-r * 3.8, 0, r * 0.6, 0);
    tail.addColorStop(0, 'rgba(255,255,255,0)');
    tail.addColorStop(0.55, p.color);
    tail.addColorStop(1, '#ffffff');
    ctx.fillStyle = tail;
    ctx.beginPath();
    ctx.moveTo(r * 1.15, 0);
    ctx.lineTo(-r * 3.6, -r * 0.62);
    ctx.lineTo(-r * 2.5, 0);
    ctx.lineTo(-r * 3.6, r * 0.62);
    ctx.closePath();
    ctx.fill();

    // Glowing arcane halo
    ctx.globalAlpha = 0.42;
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.35, 0, Math.PI * 2);
    ctx.fill();

    // Crisp 4-point arcane diamond core
    ctx.globalAlpha = 1;
    ctx.fillStyle = p.accentColor;
    ctx.beginPath();
    ctx.moveTo(r * 1.3, 0);
    ctx.lineTo(0, -r * 0.82);
    ctx.lineTo(-r * 0.9, 0);
    ctx.lineTo(0, r * 0.82);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(r * 0.15, 0, r * 0.42, 0, Math.PI * 2);
    ctx.fill();
  } else if (p.kind === 'knife') {
    // 「匕首」 Fantasy RPG Armory Jeweled Dagger with espresso ink outline, beveled blade & golden S-guard
    ctx.rotate(velAng);
    ctx.globalAlpha = 0.52;
    ctx.strokeStyle = p.accentColor;
    ctx.lineWidth = 2.1;
    ctx.beginPath();
    ctx.moveTo(-r * 4.2, 0);
    ctx.lineTo(-r * 1.1, 0);
    ctx.moveTo(-r * 3.0, -r * 0.44);
    ctx.lineTo(-r * 1.2, -r * 0.25);
    ctx.moveTo(-r * 3.0, r * 0.44);
    ctx.lineTo(-r * 1.2, r * 0.25);
    ctx.stroke();

    ctx.globalAlpha = 1;
    // Two-tone beveled steel blade
    ctx.fillStyle = '#f1f5f9';
    ctx.strokeStyle = '#2c1c12';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(r * 2.15, 0);
    ctx.lineTo(r * 0.22, -r * 0.56);
    ctx.lineTo(-r * 0.9, -r * 0.3);
    ctx.lineTo(-r * 0.9, r * 0.3);
    ctx.lineTo(r * 0.22, r * 0.56);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#b8c6d8';
    ctx.beginPath();
    ctx.moveTo(r * 2.05, 0);
    ctx.lineTo(r * 0.22, r * 0.5);
    ctx.lineTo(-r * 0.86, r * 0.28);
    ctx.lineTo(-r * 0.86, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Ornate golden crossguard & leather grip
    ctx.fillStyle = '#e5a93c';
    ctx.fillRect(-r * 1.15, -r * 0.58, r * 0.28, r * 1.16);
    ctx.strokeRect(-r * 1.15, -r * 0.58, r * 0.28, r * 1.16);
    ctx.fillStyle = '#6b3e1b';
    ctx.fillRect(-r * 1.85, -r * 0.22, r * 0.7, r * 0.44);
    ctx.strokeRect(-r * 1.85, -r * 0.22, r * 0.7, r * 0.44);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(-r * 1.92, 0, r * 0.24, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (p.kind === 'axe') {
    // 「鉞」 Ornate Double-Bladed Gold-Filigree Battleaxe with espresso ink outline & steel cleave blur
    const ang = p.angle ?? (Date.now() / 55) % (Math.PI * 2);
    ctx.globalAlpha = 0.32;
    ctx.strokeStyle = p.accentColor;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.28, ang - 1.4, ang + 0.5);
    ctx.stroke();

    ctx.globalAlpha = 1;
    ctx.rotate(ang);
    // Warm wooden haft + dark ink outline
    ctx.fillStyle = '#8c5830';
    ctx.strokeStyle = '#2c1c12';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.roundRect(-r * 0.16, -r * 1.05, r * 0.32, r * 2.1, r * 0.1);
    ctx.fill();
    ctx.stroke();
    // Heavy double engraved steel axe blades with golden filigree
    for (const side of [-1, 1]) {
      ctx.fillStyle = '#b8c6d8';
      ctx.strokeStyle = '#2c1c12';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(side * r * 0.14, -r * 0.65);
      ctx.quadraticCurveTo(side * r * 0.95, -r * 1.08, side * r * 1.28, -r * 0.45);
      ctx.quadraticCurveTo(side * r * 1.38, -r * 0.1, side * r * 1.15, r * 0.22);
      ctx.quadraticCurveTo(side * r * 0.72, -r * 0.05, side * r * 0.14, -r * 0.12);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Golden inlay ornament
      ctx.strokeStyle = '#e5a93c';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(side * r * 0.28, -r * 0.45);
      ctx.quadraticCurveTo(side * r * 0.75, -r * 0.62, side * r * 0.78, -r * 0.18);
      ctx.stroke();
      // Gleaming bright razor edge
      ctx.strokeStyle = '#f8fafc';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(side * r * 1.08, -r * 0.8);
      ctx.quadraticCurveTo(side * r * 1.36, -r * 0.3, side * r * 1.12, r * 0.18);
      ctx.stroke();
    }
    ctx.fillStyle = p.color;
    ctx.strokeStyle = '#2c1c12';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.arc(0, -r * 0.34, r * 0.24, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (p.kind === 'cross') {
    // 「暗器四芒十字星」 Beveled Steel & Gold Spinning Boomerang Cross-Shuriken
    const ang = p.angle ?? (Date.now() / 65) % (Math.PI * 2);
    ctx.globalAlpha = 0.32;
    ctx.strokeStyle = p.accentColor;
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.28, 0, Math.PI * 2);
    ctx.stroke();

    ctx.globalAlpha = 1;
    ctx.rotate(ang);
    ctx.strokeStyle = '#2c1c12';
    ctx.lineWidth = 1.6;
    for (let i = 0; i < 4; i++) {
      ctx.rotate(Math.PI / 2);
      ctx.fillStyle = '#f1f5f9';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(r * 1.32, 0);
      ctx.lineTo(r * 0.36, -r * 0.34);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#b8c6d8';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(r * 1.32, 0);
      ctx.lineTo(r * 0.36, r * 0.34);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(r * 0.36, -r * 0.34);
      ctx.lineTo(r * 1.32, 0);
      ctx.lineTo(r * 0.36, r * 0.34);
      ctx.stroke();
    }
    // Golden center ring + elemental gem
    ctx.fillStyle = '#e5a93c';
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.46, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.25, 0, Math.PI * 2);
    ctx.fill();
  } else if (p.kind === 'pistol_bolt') {
    // 雙槍 (紅槍／藍槍) Blazing Diagonal Precision Crossbow/Pistol Tracer Bolt!
    ctx.rotate(velAng);
    const tail = ctx.createLinearGradient(-r * 4.4, 0, r * 0.8, 0);
    tail.addColorStop(0, 'rgba(255,255,255,0)');
    tail.addColorStop(0.5, p.color);
    tail.addColorStop(1, '#ffffff');
    ctx.fillStyle = tail;
    ctx.beginPath();
    ctx.moveTo(r * 1.5, 0);
    ctx.lineTo(-r * 4.2, -r * 0.46);
    ctx.lineTo(-r * 3.1, 0);
    ctx.lineTo(-r * 4.2, r * 0.46);
    ctx.closePath();
    ctx.fill();

    // Steel-gold bullet spearhead with dark RPG ink outline
    ctx.fillStyle = p.accentColor;
    ctx.strokeStyle = '#2c1c12';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(r * 1.65, 0);
    ctx.lineTo(r * 0.25, -r * 0.55);
    ctx.lineTo(-r * 0.9, -r * 0.34);
    ctx.lineTo(-r * 0.9, r * 0.34);
    ctx.lineTo(r * 0.25, r * 0.55);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(r * 0.45, 0, r * 0.28, 0, Math.PI * 2);
    ctx.fill();
  } else if (p.kind === 'dove_shot') {
    // 黑白鴿子 / 破壞者 (Twin Doves / Vandalier): Radiant winged feather-plume dart!
    ctx.rotate(velAng);
    // Flowing feathered ribbon wake
    ctx.globalAlpha = 0.48;
    ctx.strokeStyle = p.accentColor;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(-r * 3.4, 0);
    ctx.quadraticCurveTo(-r * 1.6, -r * 0.6, 0, 0);
    ctx.stroke();

    ctx.globalAlpha = 1;
    // Winged feather quill silhouette
    ctx.fillStyle = p.color;
    ctx.strokeStyle = '#2c1c12';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(r * 1.85, 0);
    ctx.quadraticCurveTo(r * 0.45, -r * 0.95, -r * 1.35, -r * 0.48);
    ctx.lineTo(-r * 0.72, 0);
    ctx.lineTo(-r * 1.35, r * 0.48);
    ctx.quadraticCurveTo(r * 0.45, r * 0.95, r * 1.85, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Bright feather spine
    ctx.strokeStyle = p.accentColor;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(-r * 0.65, 0);
    ctx.lineTo(r * 1.45, 0);
    ctx.stroke();
  } else if (p.kind === 'runetracer') {
    // 符文追蹤器 / 沒有未來 (Runetracer / No Future): High-contrast bouncing piercing rune beam-lance!
    ctx.rotate(velAng);
    // Long vibrant bouncing rune ribbon tail
    const wake = ctx.createLinearGradient(-r * 5.6, 0, r * 0.8, 0);
    wake.addColorStop(0, 'rgba(255,255,255,0)');
    wake.addColorStop(0.45, p.color);
    wake.addColorStop(0.85, p.accentColor);
    wake.addColorStop(1, '#ffffff');
    ctx.fillStyle = wake;
    ctx.beginPath();
    ctx.moveTo(r * 1.3, 0);
    ctx.lineTo(-r * 5.4, -r * 0.72);
    ctx.lineTo(-r * 4.2, 0);
    ctx.lineTo(-r * 5.4, r * 0.72);
    ctx.closePath();
    ctx.fill();

    // Crystalline gold-trimmed rune diamond spearhead
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#2c1c12';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(r * 1.85, 0);
    ctx.lineTo(r * 0.15, -r * 0.72);
    ctx.lineTo(-r * 1.05, 0);
    ctx.lineTo(r * 0.15, r * 0.72);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(r * 0.18, 0, r * 0.36, 0, Math.PI * 2);
    ctx.fill();
  } else if (p.kind === 'holy_flask') {
    // 聖水 / 拉博拉 (Santa Water / La Borra): Arcing RPG glass holy-water flask!
    const ang = p.angle ?? (Date.now() / 110) % (Math.PI * 2);
    // Landing target indicator circle
    if (p.targetX !== undefined && p.targetY !== undefined) {
      ctx.restore();
      ctx.save();
      const tr = p.explodeRadius ?? 70;
      ctx.globalAlpha = 0.25;
      ctx.strokeStyle = p.accentColor;
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 5]);
      ctx.beginPath();
      ctx.arc(p.targetX, p.targetY, tr * 0.65, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.translate(p.x, p.y);
    }
    ctx.rotate(ang);
    ctx.strokeStyle = '#2c1c12';
    ctx.lineWidth = 1.6;
    // Cork & neck
    ctx.fillStyle = '#a1622e';
    ctx.fillRect(-r * 0.24, -r * 1.15, r * 0.48, r * 0.32);
    ctx.strokeRect(-r * 0.24, -r * 1.15, r * 0.48, r * 0.32);
    ctx.fillStyle = '#e5a93c';
    ctx.fillRect(-r * 0.32, -r * 0.85, r * 0.64, r * 0.24);
    ctx.strokeRect(-r * 0.32, -r * 0.85, r * 0.64, r * 0.24);
    // Glowing bottle body
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(0, r * 0.15, r * 0.82, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.globalAlpha = 0.78;
    ctx.beginPath();
    ctx.arc(-r * 0.28, -r * 0.1, r * 0.24, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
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
