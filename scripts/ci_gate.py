#!/usr/bin/env python3
"""Prints "no" when the version that is about to be published passed the site checks already, else "yes" (snapshot.yml, job "gate").

After a merge: the pull request left an artifact "tested-<its commit>-<the main it was tested on>". It counts when that commit is what
was merged now and main got nothing but the robot's data in between. On the hourly price run: the last good publication counts in the
same way. Prints "fresh" on a price run that comes less than 45 minutes after the last prices: then nothing has to be done at all.
Every doubt and every error ends in "yes".
"""
import datetime, json, os, pathlib, subprocess, sys

REPO = os.environ.get('GITHUB_REPOSITORY', '')
BOT = 'github-actions[bot]'
HOURLY = '11,26,41,56 * * * *'   # as in snapshot.yml


def api(path):
    return json.loads(subprocess.run(['gh', 'api', f'repos/{REPO}/{path}'], capture_output=True, text=True, check=True, timeout=60).stdout)


def only_data(old, new, get=api):
    """main went from old to new with nothing but the robot's "data: ..." commits"""
    if old == new: return True
    c = get(f'compare/{old}...{new}')
    return c['status'] == 'ahead' and c['total_commits'] == len(c['commits']) and all(
        (x.get('author') or {}).get('login') == BOT and x['commit']['message'].startswith('data: ') for x in c['commits'])


def tested(event, sha, schedule, get=api):
    if event == 'push':
        me = get(f'commits/{sha}'); before = me['parents'][0]['sha']
        if len(me['parents']) != 1: return False
        prs = [p for p in get(f'commits/{sha}/pulls') if p.get('merge_commit_sha') == sha and (p['head'].get('repo') or {}).get('full_name') == REPO]
        if len(prs) != 1: return False
        head = prs[0]['head']['sha']
        for run in get(f'actions/workflows/checks.yml/runs?event=pull_request&head_sha={head}&status=success&per_page=10')['workflow_runs']:
            if (run.get('head_repository') or {}).get('full_name') != REPO: continue
            for a in get(f'actions/runs/{run["id"]}/artifacts?per_page=50')['artifacts']:
                if a['name'].startswith(f'tested-{head}-') and only_data(a['name'].rsplit('-', 1)[1], before, get): return True
        return False
    if event == 'schedule' and schedule == HOURLY:
        runs = get('actions/workflows/snapshot.yml/runs?branch=main&status=success&per_page=5')['workflow_runs']
        return bool(runs) and only_data(runs[0]['head_sha'], sha, get)
    return False


def fresh(schedule, now=None, file='docs/data/ticker.json'):
    if schedule != HOURLY: return False
    then = datetime.datetime.fromisoformat(json.loads(pathlib.Path(file).read_text())['price']['time'].replace('Z', '+00:00'))
    return datetime.timedelta(0) <= (now or datetime.datetime.now(datetime.timezone.utc)) - then < datetime.timedelta(minutes=45)


if __name__ == '__main__':
    try: ok = tested(os.environ['GITHUB_EVENT_NAME'], os.environ['GITHUB_SHA'], os.environ.get('SCHEDULE', ''))
    except Exception as e: print('gate:', type(e).__name__, e, file=sys.stderr); ok = False
    try: new = ok and os.environ['GITHUB_EVENT_NAME'] == 'schedule' and fresh(os.environ.get('SCHEDULE', ''))
    except Exception as e: print('gate:', type(e).__name__, e, file=sys.stderr); new = False
    print('fresh' if new else 'no' if ok else 'yes')
