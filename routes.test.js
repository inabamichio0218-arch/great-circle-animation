import test from 'node:test'
import assert from 'node:assert/strict'
import {great, rhumb, greatKm, rhumbKm, radius, kix, jfk, merc, unit, inverse} from './routes.js'
import {surface} from './overlay.js'
const close=(a,b,tol=1e-9)=>assert.ok(Math.abs(a-b)<tol, a+' vs '+b)

test('Both routes connect the airports and cross 180° continuously',()=>{
  for(const route of [great,rhumb]){
    for(const [t,point] of [[0,kix],[1,jfk]])
      close(unit(route(t)).distanceTo(unit(point)),0)
    for(let i=1;i<=512;i++){
      const step=route(i/512)[0]-route((i-1)/512)[0]
      assert.ok(step>0 && step<.02)
    }
  }
})
test('Haversine and summed short arcs agree with route distances',()=>{
  const hav=(a,b)=>2*radius*Math.asin(Math.sqrt(Math.sin((a[1]-b[1])/2)**2+
    Math.cos(a[1])*Math.cos(b[1])*Math.sin((a[0]-b[0])/2)**2))
  close(hav(kix,jfk),greatKm)
  for(const [route,km] of [[great,greatKm],[rhumb,rhumbKm]]){
    let sum=0
    for(let i=0;i<20000;i++)sum+=hav(route(i/20000),route((i+1)/20000))
    close(sum,km,.00001)
  }
})
test('Mercator line, sphere and shader row match throughout deformation',()=>{
  for(let i=0;i<=512;i++){
    const t=i/512
    close(merc(rhumb(t)[1]),(1-t)*merc(kix[1])+t*merc(jfk[1]))
    for(const point of [great(t),rhumb(t)]){
      close(surface(point,1).distanceTo(unit(point)),0)
      for(let j=0;j<100;j++){
        const p=j/100, y=surface(point,p).y
        const m=(y-p*Math.sin(point[1]))/(1-p)+.26
        assert.ok(m<2.1 && m> -1.58)
        close((1-p)*inverse(m)+p*(m-.26)*Math.PI/3.68,point[1])
      }
    }
  }
})
