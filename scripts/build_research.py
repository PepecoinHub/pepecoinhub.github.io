#!/usr/bin/env python3
"""Build the research pages from the site's own data files (English only):

    docs/pow-memecoins.html   proof-of-work memecoins compared, the same questions for each coin
    docs/security.html        how secure Pepecoin is: hashrate, pools, risks
    docs/fair-launch.html     what the blockchain shows about the launch
    docs/open-data.html       every data file of the site, and docs/data/pepecoin.json with sourced facts

    python3 scripts/build_research.py && python3 scripts/add_csp.py

Runs every day from snapshot.yml, so the figures stay fresh. Words and fixed facts live here, numbers come from
docs/data/*.json. The header and footer are copied from docs/mica.html. A figure that is missing stops the build of
that page only (the last good version stays online).
"""
import datetime as dt
import html
import json
import os
import re
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
DOCS = os.path.join(HERE, "..", "docs")
SITE = "https://pepecoinhub.com/"
CHECKED = "December 29, 2026"          # when the fixed facts below were last read at their sources
PEP_CORE = "https://github.com/pepecoinppc/pepecoin"
CHAINPARAMS = PEP_CORE + "/blob/master/src/chainparams.cpp"
MICA = "https://pepecoin.com/mica-whitepaper.xhtml"
KRAKEN = "https://assets-cms.kraken.com/files/51n36hrp/facade/30fb25799a3de169095a5cc7d8953596a5e67929.pdf"
ANN = "https://bitcointalk.org/index.php?topic=5483505.0"
BASIN = "https://basintwo.com/"


def load(name):
    with open(os.path.join(DOCS, "data", name), encoding="utf-8") as fh:
        return json.load(fh)


def day(iso, year=True):
    d = dt.date.fromisoformat(iso[:10])
    return f"{d:%b} {d.day}, {d.year}" if year else f"{d:%b} {d.day}"


def usd(v):
    for size, unit in ((1e12, "T"), (1e9, "B"), (1e6, "M"), (1e3, "K")):
        if v >= size:
            n = v / size
            return f"${n:.0f}{unit}" if n >= 100 else f"${n:.1f}{unit}" if n >= 10 else f"${n:.2f}{unit}"
    return f"${v:.0f}"


def ph(ths):
    return f"{ths / 1000:.2f} PH/s"


def pc(x):
    """Whole percent, halves up, the same way the browser and prebake.mjs round."""
    return f"{int(x + 0.5)}%"


NAMES = {"kupool": "KuPool", "litecoinpool": "litecoinpool.org", "MadeInUSA": "“Made in USA”"}


def strip(s):
    return html.unescape(re.sub(r"<[^>]+>", "", s)).strip()


def link(url, text):
    return f'<a href="{html.escape(url)}">{text}</a>'


def table(head, rows, cls="", label="", min_width=0):
    style = f' style="min-width: {min_width}px"' if min_width else ""
    th = "".join(f'<th scope="col"{" class=r" if h.startswith(">") else ""}>{h.lstrip(">")}</th>' for h in head)
    right = [h.startswith(">") for h in head]
    body = ""
    for r in rows:
        hl = ' class="hl"' if r[0] == "*" else ""
        cells = r[1:] if r[0] == "*" else r
        body += f"<tr{hl}><th scope=\"row\">{cells[0]}</th>" + "".join(
            f'<td{" class=r" if right[i + 1] else ""}>{c}</td>' for i, c in enumerate(cells[1:])) + "</tr>\n"
    return (f'<div class="table-scroll {cls}" role="region" aria-label="{label}" tabindex="0"><table{style}>'
            f"<thead><tr>{th}</tr></thead><tbody>\n{body}</tbody></table></div>")


def faq(items):
    return ('<section aria-labelledby="faq"><h2 id="faq">Common questions</h2><div class="faq">'
            + "".join(f"<details><summary>{q}</summary><p>{a}</p></details>" for q, a in items) + "</div></section>")


def sources(groups):
    return ('<section aria-labelledby="sources"><h2 id="sources">Sources</h2><div class="sources">'
            + "".join(f"<div><h3>{t}</h3><ul>" + "".join(f"<li>{link(u, x)}</li>" for x, u in ls) + "</ul></div>" for t, ls in groups)
            + "</div></section>")


def stats(items):
    return '<section aria-label="Key facts"><div class="stats">' + "".join(
        f'<div class="stat"><span class="label">{a}</span><span class="value">{b}</span><span class="sub">{c}</span></div>'
        for a, b, c in items) + "</div></section>"


