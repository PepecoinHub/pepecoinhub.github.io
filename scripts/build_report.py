#!/usr/bin/env python3
"""PepecoinHub Research: reports whose figures stay as they were on the day.

    python3 scripts/build_report.py            build docs/research/ (the list and every report)
    python3 scripts/build_report.py --files=DIR   write the CSV and JSON to a folder outside the site
    python3 scripts/build_report.py --cards    also draw the 1200 x 630 pictures for social media (needs Chrome)

A new month: add an entry to REPORTS with the commit whose data files hold the right seven days, read the text through
(the asserts stop the build when a sentence no longer fits the numbers), add the page to sitemap.xml and tests/test_reports.py.

The figures are read from that commit, so a report never changes when the live data does, and no copy of BasinTwo's data is
added for download. NOT part of the daily run. A mistake is corrected by hand and listed in the report ("corrections").
"""
import csv
import json
import os
import re
import subprocess
import sys
import tempfile

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import build_research as br  # noqa: E402

# TH/s per whole UTC day, first to last day of the report: BasinTwo's own nodes, basintwo.com/api/series/<coin>, read December 30, 2026.
# The same rows give the block counts of the seven days, which match the pool feed to within two blocks per coin.
DEC_2026 = {
    "ltc": [2235.15, 2212.24, 2029.75, 2048.80, 2414.38, 2132.68, 2076.43], "doge": [2185.22, 2183.35, 2167.39, 2151.73, 2368.44, 2168.19, 2116.97],
    "pep": [1773.38, 1793.78, 1833.93, 1817.65, 1992.16, 1798.15, 1786.43], "dingo": [1833.53, 1789.49, 1790.05, 1851.95, 2004.58, 1804.43, 1789.07],
    "lky": [1440.76, 1465.10, 1432.90, 1396.87, 1546.78, 1382.77, 1459.07], "shic": [725.56, 704.94, 709.26, 890.81, 875.11, 861.10, 866.62],
    "jkc": [675.82, 658.62, 638.92, 739.22, 801.98, 819.46, 824.12],
}
# TrumPOW and CraftCoin, only for the check of F2Pool's notice: blocks with its name and all blocks per UTC day (basintwo.com/api/pools/<coin>)
CLOSED_DEC_2026 = {
    "TrumPOW (TRMP)": ([1331, 1321, 1338, 1324, 1341, 1328, 1300], [1411, 1407, 1409, 1398, 1412, 1409, 1392]),
    "CraftCoin (CRC)": ([1211, 1155, 1194, 1366, 1291, 1256, 1230], [1445, 1391, 1425, 1622, 1513, 1473, 1442]),
}
REPORTS = [
    # files=True puts the CSV and JSON on the site; waiting for BasinTwo's answer about the licence
    dict(slug="scrypt-mining-december-2026", month="December 2026", commit="23a632b9b", daily=DEC_2026, closed=CLOSED_DEC_2026, files=False, corrections=[],
         comment="We asked F2Pool about this on December 30, 2026. It has not answered so far."),
]
CC = "https://creativecommons.org/licenses/by-nc/4.0/"
F2_NOTICE = "https://f2pool.zendesk.com/hc/en-us/articles/59486184161561-Closing-TRMP-SHIC-CRC-and-JKC-mining-pools"
ANT_NOTICE = "https://www.antpool.com/news"
VIA_LKY = "https://support.viabtc.com/hc/en-us/articles/16317652787343-Announcement-on-the-Discontinuation-of-LKY-Pool"
VIA_JKC = "https://support.viabtc.com/hc/en-us/articles/16019244278671-Announcement-on-the-Discontinuation-of-SHIC-and-JKC-Asset-Management"
REPO = "https://github.com/PepecoinHub/pepecoinhub.github.io"
BIG = ["F2Pool", "AntPool", "ViaBTC"]
ORDER = [("ltc", "Litecoin", "LTC"), ("doge", "Dogecoin", "DOGE"), ("pep", "Pepecoin", "PEP"), ("dingo", "Dingocoin", "DINGO"),
         ("lky", "Luckycoin", "LKY"), ("shic", "Shibacoin", "SHIC"), ("jkc", "Junkcoin", "JKC")]


def frozen(commit, name):
    out = subprocess.run(["git", "-C", br.HERE, "show", f"{commit}:docs/data/{name}"], capture_output=True, check=True)
    return json.loads(out.stdout)


