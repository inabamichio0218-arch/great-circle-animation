import {ease} from './camera.js'
import {drawPlanes} from './planes.js'
import {surface,departure,blueEnd,redEnd} from './flight.js'
export {surface} from './flight.js'
import {great, rhumb, greatKm, rhumbKm, kix, jfk} from './routes.js'

const ctx=globalThis.document?.querySelector('#overlay')?.getContext('2d')
const red='#e52639', blue='#104ce5', navy='#082440'
const count=512
const sample=fn=>Array.from({length:count+1},(_,i)=>fn(i/count))
const routes=[sample(rhumb),sample(great)]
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
function marker([x,y],label,side,turn){
  const w=label.length*46+44
  const left=x+(side<0?-w-34-36*(1-turn):34-turn**3*144)
  const baseline=y-(side>0?(1-(1-turn)**3)*132:0)
  box(left,baseline-41,w,82,19,navy)
  text(label,left+w/2,baseline,46)
  for(const [radius,color] of [[23,navy],[18,'white'],[11,navy]]){
    ctx.beginPath()
    ctx.arc(x,y,radius,0,2*Math.PI)
    ctx.fillStyle=color
    ctx.fill()
  }
}
function notice(blue,arrived,y){
  const color=blue?'#093dcc':'#cd142d'
  box(1204,y-68,664,136,24,arrived?color:'white')
  text((blue?'大圏航路':'等角航路')+(arrived?' 到着！':' 飛行中'),1536,y,arrived?59:52,arrived?'white':color)
}
function panel(){
  const km=value=>value.toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2})+' km'
  text('大圏航路のほうが',1498,212,44)
  text(km(rhumbKm-greatKm).replace(' ','')+'短い！',1498,320,82,'#ffdf77')
  // Keep the upper left corner below the New York label.
  box(1100,458,796,500,36,'white')
  for(const [i,color,name,value] of [[0,red,'等角航路',rhumbKm],[1,blue,'大圏航路',greatKm]]){
    const y=549+i*142
    box(1142,y-7,50,14,7,color)
    text(name,1210,y,56,navy,'left')
    text(km(value),1852,y,57,i?'#103dc0':'#c51c32','right')
  }
  box(1142,770,710,3,1,'#bfd4e1')
  text('距離の差',1142,862,56,navy,'left')
  text(km(rhumbKm-greatKm),1852,862,67,navy,'right')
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
  marker(screen(kix),'関空',-1,turn)
  marker(screen(jfk),'ニューヨーク',1,turn)
  ctx.globalAlpha=1
  drawPlanes(ctx,time,p,camera)
  if(time>19.4 && time<24.7){
    ctx.globalAlpha=ease((time-19.4)/.55)*ease((24.7-time)/.45)
    notice(true,time>=blueEnd,460)
    notice(false,time>=redEnd,620)
  }
  if(time>=24.7){
    ctx.globalAlpha=ease((time-24.7)/.6)
    panel()
  }
  ctx.globalAlpha=1
}
