import hashlib
import json
import logging
import os
import random
import secrets
import sqlite3
import threading
from datetime import datetime, timezone
from typing import Any, Dict, List, Optional

logger = logging.getLogger(__name__)

GCS_BUCKET = os.environ.get("GCS_BUCKET", "").strip()
GCS_DB_BLOB = os.environ.get("GCS_DB_BLOB", "salmon_brothers.db").strip()

if GCS_BUCKET:
    DB_PATH = os.environ.get("DB_PATH", "/tmp/salmon_brothers.db")
else:
    DB_PATH = os.environ.get(
        "DB_PATH", os.path.join(os.path.dirname(os.path.abspath(__file__)), "salmon_brothers.db")
    )

_db_lock = threading.RLock()
_gcs_client = None

DEFAULT_UPGRADES = {
    "revive_count": 0,  # +1 revive per run (max 3)
    "attack": 0,        # +1% weapon damage per level (1-10%)
    "move_speed": 0,    # +1% move speed per level (1-15%)
    "max_hp": 0,        # +1 max HP per level (max 10)
    "pickup_range": 0,  # +15% pickup radius per level (max 8)
    "start_gold": 0,    # +30 starting gold per level (max 10)
    "xp_gain": 0,       # +10% XP gain per level (max 8)
}

UPGRADE_CONFIG = {
    "revive_count": {"max_level": 3, "base_cost": 300},
    "attack": {"max_level": 10, "base_cost": 100},
    "move_speed": {"max_level": 15, "base_cost": 80},
    "max_hp": {"max_level": 10, "base_cost": 80},
    "pickup_range": {"max_level": 8, "base_cost": 70},
    "start_gold": {"max_level": 10, "base_cost": 110},
    "xp_gain": {"max_level": 8, "base_cost": 120},
}

CHARACTER_IDS = [
    "lin_dad",
    "lin_salmon",
    "lin_enyu",
    "lin_mom",
    "uncle_rourou",
    "uncle_ashe",
    "uncle_alin",
    "uncle_jianda",
    "uncle_lanzai",
]

SKIN_CONFIG = {
    "classic": {"cost": 0},
    "sakura": {"cost": 200},
    "crimson": {"cost": 350},
    "frost": {"cost": 350},
    "cyber": {"cost": 500},
    "void": {"cost": 650},
    "golden": {"cost": 800},
}

COLLECTIBLE_SKIN_IDS = ["sakura", "crimson", "frost", "cyber", "void", "golden"]

STARTER_RELIC_IDS = ["golden_rush", "giant_slayer", "twin_bond"]
MAX_EQUIPPED_RELICS = 3

RELIC_COSTS = {
    "golden_rush": 0,
    "giant_slayer": 0,
    "twin_bond": 0,
    "lone_wolf": 600,
    "frost_fire": 750,
    "vampiric_grail": 900,
    "berserk_heart": 850,
    "gale_stride": 700,
    "chrono_weaver": 1000,
    "titan_aoe": 950,
    "aegis_fortress": 800,
    "thunder_lord": 1100,
    "magnet_king": 650,
    "four_seasons": 900,
    "crit_overlord": 1200,
}

PET_CONFIG = {
    "salmon_spirit": {"adopt": 300, "upgrade_base": 220, "max_level": 10},
    "lucky_shiba": {"adopt": 450, "upgrade_base": 260, "max_level": 10},
    "mecha_dino": {"adopt": 650, "upgrade_base": 300, "max_level": 10},
    "frost_penguin": {"adopt": 550, "upgrade_base": 260, "max_level": 10},
    "star_owl": {"adopt": 600, "upgrade_base": 280, "max_level": 10},
    "golden_dragon": {"adopt": 1200, "upgrade_base": 380, "max_level": 10},
}

GOLDEN_EGG_GOLD_COST = 2000
GOLDEN_EGGS_PER_CORE = 3

GOLDEN_EGG_ROLL_TABLE = [
    ("attackPct", 1.0),
    ("hpBonus", 0.5),
    ("moveSpeedPct", 0.8),
    ("cooldownPct", 0.5),
    ("goldPct", 2.0),
    ("xpPct", 1.5),
    ("critPct", 0.8),
]


def _normalize_relics(raw_unlocked: Optional[List[str]], raw_equipped: Optional[List[str]]):
    unlocked = [r for r in (raw_unlocked or []) if r in RELIC_COSTS]
    for starter in STARTER_RELIC_IDS:
        if starter not in unlocked:
            unlocked.append(starter)
    equipped = []
    for r in (raw_equipped or []):
        if r in unlocked and r not in equipped and len(equipped) < MAX_EQUIPPED_RELICS:
            equipped.append(r)
    return unlocked, equipped


