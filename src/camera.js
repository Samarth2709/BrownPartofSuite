// Linear, scene-referred HDR up to the final response. Six reductions
// approximate optical scatter at different angles. They are independent of
// the lightmaps and use the exact scene, including the planar reflections.
import * as T from 'three'
import {reflections} from './reflections.js'
import {contacts,resolve} from './contact.js'

const vs=`
  varying vec2 tex;
  void main(){
    tex=position.xy*.5+.5;
    gl_Position=vec4(position,1.);
  }`
const down=`
  varying vec2 tex;
  uniform sampler2D image;
  uniform vec2 px;
  uniform bool first;
  uniform float meter;
  vec4 gatherTap(vec2 loc){
    vec4 a=texture2D(image,loc);
    if(first){
      a.rgb=min(a.rgb,vec3(16.));
      // Scatter depends on exposure. This keeps the halo from vanishing
      // against a window in a dark room or veiling the whole lit ceiling.
      float Y=dot(a.rgb,vec3(.24,.65,.11));
      a.a=Y*smoothstep(.38,1.35,Y*meter);
    }
    return a;
  }
  void main() {
    vec4 c=gatherTap(tex)*.25;
    vec2 a=px*vec2(1.,1.);
    vec2 b=px*vec2(-1.,1.);
    c+=.125*(gatherTap(tex+a)+gatherTap(tex-a)+
              gatherTap(tex+b)+gatherTap(tex-b));
    c+=.0625*(gatherTap(tex+vec2(-2.,0.)*px)+gatherTap(tex+vec2(2.,0.)*px)+
               gatherTap(tex+vec2(0.,2.)*px)+gatherTap(tex-vec2(0.,2.)*px));
    gl_FragColor=c;
  }`
