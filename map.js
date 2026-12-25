import * as THREE from 'three'
import {feature,mesh} from 'topojson-client'
import atlas from 'world-atlas/countries-50m.json'

// Equirectangular texture. All layers share the same geographic UVs.
export function mapTexture(renderer){
  const canvas=document.createElement('canvas')
  canvas.width=4096
  canvas.height=2048
  const c=canvas.getContext('2d',{willReadFrequently:true})
  c.fillStyle='#76d7f6'
  c.fillRect(0,0,4096,2048)
  const path=(lines,grid=false)=>{
    c.beginPath()
    for(const line of lines){
      // Unwrap dateline crossings before planar filling, including Antarctica.
      let previous=line[0][0]
      const points=line.map(([x,y])=>{
        if(!grid)x+=360*Math.round((previous-x)/360)
        previous=x
        return [x,y]
      })
      const winding=previous-points[0][0]
      if(!grid && Math.abs(winding)>350 && line[0][1]<-60)
        points.push([previous,-90],[points[0][0],-90])
      const shifts=[0]
      if(points.some(([x])=>x>180))shifts.push(-360)
      if(points.some(([x])=>x< -180))shifts.push(360)
      for(const shift of shifts)points.forEach(([lon,lat],i)=>{
        lon+=shift
        const x=(lon+180)*4096/360, y=(90-lat)*2048/180
        if(!i) c.moveTo(x,y)
        else c.lineTo(x,y)
      })
    }
  }
  const stroke=(color,width)=>{
    c.strokeStyle=color
    c.lineWidth=width
    c.lineJoin='round'
    c.stroke()
  }
  const land=feature(atlas,atlas.objects.land).features[0].geometry
  c.fillStyle='#65cf77'
  for(const polygon of land.coordinates){
    path(polygon)
    c.fill('evenodd')
  }
  path(mesh(atlas,atlas.objects.countries,(a,b)=>a!==b).coordinates)
  stroke('#327959',2.4)
  path(land.coordinates.flat())
  stroke('#146977',3)
  const grid=[]
  for(let x=-180;x<=180;x+=15) grid.push([[x,-90],[x,90]])
  for(let y=-75;y<=75;y+=15) grid.push([[-180,y],[180,y]])
  path(grid,true)
  stroke('#18557766',2)
  path([[[-180,0],[180,0]]],true)
  stroke('#ffffffbb',3)
  const texture=new THREE.CanvasTexture(canvas)
  texture.wrapS=THREE.RepeatWrapping
  texture.anisotropy=Math.min(2,renderer.capabilities.getMaxAnisotropy())
  return texture
}
