"""scripts/hashrate_compare.py: same days for both chains, the right hashrate, no block read twice."""
import os
import sys
import unittest

sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "scripts"))
import hashrate_compare as hc  # noqa: E402

NOW = 1798500000          # 2026-12-28 23:20 UTC
TIP = 2_000_000


def fake(difficulty, spacing, seen, fail_after=None, miner=None):
    def block(h):
        if fail_after is not None and len(seen) >= fail_after:
            raise OSError("429")
        seen.append(h)
        return NOW - (TIP - h) * spacing, difficulty, miner
    return (lambda: TIP), block


def empty():
    return {k: {"newest": None, "oldest": None, "full": False, "days": {}} for k in hc.CHAINS}


class HashrateCompare(unittest.TestCase):
    def test_difficulty_from_bits(self):
        self.assertAlmostEqual(hc.bits_to_difficulty(0x1D00FFFF), 1)
        # Pepecoin block 1,354,000 as the explorer shows it
        self.assertAlmostEqual(hc.bits_to_difficulty(0x1978F050), 35513041.10900044, places=3)

    def test_same_days_and_real_pace(self):
        chains, seen = empty(), {"pep": [], "doge": []}
        read = {"pep": fake(30e6, 60, seen["pep"], miner="Ppool"), "doge": fake(40e6, 75, seen["doge"])}
        for k in chains:
            hc.collect(k, chains[k], 10 ** 6, read, NOW, pause=False)
            self.assertEqual(len(seen[k]) - 1, sum(d["n"] for d in chains[k]["days"].values()))   # the last one was past the horizon
            self.assertEqual(len(seen[k]), len(set(seen[k])))
        out, series = hc.windows(chains)
        self.assertEqual(set(out), {"7", "30", "90"})
        for w in out.values():
            self.assertAlmostEqual(w["pep_ths"], 30e6 * 2 ** 32 / 60 / 1e12, delta=1)
            self.assertAlmostEqual(w["doge_ths"], 40e6 * 2 ** 32 / 75 / 1e12, delta=1)
        self.assertEqual(out["7"]["to"], "2026-12-27")     # today is not over yet
        self.assertEqual(series[-1][0], "2026-12-27")

    def test_an_outage_keeps_what_was_read_and_goes_on(self):
        chains, seen = empty(), []
        self.assertEqual(hc.collect("doge", chains["doge"], 500, {"doge": fake(1e6, 60, seen, fail_after=25)}, NOW, pause=False), 25)
        first = list(seen)
        more = []
        hc.collect("doge", chains["doge"], 50, {"doge": fake(1e6, 60, more)}, NOW, pause=False)
        self.assertFalse(set(first) & set(more))

    def test_no_window_without_all_its_days(self):
        chains = empty()
        read = {"pep": fake(1e6, 60, []), "doge": fake(1e6, 60, [])}
        hc.collect("pep", chains["pep"], 10 ** 6, read, NOW, pause=False)
        hc.collect("doge", chains["doge"], 12 * 10, read, NOW, pause=False)     # about nine whole days
        self.assertEqual(set(hc.windows(chains)[0]), {"7"})

    def test_pool_shares(self):
        chains = empty()
        hc.collect("pep", chains["pep"], 10 ** 6, {"pep": fake(1e6, 60, [], miner="Ppool")}, NOW, pause=False)
        p = hc.pool_shares(chains["pep"], {"_readme": "x", "Ppool": {"name": "SomePool", "type": "pool"}}, 30)
        self.assertEqual(p["pools"][0]["name"], "SomePool")
        self.assertEqual(p["pools"][0]["percent"], 100.0)
        self.assertEqual(p["unlabelled_percent"], 0.0)
        self.assertEqual(hc.pool_shares(chains["pep"], {}, 7)["unlabelled_percent"], 100.0)


if __name__ == "__main__":
    unittest.main()
