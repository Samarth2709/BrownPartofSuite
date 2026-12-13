// The courtyard is reconstructed from the sight lines at 1:20–1:32. All
// openings, rails and roof plant have depth. No photograph is used outdoors.
import * as T from 'three'
import { box, group, mat, mesh, rod } from './kit.js'
import { seeded, turn, disc } from './common/forms.js'

import { wing } from './court/wing.js'
import { bridge } from './court/bridge.js'
import { arches } from './court/arches.js'
import { windows } from './court/windows.js'
import { tower } from './court/tower.js'
import { walkway } from './court/walkway.js'
import { parapet } from './court/parapet.js'
import { deck } from './court/deck.js'
import { exhaust } from './court/exhaust.js'
import { louvres } from './court/louvres.js'

const pi=Math.PI
const paint=(p,c,x,y,z,w,h,d,r=0)=>box(p,c,x,y,z,w,h,d,r,1)
const brick=(c)=>mat('brick',{color:c})
const stone=(c)=>mat('concrete',{color:c})
function outerCourt(g,random){
  // The long wall at x=-17 subtends roughly 36 px per one-metre-wide window.
  const r=group(g,'East Campus · distant brick wing',-17.19,0,0,pi/2)
  wing(r,random)
  bridge(g,random)
  paint(g,stone(0x6d716e),-7.54,-9.717,1.91,19.7,.188,33)
  for(let i=0;i<13;i++){
    paint(g,0x514d4b,-8.41,-9.61,-6.99+i*1.41,16,.018,.022)
    paint(g,0x514d4b,-15.54+i*1.27,-9.61,1.372,.019,.019,20.12)
  }
  for(let i=0;i<3;i++)disc(g,0x191e20,-13-i,-9.61,3.74+i*.33,.368,1.197,10)
  // Narrow roof walk on the south side. Cylindrical rails remain visible at
  // oblique angles from the dining area. Recessed glazing faces the service roof.
  const w=group(g,'Roof walk',-8.46,0,6.403,pi)
  walkway(w)
  for(let f=0;f<3;f++){
    for(let i=0;i<8;i++)windows(w,-7.0+i*2,-1.295-f*2.64,1.958,1.796,2,2,random,random()>.41)
  }
  const south=group(g,'Masonry beyond the walkway',-8.525,0,16.55,pi)
  arches(south,random)
}
function serviceRoof(g){
  parapet(g)
  deck(g)
  exhaust(g)
  louvres(g)
}
function eastCampus(g,random){
  // The low parapet falls below the eye in D. At 2:40, rays through the
  // left two panes reach Z 16–24 at X 80 m. The depth of the skyline is
  // estimated from its apparent size. The nearer blocks give real parallax.
  for(let i=-2;i<=2;i++){
    const a=group(g,'Distant east facade',37+random()*8,0,16*i,-pi/2)
    const h=i===0?11.28:i===1?10.82:14+random()*11
    paint(a,brick(i%2?0x5b4745:0x66565c),0,-12+h/2,-6.6,15.48,h,13.2)
    for(let j=0;j<Math.floor(h/2.9);j++){
      for(let k=0;k<6;k++){
        const x=-6.3+k*2.55,y=h-13.68-j*2.9
        paint(a,0x312f33,x,y,.051,1.489,1.491,.129)
        paint(a,random()>.9?0xbd9762:0x545961,x,y,.123,1.262,1.34,.038)
        paint(a,0x322d2b,x,y,.15,.037,1.361,.032)
      }
    }
    paint(a,stone(0x858080),0,h-11.9,-6.52,15.725,.263,13.65)
    const top=i===0||i===1?.77:3.84
    paint(a,0x493933,0,h-12+top*.5,-6.3,5.245,top,7.22)
    paint(a,0x807776,0,h-12+top,-6.3,5.51,.115,7.49)
    for(const dx of [-5.4,-3.84,4.41]){
      const height=random()*.44+.36,depth=-1.4-random()*4.1
      disc(a,stone(0xa19792),dx,h-12,depth,.098,height,10)
      disc(a,0x55585a,dx,h-12+height,depth,.163,.101,10)
    }
  }
  skyline(g,random)
  const a=group(g,'Courtyard return east',24,0,-6.92,-pi/2)
  paint(a,brick(0x73443c),0,-4,-1.06,22,10,2.12)
  paint(a,stone(0xb7b4ae),0,1.11,-1.229,22.34,.321,2.65)
  for(let j=0;j<3;j++)for(let i=0;i<12;i++) windows(a,i*1.808-10.056,-.396-j*2.896,1.023,1.523,2,1,random,random()>.945)
  paint(g,0x52474a,24,-7.554,3,19,.333,40)
}

