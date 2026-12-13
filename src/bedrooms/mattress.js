import {bedLift} from './bearing.js'
import * as T from 'three'
import { mat, mesh } from '../kit.js'
import { pi, seeded } from '../common/forms.js'

// Pattern coordinates in mm, including the radii of the rolled edges. Convert
// positions and both fabric coordinates to metres together at the mesh boundary.
const cotton = { A:0xcbd0cc, B:0xe2dacf, C:0xfdf0d4, D:0xe3bba9, E:0xbec9d1, F:0xd9d2c7 }
const { exp, hypot, min, max, abs } = Math
const bell = t => exp(-t*t)
const random=seeded(916)
const variation=Array.from({length:4096},()=>random()*2-1)
function drift(x,z) {
  const i=Math.floor(x), j=Math.floor(z), k=i+64*j
  const mix=(a,b,t)=>a+(b-a)*t*t*(3-2*t)
  const row=m=>mix(variation[m&4095],variation[(m+1)&4095],x-i)
  return mix(row(k),row(k+64),z-j)
}

// Start/end on the bed, bow, change of bend, half width and signed relief.
// The first three groups follow the fork at mid-bed, the fan below the duvet,
// and the pull towards the nightstand in the 2:46.5 view. Leave the foot taut.
const peach = [
  [1725,464,1416,1018,  9,-71,19, 3.8],
  [1616,606,1373, 912,-18, 29,12,-3.2],
  [1614,712,1475, 976, 11,-28,15, 2.9],
  [1515,813,1378, 830, 12, 11,10, 2.1],
  [1444,848,1402,1020,-29, 19,13, 4.4],
  [1557,373,1349, 695, 14, 32,14,-2.8],
  [1492,376,1323, 732, 13,-22,12, 3.8],
  [1400,406,1264, 702, 15,-22,15, 4.2],
  [1351,402,1172, 579,-34,  6,17, 2.9],
  [1270,448,1111, 486,-16, 12,12,-2.5],
  [1428,716,1054, 829, -8, 36,14,-2.4],
  [1412,761,1193, 823,-20,-10,12, 1.9],
  [1077,381,1228, 779, -6,-39,17, 3.3],
  [1109,585,1171, 823, -3, 18,11,-3.6],
  [1041,491,1129, 887, 18,-41,18, 3.7],
  [ 985,528,1086, 798, 29,-17,12, 2.9],
  [ 945,563, 823, 697,-26, 11,14,-2.7],
  [ 775,429, 839, 728, -8,-28,18, 3.5],
  [ 741,624, 925, 857, 13, 32,15,-3.2],
  [ 898,713,1060, 965, -8, 26,19, 3.1],
  [ 659,821,1182,1008,-25, 14,20, 4.1],
  [ 714,887,1080,1031,-16,-10,15, 3.6],
  [ 661,870, 967, 907,-11, 22,13,-2.8],
  [ 859,826, 989, 755, 22, -7,11, 2.3],
  [1177,728,1321, 667,-23, 13,14,-2.8],
  [1666,531,1522, 640, 19, 12,12,-2.1],
  [1530,878,1190, 969, 13,-23,17, 2.6],
  [1424,948,1316, 896, -9, 12,13,-2.3],
  [ 534,965, 851, 862, -6,  9,12,-2.4],
  [ 385,969, 683, 820, 14,-23,21, 2.5],
  [2373,993,2158, 752, -5, 19,14, 3.5],
  [2385,956,2131, 697, 18, 14,18, 2.3],
  [2213,876,1619, 999, -4, 22,18, 2.7],
  [2056,874,1736, 952, 10, -5,12,-1.7]
]
const ivory = [
  [395,946,730,722, -17,21,25,2.5], [585,965,894,852, 18,-9,21,-2],
  [823,1013,1214,749, -32,26,24,2.8], [978,1005,1325,882, 12,22,20,-2.2],
  [1337,994,1625,714, -21,15,23,2.4], [2380,972,2055,754, 24,10,26,2.3]
]

// Pulls climbing the front skirt, in X/Y pattern coordinates.
const skirt = [
  [ 409,536, 886,638, 18, 12,16, 5], [ 422,593, 739,636,  7,-10,13,-4],
  [ 645,622,1216,551,-14, 15,18, 5], [ 789,663,1240,593, -8, 14,14,-5],
  [1482,655,1191,614,  9,-14,17, 5], [2147,626,1332,532, 12,-23,20,-4],
  [2373,641,1916,564, 10,  5,12, 5], [2371,580,2012,529, 14, -8,15,-5]
].map(crease)