def _normalize_egg_entry(raw: Optional[Dict[str, Any]]) -> Dict[str, Any]:
    r = raw or {}
    return {
        "count": int(r.get("count", 0)),
        "attackPct": round(float(r.get("attackPct", 0.0)), 2),
        "hpBonus": round(float(r.get("hpBonus", 0.0)), 2),
        "moveSpeedPct": round(float(r.get("moveSpeedPct", 0.0)), 2),
        "cooldownPct": round(float(r.get("cooldownPct", 0.0)), 2),
        "goldPct": round(float(r.get("goldPct", 0.0)), 2),
        "xpPct": round(float(r.get("xpPct", 0.0)), 2),
        "critPct": round(float(r.get("critPct", 0.0)), 2),
    }


def _normalize_char_skins(
    raw_char_skins: Optional[Dict[str, List[str]]],
    legacy_unlocked_skins: Optional[List[str]],
    equipped_skins: Optional[Dict[str, str]],
) -> Dict[str, List[str]]:
    result: Dict[str, List[str]] = {}
    had_existing_map = bool(raw_char_skins)
    for cid in CHARACTER_IDS:
        existing = list((raw_char_skins or {}).get(cid, []))
        cleaned = [s for s in existing if s in SKIN_CONFIG]
        if "classic" not in cleaned:
            cleaned.insert(0, "classic")
        result[cid] = cleaned

    # Safe one-time migration from legacy global unlocked_skins so no player loses skins
    if not had_existing_map and legacy_unlocked_skins:
        legacy_non_classic = [s for s in legacy_unlocked_skins if s in SKIN_CONFIG and s != "classic"]
        if legacy_non_classic:
            for s in legacy_non_classic:
                if s not in result["lin_salmon"]:
                    result["lin_salmon"].append(s)

    # Always ensure any currently equipped skin is marked unlocked for that character
    for cid, sid in (equipped_skins or {}).items():
        if cid in result and sid in SKIN_CONFIG and sid not in result[cid]:
            result[cid].append(sid)

    return result


def _get_gcs_blob():
    global _gcs_client
    if not GCS_BUCKET:
        return None
    from google.cloud import storage

    if _gcs_client is None:
        _gcs_client = storage.Client()
    return _gcs_client.bucket(GCS_BUCKET).blob(GCS_DB_BLOB)


def _download_db_from_gcs() -> None:
    if not GCS_BUCKET:
        return
    try:
        blob = _get_gcs_blob()
        if blob and blob.exists():
            os.makedirs(os.path.dirname(os.path.abspath(DB_PATH)), exist_ok=True)
            blob.download_to_filename(DB_PATH)
            logger.info("Restored SQLite DB from gs://%s/%s", GCS_BUCKET, GCS_DB_BLOB)
        else:
            logger.info("No existing DB in gs://%s/%s; starting fresh.", GCS_BUCKET, GCS_DB_BLOB)
    except Exception as exc:
        logger.warning("Failed to download DB from GCS: %s", exc)


def _sync_db_to_gcs() -> None:
    if not GCS_BUCKET:
        return
    try:
        blob = _get_gcs_blob()
        if blob and os.path.exists(DB_PATH):
            blob.upload_from_filename(DB_PATH)
    except Exception as exc:
        logger.warning("Failed to sync DB to GCS: %s", exc)


def get_conn() -> sqlite3.Connection:
    conn = sqlite3.connect(DB_PATH, check_same_thread=False)
    conn.row_factory = sqlite3.Row
    return conn