def page(name, title, desc, crumb, eyebrow, h1, lede, body, questions, date, extra_ld=None):
    with open(os.path.join(DOCS, "mica.html"), encoding="utf-8") as fh:
        t = fh.read()
    head, rest = t.split('<main class="wrap" id="main">', 1)
    foot = rest.split("</main>", 1)[1]
    head = re.sub(r'<link rel="alternate" hreflang=[^>]*>\n', "", head)
    head = re.sub(r'<script type="application/ld\+json">.*?</script>\n?', "", head, flags=re.S)
    head = re.sub(r"<style>.*?</style>\n?", "", head, flags=re.S)
    head = re.sub(r"<title>.*?</title>", f"<title>{html.escape(title)}</title>", head)
    head = re.sub(r'(<meta name="description" content=")[^"]*', lambda m: m[1] + html.escape(desc), head)
    head = re.sub(r'(<meta property="og:title" content=")[^"]*', lambda m: m[1] + html.escape(title), head)
    head = re.sub(r'(<meta property="og:description" content=")[^"]*', lambda m: m[1] + html.escape(desc), head)
    head = head.replace(SITE + "mica.html", SITE + name)
    ld = [{"@context": "https://schema.org", "@type": "BreadcrumbList", "itemListElement": [
              {"@type": "ListItem", "position": 1, "name": "Pepecoin Hub", "item": SITE},
              {"@type": "ListItem", "position": 2, "name": crumb, "item": SITE + name}]},
          {"@context": "https://schema.org", "@type": "Article", "headline": h1, "description": desc,
           "url": SITE + name, "dateModified": date, "inLanguage": "en",
           "author": {"@type": "Organization", "name": "Pepecoin Hub", "url": SITE},
           "publisher": {"@type": "Organization", "name": "Pepecoin Hub", "url": SITE}}]
    if questions:
        ld.append({"@context": "https://schema.org", "@type": "FAQPage", "mainEntity": [
            {"@type": "Question", "name": strip(q), "acceptedAnswer": {"@type": "Answer", "text": strip(a)}} for q, a in questions]})
    ld += extra_ld or []
    tags = "".join(f'<script type="application/ld+json">{json.dumps(x, ensure_ascii=False)}</script>\n' for x in ld)
    head = head.replace("</head>", tags + "</head>", 1)
    foot = re.sub(r'\s*<p class="foot-langs">.*?</p>', "", foot, flags=re.S)
    out = (head + '<main class="wrap" id="main">\n<header class="page-head">\n'
           f'  <p class="eyebrow">{eyebrow}</p>\n  <h1>{h1}</h1>\n  <p class="lede">{lede}</p>\n</header>\n\n'
           + body + "\n</main>" + foot)
    with open(os.path.join(DOCS, name), "w", encoding="utf-8") as fh:
        fh.write(out)
    print("  wrote", name)


# ---------------------------------------------------------------- proof-of-work memecoins
VIABTC = "https://www.viabtc.com/en/blog/"
COINS = [
    dict(id="dogecoin", key="doge", name="Dogecoin", t="DOGE", since="Dec 2013", algo="Scrypt", merged="Sept 2014, block 371,337",
         premine="None", reward="10,000 a block, no cap", release="1.14.9, Nov 2024", commits="83"),
    dict(id="pepecoin-network", key="pep", name="Pepecoin", t="PEP", since="Jan 2024", algo="Scrypt", merged="May 2024, block 42,000",
         premine="None", reward="10,000 a block, no cap", release="1.1.0, Dec 2024", commits="0 (170 on work branches)"),
    dict(id="monacoin", key=None, name="MonaCoin", t="MONA", since="Jan 2014", algo="Lyra2REv2", merged="No",
         premine="None", reward="halves, 105.12M cap", release="0.20.6, Nov 2026", commits="30"),
    dict(id="bellscoin", key=None, name="Bellscoin", t="BELLS", since="Nov 2013, revived Dec 2023", algo="Scrypt", merged="2024, block 144,000",
         premine="None, says the project", reward="2 a block after year one", release="4.0.0 rc2, Dec 2026", commits="4"),
    dict(id="dingocoin", key="dingo", name="Dingocoin", t="DINGO", since="Apr 2021", algo="Scrypt", merged="Yes",
         premine="None, says its whitepaper", reward="10,000 a block, no cap", release="1.16.0.6, Jul 2022", commits="0"),
    dict(id="luckycoin", key="lky", name="Luckycoin", t="LKY", since="May 2013, revived Aug 2024", algo="Scrypt", merged="2024, block 176,000",
         premine="None", reward="halves, 20M cap", release="5.0.1, Dec 2025", commits="0"),
    dict(id="junkcoin", key="jkc", name="Junkcoin", t="JKC", since="May 2013, revived Nov 2024", algo="Scrypt", merged="2024, block 173,000",
         premine="No statement found", reward="halves, 54M cap", release="4.0.3.1, Sept 2026", commits="4"),
    dict(id=None, key="shic", name="Shibacoin", t="SHIC", since="Dec 2024", algo="Scrypt", merged="Block 24,000",
         premine="None", reward="10,000 a block, no cap", release="code moved to a new repository", commits="–"),
]


