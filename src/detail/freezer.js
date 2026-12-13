import * as T from 'three'
import {block, box, group, mat, mesh, mirror} from '../kit.js'
import {disc, pi, roundPlan, seeded, sheet} from '../common/forms.js'

const depth = .765, split = 1.106, rear = -.071, bend = .005, crown = .0024
const {sin,cos} = Math

// Keep the standard steel's brushed albedo and normal. Vary only the gloss
// with the grain and a few overlapping wipe marks near the two handholds.
let wear
function stainless() {
  // The broad, darker base lobe shares the reflected light with the
  // finer live reflection on the same rolled surface.
  const finish = {color:0x817f7d,metalness:.80,roughness:.46}
  if (!mat('steel').roughnessMap) return mat('steel',finish)
  if (!wear) {
    const w = 512, h = w*2, data = new Uint8Array(w*h*2), random = seeded(152)
    for (let j=0; j<h; j++) {
      const line = 214 + 15*(random()-.5)
      let grain = 0
      for (let i=0; i<w; i++) {
        grain = grain*.95 + (random()-.5)*4
        data[2*(j*w+i)+1] = line + grain + 9*random()
      }
    }
    for (const [x,y,rx,ry,slope,strength] of [
      [.39,1.28,.083,.075,.22,-21], [.378,1.234,.044,.024,-.38,18],
      [.398,.95,.102,.117,-.14,-23], [.343,.994,.032,.018,.4,14],
      [.313,.924,.088,.014,.25,10], [.128,1.32,.19,.022,-.09,7]
    ]) {
      for (let i=Math.floor((.5+x-rx)*w); i<(.5+x+rx)*w; i++) {
        const dx = (i+.5)/w-.5-x, center = y+dx*slope+dx*dx
        for (let j=Math.floor((center-ry)*w); j<(center+ry)*w; j++) {
          const t = (dx/rx)**2 + (((j+.5)/w-center)/ry)**2
          if (t<1) data[2*(j*w+i)+1] += strength*(1-t)**2
        }
      }
    }
    wear = new T.DataTexture(data,w,h,T.RGFormat)
    wear.name = 'Stainless · grain and handling'
    wear.wrapS = wear.wrapT = T.RepeatWrapping
    wear.repeat.set(1,.5)
    wear.offset.x = .5
    wear.magFilter = T.LinearFilter
    wear.minFilter = T.LinearMipmapLinearFilter
    wear.generateMipmaps = true
    wear.needsUpdate = true
  }
  return mat('steel',{...finish,roughnessMap:wear})
}