def figures(r):
    fam, own = frozen(r["commit"], "pow-memecoins.json"), frozen(r["commit"], "hashrate.json")
    w = own["windows"]["7"]
    spans = {(c["pools_7d"]["from"], c["pools_7d"]["to"]) for c in fam["coins"].values()}
    assert spans == {(w["from"], w["to"])}, f"the seven days differ: {spans}, {w['from']} to {w['to']}"
    for k, c in fam["coins"].items():
        assert len(r["daily"][k]) == 7
        c["ths"], c["ths_low"], c["ths_high"] = sum(r["daily"][k]) / 7, min(r["daily"][k]), max(r["daily"][k])
    return {"frozen": fam["checked"], "from": w["from"], "to": w["to"], "coins": fam["coins"], "hashrate_7d": w, "sample": own["pools"]["7"]}


def share(block, pool):
    return next((x["percent"] for x in block["pools"] if x["name"] == pool), 0)


def cell(block, pool):
    """A pool outside the list of eight is not zero, only smaller than the last one listed."""
    v = share(block, pool)
    return f"{v:.1f}%" if v else "none attributed" if len(block["pools"]) < 8 else f"under {block['pools'][-1]['percent'] + 0.1:.1f}%"


CSS = """<style>
.pools { --p0: #1b7f3b; --p1: #3b82d6; --p2: #d9822b; --p3: #b9b5a8; margin: 0; position: relative; }
@media (prefers-color-scheme: dark) { :root:not([data-theme="light"]) .pools { --p0: #2f9e53; --p1: #4a90e2; --p2: #c98a1b; --p3: #56635a; } }
:root[data-theme="dark"] .pools { --p0: #2f9e53; --p1: #4a90e2; --p2: #c98a1b; --p3: #56635a; }
.pools > input { position: absolute; opacity: 0; pointer-events: none; }
.pools .tabs { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 18px; }
.pools .tabs label { padding: 9px 14px; border: 1px solid var(--rule); border-radius: 999px; background: var(--panel); font-size: 0.88rem; font-weight: 600; cursor: pointer; }
.pools .tabs label:hover { border-color: var(--accent); }
.pools .view { display: none; }
#v0:checked ~ .view0, #v1:checked ~ .view1, #v2:checked ~ .view2 { display: block; }
#v0:checked ~ .tabs [for="v0"], #v1:checked ~ .tabs [for="v1"], #v2:checked ~ .tabs [for="v2"] { background: var(--accent-deep); border-color: var(--accent-deep); color: var(--paper); }
#v0:focus-visible ~ .tabs [for="v0"], #v1:focus-visible ~ .tabs [for="v1"], #v2:focus-visible ~ .tabs [for="v2"] { outline: 2px solid var(--accent); outline-offset: 2px; }
.pools .key { display: flex; flex-wrap: wrap; gap: 6px 18px; list-style: none; padding: 0; margin: 0 0 18px; font-size: 0.9rem; }
.pools .key li { display: flex; align-items: center; gap: 7px; }
.pools .key i { width: 12px; height: 12px; border-radius: 3px; }
.pools .row { display: grid; grid-template-columns: 92px 1fr; gap: 12px; align-items: center; margin-bottom: 14px; font-size: 0.92rem; }
.pools .track { display: flex; gap: 2px; height: 24px; }
.pools .part { position: relative; min-width: 2px; }
.pools .part:last-child { border-radius: 0 4px 4px 0; }
.pools .part b { position: absolute; inset: 0 auto 0 8px; display: flex; align-items: center; font-weight: 600; font-size: 0.82rem; color: #fff; }
.pools .tip { display: none; position: absolute; bottom: calc(100% + 6px); left: 0; z-index: 5; width: max-content; max-width: 210px; padding: 6px 10px; border-radius: 8px; background: var(--ink); color: var(--paper); font-size: 0.82rem; line-height: 1.4; }
.pools .part.end .tip { left: auto; right: 0; }
.pools .part:hover .tip, .pools .part:focus-visible .tip { display: block; }
.pools figcaption { font-size: 0.82rem; color: var(--muted); }
.cite { margin: 0; padding: 16px 18px; background: var(--panel); border: 1px solid var(--rule); border-left: 4px solid var(--accent); border-radius: 10px; font-size: 0.95rem; overflow-wrap: anywhere; user-select: all; }
@media print { .pools .view { display: block; } .pools .tabs { display: none; } }
</style>
"""


