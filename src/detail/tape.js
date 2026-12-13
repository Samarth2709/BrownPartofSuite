import * as T from 'three'
import {group, mat} from '../kit.js'
import {sheet, tau} from '../common/forms.js'

const {sin,cos,sqrt}=Math
const sides=60, rim=49.65
// Radians before the seam, lift in mm and normal tilt at the pressed end.
const lap=[[.016,.04,-.10],[.008,.14,.14],[.003,0,.25],[0,0,0]]

// One shallow ridge per turn of film. The cut face advances by a single
// ply across the UV seam so the ridges follow the winding into the core.
function winding() {
  const data=new Uint8Array(32*4)
  for(let j=0;j<32;j++){
    const a=tau*(j+.5)/32, slope=.15*sin(a)+.06*sin(2*a)
    data.set([128,128+127*slope,128+127*sqrt(1-slope*slope),255],4*j)
  }
  const normal=new T.DataTexture(data,1,32)
  normal.name='Tape · wound film edges'
  normal.wrapS=normal.wrapT=T.RepeatWrapping
  normal.magFilter=T.LinearFilter
  normal.minFilter=T.LinearMipmapLinearFilter
  normal.generateMipmaps=true
  normal.anisotropy=4
  normal.needsUpdate=true
  return mat(0xede5d4,{roughness:.46,normalMap:normal})
}

// Radius and height in mm, then normal elevation in degrees. Use the
// same angular samples on all three surfaces, including the short lap.
function band(g,name,material,profile,cut=false) {
  const normals=[]
  const scale=.001*Math.max(...profile.map(([r])=>r))
  let arc=0
  const part=sheet(g,material,sides+lap.length-1,profile.length-1,(u,v,i,j)=>{
    const [radius,y,angle]=profile[j]
    if(i===0 && j)arc+=Math.hypot(radius-profile[j-1][0],y-profile[j-1][1])
    const end=lap[i-sides]
    const t=end ? tau-end[0] : tau*i/sides
    const a=t+.36, b=angle*tau/360
    const outer=end && radius>=rim
    const r=radius+(outer ? end[1] : 0)
    const n=a+(outer ? end[2]*cos(b) : 0)
    normals.push(sin(n)*cos(b),sin(b),cos(n)*cos(b))
    return [r*sin(a)*.001,y*.001,r*cos(a)*.001,t*scale,
      cut ? (50-r)/.09+t/tau : arc*.001]
  })
  part.geometry.setAttribute('normal',new T.Float32BufferAttribute(normals,3))
  part.name=name
}

let edge
export function tape(s) {
  const g=group(s,'Packing tape',.145,0,.047)
  band(g,'Satin outer wrap',mat('plastic',{color:0xe7dcc5,roughness:.29}),[
    [39.5,0,-90],[rim,0,-90],[50,.35,0],[50,47.65,0],[49.9,47.9,45],[rim,48,90]
  ])
  band(g,'Spiral cut face',edge??=winding(),[
    [rim,48,90],[40,48,90],[39.5,47.83,106]
  ],true)
  band(g,'Pressed paper core',mat('cardboard',{color:0xb9ac96,roughness:.84}),[
    [39.5,47.83,61],[39.3,47.95,90],[37.3,47.95,90],[37,47.65,180],
    [37,.3,180],[37.3,0,270],[39.5,0,270]
  ])
  return g
}
