import runner as r, unittest, tempfile,json,sqlite3
from unittest.mock import patch
from pathlib import Path
class Runner(unittest.TestCase):
 def setUp(self):
  self.tmp=tempfile.TemporaryDirectory()
  r.BASE=Path(self.tmp.name);r.DB=r.BASE/'db';r.T3=r.BASE/'t3';r.init()
  self.m=['codex','model']
  self.request=dict(op='register',secret='a'*64,mode='Focused',thread='thread',model=json.dumps(self.m),goal='build',token='ab'*6)
  self.user=self.runrow=self.reply=None;self.busy=False
  self.p=patch.object(r,'snapshot',lambda t:(self.m,self.busy,self.user,self.runrow,self.reply));self.p.start()
  self.v=patch.object(r,'available',return_value=True);self.ready=self.v.start()
  self.d=patch.object(r,'dispatch');self.send=self.d.start()
  self.key=r.api(self.request)['key']
 def tearDown(self):
  self.v.stop();self.p.stop();self.d.stop();self.tmp.cleanup()
 def api(self,op):return r.api(dict(self.request,op=op))
 def step(self):
  x=r.get(self.key);x['next']=0;r.step(x)
 def finish(self,status='continue',valid=True):
  p=r.get(self.key)['pending']
  self.user=dict(message_id=p['i'],run_id=p['i'],payload_json=json.dumps(dict(text='BTJOB '+self.key+' '+p['token']+' build')))
  self.runrow=dict(run_id=p['i'],status='completed')
  self.reply=dict(payload_json=json.dumps(dict(text='BT1 | '+p['token']+' | '+status+' | 1 | best | test | alternative' if valid else 'bad')))
  self.step()
 def test_restart(self):
  self.finish();r.init();self.step();self.step();self.assertEqual(self.send.call_count,1)
  self.finish();self.step();self.finish();self.step();self.assertEqual(self.send.call_count,2);self.assertEqual(self.api('status')['state'],'complete')
 def test_pause(self):
  self.api('pause');self.finish();self.step();self.send.assert_not_called();self.api('resume');self.step();self.send.assert_called_once()
 def test_missing(self):
  self.step();self.send.assert_not_called()
 def test_busy(self):
  self.finish();self.busy=True;self.step();self.send.assert_not_called()
 def test_other(self):
  self.finish();self.user['message_id']=999;self.step();self.send.assert_not_called()
 def test_model(self):
  self.finish();self.m[1]='other';self.step();self.send.assert_not_called()
 def test_failed(self):
  self.finish(valid=False);self.step();self.send.assert_not_called()
 def test_stop(self):
  self.finish('stop');self.step();self.send.assert_not_called()
 def test_ambiguous(self):
  self.finish();self.send.side_effect=OSError;self.step();self.step();self.send.assert_called_once()
 def test_key(self):
  with self.assertRaises(ValueError):r.api(dict(self.request,secret='b'*64,op='pause'))
 def test_denied(self):
  self.finish();self.api('pause');self.api('archive');self.step();self.send.assert_not_called()
 def test_offline(self):
  self.finish();self.ready.return_value=False;self.step();self.send.assert_not_called()
  self.ready.return_value=True;self.step();self.send.assert_called_once()
 def test_schema(self):
  self.p.stop()
  with sqlite3.connect(r.T3) as c:
   for n,fields in [('threads','archived_at,deleted_at,payload_json'),('runtime_requests','status'),('messages','created_at,role,run_id,streaming'),('runs','status,ordinal,run_id')]:
    c.execute('create table orchestration_v2_projection_'+n+'(thread_id,'+fields+')')
   c.execute('insert into orchestration_v2_projection_threads values (1,null,null,?)',(json.dumps(dict(modelSelection=dict(zip(['instanceId','model'],self.m)))),))
  self.assertEqual(r.snapshot(1)[:2],(self.m,False))