def bars(coins, span, unit):
    """One bar per coin. unit "ths": length is the coin's hashrate; "pct": every bar is 100% of the coin's blocks."""
    top, rows = max(c["ths"] for c in coins.values()), ""
    for k, name, _ in ORDER:
        ths, block = coins[k]["ths"], coins[k][span]
        parts = [(p, share(block, p)) for p in BIG]
        parts.append(("Everyone else", 100 - sum(v for _, v in parts)))
        out = ""
        for i, (pool, v) in enumerate(parts):
            if v <= 0.05:
                continue
            est = f"{round(ths * v / 100, -1):,.0f}"
            text = f"{pool}, {name}: {v:.1f}% of blocks" + (f", about {est} TH/s" if unit == "ths" else "")
            inside = (est if unit == "ths" else f"{v:.0f}%") if i == 0 else ""
            out += (f'<span class="part{" end" if i > 1 else ""}" tabindex="0" role="img" aria-label="{text}" style="flex: {v:.1f} 0 0; background: var(--p{i})">'
                    + (f"<b>{inside}</b>" if inside else "") + f'<span class="tip">{text}</span></span>')
        width = ths / top * 100 if unit == "ths" else 100
        rows += f'<div class="row"><span>{name}</span><div class="track" style="width: {width:.1f}%">{out}</div></div>\n'
    return rows


def chart(coins):
    key = "".join(f'<li><i style="background: var(--p{i})"></i>{p}</li>' for i, p in enumerate(BIG + ["Everyone else"]))
    views = [("Share, 7 days", "pools_7d", "pct", "Share of each coin's blocks over the seven days of this report, by the pool's name in the block."),
             ("Share, 30 days", "pools_30d", "pct", "Share of each coin's blocks over the 30 days up to the end of this report."),
             ("Hashrate, estimate", "pools_7d", "ths", "TH/s, with F2Pool's part written in the bar. Our estimate: each pool's share of blocks × the coin's average hashrate, both from the same seven days.")]
    return ('<figure class="pools">' + "".join(f'<input type="radio" name="view" id="v{i}"{" checked" if not i else ""}>' for i in range(3))
            + '<div class="tabs" role="group" aria-label="What the bars show">' + "".join(f'<label for="v{i}">{v[0]}</label>' for i, v in enumerate(views)) + "</div>"
            + f'<ul class="key">{key}</ul>\n' + "".join(f'<div class="view view{i}">{bars(coins, v[1], v[2])}<figcaption>{v[3]}</figcaption></div>' for i, v in enumerate(views)) + "</figure>")


def finish(name, image=None, alt="", css=CSS):
    """br.page() writes for the top folder: point its links one folder up, add the styles and the report's own picture."""
    path = os.path.join(br.DOCS, name)
    with open(path, encoding="utf-8") as fh:
        s = fh.read()
    s = re.sub(r'\b(href|src)="(?!https?:|[#/]|mailto:|data:)(?:\./)?([^"]*)"', r'\1="../\2"', s)
    s = s.replace("</head>", css + "</head>", 1).replace(br.SITE + "research/index.html", br.SITE + "research/")
    if image:
        s = s.replace(br.SITE + "assets/og-image.png", br.SITE + image)
        s = re.sub(r'(<meta property="og:image:alt" content=")[^"]*', lambda m: m[1] + br.html.escape(alt), s)
    with open(path, "w", encoding="utf-8") as fh:
        fh.write(s)


def headline(d):
    f = {k: share(d["coins"][k]["pools_7d"], "F2Pool") for k, _, _ in ORDER}
    return f'F2Pool\'s name was on {f["doge"]:.0f}% of Dogecoin\'s blocks and {f["jkc"]:.0f}% of Junkcoin\'s in the same week'


