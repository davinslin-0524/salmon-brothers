import React, { useEffect, useState } from 'react';
import { equipSkin, unlockSkin } from '../api';
import { soundEngine } from '../game/audio';
import {
  CALAMITIES,
  CHARACTER_LIST,
  CHARACTERS,
  COLLECTIBLE_SKIN_IDS,
  computeFamilyPower,
  countCollectedExclusiveSkins,
  DIFFICULTIES,
  getCalamityGoldMult,
  getCharacterSkinName,
  getCharUnlockedSkins,
  getDifficultyDef,
  getGoldenEggsForChar,
  getPairSynergy,
  MAP_LAYOUTS,
  MAX_EQUIPPED_RELICS,
  PETS,
  RELICS,
  SKIN_LIST,
  SKINS,
  STAGES,
  TOTAL_COLLECTIBLE_SKINS,
} from '../game/data';
import { CalamityId, CharacterId, DifficultyTier, MapLayoutChoice, PlayerProfile, SkinId } from '../game/types';
import { GoldenEggsPanel, PetsPanel, RelicsPanel } from './MetaGrowthPanels';
import { PixelPortrait } from './PixelPortrait';
import { UpgradeShop } from './UpgradeShop';
import { WeaponCodex } from './WeaponCodex';

interface Props {
  profile: PlayerProfile;
  onProfileUpdate: (p: PlayerProfile) => void;
  onStartGame: (
    stageId: number,
    charId: CharacterId,
    partnerId: CharacterId,
    mapLayout: MapLayoutChoice,
    difficultyTier: DifficultyTier,
    calamities: CalamityId[]
  ) => void;
  onResumeMidRun: () => void;
  onLogout: () => void;
}

