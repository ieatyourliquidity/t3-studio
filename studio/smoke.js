setTimeout(()=>{
 const report={}
 try{
 let bar=document.querySelector('studio-tools'),q=s=>document.querySelector(s)
 report.controls=bar.children.length;report.flat=[...bar.children].every(b=>getComputedStyle(b).boxShadow==='none'&&getComputedStyle(b).backgroundImage==='none')
 report.shell=!!bar.closest('[data-slot=composer-shell]');report.icon=getComputedStyle(bar.children[1],'::before').maskImage!=='none'
 const gaps=n=>Array.from(n.children).slice(1).map((b,i)=>Math.round(b.getBoundingClientRect().left-n.children[i].getBoundingClientRect().right))
 report.g=gaps(bar)
 const real=window.studioThreads
 window.studioThreads=()=>[{key:'test',project:'p',title:'Sample',waiting:true,connected:true},{key:'other',project:'p',title:'Second',active:true,connected:true}]
 bar.children[1].click();report.tabs=gaps(q('#studio-panel nav'));report.mat=[...q('#studio-panel nav').children].every(b=>getComputedStyle(b).boxShadow==='none'&&getComputedStyle(b).backgroundImage==='none')
 q('.studio-line button:last-child').click()
 q('#studio-panel section input').value='Launch'

 q('#studio-panel section button').click()
 report.bg=getComputedStyle(bar.closest('[data-slot=composer-shell]')).backgroundColor
 window.studioThreads=real
 bar.children[2].click();report.review=!!q('#studio-panel p')
 const policy=()=>window.studioAuto('Test goal',{workspaceRoot:'/demo'},false)
 report.auto=policy().includes('delegate')&&policy().includes('.studio-memory.md')
 bar.children[0].click();report.off=policy()==='Test goal';bar.children[0].click()
 report.image=getComputedStyle(q('[data-slot=sidebar-inset]')).backgroundImage.includes('eye.png')
 }catch(e){report.error=e.name}
 new Image().src='/smoke-'+encodeURIComponent(JSON.stringify(report))
},6300)
