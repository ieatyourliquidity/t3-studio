const q=s=>document.querySelector(s),wait=ms=>new Promise(done=>setTimeout(done,ms))
const send=data=>{new Image().src='/proof-'+encodeURIComponent(JSON.stringify(data))}
window.addEventListener('error',ev=>send({error:String(ev.message).slice(0,85)}))
;(async()=>{
 for(let i=0;i<30&&!q('[data-chat-composer-form]');i++){
  await wait(300)
  Array.from(document.querySelectorAll('button')).find(b=>b.innerText.includes('Start without a project'))?.click()
 }
 document.querySelector('[data-slot=sidebar-trigger],button[aria-label="Toggle main sidebar"]')?.click()
 await wait(1100)
 if(!q('[data-thread-details-panel]'))q('[aria-label="Toggle thread details panel"]')?.click()
 await wait(900)
 let card=q('[data-thread-agent-lanes-card]'),first=q('[data-thread-details-card]')
 if(!card){send({first:!!first,body:document.body.innerText.slice(0,72),toggle:!!q('[aria-label="Toggle thread details panel"]')});return}
 let a=card.getBoundingClientRect(),b=first.getBoundingClientRect()
 send({mode:card.parentElement.dataset.threadDetailsPanel,after:first.nextElementSibling===card,gap:a.top-b.bottom,width:a.width,height:a.height,visible:a.bottom<=innerHeight,txt:card.innerText.slice(0,38)})
 const key=card.querySelector('button')
 key.click();await wait(300);const folded=key.getAttribute('aria-expanded')==='false'
 key.click();await wait(300);send({folded,opened:key.getAttribute('aria-expanded')==='true'})
})()