const response=`
  ${resolve}
  varying vec2 tex;
  uniform sampler2D image,glow1,glow2,glow3,glow4,glow5,glow6;
  uniform vec2 px;
  uniform vec3 white;
  uniform vec4 exteriorRay,transverseRay;
  uniform float mixedWhite;
  uniform float exposure,flare,strength,soften,contrast,adaptation;
  vec3 shoulder(vec3 x) {
    return (x*(x+.207))/(x*(x+.387)+.131);
  }
  void main() {
    // A compact tent prefilter suppresses subpixel shimmer in the tiny props.
    vec4 primary=texture2D(image,tex);
    vec3 m=primary.rgb;
    vec2 a=px*vec2(.65,.65);
    vec2 b=px*vec2(-.65,.65);
    vec3 around=.25*(texture2D(image,tex+a).rgb+texture2D(image,tex-a).rgb
              +texture2D(image,tex+b).rgb+texture2D(image,tex-b).rgb);
    vec3 scene=recovery(tex,primary.a,mix(m,around,soften));
    vec4 sm=texture2D(glow1,tex);
    vec4 md=texture2D(glow2,tex);
    vec4 lg=texture2D(glow3,tex);
    vec4 xl=texture2D(glow4,tex);
    vec4 wide=texture2D(glow5,tex);
    vec4 field=texture2D(glow6,tex);
    vec3 veil=.21*sm.rgb+.23*md.rgb+.20*lg.rgb+.16*xl.rgb+.12*wide.rgb+.08*field.rgb;
    // Preserve the colour of a diffuser's halo. The luminance threshold
    // precedes the wide reductions, so small lamps contribute too.
    float light=dot(vec4(sm.a,md.a,lg.a,xl.a),vec4(.045,.125,.18,.215))+
                .265*wide.a+.17*field.a;
    vec3 scatter=light*mix(vec3(1.),veil/max(.08,dot(veil,vec3(.24,.65,.11))),.55);
    // Only the world behind the glass receives the soft transmitted
    // component. The nearest mullion, printer and folded cloth stay sharp.
    float focusDepth=eyeDepth(tex);
    float xWorld=exteriorRay.w+focusDepth*dot(exteriorRay.xyz,vec3(tex*2.-1.,1.));
    if(contactWeight>.001 && (xWorld<-.335 || xWorld>14.982)){
      float fraction=.38-.18*smoothstep(1.3,4.,min(exteriorRay.w,14.64-exteriorRay.w));
      scene=mix(scene,sm.rgb*.82+md.rgb*.14+lg.rgb*.04,fraction);
    }
    float toneExponent=contrast;
    vec3 irradiance=(mix(scene,veil,flare)+strength*scatter)*exposure*white;
    // Two illuminants in one exposure. The warm pool ends just beyond
    // the passage return. Evaluate the continuous change in sensor gain
    // in scene space so a doorway crossing follows the surface in view.
    if(mixedWhite>.001){
      float tungsten=smoothstep(5.54,7.42,xWorld);
      irradiance*=exp2(mixedWhite*(vec3(.068,.114,.13)-tungsten*vec3(1.458,.944,.287)));
    }else if(mixedWhite<-.001){
      float zWorld=transverseRay.w+focusDepth*dot(transverseRay.xyz,vec3(tex*2.-1.,1.));
      float share=.3+.7*smoothstep(1.716,2.687,zWorld);
      vec3 room=smoothstep(-.194,.087,xWorld)*vec3(.353,.11,-.254);
      vec3 warm=share*vec3(-.316,-.059,.296);
      irradiance*=exp2(-mixedWhite*mix(room,warm,smoothstep(4.78,5.933,xWorld)));
    }
    // Local exposure when looking across a strong lighting boundary.
    // Reuse the existing optical pyramid, and preserve high-frequency
    // contrast so dark hardware against a bright wall stays dark.
    if(adaptation>.001){
      vec3 surround=.39*lg.rgb+.42*xl.rgb+.19*wide.rgb;
      float key=dot(surround,vec3(.24,.65,.11))*exposure;
      float y=dot(irradiance,vec3(.24,.65,.11));
      // Push the metering plane beyond close, high contrast edges.
      // Blend into the far field across the leading metre of the lens.
      float front=smoothstep(.362,1.145,focusDepth);
      float guide=max(.003,clamp(key,.71*y,1.55*y+.009));
      float stops=clamp(.74*log2(.174/guide),-.48,1.39);
      float nearStops=mix(-.314,.416,smoothstep(.35,.72,focusDepth));
      stops=mix(nearStops,stops,front);
      toneExponent=mix(1.014,contrast,front);
      irradiance*=exp2(adaptation*stops);
    }
    // The toe retains the small amount of optical black in the phone frames.
    // Preserve the hue of saturated narrow-band light as it enters
    // the display gamut. Per-channel rolloff alone pushes red fabric
    // toward salmon long before its bright folds reach display white.
    float red=max(0.,irradiance.r-max(irradiance.g,irradiance.b));
    float excess=smoothstep(.73,.94,red/max(.166,irradiance.r));
    // Roll the weaker channels toward black continuously. Subtracting
    // a fixed amount clips the green in reflections of the red fabric.
    vec2 loss=vec2(.088,.034)*min(red,.205)*excess;
    irradiance.gb*=irradiance.gb/(irradiance.gb+loss+vec2(1.e-7));
    vec3 c=shoulder(max(irradiance,.0));
    c+=.00145*(1.-c);
    float Y=dot(c,vec3(.213,.715,.072));
    c=mix(vec3(Y),c,1.022);
    c=pow(max(vec3(0.),c),vec3(toneExponent));
    gl_FragColor=vec4(c,1.);
    #include <colorspace_fragment>
  }`

const target=(depthBuffer=false,samples=0)=>new T.WebGLRenderTarget(1,1,{
  type:T.HalfFloatType,format:T.RGBAFormat,depthBuffer,stencilBuffer:false,
  minFilter:T.LinearFilter,magFilter:T.LinearFilter,samples,generateMipmaps:false})
