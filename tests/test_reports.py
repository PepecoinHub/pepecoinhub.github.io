"""A published report keeps its figures. If a number has to change, list it under "corrections" in build_report.py first."""
import hashlib
import json
import os
import re
import sys
import unittest

ROOT = os.path.join(os.path.dirname(__file__), "..")
sys.path.insert(0, os.path.join(ROOT, "scripts"))
import build_report  # noqa: E402

FIGURES = {"scrypt-mining-december-2026": "4be2c97e3941e83468e908f8dafda26418d3c81f95ddaa4b08a8fdfa95e51240"}
FOLDER = os.path.join(ROOT, "docs", "research")


def read(slug):
    with open(os.path.join(FOLDER, slug + ".html"), encoding="utf-8") as fh:
        return fh.read()


class Reports(unittest.TestCase):
    def test_figures_are_frozen(self):
        self.assertEqual(sorted(r["slug"] for r in build_report.REPORTS), sorted(FIGURES))
        for slug, digest in FIGURES.items():
            cells = [re.sub("<[^>]+>", "", c) for c in re.findall(r"<td[^>]*>(.*?)</td>", read(slug))]
            self.assertEqual(hashlib.sha256("|".join(cells).encode()).hexdigest(), digest, slug)

    def test_page(self):
        for slug in [*FIGURES, "index"]:
            s = read(slug)
            self.assertNotRegex(s.split("<main", 1)[1], r"\b(None%|nan|NaN)\b")
            self.assertNotRegex(s, r'(href|src)="(?!https?:|[#/]|\.\./|mailto:|data:)')
            for block in re.findall(r'<script type="application/ld\+json">(.*?)</script>', s, re.S):
                json.loads(block)

    def test_credit_and_picture(self):
        for slug in FIGURES:
            s = read(slug)
            self.assertIn("BasinTwo (basintwo.com), CC BY-NC 4.0", s)
            self.assertIn(f"https://pepecoinhub.com/assets/research/{slug}.png", s)
            self.assertTrue(os.path.exists(os.path.join(ROOT, "docs", "assets", "research", slug + ".png")))


if __name__ == "__main__":
    unittest.main()
