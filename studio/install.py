from pathlib import Path
import shutil,plistlib
dest=Path.home()/'Applications/T3 Studio.app/Contents'
assert not dest.exists()
res=dest/'Resources'
(dest/'MacOS').mkdir(parents=True)
assert Path('studio.js').read_bytes()==Path('client/studio.js').read_bytes()
shutil.copytree('client',res/'client')
shutil.copy('launch.py',res)
shutil.copy('/Applications/T3 Code (Beta).app/Contents/Resources/icon.icns',res)
exe=dest/'MacOS/Studio'
exe.write_text('#!/bin/zsh\nexec /usr/bin/python3 "$0:h/../Resources/launch.py"\n')
exe.chmod(0o755)
(dest/'Info.plist').write_bytes(plistlib.dumps(dict(CFBundleExecutable='Studio',CFBundleName='T3 Studio',CFBundleIdentifier='local.workspace.t3studio',CFBundlePackageType='APPL',CFBundleShortVersionString='1.0',CFBundleVersion='1',CFBundleIconFile='icon.icns',LSUIElement=True)))
