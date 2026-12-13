import { Float32BufferAttribute } from 'three'
import { group, mat } from '../kit.js'
import { sheet } from '../common/forms.js'

export function floorLabel(parent,id) {
  if (id !== 'D') return
  const p = group(parent,'Loose paper strip · D',1.774,0,1.985,-.14)
  const paper = mat(0xf6f5f0,{roughness:.88,vertexColors:true})
  const cut = mat(0xdedbd2,{roughness:.92})
  const n = 18, k = 8

  // Millimetres. The middle rests flat, with a deeper curl at one corner.
  function point(i,j,face) {
    const u = i/n, v = j/k
    const lift = Math.max(0,1-3*u)**2*(.48+1.46*v*v)
      + Math.max(0,4*u-3)**2*(1.1-.72*v)
    const x = 66.6*(u-.5) + (i===0 ? .75*v*v : i===n ? -.4*(1-v) : 0)
    const z = 14.8*(.5-v) + (j===k && i===2 ? .38 : 0)
    return [x*.001,(lift+.21*face)*.001,z*.001]
  }

  // Two broken, faded runs of ink directly in the face tint.
  const ink = [
    [0,0,0,.23,.32,.19,0,0,.18,.28,.22,0,0,.45,.52,.37,0,0,0],
    [0,0,.16,.24,0,0,.14,.19,0,.18,.21,.12,0,.25,.18,0,0,0,0]
  ]
  const colors = []
  const top = sheet(p,paper,n,k,(u,v,i,j)=>{
    const density = j===3 ? ink[0][i] : j===5 ? ink[1][i] : 0
    colors.push(1-density,1-density,1-density*.97)
    return point(i,j,1)
  },.0666,.0148)
  top.geometry.setAttribute('color',new Float32BufferAttribute(colors,3))
  sheet(p,cut,k,n,(u,v,i,j)=>point(j,i,0),.0148,.0666)

  // Separate edge normals keep the cut sharp along both curled ends.
  for (const side of [0,1]) {
    sheet(p,cut,n,1,(u,v,i)=>point(side ? n-i : i,side*k,v),.0666,.00021)
    sheet(p,cut,k,1,(u,v,i)=>point(side*n,side ? i : k-i,v),.0148,.00021)
  }
  return p
}