def report(r):
    d = figures(r)
    c, w, sample = d["coins"], d["hashrate_7d"], d["sample"]
    f7 = {k: share(c[k]["pools_7d"], "F2Pool") for k, _, _ in ORDER}
    f30 = {k: share(c[k]["pools_30d"], "F2Pool") for k, _, _ in ORDER}
    est = {k: c[k]["ths"] * f7[k] / 100 for k, _, _ in ORDER}
    three = {k: sum(x["percent"] for x in c[k]["pools_7d"]["pools"][:3]) for k, _, _ in ORDER}
    lo, hi = (int(round(v, -1)) for v in (min(est.values()), max(est.values())))
    period = f'{br.day(d["from"], False)} to {br.day(d["to"])}'
    two = {k: share(c[k]["pools_7d"], "AntPool") + share(c[k]["pools_7d"], "ViaBTC") for k, _, _ in ORDER}
    ratio = c["pep"]["ths"] / c["doge"]["ths"] * 100
    assert all(100 - sum(x["percent"] for x in c[k]["pools_7d"]["pools"]) < 0.3 for k in ("shic", "jkc")), "almost every block there has a name"
    named = sum(x["blocks"] for x in sample["pools"])
    title, name = f'Scrypt Mining Concentration Report, {r["month"]}', f'research/{r["slug"]}.html'
    url = br.SITE + name
    basin = br.link(br.BASIN, "BasinTwo")

    # sentences below that depend on the numbers
    assert all(f7[k] > f30[k] for k in f7), "F2Pool's share rose on every coin"
    assert not any(share(c[k]["pools_7d"], p) for k in ("shic", "jkc") for p in ("AntPool", "ViaBTC")), "they found none there"
    assert [k for k in f7 if f7[k] > 50] == ["lky", "shic", "jkc"], "the coins above half"
    assert min(f7, key=f7.get) == "pep" and three["pep"] > max(three["ltc"], three["doge"]), "Pepecoin's place"
    assert all(c[k]["pools_7d"]["pools"][0]["name"] == "F2Pool" for k in f7), "F2Pool is first everywhere"

    shares = br.table(["Coin", ">Blocks", ">F2Pool", ">AntPool", ">ViaBTC", ">Three largest", ">F2Pool, 30 days"],
                      [[f"{n} ({t})", f'{c[k]["pools_7d"]["blocks"]:,}'] + [cell(c[k]["pools_7d"], p) for p in BIG] + [f"{three[k]:.1f}%", f"{f30[k]:.1f}%"]
                       for k, n, t in ORDER], label="Share of blocks by pool", min_width=720)
    hashrate = br.table(["Coin", ">Average", ">Lowest day", ">Highest day", ">Of Litecoin's", ">F2Pool's part, our estimate"],
                        [[f"{n} ({t})", f'{c[k]["ths"]:,.0f} TH/s', f'{c[k]["ths_low"]:,.0f}', f'{c[k]["ths_high"]:,.0f}', f'{c[k]["ths"] / c["ltc"]["ths"] * 100:.0f}%', f"about {round(est[k], -1):,.0f} TH/s"]
                         for k, n, t in ORDER], label="Hashrate of each coin over the seven days", min_width=680)
    closed = [(f"{n} ({t})", c[k]["pools_7d"]["blocks"], f"{f7[k]:.1f}%", f7[k]) for k, n, t in ORDER if k in ("jkc", "shic")]
    closed += [(n, sum(b), f"{sum(a) / sum(b) * 100:.1f}%", sum(a) / sum(b) * 100) for n, (a, b) in r["closed"].items()]
    closed.sort(key=lambda x: -x[3])
    notice = br.table(["Coin", ">All blocks", ">With F2Pool's name"], [[n, f"{b:,}", p] for n, b, p, _ in closed], label="Coins in F2Pool's notice")
    fixes = "".join(f"<li>{x}</li>" for x in r["corrections"])
    downloads = f'<p>Files: <a href="data/research/{r["slug"]}.csv">CSV</a>, <a href="data/research/{r["slug"]}.json">JSON</a>.</p>' if r["files"] else ""
    body = br.stats([
        ("F2Pool on Dogecoin", f'{f7["doge"]:.1f}%', "of the blocks in seven days"),
        ("F2Pool on Junkcoin", f'{f7["jkc"]:.1f}%', "of the blocks in the same days"),
        ("AntPool + ViaBTC", f'{two["doge"]:.0f}% and {two["pep"]:.0f}%', "of Dogecoin's and Pepecoin's blocks; none attributed on Junkcoin"),
        ("Three largest pools", f"{min(three.values()):.0f}–{max(three.values()):.0f}%", "of the blocks, depending on the coin"),
    ]) + f"""
<section aria-labelledby="findings"><h2 id="findings">Key findings</h2><div class="prose">
<p><strong>F2Pool was first on all seven coins.</strong> From {period}, its name was on {f7["ltc"]:.1f}% of Litecoin's blocks, {f7["doge"]:.1f}% of Dogecoin's, {f7["pep"]:.1f}% of Pepecoin's and {f7["jkc"]:.1f}% of Junkcoin's.</p>
<p><strong>The other two big pools are missing on the smallest coins.</strong> AntPool and ViaBTC together found {two["doge"]:.1f}% of Dogecoin's blocks and {two["pep"]:.1f}% of Pepecoin's. On Junkcoin and Shibacoin, no blocks were attributed to either pool.</p>
<p><strong>F2Pool said in June that it was closing its pools for four small coins.</strong> In December its name was still on {closed[-1][3]:.0f}% to {closed[0][3]:.0f}% of their blocks, Junkcoin and Shibacoin among them. <a href="#question">What we know and don't know.</a></p></div></section>

<section aria-labelledby="chart"><h2 id="chart">Same pool, different company</h2>
{chart(c)}</section>

<section aria-labelledby="shares"><h2 id="shares">Who found the blocks</h2>{shares}
<p class="src">{period}, whole UTC days. The 30 days run from {br.day(c["ltc"]["pools_30d"]["from"])} and include these seven. Source: {br.link(br.BASIN, "BasinTwo (basintwo.com)")}, own full nodes, CC BY-NC 4.0. “None attributed” means that no block carried that pool's name. On Junkcoin and Shibacoin, under 0.3% of the blocks had no name we know.</p>
<div class="prose"><p>F2Pool's share was higher in these seven days than over 30 days on every one of the coins. On Litecoin, KuPool went the other way: {share(c["ltc"]["pools_30d"], "kupool"):.1f}% over 30 days, {share(c["ltc"]["pools_7d"], "kupool"):.1f}% in the last seven.</p></div></section>

<section aria-labelledby="question"><h2 id="question">Why the small coins look different</h2><div class="prose">
<p><strong>What the pools announced.</strong> In 2026 the big pools shortened their lists of extra coins:</p>
<ul>
<li>ViaBTC ended Luckycoin mining on {br.link(VIA_LKY, "June 8")}. It had stopped holding and paying out Shibacoin and Junkcoin on {br.link(VIA_JKC, "May 19")}.</li>
<li>F2Pool wrote on June 29 that it planned to end its TrumPOW, Shibacoin, CraftCoin and Junkcoin pools on {br.link(F2_NOTICE, "July 3")}. Litecoin miners didn't have to change anything.</li>
<li>AntPool said it would end mining of the same four coins on {br.link(ANT_NOTICE, "July 10")}.</li>
</ul>
<p><strong>What the blocks show.</strong> For AntPool and ViaBTC, the blocks fit the notices. F2Pool's name was still on most blocks of all four coins almost six months after its date:</p></div>
{notice}
<p class="src">{period}, whole UTC days. Source: {br.link(br.BASIN, "BasinTwo (basintwo.com)")}, own full nodes, CC BY-NC 4.0.</p><div class="prose">
<p><strong>What we don't know.</strong> The name in a block tells which pool built the Litecoin work behind it. It doesn't tell who received the coins, or why the blocks continue. A pool can close a service for its customers and still include a coin in its own work, so the notice and the blocks can both be right.</p>
<p><strong>F2Pool's answer.</strong> {r["comment"]}</p></div></section>

<section aria-labelledby="hash"><h2 id="hash">Hashrate in the same seven days</h2>{hashrate}
<p class="src">Average of the daily figures from {period}. Source: {br.link(br.BASIN, "BasinTwo (basintwo.com)")}, CC BY-NC 4.0. The last column is our own calculation.</p>
<div class="prose"><p>By our estimate, F2Pool's part is between {lo} and {hi} TH/s on every one of the seven chains. That suggests the gap between {f7["doge"]:.0f}% and {f7["jkc"]:.0f}% comes mostly from who else is mining, not from F2Pool sending more machines to the small coins. It is an estimate from shares and averages, not a measurement of the pool.</p>
<p>The rows can't be added up. With merged mining, one Scrypt machine offers the same work to several chains at once. <a href="scrypt-family.html">How merged mining works.</a></p></div></section>

<section aria-labelledby="pep"><h2 id="pep">Pepecoin in this picture</h2><div class="prose">
<p><strong>In its favour.</strong> F2Pool's share was the smallest of the seven on Pepecoin, though only just: Dogecoin and Litecoin are less than a point away. Over the seven days Pepecoin averaged {c["pep"]["ths"]:,.0f} TH/s, {ratio:.0f}% of Dogecoin's {c["doge"]["ths"]:,.0f}. Our own sampling of the same days gave {w["pep_percent_of_doge"]:.0f}%.</p>
<p><strong>Against it.</strong> Its three largest pools found {three["pep"]:.0f}% of the blocks, more than on Dogecoin or Litecoin. And its hashrate is an extra for miners who are there for those two. If the big pools dropped PEP, most of it would leave.</p></div></section>

<section aria-labelledby="means"><h2 id="means">What it means, and what it doesn't</h2><div class="prose">
<p><strong>Blocks found are not control.</strong> On Luckycoin, Shibacoin and Junkcoin, F2Pool's name was on more than half of the blocks. That is what happened in one week. It doesn't prove lasting control of the hashrate. If one pool did keep such a share, it could delay transactions or rewrite recent blocks. Nothing in this data says that it did.</p>
<p><strong>A pool is not one miner.</strong> It is many miners who can leave. While they stay, the pool decides which blocks they build.</p>
<p><strong>A similar hashrate is not the same security.</strong> A small coin gets it through merged mining, and it lasts as long as the pools include that coin.</p></div></section>

<section aria-labelledby="method"><h2 id="method">Method and limits</h2><div class="prose">
<p><strong>Pools.</strong> BasinTwo runs a full node for each chain and reads the name each pool writes into the blocks it finds. A pool chooses that text itself. We took the shares as published.</p>
<p><strong>Our check.</strong> For Pepecoin we also looked at who was paid for every 30th block. That gave F2Pool {share(sample, "F2Pool"):.1f}% in {sample["blocks_read"]} blocks, against {f7["pep"]:.1f}% in all {c["pep"]["pools_7d"]["blocks"]:,}. A sample of that size can be off by about 5 points, so the two agree. We could name the pool behind {named} of the {sample["blocks_read"]}. The check is not fully independent: BasinTwo gave us seven of the pool addresses, and we compared each with the text in the blocks.</p>
<p><strong>Whose numbers.</strong> Block counts, pool shares and daily hashrate are BasinTwo's. We rounded them, averaged the seven days, added up the three largest pools and AntPool with ViaBTC, and estimated F2Pool's hashrate. The Pepecoin sample is ours.</p>
<p><strong>What a name can't show.</strong> A pool can mine without leaving its name, and a name doesn't say who was paid.</p>
<p><strong>Seven coins, not all.</strong> Bellscoin is missing because BasinTwo has no current figures for it. TrumPOW and CraftCoin appear only in the check of F2Pool's notice. Other small Scrypt coins are not covered.</p>
<p><strong>Who made this.</strong> PepecoinHub is a community site, and the person who runs it holds PEP. Nobody paid for this report.</p></div></section>

<section aria-labelledby="use"><h2 id="use">Quote this report</h2>
<p class="cite">PepecoinHub Research, {title}, {period}. Pool and hashrate data: BasinTwo (basintwo.com), CC BY-NC 4.0, with our own calculations. {url}</p>
<div class="prose">
<p>The figures here are frozen: they stay as they were on {br.day(d["frozen"])}. For today's numbers see <a href="pow-memecoins.html">the live comparison</a>.</p>
<p>BasinTwo's data is under {br.link(CC, "CC BY-NC 4.0")}: free for non-commercial use with credit. What we did with it is described under “Whose numbers”. To reuse the data itself in anything commercial, ask {basin}. Our own Pepecoin sample is <a href="{REPO}/blob/{r["commit"]}/docs/data/hashrate.json">on GitHub</a>.</p>{downloads}
<p><strong>Corrections:</strong> {"none so far." if not fixes else ""} <a href="{REPO}/issues/new?template=correction.yml">Report a mistake.</a></p>{f"<ul>{fixes}</ul>" if fixes else ""}</div></section>"""
    ld = [{"@context": "https://schema.org", "@type": "Report", "name": title, "headline": headline(d), "url": url, "temporalCoverage": f'{d["from"]}/{d["to"]}',
           "author": {"@type": "Organization", "name": "Pepecoin Hub", "url": br.SITE}, "isBasedOn": br.BASIN, "inLanguage": "en",
           "isPartOf": {"@type": "CollectionPage", "name": "PepecoinHub Research", "url": br.SITE + "research/"},
           "about": [n for _, n, _ in ORDER]}]
    br.page(name, f"{title}: who mines Litecoin, Dogecoin and the small coins",
            f'{headline(d)}. Mining pool shares on seven Scrypt blockchains, {period}.',
            title, f"PepecoinHub Research · {period}", headline(d),
            "Seven coins share the same kind of miners. We compared whose name was on their blocks over the same seven days, and why the small ones look so different.",
            body, [], d["frozen"], ld)
    finish(name, f'assets/research/{r["slug"]}.png', f"{headline(d)}. Share of blocks found by F2Pool on seven Scrypt coins, {period}.")
    return d