def init_db() -> None:
    with _db_lock:
        _download_db_from_gcs()
        conn = get_conn()
        cur = conn.cursor()
        cur.executescript(
            """
            CREATE TABLE IF NOT EXISTS users (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                username TEXT UNIQUE NOT NULL,
                password_hash TEXT NOT NULL,
                salt TEXT NOT NULL,
                created_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS sessions (
                token TEXT PRIMARY KEY,
                user_id INTEGER NOT NULL,
                created_at TEXT NOT NULL,
                FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
            );

            CREATE TABLE IF NOT EXISTS player_saves (
                user_id INTEGER PRIMARY KEY,
                gold INTEGER NOT NULL DEFAULT 0,
                unlocked_stages TEXT NOT NULL DEFAULT '[1]',
                upgrades TEXT NOT NULL,
                discovered_weapons TEXT NOT NULL DEFAULT '[]',
                stage_clears TEXT NOT NULL DEFAULT '{}',
                unlocked_skins TEXT NOT NULL DEFAULT '["classic"]',
                unlocked_char_skins TEXT NOT NULL DEFAULT '{}',
                equipped_skins TEXT NOT NULL DEFAULT '{}',
                dino_cores INTEGER NOT NULL DEFAULT 0,
                unlocked_relics TEXT NOT NULL DEFAULT '["golden_rush","giant_slayer","twin_bond"]',
                equipped_relics TEXT NOT NULL DEFAULT '[]',
                pet_levels TEXT NOT NULL DEFAULT '{}',
                equipped_pet TEXT NOT NULL DEFAULT '',
                golden_eggs TEXT NOT NULL DEFAULT '{}',
                total_kills INTEGER NOT NULL DEFAULT 0,
                total_runs INTEGER NOT NULL DEFAULT 0,
                dino_kills INTEGER NOT NULL DEFAULT 0,
                updated_at TEXT NOT NULL,
                FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
            );

            CREATE TABLE IF NOT EXISTS mid_run_saves (
                user_id INTEGER PRIMARY KEY,
                state_json TEXT NOT NULL,
                saved_at TEXT NOT NULL,
                FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
            );

            CREATE TABLE IF NOT EXISTS run_records (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                user_id INTEGER NOT NULL,
                stage_id INTEGER NOT NULL,
                difficulty_tier INTEGER NOT NULL DEFAULT 1,
                character_id TEXT NOT NULL,
                partner_id TEXT NOT NULL,
                survived_seconds INTEGER NOT NULL,
                kills INTEGER NOT NULL,
                gold_earned INTEGER NOT NULL,
                cleared INTEGER NOT NULL DEFAULT 0,
                killed_dino INTEGER NOT NULL DEFAULT 0,
                created_at TEXT NOT NULL,
                FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
            );
            """
        )

        # Safe incremental migrations for existing GCS-restored databases
        cur.execute("PRAGMA table_info(player_saves)")
        ps_cols = {row["name"] for row in cur.fetchall()}
        if "stage_clears" not in ps_cols:
            cur.execute("ALTER TABLE player_saves ADD COLUMN stage_clears TEXT NOT NULL DEFAULT '{}'")
        if "unlocked_skins" not in ps_cols:
            cur.execute("ALTER TABLE player_saves ADD COLUMN unlocked_skins TEXT NOT NULL DEFAULT '[\"classic\"]'")
        if "unlocked_char_skins" not in ps_cols:
            cur.execute("ALTER TABLE player_saves ADD COLUMN unlocked_char_skins TEXT NOT NULL DEFAULT '{}'")
        if "equipped_skins" not in ps_cols:
            cur.execute("ALTER TABLE player_saves ADD COLUMN equipped_skins TEXT NOT NULL DEFAULT '{}'")
        if "dino_cores" not in ps_cols:
            cur.execute("ALTER TABLE player_saves ADD COLUMN dino_cores INTEGER NOT NULL DEFAULT 0")
        if "unlocked_relics" not in ps_cols:
            cur.execute(
                "ALTER TABLE player_saves ADD COLUMN unlocked_relics TEXT NOT NULL DEFAULT '[\"golden_rush\",\"giant_slayer\",\"twin_bond\"]'"
            )
        if "equipped_relics" not in ps_cols:
            cur.execute("ALTER TABLE player_saves ADD COLUMN equipped_relics TEXT NOT NULL DEFAULT '[]'")
        if "pet_levels" not in ps_cols:
            cur.execute("ALTER TABLE player_saves ADD COLUMN pet_levels TEXT NOT NULL DEFAULT '{}'")
        if "equipped_pet" not in ps_cols:
            cur.execute("ALTER TABLE player_saves ADD COLUMN equipped_pet TEXT NOT NULL DEFAULT ''")
        if "golden_eggs" not in ps_cols:
            cur.execute("ALTER TABLE player_saves ADD COLUMN golden_eggs TEXT NOT NULL DEFAULT '{}'")

        cur.execute("PRAGMA table_info(run_records)")
        rr_cols = {row["name"] for row in cur.fetchall()}
        if "difficulty_tier" not in rr_cols:
            cur.execute("ALTER TABLE run_records ADD COLUMN difficulty_tier INTEGER NOT NULL DEFAULT 1")

        conn.commit()
        conn.close()
        _sync_db_to_gcs()


def _hash_password(password: str, salt: str) -> str:
    return hashlib.pbkdf2_hmac(
        "sha256", password.encode("utf-8"), salt.encode("utf-8"), 100_000
    ).hex()


def create_user(username: str, password: str) -> Dict[str, Any]:
    now = datetime.now(timezone.utc).isoformat()
    salt = secrets.token_hex(16)
    pw_hash = _hash_password(password, salt)

    with _db_lock:
        conn = get_conn()
        cur = conn.cursor()
        try:
            cur.execute(
                "INSERT INTO users (username, password_hash, salt, created_at) VALUES (?, ?, ?, ?)",
                (username, pw_hash, salt, now),
            )
            user_id = cur.lastrowid
            cur.execute(
                """
                INSERT INTO player_saves (user_id, gold, unlocked_stages, upgrades, discovered_weapons, updated_at)
                VALUES (?, 0, '[1]', ?, '[]', ?)
                """,
                (user_id, json.dumps(DEFAULT_UPGRADES), now),
            )
            token = secrets.token_urlsafe(32)
            cur.execute(
                "INSERT INTO sessions (token, user_id, created_at) VALUES (?, ?, ?)",
                (token, user_id, now),
            )
            conn.commit()
        finally:
            conn.close()
        _sync_db_to_gcs()
        return {"user_id": user_id, "username": username, "token": token}


