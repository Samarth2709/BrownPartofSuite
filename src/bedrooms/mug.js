import { Float32BufferAttribute, Vector3 } from 'three'
import { box, group, mat } from '../kit.js'
import { sheet, signed, tau, turn } from '../common/forms.js'

const { sin, cos, abs, hypot, exp } = Math

// The tub has four short flat panels joining broad, rounded corners.
// Intersect a radial line with either the panel or its tangent arc.
function outline(u, half) {
  const x = sin(tau*u), z = cos(tau*u)
  const a = Math.max(abs(x),abs(z)), b = Math.min(abs(x),abs(z))
  const d = .43
  const r = half * (b < d*a ? 1/a : d*(a+b) + Math.sqrt((1-d)**2 - (d*(a-b))**2))
  return [r*x, r*z]
}

// Close the loft with a planar UV projection, including the flat sections
// of the square foot. Keep the smooth rim normals around the pool of cream.
function closeEnd(obj, n, start = false) {
  const g = obj.geometry, a = g.attributes, idx = Array.from(g.index.array)
  const first = a.position.count, base = start ? 0 : first-n-1
  const ring = Array.from({length:n},(_,i) => new Vector3().fromBufferAttribute(a.position,base+i))
  const center = ring.reduce((p,v)=>p.add(v),new Vector3()).divideScalar(n)
  const axis = ring[0].clone().sub(ring[n/2]).normalize()
  const normal = axis.clone().cross(ring[n/4].clone().sub(ring[3*n/4])).normalize()
  if (start) normal.negate()
  const across = normal.clone().cross(axis)
  const pos = [...a.position.array,...center.toArray()]
  const normals = [...a.normal.array,...normal.toArray()]
  const uv = [...a.uv.array,0,0]
  for (let i=0; i<n; i++) {
    pos.push(...ring[i].toArray())
    const delta = ring[i].sub(center)
    uv.push(delta.dot(axis),delta.dot(across))
    normals.push(...new Vector3().fromBufferAttribute(a.normal,base+i).toArray())
    const left = first+1+i, right = first+1+(i+1)%n
    if (start) idx.push(first,right,left)
    else idx.push(first,left,right)
  }
  g.setAttribute('position',new Float32BufferAttribute(pos,3))
  g.setAttribute('normal',new Float32BufferAttribute(normals,3))
  g.setAttribute('uv',new Float32BufferAttribute(uv,2))
  g.setIndex(idx)
}

function tub(p) {
  const navy = mat('plastic', { color: 0x222c51, roughness: .32 })
  const edge = mat('plastic', { color: 0xede7d7, roughness: .26 })
  function loft(m, rows) {
    return sheet(p,m,32,rows.length-1,(u,v,i,j) => {
      const [half,y] = rows[j], [x,z] = outline(u,half)
      return [x,y,z,.301*u,y+half*.15]
    },1,1,true)
  }
  const shell = loft(navy,[
    [.010,.0021],[.0325,.0021],[.034,0],[.036,0],[.037,.0013],
    [.037,.0045],[.038,.0058],[.038,.007],[.042,.089],
    [.042,.091],[.0436,.092],[.0436,.0935]
  ])
  shell.name = 'Tapered navy tub and inset foot'
  closeEnd(shell,32,true)
  loft(edge,[
    [.0436,.0935],[.044,.0942],[.044,.0953],[.0434,.096],
    [.041,.096],[.0403,.0952],[.0403,.088]
  ]).name = 'Rolled lip and inner lining'

  // The small pale panel faces the bed. Follow the draft of the side wall.
  const label = group(p,'Paper label',0,.055,.038+.048*(.004/.082)+.000115)
  label.rotation.x = Math.atan(.004/.082)
  box(label,'paper',0,0,0,.022,.041,.00027,.00012,1)
  const ink = mat(0x717689, { roughness: .65 })
  for (const [y,w,h] of [[.016,.017,.0022],[.012,.012,.001],[.009,.014,.001],[-.016,.014,.0014]]) {
    box(label,ink,0,y,.00016,w,h,.00008)
  }
  for (const x of [-.007,-.005,-.0025,-.001,.002,.005,.007]) {
    box(label,ink,x,-.004,.00016,x===.002 ? .0016 : .00073,.015,.00008)
  }
}

function cream(p) {
  // Raised meniscus, a shallow swirl and a trough at the spoon's neck.
  const vanilla = mat('porcelain', { color: 0xffedcb, roughness: .43 })
  const fill = sheet(p,vanilla,32,12,(u,v,i,j) => {
    const r = j===0 ? .0406 : j===1 ? .0396 : .038-.0033*(j-2)
    const [x,z] = outline(u,r)
    const a = hypot(x+.004,z-.003)
    const hollow = exp(-(((x-.036)/.009)**2+((z-.015)/.011)**2))
    const ripple = .00075*sin(238*a-2*tau*u)*Math.min(1,a/.019)
    const y = .092 + (j===0 ? .0018 : j===1 ? .00055 : 0)
      + ripple + .0011*cos(93*x+48*z) - .003*hollow
    return [x,y,z,x,-z]
  },1,1,true)
  closeEnd(fill,32)
  fill.name = 'Soft vanilla cream'
}