def index(done):
    cards = "".join(f'<a class="card" href="research/{r["slug"]}.html"><h3>Scrypt Mining Concentration Report, {r["month"]}</h3><p>{headline(d)}. {br.day(d["from"], False)} to {br.day(d["to"])}.</p></a>' for r, d in done)
    body = f"""
<section aria-labelledby="reports"><h2 id="reports">Reports</h2>
<p class="note">Their figures are frozen on the day, so a quote can still be checked months later.</p><div class="cards">{cards}</div></section>

<section aria-labelledby="live"><h2 id="live">Updated every day</h2><div class="cards">
<a class="card" href="pow-memecoins.html"><h3>Memecoins with their own blockchain</h3><p>Eight mined memecoins, the same questions for each.</p></a>
<a class="card" href="security.html"><h3>How secure is Pepecoin?</h3><p>Hashrate, pools and risks.</p></a>
<a class="card" href="network.html"><h3>Network stats</h3><p>Blocks, supply and addresses, day by day.</p></a>
<a class="card" href="fair-launch.html"><h3>Was Pepecoin fairly launched?</h3><p>The first hour and the first six days, read from the blockchain.</p></a>
</div></section>

<section aria-labelledby="method"><h2 id="method">How we work</h2><div class="prose">
<p><strong>Sources.</strong> Every number has a source and a date. Where we can, we check it a second way and write down how far apart the results are.</p>
<p><strong>Observed or estimated.</strong> What was read from blocks and what we calculated are kept apart, and estimates are called estimates.</p>
<p><strong>The same questions for every coin.</strong> Pepecoin included, also where it does badly.</p>
<p><strong>What we can't measure, we say so.</strong></p></div></section>

<section aria-labelledby="interest"><h2 id="interest">Conflict of interest</h2><div class="prose">
<p>PepecoinHub is a community site about Pepecoin, and the person who runs it holds PEP. No pool, coin project or exchange paid for these reports. If we ask one of them for a comment before publication, the report says so. Some data comes from BasinTwo, which is credited on each page and doesn't decide what we write.</p></div></section>

<section aria-labelledby="corrections"><h2 id="corrections">Corrections</h2><div class="prose">
<p>The figures in a report are frozen, so a quote can be checked later. If one is wrong, we correct it and list it in the report with the date, the old figure and the new one. We don't change published numbers quietly.</p>
<p>Found a mistake? <a href="{REPO}/issues/new?template=correction.yml">Tell us</a>, with a source if you have one.</p></div></section>"""
    name = "research/index.html"
    br.page(name, "PepecoinHub Research: reports on Scrypt mining and Pepecoin",
            "Reports and live data on Scrypt mining, merged mining and Pepecoin, with sources, methods and frozen figures you can quote.",
            "Research", "Data, sources, methods", "PepecoinHub Research", "Reports and data on Scrypt mining and Pepecoin, for anyone who wants to check the numbers.",
            body, [], done[0][1]["frozen"])
    finish(name, css="<style>\n.cards a.card { display: block; padding: 20px 22px; }\n.cards a.card::before, .cards a.card::after { display: none !important; }\n.cards a.card h3 { margin-bottom: 6px; }\n</style>\n")