function program(fragmentShader,uniforms){
  return new T.ShaderMaterial({vertexShader:vs,fragmentShader,uniforms,depthTest:false,depthWrite:false,
    toneMapped:false,blending:T.NoBlending})
}
const ramp=(x,a,b)=>T.MathUtils.smoothstep((x-a)/(b-a),0,1), lerp=T.MathUtils.lerp
function cameraMeter(position,view,desk=1,wash=1,aperture=0,stall=0,bedB=1,bAge=Infinity){
  // Continuous zones, all in world space. Aperture and color temperature track
  // the surrounding illumination even when looking in the opposite direction.
  const {x,y,z}=position
  const common=ramp(y,-.09,1.05)*ramp(y,3.04,2.04)
  const lower=ramp(y,1.54,.42)
  const abLanding=lower*ramp(x,7.92,8.85)*ramp(x,10.4,9.6)
  const lobby=ramp(y,.27,-.55)*ramp(z,2.54,1.62)*ramp(z,-.23,.62)
  const room=ramp(x,6.85,4.26)*common
  const hall=ramp(x,4.96,6.74)*ramp(x,8.19,7.02)*common*ramp(z,3.51,2.55)*ramp(z,1.20,1.86)
  const kitchen=room*ramp(z,3.22,1.20)*ramp(x,2.12,3.53)
  const bath=ramp(x,5.99,6.88)*ramp(z,1.956,1.20)*common
  const west=ramp(x,1.23,.041)*ramp(-view.x,.25,.903)
  const east=ramp(x,13.46,14.62)*ramp(view.x,.21,.904)
  const window=Math.max(west,east)
  const towardGlass=ramp(-view.x,.33,.967)*ramp(view.y,-.47,-.076)*ramp(x,8.66,7.625)*common
  const stair=ramp(z,2.67,3.97)*ramp(x,5.86,6.35)*ramp(x,7.82,7.04)*ramp(y,-1.22,-.16)*ramp(y,1.41,.593)
  const eastWing=ramp(x,9.43,10.33)
  const deskArea=eastWing*ramp(y,1.97,2.73)*ramp(z,2.64,3.03)
  const faceDown=ramp(-view.y,.22,.75)
  const upper=ramp(y,3.743,4.09)*ramp(x,4.73,5.13)*ramp(x,7.76,6.44)
  const storage=upper*ramp(z,2.1,1.41)
  const linen=upper*ramp(z,2.28,3.24)*ramp(view.z,.07,.91)
  const westDoors=upper*ramp(-view.x,.21,.88)
  const skylit=eastWing*ramp(y,1.92,2.47)*ramp(z,2.78,2.31)
  const lookingUp=ramp(view.y,.105,.61)*ramp(y,.81,.18)*ramp(z,3.56,4.57)
  const stairDown=ramp(z,3.21,4.47)*ramp(x,7.11,7.58)*ramp(x,8.57,8.11)*ramp(y,2.08,2.8)*ramp(y,3.75,3.)*ramp(view.z,-.44,-.743)
  const shower=bath*ramp(x,7.39,6.91)
  // In the cubicle the mirror lights leave the metered area. The small
  // overhead light dominates once the inner leaf is clear of the lens.
  const cubicle=bath*Math.max(ramp(x,8.68,9.03),
    ramp(x,8.38,8.765)*ramp(stall,.31,.887)*ramp(view.x,.08,.29))

  const door=ramp(z,1.54,-.28)*ramp(y,-.157,-.85)
  const sill=ramp(x,2.41,.625)*common
  // An eye in the landing adapts to a dim adjoining room as its lit
  // aperture grows. There is no dependence on a saved shot or timestamp.
  const utility=lobby*ramp(x,7.04,8.16)
  const firstFlight=ramp(y,-.79,-1.17)*ramp(z,1.62,2.58)
  const redLanding=ramp(y,2.11,2.69)*ramp(y,3.78,3.06)*ramp(x,7.94,8.84)*ramp(x,10.31,9.49)
  // The white door and return fill the field of view early, while the
  // eye is still on the last riser. Adapt to that warm painted surface.
  const intoBath=ramp(x,6.04,6.565)*ramp(z,3.31,2.755)*ramp(-view.z,.25,.827)*common
  const rackMeter=lobby*faceDown*ramp(x,7.15,5.74)
  const rackWall=lobby*ramp(view.x,.42,.92)*(1.-.35*utility)
  const lampPool=common*ramp(z,3.5,4.07)*ramp(x,4.32,4.97)*ramp(x,6.48,5.84)*faceDown
  const bedside=deskArea*ramp(x,11.32,10.31)*faceDown
  const underWindow=ramp(z,3.08,3.955)*sill*faceDown
  // As the glass falls out of view the maple table and the warm lounge
  // fixtures account for most of the light at the west end of the room.
  const dining=sill*ramp(view.z,-.054,.617)*ramp(-view.y,.058,.42)*
    (1.-.82*ramp(-view.x,.22,.56))
  const kitchenBeam=room*ramp(x,3.09,4.228)*ramp(z,2.05,3.49)*ramp(-view.z,.014,.71)
  const steel=kitchen*ramp(x,3.116,4.097)*ramp(-view.x,.38,.94)
  const sofa=room*ramp(x,3.65,4.72)*ramp(view.z,.36,.86)*ramp(-view.y,.04,.36)
  const upperFlight=ramp(y,2.75,3.28)*ramp(y,3.85,3.37)*ramp(z,2.59,3.8)*ramp(x,7.33,6.88)
  const warmStairs=ramp(y,-.1,.33)*ramp(y,1.58,.99)*ramp(z,2.57,4.09)*ramp(x,7.66,6.93)
  const white=new T.Vector3(.965,1,1.036)
  const towardSky=room*ramp(view.y,.055,.50)
  const inHall=common*ramp(x,4.78,6.49)*ramp(x,8.14,7.882)*ramp(z,1.5,2.13)*ramp(z,2.94,2.32)*ramp(view.x,.28,.92)
  white.lerp(new T.Vector3(.985,1,1.027),lower)
  white.lerp(new T.Vector3(1.016,1,.963),abLanding)
  white.lerp(new T.Vector3(1.13,1,.922),door)
  white.lerp(new T.Vector3(.926,1,1.183),lobby)
  white.lerp(new T.Vector3(.865,1,1.232),Math.max(utility,rackMeter))
  white.lerp(new T.Vector3(.826,1,1.284),rackWall)
  white.lerp(new T.Vector3(1.123,1,.921),warmStairs)
  white.lerp(new T.Vector3(1.317,1,.843),redLanding)
  white.lerp(new T.Vector3(.994,1,1.022),room)
  white.lerp(new T.Vector3(1.045,1,.892),kitchen)
  white.lerp(new T.Vector3(1.122,1,.671),sill)
  white.lerp(new T.Vector3(.813,1,1.104),underWindow)
  white.lerp(new T.Vector3(.769,1,1.044),dining)
  white.lerp(new T.Vector3(.947,1,1.068),sofa)
  white.lerp(new T.Vector3(.926,1,1.028),kitchenBeam)
  white.lerp(new T.Vector3(.806,1,1.275),hall)
  white.lerp(new T.Vector3(.803+.063*aperture,1,1.345-.303*aperture),intoBath)
  white.lerp(new T.Vector3(.967,1,1.131),bath)
  white.lerp(new T.Vector3(.886,1,1.09),intoBath*aperture*(1.-wash))
  white.lerp(new T.Vector3(.989,1,1.011),window)
  white.lerp(new T.Vector3(.965,1,1.143),eastWing)
  white.lerp(new T.Vector3(1.115-.131*faceDown,1,.841+.038*faceDown),skylit)
  // Across the raised sill the cool tiled recess joins the vanity in view.
  const recess=bath*ramp(-view.x,.20,.60)*ramp(z,.225,.90)
  white.lerp(new T.Vector3(.874,1,1.215),Math.max(shower*(1.-.88*faceDown),recess))
  // The warm wall bounce fills more of the metered field below the
  // shower shelf. Leave the cool overhead lens and mixer highlights intact.
  white.lerp(new T.Vector3(1.16,1,.894),shower*faceDown)
  white.lerp(new T.Vector3(.935,1,1.126),upper)
  white.lerp(new T.Vector3(.87,1,1.166),Math.max(linen,storage))
  white.lerp(new T.Vector3(.818,1,1.202),westDoors)
  white.lerp(new T.Vector3(1.081,1,.803),deskArea*(1.-desk))
  white.lerp(new T.Vector3(.914-.031*faceDown,1,1.12),deskArea*desk)
  white.lerp(new T.Vector3(.842,1,1.116),bedside*desk)
  white.lerp(new T.Vector3(.956,1,1.145),lookingUp)
  white.lerp(new T.Vector3(1.45,1,.698),stairDown)
  white.lerp(new T.Vector3(.85,1,1.183),towardSky)
  white.lerp(new T.Vector3(.713,1,1.39),inHall)
  // Near the sink, the far end of the passage and the shelf are lit
  // by sources with different colour temperatures. The first grows
  // in metering weight as the camera turns into the passage.
  const towardLanding=common*ramp(x,2.87,5.29)*ramp(x,6.66,5.95)*
    ramp(z,1.36,2.13)*ramp(z,3.12,2.48)*ramp(view.x,.52,.98)
  white.lerp(new T.Vector3(.795,1,1.324),towardLanding)
  const towardTable=room*ramp(z,2.925,1.619)*ramp(-view.x,.488,.969)*faceDown
  white.lerp(new T.Vector3(1.145,1,.842),towardTable)
  white.lerp(new T.Vector3(.955,1,.971),steel)
  white.lerp(new T.Vector3(1.17,1,.824),stair*ramp(-view.z,.12,.95))
  let ev=lerp(1.292,1.573,lower)
  // The painted slab takes over the frame as the eye approaches the entry.
  ev=lerp(ev,.881,abLanding)
  ev=lerp(ev,1.254+.737*ramp(z,-.795,-.466)*ramp(view.z,.59,.907),door)
  ev=lerp(ev,.931+.656*rackMeter,lobby)
  ev=lerp(ev,1.55,utility)
  // Ease off the white jamb as it passes outside the metering area.
  ev*=1.-.185*rackWall*(1.-utility*ramp(x,7.91,8.34))
  ev=lerp(ev,2.063,firstFlight)
  ev=lerp(ev,1.976,stair)
  ev=lerp(ev,1.212+.196*faceDown,room)
  ev=lerp(ev,2.533,lampPool)
  ev=lerp(ev,1.414,kitchen)
  ev=lerp(ev,1.033,sill)
  ev=lerp(ev,1.246,underWindow)
  ev*=1.-.226*room*ramp(x,.84,1.936)*ramp(x,4.275,3.27)
  ev*=1.-.161*room*ramp(-view.z,.5,.93)*ramp(z,1.78,2.862)
  ev*=1.+.081*sofa-.161*kitchenBeam-.208*steel
  ev=lerp(ev,1.027,hall)
  ev*=1.-.1*towardGlass
  ev=lerp(ev,.679+aperture*(.069+1.076*(1.-wash)),intoBath)
  ev=lerp(ev,.669+.633*(1.-wash)+.165*faceDown+.058*ramp(-view.x,.41,.91),bath)
  ev=lerp(ev,.795+.439*faceDown,shower)
  ev*=1.+.50*recess*faceDown*(1.-.49*shower)
  // In this narrow room the bright overhead lens and the shaded floor
  // occupy opposite fields. Compensate continuously with gaze elevation.
  const returning=ramp(view.z,.08,.55)*faceDown
  // Warm vanity light is still visible at the threshold. Its influence
  // falls off as the inner door admits the cooler overhead fixtures.
  const mixed=cubicle*wash*(1.-ramp(stall,.564,.787))*ramp(view.x,.135,.52)
  ev=lerp(ev,.823+.439*faceDown-.39*ramp(view.y,.014,.427)+.361*returning+.108*ramp(view.z,.045,.63)*(1.-faceDown),cubicle*wash)
  ev*=1.-.698*mixed
  white.lerp(new T.Vector3(.991+.052*returning,1,.967+.073*faceDown-.074*returning),cubicle*wash)
  white.lerp(new T.Vector3(.695,1,1.474),mixed)
  ev=lerp(ev,1.227,eastWing)
  ev=lerp(ev,2.743+1.139*faceDown*faceDown,skylit)
  ev=lerp(ev,.985,redLanding)
  // As the camera dips toward the clothes, let the iris adapt to the
  // dark foreground. When the desk circuit fires it settles back smoothly.
  const shaded=faceDown*ramp(-view.z,.032,.328)
  ev=lerp(ev,.846+.302*faceDown+(.237+.129*shaded)*(1.-desk),deskArea)
  ev=lerp(ev,2.584,bedside*desk)
  ev=lerp(ev,1.039,upperFlight)
  ev=lerp(ev,.927,upper)
  ev=lerp(ev,.586,linen)
  ev=lerp(ev,1.009,westDoors)
  // The close ceiling lamp can fill much of the storage doorway. Use its
  // angular distance from the lens axis, including while climbing the stair.
  if(storage>0){
    const toLamp=new T.Vector3(7.395,5.27,.651).sub(position).normalize()
    const lamp=ramp(toLamp.dot(view),.768,.993)
    const shelves=ramp(-view.z,.07,.53)
    const cubbies=ramp(-view.x,-.37,.42)*ramp(-view.z,.44,.99)
    ev=lerp(ev,1.047+.341*shelves+.293*cubbies-.654*lamp,storage)
    white.x*=1.+.073*storage*ramp(-view.x,.035,.642)
  }
  ev=lerp(ev,.427,lookingUp)
  ev=lerp(ev,.618,stairDown)
  // Looking down from the upper cap, the dim walls weigh more than the roof.
  const overRail=ramp(x,6.97,7.59)*ramp(x,8.71,8.22)*ramp(y,3.82,4.06)*ramp(z,2.52,2.98)*ramp(z,4.36,3.61)*faceDown
  ev*=1.-.45*overRail
  white.lerp(new T.Vector3(1.39,1,.77),overRail)
  ev=lerp(ev,1.021,window)
  ev*=1.-.335*towardSky
  ev*=1.-.15*abLanding*ramp(view.y,-.14,.025)
  ev*=1.+.133*inHall
  // Adapt to the amber ceiling light as the return and door fill the
  // view. The blue-lit flight above still sees the warm pool from afar.
  const passage=common*ramp(x,4.31,5.81)*ramp(x,8.54,8.12)*ramp(z,1.36,1.908)*ramp(z,3.72,3.01)
  const facing=Math.max(ramp(view.x,.04,.92),ramp(-view.z,.175,.81),.66*ramp(x,6.212,6.99))
  const amber=Math.max(.76*stair*ramp(-view.z,.12,.86),passage*facing)
  ev*=1.-.156*Math.max(amber,.58*passage*ramp(-view.x,.43,.91))
  white.x*=1.-.253*amber
  white.z*=1.+.335*amber
  // Allow a second white point only when seeing the daylight-lit
  // room and the passage together. Smooth it with the main meter.
  const shared=common*ramp(z,.895,1.84)*ramp(z,3.52,2.783)
  const inwards=ramp(view.x,.245,.84)*ramp(x,.477,1.819)*ramp(x,5.94,4.36)
  const outwards=ramp(-view.x,.39,.904)*ramp(x,5.85,6.92)*ramp(x,7.86,7.48)
  const mixedWhite=shared*(inwards-outwards)
  // Local shadow recovery for a dark room beyond a bright jamb. The
  // opening is measured from the moving leaf. Fade with the room circuit.
  const recovery=intoBath*ramp(aperture,.072,.62)*(1.-wash)
  // In the unlit east room the open sky is several stops above
  // the furniture. Let the light in the optical pyramid fill the
  // shadows, then taper the effect as the viewer reaches the glass.
  const backlight=skylit*ramp(x,14.42,12.28)
  // B was filmed with a dark exterior. Give the iris time to adjust
  // on the turn in from the landing, including the delay before switch-on.
  const inB=ramp(x,9.84,10.53)*ramp(z,2.66,2.89)*ramp(y,1.35,.87)
  // Hall spill is much weaker than the interior fixture. Meter the light
  // arriving at the lens before taking the reciprocal for the iris gain.
  const towardHall=ramp(-view.x,.15,.81)*ramp(x,12.93,10.25)
  const nightGain=lerp(24,4.5,towardHall)
  const warm=1-ramp(bAge,.17,1.49)
  const led=(1.54+.10*ramp(x,12.93,14.34))*(1+.32*warm)
  ev=lerp(ev,1/lerp(1/nightGain,1/led,bedB),inB)
  white.lerp(new T.Vector3(lerp(.954,.948+.155*warm,bedB),1.,lerp(1.044,1.036-.557*warm,bedB)),inB)
  return {exposure:ev,white,recovery,backlight,mixedWhite}
}