function spoon(p) {
  // A shallow carved bowl below the surface, a slim neck and a flat,
  // flared grip. Sections are [x, height, half width, half depth, hollow].
  const rows = [
    [-.018,.019,.002,.0006,0],[-.016,.022,.010,.00085,.002],
    [-.011,.029,.015,.001,.005],[-.005,.039,.016,.001,.006],
    [.003,.050,.013,.001,.004],[.011,.059,.007,.0013,.001],
    [.016,.066,.0054,.0016,0],[.028,.082,.006,.00165,0],
    [.040,.098,.0071,.00165,0],[.052,.115,.009,.0016,0],
    [.056,.120,.0091,.00155,0],[.0585,.123,.0079,.0015,0],
    [.060,.1245,.005,.00135,0],[.0608,.1254,.0017,.00085,0]
  ]
  const birch = mat('maple', { color: 0xf2d9b4, roughness: .57 })
  const utensil = sheet(p,birch,16,rows.length-1,(u,v,i,j) => {
    const [x,y,w,t,bowl] = rows[j]
    const lateral = signed(sin(u*tau),.65)
    const offset = t*signed(cos(u*tau),.65) + bowl*lateral*lateral
    return [x-.8*offset,y+.6*offset,.015+w*lateral,hypot(x+.018,y-.019),u*.042]
  },1,1,true)
  closeEnd(utensil,16)
  closeEnd(utensil,16,true)
  utensil.name = 'Pale wooden spoon'
  utensil.rotation.y=-.54
}

function cosmetic(p) {
  const emerald = mat('plastic', { color: 0x114332, roughness: .21 })
  const cap = mat('plastic', { color: 0x206653, roughness: .32 })
  const body = turn(p,emerald,0,0,0,[
    [0,.0015],[.014,.0015],[.016,0],[.018,0],[.020,.002],[.0205,.005],
    [.0205,.062],[.020,.066],[.018,.070],[.0145,.073]
  ],24)
  body.name = 'Emerald bottle'
  closeEnd(body,24,true)

  const paper = mat('paper', { color: 0xece6d6, roughness: .58 })
  const green = mat('paper', { color: 0x548467, roughness: .54 })
  const gold = mat('brass', { color: 0xcca473, metalness: .47 })
  const sweep = u => .019+.0045*sin(tau*u+.45)+.002*cos(2*tau*u)
  function wrap(m,low,high,r0=.02072,r1=.02072) {
    sheet(p,m,24,1,(u,v) => {
      const y = v ? high(u) : low(u), r = v ? r1 : r0
      return [r*sin(tau*u),y,r*cos(tau*u),.1302*u,y]
    },1,1,true)
  }
  wrap(green,()=>.0098,()=>.010,.0205,.02072)
  wrap(green,()=>.010,sweep)
  wrap(gold,sweep,u=>sweep(u)+.0011)
  wrap(paper,u=>sweep(u)+.0011,()=>.058)
  wrap(green,()=>.058,()=>.0595)
  wrap(green,()=>.0595,()=>.0597,.02072,.0205)

  // Narrow grip ribs end below the smooth, slightly recessed crown.
  const ribs = [.075,.076,.092,.093]
  sheet(p,cap,72,3,(u,v,i,j) => {
    // Match the 24-sided shoulder and crown exactly at both seams.
    const edge = i%3 ? .0185*cos(tau/48)/cos(tau/144) : .0185
    const r = j===0 || j===3 ? edge : .0185 + (i%3===1 ? .00048 : 0)
    return [r*sin(tau*u),ribs[j],r*cos(tau*u),u*.116,ribs[j]]
  },1,1,true).name = 'Fluted screw cap'
  const crown = turn(p,cap,0,0,0,[
    [.0185,.093],[.0183,.0945],[.0174,.0952],[.0155,.0952],
    [.0148,.0946],[.0138,.0945],[0,.0945]
  ],24)
  closeEnd(crown,24)
  turn(p,emerald,0,0,0,[
    [.0145,.073],[.0178,.073],[.0185,.074],[.0185,.075]
  ],24)
}

export function mug(parent,id) {
  if (id !== 'D') return
  const p = group(parent,'Bedside tub and travel bottle · D',0,.655,0)
  const cup = group(p,'Open navy tub',.470,0,1.360,.96)
  tub(cup)
  cream(cup)
  spoon(cup)
  cosmetic(group(p,'Travel cosmetic',.380,0,1.326,.28))
  return p
}
