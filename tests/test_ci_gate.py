import importlib.util, os, unittest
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
        self.assertTrue(g.tested('schedule', 'S', '41 * * * *', world(between=[DATA]))); self.assertTrue(g.tested('schedule', 'L', '41 * * * *', world()))
        self.assertFalse(g.tested('schedule', 'S', '41 * * * *', world(between=[MAN]))); self.assertFalse(g.tested('schedule', 'L', '17 3 * * *', world())); self.assertFalse(g.tested('workflow_dispatch', 'L', '', world()))


if __name__ == '__main__': unittest.main()