function crease([x,z,u,v,bow,turn,width,height]) {
  const length=hypot(u-x,v-z), dx=(u-x)/length, dz=(v-z)/length
  // Uneven tension along the bias. A long fold can go slack and open
  // again or narrow into small kinks as it approaches a tight corner.
  const offset=t=>4*t*(1-t)*(bow+turn*(2*t-1)+width*.49*drift((x+t*length)/54,z/21))
  return {
    // Supply samples down the crest and the narrow tucked side. These
    // follow the same arc as the displacement, even through a change of bend.
    sample(add) {
      const n=Math.ceil(length/(width*1.12))
      for(let j=1;j<n;j++) {
        const t=j/n
        for(const k of [-1.55,-.55,0,.59,1.17,1.87]) {
          const d=offset(t)+k*width
          add(x+t*length*dx-d*dz,z+t*length*dz+d*dx)
        }
      }
    },
    rise(a,b) {
      const t=((a-x)*dx+(b-z)*dz)/length
      if(t<=0 || t>=1) return 0
      const w=4*t*(1-t)
      const s=(z+t*length)/61
      const q=((b-z)*dx-(a-x)*dz-offset(t))/(width*(.71+.29*w+.23*drift(s,x/37)))
      if(abs(q)>3.6) return 0
      const lift=height*w*(.62+.38*w)*(.97+.66*drift(s*.82,x/19))
      return lift*(bell(q)-.86*bell((q-1.16)/.75)-.26*bell((q+1.42)/.76))
    }
  }
}

// Delaunay sweep over a convex cap. Keep just the circles that can still be
// split by a later sample. This concentrates the detail along the creases.
function triangulate(points, emit) {
  const count=points.length, stride=count+3
  const order=points.map((_,i)=>i).sort((i,j)=>points[i].x-points[j].x)
  points.push({x:-50000,z:-50000},{x:50000,z:-50000},{x:0,z:50000})
  const active=[], edges=new Map()
  function insert(i,j,k) {
    const {x,z}=points[i]
    const a=points[j].x-x, b=points[j].z-z, c=points[k].x-x, d=points[k].z-z
    const det=2*(a*d-b*c), e=a*a+b*b, f=c*c+d*d
    const s=(d*e-b*f)/det, t=(a*f-c*e)/det
    active.push({i,j,k,x:x+s,z:z+t,r2:s*s+t*t})
  }
  function finish({i,j,k}) {
    if(i<count && j<count && k<count) emit(i,j,k)
  }
  function edge(i,j) {
    if(!edges.delete(j*stride+i)) edges.set(i*stride+j,[i,j])
  }
  insert(count,count+1,count+2)
  for(const k of order) {
    const p=points[k]
    edges.clear()
    for(let n=active.length-1;n>=0;n--) {
      const t=active[n], dx=p.x-t.x, dz=p.z-t.z
      if(dx>0 && dx*dx>t.r2) finish(t)
      // Corner samples share an exact arc. Break circumcircle ties in
      // insertion order, including roundoff in the squared mm distance.
      else if(dx*dx+dz*dz<t.r2-1e-6) {
        edge(t.i,t.j); edge(t.j,t.k); edge(t.k,t.i)
      } else continue
      active[n]=active[active.length-1]
      active.pop()
    }
    for(const [i,j] of edges.values()) insert(i,j,k)
  }
  for(const t of active) finish(t)
  points.length=count
}

// Bottom to top, (inset, height) both at a tight corner and at the lowest
// point of the hanging fold. The lip turns under twice before the crown.
const section = [
  [28,492,28,492], [12,494,15,494], [5,501, 9,499], [3,519, 8,508],
  [ 2,542,12,517], [ 1,561,13,521], [1,569, 4,524], [.7,576, 0,530],
  [.6,587, 2,537], [ 1,598,10,547], [1.5,612, 6,556], [2,626, 2,571],
  [ 3,636, 7,591], [ 5,644, 5,623], [9,651, 8,644], [17,656,16,654],
  [30,658,30,658]
]

// Follow the gathered hem from the short edge at the fridge into the
// catenary visible below the blue quilt. The first two rows emerge from
// under the pad, then double back over the outside of the timber rail.
function drape(x) {
  const smooth=a=>{const t=max(0,min(1,a));return t*t*(3-2*t)}
  const weight=smooth((x-645)/155)*smooth((2355-x)/179)
  if(!weight) return
  const seam=504+75*bell((x-707)/306)+50*bell((x-2370)/350)
    -13*bell((x-1512)/261)+6*drift(x/125,23)
  const pull=6*drift(x/137,17)+3*drift(x/43,12)+4*bell((x-1418)/231)
  const pleat=5*drift(x/99,17)+5*bell((x-917)/164)
  const t=seam-505
  const curve=[
    null,[989,493],[997,496],[999,511+t],[1002,504+t],[1006,502+t],
    [1012,504+t],[1015,510+t],[1012,516+t],[1006,523+.96*t],
    [1013,531+.9*t],[1017,542+.84*t],[1011,559+.71*t],
    [1012,584+.56*t],[1003,622+.2*t],[985,653],null
  ]
  return (p,j)=>{
    if(!curve[j])return
    const [z,h]=curve[j]
    const bulge=smooth((j-3)/3)*smooth((15-j)/2)
    const fall=bulge*(.75*pull+pleat*bell((j-11)/2.2)+3*drift((x-.56*h)/83,h/34))
    p.z+=weight*(z+fall-p.z)
    p.y+=weight*(h-p.y)
    p.tone+=weight*(1-.117*bell((j-9)/1.07)-.068*bell((j-12)/.98)+.007*fall-p.tone)
  }
}

