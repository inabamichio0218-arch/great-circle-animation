export function ease(x){
  const t=Math.max(0,Math.min(1,x))
  return t*t*(3-2*t)
}

// Camera and deformation are a pure function of timeline time, including seeks.
export function frameCamera(camera,time){
  const p=ease((time-8.6)/8)
  const turn=ease((time-16.6)/3.2)
  const arc=Math.sin(Math.PI*p)
  const yaw=.32*arc
  const tilt=.14*arc+.56*p*p+.68*turn
  const shift=.77*turn
  const reach=10*Math.cos(tilt)
  camera.position.set(shift+reach*Math.sin(yaw),10*Math.sin(tilt),reach*Math.cos(yaw))
  camera.lookAt(shift,0,0)
  camera.zoom=(.92+.043*p-.055*turn)/(1.84-.84*p+.22*arc)
  camera.updateProjectionMatrix()
  camera.updateMatrixWorld()
  return {p,turn}
}
