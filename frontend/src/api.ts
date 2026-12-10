import { CHARACTER_LIST, COLLECTIBLE_SKIN_IDS, SKINS } from './game/data';
import {
  AwardedSkinDrop,
  CharacterId,
  PlayerProfile,
  PlayerUpgrades,
  SerializableMidRunState,
  SkinId,
  UpgradeKey,
  WeaponId,
} from './game/types';

const TOKEN_KEY = 'salmon_brothers_token';
const LOCAL_DB_KEY = 'salmon_brothers_local_db_v1';

const DEFAULT_UPGRADES: PlayerUpgrades = {
  revive_count: 0,
  attack: 0,
  move_speed: 0,
  max_hp: 0,
  pickup_range: 0,
  start_gold: 0,
  xp_gain: 0,
};

const UPGRADE_CONFIG: Record<UpgradeKey, { max_level: number; base_cost: number }> = {
  revive_count: { max_level: 3, base_cost: 300 },
  attack: { max_level: 10, base_cost: 100 },
  move_speed: { max_level: 15, base_cost: 80 },
  max_hp: { max_level: 10, base_cost: 80 },
  pickup_range: { max_level: 8, base_cost: 70 },
  start_gold: { max_level: 10, base_cost: 110 },
  xp_gain: { max_level: 8, base_cost: 120 },
};

interface LocalUserEntry {
  username: string;
  password: string;
  profile: PlayerProfile;
  midRun: { state: SerializableMidRunState; saved_at: string } | null;
}

interface LocalDb {
  users: Record<string, LocalUserEntry>;
}

function isStandaloneMode(): boolean {
  if (typeof window === 'undefined') return false;
  const proto = window.location.protocol;
  return proto === 'file:' || proto === 'about:' || proto === 'blob:' || proto === 'data:' || !window.location.host;
}

function loadLocalDb(): LocalDb {
  try {
    const raw = localStorage.getItem(LOCAL_DB_KEY);
    if (raw) return JSON.parse(raw) as LocalDb;
  } catch {
    // ignore storage errors
  }
  return { users: {} };
}

function saveLocalDb(db: LocalDb) {
  try {
    localStorage.setItem(LOCAL_DB_KEY, JSON.stringify(db));
  } catch {
    // ignore storage errors
  }
}

function getLocalCurrentUser(db: LocalDb): LocalUserEntry {
  const token = getStoredToken();
  if (!token || !token.startsWith('local:')) {
    throw new Error('請先登入帳號');
  }
  const username = token.slice(6);
  const entry = db.users[username];
  if (!entry) throw new Error('登入憑證已失效，請重新登入');
  return entry;
}

export function getStoredToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setStoredToken(token: string | null) {
  try {
    if (token) {
      localStorage.setItem(TOKEN_KEY, token);
    } else {
      localStorage.removeItem(TOKEN_KEY);
    }
  } catch {
    // ignore
  }
}

let forceLocalFallback = false;

async function requestWithFallback<T>(
  path: string,
  options: RequestInit,
  localHandler: () => T
): Promise<T> {
  if (forceLocalFallback || isStandaloneMode()) {
    return localHandler();
  }
  try {
    const token = getStoredToken();
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      ...(options.headers as Record<string, string> | undefined),
    };
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }
    const res = await fetch(path, { ...options, headers });
    // If API route doesn't exist (e.g. hosted on static preview), fall back to local save
    if (res.status === 404 || res.status === 502 || res.status === 503) {
      forceLocalFallback = true;
      return localHandler();
    }
    if (!res.ok) {
      let msg = `請求失敗 (${res.status})`;
      try {
        const body = await res.json();
        if (body?.detail) msg = body.detail;
      } catch {
        // ignore
      }
      throw new Error(msg);
    }
    return await res.json();
  } catch (err) {
    if (err instanceof TypeError) {
      // Network error (offline / standalone iframe) -> seamless local save fallback
      forceLocalFallback = true;
      return localHandler();
    }
    throw err;
  }
}

function buildDefaultCharSkins(): Record<string, SkinId[]> {
  const map: Record<string, SkinId[]> = {};
  for (const c of CHARACTER_LIST) {
    map[c.id] = ['classic'];
  }
  return map;
}

