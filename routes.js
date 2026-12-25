import { Vector3 } from 'three'

const rad = Math.PI / 180
export const radius = 6371.0088
export const center = 210 * rad
export const merc = lat => Math.asinh(Math.tan(lat))
export const inverse = m => Math.atan(Math.sinh(m))

// Radians relative to the Pacific-centred map. Keep longitudes continuous.
function airport(lat, lon) {
  const x = lon * rad - center
  return [Math.atan2(Math.sin(x), Math.cos(x)), lat * rad]
}
export const kix = airport(34.427299, 135.244003)
export const jfk = airport(40.639447, -73.779317)
export function unit([lon,lat]) {
  return new Vector3(Math.sin(lon)*Math.cos(lat), Math.sin(lat), Math.cos(lon)*Math.cos(lat))
}
const a = unit(kix), b = unit(jfk)
const angle = a.angleTo(b)
const dLon = jfk[0]-kix[0], dLat = jfk[1]-kix[1]
const dM = merc(jfk[1])-merc(kix[1])
export const greatKm = radius * angle
export const rhumbKm = radius * Math.hypot(dLat, dLon*dLat/dM)

export function great(t) {
  const v = a.clone().multiplyScalar(Math.sin((1-t)*angle))
    .addScaledVector(b, Math.sin(t*angle)).divideScalar(Math.sin(angle))
  return [Math.atan2(v.x,v.z), Math.atan2(v.y,Math.hypot(v.x,v.z))]
}
export function rhumb(t) {
  return [kix[0]+dLon*t, inverse(merc(kix[1])+dM*t)]
}
