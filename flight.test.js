import test from 'node:test'
import assert from 'node:assert/strict'
import {greatKm,rhumbKm,unit,kix,jfk,radius,merc} from './routes.js'
import {pose,blueEnd,redEnd,departure,constantRhumb,surface} from './flight.js'
import {ease} from './overlay.js'
import {OrthographicCamera} from 'three'

test('Equal surface speed, common endpoints and arrival order',()=>{
  assert.equal(blueEnd-departure,12)
  assert.ok(redEnd>blueEnd)
  assert.ok(Math.abs(pose(false,blueEnd,1).f*rhumbKm-greatKm)<1e-8)
  for(const blue of [false,true]){
    const end=blue?blueEnd:redEnd
    assert.ok(pose(blue,departure,0).pos.distanceTo(surface(kix,0))<1e-10)
    assert.ok(pose(blue,end,1).pos.distanceTo(unit(jfk))<1e-10)
    for(let i=0;i<120;i++){
      const t=departure+i/10
      const a=pose(blue,t,1), b=pose(blue,t+.1,1)
      let km=a.pos.angleTo(b.pos)*radius
      if(!blue){
        const [x,y]=constantRhumb(a.f), [u,v]=constantRhumb(b.f)
        km=radius*Math.hypot(v-y,(u-x)*(v-y)/(merc(v)-merc(y)))
      }
      assert.ok(Math.abs(km-greatKm/120)<1e-7)
    }
  }
})

test('Both frames stay continuous and in view, including near the pole',()=>{
  const camera=new OrthographicCamera(-16/9,16/9,1,-1,.1,30)
  for(const blue of [false,true]){
    let prev
    for(let i=0;i<=1500;i++){
      const t=departure+i/100
      const p=ease((t-8.6)/8), turn=ease((t-16.6)/3.2)
      const angle=.47*p**3+.77*turn
      camera.position.set(.8*turn,10*Math.sin(angle),10*Math.cos(angle))
      camera.lookAt(.8*turn,0,0)
      camera.zoom=.9/(1.84-.84*p+.16*Math.sin(Math.PI*p))
      camera.updateProjectionMatrix()
      camera.updateMatrixWorld()
      const frame=pose(blue,t,p)
      const v=frame.pos.clone().project(camera)
      assert.ok(Math.abs(v.x)*960<890 && Math.abs(v.y)*540<470)
      assert.ok(Math.abs(frame.up.dot(frame.forward))<1e-7)
      if(p===1)assert.ok(frame.pos.distanceTo(frame.up)<1e-8)
      if(prev)for(const key of ['forward','left','up'])assert.ok(prev[key].dot(frame[key])>.999)
      prev=frame
    }
  }
})
