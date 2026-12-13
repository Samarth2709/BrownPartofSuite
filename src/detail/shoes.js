// Heel-out collection, facing the entrance. Last dimensions and estimated
// offsets on each shelf are in mm. Scene coordinates and UVs are in metres.
import * as T from 'three'
import { group, mat, mesh, pipe } from '../kit.js'
import { sheet } from '../common/forms.js'
import { levels } from '../layout.js'

const white = 0xeeeae2, chalk = 0xe4dfd4, ivory = 0xe5d7bb, ink = 0x202125
const navy = 0x273044, gum = 0xb6743e, coal = 0x25252a, wine = 0x66282e
const leather = (color, roughness=.49) => mat('rubber',{color,roughness})
const rubber = color => mat('rubber',{color,roughness:.72})
const cloth = color => mat('cotton',{color,roughness:.9})
const pt = (x,y,z) => new T.Vector3(x/1000,y/1000,z/1000)
const mix = (a,b,t) => a.clone().lerp(b,t)
const clamp = x => Math.min(1,Math.max(0,x))

// Half sections from the toe to the Achilles seam. Each station gives
// longitudinal fraction, half breadth and rise above the welt. The first
// contour follows the sole, the last turns back into the padded opening.
const outline = [
  [0,0],[.013,.43],[.05,.767],[.12,.94],[.224,.994],[.34,.987],[.49,.887],
  [.63,.799],[.762,.839],[.877,.86],[.948,.759],[.987,.46],[1,0]
]
const toe = [
  [.066,0,.272],[.077,.343,.263],[.102,.633,.252],[.16,.81,.247],
  [.247,.876,.253],[.35,.879,.301],[.49,.803,.371],[.625,.742,.422],
  [.767,.789,.432],[.881,.802,.423],[.949,.704,.422],[.983,.424,.43],[.994,0,.438]
]
const vamp = [
  [.201,0,.365],[.213,.317,.358],[.236,.55,.337],[.264,.702,.321],
  [.308,.762,.345],[.385,.761,.375],[.51,.735,.436],[.65,.697,.506],
  [.772,.736,.559],[.876,.78,.604],[.944,.672,.666],[.978,.407,.689],[.988,0,.704]
]
const saddle = [
  [.39,0,.551],[.392,.258,.534],[.399,.443,.49],[.419,.539,.48],
  [.495,.622,.509],[.58,.652,.557],[.663,.676,.605],[.745,.682,.644],
  [.817,.723,.685],[.882,.74,.764],[.937,.645,.832],[.966,.393,.871],[.977,0,.894]
]
const lip = [
  [.608,0,.97],[.611,.205,.956],[.621,.382,.927],[.636,.503,.873],
  [.659,.59,.838],[.706,.632,.79],[.757,.67,.765],[.807,.697,.78],
  [.856,.707,.838],[.898,.686,.919],[.934,.564,.972],[.956,.34,.998],[.964,0,1]
]
const n = 2 * (outline.length-1)
const ring = f => Array.from({length:n},(_,i)=>f(Math.min(i,n-i),i<=n/2?1:-1))
const between = (a,b,t) => a.map((p,i)=>mix(p,b[i],t))

