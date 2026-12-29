"""Run local fixtures without any live model, account or T3 database."""
from pathlib import Path
import os, shutil, subprocess, tempfile

root=Path(__file__).resolve().parents[1]
dist=root/'dist'
def run(*args, cwd=root):
    subprocess.run(args,cwd=cwd,check=True)

for module in ['skills','background']:
    run('python3','-m','unittest','-q',cwd=root/module)
chat,=(dist/'assets').glob('ChatView-*.js')
main,=(dist/'assets').glob('main-*.js')
for js in [chat,main,dist/'auto.js',dist/'studio.js']:
    run('node','--check',js)
browser=os.getenv('CHROME_HEADLESS_SHELL') or next((Path.home()/'.t3/tools').rglob('chrome-headless-shell'),None)
if not browser or not Path(browser).is_file():
    browser=next(f for f in (Path.home()/'.t3/tools').rglob('chrome-headless-shell') if f.is_file())
with tempfile.TemporaryDirectory() as folder:
    tmp=Path(folder)
    for name in ['studio.css','auto.js','studio.js']:shutil.copy2(dist/name,tmp/name)
    s=chat.read_text()
    i=s.index('globalThis.studioBT?.bind(')
    bridge=s[i:s.index('});',i)+3]
    for name,count in [('quality',25),('fixture',40)]:
        html=(root/'tests'/(name+'.html')).read_text()
        (tmp/'check.html').write_text(html.replace('/*BRIDGE*/',bridge))
        run('node',root/'tests/browser.cjs',browser,str(count),cwd=tmp)
