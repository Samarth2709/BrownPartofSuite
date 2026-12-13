import * as T from 'three'
import { ball, box, group, mat, pipe, rod } from '../kit.js'
import { disc, extrude, pi, sheet, slab, tau, turn } from '../common/forms.js'

// All heights below are above the maple top. The lamp is switched off.
function paperLamp(p) {
  const lamp = group(p,'Square paper lantern',2.411,0,2.544,.016)
  const paper = mat('paper',{color:0xf5efe2,roughness:.91,side:T.DoubleSide})
  const fold = mat('paper',{color:0xe7dfce})
  const a = .051, bottom = .018, top = .330
  box(lamp,'rubber',0,.002,0,.086,.004,.086,.001,1)
  slab(lamp,'blackMetal',0,.011,0,.100,.014,.100,.004,.0012,2)
  disc(lamp,'whiteMetal',0,bottom,0,.022,.012,12,.018)
  disc(lamp,'plastic',0,.030,0,.016,.039,12,.018)
  disc(lamp,'aluminum',0,.069,0,.013,.010,12)
  ball(lamp,'porcelain',0,.111,0,.029,.038,.029,12)

  // The thin, open shade bows slightly between the vertical folds. Turn
  // the UVs around all four panels to keep the paper fibres continuous.
  for (let face=0; face<4; face++) {
    const side = group(lamp,'Folded paper',0,0,0,face*pi/2)
    sheet(side,paper,5,8,(u,v)=>{
      const wave = .0011+.0009*Math.sin(12*v+face)+.0006*Math.cos(18*v-3*u)
      const bow = Math.sin(pi*u)*Math.sin(pi*v)*wave
      return [(2*u-1)*a,bottom+(top-bottom)*v,a+bow,2*a*(face+u),v*(top-bottom)]
    })
    for (const y of [bottom+.0018,top-.0018])
      box(side,fold,0,y,a-.0009,2*a-.0036,.0036,.0022)
    box(side,fold,a-.0009,(top+bottom)/2,a-.0009,.0022,top-bottom,.0022,.0004,1)
  }
  const cord = mat('rubber',{color:0x292726})
  pipe(lamp,cord,[[-.049,.010,.014],[-.061,.005,.012],[-.069,.0025,.005],
    [-.075,.0024,-.008],[-.081,.005,-.023]],.0019,12,6)
  const toggle = group(lamp,'Cord switch',-.085,0,-.040,.25)
  box(toggle,'black',0,.006,0,.018,.012,.036,.004,2)
  box(toggle,'blackMetal',0,.012,0,.011,.004,.016,.001,1).rotation.x=.14
  pipe(lamp,cord,[[-.089,.005,-.056],[-.093,.003,-.062],[-.101,.0022,-.061],
    [-.106,.002,-.049],[-.103,.002,-.018],[-.098,.002,.011],[-.102,.002,.031],
    [-.115,.002,.040],[-.146,.0048,.041]],.0019,28,6)
  box(lamp,'black',-.158,.005,.041,.026,.010,.017,.0023,1)
  for (const z of [.036,.046])
    box(lamp,'steel',-.177,.005,z,.012,.0048,.0012)
}

function cup(p) {
  const g = group(p,'Red cup with rolled white rim',2.443,0,2.439)
  const red = mat('plastic',{color:0xc51d35,roughness:.29})
  const white = mat('plastic',{color:0xfff9f7,roughness:.34})
  turn(g,red,0,0,0,[
    [.028,0],[.0296,0],[.0306,.0014],[.0311,.006],[.0310,.008],
    [.0344,.032],[.0351,.0335],[.0352,.035],[.0349,.036],
    [.0357,.041],[.0364,.0424],[.0365,.044],[.0363,.045],
    [.0437,.100],[.0447,.102],[.045,.108]
  ],24)
  turn(g,white,0,0,0,[
    [.045,.1065],[.046,.1067],[.0467,.108],[.0463,.1093],[.045,.1099],
    [.044,.1093],[.0436,.108],[.0433,.103],[.0297,.007],[.0287,.004]
  ],24)
  disc(g,white,0,.001,0,.0294,.003,24)
}