def card(r, d):
    """The picture for links on X, Discord and Reddit, drawn with the site's logo and colours. REPORT_FONTS: folder with ubuntu woff2 files."""
    f = [(n, share(d["coins"][k]["pools_7d"], "F2Pool"), k == "pep") for k, n, _ in ORDER]
    rows = "".join(f'<div class="r"><span>{n}</span><div><i style="width:{v:.1f}%"></i></div><b>{v:.0f}%</b></div>' for n, v, _ in f)
    fonts = os.environ.get("REPORT_FONTS", "")
    faces = "".join(f'@font-face{{font-family:U;font-weight:{w};src:url("file://{fonts}/ubuntu-latin-{w}-normal.woff2")}}' for w in (400, 500, 700)) if fonts else ""
    logo = "file://" + os.path.abspath(os.path.join(br.DOCS, "assets", "brand", "pepecoin-lockup-light.svg"))
    page_html = f"""<!DOCTYPE html><meta charset="utf-8"><style>{faces}
*{{box-sizing:border-box;margin:0}} body{{width:1200px;height:630px;padding:46px 56px;background:#f6f1e7;color:#23261f;font-family:U,Ubuntu,sans-serif;display:grid;grid-template-columns:500px 1fr;column-gap:52px;grid-template-rows:auto 1fr auto}}
.top{{grid-column:1/-1;display:flex;align-items:center;gap:14px;font-size:24px;font-weight:500}} .top img{{height:52px}} .top span{{background:#F6BB60;border-radius:10px;padding:5px 14px;font-weight:700}}
h1{{font-size:50px;line-height:1.12;letter-spacing:-.02em;align-self:center}} .c{{align-self:center}} .c p{{font-size:20px;white-space:nowrap;color:#5d6357;margin-bottom:18px}}
.r{{display:grid;grid-template-columns:132px 1fr 66px;align-items:center;gap:14px;font-size:25px;margin-bottom:13px}} .r div{{height:28px;background:#ebe5d8;border-radius:0 5px 5px 0}} .r i{{display:block;height:100%;background:#1b7f3b;border-radius:0 5px 5px 0}} .r b{{text-align:right}}
.f{{grid-column:1/-1;font-size:21px;color:#5d6357;display:flex;justify-content:space-between}}</style>
<div class="top"><img src="{logo}"><span>Hub Research</span></div><h1>{headline(d)}</h1>
<div class="c"><p>Share of blocks with F2Pool's name, {br.day(d["from"], False)} to {br.day(d["to"])}</p>{rows}</div>
<div class="f"><span>pepecoinhub.com/research</span><span>Data: BasinTwo (basintwo.com), CC BY-NC 4.0</span></div>"""
    out = os.path.abspath(os.path.join(br.DOCS, "assets", "research", r["slug"] + ".png"))
    os.makedirs(os.path.dirname(out), exist_ok=True)
    with tempfile.NamedTemporaryFile("w", suffix=".html", encoding="utf-8", delete=False) as fh:
        fh.write(page_html)
    subprocess.run([os.environ.get("CHROME", "google-chrome"), "--headless", "--no-sandbox", "--hide-scrollbars", "--allow-file-access-from-files",
                    "--window-size=1200,630", f"--screenshot={out}", "file://" + fh.name], check=True, capture_output=True)
    os.unlink(fh.name)
    print("  drew", out)


