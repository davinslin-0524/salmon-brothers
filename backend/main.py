import os
import sqlite3
from typing import Optional

from fastapi import Depends, FastAPI, Header, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles

import database
from models import (
    AuthRequest,
    GoldenEggHatchRequest,
    MidRunSaveRequest,
    PetActionRequest,
    RelicEquipRequest,
    RelicUnlockRequest,
    RunFinishRequest,
    SkinEquipRequest,
    SkinUnlockRequest,
    UpgradeBuyRequest,
)

app = FastAPI(title="鮭魚兄弟雙人成行 API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.on_event("startup")
def startup() -> None:
    database.init_db()


def get_current_user(authorization: Optional[str] = Header(default=None)):
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="請先登入帳號")
    token = authorization.split(" ", 1)[1].strip()
    user = database.get_user_by_token(token)
    if not user:
        raise HTTPException(status_code=401, detail="登入憑證已失效，請重新登入")
    return user


@app.get("/api/health")
def health():
    return {"status": "ok", "game": "鮭魚兄弟雙人成行"}


@app.post("/api/auth/register")
def register(req: AuthRequest):
    username = req.username.strip()
    if len(username) < 2:
        raise HTTPException(status_code=400, detail="暱稱至少需要 2 個字元")
    try:
        user = database.create_user(username, req.password)
    except sqlite3.IntegrityError:
        raise HTTPException(status_code=409, detail="這個暱稱已經有人使用了，請換一個或直接登入")
    profile = database.get_player_profile(user["user_id"])
    return {"token": user["token"], "profile": profile}


@app.post("/api/auth/login")
def login(req: AuthRequest):
    user = database.authenticate_user(req.username.strip(), req.password)
    if not user:
        raise HTTPException(status_code=401, detail="暱稱或密碼錯誤")
    profile = database.get_player_profile(user["user_id"])
    return {"token": user["token"], "profile": profile}


@app.get("/api/profile")
def get_profile(user=Depends(get_current_user)):
    return database.get_player_profile(user["user_id"])


@app.post("/api/upgrades/buy")
def buy_upgrade(req: UpgradeBuyRequest, user=Depends(get_current_user)):
    try:
        return database.buy_upgrade(user["user_id"], req.upgrade_key)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


@app.post("/api/skins/unlock")
def unlock_skin(req: SkinUnlockRequest, user=Depends(get_current_user)):
    try:
        return database.unlock_skin(user["user_id"], req.character_id, req.skin_id)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


@app.post("/api/skins/equip")
def equip_skin(req: SkinEquipRequest, user=Depends(get_current_user)):
    try:
        return database.equip_skin(user["user_id"], req.character_id, req.skin_id)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


@app.post("/api/relics/unlock")
def unlock_relic(req: RelicUnlockRequest, user=Depends(get_current_user)):
    try:
        return database.unlock_relic(user["user_id"], req.relic_id)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


@app.post("/api/relics/equip")
def equip_relics(req: RelicEquipRequest, user=Depends(get_current_user)):
    try:
        return database.equip_relics(user["user_id"], req.relic_ids)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


@app.post("/api/pets/upgrade")
def upgrade_pet(req: PetActionRequest, user=Depends(get_current_user)):
    try:
        return database.upgrade_pet(user["user_id"], req.pet_id)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


@app.post("/api/pets/equip")
def equip_pet(req: PetActionRequest, user=Depends(get_current_user)):
    try:
        return database.equip_pet(user["user_id"], req.pet_id)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


@app.post("/api/eggs/hatch")
def hatch_golden_eggs(req: GoldenEggHatchRequest, user=Depends(get_current_user)):
    try:
        return database.hatch_golden_eggs(
            user["user_id"], req.character_id, req.currency, req.count
        )
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


@app.post("/api/runs/finish")
def finish_run(req: RunFinishRequest, user=Depends(get_current_user)):
    return database.finish_run(
        user_id=user["user_id"],
        stage_id=req.stage_id,
        difficulty_tier=req.difficulty_tier,
        character_id=req.character_id,
        partner_id=req.partner_id,
        survived_seconds=req.survived_seconds,
        kills=req.kills,
        gold_earned=req.gold_earned,
        cleared=req.cleared,
        killed_dino=req.killed_dino,
        mini_boss_kills=req.mini_boss_kills,
        calamity_count=req.calamity_count,
        discovered_weapons=req.discovered_weapons,
    )


@app.post("/api/runs/mid-save")
def save_mid_run(req: MidRunSaveRequest, user=Depends(get_current_user)):
    return database.save_mid_run(user["user_id"], req.state)


@app.get("/api/runs/mid-save")
def load_mid_run(user=Depends(get_current_user)):
    saved = database.load_mid_run(user["user_id"])
    if not saved:
        raise HTTPException(status_code=404, detail="目前沒有局中存檔")
    return saved


@app.delete("/api/runs/mid-save")
def delete_mid_run(user=Depends(get_current_user)):
    database.delete_mid_run(user["user_id"])
    return {"ok": True}


# Serve built frontend static files in production
FRONTEND_DIST = os.path.abspath(
    os.path.join(os.path.dirname(__file__), "..", "frontend", "dist")
)
if os.path.isdir(FRONTEND_DIST):
    assets_dir = os.path.join(FRONTEND_DIST, "assets")
    if os.path.isdir(assets_dir):
        app.mount("/assets", StaticFiles(directory=assets_dir), name="assets")

    @app.get("/{full_path:path}")
    def serve_spa(full_path: str):
        if full_path.startswith("api/"):
            raise HTTPException(status_code=404, detail="API route not found")
        target = os.path.join(FRONTEND_DIST, full_path)
        if full_path and os.path.isfile(target):
            return FileResponse(target)
        return FileResponse(os.path.join(FRONTEND_DIST, "index.html"))