def authenticate_user(username: str, password: str) -> Optional[Dict[str, Any]]:
    with _db_lock:
        conn = get_conn()
        cur = conn.cursor()
        try:
            cur.execute(
                "SELECT id, username, password_hash, salt FROM users WHERE username = ?",
                (username,),
            )
            row = cur.fetchone()
            if not row:
                return None
            if _hash_password(password, row["salt"]) != row["password_hash"]:
                return None
            token = secrets.token_urlsafe(32)
            now = datetime.now(timezone.utc).isoformat()
            cur.execute(
                "INSERT INTO sessions (token, user_id, created_at) VALUES (?, ?, ?)",
                (token, row["id"], now),
            )
            conn.commit()
            result = {"user_id": row["id"], "username": row["username"], "token": token}
        finally:
            conn.close()
        _sync_db_to_gcs()
        return result


def get_user_by_token(token: str) -> Optional[Dict[str, Any]]:
    with _db_lock:
        conn = get_conn()
        cur = conn.cursor()
        try:
            cur.execute(
                """
                SELECT u.id, u.username
                FROM sessions s
                JOIN users u ON u.id = s.user_id
                WHERE s.token = ?
                """,
                (token,),
            )
            row = cur.fetchone()
            if not row:
                return None
            return {"user_id": row["id"], "username": row["username"]}
        finally:
            conn.close()


def get_player_profile(user_id: int) -> Dict[str, Any]:
    with _db_lock:
        conn = get_conn()
        cur = conn.cursor()
        try:
            cur.execute("SELECT username FROM users WHERE id = ?", (user_id,))
            u = cur.fetchone()
            cur.execute("SELECT * FROM player_saves WHERE user_id = ?", (user_id,))
            save = cur.fetchone()
            cur.execute("SELECT saved_at FROM mid_run_saves WHERE user_id = ?", (user_id,))
            mid = cur.fetchone()
            cur.execute(
                """
                SELECT stage_id, difficulty_tier, character_id, partner_id, survived_seconds, kills,
                       gold_earned, cleared, killed_dino, created_at
                FROM run_records
                WHERE user_id = ?
                ORDER BY id DESC
                LIMIT 15
                """,
                (user_id,),
            )
            records = [dict(r) for r in cur.fetchall()]

            upgrades = {**DEFAULT_UPGRADES, **json.loads(save["upgrades"])}
            unlocked_stages = json.loads(save["unlocked_stages"])
            stage_clears = json.loads(save["stage_clears"] or "{}")
            # Backfill stage_clears for veteran players who cleared stages before difficulty tiers existed
            for st_id in (1, 2):
                if (st_id + 1) in unlocked_stages and stage_clears.get(str(st_id), 0) < 1:
                    stage_clears[str(st_id)] = 1
            unlocked_skins = json.loads(save["unlocked_skins"] or '["classic"]')
            if "classic" not in unlocked_skins:
                unlocked_skins.insert(0, "classic")
            equipped_skins = json.loads(save["equipped_skins"] or "{}")
            raw_char_skins = json.loads(save["unlocked_char_skins"] or "{}")
            unlocked_char_skins = _normalize_char_skins(raw_char_skins, unlocked_skins, equipped_skins)
            unlocked_relics, equipped_relics = _normalize_relics(
                json.loads(save["unlocked_relics"] or "[]"),
                json.loads(save["equipped_relics"] or "[]"),
            )
            raw_pet_levels = json.loads(save["pet_levels"] or "{}")
            pet_levels = {
                pid: max(0, min(PET_CONFIG[pid]["max_level"], int(lv)))
                for pid, lv in raw_pet_levels.items()
                if pid in PET_CONFIG and int(lv) > 0
            }
            equipped_pet = save["equipped_pet"] or ""
            if equipped_pet and pet_levels.get(equipped_pet, 0) <= 0:
                equipped_pet = ""
            raw_eggs = json.loads(save["golden_eggs"] or "{}")
            golden_eggs = {
                cid: _normalize_egg_entry(val)
                for cid, val in raw_eggs.items()
                if cid in CHARACTER_IDS
            }

            return {
                "username": u["username"],
                "gold": save["gold"],
                "dino_cores": int(save["dino_cores"] or 0),
                "unlocked_stages": unlocked_stages,
                "stage_clears": stage_clears,
                "unlocked_skins": unlocked_skins,
                "unlocked_char_skins": unlocked_char_skins,
                "equipped_skins": equipped_skins,
                "unlocked_relics": unlocked_relics,
                "equipped_relics": equipped_relics,
                "pet_levels": pet_levels,
                "equipped_pet": equipped_pet,
                "golden_eggs": golden_eggs,
                "upgrades": upgrades,
                "discovered_weapons": json.loads(save["discovered_weapons"]),
                "total_kills": save["total_kills"],
                "total_runs": save["total_runs"],
                "dino_kills": save["dino_kills"],
                "has_mid_run_save": mid is not None,
                "mid_run_saved_at": mid["saved_at"] if mid else None,
                "recent_records": records,
            }
        finally:
            conn.close()


