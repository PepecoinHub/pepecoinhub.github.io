#!/usr/bin/env python3
"""Hashrate of Pepecoin and Dogecoin over the same days, and who mines Pepecoin's blocks.

Reads block headers, the same way for both chains, and writes docs/data/hashrate.json:

    python3 scripts/hashrate_compare.py              # the usual run (every hour from snapshot.yml)
    python3 scripts/hashrate_compare.py --budget 80  # how many blocks to read per chain at most

Method. Both chains change their difficulty at every block, so one reading says little. The script reads every
30th Pepecoin block and every 120th Dogecoin block (about 46 and 11 a day), groups them by UTC day and averages:

    hashrate = average difficulty x 2^32 x blocks found / seconds passed

A comparison covers only whole UTC days that are complete for BOTH chains, so the two numbers are always from the
same period. Pepecoin's blocks also carry the address that got the block reward; with the pool tags of
data/labels.json that gives each pool's share of the blocks, read from the chain and not from the pools' own claims.

Sources: Pepecoin api.pepecoinservice.org (Blockbook), Dogecoin api.blockcypher.com (no key: 100 requests an hour,
so the first 90 days fill up over about a day of hourly runs). A failed read stops that chain until the next run;
the file keeps everything read before.
"""
import argparse
import datetime as dt
import json
import os
import sys
import time
import urllib.request

HERE = os.path.dirname(os.path.abspath(__file__))
DATA = os.path.join(HERE, "..", "docs", "data")
OUT = os.path.join(DATA, "hashrate.json")
UA = "pepecoinhub.com (hashrate statistics)"
BACKFILL_DAYS = 91
WINDOWS = (7, 30, 90)
CHAINS = {
    "pep": {"step": 30, "min": 36, "pause": 0.25},
    "doge": {"step": 120, "min": 8, "pause": 0.4},
}


def get(url):
    req = urllib.request.Request(url, headers={"User-Agent": UA, "Accept": "application/json"})
    with urllib.request.urlopen(req, timeout=30) as resp:
        return json.loads(resp.read().decode("utf-8"))


def bits_to_difficulty(bits):
    """Compact target -> difficulty, relative to the usual 0x1d00ffff."""
    exponent, mantissa = bits >> 24, bits & 0xFFFFFF
    return (0xFFFF * 2 ** (8 * (0x1D - 3))) / (mantissa * 2 ** (8 * (exponent - 3)))


def pep_tip():
    return int(get("https://api.pepecoinservice.org/api/v2")["blockbook"]["bestHeight"])


def pep_block(height):
    b = get(f"https://api.pepecoinservice.org/api/v2/block/{height}")
    reward = max(b["txs"][0]["vout"], key=lambda o: int(o.get("value") or 0))
    return int(b["time"]), bits_to_difficulty(int(b["bits"], 16)), (reward.get("addresses") or ["?"])[0]


def doge_tip():
    return int(get("https://api.blockcypher.com/v1/doge/main")["height"])


def doge_block(height):
    b = get(f"https://api.blockcypher.com/v1/doge/main/blocks/{height}?txstart=1&limit=1")
    when = dt.datetime.fromisoformat(b["time"].split(".")[0].rstrip("Z") + "+00:00")
    return int(when.timestamp()), bits_to_difficulty(int(b["bits"])), None


READ = {"pep": (pep_tip, pep_block), "doge": (doge_tip, doge_block)}


def day_of(ts):
    return dt.datetime.fromtimestamp(ts, dt.timezone.utc).strftime("%Y-%m-%d")


def add(chain, height, ts, diff, miner):
    """Put one block into its day: [blocks read, sum of difficulty, first height, first time]."""
    d = chain["days"].setdefault(day_of(ts), {"n": 0, "sum": 0.0, "h": height, "t": ts})
    d["n"] += 1
    d["sum"] = round(d["sum"] + diff, 1)
    if height < d["h"]:
        d["h"], d["t"] = height, ts
    if miner:
        d.setdefault("miners", {})
        d["miners"][miner] = d["miners"].get(miner, 0) + 1


def collect(name, chain, budget, read=READ, now=None, pause=True):
    """New blocks first, then the past, back to BACKFILL_DAYS ago. Heights already read are never read again."""
    conf, (tip_of, block_of) = CHAINS[name], read[name]
    step = conf["step"]
    horizon = day_of((now or time.time()) - BACKFILL_DAYS * 86400)
    done = 0
    try:
        tip = tip_of() - 10          # the last blocks can still be reorganised
        if chain.get("newest") is None:
            top = tip // step * step
            chain["newest"], chain["oldest"], chain["full"] = top - step, top, False
        while done < budget and chain["newest"] + step <= tip:
            h = chain["newest"] + step
            add(chain, h, *block_of(h))
            chain["newest"] = h
            done += 1
            if pause:
                time.sleep(conf["pause"])
        while done < budget and not chain["full"]:
            h = chain["oldest"] - step
            ts, diff, miner = block_of(h)
            if day_of(ts) < horizon:
                chain["full"] = True
                break
            add(chain, h, ts, diff, miner)
            chain["oldest"] = h
            done += 1
            if pause:
                time.sleep(conf["pause"])
    except Exception as err:  # rate limit or an outage: go on next hour
        print(f"  {name}: stopped after {done} blocks: {err}", file=sys.stderr)
    return done