// Share tangents at every pattern cut, including the heel centreline. Unit
// tangents keep broad panels from swallowing the normal of a narrow bevel.
function loft(parent,rows,finish) {
  const dist = rows.map(()=>[0]), heights = Array(n).fill(0)
  const edge = (a,b) => b.clone().sub(a).normalize()
  const vertices = rows.map((row,j) => row.map((p,i)=>{
    const a = row[(i+n-1)%n], b = row[(i+1)%n]
    const along = edge(a,p).add(edge(p,b))
    const up = new T.Vector3()
    if(j) {
      const prev=rows[j-1][i]
      up.add(edge(prev,p))
      heights[i]+=p.distanceTo(prev)
    }
    if(j+1<rows.length)up.add(edge(p,rows[j+1][i]))
    dist[j].push(dist[j][i]+p.distanceTo(b))
    return {p, normal:along.cross(up).normalize(), v:heights[i]}
  }))
  const parts = new Map()
  for(let j=0;j<rows.length-1;j++) for(let i=0;i<n;i++) {
    const m=finish(j,Math.min(i,n-1-i))
    if(!parts.has(m))parts.set(m,{ids:new Map(),p:[],norm:[],uv:[],idx:[]})
    const part=parts.get(m)
    function vertex(r,c) {
      const key=r*(n+1)+c
      if(!part.ids.has(key)) {
        const {p,normal,v}=vertices[r][c%n]
        part.ids.set(key,part.p.length/3)
        part.p.push(...p)
        part.norm.push(...normal)
        part.uv.push(dist[r][c],v)
      }
      return part.ids.get(key)
    }
    const a=vertex(j,i),b=vertex(j,i+1),c=vertex(j+1,i),d=vertex(j+1,i+1)
    part.idx.push(a,b,c,c,b,d)
  }
  for(const [m,{p,norm,uv,idx}] of parts) {
    const geo=new T.BufferGeometry()
    geo.setAttribute('position',new T.Float32BufferAttribute(p,3))
    geo.setAttribute('normal',new T.Float32BufferAttribute(norm,3))
    geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
    geo.setIndex(idx)
    mesh(parent,m,geo)
  }
  // Exact points on the triangular panels for laid-on welts and heel tapes.
  return (u,v,lift=.001) => {
    const i=Math.floor(u),j=Math.min(rows.length-2,Math.floor(v)),s=u-i,t=v-j
    const a=(i+n)%n,b=(a+1)%n
    const A=vertices[j][a],B=vertices[j][b],C=vertices[j+1][a],D=vertices[j+1][b]
    const p=new T.Vector3()
    function add(q,w) {p.addScaledVector(q.p,w).addScaledVector(q.normal,w*lift)}
    if(s+t<=1){add(A,1-s-t);add(B,s);add(C,t)}
    else {add(D,s+t-1);add(C,1-s);add(B,1-t)}
    return p
  }
}

// Span the arch across the width so the toe can curl independently.
function cap(g,m,row,top) {
  const geo=new T.BufferGeometry(),idx=[]
  const tri=(a,b,c)=>top?idx.push(c,b,a):idx.push(a,b,c)
  for(let i=0;i<n/2;i++) {
    const a=i,b=i+1,c=(n-i)%n,d=n-i-1
    if(i)tri(a,c,b)
    if(i+1<n/2)tri(b,c,d)
  }
  geo.setFromPoints(row)
  geo.setAttribute('uv',new T.Float32BufferAttribute(row.flatMap(p=>[p.x,-p.z]),2))
  geo.setIndex(idx)
  geo.computeVertexNormals()
  mesh(g,m,geo)
}

function sole(g,style,point) {
  const {s,base,tread=base,dress,slide,band,runner}=style
  const bottom = rubber(tread)
  const side = rubber(base)
  const shape = (scale,h) => ring((k,sign)=>{
    const [t,w]=outline[k]
    const x=.5+(t-.5)*(1-.31*(1-scale))
    const curl = (dress?6:slide?5:11)*clamp(1-t/.21)**2 + 2*clamp((t-.905)/.095)**2
    const arch = dress ? (k===6?4:k===7?10:0) : k===7 ? 1.6 : 0
    const thickness = dress ? .32+.68*clamp((t-.40)/.35) : runner ? .54+.46*t : .86+.14*t
    return point(x, curl + arch*(1-h) + s*thickness*h, w*sign*scale)
  })
  const rows=[shape(.935,0),shape(.992,.095),shape(1,.25),shape(.99,.884),shape(.961,1)]
  const edge=shape(slide ? .842 : .895,slide ? .77 : .978)
  rows.push(edge)
  const plain=tread===base && !band && !style.studs && !style.notches
  if(plain)rows.splice(2,1)
  cap(g,bottom,rows[0],false)
  const border=band ? rubber(band) : side
  const surface=loft(g,rows,(j,k)=>{
    if(plain)return side
    if(j<2)return bottom
    if(j===2 && band)return border
    return side
  })
  return {edge,surface}
}

