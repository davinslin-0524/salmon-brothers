import React, { useEffect, useState } from 'react';
import { fetchProfile, getStoredToken, loadMidRun, setStoredToken } from './api';
import { AuthScreen } from './components/AuthScreen';
import { GameView } from './components/GameView';
import { LobbyScreen } from './components/LobbyScreen';
import {
  CalamityId,
  CharacterId,
  DifficultyTier,
  MapLayoutChoice,
  PlayerProfile,
  SerializableMidRunState,
  SkinId,
} from './game/types';

export const App: React.FC = () => {
  const [profile, setProfile] = useState<PlayerProfile | null>(null);
  const [booting, setBooting] = useState(true);

  const [inGame, setInGame] = useState(false);
  const [runConfig, setRunConfig] = useState<{
    stageId: number;
    difficultyTier: DifficultyTier;
    calamities: CalamityId[];
    characterId: CharacterId;
    partnerId: CharacterId;
    skinId: SkinId;
    partnerSkinId: SkinId;
    mapLayout?: MapLayoutChoice;
    restoredState?: SerializableMidRunState | null;
  } | null>(null);

  useEffect(() => {
    const token = getStoredToken();
    if (!token) {
      setBooting(false);
      return;
    }
    fetchProfile()
      .then((p) => setProfile(p))
      .catch(() => setStoredToken(null))
      .finally(() => setBooting(false));
  }, []);

  const handleStartGame = (
    stageId: number,
    characterId: CharacterId,
    partnerId: CharacterId,
    mapLayout: MapLayoutChoice,
    difficultyTier: DifficultyTier,
    calamities: CalamityId[]
  ) => {
    const skinId: SkinId = profile?.equipped_skins?.[characterId] ?? 'classic';
    const partnerSkinId: SkinId = profile?.equipped_skins?.[partnerId] ?? 'classic';
    setRunConfig({
      stageId,
      difficultyTier,
      calamities,
      characterId,
      partnerId,
      skinId,
      partnerSkinId,
      mapLayout,
      restoredState: null,
    });
    setInGame(true);
  };

  const handleResumeMidRun = async () => {
    try {
      const saved = await loadMidRun();
      const s = saved.state;
      setRunConfig({
        stageId: s.stageId,
        difficultyTier: s.difficultyTier ?? 1,
        calamities: s.calamities ?? [],
        characterId: s.characterId,
        partnerId: s.partnerId,
        skinId: s.skinId ?? profile?.equipped_skins?.[s.characterId] ?? 'classic',
        partnerSkinId: s.partnerSkinId ?? profile?.equipped_skins?.[s.partnerId] ?? 'classic',
        mapLayout: s.mapLayout ?? 'random',
        restoredState: s,
      });
      setInGame(true);
    } catch (e) {
      alert(e instanceof Error ? e.message : '讀取局中存檔失敗');
    }
  };

  const handleExitToLobby = async (updatedProfile?: PlayerProfile) => {
    setInGame(false);
    setRunConfig(null);
    if (updatedProfile) {
      setProfile(updatedProfile);
    }
    try {
      const fresh = await fetchProfile();
      setProfile(fresh);
    } catch {
      // keep existing profile
    }
  };

  const handleLogout = () => {
    setStoredToken(null);
    setProfile(null);
    setInGame(false);
  };

  if (booting) {
    return (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: '#facc15',
          fontSize: 18,
          fontWeight: 900,
        }}
      >
        載入鮭魚兄弟存檔中...
      </div>
    );
  }

  if (!profile) {
    return <AuthScreen onSuccess={(p) => setProfile(p)} />;
  }

  if (inGame && runConfig) {
    return (
      <GameView
        profile={profile}
        stageId={runConfig.stageId}
        difficultyTier={runConfig.difficultyTier}
        calamities={runConfig.calamities}
        characterId={runConfig.characterId}
        partnerId={runConfig.partnerId}
        skinId={runConfig.skinId}
        partnerSkinId={runConfig.partnerSkinId}
        mapLayout={runConfig.mapLayout}
        restoredState={runConfig.restoredState}
        onExitToLobby={handleExitToLobby}
      />
    );
  }

  return (
    <LobbyScreen
      profile={profile}
      onProfileUpdate={setProfile}
      onStartGame={handleStartGame}
      onResumeMidRun={handleResumeMidRun}
      onLogout={handleLogout}
    />
  );
};

export default App;
