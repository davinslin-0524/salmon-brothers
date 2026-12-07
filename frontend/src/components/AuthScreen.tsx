import React, { useState } from 'react';
import { loginUser, registerUser } from '../api';
import { PlayerProfile } from '../game/types';
import { PixelPortrait } from './PixelPortrait';

interface Props {
  onSuccess: (profile: PlayerProfile) => void;
}

export const AuthScreen: React.FC<Props> = ({ onSuccess }) => {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (username.trim().length < 2) {
      setError('暱稱至少需要 2 個字元');
      return;
    }
    if (password.length < 3) {
      setError('密碼至少需要 3 個字元');
      return;
    }
    setLoading(true);
    try {
      const res =
        mode === 'register'
          ? await registerUser(username.trim(), password)
          : await loginUser(username.trim(), password);
      onSuccess(res.profile);
    } catch (err) {
      setError(err instanceof Error ? err.message : '登入失敗');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background:
          'repeating-linear-gradient(45deg, #1b2d1b 0px, #1b2d1b 24px, #162516 24px, #162516 48px)',
        padding: 20,
      }}
    >
      <div className="mc-panel" style={{ width: '100%', maxWidth: 460, padding: 28 }}>
        <div style={{ textAlign: 'center', marginBottom: 20 }}>
          <div style={{ display: 'flex', justifyContent: 'center', gap: 14, marginBottom: 12 }}>
            <PixelPortrait kind="character" id="lin_dad" size={56} />
            <PixelPortrait kind="character" id="lin_salmon" size={56} />
            <PixelPortrait kind="character" id="lin_enyu" size={56} />
          </div>
          <h1
            style={{
              margin: 0,
              fontSize: 28,
              color: '#facc15',
              textShadow: '3px 3px 0 #0c0e14',
              letterSpacing: 2,
            }}
          >
            鮭魚兄弟雙人成行
          </h1>
          <div style={{ color: '#94a3b8', fontSize: 13, marginTop: 6 }}>
            麥塊像素風 Roguelike 彈幕生存・雲端存檔系統
          </div>
        </div>

        <div style={{ display: 'flex', gap: 8, marginBottom: 18 }}>
          <button
            type="button"
            className={`mc-btn ${mode === 'login' ? 'mc-btn-green' : ''}`}
            style={{ flex: 1 }}
            onClick={() => {
              setMode('login');
              setError(null);
            }}
          >
            登入存檔
          </button>
          <button
            type="button"
            className={`mc-btn ${mode === 'register' ? 'mc-btn-cyan' : ''}`}
            style={{ flex: 1 }}
            onClick={() => {
              setMode('register');
              setError(null);
            }}
          >
            建立新存檔
          </button>
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div>
            <label style={{ display: 'block', fontSize: 13, marginBottom: 6, color: '#cbd5e1' }}>
              玩家暱稱（存檔帳號）
            </label>
            <input
              className="mc-input"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="例如：鮭魚大隊長"
              maxLength={24}
              autoFocus
            />
          </div>
          <div>
            <label style={{ display: 'block', fontSize: 13, marginBottom: 6, color: '#cbd5e1' }}>
              存檔密碼
            </label>
            <input
              className="mc-input"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="至少 3 碼"
              maxLength={64}
            />
          </div>

          {error && (
            <div
              style={{
                background: 'rgba(220,38,38,0.2)',
                border: '2px solid #ef4444',
                padding: '8px 12px',
                fontSize: 13,
                color: '#fca5a5',
              }}
            >
              {error}
            </div>
          )}

          <button
            type="submit"
            className="mc-btn mc-btn-gold"
            disabled={loading}
            style={{ marginTop: 4, fontSize: 16, padding: '12px 18px' }}
          >
            {loading ? '連線存檔中...' : mode === 'register' ? '建立帳號並開始冒險' : '讀取存檔進入大廳'}
          </button>
        </form>
      </div>
    </div>
  );
};