// Lace bed and folded tongue. Sample the last here as well, so different
// throat lengths and toe spring carry through to the crossings and eyestays.
function laceUp(g,style,on,hand) {
  const {lace,upper,dress,tongue=upper,stay=upper,boot,loafer}=style
  const flap=mat('rubber',{color:tongue,roughness:.61,side:T.DoubleSide})
  const reach=boot?10:5
  const at=(a,t,h=0)=>{
    const p=on(a,Math.min(reach,t),h)
    if(t>reach) {
      const f=t-reach
      p.x+=f*(boot ? .040 : .016)
      p.y+=f*(loafer ? .049 : .032)
      p.z+=f*hand*.004
    }
    return p
  }
  const start=loafer?3.27:2.53
  const end=loafer?5.22:reach+(boot ? .87 : .49)
  sheet(g,flap,6,boot?12:6,(u,v)=>{
    const a=(2*u-1)*(2.06+.26*v-.32*v**7)
    return at(a,start+(end-start)*v-.19*v**3*(2*u-1)**2,.0016).toArray()
  },.046,boot ? .207 : .129)
  if(loafer) {
    sheet(g,leather(upper,.37),10,1,(u,v)=>at((u-.5)*8,3.75+v*.35,.0036).toArray(),.07,.021)
    return
  }
  const thread=mat('cotton',{color:lace,side:T.DoubleSide})
  const count=boot?7:dress?3:5
  const step=(boot?4.1:1.66)/(count-1)
  for(const sign of [-1,1]) {
    sheet(g,leather(stay,.56),1,boot?9:6,(u,v)=>{
      const a=sign*(2.05+.34*(1-v))+(u-.5)*1.06
      return at(a,2.69+v*(boot?4.58:2.27)-u*.055*sign,.0024).toArray()
    },.013,boot ? .186 : .121)
  }
  for(let i=0;i<count;i++) {
    const t=3+i*step
    for(const sign of i===0?[0]:[-1,1]) {
      sheet(g,thread,6,1,(u,v)=>{
        const p=t-(sign===0?0:sign>0?u:1-u)*step+(v-.5)*(dress ? .052 : .094)
        const lift=(.0036+(sign>0 ? .0021 : .0005))*Math.sin(Math.PI*u)+.0029
        return at((u*2-1)*(2.35-.23*i/count),p,lift).toArray()
      },.055,dress ? .0024 : .0045)
    }
  }
  if(style.bow) {
    const knot=at(0,reach-.28,.007)
    const path=(points,r)=>pipe(g,cloth(lace),points.map(([x,y,z])=>
      knot.clone().add(pt(x,y,z*hand))),r,13,4)
    path([[0,0,0],[-4,9,17],[-8,14,33],[-11,10,40],[-12,5,35],[-8,3,22],[0,2,0]],.0016)
    path([[0,2,0],[-7,14,-16],[-10,13,-28],[-8,6,-35],[-4,2,-30],[0,1,-17],[0,0,0]],.0016)
    path([[-37,-19,26],[-21,-10,16],[-1,2,6],[1,3,0],[-6,2,-16],[-20,-8,-36]],.00145)
  }
}

