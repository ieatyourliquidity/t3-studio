from pathlib import Path
import shutil
def patch(file,a,b):
 p=Path('client')/file
 s=p.read_text()
 assert s.count(a)==1,a
 p.write_text(s.replace(a,b))
main='assets/main-B7818G9c.js'
patch(main,'function xfe(e){return e.boringSidebarEnabled}','function xfe(e){return true}')
patch(main,'function _de(e){let{threads:t,','''function _de(e){globalThis.studioThreads=()=>e.threads.filter(x=>!x.archivedAt&&(!e.scopedProjectKeys||e.scopedProjectKeys.has(x.environmentId+":"+x.projectId))).map(x=>({key:IX(x),project:x.environmentId+":"+x.projectId,updated:x.updatedAt||x.createdAt,title:x.title,model:x.modelSelection?.model,active:yne(x),status:x.runtime?.status,connected:e.connectedEnvironmentIds.has(x.environmentId),waiting:x.hasPendingApprovals||x.hasPendingUserInput||!!x.pendingSubagentRequest}));let{threads:t,''')
patch('assets/ChatView-VAnpY6qP.js','children:[Ym,nh,rh,Xh]','children:[Ym,nh,rh,Xh,(0,$.jsx)("studio-tools",{})]')
patch('index.html','</head>','<link rel="stylesheet" href="/studio.css"><script defer src="/auto.js"></script><script defer src="/studio.js"></script></head>')
patch('assets/ChatView-VAnpY6qP.js','pg({text:wn,context:bn(s_(Wn.value,rn))})','pg({text:globalThis.studioAuto(wn,f,Yt!==void 0),context:bn(s_(Wn.value,rn))})')
for name in ['studio.js','studio.css','auto.js','eye.png']:shutil.copy(name,'client')
