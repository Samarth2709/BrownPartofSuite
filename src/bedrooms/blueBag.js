import { Float32BufferAttribute, Vector3 } from 'three'
import { group, mat } from '../kit.js'
import { sheet, pi, tau } from '../common/forms.js'

const { abs, cos, sin, exp, hypot, max, min } = Math
const bell = t => exp(-t*t)
const fillHeight = .13

// The two end rows converge to points. Retain one triangle per segment
// there so the closed ends don't add zero-area faces to the light bake.
function closeEnds(surface,n,colors) {
  const geo=surface.geometry, index=geo.index.array
  geo.setIndex(Array.from(index).filter((_,i)=>
    i<6*n ? i%6>=3 : i>=index.length-6*n ? i%6<3 : true))
  geo.setAttribute('color',new Float32BufferAttribute(colors,3))
}

// The front panel sags between the straps. The short sides fold in at the
// mouth, while the weight of the contents keeps the bottom almost square.
function panel(a,b,t,inset=0) {
  const belly=sin(t*pi), lip=t*t, side=1-b*b, face=1-a*a
  const tuck=side*(.006*belly+.016*lip)*(.9+.1*a)
  const drag=.008*bell((t-.13-.21*(a+1))/.063)
    -.008*bell((t-.21-.21*(a+1))/.049)
    -.009*bell((a-.70+.43*t-.08*b)/.12)
    +.004*sin(10*a+5*t+2*b)+.002*sin(16*t-5*b-4*a)
  const x=a*(.092+.006*belly-tuck-inset+.004*belly*sin(8*b-9*t))
    -.013*lip+.003*b*t
  const z=b*(.058+.006*belly-inset+face*(drag*(belly+.62*t)-.004*lip))
    -.005*lip+.004*a*t
  const h=.283-.032*b-.031*a-.014*a*a+.009*sin(4*a+2*b)
    -.012*b*bell((a+.4)/.32)+.004*cos(8*b+6*a)
  const y=t*h+.005*belly*sin(9*t+4*a+3*b)
  return [x,y,z]
}

function tote(g) {
  // Trace the long side, the bent corner and the gusset, then the other half.
  const half=[]
  for(let i=0;i<=12;i++) half.push([.15*(i-6),1])
  half.push([.974,.96])
  for(let i=0;i<=6;i++) half.push([1,.29*(3-i)])
  half.push([.974,-.96])
  const outline=half.concat(half.map(([a,b])=>[-a,-b]),[half[0]])
  const arc=[0], foot=outline.map(([a,b])=>fillHeight/panel(a,b,1)[1])
  for(let i=1;i<outline.length;i++){
    const [a,b]=outline[i], [c,d]=outline[i-1]
    arc.push(arc[i-1]+hypot(.092*(a-c),.058*(b-d)))
  }

  // From the flat base to the turned hem and back down the lining.
  // Each row gives rise, inset, shade and optional footprint scale.
  const rows=[[0,0,.59,0],[0,0,.68,.91],[.014,0,.78],[.07],[.14],
    [.2],[.26],[.34],[.44],[.54],[.65],[.74],[.83],[.90],[.922,.001,.66],
    [.937,-.0007],[.986,-.0008],[1,0,1.08],[1,.002,1.03],
    [.988,.003,.84],[.928,.003,.68],[.90,.004,.52],[.83,.006,.44],
    [.74,.007,.38],[.67,.008,.33],[.55,.009,.31],[.46,.010,.29],[.36,.010,.27,0]]
  const colors=[]
  const body=sheet(g,mat('denim',{color:0x303f7b,roughness:.76,vertexColors:true}),
    outline.length-1,rows.length-1,(_,v,i,j)=>{
      const [a,b]=outline[i], [t,inset=0,shade=1,scale=1]=rows[j]
      // Ease the uneven lining down onto the level support under the knit.
      const bottom=j>=rows.length-2
      let level=t
      if(bottom) level=foot[i]
      else if(j===rows.length-3) level=(foot[i]+rows[j-1][0])/2
      const [x,y,z]=panel(a,b,level,inset)
      const dye=shade*(1-.17*(1-b*b)*a*a*t)
      colors.push(dye,dye,dye)
      const rise=j<2 ? (scale-1)*.072 : .28*(j<=17 ? t : 2-t)+max(0,inset)
      return [scale*x,bottom ? fillHeight : y,scale*z,arc[i],rise]
    },1,1,true)
  body.name='Indigo tote with folded side panels'
  closeEnds(body,outline.length-1,colors)

  // The loose webbing follows the bulge of each face, rolling on its edge
  // at the bottom of the loop. Both ends tuck into the stitched top band.
  const webbing=mat('cotton',{color:0x202c58,roughness:.8})
  for (const b of [-1,1]) {
    const path=v=>{
      const s=sin(pi*v), a=-.45*cos(pi*v)-.16*s*s*b
      const t=.952-(b>0 ? .54 : .43)*s
      const p=new Vector3(...panel(a,b,t))
      const weight=s**.62
      p.z=(p.z-.0006*b)*(1-weight)+(.084*b-.001)*weight
      return p
    }
    let length=0, center, across, normal
    sheet(g,webbing,8,24,(u,v,i)=>{
      if(i===0){
        const p=path(v), tangent=path(min(1,v+.002)).sub(path(max(0,v-.002))).normalize()
        if(center) length+=center.distanceTo(p)
        center=p
        across=new Vector3(-tangent.y,tangent.x,0).normalize()
          .applyAxisAngle(tangent,.51*sin(8*v+b)*sin(pi*v))
        normal=across.clone().cross(tangent)
      }
      const p=center.clone().addScaledVector(across,.0085*sin(tau*u))
        .addScaledVector(normal,.0012*cos(tau*u))
      return [...p,.035*u,length]
    },1,1,true).name='Slumped webbing handle'
  }
}

