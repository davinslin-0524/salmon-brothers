import React, { useState } from 'react';
import { soundEngine } from '../game/audio';
import { CHARACTER_LIST, CHARACTERS, getPairSynergy, MAP_LAYOUTS, STAGES } from '../game/data';
import { CharacterId, MapLayoutChoice, PlayerProfile } from '../game/types';
import { PixelPortrait } from './PixelPortrait';
import { UpgradeShop } from './UpgradeShop';
import { WeaponCodex } from './WeaponCodex';

interface Props {
  profile: PlayerProfile;
  onProfileUpdate: (p: PlayerProfile) => void;
  onStartGame: (stageId: number, charId: CharacterId, partnerId: CharacterId, mapLayout: MapLayoutChoice) => void;
  onResumeMidRun: () => void;
  onLogout: () => void;
}

type Tab = 'play' | 'shop' | 'codex' | 'records';

function formatTime(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export const LobbyScreen: React.FC<Props> = ({
  profile,
  onProfileUpdate,
  onStartGame,
  onResumeMidRun,
  onLogout,
}) => {
  const [tab, setTab] = useState<Tab>('play');
  const [selectedChar, setSelectedChar] = useState<CharacterId>('lin_salmon');
  const [selectedPartner, setSelectedPartner] = useState<CharacterId>('lin_enyu');
  const [selectedStage, setSelectedStage] = useState<number>(1);
  const [selectedLayout, setSelectedLayout] = useState<MapLayoutChoice>('random');
  const [bgmMuted, setBgmMuted] = useState(soundEngine.bgmMuted);
  const [sfxMuted, setSfxMuted] = useState(soundEngine.sfxMuted);

  const handleSelectChar = (id: CharacterId) => {
    setSelectedChar(id);
    if (selectedPartner === id) {
      const other = CHARACTER_LIST.find((c) => c.id !== id)!;
      setSelectedPartner(other.id);
    }
  };

  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        background:
          'linear-gradient(180deg, #16221c 0%, #14171f 55%, #11131a 100%)',
      }}
    >
      {/* Top Bar */}
      <div
        className="mc-panel"
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '12px 20px',
          borderTop: 0,
          borderLeft: 0,
          borderRight: 0,
          flexWrap: 'wrap',
          gap: 10,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <span
            style={{
              fontSize: 22,
              fontWeight: 900,
              color: '#facc15',
              textShadow: '2px 2px 0 #0c0e14',
            }}
          >
            鮭魚兄弟雙人成行
          </span>
          <span style={{ fontSize: 13, color: '#94a3b8' }}>
            存檔玩家：<strong style={{ color: '#f8fafc' }}>{profile.username}</strong>
          </span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <div style={{ color: '#facc15', fontWeight: 900, fontSize: 15 }}>🪙 {profile.gold} G</div>
          <div style={{ color: '#4ade80', fontSize: 13 }}>擊殺：{profile.total_kills}</div>
          {profile.dino_kills > 0 && (
            <div style={{ color: '#f87171', fontSize: 13 }}>🦖 屠龍：{profile.dino_kills}</div>
          )}
          <button
            className={`mc-btn ${bgmMuted ? '' : 'mc-btn-cyan'}`}
            style={{ padding: '6px 10px', fontSize: 12 }}
            onClick={() => setBgmMuted(soundEngine.toggleBgm())}
          >
            {bgmMuted ? '🎵 音樂：關' : '🎵 音樂：開'}
          </button>
          <button
            className={`mc-btn ${sfxMuted ? '' : 'mc-btn-green'}`}
            style={{ padding: '6px 10px', fontSize: 12 }}
            onClick={() => setSfxMuted(soundEngine.toggleSfx())}
          >
            {sfxMuted ? '🔇 音效：關' : '🔊 音效：開'}
          </button>
          <button className="mc-btn" style={{ padding: '6px 12px', fontSize: 12 }} onClick={onLogout}>
            切換帳號
          </button>
        </div>
      </div>

      {/* Nav Tabs */}
      <div style={{ display: 'flex', gap: 8, padding: '14px 20px 0' }}>
        <button
          className={`mc-btn ${tab === 'play' ? 'mc-btn-green' : ''}`}
          onClick={() => setTab('play')}
        >
          ⚔️ 出發冒險
        </button>
        <button
          className={`mc-btn ${tab === 'shop' ? 'mc-btn-gold' : ''}`}
          onClick={() => setTab('shop')}
        >
          🛒 永久成長商店
        </button>
        <button
          className={`mc-btn ${tab === 'codex' ? 'mc-btn-cyan' : ''}`}
          onClick={() => setTab('codex')}
        >
          📖 武器融合圖鑑
        </button>
        <button
          className={`mc-btn ${tab === 'records' ? 'mc-btn-cyan' : ''}`}
          onClick={() => setTab('records')}
        >
          🏆 歷史戰績
        </button>
      </div>

      {/* Main Content */}
      <div className="mc-scroll" style={{ flex: 1, padding: 20 }}>
        {tab === 'play' && (
          <div style={{ maxWidth: 1120, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 18 }}>
            {/* Mid-run resume banner */}
            {profile.has_mid_run_save && (
              <div
                className="mc-panel"
                style={{
                  padding: '14px 18px',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  background: '#1e3a5f',
                  borderColor: '#38bdf8',
                  flexWrap: 'wrap',
                  gap: 10,
                }}
              >
                <div>
                  <div style={{ fontWeight: 900, color: '#7dd3fc', fontSize: 15 }}>
                    💾 偵測到上次的局中暫停存檔！
                  </div>
                  <div style={{ fontSize: 12, color: '#cbd5e1', marginTop: 2 }}>
                    你可以直接接著上次的武器、血量與關卡時間繼續戰鬥。
                  </div>
                </div>
                <button className="mc-btn mc-btn-cyan" onClick={onResumeMidRun}>
                  ▶ 繼續上次戰局
                </button>
              </div>
            )}

            {/* Step 1: Select Main Character */}
            <div>
              <h3 style={{ margin: '0 0 10px', color: '#facc15', fontSize: 16 }}>
                1. 選擇主控角色（WASD 移動、自動索敵射擊）
              </h3>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))', gap: 12 }}>
                {CHARACTER_LIST.map((c) => {
                  const active = selectedChar === c.id;
                  return (
                    <div
                      key={c.id}
                      className="mc-panel"
                      onClick={() => handleSelectChar(c.id)}
                      style={{
                        padding: 14,
                        cursor: 'pointer',
                        borderColor: active ? '#facc15' : '#0c0e14',
                        background: active ? '#2e384d' : '#232836',
                        display: 'flex',
                        gap: 12,
                        alignItems: 'center',
                      }}
                    >
                      <PixelPortrait kind="character" id={c.id} size={62} />
                      <div style={{ flex: 1 }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <span style={{ fontWeight: 900, fontSize: 17, color: c.primaryColor }}>
                            {c.name}
                          </span>
                          <span style={{ fontSize: 11, color: '#cbd5e1' }}>{c.title}</span>
                        </div>
                        <div style={{ fontSize: 12, color: '#94a3b8', marginTop: 3 }}>{c.personality}</div>
                        <div
                          style={{
                            display: 'grid',
                            gridTemplateColumns: '1fr 1fr',
                            gap: '4px 10px',
                            marginTop: 7,
                            padding: '6px 8px',
                            background: 'rgba(15, 23, 42, 0.55)',
                            border: '1px solid rgba(148, 163, 184, 0.18)',
                            fontSize: 11,
                          }}
                        >
                          {[
                            {
                              label: '❤️ 血量',
                              value: `${c.baseHp}`,
                              pct: Math.min(100, Math.round((c.baseHp / 15) * 100)),
                              color: '#f87171',
                            },
                            {
                              label: '⚔️ 攻擊',
                              value: `${c.baseAttackPct}%`,
                              pct: Math.min(100, Math.round(((c.baseAttackPct - 80) / 40) * 100)),
                              color: '#fb923c',
                            },
                            {
                              label: '🛡️ 防禦',
                              value: `${c.baseDefense}%`,
                              pct: Math.min(100, Math.round((c.baseDefense / 30) * 100)),
                              color: '#38bdf8',
                            },
                            {
                              label: '👟 移速',
                              value: `${c.baseSpeedPct}%`,
                              pct: Math.min(100, Math.round(((c.baseSpeedPct - 75) / 40) * 100)),
                              color: '#4ade80',
                            },
                          ].map((st) => (
                            <div key={st.label}>
                              <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700 }}>
                                <span style={{ color: '#cbd5e1' }}>{st.label}</span>
                                <span style={{ color: st.color }}>{st.value}</span>
                              </div>
                              <div
                                style={{
                                  height: 4,
                                  background: 'rgba(255,255,255,0.1)',
                                  marginTop: 2,
                                  overflow: 'hidden',
                                }}
                              >
                                <div
                                  style={{
                                    width: `${Math.max(10, st.pct)}%`,
                                    height: '100%',
                                    background: st.color,
                                  }}
                                />
                              </div>
                            </div>
                          ))}
                        </div>
                        <div style={{ fontSize: 12, color: '#fde047', marginTop: 6, fontWeight: 700 }}>
                          ★ {c.specialText}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Step 2: Select AI Partner */}
            <div>
              <h3 style={{ margin: '0 0 10px', color: '#38bdf8', fontSize: 16 }}>
                2. 選擇 AI 同行夥伴（雙人成行並肩作戰！）
              </h3>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))', gap: 12 }}>
                {CHARACTER_LIST.filter((c) => c.id !== selectedChar).map((c) => {
                  const active = selectedPartner === c.id;
                  return (
                    <div
                      key={c.id}
                      className="mc-panel"
                      onClick={() => setSelectedPartner(c.id)}
                      style={{
                        padding: 12,
                        cursor: 'pointer',
                        borderColor: active ? '#38bdf8' : '#0c0e14',
                        background: active ? '#223447' : '#232836',
                        display: 'flex',
                        gap: 12,
                        alignItems: 'center',
                      }}
                    >
                      <PixelPortrait kind="character" id={c.id} size={50} />
                      <div style={{ flex: 1 }}>
                        <div style={{ fontWeight: 900, fontSize: 15, color: c.primaryColor }}>
                          {c.name}（AI 夥伴）
                        </div>
                        <div style={{ fontSize: 12, color: '#bae6fd', marginTop: 4 }}>{c.partnerText}</div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Live Duo Synergy Bonus Preview */}
            {(() => {
              const syn = getPairSynergy(selectedChar, selectedPartner);
              return (
                <div
                  className="mc-panel"
                  style={{
                    padding: '10px 14px',
                    borderLeft: `6px solid ${syn.color}`,
                    background: 'rgba(30, 41, 59, 0.9)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    flexWrap: 'wrap',
                    gap: 8,
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <span style={{ fontSize: 22 }}>{syn.icon}</span>
                    <div>
                      <div style={{ fontWeight: 900, fontSize: 14, color: syn.color }}>
                        ✨ 雙人羈絆啟動：【{syn.name}】（{CHARACTERS[selectedChar].name} ＋ {CHARACTERS[selectedPartner].name}）
                      </div>
                      <div style={{ fontSize: 12, color: '#e2e8f0', marginTop: 2 }}>{syn.description}</div>
                    </div>
                  </div>
                </div>
              );
            })()}

            {/* Step 3: Select Stage */}
            <div>
              <h3 style={{ margin: '0 0 10px', color: '#4ade80', fontSize: 16 }}>
                3. 選擇麥塊生態關卡（每關 15 分鐘，時間到恐龍清場！）
              </h3>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))', gap: 12 }}>
                {STAGES.map((st) => {
                  const unlocked = profile.unlocked_stages.includes(st.id);
                  const active = selectedStage === st.id;
                  return (
                    <div
                      key={st.id}
                      className="mc-panel"
                      onClick={() => unlocked && setSelectedStage(st.id)}
                      style={{
                        padding: 14,
                        cursor: unlocked ? 'pointer' : 'not-allowed',
                        opacity: unlocked ? 1 : 0.5,
                        borderColor: active ? st.themeColor : '#0c0e14',
                        borderTop: `6px solid ${st.themeColor}`,
                        background: active ? '#2c3345' : '#232836',
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span style={{ fontWeight: 900, fontSize: 16, color: '#f8fafc' }}>{st.name}</span>
                        <span style={{ fontSize: 11, color: unlocked ? '#4ade80' : '#f87171' }}>
                          {unlocked ? `金幣 x${st.goldMult}` : '🔒 通過前一關解鎖'}
                        </span>
                      </div>
                      <div style={{ fontSize: 12, color: '#cbd5e1', marginTop: 6 }}>{st.description}</div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Step 4: Select Map Layout Shape (10x Expanded 80,000x80,000 World!) */}
            <div>
              <h3 style={{ margin: '0 0 10px', color: '#c084fc', fontSize: 16 }}>
                4. 選擇地圖地形形狀（再擴大 10 倍・80,000 × 80,000 超巨型戰場！）
              </h3>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(165px, 1fr))', gap: 10 }}>
                <div
                  className="mc-panel"
                  onClick={() => setSelectedLayout('random')}
                  style={{
                    padding: '10px 12px',
                    cursor: 'pointer',
                    borderColor: selectedLayout === 'random' ? '#facc15' : '#0c0e14',
                    background: selectedLayout === 'random' ? '#312b4a' : '#232836',
                  }}
                >
                  <div style={{ fontWeight: 900, fontSize: 14, color: '#fde047' }}>🎲 隨機地形</div>
                  <div style={{ fontSize: 11, color: '#cbd5e1', marginTop: 4 }}>
                    每次開局隨機抽取十字、長條、X型、井字或巨環！
                  </div>
                </div>
                {MAP_LAYOUTS.map((ml) => {
                  const active = selectedLayout === ml.id;
                  return (
                    <div
                      key={ml.id}
                      className="mc-panel"
                      onClick={() => setSelectedLayout(ml.id)}
                      style={{
                        padding: '10px 12px',
                        cursor: 'pointer',
                        borderColor: active ? '#c084fc' : '#0c0e14',
                        background: active ? '#2f2747' : '#232836',
                      }}
                    >
                      <div style={{ fontWeight: 900, fontSize: 14, color: active ? '#e9d5ff' : '#f8fafc' }}>
                        {ml.icon} {ml.name}
                      </div>
                      <div style={{ fontSize: 11, color: '#cbd5e1', marginTop: 4 }}>{ml.description}</div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Launch Button */}
            <div style={{ display: 'flex', justifyContent: 'center', marginTop: 6 }}>
              <button
                className="mc-btn mc-btn-green"
                style={{ fontSize: 20, padding: '14px 48px', letterSpacing: 2 }}
                onClick={() => onStartGame(selectedStage, selectedChar, selectedPartner, selectedLayout)}
              >
                ▶ 開始雙人成行！（{CHARACTERS[selectedChar].name} ＋ {CHARACTERS[selectedPartner].name}）
              </button>
            </div>
          </div>
        )}

        {tab === 'shop' && (
          <div style={{ maxWidth: 1020, margin: '0 auto' }}>
            <UpgradeShop profile={profile} onProfileUpdate={onProfileUpdate} />
          </div>
        )}

        {tab === 'codex' && (
          <div style={{ maxWidth: 1060, margin: '0 auto' }}>
            <WeaponCodex discovered={profile.discovered_weapons} />
          </div>
        )}

        {tab === 'records' && (
          <div style={{ maxWidth: 960, margin: '0 auto' }}>
            <h3 style={{ margin: '0 0 12px', color: '#facc15', fontSize: 18 }}>最近 15 場冒險紀錄</h3>
            {profile.recent_records.length === 0 ? (
              <div className="mc-panel" style={{ padding: 24, textAlign: 'center', color: '#94a3b8' }}>
                還沒有冒險紀錄，快去挑戰第一關像素草原吧！
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {profile.recent_records.map((r, idx) => (
                  <div
                    key={idx}
                    className="mc-panel"
                    style={{
                      padding: '10px 14px',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      flexWrap: 'wrap',
                      gap: 10,
                    }}
                  >
                    <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
                      <span
                        style={{
                          padding: '2px 8px',
                          background: r.cleared ? '#166534' : '#7f1d1d',
                          color: r.cleared ? '#86efac' : '#fca5a5',
                          fontSize: 12,
                          fontWeight: 800,
                        }}
                      >
                        {r.cleared ? '通關' : '陣亡'}
                      </span>
                      <strong>第 {r.stage_id} 關</strong>
                      <span style={{ color: '#cbd5e1', fontSize: 13 }}>
                        {CHARACTERS[r.character_id]?.name} ＋ {CHARACTERS[r.partner_id]?.name}
                      </span>
                      {r.killed_dino ? <span style={{ color: '#facc15', fontSize: 12 }}>🦖 屠龍成功!</span> : null}
                    </div>
                    <div style={{ display: 'flex', gap: 16, fontSize: 13 }}>
                      <span>⏱ {formatTime(r.survived_seconds)}</span>
                      <span>💀 {r.kills} 殺</span>
                      <span style={{ color: '#facc15' }}>🪙 +{r.gold_earned}G</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