function tub(p) {
  const g = group(p,'Black canister',2.142,0,2.523,.13)
  const resin = mat('plastic',{color:0x232429,roughness:.39})
  const sleeve = mat('plastic',{color:0x171a1d,roughness:.49})
  turn(g,resin,0,0,0,[
    [.058,0],[.062,0],[.064,.002],[.065,.005],[.065,.0065],[.064,.0075],
    [.064,.009],[.065,.010],[.065,.011],[.064,.012],[.064,.013],
    [.065,.014],[.065,.015],[.064,.0165],[.064,.132],[.063,.137],[.058,.142],[.058,.147]
  ],24)
  turn(g,sleeve,0,0,0,[[.0646,.016],[.0646,.134]],24)
  // Abstract slanted colour panels follow the curvature of the label.
  // Use the same angular spacing as the tub so the wrap clears the flats.
  function panel(m,a,b,low,high,slant) {
    sheet(g,m,Math.ceil((b-a)*7),1,(u,v)=>{
      const t = a+(b-a)*u+slant*v
      return [.0652*Math.sin(t),low+(high-low)*v,.0652*Math.cos(t)]
    },(b-a)*.065,high-low)
  }
  const lemon = mat(0xd8c72e,{roughness:.47})
  for (const [a,b] of [[-3.58,-3.13],[-3.04,-2.88],[-2.79,-2.20],[-2.10,-1.91],[-1.80,-1.44],[-1.32,-1.21]])
    panel(lemon,a,b,.081,.132,.115)
  panel('paper',-3.39,-2.17,.052,.075,.051)
  for (const y of [.028,.035]) panel(0x666665,-3.37,-1.43,y,y+.0019,0)
  turn(g,'rubber',0,0,0,[
    [.057,.143],[.065,.143],[.067,.145],[.067,.158],[.066,.161],[.063,.162],[.059,.162],[.058,.160]
  ],24)
  disc(g,mat('plastic',{color:0x38393d}),0,.156,0,.059,.004,24)
  disc(g,mat('smoke',{color:0x5b5c62,roughness:.42}),0,.160,0,.043,.0007,24)
}

function watch(p) {
  const w = group(p,'Steel watch on a velvet roll',.195,.055,.051,-.18)
  const velvet = mat('cotton',{color:0x29282b})
  const alloy = mat('steel',{color:0xcacac9,roughness:.23})
  box(w,velvet,0,.013,0,.072,.026,.068,.012,2)
  // A tapered row of articulated links follows each shoulder of the roll.
  for (const sign of [-1,1]) {
    const path = [[.016,.028],[.023,.0276],[.029,.0263],[.034,.022],[.0358,.015],[.0358,.008],[.035,.002]]
    sheet(w,'blackMetal',1,path.length-1,(u,v,i,j)=>{
      const [z,y] = path[j]
      return [sign*(.5-u)*.015,y,sign*z]
    },.015,.039)
    for (let i=1; i<path.length; i++) {
      const [z,y] = path[i-1], [z1,y1] = path[i]
      const link = group(w,'Bracelet link',0,(y+y1)/2,sign*(z+z1)/2)
      link.rotation.x=sign*Math.atan2(y-y1,z1-z)
      const len = Math.hypot(z1-z,y1-y)
      box(link,alloy,0,0,0,.021-.00065*i,.0032,len-.00028,.00055,1)
      box(link,'chrome',0,.0016,0,.008,.00055,len-.00048)
    }
  }
  disc(w,alloy,0,.026,0,.020,.007,24)
  turn(w,'chrome',0,0,0,[
    [.0198,.032],[.0208,.033],[.0203,.035],[.0183,.0364],[.017,.0362],[.0167,.034]
  ],24)
  disc(w,mat('smoke',{color:0x1b2733}),0,.033,0,.0172,.0013,24)
  rod(w,alloy,.019,.030,0,.023,.030,0,.0026,.0026,10)
  for (let i=0; i<12; i++) {
    const a = tau*i/12
    box(w,'aluminum',.0147*Math.sin(a),.03453,.0147*Math.cos(a),i%3 ? .00065 : .00135,.0004,.0026).rotation.y=a
  }
  for (const [a,len,y] of [[-.91,.010,.035],[1.08,.014,.0355]]) {
    box(w,'whiteMetal',len*Math.sin(a)/2,y,len*Math.cos(a)/2,.001,.00045,len).rotation.y=a
  }
  disc(w,'brass',0,.0346,0,.001,.0014,8)
}