export async function registerUser(
  username: string,
  password: string
): Promise<{ token: string; profile: PlayerProfile }> {
  const data = await requestWithFallback<{ token: string; profile: PlayerProfile }>(
    '/api/auth/register',
    { method: 'POST', body: JSON.stringify({ username, password }) },
    () => {
      const db = loadLocalDb();
      if (db.users[username]) {
        throw new Error('這個暱稱已經有人使用了，請換一個或直接登入');
      }
      const profile: PlayerProfile = {
        username,
        gold: 0,
        unlocked_stages: [1],
        stage_clears: {},
        unlocked_skins: ['classic'],
        unlocked_char_skins: buildDefaultCharSkins(),
        equipped_skins: {},
        upgrades: { ...DEFAULT_UPGRADES },
        discovered_weapons: [],
        total_kills: 0,
        total_runs: 0,
        dino_kills: 0,
        has_mid_run_save: false,
        mid_run_saved_at: null,
        recent_records: [],
      };
      db.users[username] = { username, password, profile, midRun: null };
      saveLocalDb(db);
      return { token: `local:${username}`, profile };
    }
  );
  setStoredToken(data.token);
  return data;
}

function normalizeLocalProfile(p: PlayerProfile): PlayerProfile {
  if (!p.stage_clears) p.stage_clears = {};
  for (const st of [1, 2]) {
    if (p.unlocked_stages.includes(st + 1) && (p.stage_clears[String(st)] || 0) < 1) {
      p.stage_clears[String(st)] = 1;
    }
  }
  if (!p.unlocked_skins || !Array.isArray(p.unlocked_skins)) p.unlocked_skins = ['classic'];
  if (!p.unlocked_skins.includes('classic')) p.unlocked_skins.unshift('classic');
  if (!p.equipped_skins) p.equipped_skins = {};

  const hadCharMap = Boolean(p.unlocked_char_skins && Object.keys(p.unlocked_char_skins).length > 0);
  if (!p.unlocked_char_skins) p.unlocked_char_skins = {};
  for (const c of CHARACTER_LIST) {
    const existing = Array.isArray(p.unlocked_char_skins[c.id]) ? [...p.unlocked_char_skins[c.id]] : [];
    if (!existing.includes('classic')) existing.unshift('classic');
    p.unlocked_char_skins[c.id] = existing;
  }
  if (!hadCharMap) {
    for (const s of p.unlocked_skins) {
      if (s !== 'classic' && !p.unlocked_char_skins['lin_salmon'].includes(s)) {
        p.unlocked_char_skins['lin_salmon'].push(s);
      }
    }
  }
  for (const [cid, sid] of Object.entries(p.equipped_skins)) {
    if (p.unlocked_char_skins[cid] && !p.unlocked_char_skins[cid].includes(sid)) {
      p.unlocked_char_skins[cid].push(sid);
    }
  }
  return p;
}

export async function loginUser(
  username: string,
  password: string
): Promise<{ token: string; profile: PlayerProfile }> {
  const data = await requestWithFallback<{ token: string; profile: PlayerProfile }>(
    '/api/auth/login',
    { method: 'POST', body: JSON.stringify({ username, password }) },
    () => {
      const db = loadLocalDb();
      const entry = db.users[username];
      if (!entry || entry.password !== password) {
        throw new Error('暱稱或密碼錯誤');
      }
      normalizeLocalProfile(entry.profile);
      return { token: `local:${username}`, profile: entry.profile };
    }
  );
  setStoredToken(data.token);
  return data;
}

export async function fetchProfile(): Promise<PlayerProfile> {
  return requestWithFallback<PlayerProfile>('/api/profile', {}, () => {
    const db = loadLocalDb();
    return normalizeLocalProfile(getLocalCurrentUser(db).profile);
  });
}

