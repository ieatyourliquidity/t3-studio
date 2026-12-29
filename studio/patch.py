"""T3 Code Beta 0.1.18 Studio overlay. Fail on unknown build anchors."""
from pathlib import Path
import sys, shutil

def replace(s,old,new):
    if s.count(old)!=1:
        raise ValueError(f'Expected one match for {old[:55]!r}. Check the T3 version.')
    return s.replace(old,new)

def chat(s):
    s=replace(s,'E4({text:wn,context:yn(dy(Jn.value,$t','E4({text:globalThis.studioAuto?.(wn,G,Yt!==void 0)??wn,context:yn(dy(Jn.value,$t')
    s=replace(s,'children:[gm,Sm,Cm,gh]','children:[gm,Sm,Cm,gh,(0,$.jsx)("studio-tools",{})]')
    s=replace(s,'activeMessageCount:Ri,isServerThread:Kr','btData:J,activeMessageCount:Ri,isServerThread:Kr')
    s=replace(s,'function NT(e){','function studioMaySend(env,permission){return q(env,permission)}function NT(e){')
    anchor='je=L2(),Me=Ln(),Ne;'
    s=replace(s,anchor,anchor+"""globalThis.studioBT?.bind({
 env:r,id:c?.id,server:h,data:e.btData,
 live:()=>a.current===i&&!!D.current,
 model:()=>D.current?.getSendContext()?.selectedModelSelection,
 busy:()=>!studioMaySend(r,`orchestration:operate`)||!h||!c||e.workspaceMissing||I||L||R||z||F||le||se.length||P.isEditing||k.current?.trim()||A.current?.length||j.current?.length||M.current?.length||c.runtime?.pendingRuntimeRequest||[`running`,`connecting`,`waiting`].includes(y),
 nextId:()=>ys(),
 send:(text,messageId,modelSelection)=>je({environmentId:r,input:{threadId:c.id,message:{messageId,role:`user`,text,attachments:[]},modelSelection,runtimeMode:b,interactionMode:nc,dispatchMode:`start`,createdAt:new Date().toISOString(),waitForSession:true}})
});""")
    old='(0,$.jsx)(wF,{actors:E,tasks:D,approvals:O,window:3e5,header:!1,onTaskSelect:j,className:`border-0 bg-transparent shadow-none`})'
    s=replace(s,old,'globalThis.studioLanes?(0,$.jsx)(`div`,{ref:node=>globalThis.studioLanes.render(node,w.rows,h?.source,j,aI,oI)}):'+old)
    s=replace(s,'let z=w.liveCount>0?', 'let btLive=globalThis.studioLanes?w.rows.filter(row=>globalThis.studioLanes.state(row).status===`Running`).length:w.liveCount,z=btLive>0?')
    s=replace(s,'`${w.liveCount} live`','`${btLive} active`')
    return s

def main(s):
    s=replace(s,'function Nve(e){return e.boringSidebarEnabled}', 'function Nve(e){return true}')
    anchor='return{pinnedThreads:a?.section'
    return replace(s,anchor,'globalThis.studioThreads=()=>u.visibleThreads.map(x=>({key:LX(x),project:x.environmentId+":"+x.projectId,updated:x.updatedAt||x.createdAt,title:x.title,model:x.modelSelection?.model,active:u.workingThreads.includes(x)||x.runtime?.status==="running",status:x.runtime?.status,connected:e.connectedEnvironmentIds.has(x.environmentId),waiting:x.hasPendingApprovals||x.hasPendingUserInput||!!x.pendingSubagentRequest}));'+anchor)

def build(src, dest):
    assets=Path(__file__).resolve().parent
    def read(name):return (assets/name).read_text()
    changes={}
    for pattern,fn in [('ChatView-*.js',chat),('main-*.js',main)]:
        file,=(src/'assets').glob(pattern)
        changes[file.relative_to(src)]=fn(file.read_text())
    changes['index.html']=replace((src/'index.html').read_text(),'</head>', '<link rel="stylesheet" href="/studio.css"><script defer src="/auto.js"></script><script defer src="/studio.js"></script></head>')
    changes['studio.js']=read('engine.js')+'\n'+read('review.js')+'\n;'+read('lanes.js')
    if dest.exists() or src.resolve() in dest.resolve().parents:
        raise ValueError('Choose a new output directory outside the source.')
    shutil.copytree(src,dest)
    for name,data in changes.items():(dest/name).write_text(data)
    for name in ['studio.css','auto.js','eye.png']:shutil.copy2(assets/name,dest/name)

if __name__=='__main__':
    build(Path(sys.argv[1]),Path(sys.argv[2]))