export function cameraPass(renderer,query,sensors) {
  const size=new T.Vector2(),v=new T.Vector3()
  const raw=query.has('raw'),samples=Math.max(0,Math.min(4,Number(query.get('samples')??4)))
  const gain=Number(query.get('gain')||1)
  const hdr=target(true,samples), chain=Array.from({length:6},()=>target())
  const ortho=new T.OrthographicCamera(-1,1,1,-1,0,1)
  const tri=new T.BufferGeometry()
  tri.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3))
  const d=program(down,{meter:{value:1},first:{value:true},image:{value:null},px:{value:new T.Vector2()}})
  const contact=contacts(renderer,hdr,vs,query)
  const glossy=reflections(hdr,chain,vs,query,contact.uniforms.ambientImage)
  const uniforms={...contact.uniforms,...glossy.uniforms,image:{value:hdr.texture},px:{value:new T.Vector2()},white:{value:new T.Vector3(1,1,1)},
    glow1:{value:chain[0].texture},glow2:{value:chain[1].texture},glow3:{value:chain[2].texture},glow4:{value:chain[3].texture},
    glow5:{value:chain[4].texture},glow6:{value:chain[5].texture},
    exteriorRay:{value:new T.Vector4()},transverseRay:{value:new T.Vector4()},mixedWhite:{value:0},
    exposure:{value:1},flare:{value:.048},strength:{value:.256},soften:{value:.55},contrast:{value:1.014},adaptation:{value:0}}
  const f=program(response,uniforms)
  const quad=new T.Mesh(tri,d);quad.frustumCulled=false
  let override=null,measured=null
  const meter=(camera,snap)=>{
    camera.getWorldDirection(v)
    const view=camera.matrixWorld.elements,proj=camera.projectionMatrix.elements
    uniforms.exteriorRay.value.set(view[0]/proj[0],view[4]/proj[5],-view[8],view[12])
    uniforms.transverseRay.value.set(view[2]/proj[0],view[6]/proj[5],-view[10],view[14])
    const [wash,desk,bedB]=sensors?.levels()??[1,1,1]
    const target=cameraMeter(camera.position,v,desk,wash,sensors?.aperture(),sensors?.stall?.(),bedB,sensors?.bAge?.())
    if(!measured||!snap)measured=target
    else{
      const t=1-Math.exp(-snap.dt*5.7)
      // Colour adapts more slowly than the iris. Walking around the
      // stair return should not instantly neutralise the warm wall.
      const colour=1-Math.exp(-snap.dt*2.65)
      measured.white.lerp(target.white,colour)
      const close=target.exposure<measured.exposure&&sensors?.bAge?.()<1
      measured.exposure=close?1/lerp(1/measured.exposure,1/target.exposure,t):lerp(measured.exposure,target.exposure,t)
      measured.recovery=lerp(measured.recovery,target.recovery,t)
      measured.backlight=lerp(measured.backlight,target.backlight,t)
      measured.mixedWhite=lerp(measured.mixedWhite,target.mixedWhite,colour)
    }
    uniforms.white.value.copy(measured.white)
    uniforms.mixedWhite.value=measured.mixedWhite
    uniforms.exposure.value=measured.exposure*gain
    uniforms.contrast.value=1.014-.139*measured.recovery-.008*measured.backlight
    uniforms.adaptation.value=measured.recovery+.245*measured.backlight
    uniforms.flare.value=.048+.024*measured.backlight
    uniforms.strength.value=.256+.189*measured.backlight
    if(override){
      for(const key in override){
        if(key==='white')uniforms.white.value.fromArray(override.white)
        else if(uniforms[key])uniforms[key].value=override[key]
      }
    }
  }
  return {hdr,uniforms,samples,
    tune(v){override=v},
    render(scene,camera,info,dt){
      if(!raw){
        renderer.getDrawingBufferSize(size)
        if(hdr.width!==size.x||hdr.height!==size.y){
          hdr.setSize(size.x,size.y);uniforms.px.value.set(1/size.x,1/size.y)
          // The first levels are also used for reflected cones. Hold
          // the broad scatter footprint near a fixed angle at 720p–4K.
          const k=Math.max(.92,Math.min(size.x,size.y)/540)
          const scale=[2,5,13,34,75*Math.sqrt(k),147*k]
          chain.forEach((t,i)=>t.setSize(Math.max(1,Math.round(size.x/scale[i])),Math.max(1,Math.round(size.y/scale[i]))))
        }
        renderer.setRenderTarget(hdr)
      }
      renderer.render(scene,camera)
      info.calls=renderer.info.render.calls;info.triangles=renderer.info.render.triangles
      if(raw)return
      meter(camera,dt===undefined?null:{dt})
      contact.run(camera,quad,ortho)
      let source=hdr
      d.uniforms.meter.value=uniforms.exposure.value
      quad.material=d
      for(const target of chain){
        d.uniforms.first.value=source===hdr
        d.uniforms.image.value=source.texture
        d.uniforms.px.value.set(1.04/source.width,1.04/source.height)
        renderer.setRenderTarget(target);renderer.render(quad,ortho)
        source=target
      }
      glossy.run(renderer,camera,quad,ortho)
      quad.material=f
      renderer.setRenderTarget(null);renderer.render(quad,ortho)
    }
  }
}
