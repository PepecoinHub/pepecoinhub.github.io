import datetime, importlib.util, json, os, tempfile, unittest
from pathlib import Path
os.environ['GITHUB_REPOSITORY'] = 'o/r'
spec = importlib.util.spec_from_file_location('ci_gate', Path(__file__).parents[1] / 'scripts/ci_gate.py'); g = importlib.util.module_from_spec(spec); spec.loader.exec_module(g); g.REPO = 'o/r'
DATA = {'author': {'login': g.BOT}, 'commit': {'message': 'data: prices'}}
MAN = {'author': {'login': 'fren'}, 'commit': {'message': 'data: looks like the robot'}}


def world(between=(), artifact='tested-H-B', head_repo='o/r', merged='S', parents=1, last='L'):
    def get(p):
        if p == 'commits/S': return {'parents': [{'sha': 'P'}] * parents}
        if p == 'commits/S/pulls': return [{'merge_commit_sha': merged, 'head': {'sha': 'H', 'repo': {'full_name': head_repo}}}]
        if p.startswith('actions/workflows/checks.yml'): return {'workflow_runs': [{'id': 1, 'head_repository': {'full_name': head_repo}}]}
        if p.startswith('actions/runs/1/artifacts'): return {'artifacts': [{'name': artifact}]}
        if p.startswith('actions/workflows/snapshot.yml'): return {'workflow_runs': [{'head_sha': last}]}
        if p.startswith('compare/'): return {'status': 'ahead' if between else 'behind', 'total_commits': len(between), 'commits': list(between)}
        raise KeyError(p)
    return get


class Gate(unittest.TestCase):
    def test_merge(self):
        t = lambda **k: g.tested('push', 'S', '', world(**k))
        self.assertTrue(t(artifact='tested-H-P')); self.assertTrue(t(between=[DATA, DATA]))
        self.assertFalse(t(between=[DATA, MAN])); self.assertFalse(t()); self.assertFalse(t(artifact='tested-X-P'))
        self.assertFalse(t(artifact='tested-H-P', head_repo='stranger/r')); self.assertFalse(t(artifact='tested-H-P', merged='other')); self.assertFalse(t(artifact='tested-H-P', parents=2))

    def test_hours_and_the_rest(self):
        self.assertTrue(g.tested('schedule', 'S', g.HOURLY, world(between=[DATA]))); self.assertTrue(g.tested('schedule', 'L', g.HOURLY, world()))
        self.assertFalse(g.tested('schedule', 'S', g.HOURLY, world(between=[MAN]))); self.assertFalse(g.tested('schedule', 'L', '17 3 * * *', world())); self.assertFalse(g.tested('workflow_dispatch', 'L', '', world()))

    def test_fresh_prices(self):
        with tempfile.NamedTemporaryFile('w', suffix='.json') as f:
            json.dump({'price': {'time': '2026-12-29T14:28Z'}}, f); f.flush()
            at = lambda h, m: datetime.datetime(2026, 12, 29, h, m, tzinfo=datetime.timezone.utc)
            self.assertTrue(g.fresh(g.HOURLY, at(14, 41), f.name)); self.assertFalse(g.fresh(g.HOURLY, at(15, 14), f.name)); self.assertFalse(g.fresh(g.HOURLY, at(14, 0), f.name))
            self.assertFalse(g.fresh('17 3 * * *', at(14, 41), f.name))
        g.fresh(g.HOURLY)   # the real file has the time where the gate looks for it

    def test_the_same_hours_everywhere(self):
        y = (Path(__file__).parents[1] / '.github/workflows/snapshot.yml').read_text()
        self.assertIn(f'- cron: "{g.HOURLY}"', y); self.assertEqual(y.count(g.HOURLY), 4); self.assertNotIn('41 * * * *\'', y.replace(g.HOURLY, ''))


if __name__ == '__main__': unittest.main()
