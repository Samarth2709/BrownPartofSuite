import * as T from 'three'
import {block, box, group, mat, mesh, uv} from '../kit.js'
import {disc, extrude, pi, roundPlan, sheet, slab, tau, turn} from '../common/forms.js'
import {silverware} from './silverware.js'

const {sin, cos} = Math

// Printed details share one thin surface for each ink on the control panel.
function print(p, material, z, draw) {
  const points = [], indices = []
  draw((x, y, width, height, angle = 0) => {
    const i = points.length / 3, c = cos(angle), s = sin(angle)
    for (const [u, v] of [[-1,-1],[1,-1],[1,1],[-1,1]]) {
      points.push(x + (u*width*c + v*height*s)/2, y + (v*height*c - u*width*s)/2, 0)
    }
    indices.push(i,i+1,i+2, i,i+2,i+3)
  })
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(points,3))
  g.setIndex(indices)
  mesh(p,material,uv(g),0,0,z)
}

function clock(p) {
  const g = group(p,'Timer and membrane keys',0,.009,.047)
  box(g,'rubber',0,0,.001,.155,.072,.003,.0014,1)
  box(g,'smoke',0,0,.0025,.151,.069,.003,.0014,1)
  box(g,'screen',0,.01,.004,.068,.027,.001)
  print(g,0x989990,.0042,mark => {
    for (const s of [-1,1]) {
      for (const y of [.018,.004,-.011]) {
        mark(s*.055,y,.014,.0015)
        mark(s*.055,y-.003,.008,.0007)
      }
      mark(s*.017,-.016,.006,.0013)
      mark(s*.017,-.025,.018,.0008)
    }
    mark(.017,-.016,.0013,.006)
    mark(0,-.016,.009,.0016)
  })
  const lit = mat('black',{color:0x91ad3c,emissive:0x8ced27,emissiveIntensity:.82})
  print(g,lit,.00475,mark => {
    // The close pass shows the green 4:00 display above the timer buttons.
    for (const x of [-.016,.002,.015]) {
      for (const s of [-1,1]) {
        mark(x+.0042,.01+s*.0046,.00155,.0079)
        if (x>0 || s>0) mark(x-.0042,.01+s*.0046,.00155,.0079)
        if (x>0) mark(x,.01+s*.009,.0076,.00155)
      }
      if (x<0) mark(x,.01,.0076,.00155)
    }
    for (const s of [-1,1]) mark(-.007,.01+s*.0037,.0019,.0019)
  })
}

function controls(p,w,steel,enamel) {
  const back = group(p,'Enamel backguard and folded steel apron')
  box(back,enamel,0,.952,.066,w-.003,.112,.117,.008,2)
  box(back,enamel,0,.923,.129,w-.009,.019,.025,.007,2)
  box(back,'steel',0,.93,.139,w-.024,.002,.003,.0008,1)
  box(back,steel,0,1.014,.066,w-.001,.034,.118,.004,1)
  const panel = group(back,'Raked control panel',0,1.093,.071)
  panel.rotation.x = -.125
  box(panel,steel,0,0,0,w,.144,.094,.005,2)
  clock(panel)

  const dials = [-.306,-.232,.152,.228,.304]
  print(panel,0x464545,.04725,mark => {
    dials.forEach((x,i) => {
      for (let k=1;k<24;k++) {
        const a = k*tau/24
        mark(x+.032*sin(a),.005+.032*cos(a),.001,k%3 ? .002 : .004,a)
      }
      mark(x,.038,.005,.002)
      // A small plan of the five cooking zones beneath each dial.
      for (let j=0;j<5;j++) {
        const size = i===j ? .0036 : .0016
        mark(x+.006*Math.sign(j-2),-.044+(j%2 ? -.0028 : .0028),size,size)
      }
    })
  })
  const grip = mat('black',{color:0x2b2a2b,roughness:.3})
  for (const x of dials) {
    const dial = group(panel,'Element selector',x,.005,.047)
    turn(dial,'black',0,0,0,[[.028,0],[.028,.003],[.026,.005],[.023,.005]],20).rotation.x = pi/2
    turn(dial,grip,0,0,0,[[.025,.004],[.024,.021],[.022,.024],[.003,.025]],20).rotation.x = pi/2
    box(dial,grip,0,0,.027,.014,.046,.016,.005,2)
    box(dial,'aluminum',0,.017,.035,.0018,.008,.001)
  }
}

