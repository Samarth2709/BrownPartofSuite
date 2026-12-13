import * as T from 'three'
import { ball, group, mat, mesh } from '../kit.js'
import { pi, sheet, tau } from '../common/forms.js'

const { abs, cos, sin, exp, hypot } = Math
const mix = (a,b,t) => a + (b-a)*t
const columns = 72, rows = 15, depth = .126

// The strap lies across the end grain. The first and last six columns
// climb around the cutout, leaving the maple visible through the back.
const opening = [0,8,16,22,26,28.5,30]
const rise = [.056,.055,.052,.048,.041,.026,0]
function crown(i,v) {
  const k = Math.min(i,columns-i)
  const a = (i>columns/2 ? 1 : -1)*(opening[k] ?? 5*k)*pi/180
  const s = sin(a), c = cos(a)
  // One side of the headband kicks away from the post.
  const base = .008-.027*c+.009*c*c+.015*Math.max(0,-s)**4
  const t = mix(Math.asin((rise[k] || 0)/(depth-base)),1.54,v)
  const r = cos(t)**.86, lift = sin(t), loose = sin(pi*v)*r
  // Keep the stiff front panels fuller. On the soft quarters the crown
  // dimples below the strap and folds obliquely towards the button.
  const dart = .0023*sin(3*a)**2
  const pinch = exp(-((s+.71-.18*v)**2)*57)*Math.max(0,c+.26)
  const fold = .0036*sin(8*a+9*v)+.0024*sin(5*a-17*v)-.019*pinch
  const puff = loose*(dart+fold*(.83+.52*c))
  const x = (.083*r+puff)*s-.004*lift+.0025*loose*cos(3*a)
  const y = -.099+(.097*r+puff)*c-.006*lift+.003*loose*sin(5*a-v)
  const z = mix(base,depth,lift)+loose*(.005*sin(4*a-8*v)+.65*fold)
  const arc = pi/2-t
  return [x,y,z,.096*arc*s,.111*arc*c]
}

function strap(g,cloth) {
  const path = [[-.0415,-.015],[-.035,-.008],[-.030,-.001],[-.028,.0005],
    [-.02645,.001],[0,.001],[.02645,.001],[.028,.0005],[.030,-.001],
    [.035,-.008],[.0415,-.015]]
  const section = [[-.008,.001],[.008,.001],[.009,0],[.008,-.001],[-.008,-.001],[-.009,0],[-.008,.001]]
  const band = sheet(g,cloth,6,path.length-1,(u,v,i,j)=>{
    const [x,y] = path[j], [z,h] = section[i]
    const [ax,ay] = path[j-1] || path[j], [bx,by] = path[j+1] || path[j]
    const dx = bx-ax, dy = abs(x)<=.02645 ? 0 : by-ay
    const d = h/hypot(dx,dy)
    return [x-d*dy,y+d*dx,z+.006-.002*(x/.0415)**2,u*.038,x-y*Math.sign(x)]
  },1,1,true)
  band.name = 'Folded adjustment strap'
  return band.geometry
}

// Anchor every column to the front gores. Crosswise camber increases at
// the tip, and the curved leading edge rolls over to the darker underside.
function visor(g,cloth) {
  const stations = [0,.30,.57,.79,.86,.93,.987,1]
  const n = stations.length
  function point(i,j) {
    const u = i/12-1, a = pi*u/2
    const k = j<n ? j : 2*n-1-j, t = stations[k]
    const [x,y,z] = crown(48-i,0)
    const h = cos(a), q = sin(a)
    const round = k===n-1 ? .0007*q**7 : 0
    const px = mix(x,-.079*q-.002,t)-.002*u*t*(1-t)-round
    const tip = -.219-.039*h-.016*h*h+.003*q
    const py = mix(y,tip,t)
    const pz = mix(z,.039-.028*q*q+.0015*q,t)-.002*sin(pi*t)
    const edge = k===n-1 ? .0011 : .00215
    return [px,py,pz+(j<n ? edge : -edge),.084*u,j<n ? -py : py-2*tip+.0043]
  }
  const tint = []
  const peak = sheet(g,mat('denim',{color:0x263046,roughness:.92,vertexColors:true}),24,2*n-1,(_,__,i,j)=>{
    const tone = j<n ? 1 : .59
    tint.push(tone,tone,tone)
    return point(i,j)
  })
  peak.geometry.setAttribute('color',new T.Float32BufferAttribute(tint,3))
  peak.name = 'Bent twill bill'
  for (const i of [0,24]) {
    sheet(g,cloth,n-1,1,(u,v,k)=>{
      const j = i ? n-1-k : k
      const [x,y,z] = point(i,v ? 2*n-1-j : j)
      return [x,y,z,u*.072,v*.0043]
    }).name = 'Bill binding'
  }
  sheet(g,cloth,24,1,(u,v,i)=>{
    const [x,y,z] = point(i,v ? 0 : 2*n-1)
    return [x,y,z,.168*u,.0043*v]
  }).name = 'Inner bill seam'
  return peak.geometry
}