def buy_upgrade(user_id: int, upgrade_key: str) -> Dict[str, Any]:
    if upgrade_key not in UPGRADE_CONFIG:
        raise ValueError("未知的強化項目")
    cfg = UPGRADE_CONFIG[upgrade_key]
    with _db_lock:
        conn = get_conn()
        cur = conn.cursor()
        try:
            cur.execute("SELECT gold, upgrades FROM player_saves WHERE user_id = ?", (user_id,))
            row = cur.fetchone()
            upgrades = {**DEFAULT_UPGRADES, **json.loads(row["upgrades"])}
            current_lv = upgrades.get(upgrade_key, 0)
            if current_lv >= cfg["max_level"]:
                raise ValueError("已達最高等級")
            cost = cfg["base_cost"] * (2 ** current_lv)
            if row["gold"] < cost:
                raise ValueError("金錢不足")

            new_gold = row["gold"] - cost
            upgrades[upgrade_key] = current_lv + 1
            now = datetime.now(timezone.utc).isoformat()
            cur.execute(
                "UPDATE player_saves SET gold = ?, upgrades = ?, updated_at = ? WHERE user_id = ?",
                (new_gold, json.dumps(upgrades), now, user_id),
            )
            conn.commit()
        finally:
            conn.close()
        _sync_db_to_gcs()
        return get_player_profile(user_id)


def unlock_skin(user_id: int, character_id: str, skin_id: str) -> Dict[str, Any]:
    if character_id not in CHARACTER_IDS:
        raise ValueError("未知的角色")
    if skin_id not in SKIN_CONFIG:
        raise ValueError("未知的造型項目")
    cost = SKIN_CONFIG[skin_id]["cost"]
    with _db_lock:
        conn = get_conn()
        cur = conn.cursor()
        try:
            cur.execute(
                "SELECT gold, unlocked_skins, unlocked_char_skins, equipped_skins FROM player_saves WHERE user_id = ?",
                (user_id,),
            )
            row = cur.fetchone()
            legacy_unlocked = json.loads(row["unlocked_skins"] or '["classic"]')
            equipped = json.loads(row["equipped_skins"] or "{}")
            char_skins = _normalize_char_skins(
                json.loads(row["unlocked_char_skins"] or "{}"), legacy_unlocked, equipped
            )
            if skin_id in char_skins[character_id]:
                raise ValueError("此角色已擁有此專屬造型")
            if row["gold"] < cost:
                raise ValueError("金錢不足")
            char_skins[character_id].append(skin_id)
            new_gold = row["gold"] - cost
            now = datetime.now(timezone.utc).isoformat()
            cur.execute(
                "UPDATE player_saves SET gold = ?, unlocked_char_skins = ?, updated_at = ? WHERE user_id = ?",
                (new_gold, json.dumps(char_skins), now, user_id),
            )
            conn.commit()
        finally:
            conn.close()
        _sync_db_to_gcs()
        return get_player_profile(user_id)


def equip_skin(user_id: int, character_id: str, skin_id: str) -> Dict[str, Any]:
    if character_id not in CHARACTER_IDS:
        raise ValueError("未知的角色")
    if skin_id not in SKIN_CONFIG:
        raise ValueError("未知的造型項目")
    with _db_lock:
        conn = get_conn()
        cur = conn.cursor()
        try:
            cur.execute(
                "SELECT unlocked_skins, unlocked_char_skins, equipped_skins FROM player_saves WHERE user_id = ?",
                (user_id,),
            )
            row = cur.fetchone()
            legacy_unlocked = json.loads(row["unlocked_skins"] or '["classic"]')
            equipped = json.loads(row["equipped_skins"] or "{}")
            char_skins = _normalize_char_skins(
                json.loads(row["unlocked_char_skins"] or "{}"), legacy_unlocked, equipped
            )
            if skin_id != "classic" and skin_id not in char_skins[character_id]:
                raise ValueError("此角色尚未解鎖此專屬造型")
            equipped[character_id] = skin_id
            now = datetime.now(timezone.utc).isoformat()
            cur.execute(
                "UPDATE player_saves SET equipped_skins = ?, unlocked_char_skins = ?, updated_at = ? WHERE user_id = ?",
                (json.dumps(equipped), json.dumps(char_skins), now, user_id),
            )
            conn.commit()
        finally:
            conn.close()
        _sync_db_to_gcs()
        return get_player_profile(user_id)


