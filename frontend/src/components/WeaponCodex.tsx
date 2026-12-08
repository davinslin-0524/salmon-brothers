import React, { useState } from 'react';
import { BASE_WEAPON_IDS, SUPER_WEAPON_IDS, WEAPONS } from '../game/data';
import { WeaponId } from '../game/types';
import { PixelPortrait } from './PixelPortrait';

interface Props {
  discovered: WeaponId[];
}

export const WeaponCodex: React.FC<Props> = ({ discovered }) => {
  const [filter, setFilter] = useState<'all' | 'base' | 'super' | 'found'>('all');
  const discoveredSet = new Set(discovered);
  const totalCount = BASE_WEAPON_IDS.length + SUPER_WEAPON_IDS.length;

  const showSuper = filter === 'all' || filter === 'super' || filter === 'found';
  const showBase = filter === 'all' || filter === 'base' || filter === 'found';

  const superList = SUPER_WEAPON_IDS.filter((id) => filter !== 'found' || discoveredSet.has(id));
  const baseList = BASE_WEAPON_IDS.filter((id) => filter !== 'found' || discoveredSet.has(id));

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
        <div>
          <h3 style={{ margin: 0, color: '#facc15', fontSize: 18 }}>
            武器配對圖鑑（共 {totalCount} 種・已發現 {discoveredSet.size} / {totalCount}）
          </h3>
          <div style={{ fontSize: 12, color: '#94a3b8', marginTop: 4 }}>
            {BASE_WEAPON_IDS.length} 種基礎武器（上限 Lv.5，兩把同組搭檔皆達 Lv.5 才能融合、不可跨組）＋ {SUPER_WEAPON_IDS.length} 種同組專屬超武（上限 Lv.10）！
          </div>
        </div>

        <div style={{ display: 'flex', gap: 6 }}>
          <button className={`mc-btn ${filter === 'all' ? 'mc-btn-gold' : ''}`} style={{ padding: '6px 12px', fontSize: 12 }} onClick={() => setFilter('all')}>
            全部 ({totalCount})
          </button>
          <button className={`mc-btn ${filter === 'base' ? 'mc-btn-cyan' : ''}`} style={{ padding: '6px 12px', fontSize: 12 }} onClick={() => setFilter('base')}>
            基礎 ({BASE_WEAPON_IDS.length})
          </button>
          <button className={`mc-btn ${filter === 'super' ? 'mc-btn-green' : ''}`} style={{ padding: '6px 12px', fontSize: 12 }} onClick={() => setFilter('super')}>
            同組超武 ({SUPER_WEAPON_IDS.length})
          </button>
          <button className={`mc-btn ${filter === 'found' ? 'mc-btn-cyan' : ''}`} style={{ padding: '6px 12px', fontSize: 12 }} onClick={() => setFilter('found')}>
            已收集 ({discoveredSet.size})
          </button>
        </div>
      </div>

      {showSuper && (
        <div>
          <div style={{ fontSize: 14, fontWeight: 800, color: '#fde047', marginBottom: 8 }}>
            ✨ {superList.length} 組「同組專屬」兩兩融合超武配方
          </div>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
              gap: 10,
            }}
          >
            {superList.map((id) => {
              const w = WEAPONS[id];
              const found = discoveredSet.has(id);
              const [r1, r2] = w.recipe!;
              return (
                <div
                  key={id}
                  className="mc-panel"
                  style={{
                    padding: 11,
                    borderLeft: `5px solid ${w.color}`,
                    opacity: found ? 1 : 0.88,
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <PixelPortrait kind="weapon" id={id} size={40} />
                    <div style={{ flex: 1 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span style={{ fontWeight: 900, color: w.color, fontSize: 14 }}>
                          【{w.pairGroup}】{w.name}
                        </span>
                        <span style={{ fontSize: 11, color: found ? '#4ade80' : '#94a3b8' }}>
                          {found ? '✓ 已合成' : '未發現'}
                        </span>
                      </div>
                      <div style={{ fontSize: 11, color: '#fde047', marginTop: 2 }}>
                        🔗 {WEAPONS[r1]?.name} + {WEAPONS[r2]?.name}
                      </div>
                    </div>
                  </div>
                  <div style={{ fontSize: 11, color: '#cbd5e1', marginTop: 5 }}>{w.styleTag}</div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {showBase && (
        <div>
          <div style={{ fontSize: 14, fontWeight: 800, color: '#38bdf8', marginBottom: 8 }}>
            ⚔️ {baseList.length} 種基礎風格武器（僅能與同組搭檔融合）
          </div>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(245px, 1fr))',
              gap: 10,
            }}
          >
            {baseList.map((id) => {
              const w = WEAPONS[id];
              const found = discoveredSet.has(id);
              const partnerName = w.pairPartnerId ? WEAPONS[w.pairPartnerId]?.name : null;
              return (
                <div key={id} className="mc-panel" style={{ padding: 10, display: 'flex', gap: 10 }}>
                  <PixelPortrait kind="weapon" id={id} size={38} />
                  <div>
                    <div style={{ fontWeight: 800, color: w.color, fontSize: 14 }}>
                      {w.name}{' '}
                      <span style={{ fontSize: 11, color: '#fde047' }}>【{w.pairGroup}】</span>
                    </div>
                    {partnerName && (
                      <div style={{ fontSize: 11, color: '#7dd3fc', marginTop: 2 }}>
                        🔗 專屬搭檔：{partnerName}
                      </div>
                    )}
                    <div style={{ fontSize: 11, color: '#cbd5e1', marginTop: 3 }}>{w.description}</div>
                    {found && <div style={{ fontSize: 11, color: '#4ade80', marginTop: 3 }}>✓ 已收集</div>}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
