import React, { useState } from 'react';
import { buyUpgrade } from '../api';
import { UPGRADE_DEFS } from '../game/data';
import { PlayerProfile, UpgradeKey } from '../game/types';

interface Props {
  profile: PlayerProfile;
  onProfileUpdate: (p: PlayerProfile) => void;
}

export const UpgradeShop: React.FC<Props> = ({ profile, onProfileUpdate }) => {
  const [busyKey, setBusyKey] = useState<UpgradeKey | null>(null);
  const [msg, setMsg] = useState<string | null>(null);

  const handleBuy = async (key: UpgradeKey) => {
    setBusyKey(key);
    setMsg(null);
    try {
      const updated = await buyUpgrade(key);
      onProfileUpdate(updated);
      setMsg('強化成功！已自動存檔至後端資料庫');
    } catch (e) {
      setMsg(e instanceof Error ? e.message : '強化失敗');
    } finally {
      setBusyKey(null);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h3 style={{ margin: 0, color: '#facc15', fontSize: 18 }}>家族永久成長商店</h3>
          <div style={{ fontSize: 12, color: '#94a3b8', marginTop: 4 }}>
            通關與結算帶回的金錢會永久保留，每級所需金錢以 2 倍遞增，強化全角色能力並即時存檔。
          </div>
        </div>
        <div
          className="mc-panel"
          style={{ padding: '8px 16px', color: '#facc15', fontWeight: 900, fontSize: 18 }}
        >
          🪙 {profile.gold} G
        </div>
      </div>

      {msg && (
        <div
          style={{
            padding: '8px 12px',
            background: 'rgba(56,189,248,0.16)',
            border: '2px solid #38bdf8',
            fontSize: 13,
            color: '#bae6fd',
          }}
        >
          {msg}
        </div>
      )}

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))',
          gap: 12,
        }}
      >
        {UPGRADE_DEFS.map((u) => {
          const lv = profile.upgrades[u.key] || 0;
          const isMax = lv >= u.maxLevel;
          const cost = u.baseCost * Math.pow(2, lv);
          const canAfford = profile.gold >= cost;

          return (
            <div
              key={u.key}
              className="mc-panel"
              style={{
                padding: 14,
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                gap: 10,
                borderLeft: `6px solid ${u.color}`,
              }}
            >
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontWeight: 900, fontSize: 16, color: u.color }}>{u.name}</span>
                  <span style={{ fontSize: 12, color: '#e2e8f0', fontWeight: 700 }}>
                    Lv.{lv} / {u.maxLevel}
                  </span>
                </div>
                <div style={{ fontSize: 12, color: '#cbd5e1', marginTop: 6 }}>{u.description}</div>
                <div style={{ fontSize: 12, color: '#fde047', marginTop: 4 }}>{u.perLevelText}</div>

                <div style={{ display: 'flex', gap: 3, marginTop: 8 }}>
                  {Array.from({ length: u.maxLevel }).map((_, i) => (
                    <div
                      key={i}
                      style={{
                        flex: 1,
                        height: 6,
                        background: i < lv ? u.color : '#1e293b',
                        border: '1px solid #0c0e14',
                      }}
                    />
                  ))}
                </div>
              </div>

              <button
                className={`mc-btn ${isMax ? '' : canAfford ? 'mc-btn-green' : ''}`}
                disabled={isMax || !canAfford || busyKey === u.key}
                onClick={() => handleBuy(u.key)}
                style={{ width: '100%', padding: '8px 12px', fontSize: 13 }}
              >
                {isMax ? '已達滿級' : busyKey === u.key ? '強化中...' : `強化（🪙 ${cost} G）`}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
};
