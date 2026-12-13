import * as T from 'three'
import {group, mat, mesh} from '../kit.js'
import {pi} from '../common/forms.js'

const stainless = mat('steel', {color:0xd3d4d2, metalness:.92, roughness:.235,
  normalScale:new T.Vector2(.34,.34)})

// Stations on the middle of the stamping, in mm. Z, half span before the
// edge roll, centre height, half gauge, transverse rise and subdivisions.
const handle = [
  [90.7,1.6,1.74,.72,-.02,4], [90,3.65,1.52,.93,-.09,4],
  [88.4,5.43,1.36,1.04,-.16], [86,6.49,1.21,1.08,-.13],
  [83,6.84,1.14,1.10,-.04], [79,6.91,1.22,1.13,-.06],
  [72,6.67,1.61,1.16,-.21], [61,6.12,2.55,1.21,-.36],
  [43,5.18,4.51,1.23,-.38], [22,4.04,6.79,1.24,-.28],
  [4,3.12,8.32,1.27,-.17], [-10,2.58,9.12,1.31,-.09],
  [-19,2.38,9.35,1.33,-.04]
]
const bowl = [
  [-27,2.57,9.49,1.22,0], [-33,3.31,9.33,1,.16],
  [-37,4.92,8.61,.79,.88,10], [-41,7.63,7.19,.66,2.27,12],
  [-46,10.88,5.24,.6,4.16,14], [-51,13.55,3.5,.57,5.87,14],
  [-57,15.84,1.86,.56,7.49,14], [-63,17.19,.87,.56,8.45,14],
  // The spatula's bevel rests across the two high points of the lip.
  [-67,17.62,.56,.56,8.7567,14], [-71,17.61,.69,.56,8.63,14],
  [-76,17,1.27,.56,8.07,14], [-81,15.58,2.39,.56,7,14],
  [-85,13.65,3.73,.56,5.74,14], [-88.5,11.17,5.25,.56,4.33,12],
  [-91.3,8.29,6.91,.56,2.8,10], [-93.2,5.24,8.43,.54,1.35,8],
  [-94.1,2.7,9.43,.52,.39,6], [-94.4,1.09,9.77,.5,.06,4]
]
const shoulder = [
  [-24,2.46,9.03,1.28,0], [-28,2.87,8.14,1.17,.06],
  [-32,3.96,6.35,1.07,.18], [-36,5.84,4.08,.98,.39,8],
  [-40,7.98,2.09,.91,.65,10], [-43,9.2,1.14,.86,.81,12],
  [-46,9.97,.83,.83,.92,14], [-49,10.27,1.04,.8,.96,14],
  [-52,10.29,1.67,.76,.95,14], [-54.5,10.15,2.34,.73,.93,14]
]

