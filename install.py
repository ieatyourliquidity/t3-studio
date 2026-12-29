"""Opt-in local macOS installation. Existing runtime data is never copied into this repo."""
import argparse, json, os, plistlib, shutil, subprocess, sys, tempfile
from pathlib import Path

root=Path(__file__).resolve().parent
home=Path.home()
t3=home/'.t3'
desk=t3/'research-desk'
label='local.t3studio.breakthrough'

def ui():
    settings=t3/'userdata/desktop-settings.json'
    data=json.loads(settings.read_text())
    dest=t3/'frontend-studio-018'
    if dest.exists():raise SystemExit(f'Keep a backup and move {dest} aside before installing.')
    for file in ['index.html','auto.js','studio.js','studio.css','eye.png']:
        if not (root/'dist'/file).is_file():raise SystemExit('Build Studio first.')
    backup=Path(tempfile.mkdtemp(prefix='studio-backup-',dir=t3))
    shutil.copy2(settings,backup/settings.name)
    print('Saved desktop settings in',backup)
    shutil.copytree(root/'dist',dest)
    data['customFrontend']={'directory':str(dest)}
    with tempfile.NamedTemporaryFile(dir=settings.parent,mode='w',delete=False) as f:
        json.dump(data,f,indent=2)
    os.replace(f.name,settings)

def background():
    folder=desk/'background'
    agent=home/'Library/LaunchAgents'/(label+'.plist')
    if not (t3/'runtime/versions/0.1.18/t3').is_file():raise SystemExit('Install the matching T3 service first.')
    if agent.exists() or (folder/'runner.py').exists():raise SystemExit('Existing worker found. Stop and back it up before replacing.')
    agent.parent.mkdir(exist_ok=True,parents=True)
    folder.mkdir(exist_ok=True,parents=True)
    shutil.copyfile(root/'background/runner.py',folder/'runner.py')
    with agent.open('xb') as f:
        plistlib.dump(dict(Label=label,ProgramArguments=[sys.executable,'-I',str(folder/'runner.py')],
            RunAtLoad=True,KeepAlive=True,ThrottleInterval=15,StandardErrorPath=str(folder/'errors.log'),
            EnvironmentVariables={'T3CODE_HOME':str(t3),'PATH':str(t3/'bin')+':/usr/local/bin:/opt/homebrew/bin:/usr/bin:/bin'}),f)
    subprocess.run(['launchctl','bootstrap',f'gui/{os.getuid()}',str(agent)],check=True)

def skills():
    dest=home/'.codex/skills'
    src=root/'skills'
    paths=[(src/'desk.py',desk/'desk.py')]+[(f,dest/f.parent.name/f.name) for f in src.glob('desk-*/SKILL.md')]
    for a,b in paths:
        if b.exists() and a.read_bytes()!=b.read_bytes():raise SystemExit(f'Local edits detected in {b}')
    for a,b in paths:
        b.parent.mkdir(parents=True,exist_ok=True)
        if not b.exists():shutil.copyfile(a,b)

if __name__=='__main__':
    os.umask(0o077)
    actions={'ui':ui,'background':background,'skills':skills}
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('component',choices=actions)
    actions[parser.parse_args().component]()
