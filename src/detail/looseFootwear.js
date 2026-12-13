import * as T from 'three'
import { group, mat, mesh, pipe, rod } from '../kit.js'
import { sheet } from '../common/forms.js'
import { levels } from '../layout.js'
import { shoe } from './shoes.js'

// Floor collection at 10.75–13.5 s. Last dimensions and offsets are in mm.
// Local -X points toward the toe. Left and right have opposite medial curves.
const pearl = 0xeeeae3, ecru = 0xdad4c7, charcoal = 0x242428
const rubber = (color, roughness=.72) => mat('rubber', { color, roughness })
const cloth = color => mat('cotton', { color })
const suede = color => mat('wool', { color, roughness:.84 })
const unit = t => Math.max(0, Math.min(1, t))
const outline = [
  [0,0], [.021,.51], [.085,.88], [.21,1], [.36,.973], [.54,.84],
  [.69,.799], [.844,.842], [.94,.741], [.985,.438], [1,0]
]
const half = outline.length - 1, count = half * 2
const contour = point => Array.from({length:count}, (_, i) =>
  point(Math.min(i,count-i), i <= half ? 1 : -1))

// Parallel sections follow the turned-up toe. Cap across the width rather
// than fanning to the centre so they also follow the hollow of the shank.
function cap(g, finish, edge, top) {
  const geo = new T.BufferGeometry(), indices = []
  const tri = (a,b,c) => top ? indices.push(c,b,a) : indices.push(a,b,c)
  for (let i=0; i<half; i++) {
    const opp = (count-i)%count
    if (i) tri(i, opp, i+1)
    if (i+1<half) tri(i+1, opp, count-i-1)
  }
  geo.setAttribute('position', new T.Float32BufferAttribute(edge.flat(),3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(edge.flatMap(([x,,z]) => [x,-z]),2))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  mesh(g,finish,geo)
}

function shell(g, finish, rings) {
  const rise = Array(count).fill(0)
  let run
  return sheet(g, finish, count, rings.length-1, (_,__,i,j) => {
    const k = i%count, row = rings[j], p = row[k]
    if (!i) run=0
    else run+=Math.hypot(...p.map((v,a) => v-row[i-1][a]))
    if (j && i<count) rise[k]+=Math.hypot(...p.map((v,a) => v-rings[j-1][k][a]))
    return [...p,run,rise[k]]
  },1,1,true)
}

// Material overlays and laces sit on the triangles of the curved vamp.
// Coordinates here are continuous column and row numbers on a sheet.
function sample(surface, width=count, wrap=true) {
  const {position,normal} = surface.geometry.attributes
  const last = position.count/(width+1)-2
  return (u,v,mm=1) => {
    if (wrap) u=(u+width)%width
    const i=Math.min(width-1,Math.floor(u)), j=Math.min(last,Math.floor(v))
    const s=u-i, t=v-j, a=j*(width+1)+i, b=a+width+1
    const p=new T.Vector3(), tmp=new T.Vector3()
    function add(k,w) {
      p.addScaledVector(tmp.fromBufferAttribute(position,k), w)
      p.addScaledVector(tmp.fromBufferAttribute(normal,k), w*mm*.001)
    }
    if (s+t<=1) {add(a,1-s-t);add(a+1,s);add(b,t)}
    else {add(b+1,s+t-1);add(b,1-s);add(a+1,1-t)}
    return p.toArray()
  }
}

function sole(g, style, point) {
  const {stack,base,tread=base,open,formal} = style
  const height = t => stack*(formal ? .34+.66*unit((t-.43)/.29)
    : open ? .89+.11*t : .63+.37*t)
  const spring = t => (formal ? 5 : open ? 7 : 11)*unit(1-t/.22)**2 + 2*unit((t-.89)/.11)**2
  const row = (w,h) => contour((k,sign) => {
    const [t,r]=outline[k], arch = formal && k===5 ? 11 : k===6 ? 2 : 0
    return point(.5+(t-.5)*(.68+.32*w), spring(t)+height(t)*h+arch*(1-h), sign*w*r)
  })
  const bottom=row(.916,0), rim=row(1,.19), edge=row(open ? .875 : .91,open ? .78 : 1)
  cap(g,rubber(tread),bottom,false)
  shell(g,rubber(tread),[bottom,rim])
  shell(g,style.cork ? mat('cork',{color:base}) : rubber(base),
    [rim,row(.996,.864),row(.969,1),edge])
  return {edge, height, spring}
}

// Toe, vamp, instep and collar. Each station stores longitudinal fraction,
// half girth and height above the welt. The throat remains genuinely open.
const upper = [
  [[.054,0,.275],[.071,.441,.273],[.123,.77,.246],[.22,.892,.241],[.35,.88,.28],
    [.539,.78,.323],[.691,.738,.363],[.834,.786,.387],[.934,.694,.403],[.974,.399,.42],[.989,0,.425]],
  [[.197,0,.36],[.21,.384,.351],[.247,.633,.344],[.302,.769,.338],[.386,.799,.39],
    [.586,.736,.422],[.746,.713,.457],[.858,.745,.491],[.93,.665,.557],[.971,.382,.645],[.983,0,.67]],
  [[.369,0,.534],[.38,.311,.521],[.405,.543,.492],[.48,.653,.479],[.592,.702,.528],
    [.703,.717,.564],[.795,.724,.588],[.868,.715,.639],[.923,.638,.743],[.957,.376,.829],[.973,0,.848]],
  [[.601,0,.961],[.61,.262,.921],[.633,.473,.834],[.682,.587,.783],[.735,.65,.742],
    [.798,.672,.749],[.862,.675,.815],[.908,.622,.901],[.94,.506,.972],[.958,.299,.993],[.964,0,1]]
]

function closed(g, style, point, {edge,height,spring}, hand) {
  const {h,formal,skin,liner,foot=liner} = style
  const shape = upper.map((row,j) => contour((k,sign) => {
    let [t,w,r]=row[k]
    if (formal) {
      t-=unit(j-1)*unit(1-k/6)*.067
      w*=1-.067*unit((k-4)/3)
      r*=1-.156*Math.sin(k*Math.PI/10)**2
    }
    const lift = height(t) + spring(t) + (h-style.stack)*r
    return point(t, lift+.92*sign*hand*Math.sin(t*12), w*sign)
  }))
  const rows=[edge,...shape]
  const rim=rows.at(-1)
  const inside = (u,v,y) => rim.map(([x,b,z]) => [
    x*u+style.length*.00028*(1-u), y(b), z*v
  ])
  const lip=inside(.87,.81,y=>y+.0019)
  const bed=inside(.895,.695,()=>.001*(style.stack+4))
  const on=sample(shell(g,skin,rows))
  shell(g,cloth(liner),[rim,lip,inside(.79,.722,y=>y-.006),bed])
  cap(g,cloth(foot),bed,true)
  if (formal) saddle(g,on)
  else trainers(g,style,on,hand)
}

// Turned apron seam and a small brass bit sitting over the leather keeper.
function saddle(g,on) {
  sheet(g,rubber(0x211e20,.34),8,2,(u,v) =>
    on(6*u-3,3.04+.38*v+.11*Math.cos(2*Math.PI*u),1.35),.069,.021)
  sheet(g,rubber(0x49403d,.39),12,1,(u,v) =>
    on(8*u-4,1.51+.049*v+.88*(u*2-1)**2,.93),.205,.002)
  const brass=mat('brass',{roughness:.3})
  const link=(a,b,r) => rod(g,brass,...a,...b,r,r,6)
  const at=(u,v) => on(u,3.12+v,4)
  link(at(-.88,0),at(.88,0),.00144)
  for (const s of [-1,1]) {
    const a=at(s*.85,0), b=at(s*1.2,.078), c=at(s*1.48,0), d=at(s*1.2,-.078)
    for(const [p,q] of [[a,b],[b,c],[c,d],[d,a]]) link(p,q,.001)
  }
}

function trainers(g,style,on,hand) {
  const {lace=pearl,trim,runner,stripes,canvas} = style
  const accent=rubber(trim,.48), thread=cloth(lace)
  const tongue=mat('cotton',{color:style.tongue??lace,side:T.DoubleSide})
  sheet(g,tongue,4,4,(u,v) => {
    const t=2.11+2.1*v, k=(u*2-1)*(1.57+.19*v)
    const q=on(k,Math.min(4,t),1.1)
    if (t>4) {
      q[0]+=.012
      q[1]+=.009-.004*k*k
      q[2]+=.003*hand
    }
    return q
  },.043,.122)
  for(const s of [-1,1]) {
    sheet(g,accent,1,5,(u,v) =>
      on(s*(1.78+.21*v)+.62*(u-.5),2.19+1.67*v-.066*u*s,1.91),.009,.101)
  }
  // Separate flat laces rise over the tongue and pass over one another.
  for(let i=0;i<5;i++) for(const sign of i ? [-1,1] : [0]) {
    sheet(g,thread,6,1,(u,v) => {
      const row=2.36+.337*i-.337*(sign===0 ? 0 : sign>0 ? u : 1-u)
      return on((2*u-1)*(1.84+.027*i),row+.076*(v-.5),
        2.86+Math.sin(Math.PI*u)*(sign===1 ? 3.8 : 1.41))
    },.052,.0047)
  }
  if (style.bow) {
    const [x,y,z]=on(.28*hand,3.62,5)
    const cord=points => pipe(g,thread,points.map(([a,b,c]) =>
      [x+.001*a,y+.001*b,z+.001*c*hand]),.00163,12,4)
    // Short loop, long loop and the two tails lying across the instep.
    cord([[0,0,0],[-4,6,13],[-10,5,24],[-16,1,26],[-16,1,18],[-7,2,7],[0,1,0]])
    cord([[1,2,0],[4,6,-18],[0,4,-32],[-5,1,-34],[-9,0,-22],[-6,2,-9],[0,0,0]])
    cord([[-34,-21,-32],[-19,-6,-20],[-2,4,-5],[2,3,0],[-2,4,8],[-16,-4,23],[-21,-17,33]])
  }
  if (runner) {
    // The white pair has a wine-coloured horseshoe around a mesh toe box.
    sheet(g,accent,8,2,(u,v) => {
      const k=2*u-1
      return on(k*2.77,1.32+.37*v+.92*k*k,1.32)
    },.127,.017)
    sheet(g,rubber(pearl),2,2,(u,v) => on((u-.5)*.87,1.5+.82*v,2.06),.014,.037)
  }
  if (runner || canvas || stripes) for (const s of [-1,1]) {
    if (stripes) {
      for(let i=0;i<3;i++) sheet(g,rubber(pearl,.5),1,4,(u,v) =>
        on(s*(3.56+.56*i+v*.79)+.31*u,.065+v*2.36,1.45),.013,.057)
    } else {
      sheet(g,rubber(canvas ? pearl : 0xaa9f95),9,1,(u,v) => {
        const a=s>0 ? u : 1-u
        return on(s*(3.36+5.54*a),1.05+1.29*a+.25*Math.sin(6*a)+.34*v,1.63)
      },.156,.011)
    }
  }
  if (style.heel) sheet(g,rubber(style.heel,.45),6,2,(u,v) =>
    on(7+6*u,3+v-.23*(1-v)*Math.cos(2*Math.PI*u),1.15),.101,.033)
}

// Cork slides, grey felt clogs and fleece-lined house slippers all have a
// cupped, exposed heel. On the slides the vamp is cut into two bent straps.
function slipOn(g, style, point, {edge,height,spring}, hand) {
  const {open,foot,upper} = style
  const fleece=open==='slipper', slides=open==='slides'
  const lining = fleece ? mat('terry',{color:foot}) : suede(foot)
  const hollow=edge.map(([x,y,z]) => [x*.957,y-(fleece ? .002 : .004),z*.87])
  shell(g,lining,[edge,hollow])
  cap(g,lining,hollow,true)
  const fabric=mat(fleece ? 'wool' : 'cotton',{color:upper,side:T.DoubleSide,roughness:.9})
  function arch(u,t,w,h,hem=0) {
    const a=Math.PI*u, rise=Math.sin(a)
    const x=t+rise*hem
    return point(x, height(x)*.78+spring(x)-1.2+h*rise**.79, -w*Math.cos(a))
  }
  function buckle(at,row,metal) {
    const plate=mat(metal,{roughness:.47})
    const x=5+hand*2.67
    for(const side of [-1,1]) {
      sheet(g,plate,3,1,(u,v) =>
        at(x+(u-.5)*1.33,row+side*.39+.123*(v-.5),2.79),.019,.0025)
      sheet(g,plate,1,2,(u,v) =>
        at(x+side*.63+.16*(u-.5),row+.86*(v-.5),2.82),.0025,.019)
    }
    sheet(g,plate,2,1,(u,v) => at(x+hand*(u-.5),row+hand*(v-.5)*.095,3.27),.016,.002)
  }
  if (slides) {
    for(const rear of [0,1]) {
      const strap=sheet(g,fabric,10,3,(u,v) => {
        const t=.145+.207*rear+v*.164
        return arch(u,t,rear ? .862-v*.11 : .923,34+34*t, .036*v-.02)
      },.151,.044)
      buckle(sample(strap,10,false),1.56,'brass')
    }
    return
  }
  const rows=[[.02,.471,1,-.011],[.047,.641,19,-.023],[.096,.814,30,-.034],
    [.211,.917,38,-.033],[.353,.869,47,-.025],[.454,.806,54,-.019],
    [.516,.767,57,-.016],[.556,.743,60,-.009]]
  const vamp=sheet(g,fabric,10,7,(u,v,i,j) => arch(u,...rows[j]),.159,.146)
  const at=sample(vamp,10,false)
  if (fleece) {
    // The light lining turns back over the charcoal felt.
    sheet(g,lining,10,3,(u,v,i,j) =>
      at(10*u,[6,6.64,7,6.91][j],[1,3.82,2,-2.9][j]),.16,.017)
  } else {
    const strap=sheet(g,rubber(0x494749,.67),10,2,(u,v) =>
      at(u*10,5.08+1.46*v,1.69),.149,.024)
    buckle(sample(strap,10,false),1,'blackMetal')
  }
}

export function buildLooseFootwear(parent) {
  const floor=group(parent,'Entry · loose footwear',0,levels.entry,0)
  // Pose = [centre x, centre z, yaw in degrees], staggered independently.
  function place(name, dimensions, finish, left, right) {
    const [length,width,h,stack]=dimensions
    const style={length,width,h,stack,...finish}
    const pair=group(floor,name)
    // Retain the high boot's panel spacing on a shorter ankle boot.
    if (style.boot) pair.scale.y=.78
    for (const hand of right ? [1,-1] : [1]) {
      const [x,z,angle]=hand===1 ? left : right, yaw=angle*Math.PI/180
      if (style.rack) {
        shoe(pair,{...style,s:stack},hand,x,z,yaw)
        continue
      }
      const g=group(pair,hand===1 ? 'Left' : 'Right',x*.001,0,z*.001,yaw)
      function point(t,y,w) {
        const curve=.035*Math.sin(2*Math.PI*t)-.118*unit(1-3.5*t)**2
        const taper=style.formal ? 1-.25*unit(1-4.22*t) : 1
        return [(t-.5)*length*.001,y*.001,(w*taper+hand*curve)*width*.0005]
      }
      const base=sole(g,style,point)
      if (style.open) slipOn(g,style,point,base,hand)
      else closed(g,style,point,base,hand)
    }
  }

  // A single canvas low top beside the entry mat. The linen slides visible
  // below the rack are on its bottom shelf and belong to buildFootwear.
  place('Black canvas low top',[261,89,90,22],
    {skin:cloth(charcoal),base:ecru,liner:0xaaa8a4,foot:pearl,trim:charcoal,
      tongue:charcoal,canvas:true},[5096,381,-73])

  // South wall, from the shoe rack toward the turn for the stairs.
  place('Sand suede slides',[269,106,0,23],
    {open:'slides',cork:true,base:0xaf835a,tread:0x624436,upper:0xb4956a,foot:0x815937},
    [5585,1328,109],[5741,1412,94])
  place('Brass bit loafers · oxblood lining',[299,95,93,25],
    {formal:true,base:0x382923,tread:0x201d1e,skin:rubber(0x211f20,.319),
      liner:0x58212c,foot:0x762b3b},[5905,1356,64],[5956,1163,-168])
  place('Merlot and chalk mesh trainers',[286,101,112,36],
    {runner:true,bow:true,base:0xe3dbcd,tread:0xa59482,skin:cloth(pearl),trim:0x9f4548,
      liner:0xaaa69e,foot:0xc5b3ad,heel:0xa39185},[6115,1013,-158],[6339,1191,22])
  place('Graphite felt clogs',[275,107,0,27],
    {open:'clog',cork:true,base:0xa88051,tread:0x403938,upper:0x505050,foot:0xb08b58},
    [6333,1326,-147],[6525,1280,78])
  place('Ivory courts',[266,96,98,28],
    {base:0xe1dacc,skin:rubber(0xece8de,.54),trim:0xd7cfc0,liner:0xbbb9b5,
      foot:0x858284,heel:0xd3c7b6},[6762,1418,85],[6950,1485,145])

  // The north group is tucked against the ottoman and kept west of the
  // sprinkler door's sweep. The last pair sits beyond the strike jamb.
  place('Small white plimsolls',[231,79,84,19],
    {base:ecru,skin:cloth(pearl),trim:0xe2ddd5,liner:ecru,foot:0xb29284,
      tongue:0xa13d41},[7118,271,92],[7198,254,96])
  place('Black lace-ups',[258,84,98,27],
    {rack:true,dress:true,base:0x201d1f,upper:0x1c1c1f,liner:0x26262a,gloss:.34,
      lace:charcoal},[7354,391,-1],[7264,552,-53])
  place('Fleece-lined slippers',[269,110,0,24],
    {open:'slipper',base:0x332f32,upper:0x393537,foot:0xdcd4cb},
    [6949,688,-160],[7155,699,-141])
  place('Weathered boots with ochre laces',[268,98,193,34],
    {rack:true,boot:true,base:0x393537,upper:0x4a4542,tread:0x28282a,liner:0x472d21,
      tongue:0x39353a,gloss:.65,lace:0xa88442},[7366,190,-2],[7380,300,-6])
  place('Navy runners',[246,86,104,32],
    {base:0xdddcd7,tread:charcoal,skin:cloth(0x22243a),liner:0x1e1d2d,trim:0x323247,
      lace:0x232030,heel:0x38394b},[7412,474,6],[7460,564,3])
  place('Striped black trainers',[250,86,95,24],
    {base:charcoal,stripes:true,skin:rubber(0x202023,.46),liner:charcoal,trim:0x1e1d21,
      lace:charcoal,heel:pearl},[7506,711,-43],[7621,705,-49])
  place('White leather trainers by the closet',[268,95,101,26],
    {bow:true,base:0xe3dfd6,skin:rubber(pearl,.49),liner:0xc7c3bf,foot:0x928d8b,trim:ecru,
      heel:0xb6b2ad},[8211,1127,25],[8180,1348,54])
  return floor
}
