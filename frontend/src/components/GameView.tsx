import React, { useEffect, useRef, useState } from 'react';
import { equipSkin, finishRun, saveMidRun } from '../api';
import { soundEngine } from '../game/audio';
import {
  canFuseWeapons,
  CHARACTERS,
  DEVIL_PACTS,
  ELEMENT_SETS,
  findSuperFusionResult,
  getCharacterSkinName,
  getDifficultyDef,
  getGoldenEggsForChar,
  ITEMS,
  MAX_BASE_WEAPON_LEVEL,
  MAX_WEAPON_SLOTS,
  PETS,
  RELICS,
  SKINS,
  STAGE_DURATION_SECONDS,
  STAGES,
  WEAPONS,
} from '../game/data';
import { GameEngine } from '../game/engine';
import {
  AwardedSkinDrop,
  CalamityId,
  CharacterId,
  DifficultyTier,
  HudSnapshot,
  MapLayoutChoice,
  PlayerProfile,
  SerializableMidRunState,
  SkinId,
} from '../game/types';
import { PixelPortrait } from './PixelPortrait';
import { WeaponCodex } from './WeaponCodex';

interface Props {
  profile: PlayerProfile;
  stageId: number;
  difficultyTier?: DifficultyTier;
  calamities?: CalamityId[];
  characterId: CharacterId;
  partnerId: CharacterId;
  skinId?: SkinId;
  partnerSkinId?: SkinId;
  mapLayout?: MapLayoutChoice;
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
  difficultyTier = 1,
  calamities = [],
  characterId,
  partnerId,
  skinId = 'classic',
  partnerSkinId = 'classic',
  mapLayout,
  restoredState,
  onExitToLobby,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<GameEngine | null>(null);
  const [hud, setHud] = useState<HudSnapshot | null>(null);
  const [selectedWeaponIdx, setSelectedWeaponIdx] = useState<number | null>(null);
  const [bgmMuted, setBgmMuted] = useState(soundEngine.bgmMuted);
  const [sfxMuted, setSfxMuted] = useState(soundEngine.sfxMuted);
  const [showCodex, setShowCodex] = useState(false);
  const [chestSpinning, setChestSpinning] = useState(false);
  const [spinTick, setSpinTick] = useState(0);
  const [saving, setSaving] = useState(false);
  const [saveFeedback, setSaveFeedback] = useState<string | null>(null);
  const [committing, setCommitting] = useState(false);
  const [clearSkinDrop, setClearSkinDrop] = useState<AwardedSkinDrop | null>(null);
  const [finishedProfile, setFinishedProfile] = useState<PlayerProfile | null>(null);
  const [equippingDrop, setEquippingDrop] = useState(false);
  const [viewportWidth, setViewportWidth] = useState<number>(() =>
    typeof window !== 'undefined' ? window.innerWidth : 1024
  );

  const actualStageId = restoredState ? restoredState.stageId : stageId;
  const actualDifficulty: DifficultyTier = restoredState?.difficultyTier ?? difficultyTier;
  const actualCalamities: CalamityId[] = restoredState?.calamities ?? calamities;
  const actualCharId = restoredState ? restoredState.characterId : characterId;
  const actualPartnerId = restoredState ? restoredState.partnerId : partnerId;
  const actualSkinId: SkinId = restoredState?.skinId ?? skinId;
  const actualPartnerSkinId: SkinId = restoredState?.partnerSkinId ?? partnerSkinId;

  useEffect(() => {
    if (!hud?.bossChestEvent) {
      setChestSpinning(false);
      return;
    }
    setChestSpinning(true);
    let tick = 0;
    const iv = window.setInterval(() => {
      tick++;
      setSpinTick(tick);
      if (tick >= 16) {
        window.clearInterval(iv);
        setChestSpinning(false);
      }
    }, 95);
    return () => window.clearInterval(iv);
  }, [hud?.bossChestEvent]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
      setViewportWidth(window.innerWidth);
    };
    resize();
    window.addEventListener('resize', resize);