function upperShell(g,style,point,edge,hand) {
  const {s,h,upper,heel,liner,runner,boot,dress,loafer,tip,capColor,quarter}=style
  const skin = style.canvas ? cloth(upper) : leather(upper,style.gloss??.5)
  const inside = cloth(liner??(dress?0x593826:0x6b635a))
  const facing = heel ? leather(heel,.45) : skin
  const panel = quarter ? leather(quarter) : skin
  const cuff = tip ? leather(tip) : skin
  const front = capColor ? leather(capColor) : skin
  const ankle=boot?126:h
  const section=(table,j)=>ring((k,sign)=>{
    let [t,w,r]=table[k]
    const throat=clamp(1-k/8)
    if(dress) {
      t-=throat*(loafer ? .052 : .027)*clamp((j-2)/2)
      r*=1-.15*Math.sin(k*Math.PI/12)**2
      w*=1-.056*clamp((k-6)/4)
    } else if(style.low) {
      r*=1-.145*Math.sin(k*Math.PI/12)**2
    }
    if(heel && j===1 && k>=9) {
      // The top edge of the stiff counter curves under a contrasting yoke.
      const lift=style.archPanel ? [.01,.069,.12,.146] : [.094,.067,.033,.025]
      r+=lift[k-9]
    }
    const base = s*(runner ? .54+.46*t : .86+.14*t)
    const spring = 5*clamp(1-t/.22)**2
    const fold = .95*hand*sign*Math.sin(t*14)*j/4
    return point(t,base+spring+(ankle-s)*r+fold,w*sign)
  })
  const box=section(toe,1), quarters=section(vamp,2), bridge=section(saddle,3)
  const rim=section(lip,4)
  const swell=between(edge,box,.39)
  for(const p of swell) {p.z*=1.043;p.x*=1.008}
  const rows=[edge,swell,box,quarters,bridge,rim]
  if(boot) {
    // Puckered shaft, turned leather ankle pad and russet inner lining.
    const shaft=(height,width,lean)=>ring((k,sign)=>{
      const [t,w]=lip[k]
      return point(.77+(t-.77)*1.09+lean,height-14*Math.sin(k*Math.PI/12)**2
        +1.5*hand*sign,w*width*sign)
    })
    rows.push(shaft(h-62,1.06,.004),shaft(h-38,1.112,-.008),
      shaft(h-33,1.26,-.009),shaft(h-6,1.25,-.011),shaft(h,1.17,-.011))
  } else if(runner) {
    // The bands of the running shoe dip together under the ankle.
    rows.splice(4,1,...[.22,.39,.53,.7,.83].map(t=>between(quarters,rim,t)))
  }
  const last=rows.length-1
  const roll=rows[last].map(p=>pt(1000*p.x*.84+style.length*.047,1000*p.y+1.6,850*p.z))
  const lining=roll.map(p=>pt(1000*p.x*.906+style.length*.027,1000*p.y-5,894*p.z))
  const insole=lining.map(p=>pt(1000*p.x*1.13-style.length*.04,s+5,890*p.z))
  rows.push(roll,lining,insole)
  const stripe=runner && leather(0xba4544)
  const binding=style.binding?cloth(style.binding):inside
  const on=loft(g,rows,(j,k)=>{
    if(j>last)return inside
    if(j===last)return binding
    if(boot && j>=7)return leather(0x513526,.48)
    if(runner && (j===4 || j===6 || j===8))return stripe
    if(j===4 && k>=9)return cuff
    if(j>=2 && k>=9)return facing
    if(j<=2 && k>=7)return panel
    if(j<2 && k<4)return front
    if(j===0 && style.welt)return rubber(style.welt)
    return skin
  })
  cap(g,cloth(style.footbed??(dress?0x39251c:0x404047)),insole,true)
  // Refer to fixed tongue stations across the additional contrast bands.
  const bed=runner?(u,v,d)=>on(u,v<=3?v:3+(v-3)*3,d):on
  if(style.lace || loafer)laceUp(g,style,bed,hand)
  return {on,last}
}

function details(g,style,on,last,soleAt) {
  const {tape,pull,side,cross,studs,notches,dress,yoke}=style
  if(style.runner) {
    // Glossy recessed-looking heel window with its surround moulded in white.
    sheet(g,leather(0xbda584,.28),24,3,(u,v)=>{
      const round=Math.sin(Math.PI*v)
      return soleAt(12+(2*u-1)*(3.13+.2*round),2.02+.76*v,.0012).toArray()
    },.19,.02)
  }
  if(style.quarter) {
    sheet(g,leather(style.quarter),18,1,(u,v)=>
      on(9+u*6,3.68+.48*Math.cos((u-.5)*Math.PI*2)+.32*v,.0014).toArray(),.13,.007)
  }
  if(dress) {
    sheet(g,leather(style.upper,.32),18,1,(u,v)=>
      on(7.5+9*u,last-.32+.13*v,.00088).toArray(),.21,.002)
  }
  if(side)for(const sign of [-1,1]){
    sheet(g,leather(side),21,2,(u,v)=>{
      const f=sign>0?1-u:u,k=3.7+7.1*f
      return on(12+sign*(12-k),1.3+1.6*f+(v-.5)*.84,.00165).toArray()
    },.182,.013)
    if(cross)for(const direction of [-1,1]) {
      sheet(g,leather(side),1,7,(u,v)=>on(12+sign*(6.95-.87*direction*v)
        +.46*(u-.5),.2+v*2.65,.00225).toArray(),.016,.041)
    }
  }
  if(cross)for(const sign of [-1,1]){
    // White crossed layers wrap around the curved heel of the canvas pair.
    const strap=(color,width,lift)=>sheet(g,leather(color),16,1,(u,v)=>
      on(9+6*u,2.49+sign*(u-.5)*3.23+width*(v-.5),lift).toArray(),.15,.011)
    strap(0xbeb09a,.59,.0022+.0007*sign)
    strap(0xf1e8d6,.47,.0026+.0007*sign)
  }
  if(yoke) {
    // Tapered leather patch at the base of the broad high-top pull tab.
    sheet(g,leather(yoke,.42),12,5,(u,v,i,j)=>{
      const a=2*u-1, half=[.98,1.73,2.2,1.59,1.12,1][j]
      return on(12+a*half,1.58+v*3.42+.48*a*a*(1-v),.00205).toArray()
    },.058,.074)
  }
  if(dress||tape||pull||style.archPanel) {
    const width=(tape||pull) ? .39 : .055
    const color=tape??(pull?style.upper:style.welt??style.upper)
    const start=yoke?2:tape?1:0
    sheet(g,cloth(color),2,last-start,(u,v)=>on(12+(u*2-1)*width,
      start+(last-start)*v,.00074).toArray(),width*.036,.096)
  }
  if(pull) {
    const path=[[2,-10],[5,1],[6,pull-4],[5,pull-1],[2,pull],[-1,pull-2],[-4,0],[-6,-6]]
    sheet(g,mat('cotton',{color:tape??style.upper,side:T.DoubleSide}),1,path.length-1,(u,v,i,j)=>{
      const [x,y]=path[j]
      return on(12,last).add(pt(x,y,(.5-u)*(yoke?29:15))).toArray()
    },.015,(2*pull+22)/1000)
  }
  if(studs||notches) {
    for(let i=0;i<15;i++) {
      const a=7.75+i*.60
      sheet(g,studs?leather(0xd9b570):rubber(0xaa8d66),1,1,(u,v)=>
        soleAt(a+u*(studs ? .243 : .078),.76+v*1.72,.00125).toArray(),.005,.008)
    }
  }
}

