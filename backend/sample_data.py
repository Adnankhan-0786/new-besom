"""Sample rows for running without the database (USE_SAMPLE_DATA=true).

They have exactly the columns the real query returns, so the rest of the code
cannot tell the difference. Only account ID 123 or meter number 456 is found.
"""
import random
from datetime import date, timedelta

SAMPLE_CONSUMER = {
    "CIRCLE": "BANGALORE SOUTH",
    "DIVISION": "HSR LAYOUT",
    "SUBDIVISION": "S13 ELECTRONIC CITY",
    "CONSUMER_NAME": "SAMPLE CONSUMER",
    "RRNO": "SAMPLE-RR-001",
    "METER_SERIALNO": "456",
    "ACCOUNT_ID": "123",
}


def consumer_daily_events(account_id: str | None, meter_no: str | None, from_date: date, to_date: date) -> list[dict]:
    """Rows like queries/consumer.py CONSUMER_DAILY_EVENTS: only days that have events, newest first."""
    if account_id and account_id != SAMPLE_CONSUMER["ACCOUNT_ID"]:
        return []
    if meter_no and meter_no != SAMPLE_CONSUMER["METER_SERIALNO"]:
        return []
    rows = []
    day = to_date
    while day >= from_date:
        r = random.Random(f"{SAMPLE_CONSUMER['METER_SERIALNO']}:{day.isoformat()}")
        failures = r.choice([0, 0, 0, 1, 1, 1, 1, 2, 2, 3, 4, 6])
        restores = max(0, failures - (1 if r.random() < 0.12 else 0))
        if failures or restores:
            rows.append({**SAMPLE_CONSUMER, "EVENT_DATE": day, "FAILURE_CNT": failures, "RESTORE_CNT": restores})
        day -= timedelta(days=1)
    return rows


# ---------- Demand and Load pages ----------
# BESCOM office areas; every number below is made up.
SAMPLE_AREAS = {
    "BANGALORE EAST": {"WHITEFIELD": ["E12 MAHADEVAPURA", "E7 DOORAVANI NAGAR", "E9 WHITEFIELD"], "INDIRANAGAR": ["E1 INDIRANAGAR", "E4 HAL"]},
    "BANGALORE SOUTH": {"HSR LAYOUT": ["S13 ELECTRONIC CITY", "S8 HSR LAYOUT", "S15 BOMMANAHALLI"],
                        "KORAMANGALA": ["S7 MURGESHPALYA", "S5 KORAMANGALA", "S6 ADUGODI"], "JAYANAGAR": ["S1 JAYANAGAR", "S3 JP NAGAR"]},
    "BANGALORE WEST": {"RAJARAJESHWARINAGARA": ["W1 AVALAHALLI", "W4 RR NAGAR"], "KENGERI": ["W6 KENGERI", "W8 ULLAL"]},
    "BANGALORE NORTH": {"MALLESHWARAM": ["C1 RAJAJINAGARA IIND BLOCK", "C3 MALLESHWARAM"], "HEBBAL": ["N2 HEBBAL", "N5 YELAHANKA"]},
    "KOLAR": {"KOLAR": ["KOLAR TOWN", "MALUR"], "CHIKKABALLAPURA": ["CHIKKABALLAPURA TOWN", "GAURIBIDANUR"]},
    "TUMAKURU": {"TUMAKURU": ["TUMAKURU CITY", "GUBBI"], "TIPTUR": ["TIPTUR TOWN"]},
    "RAMANAGARA": {"RAMANAGARA": ["RAMANAGARA TOWN", "CHANNAPATNA"]},
    "CHITRADURGA": {"CHITRADURGA": ["CHITRADURGA TOWN", "HIRIYUR"]},
}


def area_hierarchy() -> list[dict]:
    return [{"CIRCLE": c, "DIVISION": d, "SUBDIVISION": s} for c, divs in SAMPLE_AREAS.items() for d, subs in divs.items() for s in subs]


def area_daily(kind: str, day: date, circle, division, subdivision) -> list[dict]:
    """Rows shaped like Datvis query 5 (kind 'demand') or query 6 (kind 'load')."""
    rows = []
    for r in area_hierarchy():
        if (circle and r["CIRCLE"] != circle) or (division and r["DIVISION"] != division) or (subdivision and r["SUBDIVISION"] != subdivision):
            continue
        size = random.Random(r["SUBDIVISION"])  # the same area is always about the same size
        rnd = random.Random(f"{r['SUBDIVISION']}|{day}|{kind}")
        if kind == "demand":
            busy = size.random()
            cnt = 0 if rnd.random() < 0.25 + busy * 0.2 else int(rnd.random() * (2 + busy * 14))
            if cnt:
                rows.append({**r, "DAYPROFILE_DATE": day.isoformat(), "CNT": cnt})
        else:
            meters, per_meter = 15 + int(size.random() * 170), 600 + size.random() * 2600
            cnt = max(1, round(meters * (0.9 + rnd.random() * 0.1)))
            tot = cnt * per_meter * (0.82 + rnd.random() * 0.34) * (0.86 if day.weekday() >= 5 else 1)
            rows.append({**r, "DAYPROFILE_DATE": day.isoformat(), "CNT": cnt, "TOT_CONS": round(tot, 4)})
    return rows