function skyline(g,random){
  const brickwork=[0x806464,0x65514b,0x8e7160,0x907d6e]
  const row=[
    [76,-27,17,9.1],[87,-8,19,5.7],[72,.7,10.5,2.05],
    [85,11,10.18,2.25],[83,20.35,7.77,2.91],[76,24.39,6.05,1.4],
    [88,31.1,9.49,2.14],[98,38.7,5.4,7.87],[91,47,11.87,5.45],
    [108,19.8,13.37,2.03],[104,28.5,5.02,4.05]
  ]
  for(const [x,z,w,y] of row){
    const q=group(g,'Masonry and roof plant',x,y,z,-pi/2+random()*.16-.08)
    const n=Math.floor(w/2.02)
    paint(q,brick(brickwork[Math.floor(4*random())]),0,-7,-4.25,w,14,8.5)
    paint(q,stone(0x8c8180),0,.077,-4.25,w+.29,.22,8.84)
    paint(q,0x483d39,0,-.135,.046,w+.04,.19,.151)
    for(let j=0;j<n;j++){
      const u=w*((j+.5)/n-.5)
      for(let k=0;k<4;k++){
        const h=-1.78-k*2.76
        const glass=random()>.88?0xd5b489:random()<.44?0x373b45:0x444953
        paint(q,0x4b4143,u,h,.023,1.22,1.803,.109)
        paint(q,glass,u,h,.107,1.02,1.552,.092)
        paint(q,0x988b86,u,h-.843,.143,1.26,.113,.24)
        if(random()>.72)paint(q,0x746c66,u,h-.521,.19,.836,.436,.411)
      }
    }
    const offset=(random()-.5)*w*.45, h=.625+random()*1.2
    paint(q,0x676060,offset,h*.5,-2.96,w*.29,h,2.08)
    paint(q,0xafa79d,offset,h,-2.96,w*.29+.27,.105,2.322)
    for(let k=0;k<4;k++)
      paint(q,0x363943,offset,h*(.344+k*.142),-1.88,w*.18,.101,.122)
    if(random()>.37){
      const u=w*.32
      paint(q,0x5b5651,u,1.825,-2,.059,3.65,.073)
      for(const h of [3.27,3.54,3.77])paint(q,0x5b5651,u,h,-2,.71,.045,.045)
    }
    // Interpret the small silhouette left of the meeting rail as a distant
    // water tank. Its shape and distance are both approximate.
    if(x===83){
      for(const side of [-1,1])paint(q,0x493c36,-.44+side*.633,.76,-3.64,.093,1.23,.113)
      turn(q,0x604c41,-.44,1.283,-3.64,[[.01,0],[.872,0],[.872,1.56],[.942,1.61],[.04,2.17]],14)
      for(const h of [1.47,1.88,2.29,2.69])disc(q,0x4a4443,-.44,h,-3.64,.89,.05,14)
    }
  }
}

// The eye meters a larger patch of sky over the last stride to the glass.
// Filter the light mixture itself so the response cannot jump from cool
// to neutral between two steps. All reflection cameras share the observer's
// adaptation. A saved still starts with the meter already settled.
export function daylightMeter(){
  const response={value:new T.Vector4()},target=new T.Vector4()
  const eastView={value:0},smooth=T.MathUtils.smoothstep
  function update(x,dt){
    const gap=Math.min(x,14.65-x)
    target.set(smooth(gap,-.07,.45),smooth(gap,.327,1.008),
      smooth(gap,1.18,5.12),smooth(gap,.14,1.77))
    response.value.lerp(target,dt===undefined?1:-Math.expm1(-dt*3.87))
    eastView.value=smooth(x,9,10)
  }
  update(6)
  return {update,uniforms:{response,eastView}}
}

