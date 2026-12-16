from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import Optional
from . import data

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_methods=["*"],
    allow_headers=["*"],
)


class WaterIn(BaseModel):
    amount_ml: int
    note: str = ""
    date: Optional[str] = None


class ProfileIn(BaseModel):
    weight: int


@app.get("/api/water")
def list_water():
    return data.get_all()


@app.post("/api/water")
def create_water(item: WaterIn):
    return data.add_entry(item.amount_ml, item.note, item.date)


@app.delete("/api/water/{entry_id}")
def remove_water(entry_id: int):
    if not data.delete_entry(entry_id):
        raise HTTPException(status_code=404, detail="Not found")
    return {"ok": True}


@app.get("/api/profile")
def get_profile():
    return data.get_profile()


@app.post("/api/profile")
def update_profile(item: ProfileIn):
    if item.weight <= 0 or item.weight > 300:
        raise HTTPException(status_code=400, detail="Invalid weight")
    return data.set_profile(item.weight)


@app.post("/api/profile/reset")
def reset_profile():
    return data.reset_profile()


@app.post("/api/reset-all")
def reset_all():
    return data.reset_all()