// Door coordinates are measured back from the centre of the front skin.
// Carry the sheet around the vertical edges and turn a short hem across
// each end. Leave the right return open for the punched panel below.
function skin(p,half,h) {
  const arc = half-bend, start = rear+.003, end = -crown-bend, hem = .0016
  const outline = []
  function corner(x,z,r,angle,face=0) {
    for (let i=0; i<=5; i++) {
      const t = angle-i*pi/10, nx = cos(t), nz = sin(t)
      // Match the slope of the broad face at both tangencies.
      const normal = t-face*nz*Math.atan(2*crown/arc)
      outline.push([x+r*nx,z+r*nz,cos(normal),sin(normal)])
    }
  }
  corner(half-.003,start,.003,0)
  corner(.003-half,start,.003,-pi/2)
  corner(-arc,end,bend,pi,-1)
  for (let i=-9; i<10; i++) {
    const t = i/10, slope = 2*crown*t/arc, len = Math.hypot(1,slope)
    outline.push([t*arc,-crown*t*t,slope/len,1/len])
  }
  corner(arc,end,bend,pi/2,1)

  const positions = [], normals = [], uv = [], indices = []
  function vertex(x,y,z,nx,ny,nz,u,v) {
    positions.push(x,y,z)
    normals.push(nx,ny,nz)
    uv.push(u,v)
    return positions.length/3-1
  }
  const count = outline.length, rim = h/2-hem
  // Unroll metric UVs from the centre so both doors share the
  // same brush direction, even where the metal bends away from the room.
  const run = [0]
  for (let i=1; i<=count; i++) {
    const [x,z] = outline[i%count]
    run.push(run[i-1]+Math.hypot(x-outline[i-1][0],z-outline[i-1][1]))
  }
  const origin = run[outline.findIndex(([x])=>x===0)]
  for (const [side,t] of [[-1,pi/2],[-1,pi/4],[-1,0],[1,0],[1,pi/4],[1,pi/2]]) {
    const inset = hem*(1-cos(t)), y = side*(rim+hem*sin(t))
    for (let i=0; i<=count; i++) {
      const [x,z,nx,nz] = outline[i%count]
      const k = vertex(x-inset*nx,y,z-inset*nz,nx*cos(t),side*sin(t),nz*cos(t),run[i]-origin,p.position.y+y)
      if (i && k>count && !(side===1 && t===0 && i===count)) {
        const a = k-count-2
        indices.push(a,a+1,k-1, k-1,a+1,k)
      }
    }
  }
  for (const side of [-1,1]) {
    const y = side*h/2, c = vertex(0,y,rear/2,0,side,0,0,-side*rear/2)
    for (const [x,z,nx,nz] of outline) {
      const dx = x-hem*nx, dz = z-hem*nz
      vertex(dx,y,dz,0,side,0,dx,-side*dz)
    }
    for (let i=0; i<count; i++) {
      const a = c+1+i, b = c+1+(i+1)%count
      if (side>0) indices.push(c,a,b)
      else indices.push(c,b,a)
    }
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  geometry.setAttribute('normal',new T.Float32BufferAttribute(normals,3))
  geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geometry.setIndex(indices)
  mesh(p,stainless(),geometry,0,0,.035).name = 'Rolled stainless skin'
  // A second, transparent lobe follows the exact rolled shape. The opaque
  // base keeps its brush normal, roughness, static occlusion and probe term.
  const sheen = mesh(p,new T.MeshBasicMaterial({transparent:true,depthWrite:false}),geometry,0,0,.035)
  sheen.name = 'Refrigerator reflection'
  mirror(sheen,'brushed')
  return {start,end,rim}
}

// Local +Z of this assembly points to the right of the refrigerator.
// The opening has a raised rounded lip, an undercut behind the leading
// edge and a sloped sill that catches the light in the 1:15–1:16 pass.
function pull(p,half,cy,{start,end,rim},trim) {
  const g = group(p,'Recessed side pull',half,cy,.035+(start+end)/2,pi/2)
  const panel = new T.Shape([[-1,-1],[1,-1],[1,1],[-1,1]].map(
    ([x,y])=>new T.Vector2(x*(end-start)/2,y*rim-cy)))
  const rings = [
    // depth, width, height, radius, lateral offset, rise
    [0,.048,.19,.010,0,0], [.0014,.047,.189,.0095,0,0],
    [.002,.044,.186,.008,0,0], [.0018,.04,.182,.007,0,0],
    [-.0006,.036,.178,.006,0,0], [-.005,.035,.174,.006,0,.001],
    [-.028,.038,.151,.008,-.003,.009], [-.033,.034,.145,.008,-.003,.01],
    [-.035,.028,.139,.007,-.003,.01]
  ].map(([z,w,h,r,x,y])=>roundPlan(w,h,r).getPoints(4).slice(0,-1)
    .map(v=>[v.x+x,v.y+y,z]))
  const path = row=>rings[row].map(([x,y])=>new T.Vector2(x,y))
  panel.holes.push(new T.Path(path(0)))
  mesh(g,trim,new T.ShapeGeometry(panel))
  const n = rings[0].length
  // The long sides and the short corner arcs use very different steps.
  // Carry the grain around the lip at its physical scale.
  const along = [0], into = [0]
  const distance = (a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2])
  for (let i=1; i<=n; i++) along.push(along[i-1]+distance(rings[0][i-1],rings[0][i%n]))
  for (let j=1; j<rings.length; j++) into.push(into[j-1]+distance(rings[j-1][0],rings[j][0]))
  const band = (m,first)=>sheet(g,m,n,4,(u,v,i,j)=>
    [...rings[first+j][i%n],along[i],into[first+j]],1,1,true)
  const lip = mat('plastic',{color:0xbab6ad,metalness:.18,roughness:.38})
  band(lip,0)
  const lining = mat('plastic',{color:0x8b877f,roughness:.58,vertexColors:true})
  const wall = band(lining,4)
  const shades = []
  for (const row of rings.slice(4)) for (let i=0; i<=n; i++) {
    const [,y,z] = row[i%n]
    const fade = Math.max(.09,1+z*28)
    const value = y<-.064 ? .55+.45*fade : fade
    shades.push(value,value,value)
  }
  wall.geometry.setAttribute('color',new T.Float32BufferAttribute(shades,3))
  mesh(g,'rubber',new T.ShapeGeometry(new T.Shape(path(8))),0,0,rings[8][0][2])
}