    const activePet = profile.equipped_pet ?? '';
    const activePetLv = activePet ? profile.pet_levels?.[activePet] ?? 0 : 0;
    const engine = new GameEngine(canvas, {
      stageId: actualStageId,
      difficultyTier: actualDifficulty,
      calamities: actualCalamities,
      equippedRelics: profile.equipped_relics ?? [],
      equippedPet: activePet,
      petLevel: activePetLv,
      goldenEggs: getGoldenEggsForChar(profile, actualCharId),
      characterId: actualCharId,
      partnerId: actualPartnerId,
      skinId: actualSkinId,
      partnerSkinId: actualPartnerSkinId,
      mapLayout,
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
        difficulty_tier: hud.difficultyTier,
        character_id: actualCharId,
        partner_id: actualPartnerId,
        survived_seconds: Math.floor(hud.elapsedSeconds),
        kills: hud.kills,
        gold_earned: hud.gold,
        cleared: hud.stageCleared,
        killed_dino: hud.dinoKilled,
        mini_boss_kills: hud.miniBossKills,
        calamity_count: hud.activeCalamities.length,
        discovered_weapons: hud.discoveredWeapons,
      });
      if (updated.awarded_skin) {
        soundEngine.playBossChest();
        setFinishedProfile(updated);
        setClearSkinDrop(updated.awarded_skin);
        setCommitting(false);
        return;
      }
      onExitToLobby(updated);
    } catch {
      onExitToLobby();
    }
  };

  const handleEquipAwardedSkinAndExit = async () => {
    if (!clearSkinDrop || equippingDrop) return;
    setEquippingDrop(true);
    try {
      const updated = await equipSkin(clearSkinDrop.character_id, clearSkinDrop.skin_id);
      onExitToLobby(updated);
    } catch {
      onExitToLobby(finishedProfile ?? undefined);
    }
  };

  const stageDef = STAGES[actualStageId - 1] || STAGES[0];
  const diffDef = getDifficultyDef(hud?.difficultyTier ?? actualDifficulty);

  // Responsive HUD sizing: scales smoothly across Phone (<640px), iPad/Tablet (640-1099px), and Desktop (1100px+)!
  const isPhone = viewportWidth < 640;
  const isTablet = viewportWidth >= 640 && viewportWidth < 1100;
  const hpBoxWidth = isPhone
    ? Math.max(126, Math.min(185, Math.round(viewportWidth * 0.35)))
    : isTablet
    ? Math.round(170 + ((viewportWidth - 640) / 460) * 60)
    : Math.min(265, Math.round(230 + (viewportWidth - 1100) * 0.08));
  const hpFontSize = isPhone ? 11 : isTablet ? 13 : 15;
  const subFontSize = isPhone ? 9.5 : isTablet ? 11 : 12.5;
  const hpBarH = isPhone ? 7 : isTablet ? 10 : 12;
  const xpBarH = isPhone ? 4 : isTablet ? 5 : 6;
  const timerFontSize = isPhone ? 15 : isTablet ? 18 : 21;
  const slotSize = isPhone
    ? Math.max(33, Math.min(41, Math.floor((viewportWidth - 36) / 10.6)))
    : isTablet
    ? Math.round(42 + ((viewportWidth - 640) / 460) * 10)
    : Math.min(58, Math.round(52 + (viewportWidth - 1100) * 0.015));
  const slotH = slotSize + (isPhone ? 3 : 5);
  const iconSize = Math.max(21, Math.round(slotSize * 0.66));
  const slotLvFont = isPhone ? 8.5 : isTablet ? 10 : 11.5;
  const slotGap = isPhone ? 3 : isTablet ? 4 : 5;
  const btnPad = isPhone ? '4px 6px' : isTablet ? '6px 9px' : '7px 11px';
  const btnFont = isPhone ? 11 : isTablet ? 13 : 14.5;
  const bannerTop = isPhone ? 96 : isTablet ? 74 : 80;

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
          {/* Responsive Top HUD Bar (scales HP bar, 6 weapon slots & 3 item slots cleanly across Phone / iPad / Desktop!) */}
          <div
            style={{
              position: 'absolute',
              top: 0,
              left: 0,
              right: 0,
              background: 'rgba(12, 16, 24, 0.8)',
              borderBottom: '2px solid #0c0e14',
              paddingTop: 'max(4px, env(safe-area-inset-top))',
              paddingBottom: isPhone ? 4 : 6,
              paddingLeft: 'max(8px, env(safe-area-inset-left))',
              paddingRight: 'max(8px, env(safe-area-inset-right))',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: isPhone ? 5 : 10,
              flexWrap: 'wrap',
              zIndex: 10,
            }}
          >
            {/* Left: Responsive HP / XP / Gold / Kills + Lin Enyu Ult */}
            <div style={{ display: 'flex', alignItems: 'center', gap: isPhone ? 5 : 8 }}>
              <div style={{ width: hpBoxWidth }}>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'baseline',
                    fontSize: hpFontSize,
                    fontWeight: 900,
                    lineHeight: 1.15,
                  }}
                >
                  <span style={{ color: CHARACTERS[actualCharId].primaryColor }}>
                    {CHARACTERS[actualCharId].name} L{hud.level}
                  </span>
                  <span style={{ color: '#f87171' }}>
                    ♥{hud.hp}/{hud.maxHp}
                  </span>
                </div>
                <div style={{ height: hpBarH, background: '#111827', border: '1px solid #000', marginTop: 2 }}>
                  <div
                    style={{
                      width: `${Math.max(0, Math.min(100, (hud.hp / Math.max(1, hud.maxHp)) * 100))}%`,
                      height: '100%',
                      background: hud.invincibleTimer > 0 ? '#facc15' : '#ef4444',
                    }}
                  />
                </div>
                <div style={{ height: xpBarH, background: '#111827', marginTop: 1.5 }}>
                  <div
                    style={{
                      width: `${Math.max(0, Math.min(100, (hud.xp / Math.max(1, hud.xpToNext)) * 100))}%`,
                      height: '100%',
                      background: '#34d399',
                    }}
                  />
                </div>
                <div style={{ display: 'flex', gap: isPhone ? 5 : 7, fontSize: subFontSize, marginTop: 2, flexWrap: 'wrap' }}>
                  <span style={{ color: '#facc15', fontWeight: 800 }}>🪙{hud.gold}</span>
                  <span style={{ color: '#cbd5e1' }}>💀{hud.kills}</span>
                  {hud.secretsFound > 0 && (
                    <span style={{ color: '#c084fc', fontWeight: 900 }} title="已蒐集地圖隱藏要素">
                      🗺️秘寶{hud.secretsFound}
                    </span>
                  )}
                  {hud.revivesLeft > 0 && (
                    <span style={{ color: '#fde047', fontWeight: 900 }} title="剩餘復活次數">
                      ✨復活x{hud.revivesLeft}
                    </span>
                  )}
                  {hud.invincibleTimer > 0 && (
                    <span style={{ color: '#facc15', fontWeight: 900 }}>★{hud.invincibleTimer.toFixed(0)}s</span>
                  )}
                  {hud.freezeTimer > 0 && (
                    <span style={{ color: '#7dd3fc', fontWeight: 900 }}>❄{hud.freezeTimer.toFixed(0)}s</span>
                  )}
                  {hud.activeElementSets
                    .filter((s) => s.tier >= 2)
                    .map((s) => {
                      const def = ELEMENT_SETS[s.id];
                      return (
                        <span
                          key={s.id}
                          title={`${def.icon} ${def.name}套裝（${s.count}件）：${
                            s.tier >= 4 ? `${def.bonus2Text} ＋ ${def.bonus4Text}` : def.bonus2Text
                          }`}
                          style={{
                            color: def.color,
                            fontWeight: 900,
                            padding: '0 3px',
                            background: 'rgba(15, 23, 42, 0.85)',
                            border: `1px solid ${def.color}`,
                          }}
                        >
                          {def.icon}
                          {s.tier}
                        </span>
                      );
                    })}
                  {hud.activePacts.length > 0 && (
                    <span
                      title={`已簽訂惡魔契約：${hud.activePacts.map((p) => DEVIL_PACTS[p]?.name).join('、')}`}
                      style={{
                        color: '#fda4af',
                        fontWeight: 900,
                        padding: '0 3px',
                        background: 'rgba(76, 5, 25, 0.85)',
                        border: '1px solid #f43f5e',
                      }}
                    >
                      😈x{hud.activePacts.length}
                    </span>
                  )}
                  {hud.shieldCharges > 0 && (
                    <span
                      title="護盾層數（抵擋傷害）"
                      style={{
                        color: '#93c5fd',
                        fontWeight: 900,
                        padding: '0 3px',
                        background: 'rgba(30, 58, 138, 0.85)',
                        border: '1px solid #60a5fa',
                      }}
                    >
                      🛡️x{hud.shieldCharges}
                    </span>
                  )}
                  {hud.equippedPet && PETS[hud.equippedPet] && (
                    <span
                      title={`守護靈：${PETS[hud.equippedPet].name} Lv.${hud.petLevel}`}
                      style={{
                        color: PETS[hud.equippedPet].accentColor,
                        fontWeight: 900,
                        padding: '0 3px',
                        background: 'rgba(15, 23, 42, 0.85)',
                        border: `1px solid ${PETS[hud.equippedPet].color}`,
                      }}
                    >
                      {PETS[hud.equippedPet].icon}Lv{hud.petLevel}
                    </span>
                  )}
                  {hud.equippedRelics.length > 0 && (
                    <span
                      title={`命運聖物卡：${hud.equippedRelics.map((r) => RELICS[r]?.name).join('、')}`}
                      style={{
                        color: '#e9d5ff',
                        fontWeight: 900,
                        padding: '0 3px',
                        background: 'rgba(59, 7, 100, 0.85)',
                        border: '1px solid #c084fc',
                      }}
                    >
                      {hud.equippedRelics.map((r) => RELICS[r]?.icon ?? '🃏').join('')}
                    </span>
                  )}
                </div>
              </div>

              {hud.hasActiveUlt && (
                <button
                  className={`mc-btn ${hud.ultCooldown <= 0 ? 'mc-btn-cyan' : ''}`}
                  disabled={hud.ultCooldown > 0}
                  onClick={() => engineRef.current?.triggerUltimate()}
                  style={{ padding: btnPad, fontSize: btnFont, lineHeight: 1.15 }}
                  title="點擊或按空白鍵施放林恩宇大招"
                >
                  {hud.ultCooldown <= 0 ? '😭大招' : `😭${hud.ultCooldown.toFixed(0)}s`}
                </button>
              )}
            </div>

            {/* Center: Responsive Timer + Difficulty + Season + Wave / Boss */}
            <div style={{ textAlign: 'center', lineHeight: 1.15 }}>
              <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'center', gap: 4 }}>
                <span
                  style={{
                    fontSize: subFontSize,
                    fontWeight: 900,
                    color: diffDef.color,
                    border: `1px solid ${diffDef.color}`,
                    padding: '0 4px',
                    background: 'rgba(15, 23, 42, 0.85)',
                  }}
                >
                  {diffDef.icon}
                  {diffDef.name}
                </span>
                <span
                  style={{
                    fontSize: timerFontSize,
                    fontWeight: 900,
                    color: hud.dinoActive ? '#fca5a5' : '#f8fafc',
                  }}
                >
                  {formatClock(hud.elapsedSeconds)}
                </span>
                <span style={{ fontSize: subFontSize, color: '#94a3b8' }}>/{formatClock(STAGE_DURATION_SECONDS)}</span>
              </div>
              <div
                style={{
                  fontSize: subFontSize,
                  color: hud.dinoActive ? '#f87171' : hud.bossName ? '#c084fc' : '#fde047',
                  fontWeight: 800,
                }}
              >
                {hud.dinoActive && hud.dinoCount > 0
                  ? `🦖恐龍×${hud.dinoCount} HP:${hud.dinoHp}`
                  : hud.dinoActive
                  ? `🦖下一隻恐龍即將增援...`
                  : hud.bossName
                  ? `👑${hud.bossName} HP:${hud.bossHp}`
                  : `${
                      hud.season === 'spring'
                        ? '🌸春'
                        : hud.season === 'summer'
                        ? '☀️夏'
                        : hud.season === 'autumn'
                        ? '🍁秋'
                        : '❄️冬'
                    }・W${hud.waveTier}`}
              </div>
              {hud.bossName && hud.bossMaxHp > 0 && (
                <div
                  style={{
                    height: isPhone ? 4 : 6,
                    background: '#111827',
                    width: isPhone ? 120 : 165,
                    margin: '2px auto 0',
                    border: '1px solid #000',
                  }}
                >
                  <div
                    style={{
                      width: `${Math.max(0, Math.min(100, (hud.bossHp / hud.bossMaxHp) * 100))}%`,
                      height: '100%',
                      background: '#c084fc',
                    }}
                  />
                </div>
              )}
              {hud.activeCalamities.length > 0 && (
                <div style={{ fontSize: isPhone ? 9.5 : 10.5, fontWeight: 900, color: '#f87171', marginTop: 1 }}>
                  ☠️ {hud.activeCalamities.length} 災厄啟用（金幣 ×{(1 + hud.activeCalamities.length * 0.3).toFixed(1)}）
                </div>
              )}
            </div>

            {/* Right: Responsive Weapon Slots (6, or 4 under four_slots Calamity) + 3 Item Slots + Controls */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: isPhone ? 4 : 7,
                flexWrap: 'wrap',
                justifyContent: isPhone ? 'space-between' : 'flex-end',
                width: isPhone ? '100%' : 'auto',
              }}
            >
              {/* Adaptive Clickable Weapon Slots */}
              <div style={{ display: 'flex', gap: slotGap }}>
                {Array.from({ length: hud.maxWeaponSlots ?? MAX_WEAPON_SLOTS }).map((_, i) => {
                  const w = hud.weapons[i];
                  const isSelected = selectedWeaponIdx === i;
                  let canFuseWithSelected = false;
                  let isSuperFuse = false;
                  if (selectedWeaponIdx !== null && selectedWeaponIdx !== i && w && hud.weapons[selectedWeaponIdx]) {
                    const check = canFuseWeapons(hud.weapons[selectedWeaponIdx], w);
                    canFuseWithSelected = check.canFuse;
                    isSuperFuse = Boolean(check.isSuper);
                  }
                  const cdRatio =
                    w && w.maxCooldown && w.maxCooldown > 0 && w.cooldownTimer > 0.05
                      ? Math.max(0, Math.min(1, w.cooldownTimer / w.maxCooldown))
                      : 0;
                  const def = w ? WEAPONS[w.id] : null;
                  const partnerName = def?.pairPartnerId ? WEAPONS[def.pairPartnerId]?.name : null;

                  return (
                    <div
                      key={i}
                      onClick={() => handleWeaponSlotClick(i)}
                      className={canFuseWithSelected ? 'fuse-highlight' : ''}
                      title={
                        w && def
                          ? `${def.name} Lv.${w.level}【${def.pairGroup}】${
                              partnerName ? ` 搭檔：${partnerName}` : ''
                            }（冷卻 ${(w.maxCooldown ?? def.baseCooldown).toFixed(2)}s）\n${def.description}`
                          : '空武器格（最多6格，同組專屬兩兩融合）'
                      }
                      style={{
                        width: slotSize,
                        height: slotH,
                        background: isSelected ? '#3b4d70' : '#151924',
                        border: `2px solid ${
                          isSelected
                            ? '#38bdf8'
                            : canFuseWithSelected
                            ? '#facc15'
                            : def && def.isSuper
                            ? '#eab308'
                            : '#334155'
                        }`,
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        justifyContent: 'center',
                        cursor: w ? 'pointer' : 'default',
                        position: 'relative',
                        overflow: 'visible',
                      }}
                    >
                      {w ? (
                        <>
                          <PixelPortrait kind="weapon" id={w.id} size={iconSize} />
                          <div
                            style={{
                              fontSize: slotLvFont,
                              fontWeight: 900,
                              color: w.level >= 10 ? '#facc15' : '#e2e8f0',
                              lineHeight: 0.95,
                            }}
                          >
                            L{w.level}
                          </div>
                          {cdRatio > 0 && (
                            <div
                              style={{
                                position: 'absolute',
                                left: 0,
                                right: 0,
                                bottom: 0,
                                height: `${cdRatio * 100}%`,
                                background: 'rgba(2, 6, 23, 0.58)',
                                pointerEvents: 'none',
                              }}
                            />
                          )}
                          {canFuseWithSelected && (
                            <div
                              style={{
                                position: 'absolute',
                                bottom: -10,
                                background: isSuperFuse ? '#ec4899' : '#eab308',
                                color: '#111',
                                fontSize: isPhone ? 8 : 9,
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
                        <span style={{ fontSize: slotLvFont, color: '#475569' }}>{i + 1}</span>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* 3 Adaptive Clickable Item Slots */}
              <div style={{ display: 'flex', gap: slotGap, borderLeft: '1px solid #334155', paddingLeft: isPhone ? 4 : 6 }}>
                {[0, 1, 2].map((i) => {
                  const itemId = hud.items[i];
                  return (
                    <div
                      key={i}
                      onClick={() => engineRef.current?.useItemSlot(i)}
                      title={itemId ? `${ITEMS[itemId].name}：${ITEMS[itemId].description}` : '空道具格 [1/2/3]'}
                      style={{
                        width: slotSize,
                        height: slotH,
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
                      <span style={{ position: 'absolute', top: 1, left: 2, fontSize: isPhone ? 7.5 : 9, color: '#94a3b8' }}>
                        {i + 1}
                      </span>
                      {itemId ? (
                        <PixelPortrait kind="item" id={itemId} size={iconSize} />
                      ) : (
                        <span style={{ fontSize: slotLvFont, color: '#475569' }}>空</span>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Adaptive Mini Controls (Speed, Codex, BGM toggle, SFX toggle, Pause) */}
              <div style={{ display: 'flex', gap: isPhone ? 3 : 4 }}>
                <button
                  className={`mc-btn ${hud.speedMult === 2 ? 'mc-btn-gold' : hud.speedMult === 1.5 ? 'mc-btn-cyan' : ''}`}
                  style={{ padding: btnPad, fontSize: btnFont }}
                  onClick={() => engineRef.current?.toggleSpeed()}
                  title="切換遊戲速度（1x / 1.5x / 2x）"
                >
                  {hud.speedMult}x
                </button>
                <button
                  className="mc-btn mc-btn-cyan"
                  style={{ padding: btnPad, fontSize: btnFont }}
                  onClick={() => {
                    engineRef.current?.setPaused(true);
                    setShowCodex(true);
                  }}
                  title="查看武器配對圖鑑"
                >
                  📖
                </button>
                <button
                  className="mc-btn"
                  style={{ padding: btnPad, fontSize: btnFont, opacity: bgmMuted ? 0.55 : 1 }}
                  onClick={() => setBgmMuted(soundEngine.toggleBgm())}
                  title={bgmMuted ? '開啟背景音樂' : '關閉背景音樂'}
                >
                  {bgmMuted ? '🎵✕' : '🎵'}
                </button>
                <button
                  className="mc-btn"
                  style={{ padding: btnPad, fontSize: btnFont, opacity: sfxMuted ? 0.55 : 1 }}
                  onClick={() => setSfxMuted(soundEngine.toggleSfx())}
                  title={sfxMuted ? '開啟音效' : '關閉音效'}
                >
                  {sfxMuted ? '🔇' : '🔊'}
                </button>
                <button
                  className="mc-btn mc-btn-gold"
                  style={{ padding: btnPad, fontSize: btnFont }}
                  onClick={() => engineRef.current?.setPaused(!hud.paused)}
                >
                  ⏸
                </button>
              </div>
            </div>
          </div>

          {/* Center Banner Notification (below adaptive top bar) */}
          {hud.bannerMessage && (
            <div
              style={{
                position: 'absolute',
                top: bannerTop,
                left: '50%',
                transform: 'translateX(-50%)',
                background: 'rgba(15, 23, 42, 0.9)',
                border: '2px solid #facc15',
                padding: isPhone ? '4px 10px' : '6px 16px',
                fontWeight: 900,
                fontSize: isPhone ? 12 : isTablet ? 14 : 15,
                color: '#fef08a',
                pointerEvents: 'none',
                textAlign: 'center',
                maxWidth: '92vw',
                zIndex: 12,
              }}
            >
              {hud.bannerMessage}
            </div>
          )}

          {/* Compact 1/2-Size Level Up / Boss Weapon Chest Modal (Clear & Easy to Tap) */}
          {hud.levelUpChoices && !hud.gameOver && !showCodex && (
            <div
              style={{
                position: 'absolute',
                inset: 0,
                background: 'rgba(0,0,0,0.48)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                padding: 12,
                zIndex: 20,
              }}
            >
              <div
                className="mc-panel"
                style={{
                  maxWidth: 480,
                  width: '100%',
                  padding: '12px 14px',
                  background: 'rgba(24, 30, 44, 0.96)',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                  <h2 style={{ margin: 0, color: '#facc15', fontSize: 16, lineHeight: 1.25 }}>
                    {hud.levelUpTitle || `⬆ 升級 Lv.${hud.level}（+1♥）武器 ${hud.levelUpChoices.length} 選 1`}
                  </h2>
                  {actualCharId === 'lin_salmon' && (
                    <span
                      style={{
                        fontSize: 10,
                        fontWeight: 800,
                        color: '#fef08a',
                        background: '#854d0e',
                        padding: '2px 6px',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      林鮭魚 4選1
                    </span>
                  )}
                </div>
                <div style={{ fontSize: 11, color: '#cbd5e1', marginTop: 4, marginBottom: 10 }}>
                  每把武器限佔 1 格（重複選擇直接升級），同組雙滿 Lv.5 可融合超武（上限 Lv.10）。
                </div>

                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(205px, 1fr))',
                    gap: 8,
                  }}
                >
                  {hud.levelUpChoices.map((ch) => {
                    const w = WEAPONS[ch.weaponId];
                    const itemDef = ch.isItem && ch.itemId ? ITEMS[ch.itemId] : null;
                    const itemsFull = hud.items.every((slot) => slot !== null);
                    const partnerName =
                      !ch.isBonusGold && !ch.isItem && w?.pairPartnerId ? WEAPONS[w.pairPartnerId]?.name : null;
                    const ownedPartner =
                      !ch.isBonusGold && !ch.isItem && w?.pairPartnerId
                        ? hud.weapons.find((ow) => ow.id === w.pairPartnerId)
                        : undefined;
                    const superId = ownedPartner ? findSuperFusionResult(ch.weaponId, ownedPartner.id) : null;
                    const superName = superId ? WEAPONS[superId]?.name : null;
                    const readyToFuseNow = Boolean(
                      ownedPartner &&
                        ownedPartner.level >= MAX_BASE_WEAPON_LEVEL &&
                        ch.displayLevel >= MAX_BASE_WEAPON_LEVEL
                    );

                    const cardBg = readyToFuseNow
                      ? '#3d243b'
                      : ownedPartner
                      ? '#31233f'
                      : ch.isUpgrade
                      ? '#2d3952'
                      : ch.isItem
                      ? '#283635'
                      : '#252c3d';
                    const cardBorder = readyToFuseNow
                      ? '#facc15'
                      : ownedPartner
                      ? '#f472b6'
                      : ch.isUpgrade
                      ? '#facc15'
                      : ch.isItem
                      ? '#34d399'
                      : '#0c0e14';

                    return (
                      <div
                        key={ch.uid}
                        className="mc-panel"
                        onClick={() => engineRef.current?.chooseLevelUpWeapon(ch.uid)}
                        style={{
                          padding: '9px 10px',
                          cursor: 'pointer',
                          background: cardBg,
                          borderColor: cardBorder,
                          boxShadow: readyToFuseNow
                            ? '0 0 0 1px rgba(250, 204, 21, 0.45)'
                            : ownedPartner
                            ? '0 0 0 1px rgba(244, 114, 182, 0.35)'
                            : undefined,
                          display: 'flex',
                          alignItems: 'center',
                          textAlign: 'left',
                          gap: 10,
                        }}
                      >
                        {ch.isBonusGold ? (
                          <>
                            <div style={{ fontSize: 28, lineHeight: 1, flexShrink: 0 }}>🪙</div>
                            <div style={{ minWidth: 0, flex: 1 }}>
                              <div style={{ fontWeight: 900, fontSize: 14, color: '#facc15' }}>家族補給包</div>
                              <div style={{ fontSize: 12, color: '#e2e8f0', marginTop: 2, lineHeight: 1.35 }}>
                                +{ch.goldAmount} 金幣並回復 2♥
                              </div>
                            </div>
                          </>
                        ) : itemDef && ch.itemId ? (
                          <>
                            <div style={{ flexShrink: 0 }}>
                              <PixelPortrait kind="item" id={ch.itemId} size={36} />
                            </div>
                            <div style={{ minWidth: 0, flex: 1 }}>
                              <div
                                style={{
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'space-between',
                                  gap: 4,
                                }}
                              >
                                <span style={{ fontWeight: 900, fontSize: 14, color: itemDef.color }}>
                                  {itemDef.name}
                                </span>
                                <span
                                  style={{
                                    fontSize: 10,
                                    fontWeight: 900,
                                    color: '#052e16',
                                    background: '#4ade80',
                                    padding: '1px 5px',
                                    flexShrink: 0,
                                  }}
                                >
                                  🎒道具
                                </span>
                              </div>
                              <div
                                style={{
                                  fontSize: 11.5,
                                  color: '#e2e8f0',
                                  marginTop: 3,
                                  lineHeight: 1.3,
                                  display: '-webkit-box',
                                  WebkitLineClamp: 2,
                                  WebkitBoxOrient: 'vertical',
                                  overflow: 'hidden',
                                }}
                              >
                                {itemDef.description}
                              </div>
                              {itemsFull && ch.itemId !== 'revive' && (
                                <div style={{ fontSize: 10.5, color: '#fde047', marginTop: 3, fontWeight: 800 }}>
                                  ⚡ 道具格已滿：選取後立即發動
                                </div>
                              )}
                            </div>
                          </>
                        ) : (
                          <>
                            <div style={{ flexShrink: 0 }}>
                              <PixelPortrait kind="weapon" id={ch.weaponId} size={36} />
                            </div>
                            <div style={{ minWidth: 0, flex: 1 }}>
                              <div
                                style={{
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'space-between',
                                  gap: 4,
                                }}
                              >
                                <span
                                  style={{
                                    fontWeight: 900,
                                    fontSize: 14,
                                    color: w.color,
                                    whiteSpace: 'nowrap',
                                    overflow: 'hidden',
                                    textOverflow: 'ellipsis',
                                  }}
                                >
                                  {w.name}
                                </span>
                                <div style={{ display: 'flex', alignItems: 'center', gap: 4, flexShrink: 0 }}>
                                  {ownedPartner && (
                                    <span
                                      style={{
                                        fontSize: 10,
                                        fontWeight: 900,
                                        color: readyToFuseNow ? '#422006' : '#fdf2f8',
                                        background: readyToFuseNow ? '#facc15' : '#db2777',
                                        padding: '1px 5px',
                                      }}
                                    >
                                      {readyToFuseNow ? '🔥選取自動融合' : '⚡可融合'}
                                    </span>
                                  )}
                                  <span style={{ fontSize: 12, fontWeight: 900, color: '#fde047' }}>
                                    {ch.isUpgrade ? `⬆L${ch.displayLevel}` : `NEW`}
                                  </span>
                                </div>
                              </div>
                              <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap', fontSize: 11, color: '#7dd3fc', fontWeight: 700, marginTop: 2 }}>
                                <span>【{w.pairGroup}】⏱{w.baseCooldown.toFixed(1)}s</span>
                                {w.elements[0] && (
                                  <span
                                    style={{
                                      color: ELEMENT_SETS[w.elements[0]].color,
                                      background: 'rgba(15, 23, 42, 0.75)',
                                      border: `1px solid ${ELEMENT_SETS[w.elements[0]].color}`,
                                      padding: '0 4px',
                                      fontSize: 10,
                                      fontWeight: 900,
                                    }}
                                  >
                                    {ELEMENT_SETS[w.elements[0]].icon}
                                    {ELEMENT_SETS[w.elements[0]].name}系
                                  </span>
                                )}
                              </div>
                              {partnerName && !ownedPartner && (
                                <div style={{ fontSize: 10.5, color: '#fde047', marginTop: 1 }}>
                                  🔗 搭檔：{partnerName}
                                </div>
                              )}
                              <div
                                style={{
                                  fontSize: 11.5,
                                  color: '#e2e8f0',
                                  marginTop: 2,
                                  lineHeight: 1.3,
                                  display: '-webkit-box',
                                  WebkitLineClamp: 2,
                                  WebkitBoxOrient: 'vertical',
                                  overflow: 'hidden',
                                }}
                              >
                                {w.description}
                              </div>
                              {(() => {
                                const el = w.elements[0];
                                const curElCount =
                                  hud.activeElementSets.find((s) => s.id === el)?.count ?? 0;
                                const nextElCount = ch.isUpgrade ? curElCount : curElCount + 1;
                                const triggersSet =
                                  !ch.isUpgrade && (nextElCount === 2 || nextElCount === 4) ? nextElCount : 0;
                                const elDef = el ? ELEMENT_SETS[el] : null;
                                if (!ownedPartner && !ch.isUpgrade && !triggersSet) return null;
                                return (
                                  <div
                                    style={{
                                      display: 'flex',
                                      flexWrap: 'wrap',
                                      gap: 4,
                                      marginTop: 4,
                                    }}
                                  >
                                    {ownedPartner && (
                                      <div
                                        style={{
                                          display: 'inline-block',
                                          padding: '2px 6px',
                                          background: readyToFuseNow ? '#a16207' : '#831843',
                                          border: `1px solid ${readyToFuseNow ? '#facc15' : '#f472b6'}`,
                                          color: readyToFuseNow ? '#fef08a' : '#fbcfe8',
                                          fontSize: 10.5,
                                          fontWeight: 900,
                                          lineHeight: 1.25,
                                        }}
                                      >
                                        {readyToFuseNow
                                          ? `🔥 選取即達雙 Lv.5！自動融合超武${superName ? `「${superName}」` : ''}`
                                          : `⚡ 可與已持有【${partnerName} L${ownedPartner.level}】自動融合超武${superName ? `「${superName}」` : ''}（雙 Lv.5）`}
                                      </div>
                                    )}
                                    {triggersSet > 0 && elDef && (
                                      <div
                                        style={{
                                          display: 'inline-block',
                                          padding: '2px 6px',
                                          background: 'rgba(15, 23, 42, 0.9)',
                                          border: `1px solid ${elDef.color}`,
                                          color: elDef.color,
                                          fontSize: 10.5,
                                          fontWeight: 900,
                                          lineHeight: 1.25,
                                        }}
                                      >
                                        {elDef.icon} 選取即啟動【{elDef.name} {triggersSet}件套】：
                                        {triggersSet === 4 ? elDef.bonus4Text : elDef.bonus2Text}
                                      </div>
                                    )}
                                    {ch.isUpgrade && (
                                      <div
                                        style={{
                                          display: 'inline-block',
                                          padding: '2px 6px',
                                          background: '#854d0e',
                                          color: '#fef08a',
                                          fontSize: 10.5,
                                          fontWeight: 800,
                                        }}
                                      >
                                        ⬆ 強化現有武器至 Lv.{ch.displayLevel}
                                      </div>
                                    )}
                                  </div>
                                );
                              })()}
                            </div>
                          </>
                        )}
                      </div>
                    );
                  })}
                </div>

                {/* Reroll & Skip Action Bar */}
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'flex-end',
                    gap: 8,
                    marginTop: 10,
                    paddingTop: 8,
                    borderTop: '1px solid #334155',
                  }}
                >
                  <button
                    className={`mc-btn ${hud.rerollsLeft > 0 ? 'mc-btn-cyan' : ''}`}
                    disabled={hud.rerollsLeft <= 0}
                    style={{ padding: '5px 12px', fontSize: 12 }}
                    onClick={() => engineRef.current?.rerollLevelUp()}
                  >
                    🔄 重選（剩 {hud.rerollsLeft} 次）
                  </button>
                  <button
                    className="mc-btn"
                    style={{ padding: '5px 12px', fontSize: 12 }}
                    onClick={() => engineRef.current?.skipLevelUp()}
                  >
                    ⏭ 跳過（+30G）
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Boss Chest Roulette Celebration Modal (1 / 3 / 5-item Vampire Survivors style!) */}
          {hud.bossChestEvent && !hud.gameOver && !showCodex && (
            <div
              style={{
                position: 'absolute',
                inset: 0,
                background: 'rgba(0,0,0,0.68)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                padding: 16,
                zIndex: 32,
              }}
            >
              <div
                className="mc-panel"
                style={{
                  maxWidth: 480,
                  width: '100%',
                  padding: '16px 18px',
                  textAlign: 'center',
                  borderColor:
                    hud.bossChestEvent.tier === 5
                      ? '#f472b6'
                      : hud.bossChestEvent.tier === 3
                      ? '#facc15'
                      : '#38bdf8',
                  background: 'rgba(20, 26, 40, 0.97)',
                }}
              >
                <div style={{ fontSize: 13, fontWeight: 900, color: '#fde047', letterSpacing: 1 }}>
                  {hud.bossChestEvent.tier === 5
                    ? '🌈✨ 傳說五連抽超級大獎！！ ✨🌈'
                    : hud.bossChestEvent.tier === 3
                    ? '🔥🎁 三連抽豪華黃金寶箱！ 🎁🔥'
                    : '🎁 黃金 Boss 武器寶箱'}
                </div>
                <h2 style={{ margin: '4px 0 10px', fontSize: 18, color: '#f8fafc' }}>
                  {chestSpinning ? '🎰 寶箱拉霸開獎中...' : hud.bossChestEvent.title}
                </h2>

                {chestSpinning ? (
                  <div
                    className="mc-panel"
                    style={{
                      padding: '22px 14px',
                      background: '#111827',
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      gap: 8,
                    }}
                  >
                    <div style={{ fontSize: 38 }}>
                      {['🎁', '⚔️', '💎', '👑', '🔥', '✨'][spinTick % 6]}
                    </div>
                    <div style={{ fontSize: 13, color: '#fde047', fontWeight: 800 }}>
                      正在揭曉 {hud.bossChestEvent.tier} 連大獎...
                    </div>
                  </div>
                ) : (
                  <>
                    <div
                      style={{
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 7,
                        maxHeight: '48dvh',
                        overflowY: 'auto',
                        marginBottom: 12,
                      }}
                    >
                      {hud.bossChestEvent.rewards.map((rw) => (
                        <div
                          key={rw.uid}
                          className="mc-panel"
                          style={{
                            padding: '8px 10px',
                            background: '#242c3f',
                            borderColor: '#facc15',
                            display: 'flex',
                            alignItems: 'center',
                            gap: 10,
                            textAlign: 'left',
                          }}
                        >
                          {rw.weaponId ? (
                            <PixelPortrait kind="weapon" id={rw.weaponId} size={34} />
                          ) : (
                            <span style={{ fontSize: 24, width: 34, textAlign: 'center' }}>
                              {rw.kind === 'reroll' ? '🔄' : '🪙'}
                            </span>
                          )}
                          <div style={{ flex: 1 }}>
                            <div style={{ fontWeight: 900, fontSize: 14, color: '#fef08a' }}>{rw.label}</div>
                            {rw.weaponId && WEAPONS[rw.weaponId] && (
                              <div style={{ fontSize: 11, color: '#7dd3fc' }}>
                                【{WEAPONS[rw.weaponId].pairGroup}】{WEAPONS[rw.weaponId].styleTag}
                              </div>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>

                    <div style={{ fontSize: 14, fontWeight: 900, color: '#facc15', marginBottom: 12 }}>
                      🪙 額外寶箱獎金：+{hud.bossChestEvent.bonusGold} G
                    </div>

                    <button
                      className="mc-btn mc-btn-gold"
                      style={{ width: '100%', padding: '10px 16px', fontSize: 15 }}
                      onClick={() => engineRef.current?.closeBossChest()}
                    >
                      🎉 全部收下並繼續戰鬥！
                    </button>
                  </>
                )}
              </div>
            </div>
          )}

          {/* High-Risk / High-Reward Devil's Pact Altar Modal (😈 惡魔契約祭壇) */}
          {hud.devilAltarChoices && !hud.gameOver && !showCodex && (
            <div
              style={{
                position: 'absolute',
                inset: 0,
                background: 'rgba(10, 4, 18, 0.78)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                padding: 16,
                zIndex: 33,
              }}
            >
              <div
                className="mc-panel"
                style={{
                  maxWidth: 480,
                  width: '100%',
                  padding: '15px 16px',
                  textAlign: 'center',
                  borderColor: '#f43f5e',
                  background: 'rgba(24, 12, 34, 0.97)',
                }}
              >
                <div style={{ fontSize: 12, fontWeight: 900, color: '#fda4af', letterSpacing: 1 }}>
                  😈 高風險・高回報禁斷交易
                </div>
                <h2 style={{ margin: '4px 0 4px', fontSize: 18, color: '#facc15' }}>惡魔契約祭壇</h2>
                <div style={{ fontSize: 11.5, color: '#cbd5e1', marginBottom: 10 }}>
                  簽訂契約即可獲得顛覆戰局的超強流派效果，也可直接拒絕安全離開！
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 12 }}>
                  {hud.devilAltarChoices.map((pactId) => {
                    const p = DEVIL_PACTS[pactId];
                    if (!p) return null;
                    return (
                      <div
                        key={pactId}
                        className="mc-panel"
                        onClick={() => engineRef.current?.chooseDevilPact(pactId)}
                        style={{
                          padding: '10px 12px',
                          cursor: 'pointer',
                          background: '#221533',
                          borderColor: p.color,
                          display: 'flex',
                          alignItems: 'center',
                          gap: 10,
                          textAlign: 'left',
                        }}
                      >
                        <span style={{ fontSize: 28, lineHeight: 1, flexShrink: 0 }}>{p.icon}</span>
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div style={{ fontWeight: 900, fontSize: 14, color: p.color }}>{p.name}</div>
                          <div style={{ fontSize: 11.5, color: '#fca5a5', fontWeight: 700, marginTop: 3 }}>
                            ☠️ 代價：{p.curseText}
                          </div>
                          <div style={{ fontSize: 12, color: '#86efac', fontWeight: 900, marginTop: 2 }}>
                            ✨ 回報：{p.blessingText}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                <button
                  className="mc-btn"
                  style={{ width: '100%', padding: '8px 14px', fontSize: 13 }}
                  onClick={() => engineRef.current?.chooseDevilPact(null)}
                >
                  🚶 拒絕契約，安全離開（不受詛咒）
                </button>
              </div>
            </div>
          )}

          {/* In-Game Weapon Codex Modal */}
          {showCodex && (
            <div
              style={{
                position: 'absolute',
                inset: 0,
                background: 'rgba(0,0,0,0.78)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                padding: 16,
                zIndex: 35,
              }}
            >
              <div
                className="mc-panel"
                style={{
                  maxWidth: 920,
                  width: '100%',
                  maxHeight: '86dvh',
                  display: 'flex',
                  flexDirection: 'column',
                  padding: 16,
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                  <span style={{ fontSize: 15, fontWeight: 900, color: '#fde047' }}>📖 戰鬥中武器配對圖鑑</span>
                  <button
                    className="mc-btn mc-btn-gold"
                    style={{ padding: '5px 14px', fontSize: 13 }}
                    onClick={() => {
                      setShowCodex(false);
                      engineRef.current?.setPaused(false);
                    }}
                  >
                    ✕ 關閉並繼續戰鬥
                  </button>
                </div>
                <div style={{ overflowY: 'auto', flex: 1, paddingRight: 4 }}>
                  <WeaponCodex
                    discovered={Array.from(
                      new Set([...profile.discovered_weapons, ...hud.discoveredWeapons])
                    )}
                  />
                </div>
              </div>
            </div>
          )}

          {/* Pause & Mid-Run Save Modal */}
          {hud.paused && !hud.gameOver && !hud.levelUpChoices && !showCodex && (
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
                <div style={{ fontSize: 13, color: '#cbd5e1', marginBottom: 10 }}>
                  {stageDef.name}（<span style={{ color: diffDef.color, fontWeight: 900 }}>{diffDef.icon}{diffDef.name}</span>）・存活 {formatClock(hud.elapsedSeconds)}・金錢 {hud.gold} G
                </div>
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(4, 1fr)',
                    gap: 6,
                    marginBottom: 14,
                    padding: '8px 6px',
                    background: 'rgba(15, 23, 42, 0.7)',
                    border: '1px solid #334155',
                    fontSize: 11.5,
                    fontWeight: 800,
                  }}
                >
                  <div>
                    <div style={{ color: '#94a3b8', fontSize: 10 }}>❤️ 血量</div>
                    <div style={{ color: '#f87171', marginTop: 2 }}>
                      {hud.hp}/{hud.maxHp}
                    </div>
                  </div>
                  <div>
                    <div style={{ color: '#94a3b8', fontSize: 10 }}>⚔️ 攻擊</div>
                    <div style={{ color: '#fb923c', marginTop: 2 }}>{hud.attackPct}%</div>
                  </div>
                  <div>
                    <div style={{ color: '#94a3b8', fontSize: 10 }}>🛡️ 防禦</div>
                    <div style={{ color: '#38bdf8', marginTop: 2 }}>{hud.defensePct}%</div>
                  </div>
                  <div>
                    <div style={{ color: '#94a3b8', fontSize: 10 }}>👟 移速</div>
                    <div style={{ color: '#4ade80', marginTop: 2 }}>{hud.speedPct}%</div>
                  </div>
                </div>
                {(hud.activeElementSets.length > 0 || hud.activePacts.length > 0) && (
                  <div
                    style={{
                      marginBottom: 12,
                      padding: '6px 8px',
                      background: 'rgba(15, 23, 42, 0.7)',
                      border: '1px solid #334155',
                      textAlign: 'left',
                      fontSize: 11,
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 4,
                    }}
                  >
                    {hud.activeElementSets.length > 0 && (
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                        {hud.activeElementSets.map((s) => {
                          const d = ELEMENT_SETS[s.id];
                          return (
                            <span
                              key={s.id}
                              style={{
                                padding: '1px 5px',
                                border: `1px solid ${s.tier >= 2 ? d.color : '#475569'}`,
                                color: s.tier >= 2 ? d.color : '#94a3b8',
                                fontWeight: 800,
                              }}
                            >
                              {d.icon}
                              {d.name} {s.count}件{s.tier >= 2 ? `（${s.tier}件啟動）` : ''}
                            </span>
                          );
                        })}
                      </div>
                    )}
                    {hud.activePacts.length > 0 && (
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                        {hud.activePacts.map((pid) => {
                          const p = DEVIL_PACTS[pid];
                          return (
                            <span
                              key={pid}
                              style={{
                                padding: '1px 5px',
                                background: '#3b0764',
                                border: `1px solid ${p.color}`,
                                color: p.color,
                                fontWeight: 800,
                              }}
                            >
                              😈 {p.name}
                            </span>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}
                {saveFeedback && (
                  <div style={{ fontSize: 13, color: '#4ade80', marginBottom: 12 }}>{saveFeedback}</div>
                )}
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  <div>
                    <div style={{ fontSize: 11.5, color: '#94a3b8', marginBottom: 4, fontWeight: 800 }}>
                      ⏩ 遊戲速度設定
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 6 }}>
                      {([1, 1.5, 2] as const).map((spd) => {
                        const active = hud.speedMult === spd;
                        return (
                          <button
                            key={spd}
                            className={`mc-btn ${active ? (spd === 2 ? 'mc-btn-gold' : 'mc-btn-cyan') : ''}`}
                            style={{ fontSize: 13, padding: '6px 8px' }}
                            onClick={() => engineRef.current?.setSpeed(spd)}
                          >
                            {spd} 倍速
                          </button>
                        );
                      })}
                    </div>
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                    <button
                      className={`mc-btn ${bgmMuted ? '' : 'mc-btn-cyan'}`}
                      style={{ fontSize: 13 }}
                      onClick={() => setBgmMuted(soundEngine.toggleBgm())}
                    >
                      {bgmMuted ? '🎵 音樂：關' : '🎵 音樂：開'}
                    </button>
                    <button
                      className={`mc-btn ${sfxMuted ? '' : 'mc-btn-green'}`}
                      style={{ fontSize: 13 }}
                      onClick={() => setSfxMuted(soundEngine.toggleSfx())}
                    >
                      {sfxMuted ? '🔇 音效：關' : '🔊 音效：開'}
                    </button>
                  </div>
                  <button
                    className="mc-btn mc-btn-cyan"
                    onClick={() => setShowCodex(true)}
                  >
                    📖 查看武器配對圖鑑
                  </button>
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
          {hud.gameOver && !clearSkinDrop && (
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
                <div style={{ marginTop: 6, fontSize: 12.5, fontWeight: 900, color: diffDef.color }}>
                  {stageDef.name} — {diffDef.icon} {diffDef.name}（金幣 x{diffDef.goldMult}）
                </div>

                <div
                  className="mc-panel"
                  style={{
                    margin: '16px 0',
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
                  <div style={{ color: '#86efac', fontSize: 13, marginBottom: 8, fontWeight: 800 }}>
                    🔓 已解鎖第 {actualStageId + 1} 關！
                  </div>
                )}

                {hud.stageCleared && hud.difficultyTier < 5 && (
                  <div style={{ color: '#fde047', fontSize: 13, marginBottom: 8, fontWeight: 900 }}>
                    🔥 第 {actualStageId} 關已解鎖下一難度：【
                    {getDifficultyDef((hud.difficultyTier + 1) as DifficultyTier).icon}{' '}
                    {getDifficultyDef((hud.difficultyTier + 1) as DifficultyTier).name}】可重玩挑戰！
                  </div>
                )}

                {(() => {
                  const estCores =
                    hud.miniBossKills +
                    (hud.dinoKilled ? 3 * hud.difficultyTier : 0) +
                    (hud.stageCleared ? 2 * hud.difficultyTier + hud.activeCalamities.length : 0) ||
                    (hud.elapsedSeconds >= 180 ? 1 : 0);
                  if (estCores <= 0) return null;
                  return (
                    <div
                      style={{
                        color: '#6ee7b7',
                        background: 'rgba(6, 78, 59, 0.5)',
                        border: '1px solid #34d399',
                        padding: '7px 10px',
                        fontSize: 12.5,
                        marginBottom: 10,
                        fontWeight: 900,
                      }}
                    >
                      🧬 本局獲得【恐龍核晶 ×{estCores}】！（可至大廳「金蛋無盡轉生」換取 {estCores * 3} 顆鮭魚金蛋！）
                    </div>
                  );
                })()}

                {hud.stageCleared && (
                  <div
                    style={{
                      color: '#fbcfe8',
                      background: 'rgba(131, 24, 67, 0.45)',
                      border: '1px solid #f472b6',
                      padding: '7px 10px',
                      fontSize: 12.5,
                      marginBottom: 12,
                      fontWeight: 900,
                    }}
                  >
                    🎁 通關專屬驚喜：將隨機送出 1 套角色專屬外觀造型（純外觀・不加能力）！
                  </div>
                )}

                <button
                  className="mc-btn mc-btn-gold"
                  style={{ width: '100%', fontSize: 16, padding: '12px 18px' }}
                  disabled={committing}
                  onClick={handleFinishCommit}
                >
                  {committing
                    ? '寫入存檔與開箱中...'
                    : hud.stageCleared
                    ? '🎁 收下金錢並抽通關專屬造型！'
                    : '🪙 收下金錢並返回大廳升級'}
                </button>
              </div>
            </div>
          )}

          {/* Random Exclusive Character Skin Celebration Modal (Shown immediately on Stage Clear!) */}
          {clearSkinDrop && (
            <div
              style={{
                position: 'absolute',
                inset: 0,
                background: 'rgba(0,0,0,0.86)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                padding: 14,
                zIndex: 40,
              }}
            >
              <div
                className="mc-panel"
                style={{
                  width: 430,
                  maxWidth: '94vw',
                  padding: 24,
                  textAlign: 'center',
                  borderColor: SKINS[clearSkinDrop.skin_id].accent,
                  background: 'linear-gradient(180deg, #1d1b36 0%, #161b26 100%)',
                }}
              >
                <div style={{ fontSize: 12.5, fontWeight: 900, color: '#f472b6', letterSpacing: 1 }}>
                  ✨ 通關隨機驚喜寶箱 ✨
                </div>
                {clearSkinDrop.already_all_owned ? (
                  <>
                    <h2 style={{ margin: '8px 0 6px', fontSize: 23, color: '#facc15' }}>
                      👑 全角色 54 套專屬造型已全數蒐集！
                    </h2>
                    <div style={{ fontSize: 13.5, color: '#e2e8f0', marginBottom: 18 }}>
                      你已經集滿全部 9 位角色的專屬造型，額外獲得 <strong style={{ color: '#facc15' }}>+{clearSkinDrop.bonus_gold ?? 300} G</strong> 傳奇收藏家賞金！
                    </div>
                    <button
                      className="mc-btn mc-btn-gold"
                      style={{ width: '100%', fontSize: 16, padding: '12px 18px' }}
                      onClick={() => onExitToLobby(finishedProfile ?? undefined)}
                    >
                      🏆 返回大廳
                    </button>
                  </>
                ) : (
                  <>
                    <h2 style={{ margin: '6px 0 4px', fontSize: 22, color: '#fde047' }}>
                      🎁 獲得角色專屬造型！
                    </h2>
                    <div
                      style={{
                        margin: '14px auto',
                        width: 136,
                        height: 136,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        background:
                          'radial-gradient(circle, rgba(255,255,255,0.16) 0%, rgba(15,23,42,0.85) 72%)',
                        border: `3px solid ${SKINS[clearSkinDrop.skin_id].accent}`,
                      }}
                    >
                      <PixelPortrait
                        kind="character"
                        id={clearSkinDrop.character_id}
                        skinId={clearSkinDrop.skin_id}
                        size={112}
                      />
                    </div>
                    <div
                      style={{
                        fontSize: 19,
                        fontWeight: 900,
                        color: SKINS[clearSkinDrop.skin_id].accent,
                      }}
                    >
                      {SKINS[clearSkinDrop.skin_id].icon}{' '}
                      {getCharacterSkinName(clearSkinDrop.character_id, clearSkinDrop.skin_id)}
                    </div>
                    <div
                      style={{
                        fontSize: 13.5,
                        fontWeight: 800,
                        color: CHARACTERS[clearSkinDrop.character_id].primaryColor,
                        marginTop: 4,
                      }}
                    >
                      【{CHARACTERS[clearSkinDrop.character_id].name}】專屬外觀
                    </div>
                    <div style={{ fontSize: 12, color: '#cbd5e1', marginTop: 6, marginBottom: 16 }}>
                      {SKINS[clearSkinDrop.skin_id].description}（純外觀造型・不附加能力）
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                      <button
                        className="mc-btn mc-btn-green"
                        style={{ width: '100%', fontSize: 15, padding: '11px 16px' }}
                        disabled={equippingDrop}
                        onClick={handleEquipAwardedSkinAndExit}
                      >
                        {equippingDrop
                          ? '換裝中...'
                          : `✨ 立即幫 ${CHARACTERS[clearSkinDrop.character_id].name} 換上並返回大廳`}
                      </button>
                      <button
                        className="mc-btn mc-btn-cyan"
                        style={{ width: '100%', fontSize: 14, padding: '9px 16px' }}
                        disabled={equippingDrop}
                        onClick={() => onExitToLobby(finishedProfile ?? undefined)}
                      >
                        🎒 收進專屬衣櫥並返回大廳
                      </button>
                    </div>
                  </>
                )}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
};