export async function buyUpgrade(upgradeKey: UpgradeKey): Promise<PlayerProfile> {
  return requestWithFallback<PlayerProfile>(
    '/api/upgrades/buy',
    { method: 'POST', body: JSON.stringify({ upgrade_key: upgradeKey }) },
    () => {
      const db = loadLocalDb();
      const entry = getLocalCurrentUser(db);
      normalizeLocalProfile(entry.profile);
      const cfg = UPGRADE_CONFIG[upgradeKey];
      const lv = entry.profile.upgrades[upgradeKey] || 0;
      if (lv >= cfg.max_level) throw new Error('已達最高等級');
      const cost = cfg.base_cost * Math.pow(2, lv);
      if (entry.profile.gold < cost) throw new Error('金錢不足');
      entry.profile.gold -= cost;
      entry.profile.upgrades[upgradeKey] = lv + 1;
      saveLocalDb(db);
      return { ...entry.profile, upgrades: { ...entry.profile.upgrades } };
    }
  );
}

export async function unlockSkin(characterId: CharacterId, skinId: SkinId): Promise<PlayerProfile> {
  return requestWithFallback<PlayerProfile>(
    '/api/skins/unlock',
    { method: 'POST', body: JSON.stringify({ character_id: characterId, skin_id: skinId }) },
    () => {
      const db = loadLocalDb();
      const entry = getLocalCurrentUser(db);
      const p = normalizeLocalProfile(entry.profile);
      const def = SKINS[skinId];
      if (!def) throw new Error('未知的造型項目');
      const charList = p.unlocked_char_skins![characterId] ?? ['classic'];
      if (charList.includes(skinId)) throw new Error('此角色已擁有此專屬造型');
      if (p.gold < def.cost) throw new Error('金錢不足');
      p.gold -= def.cost;
      p.unlocked_char_skins = {
        ...p.unlocked_char_skins!,
        [characterId]: [...charList, skinId],
      };
      saveLocalDb(db);
      return { ...p };
    }
  );
}

export async function equipSkin(characterId: CharacterId, skinId: SkinId): Promise<PlayerProfile> {
  return requestWithFallback<PlayerProfile>(
    '/api/skins/equip',
    { method: 'POST', body: JSON.stringify({ character_id: characterId, skin_id: skinId }) },
    () => {
      const db = loadLocalDb();
      const entry = getLocalCurrentUser(db);
      const p = normalizeLocalProfile(entry.profile);
      const charList = p.unlocked_char_skins![characterId] ?? ['classic'];
      if (skinId !== 'classic' && !charList.includes(skinId)) {
        throw new Error('此角色尚未解鎖此專屬造型');
      }
      p.equipped_skins = { ...p.equipped_skins!, [characterId]: skinId };
      saveLocalDb(db);
      return { ...p };
    }
  );
}