function badges(p,half,h) {
  // Keep only the silhouette, dark inset and glints of the embossed badge.
  const x = half-.095, span = half-bend
  const g = group(p,'Enamel and nickel badge',x,h/2-.12,.035-crown*(x/span)**2)
  g.rotation.y = Math.atan(2*crown*x/(span*span))
  box(g,'aluminum',0,0,.0015,.094,.027,.0034,.0015,2)
  box(g,mat('blackMetal',{color:0x263447,roughness:.25}),0,0,.0031,.089,.022,.0012,.0005,1)
  for (let j=-2; j<=2; j++) {
    box(g,'aluminum',j*.011,0,.004,.004,.012-Math.abs(j)*.002,.001,.0004,1).rotation.z = -.38
  }
  const label = group(p,'Foil tab',-x-.032,h/2-.042,.035-crown*((x+.032)/span)**2)
  label.rotation.y = -Math.atan(2*crown*(x+.032)/(span*span))
  box(label,0x74777a,0,0,.0003,.069,.021,.0009)
  box(label,'aluminum',0,0,.00085,.064,.015,.0005)
}

function base(p,w) {
  const g = group(p,'Recessed kick plate and levelling feet')
  box(g,'blackMetal',0,.029,.351,w-.049,.024,.628,.004,1)
  for (const x of [w/2-.059,.059-w/2]) for (const z of [.078,.624]) {
    disc(g,'rubber',x,0,z,.024,.009,12,.025)
    disc(g,'black',x,.009,z,.023,.005,12,.018)
    disc(g,'steel',x,.014,z,.01,.007,8)
  }
  box(g,'black',0,.037,.678,w-.102,.033,.034,.004,1)
  for (const y of [.028,.035,.042]) box(g,'blackMetal',0,y,.696,w-.12,.003,.005,.001,1)
}

export function freezer(p,f) {
  const w = f.fridgeW, h = f.fridgeH, half = (w-.001)/2
  const g = group(p,'Brushed stainless top-freezer refrigerator',f.fridgeX,0,f.wall)
  block(g,0,h/2,depth/2,w,h,depth)
  const side = mat('whiteMetal',{color:0x83817e,metalness:.32,roughness:.48})
  const trim = mat('steel',{color:0xa6a39c,metalness:.51,roughness:.42})
  const seal = mat('rubber',{color:0x494743,roughness:.73})
  base(g,w)
  // Allow for the projecting end panel of the open shelves. The flat top
  // carries the existing household supplies at exactly fridgeH.
  box(g,side,0,(h+.036)/2,.342,w-.009,h-.036,.678,.006,3)
  box(g,'black',0,split,.682,w-.023,.045,.006,.002,1)
  for (const [lo,hi,upper] of [[.045,split-.008,false],[split+.008,h-.011,true]]) {
    const height = hi-lo, y = (lo+hi)/2
    const door = group(g,upper?'Freezer door':'Fresh compartment',0,y,depth-.035)
    box(door,'rubber',0,0,-.0425,w-.038,height-.029,.015,.004,2)
    for (const z of [-.046,-.039]) {
      box(door,seal,0,0,z,w-.028,height-.022,.0075,.0034,2)
    }
    const sign = upper ? -1 : 1
    const edge = skin(door,half,height)
    pull(door,half,split-sign*.168-y,edge,trim)
    if (upper) badges(door,half,height)
    box(door,trim,0,sign*height/2,-.004,w-.006,.004,.058,.0018,2)
    box(door,'aluminum',0,sign*height/2,.026,w-.013,.0026,.004,.001,1)
  }
  for (const s of [-1,1]) {
    const x = s*(half-.034)
    box(g,trim,x,split,.71,.041,.007,.069,.003,2)
    disc(g,'steel',x,split-.011,.73,.008,.022,12)
    box(g,side,x,h-.0055,.72,.063,.011,.082,.004,2)
  }
  return g
}
