const {spawn}=require('node:child_process'),fs=require('fs'),path=require('path')
const profile=fs.mkdtempSync(path.join(process.cwd(),'bt-'))
const p=spawn(process.argv[2],['--user-data-dir='+profile,'--disable-background-networking','--disable-gpu','--window-size=900,820','--remote-debugging-pipe',require('url').pathToFileURL(path.resolve('check.html')).href],{stdio:['ignore','ignore','ignore','pipe','pipe']})
let n=0,buffer='',pending=new Map()
p.stdio[4].setEncoding('utf8').on('data',chunk=>{
 buffer+=chunk
 while(buffer.includes('\0')){
 const pos=buffer.indexOf('\0'),m=JSON.parse(buffer.slice(0,pos));buffer=buffer.slice(pos+1)
 pending.get(m.id)?.(m.result);pending.delete(m.id)
 }
})
function send(method,params={},sessionId){return new Promise(resolve=>{
 const id=++n;pending.set(id,resolve);p.stdio[3].write(JSON.stringify({id,method,params,sessionId})+'\0')
})}
const delay=()=>new Promise(r=>setTimeout(r,80))
async function main(){
 const url=require('url').pathToFileURL(path.resolve('check.html')).href
 let target
 for(let i=0;i<60&&!target;i++){await delay();target=(await send('Target.getTargets')).targetInfos.find(x=>x.url.startsWith(url))}
 const {sessionId}=await send('Target.attachToTarget',{targetId:target.targetId,flatten:true})
 let title
 for(let i=0;i<50&&!title;i++){await delay();title=(await send('Runtime.evaluate',{expression:'document.title'},sessionId)).result.value}
 console.log(title)
 fs.writeFileSync('check.png',Buffer.from((await send('Page.captureScreenshot',{},sessionId)).data,'base64'))
 if(title!==process.argv[3]+' checks passed'){console.log((await send('Runtime.evaluate',{expression:'document.body.innerText.slice(-550)'},sessionId)).result.value);process.exitCode=1}
}
const timer=setTimeout(()=>{p.kill();process.exit(1)},12000)
main().finally(()=>{clearTimeout(timer);p.kill()})