def pow_memecoins():
    fam, markets = load("pow-memecoins.json"), {c["id"]: c for c in load("market-prices.json")["markets"]}
    summary = load("summary.json")["latest"]
    f = fam["coins"]
    ltc = f["ltc"]["hashrate_ths"]
    pep_cap = markets["pepecoin-network"]["current_price"] * summary["supply"]
    cap = {c["t"]: (pep_cap if c["t"] == "PEP" else markets.get(c["id"], {}).get("market_cap")) for c in COINS}
    order = sorted(COINS, key=lambda c: -(cap[c["t"]] or 0))
    star = lambda c, cells: (["*"] if c["t"] == "PEP" else []) + cells
    label = lambda c: f'{c["name"]} ({c["t"]})'
    rules = table(["Coin", "Running since", "Mining", "Premine", "Reward and supply", "Mined together with Litecoin"],
                  [star(c, [label(c), c["since"], c["algo"], c["premine"], c["reward"], c["merged"]]) for c in order],
                  label="Launch and rules of each coin", min_width=860)
    size = []
    for c in order:
        r = f.get(c["key"]) or {}
        ths = r.get("hashrate_ths")
        pools = (r.get("pools_7d") or {}).get("pools")
        size.append(star(c, [label(c), usd(cap[c["t"]]) if cap[c["t"]] else "not tracked here",
                             f"{ths:,} TH/s" if ths else "not measured", f"{ths / ltc * 100:.0f}%" if ths else "–",
                             f'{NAMES.get(pools[0]["name"], pools[0]["name"])}, {pc(pools[0]["percent"])}' if pools else "not measured"]))
    sizes = table(["Coin", ">Market cap", ">Hashrate", ">Of Litecoin's", "Largest pool's share of blocks, 7 days"], size,
                  label="Size and hashrate of each coin today", min_width=720)
    code = table(["Coin", "Latest release", "Commits to the main branch, 12 months"],
                 [star(c, [label(c), c["release"], c["commits"]]) for c in order], label="Code activity of each coin", min_width=520)
    ranked = [c["t"] for c in order if cap[c["t"]]]
    place = {1: "first", 2: "second", 3: "third"}.get(ranked.index("PEP") + 1, f"number {ranked.index('PEP') + 1}")
    by_hash = sorted((c for c in COINS if f.get(c["key"], {}).get("hashrate_ths")), key=lambda c: -f[c["key"]]["hashrate_ths"])
    tops = {c["t"]: f[c["key"]]["pools_7d"]["pools"][0]["percent"] for c in by_hash if f[c["key"]].get("pools_7d")}
    names = ", ".join(label(c) for c in order[:-1]) + " and " + label(order[-1])
    date = day(fam["checked"])
    qa = [
        ("Which memecoins have their own blockchain?", f"Among mined memecoins: {names}. Most other well-known memecoins, such as PEPE, SHIB, BONK and WIF, are tokens on Ethereum or Solana."),
        ("Which memecoins can be mined?", "All eight on this page. Seven use Scrypt, the algorithm of Litecoin, and need a Scrypt ASIC. MonaCoin uses Lyra2REv2."),
        ("Which memecoins can be mined together with Litecoin?", "Dogecoin, Pepecoin, Bellscoin, Dingocoin, Luckycoin, Junkcoin and Shibacoin. One Scrypt machine does the work once and can earn all of them; which ones it is paid depends on the pool."),
        ("Which memecoins had no premine and no ICO?", "Dogecoin, Pepecoin, MonaCoin, Luckycoin and Shibacoin are documented as launched without a premine. Bellscoin and Dingocoin say the same about themselves. For Junkcoin we found no statement either way."),
        ("What are the proof-of-work alternatives to Dogecoin?", f"By market cap, the next ones are {', '.join(label(c) for c in order[1:4])}. Each is hundreds or thousands of times smaller than Dogecoin, trades on few exchanges and carries much more risk."),
    ]
    body = f"""
<section aria-labelledby="short"><h2 id="short">The short answer</h2>
<div class="prose"><p>{names} each run on a blockchain of their own and are mined with proof of work. Seven of the eight share their miners with Litecoin.</p>
<p class="note">Chosen because they are built on a meme, have their own chain, are mined, and are carried by a large pool or listed among proof-of-work coins by CoinMarketCap. Newer and smaller chains, such as TrumPOW and CraftCoin, are left out for now. The person who makes this site holds PEP, so every coin gets the same questions, including the ones where PEP does badly.</p></div></section>

<section aria-labelledby="rules"><h2 id="rules">Launch and rules</h2>{rules}
<p class="src">Read from each project's code and documents, {CHECKED}. MonaCoin began with Scrypt and changed its algorithm later.</p></section>

<section aria-labelledby="size"><h2 id="size">Size and hashrate</h2>{sizes}
<p class="src">Hashrate and pools: Source: {link(BASIN, "BasinTwo (basintwo.com)")}, own full nodes, {date}, CC BY-NC 4.0. Market caps: CoinGecko, {day(markets['dogecoin']['last_updated'])}; for PEP, price × issued supply. CoinGecko counts MonaCoin's full 105 million cap as issued; CoinMarketCap counts about 66 million, which would make its market cap smaller. BasinTwo has not measured Bellscoin since October 9, 2026.</p></section>

<section aria-labelledby="code"><h2 id="code">Who still works on the code</h2>{code}
<p class="src">Counted from each public repository, {CHECKED}. Commits say that someone is working, not how good the work is.</p></section>

<section aria-labelledby="read"><h2 id="read">What it says about Pepecoin</h2><div class="prose">
<p><strong>In its favour.</strong> PEP is {place} by market cap here. {f["pep"]["hashrate_ths"] / ltc * 100:.0f}% of Litecoin's hashrate also mines PEP. Its largest pool finds {pc(tops["PEP"])} of the blocks{", against " + ", ".join(f"{pc(v)} for {k}" for k, v in sorted(tops.items(), key=lambda kv: -kv[1]) if k != "PEP" and v > tops["PEP"]) if any(v > tops["PEP"] for k, v in tops.items() if k != "PEP") else ""}. It had no premine and no ICO.</p>
<p><strong>Against it.</strong> Dogecoin is about {cap["DOGE"] / cap["PEP"]:,.0f} times bigger. Pepecoin Core has had no new release since December 2024, although work continues on separate branches. PEP is also the youngest coin here after Shibacoin, so it has the shorter record. More on this: <a href="security.html">how secure is Pepecoin, and what are the risks</a>.</p></div></section>

{faq(qa)}
{sources([
    ("Rules and code", [("Dogecoin chainparams.cpp", "https://github.com/dogecoin/dogecoin/blob/master/src/chainparams.cpp"), ("Pepecoin chainparams.cpp", CHAINPARAMS),
        ("Dingocoin chainparams.cpp", "https://github.com/dingocoincrypto/dingocoin/blob/master/src/chainparams.cpp"), ("Luckycoin chainparams.cpp", "https://github.com/LuckycoinFoundation/Luckycoin/blob/master/src/chainparams.cpp"),
        ("Junkcoin Core", "https://github.com/Junkcoin-Foundation/junkcoin-core"), ("Shibacoin chainparams.cpp (archived repository)", "https://github.com/shibacoinppc/shibacoin/blob/master/src/chainparams.cpp"),
        ("Bells Core", "https://github.com/Nintondo/bellscoinV3"), ("Monacoin Core", "https://github.com/monacoinproject/monacoin")]),
    ("Launch and premine", [("CoinDesk: Dogecoin, no premine", "https://www.coindesk.com/price/doge"), ("Pepecoin MiCA whitepaper", MICA), ("Kraken: UK crypto asset statement for PEP", KRAKEN), ("The Block: MonaCoin, no premine", "https://www.theblock.co/price/monacoin"),
        ("Dingocoin whitepaper", "https://c3.coinlore.com/pdf/dingocoin-white-paper.pdf"), ("ViaBTC: Luckycoin, no premine", VIABTC + "what-is-luckycoin-lky-how-to-mine-luckycoin-lky-368"),
        ("CoinEx Academy: Shibacoin, no premine", "https://www.coinex.com/en/academy/detail/2860-shic-explained-a-community-crafted-meme-coin-you-can-actually-mine"), ("Bellscoin.com", "https://bellscoin.com/")]),
    ("Today's figures", [("BasinTwo: hashrate and pools", BASIN), ("BasinTwo study: which pools mine the memecoins", BASIN + "coin/pool-attribution"), ("CoinGecko", "https://www.coingecko.com/"), ("This table as data (JSON)", SITE + "data/pow-memecoins.json")]),
])}"""
    page("pow-memecoins.html", "Memecoins with their own blockchain: proof-of-work memecoins compared",
         "Eight memecoins that run on their own proof-of-work blockchain, compared on the same questions: launch, premine, hashrate, mining pools, supply, code and market cap.",
         "Proof-of-work memecoins", "Compared on the same questions", "Memecoins with their own blockchain",
         "Most memecoins are tokens on Ethereum or Solana. These eight have a blockchain of their own, and people mine them. Here is how they launched, who mines them and how big they are.",
         body, qa, fam["checked"])