// The clog on the third shelf has a deep, open cork heel and dark vamp.
// The two linen slides at the foot have a shorter, open toe strap.
function slipOn(g,style,edge,point) {
  const clog=style.slide==='clog'
  const footbed=edge.map(p=>pt(965*p.x,1000*p.y-2,900*p.z))
  const lining=cloth(clog?0xb49771:0x947e67)
  loft(g,[edge,footbed],()=>lining)
  cap(g,lining,footbed,true)
  const strap=mat('cotton',{color:style.upper,roughness:.82,side:T.DoubleSide})
  sheet(g,strap,10,clog?7:4,(u,v)=>{
    const a=Math.PI*u
    const t=clog ? .059+.52*v : .206+.304*v
    const w=clog ? .69+.227*Math.sin(Math.PI*v) : .91-.105*v
    const h=clog?3+55*v**.55:36+24*v
    return point(t-.036*Math.sin(a)*Math.cos(v*Math.PI),
      style.s*.756+6*(1-v)**5+h*Math.sin(a)**.76,-w*Math.cos(a)).toArray()
  },.158,clog ? .159 : .084)
}

export function shoe(p,style,hand,dx,z,yaw,roll=0) {
  const g=group(p,hand===1?'Left':'Right',dx/1000,0,z/1000,yaw)
  const {length,width,dress}=style
  function point(t,y,w) {
    const medial = -.093*clamp(1-3*t)**2+.04*Math.sin(2*Math.PI*t)
    const girth = dress ? 1-.18*clamp(1-5*t)-.06*clamp((t-.7)/.22) : 1
    return pt((t-.5)*length,y,(w*girth+medial*hand)*width/2)
  }
  const {edge,surface}=sole(g,style,point)
  let anchor
  if(style.slide)slipOn(g,style,edge,point)
  else {
    const {on,last}=upperShell(g,style,point,edge,hand)
    details(g,style,on,last,surface)
    if(style.loose)anchor=on(hand*2.12,4.66,.0029)
  }
  if(roll) {
    // Raise only as far as needed to leave the outer tread touching the tray.
    g.rotation.order='YXZ'
    g.rotation.x=roll
    let low=0
    for(const part of g.children){
      const a=part.geometry.attributes.position
      for(let i=0;i<a.count;i++)low=Math.min(low,a.getY(i)*Math.cos(roll)-a.getZ(i)*Math.sin(roll))
    }
    g.position.y=-low
  }
  if(anchor) {
    g.updateMatrix()
    return anchor.applyMatrix4(g.matrix).add(p.position)
  }
}

