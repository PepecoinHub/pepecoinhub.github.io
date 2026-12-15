#!/usr/bin/env python3
"""Scrypt Family Giveaway: the draw. Anyone can run it and get the same winners.

How it works
  1. When entries close, tickets.json is published next to this file: every ticket gets a number
     (a fren with 3 tickets has 3 numbers in a row). Its sha256 "fingerprint" is posted too,
     before the draw block is mined, so nothing can be added or removed afterwards.
  2. The winners come from the hash of a Pepecoin block whose height was announced in advance.
     Nobody knows that hash before the block is mined.
  3. For winner k of a pool: sha256("<block hash>:<pool>:<k>") read as a number, modulo the
     number of tickets, points at the winning ticket. A fren who already won is skipped and the
     next k is used, so it is one book per fren per pool.

Run it (Python 3, nothing to install):
  python3 draw.py tickets.json <block hash>
Find the block hash on a Pepecoin explorer (e.g. pepeblocks.com) by the announced height.
"""
import hashlib
import json
import sys


def fingerprint(data):
    canon = json.dumps(data["pools"], sort_keys=True, separators=(",", ":"), ensure_ascii=False)
    return hashlib.sha256(canon.encode("utf-8")).hexdigest()


def draw(block_hash, pool, tickets, copies):
    block_hash = block_hash.strip().lower()
    winners, seen, k = [], set(), 0
    entries = {t["entry"] for t in tickets}
    while len(winners) < min(copies, len(entries)):
        k += 1
        h = hashlib.sha256(f"{block_hash}:{pool}:{k}".encode()).hexdigest()
        t = tickets[int(h, 16) % len(tickets)]
        if t["entry"] in seen:
            continue
        seen.add(t["entry"])
        winners.append((k, t))
    return winners


def main():
    if len(sys.argv) != 3:
        print(__doc__)
        return 1
    data = json.load(open(sys.argv[1], encoding="utf-8"))
    block_hash = sys.argv[2]
    print("tickets.json fingerprint:", fingerprint(data))
    print("expected (published):    ", data.get("fingerprint", "?"))
    print("block height:", data.get("block_height"), " hash:", block_hash)
    for pool, p in data["pools"].items():
        print(f"\n== {pool}: {p['copies']} book(s), {len(p['tickets'])} tickets ==")
        for k, t in draw(block_hash, pool, p["tickets"], p["copies"]):
            print(f"  ticket #{t['n']:>5}  entry #{t['entry']:>5}  {t['name']}   (k={k})")
    return 0


if __name__ == "__main__":
    sys.exit(main())