function valet(p) {
  const tray = group(p,'Stepped black valet tray',2.152,0,2.174,-.012)
  const hide = mat('rubber',{color:0x212024,roughness:.53})
  const felt = mat('cotton',{color:0x302e32,roughness:.96})
  const seam = mat('black',{color:0x131316})
  slab(tray,hide,.172,.005,.104,.344,.010,.208,.005,.0012,2)
  box(tray,felt,.0765,.011,.104,.137,.002,.191)
  // Cut both cheeks from the same stepped profile. The upper deck
  // bridges an open slot so the front slip can tuck underneath it.
  const cheek = new T.Shape()
  cheek.moveTo(0,.009)
  cheek.lineTo(.344,.009)
  cheek.lineTo(.344,.081)
  cheek.quadraticCurveTo(.344,.084,.341,.084)
  cheek.lineTo(.251,.084)
  cheek.lineTo(.232,.061)
  cheek.lineTo(.099,.061)
  cheek.lineTo(.086,.036)
  cheek.lineTo(.003,.036)
  cheek.quadraticCurveTo(0,.036,0,.033)
  cheek.closePath()
  for (const z of [.004,.204])
    extrude(tray,hide,cheek,0,0,z,.006,.0008,2).rotation.x=pi/2
  box(tray,hide,.004,.022,.104,.008,.027,.192,.0012,1)
  box(tray,hide,.340,.0465,.104,.008,.075,.192,.0012,1)
  box(tray,seam,.239,.027,.104,.188,.034,.192)
  box(tray,hide,.215,.048,.104,.242,.010,.192,.0012,1)
  box(tray,felt,.215,.054,.104,.240,.002,.192)
  box(tray,hide,.265,.062,.104,.006,.015,.192,.0011,1)
  box(tray,hide,.180,.061,.104,.164,.013,.006,.001,1)
  box(tray,hide,.302,.064,.098,.068,.019,.006,.001,1)
  box(tray,hide,.302,.064,.042,.068,.019,.005,.001,1)
  const card = group(tray,'Loose card',.058,.012,.139,.068)
  slab(card,'paper',0,.0005,0,.055,.001,.085,.003,0,2)
  box(card,0xd0cec9,.014,.0012,0,.007,.00035,.085)

  const pad = group(tray,'Glazed charging pad',.18,.055,.151)
  slab(pad,seam,0,.004,0,.156,.008,.085,.008,.001,3)
  slab(pad,mat('smoke',{color:0x34343a,roughness:.24}),0,.0086,0,.145,.0012,.076,.004,.0003,3)
  watch(tray)
  const pen = group(tray,'Pen with metal clip',.304,.061,.149,-.074)
  rod(pen,'blackMetal',0,0,-.042,0,0,.037,.006,.006,10)
  rod(pen,'steel',0,0,.037,0,0,.044,.006,.002,10)
  box(pen,'steel',0,.006,-.026,.003,.0015,.029,.00055,1)
  const tube = group(tray,'Pocket tube',.303,.0632,.073,.16)
  rod(tube,0xf4d256,-.029,0,0,.013,0,0,.008,.008,12)
  rod(tube,0xb02033,.013,0,0,.029,0,0,.0082,.0082,12)
  slab(tray,mat('plastic',{color:0xae323c}),.312,.059,.024,.024,.008,.022,.004,.001,2)
}

