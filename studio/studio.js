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
 body=el('section','',panel);refresh();timer=setInterval(refresh,1600)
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
 const key=JSON.stringify([location.href,text,images.map(i=>i.src)])
 if(last===key)return;last=key;body.replaceChildren()
 if(tab==='Summary'){
 el('h3','Latest visible agent reply',body)
 el('p',text?.length>280?text.slice(0,280)+'…':text||'No agent reply visible yet.',body)
 if(text?.length>280){let d=el('details','',body);el('summary','Full reply',d);el('p',text,d)}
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
 toggle.title='Ask agents to delegate complex work, verify and maintain local project memory. Click to switch for future messages.'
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