function cooktop(p,w,top,enamel) {
  const g = group(p,'Glass ceramic cooktop',0,top,0)
  box(g,enamel,0,-.037,.349,w+.002,.062,.658,.009,2)
  box(g,'black',0,-.065,.662,w-.005,.009,.034,.003,1)
  const glass = mat('screen',{color:0x0e0e11,metalness:.15,roughness:.092})
  box(g,glass,0,-.004,.39,w-.022,.008,.542,.003,2)
  for (const s of [-1,1]) {
    box(g,enamel,s*(w/2-.005),-.005,.391,.013,.013,.552,.004,2)
  }
  box(g,enamel,0,-.006,.669,w+.002,.016,.021,.006,2)
  // At 1:14 the panel is reflected across uninterrupted glass. Only thin
  // grey outlines identify the two large front zones and three rear zones.
  const frit = mat('smoke',{color:0x545456,metalness:.12,roughness:.32})
  for (const [x,z,r] of [[-.18,.493,.126],[.18,.493,.126],[-.2,.242,.083],[0,.242,.073],[.2,.242,.083]]) {
    sheet(g,frit,40,1,(u,v)=>{
      const a = tau*u, radius = r-.0015*v
      return [x+radius*sin(a),.00024,z+radius*cos(a)]
    },tau*r,.0015,true)
  }
}

// The towel turns over the handle, with a shorter tail behind the front fall.
function drape(p) {
  const g = group(p,'Draped towel',.021,.796,.722)
  const fabric = mat('terry',{color:0x555257,side:T.DoubleSide})
  const hem = mat('cotton',{color:0x48464a,side:T.DoubleSide})
  const profile = [[-.722,.024],[-.714,.024],[-.693,.023],[-.59,.026],
    [-.44,.031],[-.27,.028],[-.13,.026],[-.046,.025],[.004,.0235],
    [.012,.021],[.018,.016],[.021,.01],[.0205,0],[.021,-.01],
    [.018,-.016],[.012,-.021],[.004,-.0235],
    [-.043,-.024],[-.16,-.026],[-.30,-.026],[-.445,-.025]]
  function fold(u,j) {
    const [dy,dz] = profile[j], t = Math.max(0,-dy/.722)
    const a = tau*u+.18*t*sin(8*u)
    const ripple = .012*sin(4*a+.8*t)+.006*cos(7*a-1.2*t)+.003*sin(11*a)
    const front = dz>0, amplitude = front ? Math.min(1,t*6) : Math.min(.43,3*t)
    const fall = t*(.011*sin(2*a)+.009*cos(3.25*a)+.011*(u-.5))
    return [(u-.5)*(.507+.071*t)+.008*t,dy+fall,dz+amplitude*ripple+.002*t*sin(5*a)**2]
  }
  const path = [0]
  for (let j=1;j<profile.length;j++) {
    path.push(path[j-1]+Math.hypot(profile[j][0]-profile[j-1][0],profile[j][1]-profile[j-1][1]))
  }
  sheet(g,fabric,44,profile.length-1,(u,v,i,j)=>[...fold(u,j),.535*u,path[j]])
  sheet(g,hem,44,1,(u,v,i,j)=>{
    const [x,y,z] = fold(u,j)
    return [x,y,z+.001]
  },.57,.008)
}