function looseLace(g,anchor,path) {
  const lace=mat('cotton',{color:white,side:T.DoubleSide})
  const curve=new T.CatmullRomCurve3([anchor,...path.map(q=>pt(...q))])
  sheet(g,lace,1,26,(u,v)=>{
    const twist=v*.87+.49*Math.sin(v*12),width=(u-.5)*6
    return curve.getPoint(v).add(pt(width*Math.sin(twist),0,width*Math.cos(twist))).toArray()
  },.006,curve.getLength())
}

// Positive offsets from a pair centre go towards the left end of the rack.
// Depth stagger, toe-in and two tipped shoes are deliberate in the top row.
export function buildFootwear(parent) {
  const rack=group(parent,'Entry · rack footwear',0,levels.entry,0)
  const trays=Array.from({length:10},(_,i)=>group(rack,'Footwear · tier '+(i+1),0,1.604-i*.172))
  function pair(tier,name,x,z,dimensions,upper,base,options={}) {
    const [length,width,h,s]=dimensions
    const p=group(trays[tier-1],name,x/1000,0,z/1000)
    const style={length,width,h,s,upper,base,...options}
    const {gap=97,stagger=5,angle=.015,splay=.024,tilt=[]}=style
    return [
      shoe(p,style, 1,stagger,gap/2,angle+splay,tilt[0]),
      shoe(p,style,-1,-stagger,-gap/2,angle-splay,tilt[1])
    ]
  }

  pair(1,'Chestnut and ivory courts',5182,1448,[284,89,110,26],white,ivory,
    {quarter:0x784736,tip:white,heel:white,capColor:0x956749,tape:0x75412a,
     stay:0x986853,lace:chalk,liner:ivory,notches:true,stagger:-7,angle:-.013})
  pair(1,'White high tops with dark counters',5189,1251,[293,90,125,33],0xe6e6e4,0xe4dfcf,
    {band:0x33353f,tread:0xbdb39e,yoke:coal,tongue:ink,liner:ink,stay:coal,
     lace:white,tape:coal,pull:12,angle:.021,stagger:3})
  pair(1,'Indigo suede with gum soles',5171,1062,[275,82,104,29],0x29364d,0xc07b42,
    {canvas:true,archPanel:true,heel:0xf6e2ac,tip:0xf6e2ac,liner:navy,lace:navy,tilt:[-.54,0],
     gap:106.3,stagger:6,angle:-.006,splay:.009})
  const [left,right]=pair(1,'Ecru with burnt orange tread',5178,861,[276,80,102,38],0xe6dbc5,0xc5b391,
    {tread:0xc5552f,band:0xc57143,lace:chalk,side:0x617478,pull:32,liner:ivory,loose:true,
     tilt:[0,.327],gap:90.6,stagger:9,angle:.007,splay:.004})
  looseLace(trays[0],left,[[5215,85,943],[5230,66,948],[5260,22,955],[5304,3,957],
    [5314,1,956],[5321,-10,954],[5322,-23,949],[5317,-45,939],[5314,-61,933]])
  looseLace(trays[0],right,[[5219,87,797],[5226,63,787],[5256,14,774],[5306,3,775],
    [5315,1,776],[5320,-8,777],[5324,-26,780],[5325,-60,786],[5329,-80,788]])

  pair(2,'Blue canvas',5190,1447,[280,87,103,27],0x314568,0x263752,
    {canvas:true,liner:0x182339,lace:navy,tip:0x3e5680,stagger:-2,angle:.008})
  pair(2,'Chalk with green heel panels',5178,1254,[275,89,101,18],0xe3d8bf,ivory,
    {tread:0x8f6147,heel:0x29835a,tip:0x318961,liner:0xbfb497,lace:chalk,stagger:7})
  pair(2,'Striped air runners',5191,1059,[296,91,125,41],0xe4dccc,white,
    {runner:true,tread:0xb63830,liner:navy,binding:0xbd3c40,tape:navy,lace:chalk,stagger:-4,
     tongue:navy,capColor:0xccc2b5,splay:.011,angle:-.009})
  pair(2,'Cross strap canvas shoes',5177,864,[276,89,85,15],0xede6d7,0xd9cdb6,
    {low:true,canvas:true,cross:true,band:navy,side:navy,tread:ink,liner:0xb5a996,
     lace:white,stagger:-4,splay:.01,angle:0})

  pair(3,'Open cork clogs',5175,1447,[272,88,82,34],0x252728,0xb88c5c,
    {slide:'clog',tread:0x715539,stagger:-7})
  pair(3,'Patent lace-ups',5175,1254,[298,85,101,27],0x19191d,0x303033,
    {dress:true,gloss:.23,liner:ink,lace:ink,stagger:6,angle:-.017})
  pair(3,'Oxfords with stacked heels',5184,1058,[304,91,100,25],0x252022,0x79402d,
    {dress:true,gloss:.38,tread:ink,liner:0x2d1f1b,lace:0x251719,bow:true,stagger:3,angle:.006})
  pair(3,'Black loafers with saddle lining',5179,864,[298,89,93,32],0x252628,0x29292c,
    {dress:true,loafer:true,tongue:0x774723,liner:0x714328,gloss:.36,angle:.006,stagger:-5})

  pair(4,'Russet leather loafers',5175,1446,[287,89,94,25],0x68392c,0x322724,
    {dress:true,loafer:true,gloss:.37,liner:0x45241b,stagger:6,angle:.018})
  pair(4,'Low white trainers with gray tabs',5204,1242,[286,91,91,20],0xe8e6e0,0xe4dfd2,
    {heel:0x535a5f,tip:0x535a5f,liner:0xb2b3b2,lace:white,low:true,stagger:-7,angle:.112,
     splay:.017,gap:103})

  pair(5,'Vanilla leather',5174,1448,[271,86,101,24],0xded4c0,0xd7c29d,
    {liner:0x55504b,lace:ivory,stagger:6,angle:-.015})
  pair(5,'Burgundy and graphite runners',5188,1254,[292,89,120,35],0x342f36,white,
    {liner:ink,tread:wine,welt:0xa23037,heel:0x50353a,tip:0x93424c,lace:ink,stagger:-4})
  pair(5,'Black shoes with brass welts',5181,1059,[295,91,105,30],ink,0x302a27,
    {lace:ink,liner:ink,studs:true,tread:ink,gloss:.39,stagger:3,angle:-.01})
  pair(5,'Black canvas with white tape',5161,861,[269,83,90,22],ink,chalk,
    {canvas:true,lace:white,side:white,liner:ink,low:true,stagger:13,angle:.034,splay:.015})

  pair(6,'Soft black slip-ons',5174,1443,[279,88,88,23],0x242427,ink,
    {loafer:true,liner:ink,low:true,stagger:-4})
  pair(6,'Powder blue and white',5184,1248,[276,88,109,30],0xcadbea,white,
    {lace:white,liner:navy,heel:0xe5ebee,welt:0x9cb9d6,stagger:-9})
  pair(6,'Off-white walking shoes',5193,1043,[285,90,99,28],chalk,0xdad5c9,
    {canvas:true,lace:white,liner:0x55545a,stagger:9,angle:-.088,gap:106})

  pair(7,'White courts with honey soles',5200,1256,[279,87,96,21],white,white,
    {tread:gum,lace:white,liner:0xa9a39b,stagger:-11,angle:.059})
  pair(8,'White mesh trainers',5178,1431,[274,89,107,34],0xe6e5e0,white,
    {canvas:true,lace:white,liner:0xadaba8,stagger:9,angle:-.057})
  pair(8,'Wheat nubuck work boots',5189,872,[298,92,222,34],0xd7ab59,0x986235,
    {boot:true,canvas:true,lace:0x8a5627,liner:0x65432b,tongue:0xd4a34e,tread:0x60452a,
     angle:-.006,splay:.005,stagger:3,gap:101})
  pair(9,'Cream plimsolls',5178,1425,[271,88,87,22],0xe0d1b2,0xdfcca6,
    {canvas:true,liner:0x513829,heel:0x815c45,lace:ivory,stagger:-5,angle:.039})

  pair(10,'Dark flats',5176,1440,[268,86,82,17],ink,0x302f32,
    {loafer:true,low:true,liner:0x3f3430,angle:.023})
  pair(10,'White canvas low tops',5174,1206,[277,88,91,22],chalk,chalk,
    {canvas:true,lace:chalk,liner:0x888581,stagger:19,angle:-.113,gap:112})
  pair(10,'Linen slides at the lip',5213,947,[259,90,79,20],0xb5a187,0x9c8569,
    {slide:'slide',tread:0x775e49,angle:.092,splay:-.038,gap:121,stagger:18})
  return rack
}