def unlock_relic(user_id: int, relic_id: str) -> Dict[str, Any]:
    if relic_id not in RELIC_COSTS:
        raise ValueError("未知的聖物卡")
    cost = RELIC_COSTS[relic_id]
    with _db_lock:
        conn = get_conn()
        cur = conn.cursor()
        try:
            cur.execute(
                "SELECT gold, unlocked_relics, equipped_relics FROM player_saves WHERE user_id = ?",
                (user_id,),
            )
            row = cur.fetchone()
            unlocked, equipped = _normalize_relics(
                json.loads(row["unlocked_relics"] or "[]"),
                json.loads(row["equipped_relics"] or "[]"),
            )
            if relic_id in unlocked:
                raise ValueError("已經解鎖過這張命運聖物卡了")
            if row["gold"] < cost:
                raise ValueError("金錢不足")
            unlocked.append(relic_id)
            if len(equipped) < MAX_EQUIPPED_RELICS:
                equipped.append(relic_id)
            new_gold = row["gold"] - cost
            now = datetime.now(timezone.utc).isoformat()
            cur.execute(
                "UPDATE player_saves SET gold = ?, unlocked_relics = ?, equipped_relics = ?, updated_at = ? WHERE user_id = ?",
                (new_gold, json.dumps(unlocked), json.dumps(equipped), now, user_id),
            )
            conn.commit()
        finally:
            conn.close()
        _sync_db_to_gcs()
        return get_player_profile(user_id)


def equip_relics(user_id: int, relic_ids: List[str]) -> Dict[str, Any]:
    if len(relic_ids) > MAX_EQUIPPED_RELICS:
        raise ValueError(f"最多只能同時裝備 {MAX_EQUIPPED_RELICS} 張聖物卡")
    with _db_lock:
        conn = get_conn()
        cur = conn.cursor()
        try:
            cur.execute(
                "SELECT unlocked_relics, equipped_relics FROM player_saves WHERE user_id = ?",
                (user_id,),
            )
            row = cur.fetchone()
            unlocked, _ = _normalize_relics(
                json.loads(row["unlocked_relics"] or "[]"),
                json.loads(row["equipped_relics"] or "[]"),
            )
            cleaned: List[str] = []
            for rid in relic_ids:
                if rid not in unlocked:
                    raise ValueError("無法裝備尚未解鎖的聖物卡")
                if rid not in cleaned:
                    cleaned.append(rid)
            now = datetime.now(timezone.utc).isoformat()
            cur.execute(
                "UPDATE player_saves SET equipped_relics = ?, updated_at = ? WHERE user_id = ?",
                (json.dumps(cleaned), now, user_id),
            )
            conn.commit()
        finally:
            conn.close()
        _sync_db_to_gcs()
        return get_player_profile(user_id)


def upgrade_pet(user_id: int, pet_id: str) -> Dict[str, Any]:
    if pet_id not in PET_CONFIG:
        raise ValueError("未知的守護靈寵物")
    cfg = PET_CONFIG[pet_id]
    with _db_lock:
        conn = get_conn()
        cur = conn.cursor()
        try:
            cur.execute(
                "SELECT gold, pet_levels, equipped_pet FROM player_saves WHERE user_id = ?",
                (user_id,),
            )
            row = cur.fetchone()
            pet_levels = json.loads(row["pet_levels"] or "{}")
            cur_lv = int(pet_levels.get(pet_id, 0))
            if cur_lv >= cfg["max_level"]:
                raise ValueError("此守護靈已達最高進化等級 Lv.10")
            cost = cfg["adopt"] if cur_lv <= 0 else round(cfg["upgrade_base"] * (1.42 ** (cur_lv - 1)))
            if row["gold"] < cost:
                raise ValueError("金錢不足")
            pet_levels[pet_id] = cur_lv + 1
            equipped_pet = row["equipped_pet"] or ""
            if cur_lv == 0 and not equipped_pet:
                equipped_pet = pet_id
            new_gold = row["gold"] - cost
            now = datetime.now(timezone.utc).isoformat()
            cur.execute(
                "UPDATE player_saves SET gold = ?, pet_levels = ?, equipped_pet = ?, updated_at = ? WHERE user_id = ?",
                (new_gold, json.dumps(pet_levels), equipped_pet, now, user_id),
            )
            conn.commit()
        finally:
            conn.close()
        _sync_db_to_gcs()
        return get_player_profile(user_id)


def equip_pet(user_id: int, pet_id: str) -> Dict[str, Any]:
    if pet_id and pet_id not in PET_CONFIG:
        raise ValueError("未知的守護靈寵物")
    with _db_lock:
        conn = get_conn()
        cur = conn.cursor()
        try:
            cur.execute("SELECT pet_levels FROM player_saves WHERE user_id = ?", (user_id,))
            row = cur.fetchone()
            pet_levels = json.loads(row["pet_levels"] or "{}")
            if pet_id and int(pet_levels.get(pet_id, 0)) <= 0:
                raise ValueError("尚未領養此守護靈")
            now = datetime.now(timezone.utc).isoformat()
            cur.execute(
                "UPDATE player_saves SET equipped_pet = ?, updated_at = ? WHERE user_id = ?",
                (pet_id, now, user_id),
            )
            conn.commit()
        finally:
            conn.close()
        _sync_db_to_gcs()
        return get_player_profile(user_id)


