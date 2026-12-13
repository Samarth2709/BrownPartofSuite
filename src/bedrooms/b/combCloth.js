import { BufferGeometry, Float32BufferAttribute } from 'three'
import { group, mat, mesh, pipe, uv } from '../../kit.js'
import { sheet } from '../../common/forms.js'
import { cloth } from './finishes.js'

const { abs, cos, exp, hypot, max, min, sin, PI } = Math
const bell = t => exp(-t*t)
const yaw = .345
// Millimetres relative to the centre of the folded fabric on the maple top.
const tipX = -113, tipZ = -159, halfLength = 124, thickness = 6

// Sweep the moulding and the two colours of the teeth in batches. The ends
// of the red inserts and the dark rounded tips share a section.
function moulding(parent, material, name) {
  const pos = [], index = []
  return {
    sweep(rings, closeStart = true, closeEnd = true) {
      const n = rings[0].length
      // Keep the flat cut across the root from skewing the long side normals.
      const cap = pos.length/3
      if (closeStart) for (const [x,y,z] of rings[0]) pos.push(x/1000,y/1000,(z-halfLength)/1000)
      const first = pos.length/3
      for (const ring of rings) {
        const start = pos.length/3
        for (let i = 0; i < n; i++) {
          const [x,y,z] = ring[i]
          pos.push(x/1000,y/1000,(z-halfLength)/1000)
          if (start === first) continue
          const a = start+i, b = start+(i+1)%n
          index.push(a-n,b-n,a, a,b-n,b)
        }
      }
      const end = pos.length/3-n
      for (let i = 1; i < n-1; i++) {
        if (closeStart) index.push(cap,cap+i+1,cap+i)
        if (closeEnd) index.push(end,end+i,end+i+1)
      }
    },
    finish() {
      const g = new BufferGeometry()
      g.setAttribute('position',new Float32BufferAttribute(pos,3))
      g.setIndex(index)
      mesh(parent,material,uv(g)).name = name
    }
  }
}

function tailComb(p) {
  const c = group(p,'Red and black tail comb',
    (tipX+halfLength*sin(yaw))/1000,0,(tipZ+halfLength*cos(yaw))/1000,yaw)
  const black = mat('plastic',{color:0x19171c,roughness:.29})
  const red = mat('plastic',{color:0xc02920,roughness:.335})
  const spine = moulding(c,black,'Tapered parting tail and rounded spine')
  const teeth = moulding(c,red,'Crimson comb teeth')
  const tips = moulding(c,black,'Dark tooth tips and flared end guards')
  // Flat lands above and below the grip, with a softly bevelled shoulder.
  const profile = [[1,0],[.94,.69],[.73,1],[-.73,1],[-.94,.69],[-1,0],
    [-.94,-.69],[-.73,-1],[.73,-1],[.94,-.69]]
  spine.sweep([
    [0,.18,.16],[.5,.51,.47],[19,1.04,.88],[72,2.53,1.88],
    [94,3.25,2.6],[100,3.65,2.92],[104,4.22,3],[108,5.05,3],
    [125,4.92,3],[195,4.72,3],[241,4.91,3],[245,4.81,3],
    [247,3.6,2.6],[248,1.97,1.66]
  ].map(([z,w,h])=>profile.map(([x,y])=>[w*x,3+h*y,z])))
  spine.finish()

  for (let i = -1; i <= 29; i++) {
    const guard = i < 0 || i === 29
    const z = 113.7+4.5*i
    const length = guard ? 20.5 : 18.75+.55*sin(i*PI/28)
    const ring = (reach,r,depth) => Array.from({length:6},(_,j)=>{
      const a = j*PI/3
      return [-reach,3+r*sin(a),z+depth*cos(a)-.52*(reach/length)**2]
    })
    const root = ring(4.35,guard ? 2.15 : 1.39,guard ? 2.26 : 1.54)
    const neck = ring(length-4.25,guard ? 1.4 : .87,guard ? 1.25 : .74)
    const point = ring(length-.48,guard ? .94 : .59,guard ? .87 : .49)
    const end = ring(length,.31,.25)
    if (guard) tips.sweep([root,neck,point,end])
    else {
      teeth.sweep([root,neck],true,false)
      tips.sweep([neck,point,end],false,true)
    }
  }
  teeth.finish()
  tips.finish()
}

// Left, middle and right X/Z pairs from the loose pointed corner back to
// the wide folded end. The extra lobe at the left peeks out beside the comb.
const stations = [
  [76,-123, 79,-124, 81,-123], [65,-111, 75,-113, 81,-114],
  [45,-99, 65,-97, 78,-98], [32,-86, 54,-82, 75,-81],
  [22,-63, 45,-67, 70,-65], [13,-45, 36,-51, 65,-46],
  [-5,-29, 25,-34, 61,-28], [-21,-19, 10,-12, 57,-9],
  [-38,-23, -1,2, 53,6], [-47,-17, -10,12, 47,20],
  [-71,13, -19,21, 44,35], [-82,30, -24,31, 45,50],
  [-86,53, -21,48, 47,65], [-81,75, -17,64, 49,81],
  [-63,92, -14,82, 46,94], [-48,99, -10,99, 37,102],
  [-33,103, -4,108, 22,106]
]

