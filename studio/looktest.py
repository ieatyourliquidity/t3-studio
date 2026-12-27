import subprocess,pathlib
p=pathlib.Path('client/studio.js')
original=p.read_bytes()
try:
 with p.open('a') as f:
  f.write("""\nsetTimeout(()=>[...document.querySelectorAll('button')].find(b=>b.innerText.includes('Start without a project'))?.click(),3200)
setTimeout(()=>{
let q=s=>document.querySelector(s),h=q('h1')?.closest('.max-w-5xl'),bg=s=>q(s)&&getComputedStyle(q(s)).backgroundColor
let editor=q('[data-chat-composer-form] [contenteditable=true]'),host=q('[data-slot=sidebar-inset]')
function edges(){return [...document.querySelectorAll('[data-slot=composer-host],[data-chat-composer-main-surface],[data-chat-composer-surface]')].map(n=>['','::before','::after'].every(p=>{let c=getComputedStyle(n,p);return c.borderTopWidth==='0px'&&c.boxShadow==='none'}))}
editor.blur()
let data={idle:edges(),canvas:bg('[data-slot=sidebar-inset]'),image:getComputedStyle(host).backgroundImage,blur:getComputedStyle(q('[data-slot=composer-host]')).backdropFilter}
editor.focus()
setTimeout(()=>{data.focus=edges();new Image().src='/palette-'+encodeURIComponent(JSON.stringify(data))},200)
},5800)
""")
  f.write(pathlib.Path('smoke.js').read_text())
 with open('palette.log','w') as out:subprocess.run(['python3','launch.py','--test'],stdout=out,stderr=out,check=True)
finally:p.write_bytes(original)