def hatch_golden_eggs(
    user_id: int, character_id: str, currency: str = "gold", count: int = 1
) -> Dict[str, Any]:
    if character_id not in CHARACTER_IDS:
        raise ValueError("未知的角色")
    qty = max(1, min(100, int(count)))
    with _db_lock:
        conn = get_conn()
        cur = conn.cursor()
        try:
            cur.execute(
                "SELECT gold, dino_cores, golden_eggs FROM player_saves WHERE user_id = ?",
                (user_id,),
            )
            row = cur.fetchone()
            new_gold = int(row["gold"])
            new_cores = int(row["dino_cores"] or 0)
            if currency == "core":
                if new_cores < qty:
                    raise ValueError("恐龍核晶不足")
                new_cores -= qty
                eggs_to_add = qty * GOLDEN_EGGS_PER_CORE
            else:
                total_cost = GOLDEN_EGG_GOLD_COST * qty
                if new_gold < total_cost:
                    raise ValueError("金錢不足")
                new_gold -= total_cost
                eggs_to_add = qty

            all_eggs = json.loads(row["golden_eggs"] or "{}")
            entry = _normalize_egg_entry(all_eggs.get(character_id))
            entry["count"] += eggs_to_add
            for _ in range(eggs_to_add):
                # Each Golden Egg grants 2 permanent random stat rolls!
                for _roll in range(2):
                    stat_key, delta = random.choice(GOLDEN_EGG_ROLL_TABLE)
                    entry[stat_key] = round(entry[stat_key] + delta, 2)
            all_eggs[character_id] = entry

            now = datetime.now(timezone.utc).isoformat()
            cur.execute(
                "UPDATE player_saves SET gold = ?, dino_cores = ?, golden_eggs = ?, updated_at = ? WHERE user_id = ?",
                (new_gold, new_cores, json.dumps(all_eggs), now, user_id),
            )
            conn.commit()
        finally:
            conn.close()
        _sync_db_to_gcs()
        return get_player_profile(user_id)