function handset(p) {
  const g = group(p,'Handset and loose charging lead')
  const phone = group(g,'Handset',2.282,0,2.434,.046)
  slab(phone,'rubber',0,.0048,0,.155,.0096,.073,.012,.0013,4)
  slab(phone,'screen',0,.010,0,.149,.0015,.068,.009,.00042,3)
  box(phone,'black',.071,.0109,0,.002,.0005,.013,.00017,1)
  box(phone,'blackMetal',.032,.005,-.0366,.025,.0025,.001,.0004,1)
  box(phone,'black',-.084,.0048,0,.014,.005,.010,.0014,1)
  rod(phone,'rubber',-.091,.0048,0,-.099,.0048,0,.0025,.0018,8)
  phone.updateMatrix()
  const start = new T.Vector3(-.099,.0048,0).applyMatrix4(phone.matrix)
  pipe(g,'rubber',[start,[2.169,.003,2.431],[2.146,.0019,2.394],
    [2.133,.0019,2.341],[2.121,.0019,2.275],[2.104,.0021,2.226],[2.098,.0034,2.204]],.00175,28,6)
  const plug = group(g,'Free plug',2.098,0,2.205,.22)
  box(plug,'rubber',0,.0034,-.009,.015,.0068,.019,.001,1)
  box(plug,'steel',0,.0034,-.024,.012,.0045,.011)
  box(plug,'black',0,.0034,-.0296,.010,.003,.0004)
}

function sundries(p) {
  const cream = group(p,'Small tube in blue dish',2.263,0,2.543,-.83)
  const blue = mat('plastic',{color:0x377b91,roughness:.24})
  disc(cream,blue,0,0,0,.032,.004,16,.035)
  turn(cream,blue,0,0,0,[[.035,.004],[.036,.012],[.034,.0125],[.0325,.004]],16)
  disc(cream,'white',0,.004,0,.013,.0145,16)
  disc(cream,'aluminum',0,.0185,0,.012,.0015,16)
  // The round shoulder opens to a flat heat seal. Split the surface at
  // the printed bands so the muted stripes deform with the wrapper.
  const rows = [[.012,.012,.020],[.016,.016,.026],[.017,.015,.033],[.0175,.014,.037],
    [.019,.013,.049],[.020,.011,.055],[.0205,.010,.058],[.023,.004,.080],
    [.024,.001,.087],[.024,.0009,.091]]
  for (const [m,first,last] of [['plastic',0,2],[blue,2,3],['plastic',3,5],[0x929e9e,5,6],['plastic',6,9]]) {
    sheet(cream,m,16,last-first,(u,v,i,j)=>{
      const [w,d,y] = rows[j+first]
      const angle = tau*(u+1/32)
      return [w*Math.sin(angle),y,d*Math.cos(angle)+.17*(y-.020),.10*u,y]
    },1,1,true)
  }
  box(cream,'white',0,.091,.012,.048,.003,.0022,.0005,1)
  const pack = group(p,'Green pocket carton',2.381,0,2.421,.07)
  box(pack,mat('paper',{color:0x489353}),0,.018,0,.033,.036,.050,.0014,1)
  box(pack,0x9fcf72,0,.036,0,.034,.003,.051,.0007,1)
  box(pack,'paper',-.017,.018,.004,.0007,.013,.03)
  disc(pack,0x35603d,0,.0375,-.01,.007,.0004,12)
}

export function organizer(parent,id) {
  if (id!=='D') return
  const p = group(parent,'Dresser accessories · D',0,.658)
  paperLamp(p)
  cup(p)
  tub(p)
  valet(p)
  handset(p)
  sundries(p)
  return p
}
