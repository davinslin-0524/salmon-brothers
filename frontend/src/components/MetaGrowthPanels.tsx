import React, { useState } from 'react';
import { equipPet, equipRelics, hatchGoldenEggs, unlockRelic, upgradePet } from '../api';
import {
  CHARACTER_LIST,
  CHARACTERS,
  computeFamilyPower,
  getGoldenEggsForChar,
  getPetEvoStage,
  getPetUpgradeCost,
  GOLDEN_EGG_GOLD_COST,
  GOLDEN_EGGS_PER_CORE,
  MAX_EQUIPPED_RELICS,
  PET_LIST,
  PETS,
  RELIC_LIST,
  RELICS,
  STARTER_RELIC_IDS,
} from '../game/data';
import { CharacterId, PetId, PlayerProfile, RelicId } from '../game/types';

interface PanelProps {
  profile: PlayerProfile;
  onProfileUpdate: (p: PlayerProfile) => void;
}

// =========================================================
// #5: 🃏 命運塔羅／聖物卡組 (開局自選最多 3 張流派核心卡)
// =========================================================
export const RelicsPanel: React.FC<PanelProps> = ({ profile, onProfileUpdate }) => {
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  const unlocked = profile.unlocked_relics ?? STARTER_RELIC_IDS;
  const equipped = profile.equipped_relics ?? [];

  const handleUnlock = async (id: RelicId) => {
    if (busy) return;
    setBusy(true);
    setMsg(null);
    try {
      const updated = await unlockRelic(id);
      onProfileUpdate(updated);
      setMsg(`🃏 成功解鎖命運聖物卡【${RELICS[id].roman}. ${RELICS[id].name}】！`);
    } catch (e) {
      setMsg(e instanceof Error ? e.message : '解鎖失敗');
    } finally {
      setBusy(false);
    }
  };

  const handleToggleEquip = async (id: RelicId) => {
    if (busy) return;
    const isEquipped = equipped.includes(id);
    let next: RelicId[];
    if (isEquipped) {
      next = equipped.filter((r) => r !== id);
    } else {
      if (equipped.length >= MAX_EQUIPPED_RELICS) {
        setMsg(`最多同時裝備 ${MAX_EQUIPPED_RELICS} 張聖物卡，請先卸下一張！`);
        return;
      }
      next = [...equipped, id];
    }
    setBusy(true);
    setMsg(null);
    try {
      const updated = await equipRelics(next);
      onProfileUpdate(updated);
      setMsg(
        isEquipped
          ? `已卸下【${RELICS[id].name}】`
          : `✨ 已裝備流派核心卡【${RELICS[id].roman}. ${RELICS[id].name}】（${next.length}/${MAX_EQUIPPED_RELICS}）`
      );
    } catch (e) {
      setMsg(e instanceof Error ? e.message : '切換裝備失敗');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div
        className="mc-panel"
        style={{
          padding: '14px 18px',
          background: 'linear-gradient(90deg, rgba(88, 28, 135, 0.52), rgba(15, 23, 42, 0.85))',
          borderColor: '#c084fc',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 12,
        }}
      >
        <div>
          <h3 style={{ margin: 0, color: '#e9d5ff', fontSize: 18 }}>
            🃏 命運塔羅／聖物卡組（開局裝備最多 {MAX_EQUIPPED_RELICS} 張）
          </h3>
          <div style={{ fontSize: 12, color: '#cbd5e1', marginTop: 4 }}>
            每張聖物卡都能直接改寫戰鬥規則，決定你這局的終極 BD 流派！已解鎖 {unlocked.length} / {RELIC_LIST.length} 張。
          </div>
        </div>
        <div className="mc-panel" style={{ padding: '8px 14px', color: '#facc15', fontWeight: 900, fontSize: 16 }}>
          🪙 {profile.gold} G
        </div>
      </div>

      {/* Equipped 3-Slot Bar */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10 }}>
        {[0, 1, 2].map((slotIdx) => {
          const rid = equipped[slotIdx];
          const def = rid ? RELICS[rid] : null;
          return (
            <div
              key={slotIdx}
              className="mc-panel"
              onClick={() => def && handleToggleEquip(def.id)}
              style={{
                padding: '10px 12px',
                cursor: def ? 'pointer' : 'default',
                borderColor: def ? def.color : '#334155',
                background: def ? 'rgba(30, 41, 59, 0.92)' : 'rgba(15, 23, 42, 0.55)',
                display: 'flex',
                alignItems: 'center',
                gap: 10,
                minHeight: 58,
              }}
            >
              <span style={{ fontSize: 24 }}>{def ? def.icon : '🂠'}</span>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 13, fontWeight: 900, color: def ? def.color : '#64748b' }}>
                  {def ? `${def.roman}. ${def.name}` : `卡槽 #${slotIdx + 1}（未裝備）`}
                </div>
                <div style={{ fontSize: 11, color: '#94a3b8' }}>
                  {def ? `${def.tag} ・點擊卸下` : '從下方點選已解鎖聖物卡'}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {msg && (
        <div
          style={{
            padding: '8px 12px',
            background: 'rgba(192,132,252,0.16)',
            border: '2px solid #c084fc',
            fontSize: 13,
            color: '#f3e8ff',
          }}
        >
          {msg}
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: 12 }}>
        {RELIC_LIST.map((r) => {
          const isUnlocked = unlocked.includes(r.id);
          const isEquipped = equipped.includes(r.id);
          const canAfford = profile.gold >= r.cost;
          return (
            <div
              key={r.id}
              className="mc-panel"
              style={{
                padding: 14,
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                gap: 10,
                borderColor: isEquipped ? r.color : '#0c0e14',
                borderTop: `5px solid ${r.color}`,
                background: isEquipped ? '#232842' : '#1b2030',
              }}
            >
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span style={{ fontSize: 22 }}>{r.icon}</span>
                    <div>
                      <div style={{ fontWeight: 900, fontSize: 15, color: r.color }}>
                        {r.roman}. {r.name}
                      </div>
                      <span
                        style={{
                          fontSize: 10,
                          padding: '1px 6px',
                          background: 'rgba(255,255,255,0.08)',
                          color: '#e2e8f0',
                          fontWeight: 700,
                        }}
                      >
                        {r.tag}
                      </span>
                    </div>
                  </div>
                  {isEquipped && (
                    <span
                      style={{
                        fontSize: 11,
                        fontWeight: 900,
                        color: '#0f172a',
                        background: r.color,
                        padding: '2px 7px',
                      }}
                    >
                      已裝備
                    </span>
                  )}
                </div>
                <div style={{ fontSize: 12, color: '#cbd5e1', marginTop: 8, lineHeight: 1.45 }}>{r.description}</div>
              </div>

              {isUnlocked ? (
                <button
                  className={`mc-btn ${isEquipped ? 'mc-btn-gold' : 'mc-btn-green'}`}
                  disabled={busy}
                  onClick={() => handleToggleEquip(r.id)}
                  style={{ width: '100%', padding: '8px 10px', fontSize: 13 }}
                >
                  {isEquipped ? '卸下聖物卡' : equipped.length >= MAX_EQUIPPED_RELICS ? '卡槽已滿 (3/3)' : '✨ 裝備出戰'}
                </button>
              ) : (
                <button
                  className={`mc-btn ${canAfford ? 'mc-btn-green' : ''}`}
                  disabled={busy || !canAfford}
                  onClick={() => handleUnlock(r.id)}
                  style={{ width: '100%', padding: '8px 10px', fontSize: 13, opacity: canAfford ? 1 : 0.6 }}
                >
                  🔒 解鎖聖物卡（🪙 {r.cost} G）
                </button>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};

// =========================================================
// #7: 🐾 局外寵物／守護靈育成系統 (Lv.1→10 三階進化)
// =========================================================
export const PetsPanel: React.FC<PanelProps> = ({ profile, onProfileUpdate }) => {
  const [busyId, setBusyId] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);

  const petLevels = profile.pet_levels ?? {};
  const equippedPet = profile.equipped_pet ?? '';
  const activeDef = equippedPet ? PETS[equippedPet] : null;
  const activeLv = equippedPet ? petLevels[equippedPet] || 0 : 0;

  const handleUpgrade = async (petId: PetId) => {
    if (busyId) return;
    setBusyId(petId);
    setMsg(null);
    const prevLv = petLevels[petId] || 0;
    try {
      const updated = await upgradePet(petId);
      onProfileUpdate(updated);
      const newLv = updated.pet_levels?.[petId] || prevLv + 1;
      const def = PETS[petId];
      const evoLabel = def.evoNames[getPetEvoStage(newLv)];
      setMsg(
        prevLv === 0
          ? `🎉 成功領養守護靈【${def.icon} ${def.name}】！`
          : `✨ 【${def.name}】升至 Lv.${newLv}（${evoLabel}）！`
      );
    } catch (e) {
      setMsg(e instanceof Error ? e.message : '餵食升級失敗');
    } finally {
      setBusyId(null);
    }
  };

  const handleEquip = async (petId: PetId | '') => {
    if (busyId) return;
    setBusyId(petId || 'unequip');
    setMsg(null);
    try {
      const updated = await equipPet(petId);
      onProfileUpdate(updated);
      setMsg(petId ? `🐾 已派出【${PETS[petId].icon} ${PETS[petId].name}】跟隨作戰！` : '已讓守護靈休息');
    } catch (e) {
      setMsg(e instanceof Error ? e.message : '切換失敗');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div
        className="mc-panel"
        style={{
          padding: '14px 18px',
          background: 'linear-gradient(90deg, rgba(14, 116, 144, 0.5), rgba(30, 41, 59, 0.9))',
          borderColor: '#38bdf8',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 12,
        }}
      >
        <div>
          <h3 style={{ margin: 0, color: '#7dd3fc', fontSize: 18 }}>
            🐾 守護靈寵物育成（除 AI 夥伴外，再多 1 隻專屬跟隨守護靈！）
          </h3>
          <div style={{ fontSize: 12, color: '#cbd5e1', marginTop: 4 }}>
            餵食金幣升級至 Lv.4 解鎖「成長期光環」、Lv.8 進化為「究級體黃金王冠＋羽翼」！
            {activeDef && (
              <span style={{ color: '#fde047', fontWeight: 900, marginLeft: 8 }}>
                目前出戰：{activeDef.icon} {activeDef.name} Lv.{activeLv}（{activeDef.evoNames[getPetEvoStage(activeLv)]}）
              </span>
            )}
          </div>
        </div>
        <div className="mc-panel" style={{ padding: '8px 14px', color: '#facc15', fontWeight: 900, fontSize: 16 }}>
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

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(295px, 1fr))', gap: 12 }}>
        {PET_LIST.map((pet) => {
          const lv = petLevels[pet.id] || 0;
          const owned = lv > 0;
          const isMax = lv >= pet.maxLevel;
          const isEquipped = equippedPet === pet.id;
          const cost = getPetUpgradeCost(pet.id, lv);
          const canAfford = profile.gold >= cost;
          const evoStage = getPetEvoStage(Math.max(1, lv));
          const evoLabel = pet.evoNames[evoStage];

          return (
            <div
              key={pet.id}
              className="mc-panel"
              style={{
                padding: 14,
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                gap: 10,
                borderColor: isEquipped ? pet.color : '#0c0e14',
                borderLeft: `6px solid ${pet.color}`,
                background: isEquipped ? '#1d2b3a' : '#1b2030',
              }}
            >
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <div
                      style={{
                        width: 44,
                        height: 44,
                        borderRadius: '50%',
                        background: `${pet.color}28`,
                        border: `2px solid ${evoStage === 2 ? '#facc15' : pet.color}`,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: 24,
                        boxShadow: evoStage >= 1 ? `0 0 12px ${pet.color}88` : 'none',
                      }}
                    >
                      {pet.icon}
                    </div>
                    <div>
                      <div style={{ fontWeight: 900, fontSize: 16, color: pet.color }}>
                        {pet.name} {owned && <span style={{ color: '#f8fafc', fontSize: 13 }}>Lv.{lv}/{pet.maxLevel}</span>}
                      </div>
                      <div style={{ fontSize: 11, color: evoStage === 2 ? '#fde047' : '#94a3b8', fontWeight: 700 }}>
                        {owned ? `${evoStage === 2 ? '👑 ' : evoStage === 1 ? '✨ ' : ''}${evoLabel}` : '尚未領養'}
                      </div>
                    </div>
                  </div>
                  {isEquipped && (
                    <span style={{ fontSize: 11, fontWeight: 900, background: pet.color, color: '#0f172a', padding: '2px 8px' }}>
                      出戰中
                    </span>
                  )}
                </div>

                <div style={{ fontSize: 12, color: '#fde047', fontWeight: 700, marginTop: 8 }}>
                  被動：{pet.passiveText}
                </div>
                <div style={{ fontSize: 12, color: '#cbd5e1', marginTop: 4, lineHeight: 1.45 }}>
                  主動：{pet.activeText}
                </div>

                <div style={{ display: 'flex', gap: 3, marginTop: 8 }}>
                  {Array.from({ length: pet.maxLevel }).map((_, i) => (
                    <div
                      key={i}
                      style={{
                        flex: 1,
                        height: 6,
                        background: i < lv ? (i >= 7 ? '#facc15' : pet.color) : '#0f172a',
                        border: '1px solid #0c0e14',
                      }}
                    />
                  ))}
                </div>
              </div>

              <div style={{ display: 'flex', gap: 8 }}>
                <button
                  className={`mc-btn ${isMax ? '' : canAfford ? 'mc-btn-green' : ''}`}
                  disabled={isMax || !canAfford || busyId !== null}
                  onClick={() => handleUpgrade(pet.id)}
                  style={{ flex: 1, padding: '8px 10px', fontSize: 12 }}
                >
                  {isMax ? '👑 已達究級滿級' : owned ? `🍖 餵食升級 (${cost}G)` : `🐾 領養 (${cost}G)`}
                </button>
                {owned && (
                  <button
                    className={`mc-btn ${isEquipped ? 'mc-btn-gold' : ''}`}
                    disabled={busyId !== null}
                    onClick={() => handleEquip(isEquipped ? '' : pet.id)}
                    style={{ padding: '8px 12px', fontSize: 12 }}
                  >
                    {isEquipped ? '休息' : '出戰'}
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

// =========================================================
// #8: ♾️ 鮭魚金蛋無盡轉生＋恐龍核晶＋家族總戰力榜
// =========================================================
export const GoldenEggsPanel: React.FC<PanelProps> = ({ profile, onProfileUpdate }) => {
  const [targetChar, setTargetChar] = useState<CharacterId>('lin_salmon');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  const cores = profile.dino_cores ?? 0;
  const eggs = getGoldenEggsForChar(profile, targetChar);
  const power = computeFamilyPower(profile);

  const handleHatch = async (currency: 'gold' | 'core', count: number) => {
    if (busy || count <= 0) return;
    setBusy(true);
    setMsg(null);
    try {
      const updated = await hatchGoldenEggs(targetChar, currency, count);
      onProfileUpdate(updated);
      const gainedEggs = currency === 'core' ? count * GOLDEN_EGGS_PER_CORE : count;
      setMsg(
        `🥚 轉生成功！【${CHARACTERS[targetChar].name}】吸收了 ${gainedEggs} 顆鮭魚金蛋，永久屬性無上限暴漲！`
      );
    } catch (e) {
      setMsg(e instanceof Error ? e.message : '孵化失敗');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      {/* Family Power Score Banner */}
      <div
        className="mc-panel"
        style={{
          padding: '16px 20px',
          background: 'linear-gradient(90deg, rgba(161, 98, 7, 0.55), rgba(88, 28, 135, 0.55))',
          borderColor: '#facc15',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 12,
        }}
      >
        <div>
          <div style={{ fontSize: 12, color: '#fef08a', fontWeight: 700 }}>♾️ 無盡強化殿堂・家族總戰力指數</div>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 12, flexWrap: 'wrap', marginTop: 4 }}>
            <span style={{ fontSize: 28, fontWeight: 900, color: '#fde047' }}>
              🏆 {power.score.toLocaleString()}
            </span>
            <span style={{ fontSize: 15, fontWeight: 900, color: power.color }}>{power.title}</span>
          </div>
          <div style={{ fontSize: 12, color: '#e2e8f0', marginTop: 4 }}>
            全家族已吸收 🥚 {power.totalEggs} 顆鮭魚金蛋 ・ 🐾 守護靈總等級 {power.totalPetLevels} ・ 🦖 屠龍 {profile.dino_kills} 次
          </div>
        </div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <div className="mc-panel" style={{ padding: '8px 14px', color: '#facc15', fontWeight: 900, fontSize: 15 }}>
            🪙 {profile.gold.toLocaleString()} G
          </div>
          <div
            className="mc-panel"
            style={{
              padding: '8px 14px',
              color: '#34d399',
              fontWeight: 900,
              fontSize: 15,
              borderColor: '#34d399',
            }}
          >
            🧬 恐龍核晶 ×{cores}
          </div>
        </div>
      </div>

      <div style={{ fontSize: 12, color: '#cbd5e1', padding: '0 4px' }}>
        💡 <b>恐龍核晶取得方式</b>：每擊殺 1 隻小 Boss (+1)、擊殺大恐龍 (+3×難度)、通關 (+2×難度＋災厄數)。每 1 顆恐龍核晶可兌換 <b>{GOLDEN_EGGS_PER_CORE} 顆鮭魚金蛋</b>，或直接用 <b>{GOLDEN_EGG_GOLD_COST.toLocaleString()} G</b> 孵化，<b>完全沒有上限（∞）</b>！
      </div>

      {msg && (
        <div
          style={{
            padding: '8px 12px',
            background: 'rgba(250,204,21,0.16)',
            border: '2px solid #facc15',
            fontSize: 13,
            color: '#fef08a',
          }}
        >
          {msg}
        </div>
      )}

      {/* Character Selector Pills */}
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        {CHARACTER_LIST.map((c) => {
          const cEggs = getGoldenEggsForChar(profile, c.id).count;
          const active = targetChar === c.id;
          return (
            <button
              key={c.id}
              className={`mc-btn ${active ? 'mc-btn-gold' : ''}`}
              onClick={() => setTargetChar(c.id)}
              style={{ fontSize: 12, padding: '7px 12px' }}
            >
              {c.name} {cEggs > 0 ? `(🥚${cEggs})` : ''}
            </button>
          );
        })}
      </div>

      {/* Selected Character Golden Egg Vault */}
      <div
        className="mc-panel"
        style={{
          padding: 18,
          borderColor: '#facc15',
          background: '#1a1f2e',
          display: 'flex',
          flexDirection: 'column',
          gap: 14,
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
          <div>
            <div style={{ fontSize: 18, fontWeight: 900, color: CHARACTERS[targetChar].primaryColor }}>
              {CHARACTERS[targetChar].name} — 鮭魚金蛋轉生面板
            </div>
            <div style={{ fontSize: 12, color: '#94a3b8', marginTop: 2 }}>
              每吸收 1 顆金蛋，隨機永久疊加 2 項核心數值（暴擊傷害同步升級為 2 倍！）
            </div>
          </div>
          <div
            style={{
              padding: '6px 14px',
              background: 'rgba(250,204,21,0.18)',
              border: '2px solid #facc15',
              color: '#fde047',
              fontWeight: 900,
              fontSize: 16,
            }}
          >
            🥚 已吸收 {eggs.count.toLocaleString()} 顆 / ∞
          </div>
        </div>

        {/* 7 Stacked Stats Grid */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(155px, 1fr))', gap: 10 }}>
          {[
            { label: '⚔️ 永久攻擊', val: `+${eggs.attackPct.toFixed(1)}%`, color: '#fb923c' },
            { label: '❤️ 額外血量', val: `+${Math.floor(eggs.hpBonus)} ♥ (${eggs.hpBonus.toFixed(1)})`, color: '#f87171' },
            { label: '⚡ 暴擊機率', val: `+${Math.min(75, eggs.critPct).toFixed(1)}%`, color: '#facc15' },
            { label: '⏳ 冷卻縮短', val: `-${Math.min(45, eggs.cooldownPct).toFixed(1)}%`, color: '#a78bfa' },
            { label: '👟 移動加速', val: `+${Math.min(60, eggs.moveSpeedPct).toFixed(1)}%`, color: '#38bdf8' },
            { label: '🪙 金幣加成', val: `+${eggs.goldPct.toFixed(1)}%`, color: '#eab308' },
            { label: '✨ 經驗加成', val: `+${eggs.xpPct.toFixed(1)}%`, color: '#4ade80' },
          ].map((s) => (
            <div
              key={s.label}
              className="mc-panel"
              style={{ padding: '10px 12px', background: '#111622', borderLeft: `4px solid ${s.color}` }}
            >
              <div style={{ fontSize: 11, color: '#94a3b8' }}>{s.label}</div>
              <div style={{ fontSize: 16, fontWeight: 900, color: s.color, marginTop: 3 }}>{s.val}</div>
            </div>
          ))}
        </div>

        {/* Hatch Action Buttons */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginTop: 4 }}>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button
              className="mc-btn mc-btn-green"
              disabled={busy || cores < 1}
              onClick={() => handleHatch('core', 1)}
              style={{ flex: 1, minWidth: 190, padding: '10px 14px', fontSize: 13 }}
            >
              🧬 消耗 1 恐龍核晶 → 🥚 ×{GOLDEN_EGGS_PER_CORE} 金蛋
            </button>
            <button
              className="mc-btn mc-btn-gold"
              disabled={busy || cores < 1}
              onClick={() => handleHatch('core', Math.min(100, cores))}
              style={{ flex: 1, minWidth: 190, padding: '10px 14px', fontSize: 13 }}
            >
              🔥 全部核晶一次轉生（{Math.min(100, cores)} 核晶 → 🥚 ×{Math.min(100, cores) * GOLDEN_EGGS_PER_CORE}）
            </button>
          </div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {[1, 5, 10].map((qty) => {
              const cost = GOLDEN_EGG_GOLD_COST * qty;
              const ok = profile.gold >= cost;
              return (
                <button
                  key={qty}
                  className={`mc-btn ${ok ? 'mc-btn-gold' : ''}`}
                  disabled={busy || !ok}
                  onClick={() => handleHatch('gold', qty)}
                  style={{ flex: 1, minWidth: 140, padding: '9px 12px', fontSize: 12, opacity: ok ? 1 : 0.6 }}
                >
                  🥚 孵化 ×{qty}（🪙 {cost.toLocaleString()} G）
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