type Tab = 'play' | 'relics' | 'pets' | 'eggs' | 'skins' | 'shop' | 'codex' | 'records';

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
  const [selectedDifficulty, setSelectedDifficulty] = useState<DifficultyTier>(1);
  const [selectedCalamities, setSelectedCalamities] = useState<CalamityId[]>([]);
  const [selectedLayout, setSelectedLayout] = useState<MapLayoutChoice>('random');
  const [bgmMuted, setBgmMuted] = useState(soundEngine.bgmMuted);
  const [sfxMuted, setSfxMuted] = useState(soundEngine.sfxMuted);

  useEffect(() => {
    soundEngine.setLobbyBgm(true);
    const unlock = () => soundEngine.unlockAudio();
    window.addEventListener('pointerdown', unlock, { passive: true });
    window.addEventListener('keydown', unlock, { passive: true });
    return () => {
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
      soundEngine.setLobbyBgm(false);
    };
  }, []);

  const toggleCalamity = (id: CalamityId) => {
    setSelectedCalamities((prev) => (prev.includes(id) ? prev.filter((c) => c !== id) : [...prev, id]));
  };

  // Wardrobe state
  const [wardrobeChar, setWardrobeChar] = useState<CharacterId>('lin_salmon');
  const [wardrobeBusy, setWardrobeBusy] = useState(false);
  const [wardrobeMsg, setWardrobeMsg] = useState<string | null>(null);

  const stageClears = profile.stage_clears ?? {};
  const equippedSkins = profile.equipped_skins ?? {};
  const totalCollectedSkins = countCollectedExclusiveSkins(profile.unlocked_char_skins);
  const wardrobeUnlockedSkins = getCharUnlockedSkins(profile.unlocked_char_skins, wardrobeChar);

  const getMaxUnlockedDiff = (stageId: number): DifficultyTier => {
    const cleared = stageClears[String(stageId)] ?? 0;
    return Math.min(5, Math.max(1, cleared + 1)) as DifficultyTier;
  };

  const maxUnlockedDifficulty = getMaxUnlockedDiff(selectedStage);
  const activeDiffDef = getDifficultyDef(
    Math.min(selectedDifficulty, maxUnlockedDifficulty) as DifficultyTier
  );

  const handleSelectStage = (stageId: number) => {
    setSelectedStage(stageId);
    const maxTier = getMaxUnlockedDiff(stageId);
    if (selectedDifficulty > maxTier) {
      setSelectedDifficulty(maxTier);
    }
  };

  const handleSelectChar = (id: CharacterId) => {
    setSelectedChar(id);
    if (selectedPartner === id) {
      const other = CHARACTER_LIST.find((c) => c.id !== id)!;
      setSelectedPartner(other.id);
    }
  };

  const handleUnlockSkin = async (charId: CharacterId, skinId: SkinId) => {
    if (wardrobeBusy) return;
    setWardrobeBusy(true);
    setWardrobeMsg(null);
    try {
      const updated = await unlockSkin(charId, skinId);
      onProfileUpdate(updated);
      setWardrobeMsg(
        `🎉 已解鎖 ${CHARACTERS[charId].name} 專屬造型【${getCharacterSkinName(charId, skinId)}】！`
      );
    } catch (e) {
      setWardrobeMsg(e instanceof Error ? e.message : '解鎖造型失敗');
    } finally {
      setWardrobeBusy(false);
    }
  };

  const handleEquipSkin = async (charId: CharacterId, skinId: SkinId) => {
    if (wardrobeBusy) return;
    setWardrobeBusy(true);
    setWardrobeMsg(null);
    try {
      const updated = await equipSkin(charId, skinId);
      onProfileUpdate(updated);
      setWardrobeMsg(
        `✨ ${CHARACTERS[charId].name} 已換上專屬造型【${getCharacterSkinName(charId, skinId)}】（純外觀）！`
      );
    } catch (e) {
      setWardrobeMsg(e instanceof Error ? e.message : '更換造型失敗');
    } finally {
      setWardrobeBusy(false);
    }
  };

  const wardrobeEquippedSkin: SkinId = equippedSkins[wardrobeChar] ?? 'classic';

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
      <div className="mc-panel lobby-topbar">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap', flex: '1 1 auto' }}>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 8, flexWrap: 'wrap' }}>
            <span className="lobby-title">鮭魚兄弟雙人成行</span>
            <span style={{ fontSize: 11.5, color: '#94a3b8' }}>
              <strong style={{ color: '#f8fafc' }}>{profile.username}</strong>
            </span>
          </div>
          <div className="lobby-topbar-actions">
            <button
              className={`mc-btn lobby-util-btn ${bgmMuted ? '' : 'mc-btn-cyan'}`}
              onClick={() => setBgmMuted(soundEngine.toggleBgm())}
            >
              {bgmMuted ? '🎵關' : '🎵開'}
            </button>
            <button
              className={`mc-btn lobby-util-btn ${sfxMuted ? '' : 'mc-btn-green'}`}
              onClick={() => setSfxMuted(soundEngine.toggleSfx())}
            >
              {sfxMuted ? '🔇關' : '🔊開'}
            </button>
            <button className="mc-btn lobby-util-btn" onClick={onLogout}>
              切換
            </button>
          </div>
        </div>

        <div className="lobby-topbar-stats">
          <span style={{ color: '#facc15', fontWeight: 900 }}>🪙 {profile.gold.toLocaleString()}G</span>
          <span style={{ color: '#34d399', fontWeight: 900 }}>🧬 {profile.dino_cores ?? 0}核晶</span>
          <span style={{ color: computeFamilyPower(profile).color, fontWeight: 900 }}>
            🏆 {computeFamilyPower(profile).score.toLocaleString()}
          </span>
          <span style={{ color: '#4ade80' }}>殺:{profile.total_kills.toLocaleString()}</span>
          <span style={{ color: '#f472b6' }}>
            🎨 {totalCollectedSkins}/{TOTAL_COLLECTIBLE_SKINS}
          </span>
          {profile.dino_kills > 0 && <span style={{ color: '#f87171' }}>🦖 {profile.dino_kills}</span>}
        </div>
      </div>

      {/* Nav Tabs (Compact 4x2 Grid on Mobile, Slim Flex Row on Desktop) */}
      <div className="lobby-nav">
        <button
          className={`mc-btn lobby-nav-btn ${tab === 'play' ? 'mc-btn-green' : ''}`}
          onClick={() => setTab('play')}
        >
          <span>⚔️</span>
          <span className="lobby-label-full">出發冒險</span>
          <span className="lobby-label-short">冒險</span>
        </button>
        <button
          className={`mc-btn lobby-nav-btn ${tab === 'relics' ? 'mc-btn-gold' : ''}`}
          onClick={() => setTab('relics')}
        >
          <span>🃏</span>
          <span className="lobby-label-full">
            命運聖物 ({(profile.equipped_relics ?? []).length}/{MAX_EQUIPPED_RELICS})
          </span>
          <span className="lobby-label-short">
            聖物{(profile.equipped_relics ?? []).length}/{MAX_EQUIPPED_RELICS}
          </span>
        </button>
        <button
          className={`mc-btn lobby-nav-btn ${tab === 'pets' ? 'mc-btn-cyan' : ''}`}
          onClick={() => setTab('pets')}
        >
          <span>🐾</span>
          <span className="lobby-label-full">
            守護靈寵物
            {profile.equipped_pet && PETS[profile.equipped_pet]
              ? ` (${PETS[profile.equipped_pet].icon}Lv.${profile.pet_levels?.[profile.equipped_pet] ?? 1})`
              : ''}
          </span>
          <span className="lobby-label-short">
            {profile.equipped_pet && PETS[profile.equipped_pet]
              ? `Lv.${profile.pet_levels?.[profile.equipped_pet] ?? 1}`
              : '寵物'}
          </span>
        </button>
        <button
          className={`mc-btn lobby-nav-btn ${tab === 'eggs' ? 'mc-btn-gold' : ''}`}
          onClick={() => setTab('eggs')}
        >
          <span>🥚</span>
          <span className="lobby-label-full">金蛋轉生 ({computeFamilyPower(profile).totalEggs})</span>
          <span className="lobby-label-short">金蛋{computeFamilyPower(profile).totalEggs}</span>
        </button>
        <button
          className={`mc-btn lobby-nav-btn ${tab === 'shop' ? 'mc-btn-gold' : ''}`}
          onClick={() => setTab('shop')}
        >
          <span>🛒</span>
          <span className="lobby-label-full">永久成長商店</span>
          <span className="lobby-label-short">商店</span>
        </button>
        <button
          className={`mc-btn lobby-nav-btn ${tab === 'skins' ? 'mc-btn-gold' : ''}`}
          onClick={() => setTab('skins')}
        >
          <span>🎨</span>
          <span className="lobby-label-full">
            專屬造型 ({totalCollectedSkins}/{TOTAL_COLLECTIBLE_SKINS})
          </span>
          <span className="lobby-label-short">
            造型{totalCollectedSkins}
          </span>
        </button>
        <button
          className={`mc-btn lobby-nav-btn ${tab === 'codex' ? 'mc-btn-cyan' : ''}`}
          onClick={() => setTab('codex')}
        >
          <span>📖</span>
          <span className="lobby-label-full">武器融合圖鑑</span>
          <span className="lobby-label-short">圖鑑</span>
        </button>
        <button
          className={`mc-btn lobby-nav-btn ${tab === 'records' ? 'mc-btn-cyan' : ''}`}
          onClick={() => setTab('records')}
        >
          <span>🏆</span>
          <span className="lobby-label-full">歷史戰績</span>
          <span className="lobby-label-short">戰績</span>
        </button>
      </div>

      {/* Main Content */}
      <div className="mc-scroll lobby-content">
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
                1. 選擇主控角色（WASD / 觸控搖桿移動、自動索敵射擊）
              </h3>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))', gap: 12 }}>
                {CHARACTER_LIST.map((c) => {
                  const active = selectedChar === c.id;
                  const charSkin: SkinId = equippedSkins[c.id] ?? 'classic';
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
                      <PixelPortrait kind="character" id={c.id} skinId={charSkin} size={62} />
                      <div style={{ flex: 1 }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                          <span style={{ fontWeight: 900, fontSize: 17, color: c.primaryColor }}>
                            {c.name}
                          </span>
                          <span style={{ fontSize: 11, color: '#cbd5e1' }}>
                            {charSkin !== 'classic'
                              ? `${SKINS[charSkin].icon} ${getCharacterSkinName(c.id, charSkin)}`
                              : c.title}
                          </span>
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
                  const pSkin: SkinId = equippedSkins[c.id] ?? 'classic';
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
                      <PixelPortrait kind="character" id={c.id} skinId={pSkin} size={50} />
                      <div style={{ flex: 1 }}>
                        <div style={{ fontWeight: 900, fontSize: 15, color: c.primaryColor }}>
                          {c.name}（AI 夥伴）{pSkin !== 'classic' ? ` ${SKINS[pSkin].icon}` : ''}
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

            {/* Step 3: Select Stage & Escalating Difficulty Tier */}
            <div>
              <h3 style={{ margin: '0 0 10px', color: '#4ade80', fontSize: 16 }}>
                3. 選擇麥塊生態關卡與挑戰難度（每關 10 分鐘・每 2 分鐘出小 Boss・10 分鐘恐龍清場！）
              </h3>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))', gap: 12 }}>
                {STAGES.map((st) => {
                  const unlocked = profile.unlocked_stages.includes(st.id);
                  const active = selectedStage === st.id;
                  const highestCleared = stageClears[String(st.id)] ?? 0;
                  return (
                    <div
                      key={st.id}
                      className="mc-panel"
                      onClick={() => unlocked && handleSelectStage(st.id)}
                      style={{
                        padding: 14,
                        cursor: unlocked ? 'pointer' : 'not-allowed',
                        opacity: unlocked ? 1 : 0.5,
                        borderColor: active ? st.themeColor : '#0c0e14',
                        borderTop: `6px solid ${st.themeColor}`,
                        background: active ? '#2c3345' : '#232836',
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                        <span style={{ fontWeight: 900, fontSize: 16, color: '#f8fafc' }}>{st.name}</span>
                        <span style={{ fontSize: 11, color: unlocked ? '#4ade80' : '#f87171', fontWeight: 800 }}>
                          {unlocked ? `金幣 x${st.goldMult}` : '🔒 通過前一關解鎖'}
                        </span>
                      </div>
                      <div style={{ fontSize: 12, color: '#cbd5e1', marginTop: 6 }}>{st.description}</div>
                      {unlocked && (
                        <div style={{ fontSize: 11, marginTop: 8, color: highestCleared > 0 ? '#fde047' : '#94a3b8', fontWeight: 800 }}>
                          {highestCleared > 0
                            ? `🏆 最高通關難度：${getDifficultyDef(highestCleared as DifficultyTier).icon} ${
                                getDifficultyDef(highestCleared as DifficultyTier).name
                              }`
                            : '🆕 尚未通關（破關後解鎖更高難度重玩！）'}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* 5-Tier Difficulty Selector for Selected Stage */}
              <div
                className="mc-panel"
                style={{
                  marginTop: 12,
                  padding: '12px 14px',
                  background: '#1a2030',
                  borderColor: activeDiffDef.color,
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: 8,
                    marginBottom: 10,
                  }}
                >
                  <span style={{ fontWeight: 900, fontSize: 14, color: '#fde047' }}>
                    🔥 第 {selectedStage} 關・選擇挑戰難度（破關即可逐階解鎖，強度與金幣遞增！）
                  </span>
                  <span style={{ fontSize: 11.5, color: '#cbd5e1' }}>
                    已解鎖至：{getDifficultyDef(maxUnlockedDifficulty).icon} {getDifficultyDef(maxUnlockedDifficulty).name}
                  </span>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(175px, 1fr))', gap: 8 }}>
                  {DIFFICULTIES.map((d) => {
                    const isUnlocked = d.tier <= maxUnlockedDifficulty;
                    const isCleared = d.tier <= (stageClears[String(selectedStage)] ?? 0);
                    const isSelected = activeDiffDef.tier === d.tier;
                    return (
                      <div
                        key={d.tier}
                        className="mc-panel"
                        onClick={() => isUnlocked && setSelectedDifficulty(d.tier)}
                        style={{
                          padding: '9px 11px',
                          cursor: isUnlocked ? 'pointer' : 'not-allowed',
                          opacity: isUnlocked ? 1 : 0.45,
                          borderColor: isSelected ? d.color : '#0c0e14',
                          borderLeft: `4px solid ${d.color}`,
                          background: isSelected ? '#2c354c' : '#202636',
                        }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 4 }}>
                          <span style={{ fontWeight: 900, fontSize: 13.5, color: d.color }}>
                            {d.icon} {d.name}
                          </span>
                          <span style={{ fontSize: 10.5, fontWeight: 800, color: isCleared ? '#4ade80' : '#94a3b8' }}>
                            {isCleared ? '✅已通關' : isUnlocked ? '可挑戰' : '🔒鎖定'}
                          </span>
                        </div>
                        <div style={{ fontSize: 10.5, color: '#cbd5e1', marginTop: 5, lineHeight: 1.45 }}>
                          怪血量 <strong>x{d.hpMult}</strong>・怪速 <strong>x{d.speedMult}</strong>
                          <br />
                          怪密度 <strong>x{d.spawnMult}</strong>・金幣 <strong style={{ color: '#facc15' }}>x{d.goldMult}</strong>
                        </div>
                        <div style={{ fontSize: 10, color: '#94a3b8', marginTop: 3 }}>
                          {isUnlocked ? d.description : '通關前一難度後解鎖'}
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Stackable Hardcore Calamity Modifiers (Heat System: +30% Gold each!) */}
                <div style={{ marginTop: 12, paddingTop: 10, borderTop: '1px dashed #334155' }}>
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      flexWrap: 'wrap',
                      gap: 6,
                      marginBottom: 8,
                    }}
                  >
                    <span style={{ fontWeight: 900, fontSize: 13.5, color: '#f87171' }}>
                      ☠️ 進階自選「災厄條款」（可自由複選疊加・每多勾 1 條金幣 +30%！）
                    </span>
                    <span style={{ fontSize: 11.5, fontWeight: 800, color: selectedCalamities.length > 0 ? '#fde047' : '#94a3b8' }}>
                      已啟用 {selectedCalamities.length} 條｜災厄金幣倍率 ×{getCalamityGoldMult(selectedCalamities).toFixed(1)}
                    </span>
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(175px, 1fr))', gap: 7 }}>
                    {CALAMITIES.map((cal) => {
                      const active = selectedCalamities.includes(cal.id);
                      return (
                        <div
                          key={cal.id}
                          className="mc-panel"
                          onClick={() => toggleCalamity(cal.id)}
                          style={{
                            padding: '8px 10px',
                            cursor: 'pointer',
                            borderColor: active ? cal.color : '#0c0e14',
                            borderLeft: `4px solid ${cal.color}`,
                            background: active ? '#3a1d28' : '#181e2c',
                          }}
                        >
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 4 }}>
                            <span style={{ fontWeight: 900, fontSize: 12.5, color: active ? '#fef08a' : cal.color }}>
                              {cal.icon} {cal.name}
                            </span>
                            <span
                              style={{
                                fontSize: 10,
                                fontWeight: 900,
                                color: active ? '#4ade80' : '#facc15',
                              }}
                            >
                              {active ? '✔ 啟用' : `+${cal.goldBonusPct}%G`}
                            </span>
                          </div>
                          <div style={{ fontSize: 10, color: '#cbd5e1', marginTop: 4, lineHeight: 1.4 }}>
                            {cal.description}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>

            {/* Step 4: Select Map Layout Shape (10x Expanded 800,000x800,000 Seamless Endless World!) */}
            <div>
              <h3 style={{ margin: '0 0 10px', color: '#c084fc', fontSize: 16 }}>
                4. 選擇地圖地形形狀（再擴大 10 倍・800,000 × 800,000 上下左右無縫銜接・沒有盡頭！）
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

            {/* Pre-Run Meta-Progression Loadout Strip (#5/#7/#8) */}
            <div
              className="mc-panel"
              style={{
                padding: '10px 14px',
                background: 'rgba(15, 23, 42, 0.78)',
                borderColor: '#6366f1',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: 10,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap', fontSize: 12 }}>
                <span style={{ color: '#c084fc', fontWeight: 900 }}>
                  🃏 聖物卡：
                  {(profile.equipped_relics ?? []).length > 0
                    ? (profile.equipped_relics ?? [])
                        .map((rid) => (RELICS[rid] ? `${RELICS[rid].icon}${RELICS[rid].name}` : ''))
                        .join('・')
                    : '尚未裝備（點右側配置）'}
                </span>
                <span style={{ color: '#38bdf8', fontWeight: 900 }}>
                  🐾 守護靈：
                  {profile.equipped_pet && PETS[profile.equipped_pet]
                    ? `${PETS[profile.equipped_pet].icon} ${PETS[profile.equipped_pet].name} Lv.${profile.pet_levels?.[profile.equipped_pet] ?? 1}`
                    : '無'}
                </span>
                <span style={{ color: '#facc15', fontWeight: 900 }}>
                  🥚 {CHARACTERS[selectedChar].name} 金蛋：×{getGoldenEggsForChar(profile, selectedChar).count}
                </span>
              </div>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                <button className="mc-btn" style={{ padding: '4px 9px', fontSize: 11 }} onClick={() => setTab('relics')}>
                  配聖物卡
                </button>
                <button className="mc-btn" style={{ padding: '4px 9px', fontSize: 11 }} onClick={() => setTab('pets')}>
                  選守護靈
                </button>
                <button className="mc-btn" style={{ padding: '4px 9px', fontSize: 11 }} onClick={() => setTab('eggs')}>
                  孵金蛋
                </button>
              </div>
            </div>

            {/* Launch Button */}
            <div style={{ display: 'flex', justifyContent: 'center', marginTop: 6 }}>
              <button
                className="mc-btn mc-btn-green"
                style={{ fontSize: 'clamp(14px, 3.6vw, 19px)', padding: '12px 22px', letterSpacing: 1, maxWidth: '100%' }}
                onClick={() =>
                  onStartGame(
                    selectedStage,
                    selectedChar,
                    selectedPartner,
                    selectedLayout,
                    activeDiffDef.tier,
                    selectedCalamities
                  )
                }
              >
                ▶ 開始雙人成行！（第{selectedStage}關 {activeDiffDef.icon}
                {activeDiffDef.name}
                {selectedCalamities.length > 0 ? `＋☠️${selectedCalamities.length}災厄` : ''}・
                {CHARACTERS[selectedChar].name} ＋ {CHARACTERS[selectedPartner].name}）
              </button>
            </div>
          </div>
        )}

        {/* Per-Character Exclusive Cosmetic Skin Wardrobe (Zero Stat Bonuses!) */}
        {tab === 'skins' && (
          <div style={{ maxWidth: 1080, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div
              className="mc-panel"
              style={{
                padding: '14px 18px',
                background: 'linear-gradient(90deg, rgba(88, 28, 135, 0.55), rgba(30, 58, 138, 0.55))',
                borderColor: '#f472b6',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: 10,
              }}
            >
              <div>
                <div style={{ fontWeight: 900, fontSize: 17, color: '#fbcfe8' }}>
                  🎨 角色專屬造型衣櫥（總蒐集 {totalCollectedSkins} / {TOTAL_COLLECTIBLE_SKINS} 套）
                </div>
                <div style={{ fontSize: 12.5, color: '#e2e8f0', marginTop: 3 }}>
                  ✨ <strong>每個角色各自擁有專屬造型・完全不附加任何戰鬥能力</strong>！
                  <strong style={{ color: '#fde047' }}> 每次通關（撐過 10 分鐘）必隨機免費掉落 1 套未擁有的角色專屬造型</strong>
                  （高機率優先開出本局上場的主控或 AI 夥伴！），也可用金幣直接蒐集！
                </div>
              </div>
              <div style={{ color: '#facc15', fontWeight: 900, fontSize: 16 }}>🪙 目前金幣：{profile.gold} G</div>
            </div>

            {wardrobeMsg && (
              <div
                className="mc-panel"
                style={{
                  padding: '10px 14px',
                  background: '#1e293b',
                  borderColor: '#38bdf8',
                  color: '#7dd3fc',
                  fontWeight: 800,
                  fontSize: 13,
                }}
              >
                {wardrobeMsg}
              </div>
            )}

            {/* Character selector strip with individual X/6 progress */}
            <div>
              <div style={{ fontSize: 13.5, fontWeight: 900, color: '#fde047', marginBottom: 8 }}>
                步驟 1：選擇要查看或換裝的角色（每位角色各有 {COLLECTIBLE_SKIN_IDS.length} 套專屬可蒐集造型）
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                {CHARACTER_LIST.map((c) => {
                  const isSel = wardrobeChar === c.id;
                  const cSkin: SkinId = equippedSkins[c.id] ?? 'classic';
                  const cOwnedCount = getCharUnlockedSkins(profile.unlocked_char_skins, c.id).filter(
                    (s) => s !== 'classic'
                  ).length;
                  return (
                    <div
                      key={c.id}
                      className="mc-panel"
                      onClick={() => setWardrobeChar(c.id)}
                      style={{
                        padding: '8px 10px',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        gap: 8,
                        borderColor: isSel ? '#facc15' : '#0c0e14',
                        background: isSel ? '#2e384d' : '#1e2433',
                      }}
                    >
                      <PixelPortrait kind="character" id={c.id} skinId={cSkin} size={36} />
                      <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                          <span style={{ fontWeight: 900, fontSize: 13, color: c.primaryColor }}>{c.name}</span>
                          <span
                            style={{
                              fontSize: 10,
                              fontWeight: 900,
                              color: cOwnedCount === COLLECTIBLE_SKIN_IDS.length ? '#4ade80' : '#f472b6',
                              background: 'rgba(15,23,42,0.75)',
                              padding: '0 4px',
                              border: '1px solid #334155',
                            }}
                          >
                            {cOwnedCount}/{COLLECTIBLE_SKIN_IDS.length}
                          </span>
                        </div>
                        <div style={{ fontSize: 10.5, color: '#cbd5e1' }}>
                          {SKINS[cSkin].icon} {getCharacterSkinName(c.id, cSkin)}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Active Character Live Preview */}
            <div
              className="mc-panel"
              style={{
                padding: '16px 20px',
                background: '#182032',
                borderColor: SKINS[wardrobeEquippedSkin].accent,
                display: 'flex',
                alignItems: 'center',
                gap: 20,
                flexWrap: 'wrap',
              }}
            >
              <div
                style={{
                  background: 'radial-gradient(circle, rgba(255,255,255,0.12) 0%, rgba(15,23,42,0.8) 70%)',
                  border: `2px solid ${SKINS[wardrobeEquippedSkin].accent}`,
                  padding: 8,
                }}
              >
                <PixelPortrait kind="character" id={wardrobeChar} skinId={wardrobeEquippedSkin} size={108} />
              </div>
              <div style={{ flex: 1, minWidth: 220 }}>
                <div style={{ fontSize: 18, fontWeight: 900, color: CHARACTERS[wardrobeChar].primaryColor }}>
                  {CHARACTERS[wardrobeChar].name} — 目前穿搭：{SKINS[wardrobeEquippedSkin].icon}{' '}
                  <span style={{ color: SKINS[wardrobeEquippedSkin].accent }}>
                    {getCharacterSkinName(wardrobeChar, wardrobeEquippedSkin)}
                  </span>
                </div>
                <div style={{ fontSize: 13, color: '#cbd5e1', marginTop: 6 }}>
                  {SKINS[wardrobeEquippedSkin].description}
                </div>
                <div style={{ fontSize: 11.5, color: '#94a3b8', marginTop: 6 }}>
                  ※ 每個角色的造型為獨立專屬收藏，僅改變角色服飾色彩、靈氣與專屬頭飾，完全不影響血量、攻擊、防禦或移速。
                </div>
              </div>
            </div>

            {/* 7 Exclusive Skins for Selected Character */}
            <div>
              <div style={{ fontSize: 13.5, fontWeight: 900, color: '#38bdf8', marginBottom: 8 }}>
                步驟 2：「{CHARACTERS[wardrobeChar].name}」專屬造型收藏（已擁有{' '}
                {wardrobeUnlockedSkins.filter((s) => s !== 'classic').length} / {COLLECTIBLE_SKIN_IDS.length}）
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 12 }}>
                {SKIN_LIST.map((skin) => {
                  const owned = wardrobeUnlockedSkins.includes(skin.id);
                  const equipped = wardrobeEquippedSkin === skin.id;
                  const canAfford = profile.gold >= skin.cost;
                  const exclusiveName = getCharacterSkinName(wardrobeChar, skin.id);
                  return (
                    <div
                      key={skin.id}
                      className="mc-panel"
                      style={{
                        padding: 14,
                        borderColor: equipped ? '#4ade80' : owned ? skin.accent : '#334155',
                        borderTop: `5px solid ${skin.accent}`,
                        background: equipped ? '#1f332c' : '#212737',
                        display: 'flex',
                        flexDirection: 'column',
                        justifyContent: 'space-between',
                        gap: 10,
                      }}
                    >
                      <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
                        <div
                          style={{
                            background: 'rgba(15, 23, 42, 0.7)',
                            border: `1px solid ${skin.accent}`,
                            padding: 4,
                            flexShrink: 0,
                          }}
                        >
                          <PixelPortrait kind="character" id={wardrobeChar} skinId={skin.id} size={64} />
                        </div>
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div style={{ fontWeight: 900, fontSize: 15, color: skin.accent }}>
                            {skin.icon} {exclusiveName}
                          </div>
                          <div style={{ fontSize: 10.5, color: '#94a3b8', marginTop: 1 }}>
                            {CHARACTERS[wardrobeChar].name}專屬・{skin.name}主題
                          </div>
                          <div style={{ fontSize: 11.5, color: '#cbd5e1', marginTop: 3, lineHeight: 1.4 }}>
                            {skin.description}
                          </div>
                          {skin.unlockHint && !owned && (
                            <div style={{ fontSize: 10.5, color: '#fde047', marginTop: 4, fontWeight: 800 }}>
                              🎁 {skin.unlockHint}
                            </div>
                          )}
                        </div>
                      </div>

                      <div>
                        {equipped ? (
                          <button className="mc-btn mc-btn-green" disabled style={{ width: '100%', fontSize: 13 }}>
                            ✅ 裝備中
                          </button>
                        ) : owned ? (
                          <button
                            className="mc-btn mc-btn-cyan"
                            disabled={wardrobeBusy}
                            style={{ width: '100%', fontSize: 13 }}
                            onClick={() => handleEquipSkin(wardrobeChar, skin.id)}
                          >
                            👕 換上「{exclusiveName}」
                          </button>
                        ) : (
                          <button
                            className={`mc-btn ${canAfford ? 'mc-btn-gold' : ''}`}
                            disabled={wardrobeBusy || !canAfford}
                            style={{ width: '100%', fontSize: 13, opacity: canAfford ? 1 : 0.6 }}
                            onClick={() => handleUnlockSkin(wardrobeChar, skin.id)}
                          >
                            {canAfford ? `🪙 ${skin.cost} G 直接解鎖` : `🎁 通關隨機掉 / ${skin.cost} G`}
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {tab === 'relics' && (
          <div style={{ maxWidth: 1080, margin: '0 auto' }}>
            <RelicsPanel profile={profile} onProfileUpdate={onProfileUpdate} />
          </div>
        )}

        {tab === 'pets' && (
          <div style={{ maxWidth: 1080, margin: '0 auto' }}>
            <PetsPanel profile={profile} onProfileUpdate={onProfileUpdate} />
          </div>
        )}

        {tab === 'eggs' && (
          <div style={{ maxWidth: 1020, margin: '0 auto' }}>
            <GoldenEggsPanel profile={profile} onProfileUpdate={onProfileUpdate} />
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
                {profile.recent_records.map((r, idx) => {
                  const rDiff = getDifficultyDef((r.difficulty_tier ?? 1) as DifficultyTier);
                  return (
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
                      <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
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
                        <span
                          style={{
                            padding: '1px 6px',
                            border: `1px solid ${rDiff.color}`,
                            color: rDiff.color,
                            fontSize: 11.5,
                            fontWeight: 900,
                          }}
                        >
                          {rDiff.icon} {rDiff.name}
                        </span>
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
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
