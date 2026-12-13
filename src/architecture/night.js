import {PlaneGeometry,ShaderMaterial} from 'three'
import {mesh,light} from '../kit.js'

// The east single was filmed after dark. Look through the actual aperture.
// Three depths of distant apartments retain parallax as the eye approaches
// the pane. The nearer room image is rendered by the glass pass above it.
export function nightView(p,w,h){
  const skyline=new ShaderMaterial({
    vertexShader:`
      varying vec3 hit;
      void main(){
        hit=(modelMatrix*vec4(position,1.)).xyz;
        gl_Position=projectionMatrix*viewMatrix*vec4(hit,1.);
      }`,
    fragmentShader:`
      varying vec3 hit;
      float noise2(vec2 p){
        vec3 a=fract(vec3(p.xyx)*vec3(.11369,.13787,.09987));
        a+=dot(a,a.yzx+11.13);
        return fract((a.x+a.y)*a.z);
      }
      vec3 buildings(vec3 behind,vec2 q,float layer){
        vec2 plan=q*vec2(.251,.312);
        vec2 cell=floor(plan);
        float block=floor(plan.x/6.);
        float seed=noise2(vec2(block,layer));
        if(plan.y>floor(seed*9.)-1.5-layer*.57||seed<.12)return behind;
        vec2 pane=fract(plan)-vec2(.5,.54);
        float row=noise2(cell+layer);
        vec3 facade=vec3(.0011,.0016,.0021)*(.35+seed);
        if(row<.74)return facade;
        vec2 d=abs(pane+vec2(0.,(row-.75)*.17));
        float r=noise2(cell.yx-layer);
        vec3 tint=mix(vec3(.85,1.22,1.33),vec3(1.31,.88,.45),r);
        vec2 bulb=d/vec2(.063,.087);
        float horizon=1.-smoothstep(.045,.179,abs(q.y)/(.01+114.-10.*layer));
        return facade+horizon*tint*row*row*(.34*exp(-dot(bulb,bulb))+.006*exp(-18.*dot(d,d)));
      }
      void main(){
        vec3 ray=(hit-cameraPosition)/max(.001,hit.x-cameraPosition.x);
        vec2 eye=cameraPosition.zy;
        vec3 color=mix(vec3(.002,.004,.007),vec3(.0008,.0016,.0031),smoothstep(.0,.7,ray.y));
        color=buildings(color,eye+ray.zy*(143.-cameraPosition.x),1.);
        color=buildings(color,eye+ray.zy*(86.-cameraPosition.x),4.);
        color=buildings(color,eye+ray.zy*(49.-cameraPosition.x),9.);
        gl_FragColor=vec4(color,1.);
      }`
  })
  const pane=mesh(p,skyline,new PlaneGeometry(w+.004,h+.004),0,h/2,-.231)
  pane.name='Distant apartment lights'
  pane.userData.noBake=true
  // Low sky and distant buildings, integrated over the clear opening.
  // Sample from outside so the sash and blinds cast their real shadows.
  const sky=light(p,0,h*.51,-.284,0xc9dcf6,.023,.51,5.3)
  sky.userData.source.direction=[-1,0,0]
}
