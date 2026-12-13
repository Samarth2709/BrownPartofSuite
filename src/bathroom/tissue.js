import * as T from 'three'
import { box, group, mat, mesh } from '../kit.js'
import { disc, pi, sheet, slab, tau, turn } from '../common/forms.js'
import { L } from '../layout.js'

const { abs, cos, sin } = Math
const acrylic = mat('smoke', { color: 0x090b0e, roughness: .142, metalness: .025 })
const frame = mat('black', { color: 0x696b75, roughness: .43 })
const recess = mat('black', { color: 0x101114, roughness: .54 })
const halfWidth = .247
const crown = x => .278 - .025*(x/halfWidth)**2
// The grey spine extends into a shallow thumb-shaped bay in the hood.
const joint = x => .035 + .019*Math.max(0, 1-(x/.049)**2)**.72

// Each transverse station traces the underside, front, top and rear in order.
// Short quarter rounds at the two ends terminate in flat, separately shaded
// cheeks. Use equal-weight tangents at the join between long and short spans.
function casing(p, name, finish, half, profile) {
  const stations = [0,.012,.024,.034,.041,.046,.049,.060,.078,.096,.114,
    .132,.150,.166,.182,.196,.208,.218,.226,.233,half-.004]
  const columns = stations.map(x => [x,0])
  for (let i=1; i<=4; i++) {
    const a = pi*i/8
    columns.push([half-.004+.004*sin(a),.004*(1-cos(a))])
  }
  columns.unshift(...columns.slice(1).reverse().map(([x,d]) => [-x,d]))
  const rows = columns.map(([x,d]) => profile(abs(x),d).map(([y,z]) => new T.Vector3(x,y,z)))
  const n = rows.length-1, m = rows[0].length
  const distance = [0]
  for (let j=1; j<=m; j++) distance.push(distance[j-1]+rows[0][j-1].distanceTo(rows[0][j%m]))
  const shell = sheet(p,finish,n,m,(u,v,i,j) => {
    const {x,y,z} = rows[i][j%m]
    return [x,y,z,x,distance[j]]
  })
  shell.name = name
  const normal = shell.geometry.attributes.normal
  const tangent = (a,b,c) => b.clone().sub(a).normalize().add(c.clone().sub(b).normalize())
  for (let i=0; i<=n; i++) {
    const row = rows[i]
    for (let j=0; j<=m; j++) {
      const k=j%m, index=j*(n+1)+i
      if (!i || i===n) normal.setXYZ(index,i?1:-1,0,0)
      else {
        const across = tangent(rows[i-1][k],row[k],rows[i+1][k])
        const around = tangent(row[(k+m-1)%m],row[k],row[(k+1)%m])
        const dir = across.cross(around).normalize()
        normal.setXYZ(index,dir.x,dir.y,dir.z)
      }
    }
  }
  for (const i of [0,n]) {
    const face = new T.BufferGeometry(), row = rows[i]
    const uv = row.map(v => new T.Vector2(v.y,v.z))
    const tris = T.ShapeUtils.triangulateShape(uv,[])
    face.setFromPoints(row)
    face.setAttribute('uv',new T.Float32BufferAttribute(uv.flatMap(v=>v.toArray()),2))
    face.setIndex(tris.flatMap(t=>i?t:t.reverse()))
    face.computeVertexNormals()
    mesh(p,finish,face).name = name+' · end'
  }
}

function back(x,d) {
  const top = crown(x)+.0006, lip = joint(x)
  return [
    [.012+d,.005],[.012+d,.030],[.013+d*.7,.034-d*.7],[.016+d*.3,.036-d],
    [top-.031,.036-d],[top-.008,lip-d],[top-.005,lip+.0004-d],
    [top-.0016-d*.7,lip-.001-d*.7],[top-d,lip-.005],
    [top-d,.005],[top-.0016-d*.7,.0015+d*.7],[top-.005,d],[.017,d],
    [.0135+d*.7,.0015+d*.7]
  ]
}

