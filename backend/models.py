from typing import Any, Dict, List
from pydantic import BaseModel, Field


class AuthRequest(BaseModel):
    username: str = Field(..., min_length=2, max_length=24)
    password: str = Field(..., min_length=3, max_length=64)


class UpgradeBuyRequest(BaseModel):
    upgrade_key: str


class RunFinishRequest(BaseModel):
    stage_id: int = Field(..., ge=1, le=3)
    character_id: str
    partner_id: str
    survived_seconds: int = Field(..., ge=0)
    kills: int = Field(..., ge=0)
    gold_earned: int = Field(..., ge=0)
    cleared: bool = False
    killed_dino: bool = False
    discovered_weapons: List[str] = Field(default_factory=list)


class MidRunSaveRequest(BaseModel):
    state: Dict[str, Any]
