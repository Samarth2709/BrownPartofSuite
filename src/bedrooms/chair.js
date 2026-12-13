import * as T from 'three'
import { block, box, group, mat, mesh, rod } from '../kit.js'
import { disc, pi, sheet, tau, turn } from '../common/forms.js'

const { cos, sin } = Math

// Close both convex end rings of a swept section. Duplicate each cap's
// vertices so its planar normal doesn't pull the rounded sides flat.
function seal(obj, n) {
  const geo = obj.geometry, {position,normal,uv} = geo.attributes
  const p = [...position.array], norms = [...normal.array], tex = [...uv.array], ids = [...geo.index.array]
  for (const start of [0,position.count - n - 1]) {
    const ring = Array.from({length:n},(_,i) => new T.Vector3().fromBufferAttribute(position,start+i))
    if (!start) ring.reverse()
    const u = ring[1].clone().sub(ring[0]).normalize()
    const axis = u.clone().cross(ring[n-1].clone().sub(ring[0])).normalize()
    const v = axis.clone().cross(u)
    const first = p.length/3
    for (const pt of ring) {
      p.push(...pt)
      norms.push(...axis)
      tex.push(pt.dot(u),pt.dot(v))
    }
    for (let i=1;i<n-1;i++) ids.push(first,first+i,first+i+1)
  }
  geo.setAttribute('position',new T.Float32BufferAttribute(p,3))
  geo.setAttribute('normal',new T.Float32BufferAttribute(norms,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(tex,2))
  geo.setIndex(ids)
  return obj
}

// Local -Z is the waterfall edge. Shape the pan and foam on the same tapered
// footprint so the lip of the pan follows the bolster all the way around.
function seat(g, detail, nylon) {
  const n = [20, 28, 44][detail]
  function pad(m, profile) {
    const skin = sheet(g, m, n, profile.length - 1, (u, v, i, j) => {
      const [r, height, wrap = 0] = profile[j]
      const a = sin(tau*u), b = cos(tau*u)
      const k = (a**4 + b**4)**(-.25)
      const s = k*a*r, t = k*b*r
      const x = .222*s*(1 - .046*t), z = .209*t - .044
      const y = r < .04 ? height : height + .014*s*s*(1 - .52*t*t) + .005*t*t - .011*Math.max(0,-t)**4
      // Let the weave turn down over the rim without stretching vertically.
      return [x, y, z, x + a*wrap, -z - b*wrap]
    }, 1, 1, true)
    return seal(skin,n)
  }
  pad(nylon, [[.03,.376],[.6,.376],[.93,.387],[.977,.394],[.981,.405],[.93,.41],[.03,.41]])
  pad(mat('wool', {color:0x293344, roughness:.92}), [
    [.03,.403,.12],[.91,.403,.108],[.97,.407,.089],[.995,.417,.064],
    ...(detail ? [[.998,.421,.06],[.993,.424,.058],[.999,.426,.054]] : []),
    [1,.437,.042],[.98,.454,.028],[.934,.464,.017],[.84,.469,.006],
    [.65,.47],[.39,.46924],[.03,.47]
  ])
}

// Two skins of a flexible molded back. Vents have actual bores so the lit
// window can show through obliquely. Wrap the perimeter over a rounded rim.
function back(g, detail, nylon) {
  // height, half-width, rearward sweep at centre, wrap towards shoulders
  const rows = [
    [.422,.137,.2,.024],[.438,.166,.201,.032],[.47,.187,.201,.037],
    [.524,.202,.187,.038],[.602,.198,.174,.039],[.651,.194,.18,.042],
    [.69,.19,.19,.045],[.721,.189,.199,.047],[.752,.189,.21,.048],
    [.783,.19,.222,.049],[.814,.192,.234,.05],[.845,.195,.246,.051],
    [.876,.198,.258,.052],[.907,.201,.269,.053],[.934,.202,.277,.054],
    [.948,.198,.28,.054],[.954,.186,.281,.054]
  ]
  const cols = detail ? [-1,-.92,-.8,-.6,-.4,-.2,0,.2,.4,.6,.8,.92,1] : [-1,-.85,-.6,-.3,0,.3,.6,.85,1]
  const pos = [], uv = [], index = []
  const w = cols.length - 1, h = rows.length - 1
  function vertex(i,j,side) {
    const [y,width,z,bend] = rows[j]
    const u = cols[i], rim = side === 0 ? .004 : 0
    const x = u*(width + rim)
    const py = y + .008*u*u*Math.max(0,(y-.82)/.134) + (j===0 ? -rim : j===h ? rim : 0)
    const pz = z - bend*u*u + side*(.005 + .004*Math.max(0,(.66-y)/.24))
    pos.push(x,py,pz)
    uv.push(x + side*.003,py + side*.003)
    return pos.length/3 - 1
  }
  function quad(a,b,c,d) { index.push(a,b,c,a,c,d) }
  const grid = side => rows.map((row,j) => cols.map((u,i) => vertex(i,j,side)))
  const front = grid(-1), rear = grid(1)
  function panel(corners, holes) {
    if (!holes) return quad(...corners)
    const [a,b,c,d] = corners.map(id => new T.Vector3().fromArray(pos,3*id))
    const ring = []
    for (let k=0;k<8;k++) {
      const angle = (k-3)*pi/4
      const u = .5 + .14*cos(angle), v = .5 + .129*sin(angle)
      const pt = a.clone().lerp(b,u).lerp(d.clone().lerp(c,u),v)
      ring.push(pos.length/3)
      pos.push(...pt)
      uv.push(pt.x + uv[2*corners[0]] - a.x,pt.y + uv[2*corners[0]+1] - a.y)
    }
    for (let k=0;k<4;k++) {
      const l = corners[k], r = corners[(k+1)%4], m = ring[2*k+1]
      index.push(l,r,m, l,m,ring[2*k], m,r,ring[(2*k+2)%8])
    }
    // Keep the inside of the vent sharp against the smooth panel.
    return ring.map(id => {
      pos.push(...pos.slice(3*id,3*id+3))
      uv.push(...uv.slice(2*id,2*id+2))
      return pos.length/3-1
    })
  }
  for (let j=0;j<h;j++) for (let i=0;i<w;i++) {
    const vent = detail && j>=6 && j<13 && i>=2 && i<w-2
    const corners = grid => [grid[j][i],grid[j][i+1],grid[j+1][i+1],grid[j+1][i]]
    const a = panel(corners(rear),vent)
    const start = index.length, b = panel(corners(front),vent)
    for (let k=start;k<index.length;k+=3) [index[k],index[k+1]] = [index[k+1],index[k]]
    if (vent) for (let k=0;k<8;k++) {
      const l = (k+1)%8
      quad(a[k],a[l],b[l],b[k])
    }
  }
  const edge = []
  for (let i=0;i<w;i++) edge.push([i,0])
  for (let j=0;j<h;j++) edge.push([w,j])
  for (let i=w;i>0;i--) edge.push([i,h])
  for (let j=h;j>0;j--) edge.push([0,j])
  const mid = edge.map(([i,j]) => vertex(i,j,0))
  edge.forEach(([i,j],k) => {
    const l = (k+1)%edge.length, [x,y] = edge[l]
    quad(front[j][i],front[y][x],mid[l],mid[k])
    quad(mid[k],mid[l],rear[y][x],rear[j][i])
  })
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(pos,3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv,2))
  geo.setIndex(index)
  geo.computeVertexNormals()
  mesh(g,nylon,geo).name = 'Curved lumbar shell'
}