# ---------------------------------------------------------------- how secure is Pepecoin
def security():
    h, s, m = load("hashrate.json"), load("summary.json"), load("pep-market.json")
    pools = load("pow-memecoins.json")["coins"]
    w, p7, p30, own = h["windows"]["7"], pools["pep"]["pools_7d"], pools["pep"].get("pools_30d"), h["pools"]["7"]
    for block in (p7, p30 or p7):
        block["pools"] = [{**x, "name": NAMES.get(x["name"], x["name"])} for x in block["pools"]]
    top = p7["pools"]
    doge_top = pools["doge"]["pools_7d"]["pools"][0]
    own_first = next((x["percent"] for x in own["pools"] if x["name"] == top[0]["name"]), 0)
    first, three = top[0], sum(x["percent"] for x in top[:3])
    month = {x["name"]: x["percent"] for x in p30["pools"]} if p30 else {}
    rows = [[x["name"], f'{x["percent"]:.1f}%'] + ([f'{month.get(x["name"], 0):.1f}%'] if p30 else []) for x in top if x["percent"] >= 0.5]
    rest7 = 100 - sum(x["percent"] for x in top if x["percent"] >= 0.5)
    rows.append(["Everyone else", f"{rest7:.1f}%"] + ([f"{100 - sum(month.get(x['name'], 0) for x in top if x['percent'] >= 0.5):.1f}%"] if p30 else []))
    listing = table(["Pool", ">7 days"] + ([">30 days"] if p30 else []), rows, label="Share of Pepecoin blocks by pool", min_width=0)
    t = s["tops"]
    share = lambda n, view="all": s["views"][view]["shares"][t.index(n)]
    ex = m["exchanges"]
    supply = s["latest"]["supply"]
    period = f'{day(w["from"], w["from"][:4] != w["to"][:4])} to {day(w["to"])}'
    risks = table(["Risk", "What the numbers say"], [
        ["Pools could stop mining PEP", "The hashrate comes from Litecoin pools that add PEP for extra income. If they dropped it, most of the hashrate would go with them. It can happen fast: KuPool found 9% of PEP's blocks on December 24, 2026 and almost none from December 26."],
        ["A few pools find most blocks", f'{first["name"]} found {pc(first["percent"])} and the three largest {pc(three)} of the blocks in the last seven days. A pool is many miners who can leave, but it decides which blocks they build.'],
        ["Thin trading", f'About {usd(m["volume_24h"])} changed hands in 24 hours, {ex[0]["share"]:.0f}% of it on {ex[0]["name"]}. A large order moves the price. CoinEx ended PEP trading on September 29, 2026.'],
        ["Large holders", f"The top 10 addresses hold {share(10):.1f}% of all PEP, and the top 100 hold {share(100):.1f}%. Some are exchanges and pools; without the ones we could tag it is {share(10, 'ex'):.1f}% and {share(100, 'ex'):.1f}%."],
        ["Supply keeps growing", f"10,000 PEP a block with no cap, about {5.256e9 / supply * 100:.1f}% more a year at most. The rate falls slowly as the supply grows."],
        ["Few people write the code", "The latest Pepecoin Core release is 1.1.0 from December 2024. Work continues on separate branches: 170 commits in the 12 months to December 29, 2026, 164 of them by one developer."],
        ["Price", f'PEP is {abs(m["change"]["1y"]):.0f}% {"below" if m["change"]["1y"] < 0 else "above"} its price of a year ago and {100 - m["price"] / m["ath"] * 100:.0f}% below its high of {day(m["ath_date"])}.'],
        ["Mix-ups with PEPE and PEPECOIN", 'Three assets share the name. Sending one to the address of another usually loses it. <a href="which-pepecoin.html">How to tell them apart.</a>'],
    ], label="Risks of Pepecoin")
    qa = [
        ("Is Pepecoin safe?", f'The network has strong mining behind it for its size: {ph(w["pep_ths"])}, {pc(w["pep_percent_of_doge"])} of Dogecoin\'s hashrate over the same seven days. As something to buy it is risky: a small market, few exchanges and a price that has fallen a long way. Those are two different questions.'),
        ("Is Pepecoin a scam?", "Its code, its blocks and its supply are public, it had no premine and no ICO, and Kraken lists it with a published risk statement. None of that protects you from losing money on the price. Scams that borrow the name exist, so check the ticker (PEP) and the address (it starts with P)."),
        ("Can Pepecoin be rug pulled?", "Not in the way a token can. There is no contract owner who could mint coins, freeze balances or empty a liquidity pool. New PEP comes only from mining, at a fixed 10,000 a block. Large holders can still sell, and developers can stop working on it."),
        ("Who controls Pepecoin?", "No single party. Nodes check the rules, miners build the blocks, and a small group of developers maintains Pepecoin Core. A change of rules only works if the people who run nodes and pools install it. In practice the few large pools and developers carry the most weight."),
        ("Could someone 51% attack Pepecoin?", f'It would take more than half of its hashrate. The largest pool, {first["name"]}, finds {pc(first["percent"])} of the blocks, so today no pool could do it alone{", but two of the largest together could" if top[0]["percent"] + top[1]["percent"] > 50 else ""}. They earn from the same machines on Litecoin and Dogecoin, so an attack would put that business at risk, but nothing in the code rules it out. For larger sums, wait for more confirmations.'
         if first["percent"] < 50 else f'It would take more than half of its hashrate, and the largest pool, {first["name"]}, found {pc(first["percent"])} of the blocks in the last seven days. That is a real risk. For larger sums, wait for more confirmations.'),
        ("Is Pepecoin decentralized?", f'Partly. Anyone can run a node or mine, and no company issues the coin. Mining is concentrated: three pools find {pc(three)} of the blocks.'),
    ]
    body = stats([
        ("Hashrate", ph(w["pep_ths"]), f"7-day average, {period}"),
        ("Of Dogecoin's", f'{pc(w["pep_percent_of_doge"])}', f'DOGE {ph(w["doge_ths"])}, the same seven days'),
        ("Largest pool", f'{pc(first["percent"])}', f'{first["name"]}, share of blocks, 7 days'),
        ("Three largest pools", f"{pc(three)}", ", ".join(x["name"] for x in top[:3])),
    ]) + f"""
<section aria-labelledby="short"><h2 id="short">The short answer</h2><div class="prose">
<p>Rewriting Pepecoin's history would take a lot of machines: about {pc(w["pep_percent_of_doge"])} of what the same attack on Dogecoin would need. PEP gets that hashrate because Litecoin miners can mine it at the same time, for no extra electricity.</p>
<p>The weak spot is the same fact. The miners are there for Litecoin and Dogecoin, and a handful of pools decide whether PEP stays in the mix.</p></div></section>

<section aria-labelledby="pools"><h2 id="pools">Who finds the blocks</h2>
<p class="note">Every block from {day(p7["from"])} to {day(p7["to"])}, {p7["blocks"]:,} of them, by the name the pool wrote into it. These are blocks found, not the hashrate that pools advertise.</p>
{listing}
<p class="src">Source: {link(BASIN + "coin/pool-attribution", "BasinTwo (basintwo.com)")}, own full nodes, CC BY-NC 4.0. Our own check reads who was paid for every 30th block and gives {first["name"]} {pc(own_first)}, a sample that can be off by about 5 points: <a href="data/hashrate.json">data (JSON)</a>.</p>
<div class="prose"><p>Dogecoin looks much the same: {doge_top["name"]} found {pc(doge_top["percent"])} of its blocks in those days. The pools that dominate one Scrypt coin tend to dominate the others.</p></div></section>

<section aria-labelledby="how"><h2 id="how">How merged mining protects a small coin</h2><div class="prose">
<p>A Scrypt machine that works for Litecoin can offer the same work to Dogecoin and Pepecoin. Each chain checks it and pays its own reward. PEP's own reward could never pay for this much hashrate; Litecoin and Dogecoin already do.</p>
<p>Pepecoin has worked this way since block 42,000 in May 2024. From that block on, every block must be merge-mined. Before that, the young chain had to rely on its own miners, and block times jumped to 8–13 minutes in March and April 2024. <a href="scrypt-family.html">How merged mining works.</a></p></div></section>

<section aria-labelledby="risks"><h2 id="risks">What could go wrong</h2>{risks}
<p class="src">Figures from {day(s["latest"]["date"])}, updated every day. Large holders: <a href="rich-list.html">rich list</a>. Trading: CoinGecko.</p></section>

{faq(qa)}
{sources([
    ("From the blockchain", [("PepecoinService API: PEP blocks", "https://api.pepecoinservice.org/"), ("BlockCypher API: DOGE blocks", "https://www.blockcypher.com/dev/dogecoin/"), ("How the hashrate is calculated (script)", "https://github.com/PepecoinHub/pepecoinhub.github.io/blob/main/scripts/hashrate_compare.py"), ("BasinTwo: PEP blocks by pool", BASIN + "api/pools/pep")]),
    ("Rules and code", [("Pepecoin chainparams.cpp (merged mining from 42,000)", CHAINPARAMS), ("Pepecoin Core releases", PEP_CORE + "/releases"), ("Kraken: UK crypto asset statement for PEP", KRAKEN), ("Pepecoin MiCA whitepaper", MICA)]),
    ("Market", [("CoinGecko: Pepecoin", "https://www.coingecko.com/en/coins/pepecoin-network"), ("MiningPoolStats: PEP pools", "https://miningpoolstats.stream/pepecoin")]),
])}"""
    page("security.html", "How secure is Pepecoin (PEP)? Hashrate, mining pools and risks",
         f'Pepecoin\'s hashrate against Dogecoin\'s over the same days, which pools find its blocks, and what could go wrong. Read from the blockchain and updated every day.',
         "How secure is Pepecoin?", "Hashrate, pools and risks", "How secure is Pepecoin?",
         "Pepecoin shares its miners with Litecoin and Dogecoin. That gives a small coin a lot of hashrate, and it makes the coin depend on a few pools. Both sides are here, in numbers.",
         body, qa, s["latest"]["date"])