const adapt=`
  uniform vec4 response;
  uniform float eastView;
  vec3 transmitted(vec3 c,vec3 ray) {
    // The bright upper vault and the lower brick court remain distinct
    // through the insulated panes. A uniform blue pedestal would erase
    // the parapet shadows and tint all the bricks right up to the glass.
    float high=smoothstep(-.35,.096,ray.y);
    vec3 open=c*vec3(.683,.623,.537)+vec3(.019,.029,.026);
    vec3 nearPane=c*vec3(1.015,1.047,.942)+vec3(.047,.084,.124);
    vec3 cool=(c*vec3(.274,1.012,2.016)+vec3(.012,.076,.222))*(.594+.697*high);
    vec3 deepBlue=(c*vec3(.182,.906,1.63)+vec3(.032,.138,.44))*(.753+.40*high);
    // The smaller the apparent opening, the more the camera meters the
    // warm room. Fade to daylight white balance during the last step.
    vec3 close=mix(open,nearPane,.835*response.x);
    vec3 distant=mix(cool,deepBlue,response.z);
    vec3 courtyard=mix(close,distant,response.y);
    // A higher sky fraction and light from the low sun behind the
    // east roofline. Return to a clear view when the eye reaches the sill.
    vec3 east = c*vec3(1.19,1.28,1.75)+vec3(.021,.032,.069);
    vec3 eastDistance = c*vec3(2.05,2.57,3.64)+vec3(.063,.095,.21);
    return mix(courtyard, mix(east,eastDistance,response.w),eastView);
  }
`
function envelope(m,meter){
  return new T.ShaderMaterial({
    uniforms:{...meter.uniforms,albedo:{value:m.map},repeatSize:{value:m.map?.repeat||new T.Vector2(1,1)}},
    defines:m.map?{SURFACE:1,...(m.map.name==='brick-albedo.webp'?{CLAY:1}:{})}:{},
    vertexShader:`
      varying vec3 p;varying vec3 n;varying vec3 tint;varying vec2 tc;
      attribute vec3 color;
      uniform vec2 repeatSize;
      void main(){
        n=normal;p=position;tc=uv*repeatSize;tint=color;
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
      }`,
    fragmentShader:adapt+`
      varying vec3 p;varying vec3 n;varying vec3 tint;varying vec2 tc;
      uniform sampler2D albedo;
      void main(){
        vec3 c=tint;
        #ifdef SURFACE
          vec3 pigment=texture2D(albedo,tc).rgb;
          #ifdef CLAY
            // At this distance the mortar courses resolve into a pale stipple.
            pigment=mix(vec3(.541,.555,.551),pigment,.49);
          #endif
          c*=pigment;
        #endif
        vec3 normal=normalize(n);
        vec3 v=normalize(p-cameraPosition);
        float bounce=smoothstep(-4.7,1.86,p.y);
        vec3 Li=mix(vec3(.108,.095,.103),vec3(.592,.696,.89),bounce);
        Li*=(1.+.68*normal.y);
        // Cool skylight under the parapets. Softly extinguish the wall
        // irradiance where the return and two cross-passage bridges meet it.
        float unionD=min(abs(p.z-6.03),abs(p.z-.72));
        float cavity=exp(-.72*max(0.,unionD-.54)-.64*abs(p.x+17.38));
        Li*=1.-.58*cavity*(1.-smoothstep(1.2,2.43,p.y));
        float cove=(1.-smoothstep(.15,.65,p.y))*smoothstep(-.54,-.18,p.y);
        Li*=1.-.45*cove*(1.-max(normal.y,0.));
        Li+=vec3(.23,.156,.091)*max(normal.z,0.);
        float height=smoothstep(5.8,12.,p.y)*smoothstep(25.,33.,-p.x);
        Li+=vec3(3.22,1.359,.177)*height*max(0.,normal.z+.051*normal.x);
        if(p.x>16.){
          float direct=clamp(normal.y+.45*abs(normal.z)+.13,0.,1.);
          Li+=vec3(3.1,1.91,.64)*direct*smoothstep(-.65,3.25,p.y);
        }
        float distanceFade=smoothstep(16.,60.,length(p-cameraPosition))*.033;
        c=transmitted(c*Li+vec3(.73,.71,.70)*distanceFade,v);
        // Low contrast aerial perspective on the receding east-facing blocks.
        c=mix(c,vec3(.811,1.011,1.392),.176*smoothstep(18.,100.,p.x));
        gl_FragColor=vec4(c,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  })
}
function skyDome(g,meter){
  const dome=new T.ShaderMaterial({
    uniforms:meter.uniforms,
    side:T.BackSide, depthWrite:false,
    vertexShader:`
      varying vec3 v;
      void main(){
        v=position-cameraPosition;
        gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);
        gl_Position.z=gl_Position.w;
      }`,
    fragmentShader:adapt+`
      varying vec3 v;
      float hash(vec2 p){
        vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
        q+=dot(q,q.yzx+33.33);
        return fract((q.x+q.y)*q.z);
      }
      float noise(vec2 p){
        vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
        return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);
      }
      void main(){
        vec3 d=normalize(v);
        vec2 p=vec2(d.z,d.y+.21*d.z)*(1.6/max(.12,abs(d.x)));
        vec3 sky=mix(vec3(.551,.773,1.234),vec3(.083,.249,.639),smoothstep(.08,.66,d.y));
        float a=dot(d,normalize(vec3(-.72,.27,.98)));
        sky+=vec3(3.63,2.85,1.62)*pow(max(a,0.),7.);
        vec2 uv=p*vec2(2.,8.);
        float cloud=0.;float k=.37;
        for(int i=0;i<5;i++){
          cloud+=noise(uv)*k;k*=.57;uv*=2.313;uv.x+=.48;
        }
        sky=mix(sky,vec3(1.69,1.644,1.542),smoothstep(.30,.76,cloud)*.32);
        sky+=vec3(.22)*exp(-92.*abs(p.y+p.x*.516-.252));
        sky*=1.+1.37*smoothstep(.36,.82,d.x)*(1.-smoothstep(.0,.61,d.y));
        // The same low, broad patch of sun sampled through the east
        // window in the integrator. The roof silhouettes cut it off.
        if(d.x>.32){
          vec2 q=(d.yz/d.x-vec2(.209,.485))/vec2(.185,.387);
          float band=max(0.,1.-dot(q,q));
          sky+=vec3(18.7,15.1,10.6)*band*band*band;
        }
        gl_FragColor=vec4(transmitted(sky,d),1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  })
  const m=mesh(g,dome,new T.SphereGeometry(128,32,12))
  m.frustumCulled=false;m.renderOrder=50
}
import {batch} from './lighting/batch.js'
import {collect} from './lighting/scene.js'
export function buildCourtyard(scene) {
  const meter=daylightMeter()
  const outside=group(scene,'Beyond the windows')
  outside.userData.exterior=true
  const rng=seeded(174)
  // Each block becomes only a few meshes with packed, per-vertex colors.
  for(const build of [outerCourt,serviceRoof,tower,eastCampus]){
    const temp=new T.Group()
    if(build!==eastCampus)temp.position.set(-.196,.043,-.373)
    build(temp,rng)
    const data=collect(temp,[])
    const {draws}=batch(temp,data.surfaces,null,128)
    const cache=new Map()
    for(const m of draws){
      if(!cache.has(m.material))cache.set(m.material,envelope(m.material,meter))
      m.material=cache.get(m.material)
      m.name='Court · '+build.name
      outside.add(m)
    }
  }
  skyDome(outside,meter)
  return meter
}
