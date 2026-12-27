// One static raster per viewport. Rotated print screen with variable dot gain.
;(()=>{
 const surface=document.createElement('canvas'), ctx=surface.getContext('2d')
 let pending,previous
 function paint(){
  const w=innerWidth,h=innerHeight
  if(!w||!h||!ctx)return
  const scale=Math.min(devicePixelRatio,2,3200/w,2400/h)
  surface.width=Math.round(w*scale);surface.height=Math.round(h*scale)
  ctx.scale(scale,scale)
  const pitch=Math.max(4.3,Math.min(w,h)/205),s=Math.sin(.34),c=Math.cos(.34)
  const bell=x=>Math.exp(-x*x)
  for(let j=-w*s;j<h*c+pitch;j+=pitch){
   for(let i=0;i<w*c+h*s+pitch;i+=pitch){
    const X=i*c-j*s,Y=i*s+j*c
    if(X<0||Y<0||X>w||Y>h)continue
    const x=X/w,y=Y/h
    const upper=.25+.105*Math.cos(4.9*x+.22)
    const lower=.77-.125*Math.cos(4.9*x+.22)
    const tide=bell((y-upper)/.137)*(.98-.63*x)+bell((y-lower)/.156)*(.44+.58*x)
    const edge=.66*bell((x-.14)/.17)*bell((y-.5)/.26)+.45*bell((x-1)/.17)*bell((y-.46)/.34)
    const gain=Math.min(1,(tide+edge)*(1-.92*bell((x-.56)/.30)*bell((y-.51)/.35)))
    if(gain<.075)continue
    const hue=351-78*x+10*Math.sin(5*y)
    ctx.fillStyle='hsla('+hue+',82%,59%,'+(.19+.43*gain)+')'
    ctx.beginPath();ctx.arc(X,Y,pitch*.445*Math.pow(gain,.73),0,Math.PI*2);ctx.fill()
   }
  }
  surface.toBlob(blob=>{
   if(!blob)return
   const url=URL.createObjectURL(blob)
   document.body.style.setProperty('--tide','url("'+url+'")')
   if(previous)URL.revokeObjectURL(previous)
   previous=url
  })
 }
 addEventListener('resize',()=>{clearTimeout(pending);pending=setTimeout(paint,180)})
 paint()
})()