# ---------------------------------------------------------------- was it fairly launched
def fair_launch():
    s, first = load("summary.json")["latest"], load("first-blocks.json")
    supply = s["supply"]
    rows, last = [], None
    for d in ("2024-01-30", "2024-01-31", "2024-02-01", "2024-02-02", "2024-02-03", "2024-02-04"):
        with open(os.path.join(DOCS, "data", "snapshots", d + ".json"), encoding="utf-8") as fh:
            snap = json.load(fh)
        total = int(snap["meta"]["supply_sats"])
        bal = [int(r[1]) for r in snap["rows"]]
        last = dict(blocks=snap["meta"]["height"], holders=snap["meta"]["address_count"], pep=total / 1e8, top10=sum(bal[:10]) / total * 100, today=total / 1e8 / supply * 100)
        if d == "2024-01-30":
            one = last
        rows.append([day(d), f'{last["blocks"]:,}', str(last["holders"]), f'{last["pep"] / 1e6:,.0f}M', f'{last["top10"]:.0f}%', f'{last["today"]:.1f}%'])
    days = table(["End of day", ">Blocks so far", ">Addresses", ">PEP mined", ">Top 10 addresses", ">Of today's supply"], rows, label="Pepecoin's first six days", min_width=620)
    b, pool = first["before_announcement"], first["starter_pool"]
    fee = pool["fee_received_pep"]
    qa = [
        ("Did Pepecoin have a premine?", "No. The coins of the genesis block cannot be spent, and every other coin was paid out as a mining reward from block 1 on January 30, 2024."),
        ("Does Pepecoin have insiders?", f'No coins were set aside for a team or investors. The team did run the first mining pool, and its 3% fee came to {fee / 1e6:.0f} million PEP, {fee / supply * 100:.2f}% of today\'s supply. Whether people close to the project also mined or bought early cannot be read from the blockchain. What can be read is the limit: everything mined in the first six days is {last["today"]:.1f}% of today\'s supply.'),
        ("Who created Pepecoin?", "Two members of the Dogecoin community who go by Zordiak and Karzo. Pepecoin LLC, which signed the MiCA whitepaper, states there that it holds no PEP. That is the company's own statement."),
        ("Was the launch announced in advance?", f'We have not found an earlier public date than the Bitcointalk post of January 30, 2024, 11:30:25 UTC. One block was mined 21 minutes before it, as a start of the chain, and {b["blocks"] - 1} more in the last five seconds.'),
    ]
    body = stats([
        ("Premine", "0 PEP", "no ICO, no team allocation"),
        ("Day one", f'{one["blocks"]} blocks', f'{one["holders"]} addresses held PEP that evening'),
        ("First six days", f'{last["today"]:.1f}%', "of all PEP that exists today"),
        ("Starter pool's fee", f"{fee / supply * 100:.2f}%", f"of today's supply, and none of it was ever spent"),
    ]) + f"""
<section aria-labelledby="short"><h2 id="short">The short answer</h2><div class="prose">
<p>Nobody was given PEP. Every coin that can be spent was mined, starting with block 1 on January 30, 2024, and each block paid the same 500,000 PEP.</p>
<p>Being early did pay. A small group mined most of the first day, as with other mined coins. But the first six days make up only {last["today"]:.1f}% of the PEP that exists now, so even one miner who had won every block that week would own no more than that today.</p></div></section>

<section aria-labelledby="hour"><h2 id="hour">The first hour</h2><div class="prose">
<p>Block 1 was mined at 11:09:43 UTC. Then nothing for 20 minutes. Block 2 came at 11:30:20, five seconds before the {link(ANN, "Bitcointalk announcement")}, and from there the chain ran without a break.</p>
<p>All {first["blocks_first_hour"]} blocks of that hour went through one pool, and so did {pool["first_1000_blocks"]} of the first 1,000. It fits PepeGuild, the starter pool the team set up and named in the announcement. The pool split each block among its miners, about 20 of them in the payout we opened, and kept 3%.</p>
<p>If that reading is right, the 3% is the one advantage of the team we could find on the blockchain. It added up to {fee / 1e6:.1f} million PEP by the time the pool closed in May 2024, {fee / supply * 100:.2f}% of today's supply. The coins still sit on <a href="https://pepeblocks.com/address/{pool["fee_address"]}">the address that received them</a>. As of {CHECKED}, not one had been moved.</p></div></section>

<section aria-labelledby="days"><h2 id="days">The first six days</h2>{days}
<p class="src">From a full replay of the blockchain, state at the end of each UTC day. An address is not a person: one miner can use many, and a pool pays many from one. <a href="https://github.com/PepecoinHub/pepecoinhub.github.io/blob/main/VALIDATION.md">How the replay was checked.</a></p></section>

<section aria-labelledby="later"><h2 id="later">Why one address held half of all PEP in 2024</h2><div class="prose">
<p>From March to September 2024 a single address held around half of the supply. It belonged to XeggeX, an exchange that traded PEP and kept its customers' coins there. The exchange went offline in February 2025 and the address was emptied by that summer. Today the largest address, a Kraken wallet by our reading, holds {first["today_top1"]:.1f}%. <a href="rich-list.html">Rich list, day by day.</a></p></div></section>

<section aria-labelledby="unknown"><h2 id="unknown">What can't be known</h2><div class="prose"><ul>
<li>Who owned the first addresses. The blockchain shows addresses, not names.</li>
<li>Whether the people who built Pepecoin mined it in the first days. They could, like anyone else.</li>
<li>Who heard about the launch before the public post.</li>
<li>Who bought cheaply later. Exchange trades are not on the blockchain.</li></ul>
<p>“Fair launch” here means one thing: no coins were set aside, and everyone mined under the same rules. It is not a claim that everyone knew at the same moment.</p></div></section>

{faq(qa)}
{sources([
    ("From the blockchain", [("First 1,000 blocks: times and reward addresses (JSON)", SITE + "data/first-blocks.json"), ("PepeBlocks explorer", "https://pepeblocks.com/"), ("How the history was rebuilt and checked", "https://github.com/PepecoinHub/pepecoinhub.github.io/blob/main/VALIDATION.md")]),
    ("Documents", [("Bitcointalk announcement, January 30, 2024", ANN), ("Bitcointalk, May 18, 2024: PepeGuild shut down", "https://bitcointalk.org/index.php?topic=5483505.20"), ("Pepecoin MiCA whitepaper (no premine, D.9 and G.5)", MICA), ("Kraken: UK crypto asset statement for PEP", KRAKEN), ("ViaBTC: Zordiak and Karzo", "https://viabtc.medium.com/what-is-pepecoin-pep-how-to-mine-pepecoin-pep-e8101c9db460"), ("Pepecoin chainparams.cpp", CHAINPARAMS)]),
])}"""
    page("fair-launch.html", "Was Pepecoin (PEP) fairly launched? What the blockchain shows",
         f'No premine, no ICO, and the first six days of mining are {last["today"]:.1f}% of today\'s supply. The first blocks, the starter pool, the first holders, and what cannot be known.',
         "Was Pepecoin fairly launched?", "Launch, block by block", "Was Pepecoin fairly launched?",
         "Anyone can say “no premine”. The blockchain keeps the record, so this page reads it: the first hour, the first six days, and how much of today's supply they are.",
         body, qa, s["date"])