function basePoint(i,j) {
  const k = Math.floor(j/2), b = stations[k]
  const row = j%2 ? b.map((x,l)=>{
    const a = stations[max(0,k-1)], c = stations[k+1], d = stations[min(16,k+2)]
    return (9*(x+c[l])-a[l]-d[l])/16
  }) : b
  const s = i/8-1
  const arc = l => row[l+2]+.5*s*(row[l+4]-row[l]+s*(row[l+4]+row[l]-2*row[l+2]))
  const x = arc(0), z = arc(1)
  // Distance across the comb. Leave a flat seat on its spine and let the
  // underside descend onto the dresser beyond both edges of the teeth.
  const cross = (x-tipX)*cos(yaw)-(z-tipZ)*sin(yaw)
  const along = (x-tipX)*sin(yaw)+(z-tipZ)*cos(yaw)
  const off = max(0,cross-20,-cross-31,along-265)
  const rest = thickness*max(0,1-off/20)
  const corner = min(1,j/5)*bell((j-7)/6)
  const pinch = bell((s+.41-.16*sin(j*.54))/.14)
  const ridge = corner*(7.1*bell((s-.17)/.46)-2.7*pinch)
  const slack = (1-s**4)*sin(j*PI/32)
  const lo = rest+max(0,.63*ridge-1.2)
  const hi = lo+1.9+max(0,ridge)+slack*(6+2.1*sin(s*8+j*.41)+1.9*cos(j*.72))
  return {x,z,lo,hi}
}

// Successive turns share the grid of the layer beneath. Matching diagonals
// keep the contact patches seated even where the lower layer is wrinkled.
function panel(p,material,name,n,m,point) {
  const rows = Array.from({length:m+1},(_,j)=>Array.from({length:n+1},(_,i)=>point(i,j)))
  function vertex(i,j,top) {
    const {x,z,lo,hi} = rows[j][i]
    return [x/1000,(top ? hi : lo)/1000,z/1000,x/1000,z/1000]
  }
  sheet(p,material,m,n,(_,__,j,i)=>vertex(i,j,true)).name = name
  sheet(p,material,n,m,(_,__,i,j)=>vertex(i,j,false)).name = name+' underside'
  const edge = []
  for (let i = 0; i < n; i++) edge.push(rows[0][i])
  for (let j = 0; j < m; j++) edge.push(rows[j][n])
  for (let i = n; i > 0; i--) edge.push(rows[m][i])
  for (let j = m; j > 0; j--) edge.push(rows[j][0])
  const count = edge.length, length = [0]
  for (let i = 0; i < count; i++) {
    const a = edge[i], b = edge[(i+1)%count]
    length.push(length[i]+hypot(a.x-b.x,a.z-b.z))
  }
  sheet(p,material,count,3,(u,v,i)=>{
    const a = edge[i%count], b = edge[(i+count-1)%count], c = edge[(i+1)%count]
    const dx = c.x-b.x, dz = c.z-b.z
    const r = sin(PI*v)*min(1.45,.46*(a.hi-a.lo))/hypot(dx,dz)
    return [(a.x+dz*r)/1000,(a.hi+(a.lo-a.hi)*v)/1000,(a.z-dx*r)/1000,
      length[i]/1000,v*(a.hi-a.lo)/1000]
  },1,1,true).name = name+' rolled edge'
  return rows
}

function fabric(p) {
  const g = group(p,'Folded heather gray cloth')
  const knit = cloth(0x646776,'knit')
  const base = panel(g,cloth(0x5e616f,'knit'),'Loose corner and underfold',16,32,basePoint)
  const body = panel(g,knit,'Gathered fold over comb',13,16,(i,j)=>{
    const {x,z,hi:seat} = base[j+14][i+2]
    const u = i/13, v = j/16, puff = sin(u*PI)*sin(v*PI)
    const pinch = bell((u-.72+.25*v)/.082)
    const bunch = 7*bell((u-.84+.28*v)/.11)-6*pinch+3.7*sin(13*u+5*v)
    const turn = max(0,1-j/3)
    const lo = seat+max(0,5.4-2.7*min(i,j,13-i,16-j))+.6*max(0,bunch-3)+turn*2.1
    const hi = lo+2.6+16*puff**.59+(bunch+2.8*sin(18*v-3*u))*puff
    return {x,z:z+turn*(u*5-12*bell((u-.54)/.33)),lo,hi}
  })
  panel(g,knit,'Turned back lip',9,7,(i,j)=>{
    const {x,z,hi:seat} = body[j+8][i+1]
    const u = i/9, v = j/7
    const lo = seat+max(0,2.8-1.6*min(i,j,9-i,7-j))+max(0,4*bell((u-.47)/.34)*bell(v/.28)-.3)
    const hi = lo+2.1+sin(PI*u)*sin(PI*v)*(7.5+4*sin(10*u-4*v))
    const curl = max(0,1-j/2)
    return {x:x+curl*(5-8*u),z:z+curl*(2-11*bell((u-.56)/.36)),lo,hi}
  })
  const hem = base.slice(0,15).map(row=>{
    const {x,z,hi} = row[3]
    return [x/1000,hi/1000,z/1000]
  })
  pipe(g,cloth(0x717380,'knit'),hem,.00061,28,5).name = 'Raised stitching along loose hem'
}

export function combCloth(p) {
  const pair = group(p,'Comb and folded cloth on dresser',1.950,.655,2.300)
  tailComb(pair)
  fabric(pair)
  return pair
}