function stamping(fork) {
  const points=[], faces=[], boundary=new Map()
  function point(x,y,z,r) {
    return {p:new T.Vector3(x,y,z), r, normal:new T.Vector3()}
  }
  // Join adjacent strips, adding samples where the metal flares. Retain
  // just the unpaired edges, including the three cuts between the tines.
  function triangle(a,b,c) {
    faces.push(a,b,c)
    for (const [i,j,k] of [[a,b,c],[b,c,a],[c,a,b]]) {
      const u=points[j].p.clone().sub(points[i].p), v=points[k].p.clone().sub(points[i].p)
      const angle=u.angleTo(v)
      points[i].normal.addScaledVector(u.cross(v).normalize(),angle)
      if (!boundary.delete(j+','+i)) boundary.set(i+','+j,[i,j])
    }
  }
  function strip(prev,row) {
    const start=points.length
    points.push(...row)
    const next=row.map((_,i)=>start+i)
    if (prev) {
      const m=prev.length-1, n=next.length-1
      let i=0,j=0
      while (i<m || j<n) {
        const d=(i+.5)*n-(j+.5)*m
        if (d<0 || (d===0 && i<m/2)) {
          triangle(prev[i],prev[i+1],next[j])
          i++
        } else {
          triangle(next[j],prev[i],next[j+1])
          j++
        }
      }
    }
    return next
  }
  let row
  for (const station of [...handle,...(fork?shoulder:bowl)]) {
    const [z,w,h,r,bend,n=6]=station
    row=strip(row,Array.from({length:n+1},(_,i)=>{
      const u=2*i/n-1
      const notch=station===shoulder.at(-1) && i%4===3
      return point(w*u,h+bend*u*u-(notch ? .36 : 0),z+(notch ? 1.32 : 0),r)
    }))
  }
  if (fork) {
    for (let k=0;k<4;k++) {
      const axis=k-1.5, outer=Math.abs(axis)>1
      let tine=row.slice(4*k,4*k+3)
      for (const [z,w,h,r,pitch,lift] of [
        [-56.2,1.25,2.83,.7,5.84,.9],[-61,1.08,4.22,.66,5.92,.81],
        [-68,.92,6.04,.61,6,.66],[-76,.79,7.57,.56,6.06,.47],
        [-84,.67,8.59,.51,6.08,.29],[-90,.5,9.22,.44,6.07,.17],
        [-93.4,.29,9.57,.35,6.03,.09],[-94.5,.12,9.74,.26,6,.04]
      ]) {
        tine=strip(tine,[-1,0,1].map(u=>{
          const x=axis*pitch+w*u
          return point(x,h+lift*(x/10.15)**2,z+(outer ? .85 : 0),r)
        }))
      }
    }
  }

  const pos=[], normals=[], tex=[], index=[]
  function vertex({p,r},normal,u,v) {
    const q=p.clone().addScaledVector(normal,r)
    pos.push(q.x*.001,q.y*.001,q.z*.001)
    normals.push(...normal)
    tex.push(u*.001,v*.001)
    return pos.length/3-1
  }
  for (const pt of points) {
    const {p,r,normal}=pt
    normal.normalize()
    if (p.y===r) normal.set(0,1,0)
    vertex(pt,normal,p.z,p.x)
    vertex(pt,normal.clone().negate(),p.z,-p.x)
  }
  for (let i=0;i<faces.length;i+=3) {
    const a=faces[i]*2,b=faces[i+1]*2,c=faces[i+2]*2
    index.push(a,b,c,a+1,c+1,b+1)
  }

  // Curl a semicircle around the entire outline, tangent to both faces.
  // Unwrap the narrow edge separately so the brushing follows each tine.
  const next=new Map(boundary.values()), prev=new Map()
  for (const [a,b] of next) prev.set(b,a)
  let i=0, length=0
  for (let j=0;j<=next.size;j++) {
    const pt=points[i], {p,normal,r}=pt
    const before=p.clone().sub(points[prev.get(i)].p).normalize()
    const after=points[next.get(i)].p.clone().sub(p)
    const out=before.add(after.clone().normalize()).cross(normal).normalize()
    for (let k=0;k<=4;k++) {
      const a=k*pi/4
      const n=normal.clone().multiplyScalar(Math.cos(a)).addScaledVector(out,Math.sin(a))
      const b=vertex(pt,n,length,r*a)
      if (j && k) index.push(b-6,b-5,b-1,b-1,b-5,b)
    }
    length+=after.length()
    i=next.get(i)
  }
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geometry.setAttribute('normal',new T.Float32BufferAttribute(normals,3))
  geometry.setAttribute('uv',new T.Float32BufferAttribute(tex,2))
  geometry.setIndex(index)
  return geometry
}

export function silverware(p,x,y,z,yaw,type) {
  const fork=type==='fork'
  const g=group(p,fork?'Dinner fork':'Tablespoon',x,y,z,yaw)
  // Espresso passes -1 mm relative to the quartz. The skillet passes the
  // steel base height, also 1 mm below the top of its nonstick coating.
  mesh(g,stainless,stamping(fork),0,.001,0)
  return g
}
