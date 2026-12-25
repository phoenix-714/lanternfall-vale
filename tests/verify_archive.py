"""Confirm a local Git archive matches this checkout and test its extracted entry point."""
import os
import subprocess
import sys
import tempfile
from pathlib import Path
from zipfile import ZipFile

def run(*command, cwd=None, env=None):
    subprocess.run(command, cwd=cwd, env=env, check=True)

with tempfile.TemporaryDirectory(prefix="星灯谷 playtest ") as work:
    root=Path(work)
    with ZipFile(sys.argv[1]) as archive:
        expected=subprocess.check_output(['git','rev-parse','HEAD']).strip()
        assert archive.comment.strip()==expected
        files=subprocess.check_output(['git','ls-files','-z']).decode().strip('\0').split('\0')
        assert set(files)=={e.filename for e in archive.infolist() if not e.is_dir()}
        for f in files:
            assert archive.read(f)==Path(f).read_bytes(),f
        archive.extractall(root)
    print('Verified',len(files),'files from',expected.decode()[:10],flush=True)
    env=dict(os.environ,MAKEFUN_OUTPUT_DIR=str(root/'out'))
    run('node','main.ts',cwd=root,env=env)
    for f in (root/'game').rglob('*'):
        if f.is_file():assert f.read_bytes()==(root/'out'/f.relative_to(root)).read_bytes()
    run('node','tests/trail.cjs',cwd=root)
    run('node','tests/reach.cjs',cwd=root)
    for test in ['diagnostics','offline','live']:
        run(sys.executable,'-u','tests/'+test+'.py',cwd=root)
    print('Verified offline package, build and live controls.')
