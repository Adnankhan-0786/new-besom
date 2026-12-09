"""SAMPLE server: the same URLs as the real backend, with made-up figures and NO database.
Only for looking at the frontend when the database cannot be reached. Never use its numbers for anything.

Run it in place of the real backend (from the project folder):
    python -m uvicorn backend.sample_api:app --port 8000
then start the frontend as usual (npm run dev). Stop it and start backend.main again for real data.
The figures are fixed per day (the same date gives the same numbers), so pages can be compared.
"""
import asyncio
import os
import random
from datetime import date, timedelta

from fastapi import FastAPI, Query

app = FastAPI(title="MDM Suite SAMPLE API (no database)")


@app.middleware("http")
async def slow_down(request, call_next):
    """SAMPLE_DELAY=2 makes every answer take 2 seconds, to see the loading screens as on the real database."""
    await asyncio.sleep(float(os.environ.get("SAMPLE_DELAY") or 0))
    return await call_next(request)

CIRCLES = {
    "BANGALORE NORTH": ["HEBBAL", "YELAHANKA", "PEENYA"],
    "BANGALORE SOUTH": ["HSR LAYOUT", "JAYANAGAR", "KORAMANGALA"],
    "BANGALORE EAST": ["INDIRANAGAR", "WHITEFIELD", "SHIVAJINAGAR"],
    "BANGALORE WEST": ["RAJAJINAGAR", "KENGERI", "MALLESHWARAM"],
    "BANGALORE RURAL": ["HOSKOTE", "DODDABALLAPUR", "NELAMANGALA"],
    "RAMANAGARA": ["RAMANAGARA", "CHANNAPATNA", "KANAKAPURA"],
    "TUMKUR": ["TUMKUR", "TIPTUR", "MADHUGIRI"],
    "KOLAR": ["KOLAR", "CHIKKABALLAPUR", "KGF"],
}
SUBS = [(c, d, f"S{i + 1} {d.split()[0]} {k}") for i, (c, ds) in enumerate(CIRCLES.items()) for d in ds for k in ("EAST", "WEST", "NORTH")]


def _rng(*key) -> random.Random:
    return random.Random("|".join(map(str, key)))


def _keep(rows, circle, division, subdivision):
    return [r for r in rows if (not circle or r["CIRCLE"] == circle) and (not division or r["DIVISION"] == division)
            and (not subdivision or r["SUBDIVISION"] == subdivision)]


@app.get("/api/health")
def health():
    return {"status": "ok", "database": "SAMPLE server, no database"}


@app.get("/api/hierarchy")
def hierarchy():
    return {"rows": [{"CIRCLE": c, "DIVISION": d, "SUBDIVISION": s} for c, d, s in SUBS]}


@app.get("/api/demand/daily")
def demand_daily(date_: str = Query("", alias="date"), circle: str = None, division: str = None, subdivision: str = None):
    rows = []
    for c, d, s in SUBS:
        n = _rng("dmd", date_, s).randint(0, 14)
        if n:
            rows.append({"CIRCLE": c, "DIVISION": d, "SUBDIVISION": s, "DAYPROFILE_DATE": date_, "CNT": n})
    return {"rows": _keep(rows, circle, division, subdivision)}


@app.get("/api/load/daily")
def load_daily(date_: str = Query("", alias="date"), circle: str = None, division: str = None, subdivision: str = None):
    rows = []
    for c, d, s in SUBS:
        r = _rng("load", date_, s)
        meters = r.randint(800, 4200)
        rows.append({"CIRCLE": c, "DIVISION": d, "SUBDIVISION": s, "DAYPROFILE_DATE": date_, "CNT": meters,
                     "TOT_CONS": round(meters * r.uniform(3.5, 9.5), 1)})
    return {"rows": _keep(rows, circle, division, subdivision)}


@app.get("/api/demand/trend")
def demand_trend(days: int = 7, end: str = ""):
    last = date.fromisoformat(end) if end else date.today() - timedelta(days=1)
    out = []
    for i in range(days):
        d = last - timedelta(days=days - 1 - i)
        out.append({"date": d.isoformat(), "total": sum(r["CNT"] for r in demand_daily(d.isoformat())["rows"])})
    return {"days": out}


@app.get("/api/consumer/network")
def consumer_network(date_: str = Query("", alias="date")):
    r = _rng("net", date_)
    failures = r.randint(3800, 5200)
    return {"date": date_ or (date.today() - timedelta(days=1)).isoformat(), "failures": failures,
            "restored": failures - r.randint(150, 600)}


@app.get("/api/consumer/timeline")
def consumer_timeline(account_id: str = None, meter_no: str = None, from_date: str = "", to_date: str = ""):
    first, last = date.fromisoformat(from_date), date.fromisoformat(to_date)
    c, d, s = SUBS[_rng("who", account_id, meter_no).randrange(len(SUBS))]
    rows = []
    for i in range((last - first).days + 1):
        day = first + timedelta(days=i)
        r = _rng("evt", account_id, meter_no, day)
        f = r.choice([0, 0, 0, 1, 2, 3])
        rows.append({"EVENT_DATE": day.isoformat(), "ACCOUNT_ID": account_id or "0677922061", "METER_SERIALNO": meter_no or "18029053",
                     "CONSUMER_NAME": "SAMPLE CONSUMER", "RRNO": "S10HT199", "CIRCLE": c, "DIVISION": d, "SUBDIVISION": s,
                     "FAILURE_CNT": f, "RESTORE_CNT": max(f - r.choice([0, 0, 1]), 0)})
    return {"truncated": False, "rows": rows}


@app.get("/api/home/network")
def home_network():
    zones = [("BESCOM", "BMAZ NORTH", 4, 95), ("BESCOM", "BMAZ SOUTH", 4, 91), ("BESCOM", "BRAZ", 4, 116), ("BESCOM", "CTAZ", 3, 105),
             ("HESCOM", "BELGAUM", 4, 162), ("HESCOM", "HUBLI", 3, 134), ("GESCOM", "GULBARGA", 3, 113), ("GESCOM", "BELLARY", 2, 99),
             ("MESCOM", "MANGALURU ZONE", 2, 38), ("MESCOM", "SHIVAMOGGA ZONE", 2, 24), ("CESC", "MYSORE", 2, 58)]
    circles = sorted(({"circle": c, "meters": 1500 + _rng("m", c).randint(0, 4000)} for c in CIRCLES), key=lambda x: -x["meters"])
    meters = sum(c["meters"] for c in circles)
    return {"circles": circles,
            "totals": {"discoms": 5, "zones": len(zones), "circles": sum(z[2] for z in zones), "sections": sum(z[3] for z in zones),
                       "consumers": meters + 1, "meters": meters},
            "rows": [{"discom": a, "zone": z, "circles": c, "sections": s} for a, z, c, s in zones]}


@app.get("/api/home/growth")
def home_growth():
    return {"column": None, "months": [], "target": None}  # as the real table: no installation date


@app.get("/api/home/reporting")
def home_reporting(days: int = 7, end: str = ""):
    last = date.fromisoformat(end) if end else date.today() - timedelta(days=1)
    total = home_network()["totals"]["meters"]
    return {"days": [{"date": (last - timedelta(days=days - 1 - i)).isoformat(),
                      "meters": total - _rng("rep", last - timedelta(days=days - 1 - i)).randint(300, 1400)} for i in range(days)]}


@app.get("/api/home/active")
def home_active(date_: str = Query("", alias="date")):
    return {"date": date_, "consumers": home_network()["totals"]["meters"] - 900}
