import * as T from 'three'
import { box, group, mat, pipe } from '../kit.js'
import { pi, sheet, tau } from '../common/forms.js'

const { sin, cos, abs, min, max, hypot } = Math
const mix = (a,b,t) => a + (b-a)*t

// Sections in the open door's frame, from the collar down. Height, centre X,
// depth out from the door, half-width, half-depth, rise at the free edge,
// then the extra loft of the down chamber below this line of stitching.
const body = [
  [1.452,.201,.039,.019,.011,0],
  [1.472,.203,.049,.065,.030,.003],
  [1.467,.200,.053,.089,.042,.006,.015],
  [1.381,.201,.065,.113,.050,.011,.019],
  [1.228,.224,.077,.155,.062,.026,.026],
  [1.065,.232,.094,.181,.074,.044,.032],
  [ .902,.238,.095,.188,.073,.067,.029],
  [ .760,.223,.085,.168,.061,.094,.004],
  [ .730,.217,.084,.165,.057,.096],
  [ .725,.217,.083,.157,.050,.093],
  [ .732,.218,.083,.149,.040,.087],
  [ .768,.218,.083,.141,.034,.081],
  [ .792,.218,.083,.032,.013,0]
]

// The window-side arm hangs almost straight. The other catches around the
// free edge and doubles back onto the body above the drawcord.
const longArm = [
  [1.345,.151,.064,.019,.017,0],
  [1.307,.142,.071,.048,.040,-.012,.014],
  [1.190,.102,.120,.081,.060,-.024,.016],
  [1.071,.073,.149,.082,.059,-.021,.021],
  [ .964,.060,.159,.079,.057,-.012,.017],
  [ .864,.041,.174,.070,.052,-.004,.018],
  [ .772,.027,.178,.066,.046, .012,.013],
  [ .681,.021,.173,.051,.042, .015,.006],
  [ .636,.022,.171,.043,.035, .012],
  [ .629,.022,.171,.038,.031, .010],
  [ .631,.022,.171,.032,.025, .009],
  [ .663,.023,.171,.028,.020, .007],
  [ .682,.024,.170,.017,.012,0]
]
const foldedArm = [
  [1.361,.291,.058,.017,.015,0],
  [1.318,.310,.049,.051,.039,.019,.017],
  [1.195,.400,.057,.072,.054,.038,.024],
  [1.079,.474,.046,.084,.063,.042,.028],
  [ .957,.501,.040,.095,.069,.031,.011],
  [ .895,.425,.066,.060,.041,.015,.001],
  [ .874,.400,.069,.047,.035,.012],
  [ .871,.399,.068,.036,.027,.009],
  [ .895,.396,.067,.020,.014,0]
]

// A continuous shell rolls into a narrow seam between each pair of baffles.
// Sample the roll more closely at its root. The lining turns up inside the
// hem and cuffs, with the closing faces recessed in the shadow of the rim.
function sections(profile) {
  const rows = []
  let length=0
  for (let j=0; j<profile.length; j++) {
    const a=profile[j], b=profile[j+1], loft=a[6]
    for (const t of loft ? [0,.067,.19,.38,.61,.81,.931] : [0]) {
      const shape = t ? a.slice(0,6).map((v,i)=>mix(v,b[i],t)) : a
      const puff = sin(pi*t)**.54
      const seam = loft || profile[j-1]?.[6]
      const lining = j >= profile.length-3 || !j
      const shade = lining ? .47 : seam ? .60+.4*puff : 1.09
      const fill=(loft||0)*puff, prev=rows.at(-1)
      if (prev) length+=hypot(...shape.slice(0,5).map((v,i)=>v-prev.shape[i]),fill-prev.fill)
      rows.push({ shape, band:j+t, fill, shade, length })
    }
  }
  return rows
}

// Additional columns in the front panel form the folded zipper tape and
// two raised edges around a gunmetal coil. Width and relief are in metres.
const zip = [
  [-.015,.001,1.08],[-.010,.002,.93],[-.009,-.001,.52],
  [-.0026,-.001,.65],[-.002,.001,1.67],[.002,.001,1.67],
  [.0026,-.001,.65],[.009,-.001,.52],[.010,.002,.93],[.015,.001,1.08]
]