function base(g, detail, nylon) {
  const hub = group(g,'Swivel base')
  const n = [10,14,20][detail]
  seal(turn(hub, nylon, 0,0,0, [
    [.008,.042],[.044,.042],[.049,.051],[.048,.106],[.043,.115],
    [.033,.116],[.032,.229],[.029,.235],[.026,.236],[.026,.282],[.008,.282]
  ], n), n)
  disc(hub,mat('steel',{color:0x949498}),0,.28,0,.016,.072,n)

  // Tapered, arched spokes. The sockets stay fixed on the star while the
  // offset caster forks trail at slightly different angles.
  const section = detail
    ? [[1,.15],[1,.78],[.85,.95],[0,1],[-.85,.95],[-1,.78],[-1,.15],[-.92,0],[.92,0]]
    : [[1,0],[1,.84],[0,1],[-1,.84],[-1,0]]
  // radial station, half-width, bottom and crown
  const stations = [[.031,.029,.057,.111],[.092,.025,.059,.105],
    [.219,.021,.058,.092],[.259,.021,.056,.09],[.274,.017,.056,.087],[.28,.008,.056,.079]]
  const tire = detail===2
    ? [[.004,0],[.008,0],[.009,.0015],[.019,.0015],[.022,0],[.025,-.003],
       [.025,-.012],[.023,-.014],[.01,-.014]]
    : [[.004,0],[.022,0],[.025,-.003],[.025,-.014],[.01,-.014]]
  const profile = tire.map(([r,x]) => [r,-.019-x])
  profile.push(...tire.slice().reverse().map(([r,x]) => [r,.019+x]))
  for (let i=0;i<5;i++) {
    const leg = group(hub,'Caster spoke',0,0,0,tau*i/5 - .57)
    const spoke = sheet(leg,nylon,section.length,stations.length-1,(u,v,k,j) => {
      const [x,y] = section[k%section.length], [z,w,b,t] = stations[j]
      return [x*w,b+y*(t-b),z]
    },.164,.25,true)
    seal(spoke,section.length)
    disc(leg,nylon,0,.052,.261,.0185,.032,detail===2 ? 12 : 8)
    const fork = group(leg,'Twin wheel',0,0,.261,[1.1,.38,-1.23,.86,-.72][i])
    box(fork,nylon,0,.041,.008,.009,.04,.028,detail===2 ? .003 : 0,1)
    const steps = detail===2 ? 16 : 8
    seal(turn(fork,'rubber',0,.025,.016,profile,steps),steps).rotation.z = -pi/2
    if (detail===2) {
      const hood = [[-.021,.026],[-.021,.028],[-.018,.03],[.018,.03],[.021,.028],[.021,.026]]
      const cover = sheet(fork,nylon,hood.length,7,(u,v,k) => {
        const [x,r] = hood[k%hood.length], a = .43 - 2.17*v
        return [x,.025+r*cos(a),.016+r*sin(a)]
      },.092,.06,true)
      seal(cover,hood.length)
    }
  }
}

