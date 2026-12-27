from pathlib import Path
import tempfile,shutil
with tempfile.TemporaryDirectory() as folder:
 folder=Path(folder)
 shutil.copytree('lanes/apps/web/dist',folder/'client')
 p=folder/'client/index.html'
 p.write_text(p.read_text().replace('</head>','<script defer src="/lanes-check.js"></script></head>'))
 shutil.copy('lanes-check.js',folder/'client')
 source=Path('launch.py').read_text().replace("root=pathlib.Path(__file__).resolve().parent","root=folder").replace("'/Applications/T3 Code (Beta).app/Contents'","'/Applications/T3 Code (Beta).app/Contents'").replace('0.1.17','0.1.18').replace("test='--test' in sys.argv","test=True").replace('timeout=14','timeout=17')
 exec(source)
