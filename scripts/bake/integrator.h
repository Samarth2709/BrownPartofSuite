#pragma once
#include "bvh.h"
namespace bake {
struct Source { V p; float radius; V power; float range; V axis; int circuit; int profile; };
// Broad light above the opposite skyline, from the east-southeast. Fit the
// direction from the highlights on the maple and the lit side of the fan.
// Apply the same angular distribution to path hits, NEE and reflections.
inline float skyDistribution(V d) {
  // The bright band just over the opposite skyline is wider than high.
  // Use slopes relative to the east wall so a low ray grazes the dresser
  // and a steeper one through the same opening sees ordinary skylight.
  if(d.x>.32f) {
    float y=(d.y/d.x-.209f)/.185f, z=(d.z/d.x-.485f)/.387f;
    float band=sat(1.f-y*y-z*z);
    // The low roofs reflect a fraction of the open sky. Interpolate
    // across their uneven skyline, then admit more of the bright vault
    // through the head of the window. This also keeps the underside of
    // the blind from seeing the same radiance as a desktop.
    float t=sat((d.y/d.x+.128f)/.218f);
    float horizon=t*t*(3.f-2.f*t);
    float vault=.16f+horizon*(.77f+.71f*sat(3.2f*d.y));
    return (.65f+.35f*d.y)*vault+9.45f*band*band*band;
  }
  // West court. The tall wing shades the lower hemisphere. A strip
  // of much brighter, cool sky is visible from the sill and enamel top
  // through the head of the window. Treat both as one continuous field.
  float high=sat((d.y-.532f)/.254f);
  return (.65f+.35f*d.y)*(.344f+.656f*high*high*(3.f-2.f*high));
}
struct Settings {
  int res, spp, bounces, threads, probeCm, envSize;
};
struct Window {
  float x,y0,y1,z0,z1,area;
  V lo,hi;
  bool contains(V p) const {
    return p.x>lo.x && p.y>lo.y && p.z>lo.z && p.x<hi.x && p.y<hi.y && p.z<hi.z;
  }
  // Balance heuristic, one cosine sample and one uniform-area sample.
  // With sky radiance stored as pi*L, both estimators have the same weight:
  // (cos/pi) / (cos/pi + distance^2 / (area * |cosWindow|)).
  float weight(float cosN,float cosWindow,float distance2) const {
    float f=area*cosN*std::abs(cosWindow);
    return f/(f+pi*distance2);
  }
  float cosineWeight(V p,V d,V n) const {
    if(std::abs(d.x)<1e-7f)return 1.f;
    float t=(x-p.x)/d.x;
    if(t<=0.f)return 1.f;
    float y=p.y+t*d.y,z=p.z+t*d.z;
    if(y<y0 || y>y1 || z<z0 || z>z1)return 1.f;
    return weight(std::max(0.f,dot(n,d)),d.x,t*t);
  }
};
struct Scene {
  int statics;
  V sky, daylight, sun, eastSky;
  V outside(V origin) const {return origin.x>9.72f?eastSky:sky;}
  std::vector<Triangle> tri;
  std::vector<Source> lights;
  std::vector<Window> windows;
  std::vector<V> reflectionSites;
  // A miss behind a riser or a cabinet is not an outdoor ray. Require a
  // crossing through one of the real glazed openings. Keep the unrestricted
  // environment for the test fixture with its aperture estimator disabled.
  bool escapes(V o,V d) const {
    if(windows.empty()) return true;
    if(std::abs(d.x)<1e-8f)return false;
    for(const auto& w:windows){
      const bool east=w.x>0.5f*(w.lo.x+w.hi.x);
      if((d.x>0.f)!=east)continue;
      float t=(w.x-o.x)/d.x;
      if(t<-.003f)continue;
      float y=o.y+t*d.y,z=o.z+t*d.z;
      if(y>=w.y0 && y<=w.y1 && z>=w.z0 && z<=w.z1)return true;
    }
    return false;
  }
  const Window* portal(V p) const {
    for(const auto& window:windows) if(window.contains(p))return &window;
    return nullptr;
  }
  explicit Scene(const std::string& file) {
    std::ifstream stream(file,std::ios::binary);
    stream.exceptions(std::ios::failbit | std::ios::badbit);
    auto read=[&](float* data,int n){stream.read(reinterpret_cast<char*>(data),4*n);};
    float a[22];
    read(a,17);
    tri.resize(int(a[0])); statics=int(a[1]); lights.resize(int(a[2]));
    sky=vec(a+3); daylight=vec(a+6); sun=vec(a+9); eastSky=vec(a+12);
    windows.resize(int(a[15]));
    reflectionSites.resize(int(a[16]));
    for(auto& p:reflectionSites){read(a,3);p=vec(a);}
    for(auto& w:windows){
      read(a,11);
      w={a[0],a[1],a[2],a[3],a[4],(a[2]-a[1])*(a[4]-a[3]),vec(a+5)-.0006f,vec(a+8)+.0006f};
    }
    for(auto& src:lights) {
      read(a,13); src={vec(a),a[3],vec(a+4),a[7],vec(a+8),int(a[11]),int(a[12])};
    }
    for(auto& t:tri) {
      read(a,22);
      for(int i=0;i<3;i++) {t.p[i]=vec(a+i*6); t.n[i]=vec(a+i*6+3);}
      t.rho=vec(a+18); t.part=int(a[21]);
      t.normal=unit(cross(t.p[1]-t.p[0],t.p[2]-t.p[0]));
    }
  }
};
template<class Fn> void parallel(int count, int threads, Fn work, int chunk=64) {
  std::atomic<int> next{0};
  auto process=[&]() {
    while(true) {
      int start=next.fetch_add(chunk,std::memory_order_relaxed);
      if(start>=count) break;
      for(int i=start;i<std::min(count,start+chunk);i++) work(i);
    }
  };
  std::vector<std::thread> pool;
  for(int i=1;i<threads;i++) pool.emplace_back(process);
  process();
  for(auto& t:pool) t.join();
}
struct RNG {
  uint32_t state;
  static uint32_t hash(uint32_t u) {
    u ^= u >> 16; u *= 0x7feb352du; u ^= u >> 15;
    u *= 0x846ca68bu; u ^= u >> 16; return u;
  }
  explicit RNG(uint32_t seed):state(hash(seed+0x1c8e49u)|1) {}
  float next() {
    state ^= state << 13; state ^= state >> 17; state ^= state << 5;
    return float(state>>8)*0x1p-24f;
  }
};
struct Basis {
  V u,v;
  explicit Basis(V n) {
    const float sign=n.z>=0?1.f:-1.f, a=-1.f/(sign+n.z), b=n.x*n.y*a;
    u={1.f+sign*n.x*n.x*a,sign*b,-sign*n.x};
    v={b,sign+n.y*n.y*a,-n.y};
  }
  V disk(float radius,float angle) const {
    float t=2*pi*angle;
    return radius*(u*std::cos(t)+v*std::sin(t));
  }
  V cosine(V n,float r,float s) const {
    return disk(std::sqrt(r),s)+n*std::sqrt(1.f-r);
  }
};
struct Sequence {
  float offset, phase, step;
  Sequence(RNG& rng,int count):offset(rng.next()),phase(rng.next()),step(1.f/count) {}
  float u(int i) const {float t=i*step+offset;return t-std::floor(t);}
  float v(int i) const {
    float t=float(__builtin_bitreverse32(uint32_t(i)))*0x1p-32f+phase;return t-std::floor(t);
  }
};
inline float luminous(V c) {return dot(c,V{.2126f,.7152f,.0722f});}
// Irradiance attributable to each switched circuit. Keep separate linear
// sums through sampling, denoising and seam repair. Divide only on export.
struct Energy {
  V bounce = V(0.f);
  float sky=0, open=0, cone=0;
  V wash=V(0.f), desk=V(0.f), bedB=V(0.f);
  Energy operator*(float f) const {return {bounce*f,sky*f,open*f,cone*f,wash*f,desk*f,bedB*f};}
  Energy& operator+=(const Energy& a) {
    bounce+=a.bounce;sky+=a.sky;open+=a.open;cone+=a.cone;
    wash+=a.wash;desk+=a.desk;bedB+=a.bedB;
    return *this;
  }
  V full(V skyRGB) const {return bounce+sky*skyRGB;}
  // B is added by the sparse transfer pass. Only the surface atlas uses
  // this base. All filtering, probe and reflection work sees full energy.
  V base() const {return maxv(V(0.f),bounce-bedB);}
  static uint8_t share(V contribution,V reference) {
    // Reassigning an identical emitter between circuits must yield exactly
    // the same byte, including samples within a float ulp of a half step.
    auto y=[](V v){return .2126*double(v.x)+.7152*double(v.y)+.0722*double(v.z);};
    return uint8_t(std::clamp(y(contribution)/std::max(.000001,y(reference)),0.,1.)*255.+.5);
  }
};

struct Integrator {
  static constexpr float sampleLimit=10.f;
  const Scene& scene;
  const BVH& bvh;
  const Settings& cfg;
  // Select one emitter with probability proportional to unshadowed irradiance
  // for indirect NEE. Reflection captures evaluate all nearby sources.
  template<bool all=false>
  V direct(V origin, V n, RNG& random,int* circuit=nullptr,V* switched=nullptr) const {
    V color=V(0.f), sunlight=scene.daylight*std::max(0.f,dot(scene.sun,n));
    float total=max3(sunlight);
    V choice=sunlight, direction=scene.sun;
    float length=farRay, radius=0; V axis=V(.0f);
    if constexpr(all)
      if(total>0 && scene.escapes(origin,scene.sun) && !bvh.blocked(origin,scene.sun,farRay)) color+=sunlight;
    for(const auto& l:scene.lights) {
      V d=l.p-origin;
      float d2=dot(d,d), nl=dot(d,n), range2=sqr(l.range);
      if(nl<=0 || d2>=range2 || d2<1e-10f) continue;
      float dist=std::sqrt(d2);
      V flux=l.power*((nl/dist)*sqr(1.f-sqr(d2/range2))/(d2+sqr(l.radius)));
      if(dot(l.axis,l.axis)>.5f) {
        float c=-dot(l.axis,d)/dist, f=sat((c+.32f)/.57f);
        if(l.profile==2){
          flux*=.034f+.966f*std::pow(sat(c),2.18f);
        } else if(l.profile==1){
          // Match the finite emitter and linen transmission in the fragment shader.
          float x=sat((std::abs(c)-(c>0.f?.493f:.639f)+.112f)/.224f);
          flux*=.105f+.895f*x*x*(3.f-2.f*x);
        } else {
          flux*=.022f+.978f*f*f*(3-2*f)*(.47f+.53f*sat(c));
          if(l.profile==3)flux*=.32f+.68f*sat(c);
        }
      }
      float intensity=max3(flux);
      if(intensity<1e-6f) continue;
      if constexpr(all) {
        if(!bvh.blocked(origin,d/dist,dist-eps)) {
          color+=flux;
          if(switched && l.circuit>=1 && l.circuit<=3) switched[l.circuit-1]+=flux;
        }
      } else {
        total+=intensity;
        if(random.next()*total<intensity) {
          if(circuit) *circuit=l.circuit;
          choice=flux; direction=d/dist; length=dist; radius=l.radius; axis=l.axis;
        }
      }
    }
    if constexpr(all) return color;
    if(total<=0.f) return V(.0f);
    if(radius>0) {
      // As in the direct visibility pass, sample a flat lamp in its own
      // plane. Projecting a disk that already faces the receiver onto this
      // plane would foreshorten it twice, especially across a door reveal.
      Basis emitter(dot(axis,axis)>.5f ? axis : direction);
      float u=random.next(),v=random.next();
      V off=emitter.disk(radius*std::sqrt(u),v);
      V to=direction*length+off;
      length=std::sqrt(dot(to,to)); direction=to/length;
    }
    if((length==farRay && !scene.escapes(origin,direction)) || bvh.blocked(origin,direction,length-eps)) return V(0.f);
    return choice*(total/std::max(max3(choice),1e-10f));
  }
  // Estimate pi times incoming radiance. Averaging over a cosine distribution
  // gives irradiance. A zero-bounce sky miss stays independent of the diffuse
  // on/off control. Each later scattering event contributes one albedo factor.
  float skyNEE(const Window& w,V p,V ng,V n,float u,float v) const {
    V q={w.x,w.y0+(w.y1-w.y0)*u,w.z0+(w.z1-w.z0)*v};
    V delta=q-p;
    if(dot(delta,ng)<=0 || dot(delta,n)<=0) return 0;
    float r2=dot(delta,delta);V d=delta/std::sqrt(r2);
    if(bvh.blocked(p,d,farRay))return 0;
    return skyDistribution(d)*w.weight(dot(n,d),d.x,r2);
  }
  Energy path(V origin, V d, RNG& random, const Window* window=nullptr, V n=V(0.f)) const {
    Energy result;
    V weight=V(1.f);
    for(int depth=0;depth<=cfg.bounces;depth++) {
      Hit h=bvh.trace(origin,d);
      if(depth==0) {
        result.open=sat(h.distance/.28f);
        // A room panorama cannot see a shelf or a seat directly above a
        // receiver. Measure its near field along the normal cone. Exclude
        // swinging doors to avoid a stationary reflection under an open leaf.
        float t=h.id>=0 && h.id<scene.statics ? sat((h.distance-.36f)/.63f) : 1.f;
        result.cone=t*t*(3-2*t);
      }
      if(h.id<0) {
        if(!scene.escapes(origin,d)) break;
        float sky=skyDistribution(d);
        if(window)sky*=window->cosineWeight(origin,d,n);
        if(!depth) result.sky=sky;
        else result.bounce+=weight*scene.outside(origin)*sky;
        break;
      }
      if(depth==cfg.bounces) break;
      const Triangle& t=scene.tri[h.id];
      V ng=dot(t.normal,d)<0 ? t.normal : -t.normal;
      origin+=d*h.distance+ng*eps;
      weight*=t.rho;
      if(max3(weight)<.0015f) break;
      int circuit=0;
      V sample=weight*direct(origin,ng,random,&circuit);
      // Limit rare very short paths ending just below a diffuser. Preserve
      // chromaticity and keep the actual direct source HDR in the WebGL pass.
      sample*=std::min(1.f,sampleLimit/std::max(.001f,max3(sample)));
      result.bounce+=sample;
      if(circuit==1) result.wash+=sample;
      if(circuit==2) result.desk+=sample;
      if(circuit==3) result.bedB+=sample;
      if(depth>=2) {
        float survival=std::clamp(max3(weight)*1.6f,.18f,.94f);
        if(random.next()>survival) break;
        weight/=survival;
      }
      window=scene.portal(origin);
      if(window) {
        float a=random.next(),b=random.next();
        result.bounce+=weight*scene.outside(origin)*skyNEE(*window,origin,ng,ng,a,b);
      }
      n=ng;
      d=Basis(ng).cosine(ng,random.next(),random.next());
    }
    return result;
  }
  Energy gather(V p,V ng,V n,uint32_t seed,int samples) const {
    RNG random(seed);
    Sequence seq(random,samples);
    Basis basis(n);
    Energy energy;
    V origin=p+ng*eps;
    const Window* window=scene.portal(origin);
    RNG secondary(seed^0x62fdf54au);
    Sequence aperture(secondary,samples);
    float coneWeight=0;
    for(int i=0;i<samples;i++) {
      if(window)energy.sky+=skyNEE(*window,origin,ng,n,aperture.u(i),aperture.v(i));
      V d=basis.cosine(n,seq.u(i),seq.v(i));
      if(dot(d,ng)<=0.f) continue;
      // Keep random walks paired when a changed leaf lengthens or shortens
      // an earlier sample. Differencing two poses then cancels unchanged paths.
      RNG pathRandom(seed*0x57e41c5bu+uint32_t(i)*0x9e3779b9u);
      Energy ray=path(origin,d,pathRandom,window,n);
      // cos^13 density using the cosine-distributed primary directions.
      float c4=sqr(sqr(dot(n,d))),w=c4*c4*c4;
      ray.cone*=w;
      coneWeight+=w;
      energy+=ray;
    }
    energy.cone=coneWeight>0 ? energy.cone*samples/coneWeight : float(samples);
    return energy*(1.f/samples);
  }
};
}