function tilt(g, detail, nylon) {
  box(g,'blackMetal',0,.363,.012,.156,.057,.233,.014,detail===2 ? 2 : 1)
  // Bent support runs behind the lower shell to its pivot.
  const rail = [[.081,.36],[.19,.36],[.217,.376],[.225,.408],[.214,.49],[.198,.542]]
  const section = [[1,0],[1,.8],[.93,1],[-.93,1],[-1,.8],[-1,0]]
  const spine = sheet(g,nylon,section.length,rail.length-1,(u,v,i,j) => {
    const [z,y] = rail[j], [x,t] = section[i%section.length]
    const a = [0,0,.57,1.46,1.7,1.7][j]
    return [x*(.052+.015*v), y+(t-.5)*.033*cos(a), z-(t-.5)*.033*sin(a)]
  },.28,.36,true)
  seal(spine,section.length)
  const segments = [6,8,12][detail]
  const yoke = sheet(g,nylon,segments,detail===2 ? 16 : 8,(u,v) => {
    const t = v*2-1
    return [.19*t,.529+.098*t*t+(.041-.021*t*t)*cos(u*tau),.204-.058*t*t+.015*sin(u*tau)]
  },.19,.435,true)
  seal(yoke,segments)
  if (!detail) return
  const knob = [[.008,0],[.023,0],[.027,.005],[.028,.042],[.024,.047],[.022,.058]]
  if (detail===2) {
    const grip = sheet(g,'black',48,knob.length-1,(u,v,i,j) => {
      const [radius,y] = knob[j], r = radius + (i%2 && (j===2 || j===3) ? .0015 : 0)
      return [r*sin(u*tau),.305+y,.102+r*cos(u*tau)]
    },.178,.058,true)
    seal(grip,48)
  } else {
    seal(turn(g,'black',0,.305,.102,knob,10),10)
  }
  rod(g,'blackMetal',-.056,.36,-.043,-.144,.336,-.06,.006,.006,8)
  box(g,nylon,-.16,.333,-.068,.054,.019,.042,.007,detail).rotation.z = .2
  for (const s of [-1,1]) {
    rod(g,nylon,.179*s,.627,.146,.205*s,.627,.146,.024,.021,segments)
    rod(g,mat('steel',{color:0xa2a1a0}),.205*s,.627,.146,.207*s,.627,.146,.015,.014,segments)
    rod(g,'black',.207*s,.627,.146,.208*s,.627,.146,.006,.006,6)
  }
}

export function chair(parent,id) {
  const d = id==='D', c = id==='C', detail = d ? 2 : c ? 1 : 0
  const g = group(parent,'Desk chair '+id,d ? 3.391 : c ? 3.521 : 3.149,c ? .009 : 0,d ? 1.276 : c ? 1.076 : .89,d ? .33 : c ? -1.028 : 0)
  const nylon = mat('plastic',{color:0x24252a,roughness:.48})
  base(g,detail,nylon)
  tilt(g,detail,nylon)
  seat(g,detail,nylon)
  back(g,detail,nylon)
  block(g,0,.49,.005,.408,.93,.486)
  return g
}
