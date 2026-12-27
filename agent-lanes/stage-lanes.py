import json,struct,pathlib,hashlib,plistlib,subprocess,os,shutil
from pathlib import Path
original=Path('/Applications/T3 Code (Beta).app')
app=Path('staged/T3 Code (Beta).app')
if not app.exists():subprocess.run(['ditto',original,app],check=True)
resource=Path('Contents/Resources/app.asar')
f=(original/resource).open('rb')
_,size,_,n=struct.unpack('<IIII',f.read(16))
root=json.loads(f.read(n))
client=root
for name in 'apps/server/dist/client'.split('/'):client=client['files'][name]
def sha(b):return hashlib.sha256(b).hexdigest()
info=app/'Contents/Info.plist'
pl=plistlib.loads((original/'Contents/Info.plist').read_bytes())
assert pl['CFBundleShortVersionString']=='0.1.18'
assert sha(json.dumps(root,ensure_ascii=False,separators=(',',':')).encode())==pl['ElectronAsarIntegrity']['Resources/app.asar']['hash']
dist=Path('lanes/apps/web/dist')
assert (dist/'index.html').exists()
payload=bytearray(f.read()[(8+size)-(16+n):])
for path in sorted(dist.rglob('*')):
 if not path.is_file() or path.suffix=='.map':continue
 d=client
 for part in path.relative_to(dist).parts[:-1]:d=d['files'].setdefault(part,{'files':{}})
 old=d['files'].get(path.name,{})
 data=path.read_bytes()
 if old.get('integrity',{}).get('hash')==sha(data):continue
 assert not old.get('unpacked'),path
 block=4194304
 d['files'][path.name]={'size':len(data),'offset':str(len(payload)),'integrity':dict(algorithm='SHA256',hash=sha(data),blockSize=block,blocks=[sha(data[i:i+block]) for i in range(0,len(data),block)] or [sha(b'')])}
 payload.extend(data)
header=json.dumps(root,ensure_ascii=False,separators=(',',':')).encode()
padded=header+b'\0'*(-len(header)%4)
(app/resource).write_bytes(struct.pack('<IIII',4,len(padded)+8,len(padded)+4,len(header))+padded+payload)
pl['ElectronAsarIntegrity']['Resources/app.asar']['hash']=sha(header)
info.write_bytes(plistlib.dumps(pl))
ent={k:True for k in ('com.apple.security.automation.apple-events','com.apple.security.cs.allow-jit','com.apple.security.cs.allow-unsigned-executable-memory','com.apple.security.cs.disable-library-validation','com.apple.security.device.audio-input','com.apple.security.device.camera')}
Path('local-entitlements.plist').write_bytes(plistlib.dumps({k:v for k,v in ent.items() if k.startswith('com.apple.security.')}))
subprocess.run(['codesign','--force','--sign','-','--entitlements','local-entitlements.plist',str(app)],check=True)
subprocess.run(['codesign','--verify','--deep','--strict',str(app)],check=True)
print('Staged signature verified')
