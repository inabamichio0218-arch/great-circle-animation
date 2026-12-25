import {Vector3} from 'three'
import {great, rhumb, greatKm, rhumbKm, kix, jfk, merc} from './routes.js'

const ctx=globalThis.document?.querySelector('#overlay')?.getContext('2d')
const red='#e52639', blue='#104ce5', navy='#082440'
const count=512
const sample=fn=>Array.from({length:count+1},(_,i)=>fn(i/count))
const routes=[sample(rhumb),sample(great)]
export function ease(x){
  const t=Math.max(0,Math.min(1,x))
  return t*t*(3-2*t)
}

// Express the shader surface directly in geographic coordinates.
// For a given latitude the interpolated height uses the original mesh row.
export function surface([lon,lat],p){
  let m=merc(lat)
  for(let i=0;i<5 && p>0 && p<1;i++){
    const f=(1-p)*Math.atan(Math.sinh(m))+p*(m-.26)*Math.PI/3.68-lat
    m-=f/((1-p)/Math.cosh(m)+p*Math.PI/3.68)
  }
  const k=Math.max(.00001,p), a=k*lon, r=1-p+p*Math.cos(lat)
  return new Vector3(r*Math.sin(a)/k,(1-p)*(m-.26)+p*Math.sin(lat),
    r*(p-2*Math.sin(a/2)**2/k))
}
function box(x,y,w,h,r,color){
  ctx.beginPath()
  ctx.roundRect(x,y,w,h,r)
  ctx.fillStyle=color
  ctx.fill()
}
function text(label,x,y,size,color='white',align='center'){
  ctx.font='bold '+size+'px Arial,"Noto Sans CJK JP","Yu Gothic",sans-serif'
  ctx.textBaseline='middle'
  ctx.textAlign=align
  ctx.fillStyle=color
  ctx.fillText(label,x,y)
}
function marker([x,y],label,side){
  const w=label.length*38+42
  const left=x+(side<0?-w-29:29)
  box(left,y-34,w,68,16,navy)
  text(label,left+w/2,y,38)
  for(const [radius,color] of [[23,navy],[18,'white'],[11,navy]]){
    ctx.beginPath()
    ctx.arc(x,y,radius,0,2*Math.PI)
    ctx.fillStyle=color
    ctx.fill()
  }
}
function panel(){
  const km=value=>value.toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2})+' km'
  box(1264,353,610,374,30,'#f5fbff')
  for(const [i,color,name,value] of [[0,red,'等角航路',rhumbKm],[1,blue,'大圏航路',greatKm]]){
    const y=426+i*96
    box(1312,y-6,54,12,6,color)
    text(name,1386,y,36,navy,'left')
    text(km(value),1838,y,39,color,'right')
  }
  box(1312,582,514,2,1,'#bfd4e1')
  text('距離の差',1312,650,36,navy,'left')
  text(km(rhumbKm-greatKm),1838,650,46,navy,'right')
}
export function overlay(time,p,camera,turn){
  ctx.canvas.style.visibility=time<=.8?"hidden":"visible"
  ctx.clearRect(0,0,1920,1080)
  if(time<=.8)return
  function screen(point){
    const v=surface(point,p).project(camera)
    return [960*(1+v.x),540*(1-v.y)]
  }
  ctx.lineJoin=ctx.lineCap='round'
  for(const [i,color,start] of [[0,red,2],[1,blue,4.6]]){
    const stop=ease((time-start)/2.25)*count
    if(!stop)continue
    ctx.beginPath()
    for(let j=0;j<=stop;j++)ctx.lineTo(...screen(routes[i][j]))
    if(stop<count)ctx.lineTo(...screen((i?great:rhumb)(stop/count)))
    for(const [width,ink] of [[19,'white'],[12,color]]){
      ctx.strokeStyle=ink
      ctx.lineWidth=width
      ctx.stroke()
    }
  }
  ctx.globalAlpha=ease((time-.8)/.6)
  marker(screen(kix),'関空',-1)
  marker(screen(jfk),'ニューヨーク',1)
  ctx.globalAlpha=ease((turn-.72)/.28)
  if(turn>.72)panel()
  ctx.globalAlpha=1
}
