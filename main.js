import {overlay,ease} from './overlay.js'
import {center} from './routes.js'
import * as THREE from 'three'
import {mapTexture} from './map.js'

const canvas=document.querySelector('canvas')
const renderer=new THREE.WebGLRenderer({canvas,alpha:true,antialias:true})
renderer.setSize(1920,1080,false)
const scene=new THREE.Scene()
const camera=new THREE.OrthographicCamera(-16/9,16/9,1,-1,0.1,30)
const progress={value:0}
const material=new THREE.ShaderMaterial({
  uniforms:{p:progress,atlas:{value:mapTexture(renderer)}},
  vertexShader:`
    uniform float p;
    varying vec2 geo;
    varying vec3 N;
    const float PI=3.14159265359;
    void main(){
      float lon=(uv.x-.5)*2.*PI;
      float m=(uv.y-.5)*3.68+.26;
      float lat=mix(atan(sinh(m)),(uv.y-.5)*PI,p);
      geo=vec2(uv.x+${center/(2*Math.PI)},lat/PI+.5);
      // Bend each parallel into an arc, shrinking its radius toward the poles.
      float k=max(.00001,p);
      float a=k*lon;
      float r=mix(1.,max(0.,cos(lat)),p);
      float x=r*sin(a)/k;
      float s=sin(.5*a);
      float z=r*(p-2.*s*s/k);
      float y=mix(m-.26,sin(lat),p);
      N=normalMatrix*vec3(sin(a)*cos(p*lat),sin(p*lat),cos(a)*cos(p*lat));
      gl_Position=projectionMatrix*modelViewMatrix*vec4(x,y,z,1.);
    }`,
  fragmentShader:`
    uniform sampler2D atlas;
    varying vec2 geo;
    varying vec3 N;
    void main(){
      vec3 n=normalize(N);
      vec3 base=texture2D(atlas,geo).rgb;
      float light=dot(n,normalize(vec3(-.45,.65,1.)));
      float rim=pow(1.-clamp(n.z,0.,1.),4.);
      gl_FragColor=vec4(mix(base*(.74+.32*light),vec3(.69,.93,1.),rim*.7),1.);
    }`
})
const earth=new THREE.Mesh(new THREE.PlaneGeometry(1,1,480,240),material)
scene.add(earth)
const slider=document.querySelector('input')
let time=0, playing=false, last=0
function draw(){
  const p=progress.value=ease((time-8.6)/8)
  const turn=ease((time-16.6)/3.2)
  const tilt=.47*p**3+.77*turn
  const shift=.80*turn
  camera.position.set(shift,10*Math.sin(tilt),10*Math.cos(tilt))
  camera.lookAt(shift,0,0)
  camera.zoom=.9/(1.84-.84*p+.16*Math.sin(Math.PI*p))
  camera.updateProjectionMatrix()
  // The first eight seconds change only the annotation layer.
  if(draw.previous!==p || draw.turn!==turn)renderer.render(scene,camera)
  draw.previous=p; draw.turn=turn
  overlay(time,p,camera,turn)
  slider.value=time
  document.querySelector('output').textContent=time.toFixed(1)+' / 30.0 秒'
}
let pending
function frame(now){
  if(!playing)return
  time=Math.min(30,time+Math.max(0,now-last)/1000)
  last=now
  draw()
  if(time===30)playing=false
  else pending=requestAnimationFrame(frame)
}
function play(){
  if(time===30)time=0
  if(!playing){
    cancelAnimationFrame(pending)
    playing=true
    last=performance.now()
    pending=requestAnimationFrame(frame)
  }
}
function restart(){playing=false;time=0;draw();play()}
function toggle(){document.body.classList.toggle('clean')}
document.querySelector('#play').onclick=play
document.querySelector('#pause').onclick=()=>playing=false
document.querySelector('#restart').onclick=restart
document.querySelector('#hide').onclick=toggle
canvas.onclick=toggle
slider.oninput=()=>{time=+slider.value;draw()}
window.onkeydown=e=>{
  if(e.repeat)return
  if(e.code==='KeyH')toggle()
  if(e.code==='KeyR')restart()
  if(e.code==='Space'){e.preventDefault();if(playing)playing=false;else play()}
}
draw()
const options=new URLSearchParams(location.search)
if(options.has('record'))toggle()
if(options.has('autoplay'))play()