function hood(x,d) {
  const top = crown(x), base = .002+d, lip = joint(x)
  // A shallow return under the front retains the feed lips. The curved
  // surface across the two rolls catches the moving ceiling reflection.
  const bow = .003*(x/halfWidth)**2
  const row = [
    [base+.012,.040],[base+.012,.120],[base+.010,.127],[base+.002,.132],
    [base,.137],[base,.145-bow],[base+.0015,.151-bow-d*.4],
    [.010,.155-bow-d],[.035,.157-bow-d],[.085,.158-bow-d],
    [.121,.158-bow-d],[.162,.157-bow-d]
  ]
  const flare = .0075*Math.exp(-(((x-.237)/.026)**2))
  for (let i=0; i<=13; i++) {
    const a = i*pi/26
    row.push([top-.078+(.078-d)*sin(a)+flare*sin(2*a),
      .076+(.079-bow-d)*cos(a)+flare*sin(2*a)])
  }
  row.push([top-d,lip+.005],[top-.0015-d*.7,lip+.002+d*.7],
    [top-.005,lip+.0008+d],[top-.031,.035+d],[.020,.035+d])
  return row
}

function fittings(p) {
  const lock = group(p,'Cover catch',0,crown(0)+.0006,.030)
  disc(lock,recess,0,-.0002,0,.008,.00065,20)
  disc(lock,frame,0,.00045,0,.0067,.002,20,.0061)
  for (const s of [-1,1]) {
    box(lock,recess,s*.011,.00015,0,.006,.0007,.003,.0003,1)
  }

  const lens = group(p,'Level window',0,.124,.158)
  // Small, unlettered inset with a silver lower edge visible through the tint.
  const trim = mat(0x62676a,{roughness:.29,metalness:.46})
  const glass = mat('smoke',{color:0x202328,roughness:.11,metalness:.04})
  slab(lens,recess,0,0,.0003,.074,.0028,.017,.007,.0008,4).rotation.x=pi/2
  slab(lens,glass,0,0,.0017,.068,.0015,.013,.0055,.0005,4).rotation.x=pi/2
  slab(lens,trim,0,-.0026,.0025,.064,.0008,.005,.0024,.0003,3).rotation.x=pi/2
  box(lens,0x43464a,0,.003,.00245,.054,.0009,.0004)

  for (const side of [-1,1]) {
    const feed = group(p,'Recessed feed',side*.117,.014,.091)
    slab(feed,recess,0,0,0,.205,.002,.049,.019,.0006,4)
    slab(feed,acrylic,0,-.001,.019,.182,.006,.009,.004,.001,3)
  }
}

function emptyCore(p) {
  // Visible on the return at 2:06–2:07. The tube lies lengthways on the
  // narrow rear ledge, tangent to the arched surface and next to the tile.
  const x=.106, radius=.0215, length=.103
  const angle=Math.atan(-.05*x/halfWidth**2)
  const core=group(p,'Empty paper core',x-radius*sin(angle),
    crown(x)+.0005+radius*cos(angle),radius+.0005)
  core.rotation.z=angle-pi/2
  const kraft=mat('cardboard',{color:0xc5a77d})
  const inner=mat('cardboard',{color:0x896e50})
  const edge=mat('cardboard',{color:0xcdb48c})
  const r=radius-.0013, end=length/2
  turn(core,kraft,0,0,0,[[radius,-end],[radius,end]],32)
  turn(core,inner,0,0,0,[[r,end],[r,-end]],32)
  turn(core,edge,0,0,0,[[r,-end],[radius,-end]],32)
  turn(core,edge,0,0,0,[[radius,end],[r,end]],32)
  sheet(core,mat('cardboard',{color:0xb09672}),48,1,(u,v) => {
    const a=tau*u*1.35, rho=radius+.00014
    return [rho*sin(a),(.5-u)*(length-.0008)+.00075*(v-.5),rho*cos(a)]
  },.21,.00075)
}

export function tissue(parent) {
  // Local X runs south along the tile, +Z points out into the WC.
  const p = group(parent,'WC · twin tissue dispenser',L.baths.wc.x1-.002,.575,.833,-pi/2)
  casing(p,'Mounting spine',frame,halfWidth,back)
  casing(p,'Smoked acrylic cover',acrylic,halfWidth-.001,hood)
  fittings(p)
  emptyCore(p)
  return p
}
