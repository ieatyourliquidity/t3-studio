(()=>{
const one=(s,root=document)=>root.querySelector(s), all=s=>[...document.querySelectorAll(s)]
const prompts={
 'Branch idea':'Fork this conversation once from the latest stable context. Leave the new thread idle and link it here. If unavailable, provide a handoff. Idea: ',
 'Review visually':'Review the latest changes in plain English. Describe the difference for me, show before and after previews where available, explain what you verified, and flag risks or decisions. Do not edit or publish.',
 'Check progress':'Summarize the agents and tasks you can verify in this project. What changed, what is blocked, and what needs my decision? Use plain English and mark unknowns.',
 'Delegate':'Delegate this task to one agent, then report the outcome and checks in plain English. Do not publish or send anything externally. Task: '
}
function el(tag,text,parent){let n=document.createElement(tag);n.textContent=text;parent.append(n);return n}
function btn(parent,text,fn){let b=el('button',text,parent);b.type='button';b.onclick=fn;return b}
let panel,body,tab,filter='',timer,last,byTopic=false,origin
const storageKey='studio.groups.v1'
function groups(){try{return JSON.parse(localStorage.getItem(storageKey))||{}}catch{return {}}}
function editGroup(x){
 clearInterval(timer);body.replaceChildren()
 const records=groups(),old=records[x.key]||{}
 el('h3',x.title,body)
 const name=el('input','',body);name.placeholder='Group name';name.value=old.name||'';name.maxLength=48
 el('small','Grouping only changes this view. Clear the name to ungroup.',body)
 btn(body,'Save',()=>{
 const data=groups()
 if(name.value.trim()){
 data[x.key]={...old,project:x.project,name:name.value.trim()}
 }else delete data[x.key]
 try{localStorage.setItem(storageKey,JSON.stringify(data))}catch{el('p','Could not save locally.',body);return}
 byTopic=true;filter='';show('Agents')
 })
 btn(body,'Cancel',()=>show('Agents'));name.focus()
}
function close(){clearInterval(timer);panel?.remove();panel=null}
function draft(name){
 let request=prompts[name]
 const editor=one('[data-chat-composer-form] [contenteditable="true"].ProseMirror')||one('[data-chat-composer-form] [contenteditable="true"]')
 if(!editor||editor.innerText.trim()||one('[data-mention],[data-type="mention"]',editor)){alert('Open an empty message first. Your draft has been preserved.');return}
 close();editor.focus()
 if(!document.execCommand('insertText',false,request))alert('Unable to fill this editor. No request was sent.')

}
function show(which){
 close();tab=which;last=null
 panel=el('aside','',document.body);panel.id='studio-panel';panel.setAttribute('aria-label','Workspace review')
 let nav=el('nav','',panel)
 for(let t of ['Agents','Summary','Preview','Code'])btn(nav,t==='Agents'?'Chats':t,()=>show(t)).classList.toggle('on',t===tab)
 btn(nav,'×',close).setAttribute('aria-label','Close review')
 if(tab==='Agents'){
 let input=el('input','',panel);input.placeholder='Search groups, chats or models'
 btn(panel,byTopic?'Group by status':'Group by topic',()=>{byTopic=!byTopic;show('Agents')});input.value=filter
 input.oninput=()=>{filter=input.value;refresh()}
 }
 body=el('section','',panel);if(tab==='Hunt'){window.studioBT.mount(body,()=>show('Summary'));return}refresh();timer=setInterval(refresh,1600)
}
function quality(reportText,lanes){
 const q=window.studioQuality
 if(!q)return
 const box=el('div','',body);box.className='ql'
 const head=el('div','',box);head.className='qlhead'
 el('strong','Quality Loop',head)
 el('small','Target  9.3 / 10',head)
 const modes=el('div','',box);modes.className='qlmodes'
 const hint=el('small','',box)
 function sync(){
  const mode=q.current(),[w,r]=q.modes[mode]
  for(const b of modes.children)b.setAttribute('aria-pressed',String(b.textContent===mode))
  hint.textContent=(localStorage.getItem('studio.auto')==='off'?'Auto off · Saved for later':'Next Auto message')+' · '+w+' extra agent'+(w===1?'':'s')+' max · '+r+' revision'+(r===1?'':'s')+' max'
 }
 for(const m of Object.keys(q.modes))btn(modes,m,()=>{localStorage.setItem('studio.quality',m);sync()})
 sync()
 el('small','Saved across chats · Limits are instructions',box)
 if(lanes)btn(box,lanes.innerText.trim().replace(/\s+/g,' ')+'  ↗',()=>{close();if(lanes.getAttribute('aria-expanded')!=='true')lanes.click()})
 const lines=(reportText||'').split('\n').map(l=>l.trim()).filter(l=>l.startsWith('QL1 |'))
 const parts=lines.at(-1)?.split('|').map(x=>x.trim())||[]
 const [,mode,n,raw,status,roles,test,reason]=parts
 const nums=raw?.split(',').map(x=>x.trim())||[]
 const valid=parts.length===8&&Object.hasOwn(q.modes,mode)&&/^\d{1,3}$/.test(n)&&['pass','fail','unknown'].includes(status)&&roles&&test&&reason&&
 (raw==='?'||nums.length<=12&&nums.every(v=>/^\d{1,2}(\.\d+)?$/.test(v)&&Number(v)<=10))
 const label=el('div','',box);label.className='qlcaption'
 if(!valid){
  label.textContent='Latest visible reply'
  el('p',lines.length?'Incomplete report. Check the reply below.':'No quality report visible. Routine replies skip scoring.',box)
  return
 }
 label.textContent=mode+' · Agent report · '+n+(n==='1'?' launch':' launches')
 const scores=raw==='?'?[]:nums.map(Number)
 const [w,r]=q.modes[mode]
 const best=scores.at(-1)??null
 const verdict=+n>w||scores.length>r+1?'Budget exceeded':status==='fail'?'Checks failed':status!=='pass'?'Checks unconfirmed':best===null?'Unscored':best>=9.3?'Target reported met':'Below target'
 el('strong',verdict,box)
 for(const [i,v] of scores.entries()){
  const row=el('div','',box);row.className='qlrow'
  el('span',i?'Pass '+i:'Baseline',row)
  const track=el('div','',row);track.className='qltrack'
  el('div','',track).style.width=(10*v)+'%'
  el('span',String(v),row)
 }
 const detail=el('details','',box)
 el('summary','Inspect reported evidence',detail)
 for(const [title,value] of [['Roles',roles],['Checks · '+status,test],['Deductions / stop',reason]]){
  el('small',title,detail);el('p',value,detail)
 }
}

function refresh(){
 if(tab==='Agents'){
 const labels=groups()
 const priority=['Needs you','Working','Recent','Earlier','Offline']
 const rows=(window.studioThreads?.()||[]).map(x=>{
 const state=!x.connected?'Offline':x.waiting||x.status==='error'?'Needs you':x.active?'Working':Date.now()-Date.parse(x.updated)<86400000?'Recent':'Earlier'
 const topic=labels[x.key]?.name||'Ungrouped'
 return {...x,state,topic,bucket:byTopic?topic:state}
 }).filter(x=>[x.title,x.model,x.state,x.topic].join(' ').toLowerCase().includes(filter.toLowerCase()))
 const signature=JSON.stringify([filter,rows]);if(signature===last)return;last=signature
 body.replaceChildren()
 el('h3',rows.filter(x=>x.state==='Needs you').length+' need you · '+rows.filter(x=>x.active).length+' working',body)
 rows.sort((a,b)=>(byTopic?a.topic.localeCompare(b.topic):priority.indexOf(a.state)-priority.indexOf(b.state))||Date.parse(b.updated)-Date.parse(a.updated))
 let count=0,previous
 for(const x of rows){
 if(x.bucket!==previous){previous=x.bucket;el('h4',previous,body)}
 count++
 const line=el('div','',body);line.className='studio-line'
 let b=btn(line,'',()=>{let row=all('[data-sidebar-row]').find(r=>r.dataset.sidebarRow===x.key)
 if(row){close();row.click()}else b.lastChild.textContent='Expand the project folder to open this thread.'})
 el('strong',x.title||'Untitled',b)
 el('small',[byTopic?x.state:x.topic==='Ungrouped'?'':x.topic,x.model].filter(Boolean).join(' · '),b)
 btn(line,'Group',()=>editGroup(x)).setAttribute('aria-label','Group '+x.title)
 }
 if(!count)el('p','No matching threads in this view.',body)
 return
 }
 const replies=all('[data-message-role="assistant"]')
 const reply=replies.at(-1),text=reply?.innerText?.trim()
 const images=all('[data-message-role="assistant"] img').filter(i=>i.naturalWidth>100).slice(-6)
 const lanes=tab==='Summary'&&all('button[aria-expanded]').find(b=>!panel.contains(b)&&/^Agent Lanes\b/.test(b.innerText?.trim()))
 const key=JSON.stringify([location.href,text,lanes?.innerText,localStorage.getItem('studio.auto'),images.map(i=>i.src)])
 if(last===key)return;last=key;body.replaceChildren()
 if(tab==='Summary'){
 const reportText=text?.replace(/ +QL1 \|/g,'\nQL1 |')
 const entry=btn(body,'Breakthrough  ↗',()=>show('Hunt'))
 entry.className='bt-entry'
 quality(reportText,lanes)
 const summary=body.querySelector('.ql details')?reportText?.split('\n').filter(l=>!l.trim().startsWith('QL1 |')).join('\n').trim():text
 if(!summary&&text){btn(body,'Request a plain-English review',()=>draft('Review visually'));return}
 el('h3','Latest visible agent reply',body)
 el('p',summary?.length>280?summary.slice(0,280)+'…':summary||'No agent reply visible yet.',body)
 if(summary?.length>280){let d=el('details','',body);el('summary','Full reply',d);el('p',summary,d)}
 btn(body,'Request a plain-English review',()=>draft('Review visually'))
 }else if(tab==='Preview'){
 el('h3','Images in this conversation',body)
 if(!images.length)el('p','No rendered screenshots available. Request a visual review to collect evidence.',body)
 for(let i of images){let b=btn(body,'',()=>{close();i.scrollIntoView({block:'center'})});b.append(i.cloneNode(false));el('small',i.alt||'Jump to image',b)}
 btn(body,'Request a visual review',()=>draft('Review visually'))
 }else{
 el('h3','Original changes',body)
 const links=all('[data-right-panel-tab-list] [role="tab"],[data-timeline-row-kind] button, [data-chat-header] button').filter(b=>/^(show changes|view changes|open diff|diff|changes|\d+ files? changed)\b/i.test((b.getAttribute('aria-label')||b.innerText||'').trim()))
 if(!links.length)el('p','Open Diff from the native right panel for a Git project. This thread has no visible changes shortcut.',body)
 for(let b of links.slice(-5))btn(body,b.innerText||'Open changes',()=>{close();b.click()})
 }
}
customElements.define('studio-tools',class extends HTMLElement{
 connectedCallback(){if(this.childNodes.length)return
 const toggle=btn(this,'',()=>{
 localStorage.setItem('studio.auto',localStorage.getItem('studio.auto')==='off'?'on':'off')
 all('studio-tools').forEach(t=>t.updateAuto?.())
 })
 this.updateAuto=()=>{
 const enabled=localStorage.getItem('studio.auto')!=='off'
 toggle.textContent=enabled?'Auto on':'Auto off'
 toggle.setAttribute('aria-pressed',String(enabled))
 toggle.title='Quality Loop · Choose a budget inside Review. Say “solo only” to save quota. Keeps project memory.'
 }
 this.updateAuto()
 btn(this,'Chats',()=>show('Agents'));btn(this,'Review',()=>show('Summary'))
 for(let name of ['Branch idea'])btn(this,name,()=>draft(name)).title='Prepare an editable request'
 }
})
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&panel)close()})
})()

// Place the iris, rather than the center of the bitmap, on the chat axis.
;(()=>{
 let pane
 function align(){
  if(!pane)return
  const r=pane.getBoundingClientRect()
  if(!r.width)return
  const cx=r.left+r.width/2,cy=innerHeight/2
  const scale=Math.max(r.width/(2*642),innerHeight/(2*456))
  document.documentElement.style.setProperty('--eye-frame',
   (cx-642*scale)+'px '+(cy-536*scale)+'px / '+(1586*scale)+'px auto')
 }
 const resize=new ResizeObserver(align)
 function connect(){
  if(pane?.isConnected)return
  resize.disconnect()
  pane=document.querySelector('[data-slot="sidebar-inset"]')
  if(pane){resize.observe(pane);align()}
 }
 new MutationObserver(connect).observe(document.body,{childList:true,subtree:true})
 window.addEventListener('resize',align)
 connect()
})()