def files(r, d, folder):
    """The table behind the report. network_blocks counts all blocks of the coin, not the pool's. Columns that start with our_ are our own."""
    rows = []
    for k, name, ticker in ORDER:
        for span in ("pools_7d", "pools_30d"):
            b, week = d["coins"][k][span], span == "pools_7d"
            for x in b["pools"]:
                rows.append({"coin": name, "ticker": ticker, "from": b["from"], "to": b["to"], "network_blocks": b["blocks"], "pool": x["name"], "percent_of_blocks": x["percent"],
                             "hashrate_ths_average": round(d["coins"][k]["ths"], 1) if week else "", "hashrate_from": b["from"] if week else "", "hashrate_to": b["to"] if week else "",
                             "our_estimate_pool_ths": round(d["coins"][k]["ths"] * x["percent"] / 100) if week else "",
                             "source": "BasinTwo (basintwo.com); our_ columns: PepecoinHub", "license": CC})
    os.makedirs(folder, exist_ok=True)
    base = os.path.join(folder, r["slug"])
    with open(base + ".csv", "w", encoding="utf-8", newline="") as fh:
        wr = csv.DictWriter(fh, rows[0], lineterminator="\n")
        wr.writeheader()
        wr.writerows(rows)
    with open(base + ".json", "w", encoding="utf-8") as fh:
        json.dump({"report": r["slug"], "read": d["frozen"], "source": "BasinTwo (basintwo.com)", "license": CC, "daily_hashrate_ths": r["daily"], "rows": rows}, fh, indent=1)
        fh.write("\n")
    print("  wrote", base + ".csv and .json")


def main():
    os.makedirs(os.path.join(br.DOCS, "research"), exist_ok=True)
    done = [(r, report(r)) for r in REPORTS]
    index(done)
    out = next((a.split("=", 1)[1] for a in sys.argv if a.startswith("--files=")), None)
    for r, d in done:
        if r["files"] or out:
            files(r, d, out or os.path.join(br.DOCS, "data", "research"))
    if "--cards" in sys.argv:
        for r, d in done:
            card(r, d)


if __name__ == "__main__":
    main()