function panel(g,nylon,name,profile,sides,seed) {
  const front = profile===body, rows=sections(profile), colors=[]
  const seamColumn = profile===longArm ? 3*sides/8 : 5*sides/8
  const extra = front ? zip.length-1 : 0, count=sides+extra
  const skin = sheet(g,nylon,count,rows.length-1,(u,v,i,j)=>{
    const {shape,band,fill,shade,length}=rows[j]
    const [y,x,d,w,r,rise]=shape
    const offset=i-seamColumn, tape=front && offset>=0 && offset<=extra
    const column=i-Math.min(extra,max(0,offset))
    const angle=tau*column/sides-pi
    const detail=min(1,w/.062,r/.046,band,profile.length-1-band)
    const [width,ridge,tint] = tape ? zip[offset] : [0,0,1]
    const a=angle+width*min(7.3,1/hypot(w*cos(angle),r*sin(angle)))
    const s=sin(a), c=cos(a)
    const phase=min(band,profile.length-6), twist=seed+phase*.72
    const pull=sin(5*a+twist)+.58*sin(8*a-twist*1.6)+.26*cos(13*a+phase*4)
    const gather=sin(12*a+seed+sin(phase*2.5))*(.0016+.0013*max(0,phase-5))
    const join=abs(column-seamColumn)
    const pressure=front ? min(1,.18+.38*join) : join ? 1 : .65
    const loft=fill*pressure*(1+.19*sin(3*a-twist)+.11*cos(7*a+band))
    const drape=detail*(.0043*pull+gather+ridge*.48*min(1,max(0,8-band))-(join ? 0 : .002))
    const px=x+s*(w+loft+drape)
    const py=y+rise*(front ? s*(.48+.52*s) : s)
      +detail*(.004*sin(3*a+twist)+.002*cos(7*a+phase)+.003*sin(2*a-phase*2))
    const depth=d+c*(r+loft+drape)
    // Compress the rear shell against the veneer and around the projecting
    // handle. Beyond the lip the sleeve can turn behind the plane of the leaf.
    const lip=max(0,1-abs(px-.411)/.048)*max(0,min(1,(.113-abs(py-1.19))/.052))
    const stop=.003+.037*lip-min(.105,max(0,(px-.446)*1.13))
    const pz=-(stop+.5*(depth-stop+hypot(depth-stop,.009)))
    const wear=1+.05*pull+.035*sin(11*a-band*3)+.08*max(0,band-5)*detail
    const tone=shade*wear*(1+(tint-1)*detail)*(front||join ? 1 : .65)
    colors.push(tone,tone,tone)
    return [px,py,pz,(a+pi)*(front ? .142 : .074),length]
  },1,1,true)
  skin.name=name
  const geo=skin.geometry, last=(rows.length-1)*(count+1)
  const indices=Array.from(geo.index.array)
  for (let i=1;i<count-1;i++) indices.push(0,i+1,i,last,last+i,last+i+1)
  geo.setIndex(indices)
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  if (front) slider(g,geo,count+1,seamColumn,rows.findIndex(row=>row.band===4))
}

function slider(g,geo,step,start,j) {
  const { position }=geo.attributes
  // Follow the zipper at the foot of the shoulder yoke, with the ring
  // hanging over the next chamber.
  const at = (j,i) => new T.Vector3().fromBufferAttribute(position,j*step+start+i)
  const centre = j => at(j,4).lerp(at(j,5),.5)
  const p=centre(j)
  const across=at(j,0).sub(at(j,9)).normalize()
  const out=across.clone().cross(centre(j-1).sub(centre(j+1))).normalize()
  const tab=group(g,'Zip pull',...p)
  tab.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(across,out.clone().cross(across),out))
  const alloy=mat('blackMetal',{color:0x4d5055,metalness:.65,roughness:.39})
  box(tab,alloy,0,0,.002,.011,.014,.005,.0016,1)
  pipe(tab,alloy,[[0,.005,.004],[0,.003,.008],[0,-.004,.008],[0,-.006,.004]],.0015,8,5)
  const loop=pipe(tab,alloy,[[-.003,0,0],[.003,0,0],[.004,-.004,0],[.005,-.022,.003],
    [.003,-.026,.004],[-.003,-.026,.004],[-.005,-.022,.003],[-.004,-.004,0],[-.003,0,0]],.00145,20,5)
  loop.position.set(0,-.003,.006)
  loop.rotation.x=-.19
}

export function puffer(parent,id) {
  if (id!=='D') return
  const leaf=parent.getObjectByName('Wardrobe · right leaf')
  const g=group(leaf,'Black down jacket')
  const nylon=mat('cotton',{ color:0x181b22,roughness:.54,vertexColors:true,
    normalScale:new T.Vector2(.19,.19) })
  panel(g,nylon,'Quilted shell and stand collar',body,40,.42)
  panel(g,nylon,'Window sleeve',longArm,32,2.3)
  panel(g,nylon,'Folded sleeve',foldedArm,32,4.8)
  pipe(g,'black',[[.176,1.462,-.034],[.190,1.491,-.022],[.200,1.4974,-.021],
    [.210,1.491,-.022],[.224,1.462,-.034]],.0028,12,6).name='Collar loop'
  return g
}
