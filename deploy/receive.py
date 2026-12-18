#!/usr/bin/python3 -I
import fcntl
import json
import os
import re
import shutil
import subprocess
import sys
import tarfile
import tempfile
import time
from pathlib import Path
from urllib.request import urlopen

APP = Path('/opt/social-earth')
WEB = Path('/srv/social-earth')
NODE = '/usr/bin/node'
LIMIT = 96 * 1024 * 1024


def switch(root, target):
    link = root / 'next'
    link.unlink(missing_ok=True)
    link.symlink_to(target)
    link.replace(root / 'current')


def live_world():
    with urlopen('http://127.0.0.1:18644/api/world', timeout=3) as response:
        state = json.load(response)
        if state['total'] == len(state['records']) and state['records'] and state['growth']:
            return state
    raise ValueError('Empty or inconsistent live world')


def verify(before, after):
    if after['total'] < before['total'] or after['records'][:before['total']] != before['records']:
        raise RuntimeError('Residents or city assignments changed')
    if len(after['growth']) < len(before['growth']):
        raise RuntimeError('Missing settlements')
    for old, new in zip(before['growth'], after['growth']):
        for profession, deliveries in old.get('trades', {}).items():
            if new.get('trades', {}).get(profession, 0) < deliveries:
                raise RuntimeError('Profession progress decreased')
        if new['level'] < old['level'] or (new['level'] == old['level'] and
                (new['progress'] < old['progress'] or new['experience'] < old['experience'])):
            raise RuntimeError('Settlement progress decreased')


def simulate(directory, data):
    # Run application code only as the unprivileged deploy user, on a disposable copy.
    script = """
        import { world } from './server/world.js'
        import { regions } from './src/world/regions.js'
        const server = world(process.argv[1])
        const members = regions.map(({ key, residents }) => [key, residents.map(({ name }) => name)])
        server.save()
        console.log(JSON.stringify({ members, ...server.snapshot(0) }))
    """
    with tempfile.TemporaryDirectory() as folder:
        path = Path(folder) / 'world.json'
        path.write_text(json.dumps(data))
        result = subprocess.run([NODE, '--input-type=module', '-e', script, str(path)],
                                cwd=directory, capture_output=True, check=True, timeout=30)
        saved = json.loads(path.read_bytes())
        state = json.loads(result.stdout)
        if saved['records'] != data['records'] or saved['growth'] != data['growth']:
            raise RuntimeError('Saving the test copy changed world data')
        if state['records'] != data['records'] or state['total'] != len(data['records']):
            raise RuntimeError('Incomplete population on restart')
        return state


def preflight(candidate):
    result = subprocess.run(['sudo', '-n', '/usr/local/sbin/social-earth-release-backup'],
                            capture_output=True, check=True, timeout=20)
    name, content = result.stdout.split(b'\n', 1)
    data = json.loads(content)
    previous = simulate(APP / 'current', data)
    proposed = simulate(candidate, data)
    if previous != proposed:
        raise RuntimeError('Release changed settlement assignments or progress')
    before = live_world()
    verify(previous, before)
    print('Verified', name.decode(), 'residents:', before['total'], flush=True)
    return before


def restart(before):
    subprocess.run(['sudo', '-n', '/usr/bin/systemctl', 'restart', 'social-earth.service'], check=True)
    for attempt in range(25):
        time.sleep(1)
        try:
            after = live_world()
        except (OSError, ValueError, KeyError, TypeError):
            continue
        verify(before, after)
        print('Healthy world, residents:', after['total'])
        return
    raise RuntimeError('World health check failed')


def unpack(destination):
    remaining = LIMIT
    with tarfile.open(fileobj=sys.stdin.buffer, mode='r|gz') as archive:
        for index, item in enumerate(archive):
            remaining -= item.size
            if index < 10000 and remaining >= 0 and (item.isfile() or item.isdir()):
                archive.extract(item, destination, filter='data')
            else:
                raise ValueError('Invalid release archive')
    for name in ['server/main.js', 'dist/index.html', 'dist/cities.json', 'package.json']:
        (destination / name).stat()


def deploy():
    revision = os.environ.get('SSH_ORIGINAL_COMMAND', '')
    if re.fullmatch('[0-9a-f]{40}', revision) is None:
        raise ValueError('Expected a commit SHA')
    release = Path('releases') / f'{time.time_ns()}-{revision}'
    previous = {root: (root / 'current').readlink() for root in (APP, WEB)}
    (APP / release).mkdir()
    unpack(APP / release)
    shutil.move(APP / release / 'dist', WEB / release)
    before = preflight(APP / release)
    try:
        switch(APP, release)
        restart(before)
        switch(WEB, release)
    except BaseException:
        for root, target in previous.items():
            switch(root, target)
        restart(before)
        raise
    print('Healthy release', revision)
    for root in (APP, WEB):
        versions = sorted((root / 'releases').glob('*-*'), reverse=True)
        for path in versions[5:]:
            if path.name != previous[root].name and re.fullmatch('[0-9]{19}-[0-9a-f]{40}', path.name):
                shutil.rmtree(path)


if __name__ == '__main__':
    os.umask(0o022)
    with (APP / 'deploy.lock').open('a') as lock:
        fcntl.flock(lock, fcntl.LOCK_EX)
        deploy()
