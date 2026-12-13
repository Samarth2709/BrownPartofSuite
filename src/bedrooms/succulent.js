import { BufferGeometry, Color, Float32BufferAttribute } from 'three'
import { group, mat, mesh } from '../kit.js'
import { disc, seeded, sheet, tau, turn } from '../common/forms.js'

const { cos, sin, atan, hypot, PI } = Math

// Millimetre profile. The rib crests and rolled lip share a tangent, so
// several rings bear on the enamel when the pot is lying on its side.
const slope = .16, radius = h => 20 + h*slope
function planter(p) {
  const profile = [
    [13,1.4], [15,1.4], [16.3,0], [18,0], [19,.7],
    [19.2,2.6], [18.95,2.9], [19.45,3.3]
  ]
  for (let h=6; h<=36; h+=6) {
    profile.push([radius(h),h], [radius(h+2)-.34,h+2], [radius(h+3)-.95,h+3])
  }
  profile.push([radius(41)-.24,41], [radius(43),43], [26.48,44.2],
    [25.52,44.85], [24.46,44.84], [23.55,44.1], [23.12,43], [22.4,37])
  const glaze = mat('porcelain', { color:0xf6f5ef, roughness:.275 })
  turn(p,glaze,0,0,0,profile.map(([r,h]) => [r*.001,h*.001]),24).name = 'Ribbed glaze and rolled rim'
  disc(p,mat(0xdcd7ca, {roughness:.71}),0,.00128,0,.0133,.001,20)
    .name = 'Recessed bisque foot'

  // A compact plug inside the rim, with uneven crumbs of bark and perlite.
  const random = seeded(639), colors = []
  const heights = Array.from({length:5},() => Array.from({length:24},random))
  const soil = sheet(p,mat('cork',{color:0x6f5743,vertexColors:true}),24,4,(u,v,i,j) => {
    const r = [.0231,.0203,.015,.010,.002][j]
    const x = r*sin(tau*u), z = r*cos(tau*u)
    const grain = heights[j][i%24]
    const c = grain>.94 ? 2.6 : .31+grain*.68
    colors.push(c,c,c)
    return [x,.0409 + (grain-.5)*.0014 + .001*v,z,x,z]
  },1,1,true)
  soil.geometry.setAttribute('color',new Float32BufferAttribute(colors,3))
  soil.name = 'Potting mix'
  disc(p,0x6b823e,0,.0398,0,.004,.013,10,.0028).name = 'Rootstock'
}

// Each blade is a closed, fleshy spoon. Its cross-sections follow the
// changing tangent into the curved tip, with a cupped upper face and keel.
function rosette(p, whorls, translucent) {
  const xyz = [], rgb = [], uv = [], index = []
  const random = seeded(translucent ? 181 : 343)
  const sides = 8
  const sections = [[.09,.34],[.26,.62],[.45,.88],[.63,1],[.79,.92],[.9,.62],[.966,.29]]
  function leaf(a, root, spread, rise, width, curl) {
    const base = new Color(0x426847)
    const green = new Color(translucent ? 0x9dc77f : 0x7eae7c).multiplyScalar(.82+.29*random())
    const tip = new Color(random()>.75 ? 0xd7c37d : 0xc2d991)
    const lean = (random()-.5)*.22
    const start = xyz.length/3
    function vertex(t,w,i) {
      const angle = a + lean*t*t, c = cos(angle), s = sin(angle)
      const radial = root + spread*t + curl*t*(1-t)
      const height = 40 + rise*t + 2.6*t*(1-t)
      const dr = spread + curl*(1-2*t), dh = rise + 2.6*(1-2*t)
      const u = tau*i/sides, edge = sin(u), face = cos(u)
      const across = width*w*edge
      const offset = width*w*(face*(face>0 ? .32 : .51) + .19*edge*edge)/hypot(dr,dh)
      const r = radial - dh*offset
      xyz.push((c*r-s*across)*.001,(height+dr*offset)*.001,(s*r+c*across)*.001)
      uv.push(across*.001,t*hypot(spread,rise)*.001)
      const light = .77+.23*Math.max(0,face)+.18*edge*edge
      const color = base.clone().lerp(green,Math.min(1,t*1.44))
        .lerp(tip,.18*edge*edge*t + .76*t**11).multiplyScalar(light)
      rgb.push(color.r,color.g,color.b)
      if (translucent) rgb.push(1-.22*t**4-.10*edge*edge*t)
    }
    vertex(0,0,0)
    for (const [t,w] of sections) {
      const row = xyz.length/3
      for (let i=0; i<sides; i++) {
        vertex(t,w,i)
        const k = row+i, next = row+(i+1)%sides
        if (row===start+1) index.push(start,next,k)
        else index.push(k-sides,next-sides,k,k,next-sides,next)
      }
    }
    const end = xyz.length/3
    vertex(1,0,0)
    for (let i=0; i<sides; i++) index.push(end-sides+i,end-sides+(i+1)%sides,end)
  }
  for (const [count,phase,root,spread,rise,width,curl] of whorls) {
    for (let i=0; i<count; i++) {
      const varied = v => v*(.90+.18*random())
      leaf(phase+tau*i/count+.11*(random()-.5),root,varied(spread),
        varied(rise),varied(width),varied(curl))
    }
  }
  const geo = new BufferGeometry()
  geo.setAttribute('position',new Float32BufferAttribute(xyz,3))
  geo.setAttribute('color',new Float32BufferAttribute(rgb,translucent ? 4 : 3))
  geo.setAttribute('uv',new Float32BufferAttribute(uv,2))
  geo.setIndex(index)
  geo.computeVertexNormals()
  const wax = mat(0xffffff,{vertexColors:true,roughness:.48,transparent:translucent})
  mesh(p,wax,geo).name = translucent ? 'Translucent new growth' : 'Sage outer rosette'
}

export function succulent(parent,id) {
  if (id !== 'D') return
  const tilt = atan(slope)
  const p = group(parent,'Fallen succulent · D',.410,.655+.020*cos(tilt),1.091,.39)
  const pot = group(p,'Miniature planter')
  pot.rotation.z = tilt-PI/2
  planter(pot)
  // Thick outer leaves carry the baked shadows. Young leaves thin out
  // towards their margins, which transmit a little of the light behind.
  rosette(pot,[[8,.18,6.4,18.3,17,7.3,24]],false)
  rosette(pot,[[6,.56,4.5,12,26,6.2,19],[4,.15,2.3,5.5,32,4.4,12],
    [2,1.4,.6,1.4,34,2.9,6]],true)
  return p
}
