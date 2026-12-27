import json,struct,pathlib
f=open('/Applications/T3 Code (Beta).app/Contents/Resources/app.asar','rb')
_,size,_,n=struct.unpack('<IIII',f.read(16))
root=json.loads(f.read(n))
def walk(d,p=''):
 for k,v in d.get('files',{}).items():
  path=p+'/'+k
  if k=='index.html':print(path)
  walk(v,path)
walk(root)
node=root
for name in 'apps/server/dist/client'.split('/'):node=node['files'][name]
def unpack(d,folder):
 folder.mkdir(exist_ok=True)
 for name,v in d['files'].items():
  assert '/' not in name and name not in ('..','.')
  dest=folder/name
  if 'files' in v:unpack(v,dest)
  elif v.get('unpacked'):dest.write_bytes((pathlib.Path(f.name+'.unpacked/apps/server/dist')/dest).read_bytes())
  else:
   f.seek(8+size+int(v['offset']))
   dest.write_bytes(f.read(v['size']))
unpack(node,pathlib.Path('client'))