function oven(p,w,steel,enamel) {
  const g = group(p,'Oven cabinet and leveling feet')
  box(g,'blackMetal',0,.45,.32,w-.012,.817,.594,.006,1)
  for (const x of [w/2-.047,-w/2+.047]) for (const z of [.077,.561]) {
    disc(g,'rubber',x,0,z,.023,.014,12,.021)
    disc(g,'steel',x,.014,z,.012,.032,10)
  }
  const drawer = group(g,'Storage drawer and recessed pull')
  box(drawer,'black',0,.176,.629,w-.01,.305,.046,.004,1)
  box(drawer,steel,0,.154,.65,w,.266,.036,.005,2)
  box(drawer,'steel',0,.286,.655,w-.01,.007,.027,.002,1)
  box(drawer,'black',0,.313,.638,w-.007,.054,.036,.003,1)

  const door = group(g,'Gasket, steel door and inset oven glazing',0,.56,.615)
  box(door,'rubber',0,.015,.005,w-.02,.466,.021,.006,1)
  box(door,enamel,0,.025,.026,w,.486,.037,.007,2)
  const face = roundPlan(w-.006,.436,.006)
  face.holes.push(new T.Path(roundPlan(w-.196,.302,.014).getPoints(4)))
  extrude(door,steel,face,0,0,.048,.014,.002,3).rotation.x = pi/2
  box(door,'screen',0,0,.045,w-.17,.324,.007,.003,1)
  slab(door,'smoke',0,0,.049,w-.233,.003,.265,.013,.001,3).rotation.x = pi/2
  box(door,'black',0,.256,.027,w-.008,.042,.038,.006,1)
  for (let j=-6;j<=6;j++) box(door,'blackMetal',j*.05,.276,.026,.045,.005,.028,.002,1)
  for (const s of [-1,1]) {
    box(door,enamel,s*(w/2-.029),.236,.071,.044,.052,.079,.008,2)
  }
  box(g,steel,0,.796,.722,w-.022,.041,.041,.017,3)
  drape(g)
}

function skillet(p,top,steel) {
  const g = group(p,'Skillet',.171,top,.471)
  const coating = mat('blackMetal',{color:0x2b2928,roughness:.39,metalness:.18})
  disc(g,steel,0,0,0,.099,.007,32,.101)
  turn(g,steel,0,0,0,[[.099,0],[.109,.003],[.121,.014],[.132,.038],
    [.135,.051],[.134,.053],[.131,.053]],32)
  turn(g,coating,0,0,0,[[.131,.053],[.128,.039],[.118,.02],[.108,.011],[.099,.008]],32)
  disc(g,coating,0,.007,0,.101,.001,32,.099)
  const red = mat('rubber',{color:0xd63422,roughness:.55})
  const handle = group(g,'Riveted skillet handle',0,.032,0,-1.39)
  handle.rotation.order = 'YXZ'
  handle.rotation.x = -.04
  box(handle,steel,0,0,.161,.031,.009,.069,.003,1)
  for (const x of [-.009,.009]) {
    disc(handle,'chrome',x,.004,.144,.003,.002,8)
  }
  const sleeve = roundPlan(.034,.178,.013)
  const eye = new T.Path()
  eye.absellipse(0,-.072,.005,.008,0,tau,true)
  sleeve.holes.push(eye)
  extrude(handle,red,sleeve,0,0,.267,.018,.003,3)

  const tools = group(g,'Spoon and red silicone spatula',0,0,0,.93)
  silverware(tools,0,.007,0,0,'spoon')
  slab(tools,red,0,.0257,-.029,.066,.008,.081,.014,.002,3).rotation.x = -.1
  const stem = group(tools,'Spatula grip',0,.02975,.01)
  stem.rotation.x = -.24
  slab(stem,red,0,0,.094,.022,.012,.199,.011,.002,3)
}

export function range(p,f) {
  const g = group(p,'Electric range and draped oven door',f.rangeX,0,f.wall)
  const w = f.rangeW-.007, top = f.work ?? .914
  block(g,0,.571,.338,w,1.136,.682)
  const steel = mat('steel',{color:0xd2cec8,metalness:.6,roughness:.335})
  const enamel = mat('blackMetal',{color:0x161619,metalness:.21,roughness:.21})
  oven(g,w,steel,enamel)
  cooktop(g,w,top,enamel)
  controls(g,w,steel,enamel)
  skillet(g,top,steel)
  return g
}
