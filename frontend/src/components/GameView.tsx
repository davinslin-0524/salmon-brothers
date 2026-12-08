import React, { useEffect, useRef, useState } from 'react';
import { finishRun, saveMidRun } from '../api';
import { soundEngine } from '../game/audio';
import {
  canFuseWeapons,
  CHARACTERS,
  ITEMS,
  MAX_WEAPON_SLOTS,
  STAGE_DURATION_SECONDS,
  STAGES,
  WEAPONS,
} from '../game/data';
import { GameEngine } from '../game/engine';
import {
  CharacterId,
  HudSnapshot,
  PlayerProfile,
  SerializableMidRunState,
} from '../game/types';
import { PixelPortrait } from './PixelPortrait';

interface Props {
  profile: PlayerProfile;
  stageId: number;
  characterId: CharacterId;
  partnerId: CharacterId;
  restoredState?: SerializableMidRunState | null;
  onExitToLobby: (updatedProfile?: PlayerProfile) => void;
}

function formatClock(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export const GameView: React.FC<Props> = ({
  profile,
  stageId,
  characterId,
  partnerId,
  restoredState,
  onExitToLobby,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<GameEngine | null>(null);
  const [hud, setHud] = useState<HudSnapshot | null>(null);
  const [selectedWeaponIdx, setSelectedWeaponIdx] = useState<number | null>(null);
  const [muted, setMuted] = useState(soundEngine.muted);
  const [saving, setSaving] = useState(false);
  const [saveFeedback, setSaveFeedback] = useState<string | null>(null);
  const [committing, setCommitting] = useState(false);

  const actualStageId = restoredState ? restoredState.stageId : stageId;
  const actualCharId = restoredState ? restoredState.characterId : characterId;
  const actualPartnerId = restoredState ? restoredState.partnerId : partnerId;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener('resize', resize);

    const engine = new GameEngine(canvas, {
      stageId: actualStageId,
      characterId: actualCharId,
      partnerId: actualPartnerId,
      upgrades: profile.upgrades,
      restoredState,
      onHudUpdate: (snapshot) => setHud(snapshot),
    });
    engineRef.current = engine;
    engine.start();

    return () => {
      window.removeEventListener('resize', resize);
      engine.destroy();
      engineRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleWeaponSlotClick = (idx: number) => {
    if (!hud || !engineRef.current) return;
    if (!hud.weapons[idx]) {
      setSelectedWeaponIdx(null);
      return;
    }
    if (selectedWeaponIdx === null) {
      setSelectedWeaponIdx(idx);
      return;
    }
    if (selectedWeaponIdx === idx) {
      setSelectedWeaponIdx(null);
      return;
    }
    const fused = engineRef.current.fuseWeaponSlots(selectedWeaponIdx, idx);
    if (fused) {
      setSelectedWeaponIdx(null);
    } else {
      setSelectedWeaponIdx(idx);
    }
  };

  const handleSaveAndQuit = async () => {
    if (!engineRef.current) return;
    setSaving(true);
    setSaveFeedback(null);
    try {
      const state = engineRef.current.serialize();
      await saveMidRun(state);
      setSaveFeedback('已成功存檔！正在返回大廳...');
      setTimeout(() => {
        onExitToLobby({ ...profile, has_mid_run_save: true });
      }, 450);
    } catch (e) {
      setSaveFeedback(e instanceof Error ? e.message : '存檔失敗');
      setSaving(false);
    }
  };

  const handleFinishCommit = async () => {
    if (!hud || committing) return;
    setCommitting(true);
    try {
      const updated = await finishRun({
        stage_id: actualStageId,
        character_id: actualCharId,
        partner_id: actualPartnerId,
        survived_seconds: Math.floor(hud.elapsedSeconds),
        kills: hud.kills,
        gold_earned: hud.gold,
        cleared: hud.stageCleared,
        killed_dino: hud.dinoKilled,
        discovered_weapons: hud.discoveredWeapons,
      });
      onExitToLobby(updated);
    } catch {
      onExitToLobby();
    }
  };

  const stageDef = STAGES[actualStageId - 1] || STAGES[0];

  return (
    <div
      style={{
        position: 'relative',
        width: '100vw',
        height: '100dvh',
        overflow: 'hidden',
        touchAction: 'none',
      }}
    >
      <canvas
        ref={canvasRef}
        style={{ display: 'block', width: '100%', height: '100%', touchAction: 'none' }}
      />

      {hud && (
        <>
          {/* Compact Top-Only Unified HUD Bar (Zero obstruction on bottom/center battlefield!) */}
          <div
            style={{
              position: 'absolute',
              top: 0,
              left: 0,
              right: 0,
              background: 'rgba(15, 19, 28, 0.86)',
              borderBottom: '3px solid #0c0e14',
              padding: '6px 10px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 10,
              flexWrap: 'wrap',
              zIndex: 10,
            }}
          >
            {/* Left: Compact Player Stats + HP/XP + Ult */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <div style={{ minWidth: 175 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, fontWeight: 900 }}>
                  <span style={{ color: CHARACTERS[actualCharId].primaryColor }}>
                    {CHARACTERS[actualCharId].name} Lv.{hud.level}
                  </span>
                  <span style={{ color: '#ef4444' }}>
                    ♥ {hud.hp}/{hud.maxHp}
                  </span>
                </div>
                <div style={{ height: 8, background: '#111827', border: '1px solid #000', marginTop: 2 }}>
                  <div
                    style={{
                      width: `${Math.max(0, Math.min(100, (hud.hp / Math.max(1, hud.maxHp)) * 100))}%`,
                      height: '100%',
                      background: hud.invincibleTimer > 0 ? '#facc15' : '#ef4444',
                    }}
                  />
                </div>
                <div style={{ height: 5, background: '#111827', border: '1px solid #000', marginTop: 2 }}>
                  <div
                    style={{
                      width: `${Math.max(0, Math.min(100, (hud.xp / Math.max(1, hud.xpToNext)) * 100))}%`,
                      height: '100%',
                      background: '#34d399',
                    }}
                  />
                </div>
                <div style={{ display: 'flex', gap: 10, fontSize: 11, marginTop: 2 }}>
                  <span style={{ color: '#facc15', fontWeight: 800 }}>🪙 {hud.gold}G</span>
                  <span style={{ color: '#cbd5e1' }}>💀 {hud.kills}</span>
                  {hud.invincibleTimer > 0 && (
                    <span style={{ color: '#facc15', fontWeight: 900 }}>★{hud.invincibleTimer.toFixed(0)}s</span>
                  )}
                  {hud.freezeTimer > 0 && (
                    <span style={{ color: '#7dd3fc', fontWeight: 900 }}>❄{hud.freezeTimer.toFixed(0)}s</span>
                  )}
                </div>
              </div>

              {/* Lin Enyu Active Ultimate (compact in top bar) */}
              {hud.hasActiveUlt && (
                <button
                  className={`mc-btn ${hud.ultCooldown <= 0 ? 'mc-btn-cyan' : ''}`}
                  disabled={hud.ultCooldown > 0}
                  onClick={() => engineRef.current?.triggerUltimate()}
                  style={{ padding: '5px 8px', fontSize: 11, lineHeight: 1.2 }}
                  title="空白鍵 Space 施放林恩宇大招：清除全場小怪"
                >
                  {hud.ultCooldown <= 0 ? '😭 爆哭大招\n[Space]' : `😭 ${hud.ultCooldown.toFixed(1)}s`}
                </button>
              )}
            </div>

            {/* Center: Stage Timer + 3-Min Wave Tier + Dino Bar */}
            <div style={{ textAlign: 'center', minWidth: 165 }}>
              <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'center', gap: 6 }}>
                <span
                  style={{
                    fontSize: 20,
                    fontWeight: 900,
                    color: hud.dinoActive ? '#fca5a5' : '#f8fafc',
                    letterSpacing: 1,
                  }}
                >
                  {formatClock(hud.elapsedSeconds)}
                </span>
                <span style={{ fontSize: 11, color: '#94a3b8' }}>/ {formatClock(STAGE_DURATION_SECONDS)}</span>
              </div>
              <div style={{ fontSize: 11, color: hud.dinoActive ? '#f87171' : '#fde047', fontWeight: 800 }}>
                {hud.dinoActive && !hud.dinoKilled
                  ? `🦖 清場恐龍 HP: ${hud.dinoHp}`
                  : `${stageDef.name.split('：')[1]}・${hud.waveName}`}
              </div>
            </div>

            {/* Right: Top 8 Weapon Slots + Top 3 Item Slots + Utility Buttons */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              {/* 8 Weapon Slots (Compact Top Row, Click 2 to Fuse!) */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                <div style={{ fontSize: 10, color: selectedWeaponIdx !== null ? '#fde047' : '#94a3b8', display: 'flex', justifyContent: 'space-between' }}>
                  <span>武器 ({hud.weapons.length}/{MAX_WEAPON_SLOTS})</span>
                  <span>{selectedWeaponIdx !== null ? '點亮起格融合!' : '點兩格融合'}</span>
                </div>
                <div style={{ display: 'flex', gap: 4 }}>
                  {Array.from({ length: MAX_WEAPON_SLOTS }).map((_, i) => {
                    const w = hud.weapons[i];
                    const isSelected = selectedWeaponIdx === i;
                    let canFuseWithSelected = false;
                    let isSuperFuse = false;
                    if (selectedWeaponIdx !== null && selectedWeaponIdx !== i && w && hud.weapons[selectedWeaponIdx]) {
                      const check = canFuseWeapons(hud.weapons[selectedWeaponIdx], w);
                      canFuseWithSelected = check.canFuse;
                      isSuperFuse = Boolean(check.isSuper);
                    }

                    return (
                      <div
                        key={i}
                        onClick={() => handleWeaponSlotClick(i)}
                        className={canFuseWithSelected ? 'fuse-highlight' : ''}
                        title={
                          w
                            ? `${WEAPONS[w.id].name} Lv.${w.level} [${WEAPONS[w.id].styleTag}]\n${WEAPONS[w.id].description}`
                            : '空武器格'
                        }
                        style={{
                          width: 38,
                          height: 40,
                          background: isSelected ? '#3b4d70' : '#151924',
                          border: `2px solid ${
                            isSelected
                              ? '#38bdf8'
                              : canFuseWithSelected
                              ? '#facc15'
                              : w && WEAPONS[w.id].isSuper
                              ? '#eab308'
                              : '#334155'
                          }`,
                          display: 'flex',
                          flexDirection: 'column',
                          alignItems: 'center',
                          justifyContent: 'center',
                          cursor: w ? 'pointer' : 'default',
                          position: 'relative',
                        }}
                      >
                        {w ? (
                          <>
                            <PixelPortrait kind="weapon" id={w.id} size={24} />
                            <div
                              style={{
                                fontSize: 9,
                                fontWeight: 900,
                                color: w.level >= 10 ? '#facc15' : '#e2e8f0',
                                lineHeight: 1,
                              }}
                            >
                              L{w.level}
                            </div>
                            {canFuseWithSelected && (
                              <div
                                style={{
                                  position: 'absolute',
                                  bottom: -11,
                                  background: isSuperFuse ? '#ec4899' : '#eab308',
                                  color: '#111',
                                  fontSize: 8,
                                  fontWeight: 900,
                                  padding: '0 3px',
                                  zIndex: 5,
                                }}
                              >
                                {isSuperFuse ? '超武' : '融合'}
                              </div>
                            )}
                          </>
                        ) : (
                          <span style={{ fontSize: 9, color: '#475569' }}>{i + 1}</span>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* 3 Item Slots (Compact Top Row) */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                <div style={{ fontSize: 10, color: '#94a3b8' }}>道具 [1/2/3]</div>
                <div style={{ display: 'flex', gap: 4 }}>
                  {[0, 1, 2].map((i) => {
                    const itemId = hud.items[i];
                    return (
                      <div
                        key={i}
                        onClick={() => engineRef.current?.useItemSlot(i)}
                        title={itemId ? `${ITEMS[itemId].name}：${ITEMS[itemId].description}` : '空道具格（打怪隨機掉落）'}
                        style={{
                          width: 40,
                          height: 40,
                          background: '#151924',
                          border: `2px solid ${itemId ? ITEMS[itemId].color : '#334155'}`,
                          display: 'flex',
                          flexDirection: 'column',
                          alignItems: 'center',
                          justifyContent: 'center',
                          cursor: itemId ? 'pointer' : 'default',
                          position: 'relative',
                        }}
                      >
                        <span style={{ position: 'absolute', top: 1, left: 2, fontSize: 8, color: '#94a3b8' }}>
                          {i + 1}
                        </span>
                        {itemId ? (
                          <>
                            <PixelPortrait kind="item" id={itemId} size={22} />
                            <div style={{ fontSize: 8, color: '#f8fafc', fontWeight: 800, lineHeight: 1 }}>
                              {ITEMS[itemId].shortName}
                            </div>
                          </>
                        ) : (
                          <span style={{ fontSize: 9, color: '#475569' }}>空</span>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Controls */}
              <div style={{ display: 'flex', gap: 4 }}>
                <button
                  className="mc-btn"
                  style={{ padding: '5px 8px', fontSize: 11 }}
                  onClick={() => engineRef.current?.toggleSpeed()}
                  title="切換遊戲倍速"
                >
                  ⏩{hud.speedMult}x
                </button>
                <button
                  className="mc-btn"
                  style={{ padding: '5px 8px', fontSize: 11 }}
                  onClick={() => {
                    const m = soundEngine.toggleMute();
                    setMuted(m);
                    if (!m) soundEngine.startBgm(actualStageId);
                  }}
                >
                  {muted ? '🔇' : '🔊'}
                </button>
                <button
                  className="mc-btn mc-btn-gold"
                  style={{ padding: '5px 9px', fontSize: 11 }}
                  onClick={() => engineRef.current?.setPaused(!hud.paused)}
                >
                  ⏸ 暫停
                </button>
              </div>
            </div>
          </div>

          {/* Center Banner Notification (below top bar) */}
          {hud.bannerMessage && (
            <div
              style={{
                position: 'absolute',
                top: 76,
                left: '50%',
                transform: 'translateX(-50%)',
                background: 'rgba(15, 23, 42, 0.92)',
                border: '3px solid #facc15',
                padding: '7px 18px',
                fontWeight: 900,
                fontSize: 14,
                color: '#fef08a',
                pointerEvents: 'none',
                textAlign: 'center',
                maxWidth: '90vw',
                zIndex: 12,
              }}
            >
              {hud.bannerMessage}
            </div>
          )}

          {/* 3-Choose-1 Level Up Modal */}
          {hud.levelUpChoices && !hud.gameOver && (
            <div
              style={{
                position: 'absolute',
                inset: 0,
                background: 'rgba(0,0,0,0.72)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                padding: 20,
                zIndex: 20,
              }}
            >
              <div className="mc-panel" style={{ maxWidth: 820, width: '100%', padding: 24 }}>
                <h2 style={{ margin: 0, textAlign: 'center', color: '#facc15', fontSize: 24 }}>
                  ⬆ 升級！Lv.{hud.level}（血量 +1♥）— 武器 3 選 1
                </h2>
                <div style={{ textAlign: 'center', fontSize: 13, color: '#94a3b8', marginTop: 6, marginBottom: 18 }}>
                  {actualCharId === 'lin_salmon'
                    ? '✨ 林鮭魚被動發動：所有拿到的武器自動 +1 級！'
                    : '選取新武器放入上方武器格，點選上方兩把武器即可兩兩融合升級或合成超武！'}
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 14 }}>
                  {hud.levelUpChoices.map((ch) => {
                    const w = WEAPONS[ch.weaponId];
                    const canFuseNow =
                      !ch.isBonusGold &&
                      hud.weapons.some((owned) => canFuseWeapons(owned, { id: ch.weaponId, level: ch.displayLevel }).canFuse);

                    return (
                      <div
                        key={ch.uid}
                        className="mc-panel"
                        onClick={() => engineRef.current?.chooseLevelUpWeapon(ch.uid)}
                        style={{
                          padding: 16,
                          cursor: 'pointer',
                          background: '#2a3142',
                          borderColor: canFuseNow ? '#facc15' : '#0c0e14',
                          display: 'flex',
                          flexDirection: 'column',
                          alignItems: 'center',
                          textAlign: 'center',
                          gap: 8,
                        }}
                      >
                        {ch.isBonusGold ? (
                          <>
                            <div style={{ fontSize: 38 }}>🪙</div>
                            <div style={{ fontWeight: 900, fontSize: 17, color: '#facc15' }}>
                              家族補給包
                            </div>
                            <div style={{ fontSize: 13, color: '#cbd5e1' }}>
                              獲得 +{ch.goldAmount} 金幣，並額外回復 2 滴血量！
                            </div>
                          </>
                        ) : (
                          <>
                            <PixelPortrait kind="weapon" id={ch.weaponId} size={56} />
                            <div style={{ fontWeight: 900, fontSize: 16, color: w.color }}>
                              {w.name} <span style={{ color: '#fde047' }}>Lv.{ch.displayLevel}</span>
                            </div>
                            <div style={{ fontSize: 11, color: '#38bdf8', fontWeight: 700 }}>[{w.styleTag}]</div>
                            <div style={{ fontSize: 12, color: '#cbd5e1' }}>{w.description}</div>
                            {canFuseNow && (
                              <div
                                style={{
                                  marginTop: 4,
                                  padding: '2px 8px',
                                  background: '#854d0e',
                                  color: '#fef08a',
                                  fontSize: 11,
                                  fontWeight: 800,
                                }}
                              >
                                ⚡ 可與上方現有武器融合！
                              </div>
                            )}
                          </>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* Pause & Mid-Run Save Modal */}
          {hud.paused && !hud.gameOver && !hud.levelUpChoices && (
            <div
              style={{
                position: 'absolute',
                inset: 0,
                background: 'rgba(0,0,0,0.72)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                zIndex: 25,
              }}
            >
              <div className="mc-panel" style={{ width: 380, padding: 24, textAlign: 'center' }}>
                <h2 style={{ margin: '0 0 8px', color: '#facc15' }}>⏸ 遊戲暫停</h2>
                <div style={{ fontSize: 13, color: '#cbd5e1', marginBottom: 18 }}>
                  存活時間 {formatClock(hud.elapsedSeconds)}・{hud.waveName}・金錢 {hud.gold} G
                </div>
                {saveFeedback && (
                  <div style={{ fontSize: 13, color: '#4ade80', marginBottom: 12 }}>{saveFeedback}</div>
                )}
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  <button
                    className="mc-btn mc-btn-green"
                    onClick={() => engineRef.current?.setPaused(false)}
                  >
                    ▶ 繼續戰鬥
                  </button>
                  <button
                    className="mc-btn mc-btn-cyan"
                    disabled={saving}
                    onClick={handleSaveAndQuit}
                  >
                    {saving ? '存檔中...' : '💾 暫停存檔並返回大廳（下次續玩）'}
                  </button>
                  <button
                    className="mc-btn mc-btn-red"
                    onClick={handleFinishCommit}
                    disabled={committing}
                  >
                    🏁 立即結算本局金錢並回大廳
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Game Over / Stage Clear Summary Modal */}
          {hud.gameOver && (
            <div
              style={{
                position: 'absolute',
                inset: 0,
                background: 'rgba(0,0,0,0.8)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                zIndex: 30,
              }}
            >
              <div className="mc-panel" style={{ width: 440, padding: 26, textAlign: 'center' }}>
                <h2
                  style={{
                    margin: 0,
                    fontSize: 26,
                    color: hud.stageCleared ? '#4ade80' : '#f87171',
                  }}
                >
                  {hud.stageCleared ? '🎉 關卡突破結算！' : '💀 冒險結束'}
                </h2>
                <div style={{ color: '#cbd5e1', fontSize: 14, marginTop: 8 }}>{hud.gameOverReason}</div>

                <div
                  className="mc-panel"
                  style={{
                    margin: '18px 0',
                    padding: 14,
                    background: '#161b26',
                    display: 'grid',
                    gridTemplateColumns: '1fr 1fr',
                    gap: 10,
                    fontSize: 14,
                  }}
                >
                  <div>存活時間：<strong>{formatClock(hud.elapsedSeconds)}</strong></div>
                  <div>擊殺怪物：<strong>{hud.kills}</strong></div>
                  <div>到達波次：<strong>{hud.waveName}</strong></div>
                  <div style={{ color: '#facc15' }}>帶回金錢：<strong>+{hud.gold} G</strong></div>
                </div>

                {hud.stageCleared && actualStageId < 3 && (
                  <div style={{ color: '#86efac', fontSize: 13, marginBottom: 14, fontWeight: 800 }}>
                    🔓 已解鎖第 {actualStageId + 1} 關！
                  </div>
                )}

                <button
                  className="mc-btn mc-btn-gold"
                  style={{ width: '100%', fontSize: 16, padding: '12px 18px' }}
                  disabled={committing}
                  onClick={handleFinishCommit}
                >
                  {committing ? '寫入存檔中...' : '🪙 收下金錢並返回大廳升級'}
                </button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
};