def complete_days(name, chain):
    """Days that were read from the first block to the last (the first and the last day in the file are not)."""
    days = sorted(chain["days"])
    return {d for d in days[1:-1] if chain["days"][d]["n"] >= CHAINS[name]["min"]}


def next_day(day):
    return (dt.date.fromisoformat(day) + dt.timedelta(days=1)).isoformat()


def hashrate(chain, days):
    """Average difficulty of all blocks read in these days x the real pace of blocks in the same days."""
    n = sum(chain["days"][d]["n"] for d in days)
    difficulty = sum(chain["days"][d]["sum"] for d in days) / n
    a, b = chain["days"][days[0]], chain["days"][next_day(days[-1])]
    return difficulty * 2 ** 32 * (b["h"] - a["h"]) / (b["t"] - a["t"]), n


def windows(chains):
    both = sorted(complete_days("pep", chains["pep"]) & complete_days("doge", chains["doge"]))
    out = {}
    if not both:
        return out, []
    run = [both[-1]]                                  # the unbroken run of days that ends with the newest one
    for d in reversed(both[:-1]):
        if next_day(d) != run[0]:
            break
        run.insert(0, d)
    series = [[d, round(hashrate(chains["pep"], [d])[0] / 1e12), round(hashrate(chains["doge"], [d])[0] / 1e12)] for d in run]
    for size in WINDOWS:
        if len(run) < size:
            continue
        days = run[-size:]
        pep, pn = hashrate(chains["pep"], days)
        doge, dn = hashrate(chains["doge"], days)
        part = series[-size:]
        out[str(size)] = {
            "from": days[0], "to": days[-1],
            "pep_ths": round(pep / 1e12), "doge_ths": round(doge / 1e12), "pep_percent_of_doge": round(pep / doge * 100, 1),
            "pep_daily_min_max": [min(r[1] for r in part), max(r[1] for r in part)],
            "doge_daily_min_max": [min(r[2] for r in part), max(r[2] for r in part)],
            "blocks_read": {"pep": pn, "doge": dn},
        }
    return out, series


def pool_shares(chain, labels, size):
    days = sorted(complete_days("pep", chain))[-size:]
    if len(days) < size:
        return None
    count = {}
    for d in days:
        for address, n in chain["days"][d].get("miners", {}).items():
            tag = labels.get(address)
            name = tag["name"] if isinstance(tag, dict) and tag.get("type") == "pool" else "unlabelled"
            count[name] = count.get(name, 0) + n
    total = sum(count.values())
    rows = sorted(((k, v) for k, v in count.items() if k != "unlabelled"), key=lambda kv: (-kv[1], kv[0]))
    return {"from": days[0], "to": days[-1], "blocks_read": total,
            "pools": [{"name": k, "blocks": v, "percent": round(v / total * 100, 1)} for k, v in rows],
            "unlabelled_percent": round(count.get("unlabelled", 0) / total * 100, 1)}


def build(chains, labels, now):
    compare, series = windows(chains)
    pools = {str(s): p for s in WINDOWS if (p := pool_shares(chains["pep"], labels, s))}
    return {
        "schema": 1,
        "updated_at": now,
        "about": "Pepecoin and Dogecoin hashrate for the same UTC days, from block difficulty, and each pool's share of Pepecoin blocks.",
        "method": "Every 30th Pepecoin and every 120th Dogecoin block; hashrate = average difficulty x 2^32 x blocks found / seconds passed. "
                  "Pools: address that received the block reward, matched with data/labels.json.",
        "unit": "TH/s",
        "sources": ["https://api.pepecoinservice.org/", "https://api.blockcypher.com/v1/doge/main"],
        "windows": compare,
        "pools": pools,
        "daily_columns": ["date", "pep_ths", "doge_ths"],
        "daily": series,
        "raw": chains,
    }


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--budget", type=int, default=80, help="blocks to read per run (Dogecoin; Pepecoin gets three times as many)")
    ap.add_argument("--pep", type=int, help="blocks to read for Pepecoin, instead of three times the budget")
    args = ap.parse_args()
    try:
        with open(OUT, encoding="utf-8") as fh:
            old = json.load(fh)
    except (OSError, ValueError):
        old = {}
    chains = old.get("raw") or {k: {"newest": None, "oldest": None, "full": False, "days": {}} for k in CHAINS}
    read = {k: collect(k, chains[k], (args.pep or args.budget * 3) if k == "pep" else args.budget) for k in CHAINS}
    if not any(read.values()):
        print("  no new blocks, file left as it is")
        return 0
    with open(os.path.join(DATA, "labels.json"), encoding="utf-8") as fh:
        labels = json.load(fh)
    data = build(chains, labels, dt.datetime.now(dt.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"))
    with open(OUT, "w", encoding="utf-8") as fh:
        json.dump(data, fh, separators=(",", ":"))
        fh.write("\n")
    print(f"  blocks read: {read}; windows: {json.dumps(data['windows'])}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
