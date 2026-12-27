import http.server,os,pathlib,socket,subprocess,threading,sys,tempfile,plistlib
root=pathlib.Path(__file__).resolve().parent
app=pathlib.Path('/Applications/T3 Code (Beta).app/Contents')
exe=str(app/'MacOS/T3 Code (Beta)')
test='--test' in sys.argv
def stop(reason):
 if not test: subprocess.run(['osascript','-e','display alert "T3 Studio" message "'+reason+'"'])
 raise SystemExit(reason)
if plistlib.loads((app/'Info.plist').read_bytes())['CFBundleShortVersionString']!='0.1.17':stop('Studio requires T3 Code 0.1.17. Rebuild Studio for the installed version.')
if not test and subprocess.run(['pgrep','-fx',exe.replace('(','\\(').replace(')','\\)')+'.*'],stdout=subprocess.DEVNULL).returncode==0:stop('Quit T3 Code with Command-Q after your agents finish. Then reopen Studio.')
class Assets(http.server.SimpleHTTPRequestHandler):
 def __init__(self,*args,**kwargs): super().__init__(*args,directory=str(root/'client'),**kwargs)
 def list_directory(self,path):self.send_error(404)
 def send_head(self):
  if self.headers.get('Host')!='127.0.0.1:'+str(server.server_port):return self.send_error(403)
  if not pathlib.Path(self.translate_path(self.path)).is_file() and 'text/html' in self.headers.get('Accept',''):self.path='/index.html'
  return super().send_head()
 def log_message(self,fmt,*args):
  if test:print(fmt%args,flush=True)
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),Assets)
threading.Thread(target=server.serve_forever,daemon=True).start()
with socket.socket() as s:
 s.bind(('127.0.0.1',0));port=s.getsockname()[1]
home=pathlib.Path(tempfile.mkdtemp(prefix='studio-test-')) if test else pathlib.Path.home()/'.t3'
env=dict(os.environ,T3CODE_HOME=str(home),T3CODE_PORT=str(port),T3CODE_DESKTOP_USER_DATA_DIR=str(home/'studio-profile'),VITE_DEV_SERVER_URL='http://127.0.0.1:'+str(server.server_port))
env.pop('ELECTRON_RUN_AS_NODE',None)
if test:
 print(home,flush=True)
 (home/'userdata').mkdir()
 (home/'userdata/client-settings.json').write_text('{"onboardingCompletedAt":"2026-01-01T00:00:00.000Z"}')
proc=subprocess.Popen([exe],env=env)
try:status=proc.wait(timeout=14 if test else None)
except subprocess.TimeoutExpired:
 proc.terminate();proc.wait(timeout=12);status=0
server.shutdown()
if status:stop('T3 closed with an error. Open the original application to continue.')