// Fit the dark folds into the sloping mouth. The little pale corner seen
// beside the post follows the same ridges and curls back under at its edge.
function contents(g) {
  function fold(a,b) {
    const x=.064*a-.010, z=.036*b-.004+.003*a
    const ridge=.021*bell((b+.54-.18*sin(4*a))/.31)
      -.013*bell((b+.13-.31*a)/.14)+.006*sin(8*a-2*b)+.005*cos(10*b+4*a)
    const top=.317-.022*a-.021*b+ridge
    const y=fillHeight+(top-fillHeight)*(1-a**10)*(1-b**10)
    return [x,y,z,x+.165*a**11,-z-.165*b**11]
  }
  sheet(g,mat('cotton',{color:0x212330}),26,18,(u,v)=>fold(2*u-1,1-2*v))
    .name='Charcoal knit tucked into tote'
  const ivory=mat('cotton',{color:0xeeeae3})
  sheet(g,ivory,16,12,(u,v)=>{
    const a=-.34+.52*(2*u-1)+.13*v+.03*sin(9*v)
    const b=.63-.77*v+.235*(2*u-1)+.035*sin(6*u+v)
    const [x,y,z]=fold(a,b)
    const lift=sin(pi*u)*sin(pi*v)
    return [x,y-.004+.012*lift**.48+.004*lift*cos(14*u+3*v),z,.07*u,.034*v]
  }).name='Pale cotton fold'
}

// A short bundle on the floor, with a loose cuff facing the desk. Sections
// run along X in millimetres. The underside flattens against the boards.
function heap(g) {
  const rows=[
    [107,54,-9, 0, 0],[109,58,-9,37,43],[115,62,-7,58,64],
    [124,69,-4,66,77],[133,68,-2,68,79],[143,62, 1,62,70],
    [154,59, 4,64,70],[166,63, 6,69,78],[178,56, 9,67,66],
    [186,47,11,54,54],[195,42,15,49,47],[204,42,18,48,46],
    [209,40,19,45,44,.68],[212,40,20,47,46],[222,39,22,48,45],
    [229,39,21,45,42],[231,39,21,43,38],[229,39,21,40,33,.63],
    [223,39,21,38,32,.46],[211,39,21,33,25,.33],[203,39,21,0,0,.25]]
  const colors=[]
  let length=0
  const cloth=sheet(g,mat('wool',{color:0x353642,vertexColors:true}),32,rows.length-1,(u,v,i,j)=>{
    const [x,y,z,w,h,tint=1]=rows[j]
    if(!i && j) length+=hypot(...rows[j-1].slice(0,5).map((a,k)=>a-rows[j][k]))
    const a=tau*u, t=(x-107)/124
    const gather=.09*sin(5*a+7*t)+.058*cos(8*a-9*t)+.062*sin(3*a-11*t)
      -.21*bell((sin(a)-.33*cos(t*6))/.21)*max(0,cos(a))
    const r=1+gather, shift=w ? min(1,4*t)*(4*sin(3*a+4*t)+3*cos(5*a-2*t)) : 0
    const py=max(0,y+h*cos(a)*r), shade=tint*(1+.6*gather)*(.73+.27*min(1,py/23))
    colors.push(shade,shade,shade)
    return [(x+shift)*.001,py*.001,(z+w*sin(a)*r)*.001,.34*u,.001*length]
  },1,1,true)
  cloth.name='Pooled knit and turned cuff'
  closeEnds(cloth,32,colors)
}

export function blueBag(parent,id) {
  if(id!=='D') return
  const g=group(parent,'Blue shopping bag and soft heap · D',2.68,0,.938)
  tote(g)
  contents(g)
  heap(g)
  return g
}