# ---------------------------------------------------------------- open data
FILES = [
    ("pepecoin.json", "Facts about Pepecoin, each with its source and the date it was checked", "when a fact changes"),
    ("hashrate.json", "PEP and DOGE hashrate over the same days, and each pool's share of PEP blocks", "every hour"),
    ("network.json", "Block height, supply and addresses with a balance, since January 30, 2024", "every day"),
    ("summary.json", "Share of the supply held by the top 10 to top 1,000 addresses, and its changes", "every day"),
    ("shares.csv", "The same shares as a table for a spreadsheet, since January 30, 2024", "every day"),
    ("labels.json", "Addresses we could tag as exchanges and pools", "when a tag changes"),
    ("pep-market.json", "Price, volume and exchanges (CoinGecko)", "every hour"),
    ("pow-memecoins.json", "Hashrate and pools of proof-of-work memecoins (BasinTwo, CC BY-NC 4.0)", "every day"),
    ("first-blocks.json", "Pepecoin's first 1,000 blocks: time and reward address", "never, it is history"),
]


def facts():
    c = "2026-12-29"
    f = lambda value, source, checked=c: {"value": value, "source": source, "checked": checked}
    return {
        "schema": 1, "about": "Facts about Pepecoin (PEP). Made by the community site pepecoinhub.com, not an official publication.",
        "name": f("Pepecoin", MICA), "ticker": f("PEP", MICA),
        "not_to_be_confused_with": [{"name": "Pepe", "ticker": "PEPE", "what": "ERC-20 token on Ethereum, 2023"}, {"name": "PepeCoin", "ticker": "PEPECOIN", "what": "project from 2016, an Ethereum token since 2023"}],
        "type": f("coin on its own layer 1 blockchain", KRAKEN), "consensus": f("proof of work", KRAKEN), "algorithm": f("Scrypt", CHAINPARAMS),
        "code_base": f("fork of Dogecoin Core", PEP_CORE), "first_block_mined": f("2024-01-30T11:09:43Z", "https://pepeblocks.com/"),
        "merged_mining": f("with Litecoin and Dogecoin, required since block 42,000", CHAINPARAMS), "auxpow_start_block": f(42000, CHAINPARAMS),
        "block_time_target_seconds": f(60, CHAINPARAMS), "block_reward_pep": f(10000, CHAINPARAMS), "supply_cap": f(None, MICA),
        "premine": f(False, MICA), "ico": f(False, MICA), "team_allocation": f(False, MICA), "address_prefix": f("P", CHAINPARAMS),
        "official_website": "https://pepecoin.com", "source_code": PEP_CORE, "coingecko_id": "pepecoin-network", "coinmarketcap_slug": "pepecoin-org",
        "live_figures": {n: SITE + "data/" + n for n in ("network.json", "hashrate.json", "summary.json", "pep-market.json")},
    }


