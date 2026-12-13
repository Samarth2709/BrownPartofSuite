import { Float32BufferAttribute, Vector2, Vector3 } from 'three'
import { group, mat } from '../kit.js'
import { sheet } from '../common/forms.js'

const { sin, cos, floor, exp } = Math
const bell = x => exp(-x*x)

// Work in the cover's own grid. Use the same diagonal as sheet() so even
// the short spans between stations land on the actual triangles of the bed.
function support(cover, crosswise, width, length) {
  const p = cover.attributes.position, stride = cover.index.getX(2)
  const at = i => new Vector3().fromBufferAttribute(p,i)
  return (u,v) => {
    const x = crosswise ? 15+width*u : 25-length*v
    const z = crosswise ? 17-length*v : 18-width*u
    let i = floor(x)*stride+floor(z), a = x-floor(x), b = z-floor(z), step = 1
    if (a+b>1) {
      i += stride+1
      a = 1-a
      b = 1-b
      step = -1
    }
    return at(i).multiplyScalar(1-a-b)
      .addScaledVector(at(i+stride*step),a).addScaledVector(at(i+step),b)
  }
}

// Trace the free hem down into the shadow of the lap, then come back
// out over the lower leaf. The opposite edge makes one continuous turn.
// Height (mm), fraction of lap setback, insets at lip, spine and ends, tone.
const turns = [
  [38,   1,  0,  10, 5, 1],
  [36.5, 1, -5,   3, 0, 1.03],
  [33,   1, -8,  -2,-3, 1.04],
  [29,   1, -8,  -6,-3, .98],
  [26,   1, -5,  -9, 0, .88],
  [24,   1,  1, -10, 5, .69],
  [23,   1,  5, -11, 8, .46],
  [21.5, 1,  5, -11.5,8, .44],
  [20.5, 1,  2, -12, 5, .56],
  [20,  .8,  1, -12, 2, .83],
  [19,  .5,  0, -12, 0, .95],
  [18,  .2,  0, -12,-2, .99],
  [17,   0,  1, -12,-3, 1],
  [15,   0, -5, -11,-5, 1.02],
  [12,   0, -8,  -9,-6, 1],
  [ 7,   0, -8,  -7,-5, .94],
  [ 3,   0, -5,  -4,-3, .81],
  [ 0,   0,  0,   0, 0, .65]
]

// Keep every support edge, with two tighter rows for the pressed hem.
function stations(n) {
  return [0,.36/n,.71/n,...Array.from({length:n-1},(_,i)=>(i+1)/n),1-.71/n,1-.36/n,1]
}

// Build after duvet(). Both placements are inferred, in bedroom coordinates.
export function foldedThrow(parent,id) {
  if (id!=='B' && id!=='E') return
  const cover = parent.getObjectByName('Washed cotton cover')
  if (!cover) return
  const crosswise = id==='B', width = crosswise ? 8 : 10, length = crosswise ? 13 : 11
  const sample = support(cover.geometry,crosswise,width,length)
  const g = group(parent,'Folded cotton throw · '+id)
  const cloth = mat('cotton',{
    color:crosswise ? 0xb5a995 : 0x858b82, roughness:.97,
    normalScale:new Vector2(.89,.89), vertexColors:true
  })
  const us = stations(3*width), vs = stations(2*length)
  const n = us.length-1, k = vs.length-1, colors = []
  const phase = crosswise ? .4 : 3.1

  function weave(i,j,arc) {
    return [.37*us[i]+(2*us[i]-1)*arc,.56*vs[j]+(2*vs[j]-1)*arc]
  }

  function point(i,j,row) {
    const u = us[i], v = vs[j], s = 2*u-1, t = 2*v-1
    const [h,lap,lip,spine,end,tone] = turns[row]
    const setback = crosswise ? 58+16*t+6*sin(8*v) : 35-11*t+4*cos(12*v)
    const round = 7*Math.sqrt(h/38)
    const dx = (1-u)*(lip+lap*setback)-u*spine-round*s*t**16
    const dz = -t*(end+round*s**16)+h/38*(5*s+3*sin(9*u+phase))
    const a = u+dx/420, b = v+dz/560, p = sample(a,b)

    // A little bias in the top leaf, with a pinch running in from one end.
    const pull = crosswise ? a-.28-.31*b : a-.74+.18*b+.06*sin(6*b)
    const tuck = bell(pull/.06)*bell((b-(crosswise ? .11 : .78))/.32)
    const wave = sin(17*a+4*b+phase)+.52*cos(22*b-8*a)+.32*sin(35*a+13*b)
    const loft = 1+.067*wave-.15*tuck-.09*t**8+.06*cos(7*b+phase)
    const hem = !row && (i===2 || j===2 || j===k-2)
    // Let the upper layers soften the short creases in the supporting cloth.
    p.y += h*.001*loft + .38*(.701-p.y)*h/38 - (hem ? .0012 : 0)
    const shade = (1+(tone-1)*(1-u**5))*(hem ? .82 : 1)*(1+.018*wave-.06*tuck)
    colors.push(shade,shade,shade)
    return [p.x,p.y,p.z]
  }

  const obj = sheet(g,cloth,n,k,(_,__,i,j)=>[...point(i,j,0),...weave(i,j,0)])
  obj.name = crosswise ? 'Oatmeal · broad return' : 'Grey sage · turned aisle hem'
  const geo = obj.geometry, {position,uv} = geo.attributes
  const pos = [...position.array], tex = [...uv.array], faces = [...geo.index.array]
  const edge = [], stride = n+1
  for (let i=0;i<n;i++) edge.push(i)
  for (let j=0;j<k;j++) edge.push(j*stride+n)
  for (let i=n;i>0;i--) edge.push(k*stride+i)
  for (let j=k;j>0;j--) edge.push(j*stride)

  // Share the upper edge with the face. Stop at the exact duvet boundary
  // so there is no second coplanar surface under the throw.
  let prev = edge
  const arc = new Float32Array(edge.length), contact = new Map()
  for (let row=1;row<turns.length;row++) {
    const next = edge.map((index,l)=>{
      let i = index%stride, j = floor(index/stride)
      // Collapse the last ring onto the original vertices, sharing whole
      // edges with the cover even after Float32 conversion.
      if (row===turns.length-1) {
        i = us.indexOf(Math.round(us[i]*width)/width)
        j = vs.indexOf(Math.round(vs[j]*length)/length)
        l = edge.indexOf(j*stride+i)
        if (contact.has(l)) return contact.get(l)
        contact.set(l,pos.length/3)
      }
      const a = prev[l]*3
      const [x,y,z] = point(i,j,row)
      arc[l] += Math.hypot(x-pos[a],y-pos[a+1],z-pos[a+2])
      pos.push(x,y,z)
      tex.push(...weave(i,j,arc[l]))
      return pos.length/3-1
    })
    for (let l=0;l<edge.length;l++) {
      const r = (l+1)%edge.length
      faces.push(prev[l],next[l],prev[r])
      if (next[l]!==next[r]) faces.push(prev[r],next[l],next[r])
    }
    prev = next
  }
  geo.setIndex(faces)
  geo.setAttribute('position',new Float32BufferAttribute(pos,3))
  geo.setAttribute('uv',new Float32BufferAttribute(tex,2))
  geo.setAttribute('color',new Float32BufferAttribute(colors,3))
  geo.deleteAttribute('normal')
  geo.computeVertexNormals()
  return g
}
