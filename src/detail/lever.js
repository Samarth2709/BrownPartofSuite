import * as T from 'three'
import { box, group, mat, mesh, rod } from '../kit.js'
import { signed, slab, tau, turn } from '../common/forms.js'

const { sin, cos, PI, hypot } = Math
const grips = new Map()

// Sweep a round neck into a flattened bar and back towards the door. Stations
// are in mm. The two bends share tangents with the long faces of the grip.
function grip(fine) {
  if (grips.has(fine)) return grips.get(fine)
  const rings = [[0,23,0,11.4,11.4,1]]
  if (fine) rings.push([0,34,0,11.2,11,.88])
  const steps = fine ? 5 : 3, sides = fine ? 16 : 12
  for (let i=0;i<=steps;i++) {
    const a=PI/2*i/steps
    rings.push([15-15*cos(a),45+15*sin(a),a,10.5,9.6,.59])
  }
  for (let i=0;i<=steps;i++) {
    const a=PI/2*(1+i/steps)
    rings.push([104-14*cos(a),46+14*sin(a),a,8.5,9.3,.55])
  }
  rings.push([118,29,PI,8.4,9,.55])
  if (fine) rings.push([118,28,PI,8,8.6,.55,PI/4])
  rings.push([118,27.5,PI,6.9,7.5,.55,PI/2])

  const pos=[], normal=[], uv=[], index=[]
  const stride=sides+1
  let distance=0
  for (let j=0;j<rings.length;j++) {
    const [x,z,a,w,h,e,roll=0]=rings[j]
    if (j) distance+=hypot(x-rings[j-1][0],z-rings[j-1][1])
    const ca=cos(a), sa=sin(a)
    for (let i=0;i<=sides;i++) {
      const t=PI+tau*(i%sides)/sides, c=cos(t), s=sin(t)
      const r=w*signed(c,e), y=h*signed(s,e)
      pos.push((x-r*ca)*.001,y*.001,(z+r*sa)*.001)
      // Analytic section normals keep the broad satin highlight continuous
      // through the elbows. The brushing follows the length of the stock.
      const u=signed(c,2-e)/w, v=signed(s,2-e)/h, k=cos(roll)/hypot(u,v)
      normal.push(-ca*u*k+sa*sin(roll),v*k,sa*u*k+ca*sin(roll))
      uv.push(distance*.001,i/sides*.07)
      if (i && j) {
        const d=j*stride+i, b=d-stride
        index.push(b-1,d-1,b,b,d-1,d)
      }
    }
  }
  // Flat underside of the free end, with its own planar grain.
  const tip=pos.length/3
  for (let i=0;i<sides;i++) {
    const k=(tip-stride+i)*3
    pos.push(pos[k],pos[k+1],pos[k+2])
    normal.push(0,0,-1)
    uv.push(pos[k],pos[k+1])
    if (i>=2) index.push(tip,tip+i,tip+i-1)
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('normal',new T.Float32BufferAttribute(normal,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setIndex(index)
  grips.set(fine,g)
  return g
}

// The entrance reader mounts directly to the painted leaf. On the wood
// doors the whole assembly sits over a thin, radiused stainless backplate.
function casing(p,metal,front) {
  if (!front) {
    slab(p,metal,0,.104,.002,.091,.004,.323,.006,.0009,2).rotation.x=PI/2
    for (const x of [-.0355,.0355]) for (const y of [-.0475,.2555]) {
      rod(p,metal,x,y,.0038,x,y,.0052,.003,.0022,6)
    }
  }
  const trim=group(p,'Reader housing',0,.185)
  const body=mat('plastic',{color:front?0x0c0e11:0x1e2022,roughness:front?.39:.46})
  const lens=mat('smoke',{color:0x121417,roughness:.25,metalness:.08})
  const base=front ? 0 : .004
  slab(trim,'rubber',0,0,(base+.008)/2,.057,.008-base,.097,.006,.0008,2).rotation.x=PI/2
  box(trim,body,0,0,.022,.058,.098,.030,.0065,front?3:2)
  slab(trim,lens,0,-.001,.0375,.051,.007,.089,.007,.0016,front?3:2).rotation.x=PI/2
  box(trim,0x394a43,0,.031,.04125,.009,.0018,.0006)
}

// Local +Z faces away from the leaf. All parts stay on the existing hinge
// hierarchy, with the pivot of the lever at the supplied latch origin.
export function handle(p,sign,reader,push,generic,front) {
  const fine=reader && front
  const metal=mat('steel',{color:fine?0xb1b7bc:0xc6c5c0,metalness:fine?.80:.63,roughness:fine?.27:.36})
  const bright=mat('steel',{color:0xd2d1cc,metalness:.69,roughness:.29})
  const z=reader && !front ? .004 : 0
  if (reader) casing(p,metal,front)

  function trim(y,m,profile,n) {
    turn(p,m,0,y,0,profile,n).rotation.x=PI/2
  }
  if (!generic) {
    trim(.092,metal,[
      [.024,z],[.0235,.008],[.021,.0155],[.019,.017],[.013,.017]
    ],fine?20:14)
    rod(p,bright,0,.092,.016,0,.092,.019,.0158,.0146,fine?20:14)
    if (!push) box(p,metal,0,.092,.025,.026,.009,.015,.004,1)
  }

  trim(0,metal,[
    [.031,z],[.0306,.0055],[.029,.008],[.026,.009],[.014,.009]
  ],fine?24:16)
  trim(0,bright,[
    [.016,.008],[.016,.011],[.013,.015],[.0124,.024],[.0105,.025]
  ],fine?20:12)
  const bar=mesh(p,metal,grip(fine))
  bar.name='Satin lever with rounded return'
  bar.rotation.z=sign>0 ? .021 : PI-.021
}
