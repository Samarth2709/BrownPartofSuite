// A continuous walk from the entrance and back, using only look, forward,
// strafe and the normal focus/use action. No coordinate or door state edits.
// This function is also run by Chrome against the production controller.
export function createWalk(doors,walker) {
  const route=[],trace=[],uses=[],visits={}
  let label='Entrance',time=0,dwell=0,k=0,steady=0,active=null,turnSpeed=0,tiltSpeed=0,heading=null
  const zone=s=>{label=s}
  const to=(x,z,pitch=-.17,y,marker)=>{route.push({kind:'walk',x,z,pitch,y,label,marker})}
  // Travel and gaze are independent. Frame a feature as we arrive at (x,z).
  // On the way out this lets us take a step back while watching the opening.
  const pass=(x,z,tx,tz,pitch,y,marker)=>{
    to(x,z,pitch,y,marker)
    route.at(-1).heading=Math.atan2(x-tx,z-tz)
  }
  const see=(x,z,pitch=-.22,hold=.52)=>route.push({kind:'look',x,z,pitch,label,hold})
  const use=id=>route.push({kind:'use',id,x:doors[id].x,z:doors[id].z,pitch:-.19,label})
  const room=(id,x,east)=>{
    const north='ACE'.includes(id),d=doors[id],h=d.y,z=d.z
    const X=u=>east?9.78+u:4.86-u
    const Z=u=>north?u:5.42-u
    zone('Bedroom '+id)
    const window=X(4.68),along=Z(.8),aisle=X(2.67),detailed=id==='D'
    const entry=X(detailed?1.027:.70),turn=Z(detailed?1.677:1.50)
    pass(x,z,d.x,z,-.18)
    use(id)
    pass(X(.44),z,aisle,Z(1.46),-.17)
    if(id==='B'){
      // Follow the narrow arc past the open hamper, then cross to the
      // window between the footboard and the swivel chair.
      pass(X(.98),Z(1.84),X(3.68),Z(1.86),-.17)
      see(X(1.93),Z(2.51),-.43,.82)
      pass(X(1.71),Z(1.806),X(3.98),Z(2.29),-.26,h,id)
      pass(X(2.29),Z(1.446),X(4.29),Z(2.14),-.31)
      pass(X(2.89),Z(1.335),X(4.59),Z(1.51),-.42)
      see(X(3.32),Z(2.34),-.74,.70)
      pass(X(3.74),Z(1.13),window,along,-.27)
      see(X(4.79),Z(1.52),-.81,.88)
      see(window,along,-.22,.91)
      see(X(3.53),Z(.24),-.12,.68)
      see(X(2.50),Z(.31),-.44,.94)
      pass(X(2.89),Z(1.335),X(1.62),Z(.19),-.38)
      pass(X(2.29),Z(1.446),X(.80),Z(.86),-.28)
      see(X(1.43),Z(1.28),-.81,.68)
      pass(X(1.71),Z(1.806),X(.49),Z(.61),-.22)
      pass(X(.98),Z(1.84),X(.46),Z(1.79),-.37)
      pass(X(.44),z,x,z,-.22)
      pass(x,z,d.x,z,-.18,h)
      use(id)
      return
    }
    pass(entry,turn,aisle,Z(1.4),-.23)
    if(detailed){
      pass(X(1.23),Z(1.39),X(3.25),Z(2.34),-.3)
      pass(X(1.78),Z(1.45),X(3.69),Z(2.12),-.23,h,id)
      see(X(4.33),Z(2.16),-.16,.64)
      see(window,along,-.08,.84)
      see(X(3.18),Z(.4),-.29,.83)
      see(X(1.53),Z(.50),-.62,.83)
      see(X(.37),Z(1.1),-.39,.65)
      pass(X(1.23),Z(1.39),X(.65),Z(.54),-.46)
    } else {
      pass(X(1.5),Z(1.507),window,Z(1.78),-.14,h,id)
      pass(X(2.74),Z(1.57),X(4.43),Z(2.3),-.26)
      see(X(4.32),Z(2.42),-.26,.58)
      see(window,along,-.09,.74)
      see(X(3.18),Z(.28),-.38,.55)
      see(X(1.36),Z(.56),-.44,.82)
      pass(X(1.56),Z(1.526),X(.74),Z(.48),-.50)
    }
    pass(entry,turn,X(.92),Z(.53),-.51)
    pass(X(.44),z,X(1.62),Z(.97),-.32)
    pass(x,z,d.x,z,-.18,h)
    use(id)
  }
  function east(id){
    zone(id+' landing')
    pass(9.08,4.96,9.37,3.44,-.18)
    room(id[0],9.08,true)
    room(id[1],9.08,true)
    zone(id+' return')
    pass(9.08,3.746,9.11,5.34,-.18)
    pass(9.08,4.96,7.81,4.93,-.13)
    pass(6.72,4.96,6.56,3.19,.06)
  }
  see(5.85,.07,-.13,.65)
  use('H206')
  pass(5.992,1.302,5.04,1.35,-.23,-2.8,'entry')
  see(5.105,.692,-.39)
  use('H206')
  pass(7.245,1.213,8.23,.51,-.34)
  pass(7.32,.618,8.42,.615,-.21)
  use('sprinkler')
  to(8.596,.616,-.21,-2.8,'sprinkler')
  see(9.47,.461,-.36)
  pass(7.321,.615,8.9,.677,-.34)
  use('sprinkler')
  pass(7.852,.771,7.85,2.45,-.06)
  zone('Entrance stairs')
  to(7.865,2.521,.035)
  to(7.865,4.13,.137)
  pass(7.865,4.96,8.98,4.981,-.09,-1.4,'ab')
  east('BA')
  zone('Common stairs')
  to(6.72,3.05,.12)
  pass(6.72,2.30,2.1,2.43,-.12,0,'common')
  zone('Common room')
  see(.14,3.13,-.13,1.34)
  to(5.35,2.345,-.17)
  pass(4.821,2.561,2.83,3.49,-.18)
  pass(4.707,3.449,3.14,4.58,-.35,0,'lounge')
  see(3.20,4.792,-.49,.96)
  see(5.42,4.018,-.34,.85)
  pass(4.677,2.682,5.29,1.126,-.14)
  to(4.625,1.037,-.25,0,'kitchen')
  see(5.45,.32,-.39,.68)
  see(4.36,-.1,-.36,.55)
  pass(3.313,.978,2.4,.247,-.205)
  to(1.194,1.153,-.15)
  pass(.388,1.424,-1.05,3.045,-.055,0,'window')
  see(-1.05,3.045,-.055,1.2)
  see(1.872,3.20,-.235,.53)
  pass(1.295,1.123,1.87,3.34,-.235)
  pass(1.929,1.362,2.48,3.58,-.16)
  pass(1.954,2.454,1.783,3.91,-.23)
  pass(2.897,2.650,1.503,3.55,-.32,0,'dining')
  see(1.503,3.55,-.34)
  see(.66,2.38,-.095,.58)
  pass(4.655,2.482,4.479,1.02,-.185)
  to(5.706,2.338,-.09)
  pass(6.728,2.29,7.79,1.79,-.14,0)
  zone('Bathroom')
  use('PL')
  pass(7.828,2.171,7.835,.1,-.17)
  to(7.855,.862,-.24,0,'vanity')
  see(7.4,-.28,-.27,.82)
  use('WC')
  to(9.188,.816,-.32,0,'WC')
  see(9.17,-.26,-.68,.55)
  pass(7.842,.844,9.12,.48,-.31)
  use('WC')
  see(7.799,-.14,-.106,.46)
  pass(6.54,.993,6.502,.033,-.41,0,'shower')
  see(6.54,.01,-.88)
  see(6.498,.09,.356)
  pass(7.855,.993,6.278,.65,-.12)
  pass(7.855,2.162,7.38,.412,-.19)
  pass(6.71,2.256,7.855,1.59,-.18)
  use('PL')
  zone('Middle stairs')
  to(7.847,2.334,-.08)
  to(7.865,4.13,.137)
  pass(7.865,4.96,8.98,4.981,-.09,1.4,'cd')
  east('DC')
  zone('Upper stairs')
  to(6.72,3.05,.132)
  pass(6.72,2.203,5.12,2.08,-.16,2.8,'ef')
  to(5.543,2.211,-.165)
  room('E',5.539,false)
  room('F',5.539,false)
  zone('Linen cupboard')
  pass(5.481,2.628,5.49,3.88,-.14)
  use('linen')
  to(5.419,4.58,-.215,2.8,'linen')
  see(5.19,5.171,-.53)
  pass(5.481,2.631,5.49,4.78,-.15)
  use('linen')
  zone('Storage')
  see(6.71,3.187,-.28,.42)
  use('storage')
  to(5.622,1.379,-.23)
  to(5.735,.892,-.18,2.8,'storage')
  see(7.98,.776,-.23,.92)
  see(5.527,.237,.112,.77)
  pass(5.661,1.463,6.28,.542,-.24)
  pass(5.481,2.655,5.49,1.53,-.22)
  use('storage')
  zone('Down to C and D')
  pass(5.59,2.132,6.82,2.15,-.16)
  pass(6.704,2.116,6.73,3.96,-.37)
  to(6.72,4.416,-.47)
  pass(6.72,4.96,7.98,4.98,-.26,1.4,'downCD')
  zone('Down to common')
  pass(7.865,4.96,7.865,3.01,-.392)
  to(7.865,2.825,-.47)
  pass(7.865,2.273,5.68,2.44,-.23,0,'downCommon')
  zone('Down to A and B')
  pass(6.72,2.335,6.72,4.12,-.397)
  to(6.72,4.416,-.47)
  pass(6.72,4.96,7.98,4.98,-.26,-1.4,'downAB')
  zone('Down to entrance')
  pass(7.865,4.96,7.865,3.01,-.392)
  to(7.865,1.713,-.414)
  pass(7.865,1.278,6.08,1.21,-.245,-2.8,'downEntry')
  to(5.99,1.262,-.17)
  use('H206')
  pass(5.99,-.27,6.88,-.09,-.13)
  pass(5.99,-.976,5.99,.08,-.17,-2.8,'outside')
  use('H206')
  see(5.72,.04,-.09,1.3)

  const clamp=(v,r)=>Math.min(r,Math.max(-r,v))
  function next(a){
    trace.push({i:k,zone:a.label,action:a.kind,t:+time.toFixed(3),
      distance:+walker.distance.toFixed(3),x:+walker.x.toFixed(4),y:+walker.y.toFixed(4),z:+walker.z.toFixed(4)})
    if(a.marker)visits[a.marker]=trace[trace.length-1]
    k++;dwell=0;steady=0;active=null;heading=null
  }
  function issue(what){
    const a=route[k],w=walker
    throw Error(what+' at step '+k+' '+JSON.stringify(a)+' eye base '+[w.x,w.y,w.z].map(q=>q.toFixed(4))+' focus '+w.focus()?.id)
  }
  function control(dt){
    if(k>=route.length)return [0,0]
    time+=dt;dwell+=dt
    if(dwell>10)issue('Unable to reach target')
    const a=route[k],w=walker,dx=a.x-w.x,dz=a.z-w.z,hyp=Math.hypot(dx,dz)
    // Pick a fixed bearing once per leg. Aiming at the few centimetres
    // left in a step can otherwise reverse the gaze as we reach a corner.
    heading??=a.heading??Math.atan2(-dx,-dz)
    const angle=heading-w.yaw
    const diff=Math.atan2(Math.sin(angle),Math.cos(angle))
    const pitch=a.pitch-w.pitch
    const walking=a.kind==='walk'
    const slew=(from,error,velocity,acceleration)=>{
      const limit=Math.min(velocity,Math.sqrt(1.6*acceleration*Math.abs(error)))
      const desired=clamp(5.7*error,limit)
      return from+clamp(desired-from,dt*acceleration)
    }
    turnSpeed=slew(turnSpeed,diff,1.855,5.64)
    tiltSpeed=slew(tiltSpeed,pitch,.93,3.34)
    w.look(-turnSpeed*dt,-tiltSpeed*dt)
    if(!walking){
      if(active){
        if(active.waiting)issue('Obstructed door swing')
        if(active.fraction===active.target)next(a)
      }else if(Math.abs(diff)<.058&&Math.abs(pitch)<.045){
        steady+=dt
        if(a.kind==='look'){
          if(steady>=a.hold)next(a)
        } else if(steady>.143) {
          active=w.focus()
          if(active?.id!==a.id||!w.use())issue('Unable to use '+a.id)
          uses.push({id:a.id,open:!!active.target,time:+time.toFixed(3)})
        }
      }
      return [0,0]
    }
    if(hyp<.047){
      if(a.y!=null&&Math.abs(a.y-w.y)>.035)issue('Wrong landing')
      next(a)
      return [0,0]
    }
    const facing=(-dx*Math.sin(w.yaw)-dz*Math.cos(w.yaw))/hyp
    const pace=facing<-.4?.67:facing<.49?.84:1
    const f=clamp(hyp*4.83,pace)*Math.max(.105,Math.min(1,(2.325-Math.abs(diff))/1.11))
    return [f*(-dx*Math.sin(w.yaw)-dz*Math.cos(w.yaw))/hyp,f*(dx*Math.cos(w.yaw)-dz*Math.sin(w.yaw))/hyp]
  }
  return {control,get done(){return k>=route.length},get index(){return k},
    get elapsed(){return time},get label(){return route[k]?.label||'Complete'},route,trace,uses,visits}
}
