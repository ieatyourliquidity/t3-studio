import hashlib,struct,plistlib,json,sys
from pathlib import Path
app=Path(sys.argv[1])/'Contents'
file=(app/'Resources/app.asar').open('rb')
_,sz,_,n=struct.unpack('<IIII',file.read(16))
raw=file.read(n)
assert hashlib.sha256(raw).hexdigest()==plistlib.loads((app/'Info.plist').read_bytes())['ElectronAsarIntegrity']['Resources/app.asar']['hash']
node=json.loads(raw)
for k in 'apps/server/dist/client'.split('/'):node=node['files'][k]
dist=Path('lanes/apps/web/dist')
count=0;found=False
for path in dist.rglob('*'):
 if not path.is_file() or path.suffix=='.map':continue
 entry=node
 for k in path.relative_to(dist).parts:entry=entry['files'][k]
 if entry.get('unpacked'):data=(app/'Resources/app.asar.unpacked/apps/server/dist/client'/path.relative_to(dist)).read_bytes()
 else:
  file.seek(8+sz+int(entry['offset']));data=file.read(entry['size'])
 assert data==path.read_bytes(),path
 if path.suffix=='.js' and b'data-thread-agent-lanes-card' in data:found=True
 count+=1
assert found
print(count,'web files matched, Agent Lanes present, integrity verified')
