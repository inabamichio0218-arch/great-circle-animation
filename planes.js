import * as T from 'three'
import {pose,departure,blueEnd,redEnd} from './flight.js'

// Local +X points to the nose, +Y to port, +Z to the top of the cabin.
function aircraft(color){
  const plane=new T.Group()
  plane.scale.setScalar(1.16)
  const paint=new T.MeshStandardMaterial({color,roughness:.46})
  const white=new T.MeshStandardMaterial({color:0xffffff})
  const glass=new T.MeshStandardMaterial({color:0x102847})
  function part(geometry,material,x=0,y=0,z=0){
    const item=new T.Mesh(geometry,material)
    item.position.set(x,y,z)
    plane.add(item)
    return item
  }
  function oval(material,x,y,z,a,b,c){
    part(new T.SphereGeometry(1,24,16),material,x,y,z).scale.set(a,b,c)
  }
  function foil(vertices,material,z=0){
    const shape=new T.Shape(vertices.map(v=>new T.Vector2(...v)))
    return part(new T.ExtrudeGeometry(shape,{depth:2,bevelSize:.55,bevelThickness:.55,bevelSegments:2}),material,0,0,z)
  }
  const profile=[[-53,0],[-48,3],[-30,7],[-17,9],[32,9],[40,8],[47,6],[52,3],[53,0]]
  const hull=new T.LatheGeometry(profile.map(([x,r])=>new T.Vector2(r,x)),32)
  part(hull,white).rotation.z=-Math.PI/2
  oval(glass,41,0,5.4,4.6,6.4,2.4)
  oval(paint,0,0,8.4,29,2.6,1.2)
  for(const side of [-1,1]){
    const wing=(points,mat,z)=>foil(points.map(([x,y])=>[x,y*side]),mat,z)
    wing([[17,5],[-12,49],[-21,49],[-9,5]],paint,-2)
    wing([[11,7],[-9,37],[-15,37],[-7,7]],white,.1)
    wing([[-32,3],[-45,23],[-53,23],[-47,2]],paint,1)
    oval(paint,6,side*22,-4,10,4.3,4.3)
    oval(glass,14,side*22,-4,2.6,3.5,3.5)
    for(let i=-20;i<32;i+=6)oval(glass,i,side*6.3,6,1.45,1.2,1.2)
  }
  foil([[-30,4],[-46,21],[-52,21],[-49,2]],paint,-1).rotation.x=Math.PI/2
  return plane
}

// Render the rigid models at fixed orthographic scale above the route strokes.
function studio(){
  const renderer=new T.WebGLRenderer({alpha:true,antialias:true})
  renderer.setSize(320,320,false)
  const camera=new T.OrthographicCamera(-80,80,80,-80,1,500)
  camera.position.z=230
  const scene=new T.Scene()
  const sun=new T.DirectionalLight(0xffffff,2.1)
  sun.position.set(-2,4,6)
  scene.add(sun,new T.HemisphereLight(0xffffff,0xb9ceea,1.95))
  return {renderer,camera,scene,models:[aircraft(0xed162e),aircraft(0x0945ed)]}
}
let kit
export function drawPlanes(ctx,time,p,view){
  if(time<departure || time>redEnd+.55)return
  kit??=studio()
  const {renderer,camera,scene,models}=kit
  for(const [index,model] of models.entries()){
    const blue=index===1
    // Hold the blue jet at JFK until the approaching red jet needs the space.
    const fadeEnd=blue?blueEnd+1.08:redEnd+.55
    if(time>=fadeEnd)continue
    const {pos,up,forward,left,f}=pose(blue,time,p)
    const lift=12*Math.min(1,f*13,(1-f)*13)
    pos.addScaledVector(up,lift/(540*view.zoom)).project(view)
    model.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(forward,left,up))
      .premultiply(view.quaternion.clone().invert())
    scene.add(model)
    renderer.render(scene,camera)
    scene.remove(model)
    ctx.save()
    ctx.globalAlpha=Math.min(1,(fadeEnd-time)/.35)
    ctx.shadowColor='#001328aa'
    ctx.shadowOffsetY=3+lift*.45
    ctx.shadowBlur=5
    ctx.drawImage(renderer.domElement,960*(1+pos.x)-80,540*(1-pos.y)-80,160,160)
    ctx.restore()
  }
}