// Topstitching follows actual mesh edges, including the dip in each
// panel. Batch the short thread spans and embroidered vents together.
function embroidery(g,body,peak,band) {
  const pos = [], uv = [], colors = [], idx = []
  const blue = new T.Color(0x485675), pale = new T.Color(0x72829a), dark = new T.Color(0x101521)
  function vertex(p,color,u,v) {
    pos.push(...p)
    colors.push(...color)
    uv.push(u,v)
    return pos.length/3-1
  }
  const read = (attr,i) => new T.Vector3().fromBufferAttribute(attr,i)
  function sew(geo,start,stride,count,thread) {
    const {position,normal} = geo.attributes
    for (let j=0;j<count;j++) {
      const i = start+j*stride, a = read(position,i), b = read(position,i+stride)
      const d = b.clone().sub(a), length = d.length()
      const n = read(normal,i).add(read(normal,i+stride)).normalize()
      const w = n.clone().cross(d).setLength(.00046)
      const steps = Math.max(1,Math.round(length/.004))
      for (let k=0;k<steps;k++) {
        const p = a.clone().lerp(b,(k+.09)/steps).addScaledVector(n,.00036)
        const q = p.clone().addScaledVector(d,.82/steps)
        const l = vertex(p.clone().sub(w),thread,0,0)
        vertex(q.clone().sub(w),thread,.0033,0)
        vertex(q.add(w),thread,.0033,.00092)
        vertex(p.add(w),thread,0,.00092)
        idx.push(l,l+1,l+2,l,l+2,l+3)
      }
    }
  }
  for (let i=0;i<columns;i+=12) {
    sew(body,i,columns+1,rows,blue)
    const at = 10*(columns+1)+i+6
    const p = read(body.attributes.position,at), n = read(body.attributes.normal,at)
    const a = new T.Vector3(0,1,0).cross(n).normalize(), b = n.clone().cross(a)
    const centre = vertex(p.clone().addScaledVector(n,.00036),dark,0,0)
    for (const [r,h,color] of [[.00145,.0004,dark],[.002,.0011,blue],[.0029,.0001,blue]]) {
      for (let j=0;j<9;j++) {
        const x = r*cos(j*tau/9), y = r*sin(j*tau/9)
        const l = vertex(p.clone().addScaledVector(a,x).addScaledVector(b,y).addScaledVector(n,h),color,x,y)
        const next = j===8 ? l-8 : l+1
        if (color===dark) idx.push(centre,l,next)
        else idx.push(l-9,l,next,l-9,next,next-9)
      }
    }
  }
  for (const j of [3,4,5]) sew(peak,j*25+1,1,22,j===5 ? pale : blue)
  for (const i of [0,1]) sew(band,i,7,10,pale)
  const geo = new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geo.setIndex(idx)
  geo.computeVertexNormals()
  mesh(g,mat('cotton',{vertexColors:true,color:0xffffff,userData:{bakeColor:0x485675}}),geo).name = 'Topstitch and eyelets'
}

export function cap(parent,id) {
  if (id!=='D') return
  const g = group(parent,'Navy ball cap · D',2.464,.918,.980)
  const cloth = mat('denim',{color:0x283349,roughness:.93,side:T.DoubleSide})
  const binding = mat('denim',{color:0x192236,roughness:.89,side:T.DoubleSide})
  const panels = sheet(g,cloth,columns,rows,(_,v,i)=>crown(i,v),1,1,true)
  panels.name = 'Six soft panels'
  const {position,normal} = panels.geometry.attributes
  sheet(g,binding,columns,3,(u,v,i,j)=>{
    const p = new T.Vector3().fromBufferAttribute(position,i)
    const n = new T.Vector3().fromBufferAttribute(normal,i)
    const q = new T.Vector3().fromBufferAttribute(position,i+columns+1)
    const d = q.sub(p).normalize()
    p.addScaledVector(n,[.0003,-.0006,-.002,-.0025][j])
    p.addScaledVector(d,[.001,-.0008,0,.012][j])
    return [...p,.61*u,v*.016]
  },1,1,true).name = 'Bound opening and sweatband'
  ball(g,cloth,-.004,-.105,depth,.007,.007,.0038,12).name = 'Covered button'
  embroidery(g,panels.geometry,visor(g,cloth),strap(g,binding))
  return g
}