function outline(front,back,end,arc) {
  const rim=[]
  for(let side=0;side<4;side++) {
    const sx=side<2 ? 1 : -1, sz=side===0||side===3 ? 1 : -1
    const cx=1407+968*sx, cz=528+416*sz
    for(let i=0;i<arc;i++) {
      const a=(side+i/arc)*pi/2
      rim.push([cx,cz,Math.sin(a),Math.cos(a)])
    }
    const n=side%2 ? (side===1 ? back : front) : end
    for(let i=0;i<n;i++) {
      const t=1-2*i/n
      // Shorten the intervals where the elastic pulls around a corner.
      const s=t*(1.23-.23*t*t)
      rim.push(side%2 ? [1407+968*sx*s,cz,0,sz] : [cx,528+416*sz*s,sx,0])
    }
  }
  const cut=end+arc*2
  return rim.slice(cut).concat(rim.slice(0,cut))
}

export function mattress(parent,id) {
  const d=id==='D', c=id==='C', rand=seeded(407*id.charCodeAt(0))
  const folds=(d ? peach : c ? ivory : []).map(crease)
  const rim=d ? outline(88,30,18,6) : c ? outline(54,20,12,4) : outline(28,14,8,3)
  const rows=d ? section : (c ? [0,1,2,3,5,7,9,11,13,14,15,16] : [0,1,2,4,8,11,13,15,16]).map(i=>section[i])
  const n=rim.length, pos=[], uv=[], colors=[], normals=[], index=[]
  const shift=(rand()-.5)*145, creaseDepth=d ? 1 : c ? .65 : .37
  function elevation(x,z) {
    const pillow=bell((x-613)/190)*bell((z-572)/310)
    const load=bell((x-1060-shift)/256)*bell((z-666)/205)
    let h=.42+1.17*pillow-1.7*load-.93*bell((x-1565)/375)*bell((z-551)/159)
    const loose=d ? .44+bell((x-1215)/587)*bell((z-703)/365) : c ? .55 : .32
    h+=loose*(.94*drift((x+z*.43)/69,z/58)+.42*drift((x-z*.46)/32,z/37))
    for(const f of folds) h+=(d?1.32:1)*f.rise(x,z)
    return 658+3.95*Math.tanh(h/3.95)
  }
  // Use the actual slopes of the cotton between the unevenly spaced samples.
  function up(x,z) {
    return new T.Vector3(elevation(x-2,z)-elevation(x+2,z),4,
                         elevation(x,z-2)-elevation(x,z+2)).normalize()
  }
  function vertex(p,u,v,normal) {
    pos.push(p.x*.001,p.y*.001,p.z*.001)
    normals.push(normal.x,normal.y,normal.z)
    uv.push(u*.001,v*.001)
    // The small creases in the peach fitted sheet are narrower than
    // a texel of indirect light. Preserve their occluded valleys.
    const shade=d&&normal.y>.25 ? 1+1.11*(p.tone-1) : p.tone
    colors.push(shade,shade,shade)
  }

  const strips=rim.map(([cx,cz,dx,dz])=>{
    const x=cx+26*dx, z=cz+26*dz, crown=elevation(x,z)-658
    const front=max(0,dz)
    const hem=d && dz===1 && drape(x)
    // A wide catenary between the tucked ends, lifted again where the
    // pillow meets the nightstand. Keep slight parting folds at both posts.
    const hang=.79*bell((x-1195-shift)/408)+.24*bell((x-1560)/718)
      -.23*bell((x-709)/118)+.08*bell((x-897)/83)
    const slack=front*(d ? 1 : c ? .38 : .19)*max(0,hang+.05*drift(x/89,12))
    const tip=min(x-383,2431-x), side=min(z-56,1000-z)
    const turn=tip+side, bias=x<1407 ? 1 : -.65
    const roll=front*creaseDepth*(6*drift(x/100,6)-5*bell((x-1100)/236))
    return rows.map(([r,y,R,Y],j)=>{
      const sag=j===0 || j===rows.length-1 ? 0 : front*bell((y-585)/41)*4*drift(x/76,3)
      const h=y+(Y-y)*slack+sag+roll*bell((y-635)/26)*min(1,(658-y)/16,(y-492)/20)
      const t=(h-492)/166, free=4*t*(1-t)
      const q=tip-side+bias*(t-.45)*81
      const gather=bell((turn-108)/116)*(6*bell(q/15)-3*bell((q-25)/21)+4*bell((q+68)/25))
      const pull=front*(4*bell((x-1425+98*(t-.6))/36)-2*bell((x-1468+95*(t-.6))/50)
        +3.6*bell((x-761-120*(t-.45))/33)-3*bell((x-2246-151*(t-.6))/46))
      let draw=0
      if(front) for(const f of skirt) draw+=f.rise(x,h)
      const stretch=front*creaseDepth*(3.7+draw+1.9*drift((x+.72*h)/76,h/38))
      const taper=free*(gather+pull+stretch-.98)
      // Flatten the underside over the near rail and every slat. The rear
      // rail is 13 mm closer to the wall, so its bearing extends farther.
      const inset=j===0 ? 28-13*max(0,-dz) : max(0,r+(R-r)*slack+taper)
      const v=crown*t**5
      const tone=1+.017*v-.012*taper-slack*(.15*bell((h-547)/10)+.1*bell((h-521)/7))
      const p=new T.Vector3(cx+(56-inset)*dx,h+v,cz+(56-inset)*dz)
      p.tone=j===rows.length-1 ? 1+.017*crown : tone
      if(hem)hem(p,j)
      return p
    })
  })

  // Measure U on the mean corner radius, matching the top panel along the
  // entire exposed edge. V follows the cloth through both underturns.
  const path=rim.map(([x,z,dx,dz])=>new T.Vector2(x+41*dx,z+41*dz))
  const along=[0]
  for(let i=0;i<n;i++) along.push(along[i]+path[i].distanceTo(path[(i+1)%n]))
  const start=439-along[rim.findIndex(p=>p[3]===1)]
  // Average unit tangents so a tall interval cannot flatten the adjacent lip.
  const last=rows.length-1, down=new T.Vector3(0,-1,0)
  const tangent=(a,p,b)=>p.clone().sub(a).normalize().add(b.clone().sub(p).normalize())
  for(let i=0;i<=n;i++) {
    const prev=strips[(i+n-1)%n], here=strips[i%n], next=strips[(i+1)%n]
    let v=-970
    for(let j=last;j>=0;j--) {
      const p=here[j]
      if(j!==last) v-=p.distanceTo(here[j+1])
      const normal=j===last ? up(p.x,p.z) : j===0 ? down :
        tangent(prev[j],p,next[j]).cross(tangent(here[j-1],p,here[j+1])).normalize()
      const k=pos.length/3, l=k+rows.length
      vertex(p,start+along[i],v,normal)
      if(i<n && j>0) index.push(k,k+1,l, l,k+1,l+1)
    }
  }

  function face(top) {
    const base=pos.length/3
    const points=strips.map(strip=>strip[top ? last : 0])
    const near=new Map()
    function sample(x,z) {
      if(x<426 || x>2388 || z<99 || z>957) return
      // Suppress near-coincident samples where creases cross.
      const key=Math.floor(x/5)*1024+Math.floor(z/5)
      for(let i=-1;i<=1;i++) for(let j=-1;j<=1;j++) {
        const q=near.get(key+i*1024+j)
        if(q && (q.x-x)**2+(q.z-z)**2<25) return
      }
      const y=top ? elevation(x,z) : 492
      const p=new T.Vector3(x,y,z)
      p.tone=top ? 1+.017*(y-658) : 1
      points.push(p)
      near.set(key,p)
    }
    if(top) for(const f of folds) f.sample(sample)
    const pitch=top ? (d ? 34 : c ? 39 : 70) : (d || c ? 138 : 179)
    for(let z=100;z<958;z+=pitch) for(let x=427;x<2388;x+=pitch) {
      sample(x+pitch*rand()*.7,z+pitch*rand()*.7)
    }
    for(const p of points) vertex(p,p.x,top ? -p.z : p.z,top ? up(p.x,p.z) : down)
    // Stabilize circumcircle ties across Chrome and offline JS engines.
    // Only round sweep coordinates, in mm. Surface vertices are unchanged.
    const sweep=points.map(({x,z})=>({x:Math.round(x*1e6)/1e6,z:Math.round(z*1e6)/1e6}))
    triangulate(sweep,(a,b,c)=>{
      if(top) index.push(base+a,base+c,base+b)
      else index.push(base+a,base+b,base+c)
    })
  }
  face(true)
  face(false)
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geo.setAttribute('normal',new T.Float32BufferAttribute(normals,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  geo.setIndex(index)
  const pad=mesh(parent,mat('cotton',{color:cotton[id],roughness:.96,vertexColors:true}),geo)
  pad.position.y=bedLift(id)
  pad.name='Mattress in fitted cotton · '+id
  return pad
}
