#!/usr/bin/python3 -I
import fcntl
import json
import os
import re
import shutil
import subprocess
import sys
import tarfile
import time
from pathlib import Path
from urllib.request import urlopen

APP = Path('/opt/social-earth')
WEB = Path('/srv/social-earth')
LIMIT = 96 * 1024 * 1024


def switch(root, target):
    link = root / 'next'
    link.unlink(missing_ok=True)
    link.symlink_to(target)
    link.replace(root / 'current')


def restart():
    subprocess.run(['sudo', '-n', '/usr/bin/systemctl', 'restart', 'social-earth.service'], check=True)
    for attempt in range(25):
        time.sleep(1)
        try:
            with urlopen('http://127.0.0.1:18644/api/world', timeout=2) as response:
                state = json.load(response)
                if state['total'] == len(state['records']) and state['growth']:
                    return
        except (OSError, ValueError, KeyError, TypeError):
            pass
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
    try:
        switch(APP, release)
        restart()
        switch(WEB, release)
    except BaseException:
        for root, target in previous.items():
            switch(root, target)
        restart()
        raise
    print('Healthy release', revision)
    for root in (APP, WEB):
        versions = sorted((root / 'releases').glob('*-*'), reverse=True)
        for path in versions[5:]:
            if path.name != previous[root].name and re.fullmatch('[0-9]{19}-[0-9a-f]{40}', path.name):
                shutil.rmtree(path)


os.umask(0o022)
with (APP / 'deploy.lock').open('a') as lock:
    fcntl.flock(lock, fcntl.LOCK_EX)
    deploy()