def open_data():
    with open(os.path.join(DOCS, "data", "pepecoin.json"), "w", encoding="utf-8") as fh:
        json.dump(facts(), fh, indent=1, ensure_ascii=False)
        fh.write("\n")
    latest = load("summary.json")["latest"]["date"]
    rows = [[f'<a href="data/{n}"><code>{n}</code></a>', what, when] for n, what, when in FILES]
    ld = [{"@context": "https://schema.org", "@type": "Dataset", "name": "Pepecoin open data", "url": SITE + "open-data.html",
           "description": "Daily data about Pepecoin (PEP): supply, holders, hashrate, mining pools and market, read from the blockchain.",
           "creator": {"@type": "Organization", "name": "Pepecoin Hub", "url": SITE}, "isAccessibleForFree": True, "temporalCoverage": "2024-01-30/..",
           "dateModified": latest, "distribution": [{"@type": "DataDownload", "encodingFormat": "text/csv" if n.endswith("csv") else "application/json", "contentUrl": SITE + "data/" + n} for n, _, _ in FILES]}]
    body = f"""
<section aria-labelledby="files"><h2 id="files">The files</h2>{table(["File", "What is in it", "Updated"], rows, label="Data files", min_width=560)}
<p class="src">No key and no sign-up. Please don't fetch a file more often than it changes. If you publish something with it, a link to pepecoinhub.com helps readers check it.</p></section>

<section aria-labelledby="how"><h2 id="how">Where it comes from</h2><div class="prose">
<p>Supply, holders and hashrate are read from the blockchain through public explorers. The history before October 5, 2026 was rebuilt by replaying the whole chain on a full node, then checked against archived rich lists. <a href="https://github.com/PepecoinHub/pepecoinhub.github.io/blob/main/VALIDATION.md">How it was checked.</a></p>
<p>Pool and exchange names are our own tags. An untagged address can still belong to an exchange. The scripts that write these files are <a href="https://github.com/PepecoinHub/pepecoinhub.github.io/tree/main/scripts">public</a>.</p></div></section>

<section aria-labelledby="used"><h2 id="used">Pages built on it</h2><div class="cards">
<a class="card" href="security.html"><h3>How secure is Pepecoin?</h3><p>Hashrate, pools and risks.</p></a>
<a class="card" href="fair-launch.html"><h3>Was Pepecoin fairly launched?</h3><p>The first hour and the first six days.</p></a>
<a class="card" href="pow-memecoins.html"><h3>Memecoins with their own blockchain</h3><p>Eight coins, the same questions.</p></a>
<a class="card" href="network.html"><h3>Network stats</h3><p>Blocks, supply and addresses, day by day.</p></a>
</div></section>"""
    page("open-data.html", "Pepecoin open data: supply, holders, hashrate and pools (JSON, CSV)",
         "Free data files about Pepecoin (PEP), read from the blockchain and updated every day: supply, holders, hashrate, mining pools and market.",
         "Open data", "For developers, analysts and AI agents", "Pepecoin open data",
         "The numbers behind this site, in files you can open yourself.", body, [], latest, ld)


