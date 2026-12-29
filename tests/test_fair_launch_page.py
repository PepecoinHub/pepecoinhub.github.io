"""scripts/build_research.py builds the launch page from the data in the repository."""
import json
import os
import re
import sys
import unittest

ROOT = os.path.join(os.path.dirname(__file__), "..")
sys.path.insert(0, os.path.join(ROOT, "scripts"))
import build_research as br  # noqa: E402


class FairLaunchPage(unittest.TestCase):
    def test_page(self):
        path = os.path.join(br.DOCS, "fair-launch.html")
        with open(path, encoding="utf-8") as fh:
            before = fh.read()
        try:
            br.fair_launch()
            with open(path, encoding="utf-8") as fh:
                s = fh.read()
        finally:
            with open(path, "w", encoding="utf-8") as fh:
                fh.write(before)
        self.assertIn('<link rel="canonical" href="https://pepecoinhub.com/fair-launch.html">', s)
        self.assertNotIn("hreflang", s)
        blocks = re.findall(r'<script type="application/ld\+json">(.*?)</script>', s, re.S)
        self.assertEqual(len([json.loads(b) for b in blocks]), 3)
        first = json.load(open(os.path.join(br.DOCS, "data", "first-blocks.json"), encoding="utf-8"))
        self.assertEqual([b[0] for b in first["blocks"]], list(range(1, 1001)))
        self.assertIn(f'{first["first_pool"]["first_1000_blocks"]} of the first 1,000 blocks', s)


if __name__ == "__main__":
    unittest.main()
