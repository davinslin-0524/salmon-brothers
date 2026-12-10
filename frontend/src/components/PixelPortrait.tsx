import React, { useEffect, useRef } from 'react';
import { drawCharacterSprite, drawItemIcon, drawWeaponIcon } from '../game/sprites';
import { CharacterId, ItemId, SkinId, WeaponId } from '../game/types';

interface Props {
  kind: 'character' | 'weapon' | 'item';
  id: CharacterId | WeaponId | ItemId;
  size?: number;
  skinId?: SkinId;
}

export const PixelPortrait: React.FC<Props> = ({ kind, id, size = 48, skinId = 'classic' }) => {
  const ref = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const isSmoothHero =
      kind === 'character' &&
      (id === 'lin_salmon' || id === 'lin_enyu' || id === 'lin_dad' || skinId !== 'classic');
    ctx.imageSmoothingEnabled = isSmoothHero;
    ctx.clearRect(0, 0, size, size);

    if (kind === 'character') {
      drawCharacterSprite(
        ctx,
        id as CharacterId,
        size / 2,
        size / 2 + (isSmoothHero ? 3 : 2),
        size * (isSmoothHero ? 0.8 : 0.78),
        true,
        0,
        { skinId }
      );
    } else if (kind === 'weapon') {
      drawWeaponIcon(ctx, id as WeaponId, size / 2, size / 2, size * 0.85);
    } else {
      drawItemIcon(ctx, id as ItemId, size / 2, size / 2, size * 0.85);
    }
  }, [kind, id, size, skinId]);

  const smoothPortrait =
    kind === 'character' &&
    (id === 'lin_salmon' || id === 'lin_enyu' || id === 'lin_dad' || skinId !== 'classic');

  return (
    <canvas
      ref={ref}
      width={size}
      height={size}
      style={{
        imageRendering: smoothPortrait ? 'auto' : 'pixelated',
        display: 'block',
      }}
    />
  );
};
