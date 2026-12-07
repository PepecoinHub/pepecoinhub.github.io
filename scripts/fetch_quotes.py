#!/usr/bin/env python3
"""Fetch one quote snapshot for both editions. Failures keep the last good data and time.

Also writes data/pep-market.json for the "Market details" block of the price pages: PEP's 24h range,
volume, rank, all-time low, price changes from 1 hour to 1 year, and 24h volume by exchange."""
import datetime as dt
import json
from pathlib import Path
import sys
import time
import urllib.request

DOCS = Path(__file__).resolve().parents[1] / "docs"
API = "https://api.coingecko.com/api/v3/coins/markets?vs_currency=usd&"
TICKERS = "https://api.coingecko.com/api/v3/coins/pepecoin-network/tickers?order=volume_desc&depth=false"
CHANGES = ("1h", "24h", "7d", "14d", "30d", "1y")
IDS = "pepecoin-network,pepe,bitcoin,litecoin,dogecoin,monacoin,bellscoin,dingocoin,luckycoin,junkcoin"
KEEP = ("id", "symbol", "name", "current_price", "market_cap", "total_supply", "circulating_supply",
        "price_change_percentage_24h", "ath", "ath_date", "last_updated")


def get(query):
    return get_url(API + query)


def get_url(url):
    for pause in (0, 10, 20):
        if pause:
            time.sleep(pause)
        try:
            req = urllib.request.Request(url, headers={"Accept": "application/json", "User-Agent": "pepecoinhub.com quotes"})
            with urllib.request.urlopen(req, timeout=25) as response:
                return json.load(response)
        except Exception as exc:
            print(f"Quotes request failed: {exc}", file=sys.stderr)
    return None


def saved_price(snapshot, network):
    a = next(c for c in snapshot["markets"] if c["id"] == "pepecoin-network")
    row = network["rows"][-1]
    def col(key):
        return row[network["columns"].index(key)]
    measured = a.get("last_updated") or snapshot["generated_at"]
    return {
        "schema": 2, "date": measured[:10], "updated_at": measured,
        "price_usd": a["current_price"], "change_24h": a.get("price_change_percentage_24h"),
        "supply": col("supply_pep"), "supply_time": dt.datetime.fromtimestamp(col("time"), dt.timezone.utc).isoformat(),
        "supply_source": "https://pepeblocks.com/", "source": "https://api.coingecko.com/api/v3/coins/markets",
        "market_cap": a["current_price"] * col("supply_pep"),
        "reported_market_cap": a.get("market_cap"), "reported_supply": a.get("total_supply") or a.get("circulating_supply"),
        "top_caps": sorted([c["market_cap"] for c in snapshot["markets"]
                            if c.get("top") and c["id"] != "pepecoin-network" and (c.get("market_cap") or 0) > 0], reverse=True),
    }


def exchanges(tickers):
    """24h volume by exchange (all its PEP pairs together), biggest first; stale and anomalous tickers left out."""
    volume = {}
    for t in tickers or []:
        if t.get("is_anomaly") or t.get("is_stale"):
            continue
        name = (t.get("market") or {}).get("name")
        usd = (t.get("converted_volume") or {}).get("usd") or 0
        if name and usd > 0:
            volume[name] = volume.get(name, 0) + usd
    total = sum(volume.values())
    rows = sorted(volume.items(), key=lambda kv: -kv[1])
    return [{"name": n, "volume": round(v, 2), "share": round(v / total * 100, 1)} for n, v in rows[:6]] if total else []


def pep_market(pep, price, previous, tickers):
    """The Market details block. Keeps the last exchange list (and its time) when the tickers request fails."""
    out = {"schema": 1, "updated_at": price["updated_at"], "source": "https://api.coingecko.com/api/v3/coins/markets",
           "price": pep.get("current_price"), "supply": price["supply"], "supply_time": price["supply_time"],
           "high_24h": pep.get("high_24h"), "low_24h": pep.get("low_24h"), "volume_24h": pep.get("total_volume"),
           "rank": pep.get("market_cap_rank"), "ath": pep.get("ath"), "ath_date": pep.get("ath_date"),
           "atl": pep.get("atl"), "atl_date": pep.get("atl_date"),
           "change": {k: pep.get(f"price_change_percentage_{k}_in_currency") for k in CHANGES}}
    if out["change"]["24h"] is None:
        out["change"]["24h"] = pep.get("price_change_percentage_24h")
    rows = exchanges((tickers or {}).get("tickers"))
    if rows:
        out["exchanges"], out["exchanges_time"] = rows, dt.datetime.now(dt.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    elif previous.get("exchanges"):
        out["exchanges"], out["exchanges_time"] = previous["exchanges"], previous.get("exchanges_time")
    return out


def main():
    own = get("ids=" + IDS + "&price_change_percentage=" + ",".join(CHANGES))
    top = get("order=market_cap_desc&per_page=250&page=1")
    if not own or not top or len(top) < 100 or not any(c.get("id") == "pepecoin-network" and (c.get("current_price") or 0) > 0 for c in own):
        print("Keeping the previous quotes and their original timestamps; no complete snapshot fetched.", file=sys.stderr)
        return 0
    top_ids = {c["id"] for c in top}
    rows = {c["id"]: {k: c.get(k) for k in KEEP} for c in top}
    rows.update({c["id"]: {k: c.get(k) for k in KEEP} for c in own})
    for ident, row in rows.items():
        row["top"] = ident in top_ids and ident != "pepecoin-network"
    snapshot = {"schema": 1, "generated_at": dt.datetime.now(dt.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
                "source": "https://api.coingecko.com/api/v3/coins/markets", "markets": list(rows.values())}
    network = json.loads((DOCS / "data/network.json").read_text(encoding="utf-8"))
    price = saved_price(snapshot, network)
    snapshot["pep_supply"] = {"value": price["supply"], "time": price["supply_time"], "source": price["supply_source"]}
    for name, value in (("market-prices.json", snapshot), ("price.json", price)):
        (DOCS / "data" / name).write_text(json.dumps(value, separators=(",", ":")) + "\n", encoding="utf-8")
    print(f"Published one quote snapshot: {len(rows)} assets, PEP measured at {price['updated_at']}.")
    try:   # extra block for the price pages; never fails the quotes
        file = DOCS / "data/pep-market.json"
        try:
            previous = json.loads(file.read_text(encoding="utf-8"))
        except (OSError, ValueError):
            previous = {}
        time.sleep(3)
        pep = next(c for c in own if c.get("id") == "pepecoin-network")
        market = pep_market(pep, price, previous, get_url(TICKERS))
        file.write_text(json.dumps(market, separators=(",", ":")) + "\n", encoding="utf-8")
        print(f"pep-market.json: {len(market.get('exchanges') or [])} exchanges, changes {market['change']}")
    except Exception as exc:  # noqa: BLE001
        print(f"pep-market.json not updated: {exc}", file=sys.stderr)
    return 0


if __name__ == "__main__":
    sys.exit(main())
