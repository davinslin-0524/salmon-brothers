from typing import Any, Dict, List
from pydantic import BaseModel, Field


class AuthRequest(BaseModel):
    username: str = Field(..., min_length=2, max_length=24)
    password: str = Field(..., min_length=3, max_length=64)


class UpgradeBuyRequest(BaseModel):
    upgrade_key: str


class RunFinishRequest(BaseModel):
    stage_id: int = Field(..., ge=1, le=3)
    difficulty_tier: int = Field(default=1, ge=1, le=5)
    character_id: str
    partner_id: str
    survived_seconds: int = Field(..., ge=0)
    kills: int = Field(..., ge=0)
    gold_earned: int = Field(..., ge=0)
    cleared: bool = False
    killed_dino: bool = False
    mini_boss_kills: int = Field(default=0, ge=0)
    calamity_count: int = Field(default=0, ge=0, le=10)
    discovered_weapons: List[str] = Field(default_factory=list)


class SkinUnlockRequest(BaseModel):
    character_id: str
    skin_id: str


class SkinEquipRequest(BaseModel):
    character_id: str
    skin_id: str


class RelicUnlockRequest(BaseModel):
    relic_id: str


class RelicEquipRequest(BaseModel):
    relic_ids: List[str] = Field(default_factory=list)


class PetActionRequest(BaseModel):
    pet_id: str


class GoldenEggHatchRequest(BaseModel):
    character_id: str
    currency: str = Field(default="gold")  # "gold" or "core"
    count: int = Field(default=1, ge=1, le=100)


class MidRunSaveRequest(BaseModel):
    state: Dict[str, Any]
