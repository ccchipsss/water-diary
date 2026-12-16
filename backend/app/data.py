import json
import os
from datetime import date

DATA_FILE = os.path.join(os.path.dirname(__file__), "..", "data.json")

DEFAULT_DATA = {
    "weight": 70,
    "goal": 2100,
    "entries": [],
    "next_id": 1,
}


def _load():
    if not os.path.exists(DATA_FILE):
        return json.loads(json.dumps(DEFAULT_DATA))
    with open(DATA_FILE, "r", encoding="utf-8") as f:
        return json.load(f)


def _save(data):
    with open(DATA_FILE, "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=2)


def get_all():
    """Возвращает все записи (по всем дням)."""
    return _load()["entries"]


def add_entry(amount_ml, note="", entry_date=None):
    if entry_date is None:
        entry_date = date.today().isoformat()
    data = _load()
    entry = {
        "id": data["next_id"],
        "amount_ml": amount_ml,
        "note": note,
        "date": entry_date,
    }
    data["entries"].append(entry)
    data["next_id"] += 1
    _save(data)
    return entry


def delete_entry(entry_id):
    data = _load()
    before = len(data["entries"])
    data["entries"] = [e for e in data["entries"] if e["id"] != entry_id]
    changed = len(data["entries"]) < before
    if changed:
        _save(data)
    return changed


def get_profile():
    data = _load()
    return {"weight": data["weight"], "goal": data["goal"]}


def set_profile(weight):
    data = _load()
    data["weight"] = weight
    data["goal"] = weight * 30
    _save(data)
    return {"weight": data["weight"], "goal": data["goal"]}


def reset_profile():
    data = _load()
    data["weight"] = DEFAULT_DATA["weight"]
    data["goal"] = DEFAULT_DATA["goal"]
    _save(data)
    return {"weight": data["weight"], "goal": data["goal"]}


def reset_all():
    _save(json.loads(json.dumps(DEFAULT_DATA)))
    return {"weight": DEFAULT_DATA["weight"], "goal": DEFAULT_DATA["goal"]}