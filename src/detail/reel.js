import * as T from 'three'
import { group, mat } from '../kit.js'
import { sheet, turn, pi, tau } from '../common/forms.js'

const { sin, cos, hypot, round, min, max } = Math
const sides = 48

function texture(name, data, w, h) {
  const t = new T.DataTexture(data, w, h)
  t.name = name
  t.wrapS = t.wrapT = T.RepeatWrapping
  t.magFilter = T.LinearFilter
  t.minFilter = T.LinearMipmapLinearFilter
  t.generateMipmaps = true
  t.anisotropy = 4
  t.needsUpdate = true
  return t
}

// The reusable spool has a diagonal field of small perforations. Leave a
// solid strip for the two filament catches at the lower left of the face.
let perforated
function faceMaterial() {
  if (perforated) return perforated
  const n = 256, shade = new Uint8Array(n*n*4), relief = new Uint8Array(n*n*4)
  for (let j=0; j<n; j++) for (let i=0; i<n; i++) {
    const x = ((i+.5)/n-.5)*200, y = ((j+.5)/n-.5)*200
    const u = -.8*x-.6*y, v = .6*x-.8*y
    const strip = u>0 && Math.abs(v)<9
    const dx = strip ? u-max(75,min(85,u)) : u-4*round(u/4)
    const dy = strip ? v-(v<0 ? -3.4 : 3.4) : v-4*round(v/4)
    const r = strip ? 1.8 : 1.36
    const d = hypot(dx,dy), k = 4*(j*n+i)
    const m = max(0,min(1,(r-d)*1.6+.5))
    const a = 255-(strip ? 172 : 91)*m
    shade.set([a,a,a,255],k)
    const slope = .84*max(0,1-Math.abs(r-d)/.68)
    const s = 127*slope/max(.001,d)
    relief.set([128+s*(.8*dx-.6*dy),128+s*(.6*dx+.8*dy),128+127*Math.sqrt(1-slope*slope),255],k)
  }
  const map = texture('Spool · recessed vents',shade,n,n)
  map.colorSpace = T.SRGBColorSpace
  perforated = mat(0xeeede7,{map,normalMap:texture('Spool · vent edges',relief,n,n),
    roughness:.41,userData:{bakeColor:0xd4d3ce}})
  return perforated
}

// Resolve individual 1.75 mm strands with a repeating cylindrical normal
// map. The larger changes in winding radius are part of the silhouette.
let strand
function winding(g, radius, axis) {
  if (!strand) {
    const data = new Uint8Array(32*4)
    for (let j=0; j<32; j++) {
      const t = .81*((j+.5)/16-1)
      data.set([128,128+127*t,128+127*Math.sqrt(1-t*t),255],4*j)
    }
    strand = texture('PLA · strand profile',data,1,32)
  }
  const filament = mat(axis ? 0xd3d3cf : 0xf5f3ef,{roughness:.31,normalMap:strand})
  sheet(g,filament,sides,16,(u,v,i,j)=>{
    const a = tau*u, shoulder = j===0 || j===16
    const r = shoulder ? radius-.002 : radius+.00045*cos(j*2.8+.6*sin(a))+.00028*sin(3*a+j)
    return [r*sin(a),.064*v-.032,r*cos(a),u,36*v-u]
  },1,1,true).name = 'Layered PLA winding'
}

export function reel(p,x,y,z,axis=false) {
  const g = group(p,'Filament reel',x,y,z)
  if (axis) g.rotation.x = pi/2
  const shell = mat(axis ? 0xeae9e3 : 0x21242b,{roughness:.36})
  const face = axis ? faceMaterial() : mat('paper',{color:0xe0e0d9})
  const radius = axis ? .076 : .058
  winding(g,radius,axis)

  // Each flange meets the pack at its shoulder. The raised outer lips
  // support the loose reel on the sill, clear of the inset paper label.
  for (const sign of [-1,1]) {
    const end = group(g,'Spool flange')
    if (sign<0) end.rotation.x = pi
    turn(end,shell,0,0,0,[
      [radius-.002,.032],[.0972,.032],[.098,.0328],[.098,.0362],
      [.0972,.037],[.092,.037],[.0908,.0358]
    ],sides)
    sheet(end,face,sides,1,(u,v)=>{
      const r = v ? .046 : .0908, x = r*sin(tau*u), z = r*cos(tau*u)
      return axis ? [x,.0358,z,.5+5*x,.5-5*z] : [x,.0358,z,x,-z]
    },1,1,true)
    const hub = [
      [.046,.0358],[.0446,.0368],[.0425,.0368],[.040,.0342],
      [.024,.0342],[.022,.0322]
    ]
    if (axis) hub.push([.022,.014])
    turn(end,shell,0,0,0,hub,sides)
  }
  if (axis) {
    turn(g,mat(0x292b30,{roughness:.47}),0,0,0,[
      [.022,.014],[.021,.015],[.012,.015],[.011,.014],
      [.011,-.014],[.012,-.015],[.021,-.015],[.022,-.014]
    ],sides).name = 'Recessed axle reducer'
  } else turn(g,shell,0,0,0,[[.022,.0322],[.022,-.0322]],sides)
  return g
}
