import {Vector3} from 'three'
import {great, rhumb, greatKm, rhumbKm, kix, jfk, merc} from './routes.js'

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

export const departure=8
export const blueEnd=departure+12
export const redEnd=departure+12*rhumbKm/greatKm

// Along a constant bearing, latitude changes linearly with ground distance.
export function constantRhumb(f){
  const lat=kix[1]+f*(jfk[1]-kix[1])
  return rhumb((merc(lat)-merc(kix[1]))/(merc(jfk[1])-merc(kix[1])))
}

export function pose(blue,time,p){
  const duration=(blue?blueEnd:redEnd)-departure
  const f=Math.min(1,Math.max(0,(time-departure)/duration))
  const route=blue?great:constantRhumb
  const [lon,lat]=route(f)
  const pos=surface([lon,lat],p)
  const eps=.00001
  const east=surface([lon+eps,lat],p).sub(surface([lon-eps,lat],p))
  const north=surface([lon,lat+eps],p).sub(surface([lon,lat-eps],p))
  const up=east.cross(north).normalize()
  const forward=surface(route(f+eps),p).sub(surface(route(f-eps),p)).normalize()
  const left=up.clone().cross(forward).normalize()
  return {pos,up,forward,left,f}
}