export async function finishRun(payload: {
  stage_id: number;
  difficulty_tier?: number;
  character_id: CharacterId;
  partner_id: CharacterId;
  survived_seconds: number;
  kills: number;
  gold_earned: number;
  cleared: boolean;
  killed_dino: boolean;
  discovered_weapons: WeaponId[];
}): Promise<PlayerProfile> {
  const tier = Math.max(1, Math.min(5, Math.round(payload.difficulty_tier || 1)));
  return requestWithFallback<PlayerProfile>(
    '/api/runs/finish',
    { method: 'POST', body: JSON.stringify({ ...payload, difficulty_tier: tier }) },
    () => {
      const db = loadLocalDb();
      const entry = getLocalCurrentUser(db);
      const p = normalizeLocalProfile(entry.profile);
      p.gold += Math.max(0, payload.gold_earned);
      const unlocked = new Set(p.unlocked_stages);
      let awardedSkin: AwardedSkinDrop | null = null;

      if (payload.cleared) {
        if (payload.stage_id < 3) unlocked.add(payload.stage_id + 1);
        const prevBest = p.stage_clears![String(payload.stage_id)] || 0;
        if (tier > prevBest) p.stage_clears![String(payload.stage_id)] = tier;

        // Every stage clear randomly unlocks 1 locked per-character exclusive skin!
        const activeChars: CharacterId[] = [payload.character_id, payload.partner_id];
        const activeLocked: { cid: CharacterId; sid: SkinId }[] = [];
        for (const cid of activeChars) {
          const owned = p.unlocked_char_skins![cid] ?? ['classic'];
          for (const sid of COLLECTIBLE_SKIN_IDS) {
            if (!owned.includes(sid)) activeLocked.push({ cid, sid });
          }
        }
        const allLocked: { cid: CharacterId; sid: SkinId }[] = [];
        for (const c of CHARACTER_LIST) {
          const owned = p.unlocked_char_skins![c.id] ?? ['classic'];
          for (const sid of COLLECTIBLE_SKIN_IDS) {
            if (!owned.includes(sid)) allLocked.push({ cid: c.id, sid });
          }
        }

        if (allLocked.length > 0) {
          const pool =
            activeLocked.length > 0 && (activeLocked.length === allLocked.length || Math.random() < 0.68)
              ? activeLocked
              : allLocked;
          const pick = pool[Math.floor(Math.random() * pool.length)];
          p.unlocked_char_skins = {
            ...p.unlocked_char_skins!,
            [pick.cid]: [...(p.unlocked_char_skins![pick.cid] ?? ['classic']), pick.sid],
          };
          awardedSkin = {
            character_id: pick.cid,
            skin_id: pick.sid,
            already_all_owned: false,
            bonus_gold: 0,
          };
        } else {
          p.gold += 300;
          awardedSkin = {
            character_id: payload.character_id,
            skin_id: 'classic',
            already_all_owned: true,
            bonus_gold: 300,
          };
        }
      }

      p.unlocked_stages = Array.from(unlocked).sort((a, b) => a - b);
      const wSet = new Set<WeaponId>(p.discovered_weapons);
      payload.discovered_weapons.forEach((w) => wSet.add(w));
      p.discovered_weapons = Array.from(wSet);
      p.total_kills += Math.max(0, payload.kills);
      p.total_runs += 1;
      if (payload.killed_dino) p.dino_kills += 1;
      p.has_mid_run_save = false;
      p.mid_run_saved_at = null;
      entry.midRun = null;
      p.recent_records = [
        {
          stage_id: payload.stage_id,
          difficulty_tier: tier,
          character_id: payload.character_id,
          partner_id: payload.partner_id,
          survived_seconds: payload.survived_seconds,
          kills: payload.kills,
          gold_earned: payload.gold_earned,
          cleared: payload.cleared ? 1 : 0,
          killed_dino: payload.killed_dino ? 1 : 0,
          created_at: new Date().toISOString(),
        },
        ...p.recent_records,
      ].slice(0, 15);
      saveLocalDb(db);
      return { ...p, awarded_skin: awardedSkin };
    }
  );
}

export async function saveMidRun(state: SerializableMidRunState): Promise<{ saved_at: string }> {
  return requestWithFallback<{ saved_at: string }>(
    '/api/runs/mid-save',
    { method: 'POST', body: JSON.stringify({ state }) },
    () => {
      const db = loadLocalDb();
      const entry = getLocalCurrentUser(db);
      const saved_at = new Date().toISOString();
      entry.midRun = { state, saved_at };
      entry.profile.has_mid_run_save = true;
      entry.profile.mid_run_saved_at = saved_at;
      const wSet = new Set<WeaponId>(entry.profile.discovered_weapons);
      state.discoveredWeapons.forEach((w) => wSet.add(w));
      entry.profile.discovered_weapons = Array.from(wSet);
      saveLocalDb(db);
      return { saved_at };
    }
  );
}

export async function loadMidRun(): Promise<{ state: SerializableMidRunState; saved_at: string }> {
  return requestWithFallback<{ state: SerializableMidRunState; saved_at: string }>(
    '/api/runs/mid-save',
    {},
    () => {
      const db = loadLocalDb();
      const entry = getLocalCurrentUser(db);
      if (!entry.midRun) throw new Error('目前沒有局中存檔');
      return entry.midRun;
    }
  );
}

export async function deleteMidRun(): Promise<{ ok: boolean }> {
  return requestWithFallback<{ ok: boolean }>('/api/runs/mid-save', { method: 'DELETE' }, () => {
    const db = loadLocalDb();
    const entry = getLocalCurrentUser(db);
    entry.midRun = null;
    entry.profile.has_mid_run_save = false;
    entry.profile.mid_run_saved_at = null;
    saveLocalDb(db);
    return { ok: true };
  });
}
