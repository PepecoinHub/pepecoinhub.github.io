"""scripts/build_research.py builds every page from the data in the repository, with valid JSON-LD and no gaps."""
import json
import os
import re
import shutil
import sys
import tempfile
import unittest

ROOT = os.path.join(os.path.dirname(__file__), "..")
sys.path.insert(0, os.path.join(ROOT, "scripts"))
import build_research as br  # noqa: E402

PAGES = ["pow-memecoins.html", "security.html", "fair-launch.html", "open-data.html"]


class ResearchPages(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.tmp, cls.docs = tempfile.mkdtemp(), br.DOCS
        os.makedirs(os.path.join(cls.tmp, "data", "snapshots"))
        shutil.copy(os.path.join(cls.docs, "mica.html"), cls.tmp)
        for name in os.listdir(os.path.join(cls.docs, "data")):
            path = os.path.join(cls.docs, "data", name)
            if os.path.isfile(path):
                shutil.copy(path, os.path.join(cls.tmp, "data"))
        for d in range(30, 36):
            day = f"2024-01-{d}" if d < 32 else f"2024-02-0{d - 31}"
            shutil.copy(os.path.join(cls.docs, "data", "snapshots", day + ".json"), os.path.join(cls.tmp, "data", "snapshots"))
        br.DOCS = cls.tmp
        for build in (br.pow_memecoins, br.security, br.fair_launch, br.open_data, br.llms_txt):
            build()

    @classmethod
    def tearDownClass(cls):
        br.DOCS = cls.docs
        shutil.rmtree(cls.tmp)

    def read(self, name):
        with open(os.path.join(self.tmp, name), encoding="utf-8") as fh:
            return fh.read()

    def test_every_page(self):
        for name in PAGES:
            s = self.read(name)
            self.assertIn(f'<link rel="canonical" href="https://pepecoinhub.com/{name}">', s)
            self.assertNotIn("hreflang", s)
            self.assertNotIn("mica.html\">\n<meta", s)
            self.assertNotRegex(s.split("<main", 1)[1], r"\b(None%|nan|NaN)\b|[{}]\w+[{}]")
            blocks = re.findall(r'<script type="application/ld\+json">(.*?)</script>', s, re.S)
            self.assertGreaterEqual(len([json.loads(b) for b in blocks]), 2)

    def test_the_two_pages_show_the_same_pool_share(self):
        pool = json.loads(self.read("data/pow-memecoins.json"))["coins"]["pep"]["pools_7d"]["pools"][0]
        self.assertIn(br.pc(pool["percent"]), self.read("security.html"))
        self.assertIn(f'{pool["name"]}, {br.pc(pool["percent"])}', self.read("pow-memecoins.html"))

    def test_facts_have_sources(self):
        for key, v in br.facts().items():
            if isinstance(v, dict) and "value" in v:
                self.assertTrue(v["source"].startswith("https://"), key)

    def test_half_rounds_up(self):
        self.assertEqual(br.pc(82.5), "83%")


if __name__ == "__main__":
    unittest.main()
