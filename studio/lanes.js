;(()=>{
function state(row,now=Date.now()){
 const raw=row.rawSubagent||row.subagent||{},child=row.childShell||{}
 const delivery=raw.completionDelivery||row.subagent?.completionDelivery
 const stamps=[row.startedAt,row.updatedAt,row.completedAt,raw.updatedAt,child.updatedAt].map(t=>Date.parse(t)).filter(Number.isFinite)
 const time=stamps.length?Math.max(...stamps):0
 const age=time?Math.max(0,Math.floor((now-time)/60000)):null
 const terminal=['failed','error','cancelled','canceled','completed','interrupted','rolled_back']
 const ended=[raw.status,row.status].find(s=>terminal.includes(s))
 let status=ended||row.status||raw.status||'unknown'
 if(child.pendingRuntimeRequest)status=child.pendingRuntimeRequest.kind==='user_input'?'Input needed':'Approval needed'
 else if(!ended&&(child.activeRunId||row.active)&&status!=='idle'){
   status=child.activityRunStatus==='waiting'?'Waiting':age===null?'Activity unknown':age>=10?'Quiet · check':'Running'
 }else if(!ended&&['running','starting','pending'].includes(status))status='Unconfirmed'
 return {status,age,delivery,time,run:raw.runId||row.subagent?.runId}
}
function render(root,rows,lead,open,name,model){
 if(!root)return
 function paint(){
 const list=rows.map(row=>({row,...state(row)})).sort((a,b)=>b.time-a.time)
 const sig=JSON.stringify([lead?.pendingRuntimeRequest?.kind,lead?.activeRunId,list.map(t=>[t.row.key,t.status,t.age,t.delivery])])
 if(root._signature===sig)return
 root._signature=sig
 const y=root.parentElement.scrollTop
 root.replaceChildren();root.className='bt-lanes'
 function add(a,t,v){const el=document.createElement(t);el.textContent=v;a.append(el);return el}
 add(root,'small','Lead · '+(lead?.pendingRuntimeRequest?'Needs input':lead?.activeRunId?'Active':lead?.latestRun?.status||'Idle'))
 if(!list.length)add(root,'p','No delegated work recorded here.')
 for(const t of list){
  const row=t.row,block=add(root,row.childThreadId?'button':'div','')
  if(row.childThreadId){block.type='button';block.onclick=()=>open({id:'row:'+row.key})}
  add(block,'strong',name(row))
  add(block,'small',[model(row),t.status,t.age===null?'No timestamp':t.age===0?'Updated just now':t.age+'m since update'].filter(Boolean).join(' · '))
  const d=t.delivery
  if(d?.observedByRunId){
   const children=list.filter(x=>x!==t&&x.run===d.observedByRunId&&Date.parse(x.row.startedAt)>=Date.parse(row.completedAt||row.rawSubagent?.completedAt))
   add(block,'span','↳ Lead acknowledged'+(children.length?' → later dispatched '+children.map(x=>name(x.row)).join(', '):''))
  }else if(d?.state)add(block,'span','↳ Return to lead · '+d.state)
  else if(row.childThreadId)add(block,'span','Lead → worker · open thread ↗')
 }
 root.parentElement.scrollTop=y
 }
 paint()
 const timer=setInterval(()=>{if(!root.isConnected||root._timer!==timer)clearInterval(timer);else paint()},30000)
 root._timer=timer
}
window.studioLanes={render,state}
})()
