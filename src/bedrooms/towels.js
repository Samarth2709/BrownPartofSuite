import * as T from 'three'
import { mat } from '../kit.js'
import { pi, sheet, tau } from '../common/forms.js'

const { sin, cos, min, max } = Math
const mix = (a,b,t) => a+(b-a)*t
const bell = (x,width) => Math.exp(-((x/width)**2))
const curve = points => new T.CatmullRomCurve3(points,false,'catmullrom',.43)
const mm = ([x,y,z]) => new T.Vector3(x/1000,y/1000,z/1000)

// Give the terry two faces and a rolled binding. The perimeter runs along
// the boundary in front-face winding. Both sides share its rounded lip.
function terry(leaf,name,color,n,k,sample) {
  const tones=[], pile=[]
  const cloth=sheet(leaf,mat('terry',{color,vertexColors:true}),n,k,(u,v,i,j)=>{
    const [p,s,t,shade,loft=.0017]=sample(u,v,i,j)
    tones.push(shade)
    pile.push(loft)
    return [p.x,p.y,p.z,s,t]
  })
  cloth.name=name
  const g=cloth.geometry, {position,normal,uv}=g.attributes
  const count=position.count, faces=Array.from(g.index.array)
  const points=[], tex=[], colors=[], edge=[], step=n+1
  const at=i=>new T.Vector3().fromBufferAttribute(position,i)
  const out=i=>new T.Vector3().fromBufferAttribute(normal,i)
  for (const side of [1,-1]) for (let i=0;i<count;i++) {
    points.push(...at(i).addScaledVector(out(i),side*pile[i]))
    tex.push(uv.getX(i),uv.getY(i))
    const c=tones[i]
    colors.push(c,c,c)
  }
  for (let i=0;i<g.index.count;i+=3)
    faces.push(count+faces[i],count+faces[i+2],count+faces[i+1])
  for (let i=0;i<n;i++) edge.push(i)
  for (let j=0;j<k;j++) edge.push(j*step+n)
  for (let i=n;i>0;i--) edge.push(k*step+i)
  for (let j=k;j>0;j--) edge.push(j*step)
  const size=edge.length
  for (let l=0;l<size;l++) {
    const next=(l+1)%size, a=edge[l], b=edge[next], prev=edge[(l+size-1)%size]
    const c=2*count+l, d=2*count+next
    const tangent=at(b).sub(at(a)).normalize().add(at(a).sub(at(prev)).normalize())
    points.push(...at(a).addScaledVector(tangent.cross(out(a)).normalize(),.0018))
    const i=a%step, j=Math.floor(a/step)
    tex.push(uv.getX(a)+.002*((i===n)-(i===0)),uv.getY(a)+.002*((j===k)-(j===0)))
    const tint=tones[a]*1.12
    colors.push(tint,tint,tint)
    faces.push(a,c,b,b,c,d,c,a+count,d,d,a+count,b+count)
  }
  g.setIndex(faces)
  g.setAttribute('position',new T.Float32BufferAttribute(points,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(tex,2))
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  g.deleteAttribute('normal')
  g.computeVertexNormals()
  return i=>new T.Vector3().fromBufferAttribute(g.attributes.position,2*count+i)
}

// Sections in right-leaf millimetres, from the long inside drop up across
// the 20 mm cap and down over the collar. The last three columns hang past
// the free edge. They turn under the high fold, then flare over the sleeve.
const grey = [
  [[94,1118,43],[186,1094,53],[292,1087,46],[403,1099,55],[507,1115,55],[578,1107,-1],[596,1087,-128]],
  [[90,1253,49],[184,1237,48],[290,1234,43],[401,1243,45],[471,1251,45],[535,1242,0],[561,1221,-90]],
  [[85,1424,54],[184,1413,42],[289,1403,44],[396,1417,55],[446,1422,51],[491,1411,16],[520,1392,-52]],
  [[79,1610,46],[183,1601,45],[291,1590,42],[392,1567,51],[439,1544,58],[468,1535,37],[489,1514,-8]],
  [[78,1795,38],[185,1784,39],[294,1769,41],[396,1751,44],[439,1700,55],[458,1669,51],[481,1643,41]],
  [[77,1912,32],[185,1908,34],[295,1902,32],[409,1895,35],[442,1844,41],[466,1786,45],[489,1733,13]],
  [[76,1975,27],[184,1975,28],[294,1975,29],[420,1974,29],[448,1931,33],[470,1841,37],[498,1770,27]],
  [[76,1983,21],[184,1984,21],[294,1983,21],[422,1984,21],[449,1964,19],[471,1863,21],[502,1789,14]],
  [[76,1984,9],[184,1985,9],[294,1984,9],[422,1985,9],[449,1967,7],[471,1872,3],[504,1796,-12]],
  [[76,1983,-2],[184,1984,-2],[294,1983,-2],[422,1984,-2],[449,1963,-7],[471,1867,-17],[504,1789,-44]],
  [[76,1974,-10],[184,1973,-11],[294,1974,-10],[420,1973,-11],[448,1932,-22],[469,1844,-36],[496,1773,-65]],
  [[71,1912,-32],[182,1905,-29],[295,1908,-34],[409,1890,-40],[442,1851,-49],[465,1797,-60],[481,1734,-60]],
  [[40,1814,-76],[176,1806,-58],[296,1808,-63],[393,1794,-69],[431,1761,-70],[455,1723,-78],[472,1707,-74]],
  [[28,1681,-103],[164,1683,-89],[284,1685,-92],[387,1677,-102],[426,1661,-112],[458,1654,-121],[487,1651,-144]],
  [[13,1550,-139],[153,1555,-121],[273,1554,-115],[375,1543,-122],[423,1534,-118],[465,1516,-104],[503,1503,-83]],
  [[4,1444,-163],[145,1433,-129],[267,1418,-137],[371,1395,-125],[427,1382,-118],[476,1361,-110],[529,1347,-100]]
]

function bathTowel(leaf) {
  const rails=grey[0].map((_,i)=>curve(grey.map(row=>mm(row[i]))))
  // Give the woven borders their own pairs of closely spaced rows so the
  // stripe bends with the pile without a second surface or a decal.
  const border=[[0,1.28],[.065,.77],[.095,1],[.423,1],[.45,1.66],
    [.68,1.66],[.702,.92],[.832,1]]
  const rows=[...border]
  for (let j=1;j<14;j++) {
    const steps=j>=5 && j<=10 ? 2 : 3
    for (let i=0;i<steps;i++) rows.push([j+i/steps,1])
  }
  for (const [d,tone] of border.slice().reverse()) rows.push([15-d,tone])
  const sections=rows.map(([s])=>curve(rails.map(c=>c.getPoint(s/15))))
  const length=[0,.145,.317,.502,.687,.805,.868,.879,.891,.903,.916,.985,1.088,1.222,1.357,1.49]
  terry(leaf,'Grey bath towel · woven borders',0x86848a,40,rows.length-1,(u,v,i,j)=>{
    const [s,band]=rows[j], p=sections[j].getPoint(u)
    const b=min(14,Math.floor(s)), t=mix(length[b],length[b+1],s-b)
    const free=max(0,2*u-1)
    const drape=min(1,Math.abs(t-.891)*4.6)
    // The loose corner lifts off the rail at the hinge. The middle of
    // the fold bears on the top edge under the weight of the longer drop.
    const corner=max(0,1-6*u)**2
    const ear=corner*bell(s-8.6,2.05)
    p.x-=.064*ear
    p.y+=.042*ear-.0015*bell(s-8,1.8)
    p.z-=.061*corner*T.MathUtils.smoothstep(s,6,9)*(1-T.MathUtils.smoothstep(s,10,13))
    const a=tau*u+.105*sin(6*t+u*5)+.06*sin(t*12-u*7)
    const wave=sin(5*a+.8*cos(t*5))+.47*sin(8*a+t*3)+.18*cos(13*a+t*8)
    const outer=s>8 ? -1 : 1
    const folds=drape*(1-free)**2*(s>8 ? .014 : .008)*wave
    p.z+=outer*folds
    p.x+=.004*drape*(1-free)**2*sin(3*a+t*7)+free*.003*sin(11*t+u*3)
    p.y+=drape*(1-free)*(.004*sin(3*a+4*t)+.002*cos(7*a-t*5))
    const curl=free**3*bell(s-5.5,1.25)
    const shade=band*(1+.076*wave*drape-.47*curl+.025*cos(16*a+t*18))
    // The flat woven band and stitch line compress the loops on both faces.
    return [p,.62*u,t,shade,band>1.5 || band<.8 ? .0011 : .0017]
  })
}

// A narrow fold of the hand towel is caught on the peg. The short face
// fans across the long corner, leaving a deep pocket under the diagonal hem.
const pinch=[[202,1623,-11],[188,1626,-12],[176,1626,-10],[165,1624,-13],
  [154,1622,-25],[161,1625,-37],[177,1626,-39],[193,1626,-40],[205,1624,-30]]
const spread=[[306,752,-16],[238,620,-24],[161,501,-31],[103,568,-34],
  [46,734,-70],[112,729,-90],[218,717,-71],[312,708,-55],[369,761,-19]]

function handTowel(leaf) {
  const top=curve(pinch.map(mm)), hem=curve(spread.map(mm))
  const rows=[0,.009,.025,.049,.085,.13,.19,.26,.33,.4,.475,.55,
    .63,.7,.77,.835,.89,.93,.96,.978,.987,.993,1]
  const seam=terry(leaf,'Rose hand towel · gathered corner',0xc65860,32,rows.length-1,(u,v,i,j)=>{
    const t=rows[j], a=u*tau, w=t**.76, f=sin(pi*t)
    const p=top.getPoint(u), end=hem.getPoint(u)
    p.x=mix(p.x,end.x,w)+.007*sin(2*a-5*t)*f
    p.y=mix(p.y,end.y,t)+.005*sin(3*a+3*t)*w
    const pull=sin(6*a-.75*cos(t*4)+.35)+.33*sin(10*a+t*5)
    p.z=mix(p.z,end.z,w)+cos(pi*u)*.008*pull*(w+.42*f)-.006*sin(3*a+t*4)*f
    const shadow=u<.5 ? 1-.42*sin(a)*min(1,5*(1-t)) : 1
    const stitch=t===.987 ? .69 : t>.99 ? 1.15 : 1
    return [p,.61*u,t,stitch*shadow*(1+.072*pull-.19*(1-w)**5),stitch<1 ? .0012 : .0017]
  })
  // Stitch both ends directly to the binding. The tape turns across the
  // hook shank, between its mounting plate and the upturned tip.
  const tape=mat('cotton',{color:0xaf434b,side:T.DoubleSide})
  const straps=[-.023,-.020,-.017].map((z,i)=>{
    return curve([seam(13-i),new T.Vector3(.172,1.636,z),new T.Vector3(.18,1.6404,z),
      new T.Vector3(.188,1.636,z),seam(1+i)])
  })
  sheet(leaf,tape,2,12,(u,v,i)=>straps[i].getPoint(v),.006,.049).name='Hand towel loop'
}

export function towels(parent,id) {
  if (id!=='D') return
  bathTowel(parent.getObjectByName('Wardrobe · right leaf'))
  handTowel(parent.getObjectByName('Wardrobe · left leaf'))
}
