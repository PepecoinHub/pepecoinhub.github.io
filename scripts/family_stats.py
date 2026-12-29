#!/usr/bin/env python3
"""Hashrate and largest pool of the proof-of-work memecoins, once a day, for docs/pow-memecoins.html.

    python3 scripts/family_stats.py

Source: BasinTwo (basintwo.com), which runs its own full node for each chain and publishes free JSON feeds. One source
and one method for every coin, so the rows can be compared. Credit "Source: BasinTwo (basintwo.com)" stays on the page
(CC BY-NC 4.0). A coin that cannot be read keeps its last value and its last date. Writes docs/data/pow-memecoins.json.
"""
import datetime as dt
import json
import os
import sys
import time
import urllib.request

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "docs", "data", "pow-memecoins.json")
API = "https://basintwo.com/api/"
UA = "pepecoinhub.com (proof-of-work memecoin comparison, once a day)"
COINS = ["ltc", "doge", "pep", "dingo", "lky", "shic", "jkc"]


def get(path):
    req = urllib.request.Request(API + path, headers={"User-Agent": UA, "Accept": "application/json"})
    with urllib.request.urlopen(req, timeout=30) as resp:
        return json.loads(resp.read().decode("utf-8"))


def top_pool(data, days=7):
    """Largest named pool's share of all blocks of the last whole days."""
    rows = data["days"][-days:]
    if len(rows) < days:
        return None
    total, count = sum(r["n"] for r in rows), {}
    for r in rows:
        for name, n in r["shares"].items():
            count[name] = count.get(name, 0) + n
    named = {k: v for k, v in count.items() if k.lower() not in ("other", "unidentified", "unknown")}
    ranked = sorted(named.items(), key=lambda kv: -kv[1])
    return {"from": rows[0]["d"], "to": rows[-1]["d"], "blocks": total,
            "pools": [{"name": k, "percent": round(v / total * 100, 1)} for k, v in ranked[:8]]}


def main():
    today = dt.datetime.now(dt.timezone.utc).strftime("%Y-%m-%d")
    try:
        with open(OUT, encoding="utf-8") as fh:
            data = json.load(fh)
    except (OSError, ValueError):
        data = {}
    if data.get("checked") == today and "--force" not in sys.argv:
        print("  already read today")
        return 0
    coins = data.get("coins", {})
    ok = 0
    for coin in COINS:
        row = coins.setdefault(coin, {})
        try:
            c = get("chain/" + coin)
            ths = float(c["hashrate_hs"]) / 1e12
            if not 1 < ths < 1e6:
                raise ValueError(f"hashrate {ths}")
            row["hashrate_ths"] = round(ths)
            row["hashrate_date"] = dt.datetime.fromtimestamp(c["updated_at_ms"] / 1000, dt.timezone.utc).strftime("%Y-%m-%d")
            ok += 1
        except Exception as err:
            print(f"  {coin}: hashrate not read: {err}", file=sys.stderr)
        time.sleep(1)
        try:
            raw = get("pools/" + coin)
            for days in (7, 30):
                pools = top_pool(raw, days)
                if pools:
                    row[f"pools_{days}d"] = pools
        except Exception as err:
            print(f"  {coin}: pools not read: {err}", file=sys.stderr)
        time.sleep(1)
    if not ok:
        return 0
    data = {"schema": 1, "checked": today, "source": "BasinTwo (basintwo.com), own full nodes", "license": "CC BY-NC 4.0",
            "note": "hashrate: total work of the last day's blocks / seconds passed; pools: tag in the parent block, last 7 and 30 whole UTC days",
            "coins": coins}
    with open(OUT, "w", encoding="utf-8") as fh:
        json.dump(data, fh, indent=1)
        fh.write("\n")
    print(f"  wrote {len(coins)} coins, {ok} read now")
    return 0


if __name__ == "__main__":
    sys.exit(main())