def finish_run(
    user_id: int,
    stage_id: int,
    character_id: str,
    partner_id: str,
    survived_seconds: int,
    kills: int,
    gold_earned: int,
    cleared: bool,
    killed_dino: bool,
    discovered_weapons: List[str],
    difficulty_tier: int = 1,
    mini_boss_kills: int = 0,
    calamity_count: int = 0,
) -> Dict[str, Any]:
    now = datetime.now(timezone.utc).isoformat()
    tier = max(1, min(5, int(difficulty_tier)))
    awarded_skin: Optional[Dict[str, Any]] = None
    awarded_dino_cores = (
        max(0, int(mini_boss_kills))
        + (3 * tier if killed_dino else 0)
        + ((2 * tier + max(0, int(calamity_count))) if cleared else 0)
    )
    if awarded_dino_cores == 0 and survived_seconds >= 180:
        awarded_dino_cores = 1

    with _db_lock:
        conn = get_conn()
        cur = conn.cursor()
        try:
            cur.execute(
                """
                SELECT gold, dino_cores, unlocked_stages, stage_clears, unlocked_skins,
                       unlocked_char_skins, equipped_skins,
                       discovered_weapons, total_kills, total_runs, dino_kills
                FROM player_saves WHERE user_id = ?
                """,
                (user_id,),
            )
            row = cur.fetchone()
            new_gold = row["gold"] + max(0, gold_earned)
            new_cores = int(row["dino_cores"] or 0) + awarded_dino_cores
            unlocked = set(json.loads(row["unlocked_stages"]))
            stage_clears = json.loads(row["stage_clears"] or "{}")
            unlocked_skins = json.loads(row["unlocked_skins"] or '["classic"]')
            if "classic" not in unlocked_skins:
                unlocked_skins.insert(0, "classic")
            equipped_skins = json.loads(row["equipped_skins"] or "{}")
            char_skins = _normalize_char_skins(
                json.loads(row["unlocked_char_skins"] or "{}"), unlocked_skins, equipped_skins
            )

            if cleared:
                if stage_id < 3:
                    unlocked.add(stage_id + 1)
                prev_best = int(stage_clears.get(str(stage_id), 0))
                if tier > prev_best:
                    stage_clears[str(stage_id)] = tier

                # Every stage clear randomly awards 1 locked per-character exclusive skin!
                # 68% chance to pick from the characters used in this run (main or AI partner) if they have locked skins,
                # 32% chance (or fallback) to pick from any character with locked skins!
                active_chars = [c for c in (character_id, partner_id) if c in char_skins]
                active_locked = [
                    (cid, sid)
                    for cid in active_chars
                    for sid in COLLECTIBLE_SKIN_IDS
                    if sid not in char_skins[cid]
                ]
                all_locked = [
                    (cid, sid)
                    for cid in CHARACTER_IDS
                    for sid in COLLECTIBLE_SKIN_IDS
                    if sid not in char_skins[cid]
                ]
                if all_locked:
                    if active_locked and (len(active_locked) == len(all_locked) or random.random() < 0.68):
                        won_cid, won_sid = random.choice(active_locked)
                    else:
                        won_cid, won_sid = random.choice(all_locked)
                    char_skins[won_cid].append(won_sid)
                    awarded_skin = {
                        "character_id": won_cid,
                        "skin_id": won_sid,
                        "already_all_owned": False,
                        "bonus_gold": 0,
                    }
                else:
                    # All 54 character-exclusive skins already collected -> bonus gold jackpot!
                    bonus_gold = 300
                    new_gold += bonus_gold
                    awarded_skin = {
                        "character_id": character_id if character_id in CHARACTER_IDS else "lin_salmon",
                        "skin_id": "classic",
                        "already_all_owned": True,
                        "bonus_gold": bonus_gold,
                    }

            weapons_set = set(json.loads(row["discovered_weapons"]))
            weapons_set.update(discovered_weapons)

            cur.execute(
                """
                UPDATE player_saves
                SET gold = ?, dino_cores = ?, unlocked_stages = ?, stage_clears = ?, unlocked_skins = ?,
                    unlocked_char_skins = ?, discovered_weapons = ?,
                    total_kills = ?, total_runs = ?, dino_kills = ?, updated_at = ?
                WHERE user_id = ?
                """,
                (
                    new_gold,
                    new_cores,
                    json.dumps(sorted(list(unlocked))),
                    json.dumps(stage_clears),
                    json.dumps(unlocked_skins),
                    json.dumps(char_skins),
                    json.dumps(sorted(list(weapons_set))),
                    row["total_kills"] + max(0, kills),
                    row["total_runs"] + 1,
                    row["dino_kills"] + (1 if killed_dino else 0),
                    now,
                    user_id,
                ),
            )
            cur.execute(
                """
                INSERT INTO run_records
                (user_id, stage_id, difficulty_tier, character_id, partner_id, survived_seconds, kills, gold_earned, cleared, killed_dino, created_at)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    user_id,
                    stage_id,
                    tier,
                    character_id,
                    partner_id,
                    max(0, survived_seconds),
                    max(0, kills),
                    max(0, gold_earned),
                    1 if cleared else 0,
                    1 if killed_dino else 0,
                    now,
                ),
            )
            cur.execute("DELETE FROM mid_run_saves WHERE user_id = ?", (user_id,))
            conn.commit()
        finally:
            conn.close()
        _sync_db_to_gcs()
        profile = get_player_profile(user_id)
        profile["awarded_skin"] = awarded_skin
        profile["awarded_dino_cores"] = awarded_dino_cores
        return profile


def save_mid_run(user_id: int, state: Dict[str, Any]) -> Dict[str, Any]:
    now = datetime.now(timezone.utc).isoformat()
    with _db_lock:
        conn = get_conn()
        cur = conn.cursor()
        try:
            cur.execute(
                """
                INSERT INTO mid_run_saves (user_id, state_json, saved_at)
                VALUES (?, ?, ?)
                ON CONFLICT(user_id) DO UPDATE SET state_json = excluded.state_json, saved_at = excluded.saved_at
                """,
                (user_id, json.dumps(state), now),
            )
            weapons = state.get("discoveredWeapons", [])
            if weapons:
                cur.execute("SELECT discovered_weapons FROM player_saves WHERE user_id = ?", (user_id,))
                row = cur.fetchone()
                existing = set(json.loads(row["discovered_weapons"]))
                existing.update(weapons)
                cur.execute(
                    "UPDATE player_saves SET discovered_weapons = ?, updated_at = ? WHERE user_id = ?",
                    (json.dumps(sorted(list(existing))), now, user_id),
                )
            conn.commit()
        finally:
            conn.close()
        _sync_db_to_gcs()
        return {"saved_at": now}


def load_mid_run(user_id: int) -> Optional[Dict[str, Any]]:
    with _db_lock:
        conn = get_conn()
        cur = conn.cursor()
        try:
            cur.execute("SELECT state_json, saved_at FROM mid_run_saves WHERE user_id = ?", (user_id,))
            row = cur.fetchone()
            if not row:
                return None
            return {"state": json.loads(row["state_json"]), "saved_at": row["saved_at"]}
        finally:
            conn.close()


def delete_mid_run(user_id: int) -> None:
    with _db_lock:
        conn = get_conn()
        cur = conn.cursor()
        try:
            cur.execute("DELETE FROM mid_run_saves WHERE user_id = ?", (user_id,))
            conn.commit()
        finally:
            conn.close()
        _sync_db_to_gcs()