def llms_txt():
    """A plain-text map of the facts for AI assistants. Google ignores such files; it costs nothing to offer one."""
    lines = ["# Pepecoin Hub", "", "> Facts, data and sources about Pepecoin (PEP), a proof-of-work coin on its own blockchain, merge-mined with Litecoin and Dogecoin. "
             "Community site, not an official Pepecoin publication; the author holds PEP. PEP is not PEPE (Ethereum token, 2023) and not PEPECOIN (2016 project, Ethereum token since 2023).", "", "## Facts"]
    for f, t in (("which-pepecoin.html", "Which Pepecoin is which: PEP, PEPE and PEPECOIN"), ("security.html", "How secure is Pepecoin: hashrate, pools, risks"),
                 ("fair-launch.html", "Was Pepecoin fairly launched: the first blocks and what can't be known"), ("pow-memecoins.html", "Memecoins with their own blockchain, compared"),
                 ("compare.html", "Pepecoin and Dogecoin"), ("scrypt-family.html", "How merged mining with Litecoin works"), ("supply.html", "Supply and inflation"),
                 ("network.html", "Network, day by day"), ("rich-list.html", "Rich list"), ("press.html", "Facts for media")):
        lines.append(f"- [{t}]({SITE}{f})")
    lines += ["", "## Data"] + [f"- [{n}]({SITE}data/{n}): {what}" for n, what, _ in FILES]
    with open(os.path.join(DOCS, "llms.txt"), "w", encoding="utf-8") as fh:
        fh.write("\n".join(lines) + "\n")


def main():
    failed = 0
    for build in (pow_memecoins, security, fair_launch, open_data, llms_txt):
        try:
            build()
        except Exception as err:  # keep yesterday's page
            failed += 1
            print(f"  {build.__name__} not built: {type(err).__name__}: {err}", file=sys.stderr)
    return 1 if failed and "--strict" in sys.argv else 0


if __name__ == "__main__":
    sys.exit(main())
