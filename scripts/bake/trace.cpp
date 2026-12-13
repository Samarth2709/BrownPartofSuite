#include <cstring>
#include "atlas.h"
namespace bake {
using Clock=std::chrono::steady_clock;
double elapsed(Clock::time_point start) {
  return std::chrono::duration<double>(Clock::now()-start).count();
}
struct Capture {
  V p,lo,hi;
};

// A switch can change one side of an ambient cube far more than the
// others. Store the fall in square-root encoded RGB and the relative
// contributions of the vanity and B per channel. D gets the remainder.
struct CircuitSplit {
  uint8_t fall[3]{}, bath[3]{}, bedB[3]{};
  void shares(int c,float wash,float bedroom) {
    bath[c]=uint8_t(std::clamp(int(wash+.5f),0,255));
    bedB[c]=uint8_t(std::clamp(int(bedroom+.5f),0,255-bath[c]));
  }
  static CircuitSplit measure(const Energy& e) {
    CircuitSplit s;
    for(int c=0;c<3;c++){
      float total=e.wash[c]+e.desk[c]+e.bedB[c];
      s.fall[c]=encode(e.bounce[c]/16)-encode((e.bounce[c]-total)/16);
      if(s.fall[c]) s.shares(c,255.f*e.wash[c]/total,255.f*e.bedB[c]/total);
    }
    return s;
  }
};
static_assert(sizeof(CircuitSplit)==9);

class Probes {
  friend struct Transfer;
  const Integrator& it;
  const Scene& scene;
  const BVH& bvh;
  const Atlas& atlas;
  std::vector<Capture> cameras;
  std::vector<Pixel> volume;
  std::vector<Pixel> room;
  std::vector<CircuitSplit> split;
  std::vector<uint8_t> invalid;
  float step;
  V origin;
  int nx,ny,nz,count;
  static V axis(int k) {V a=V(0.f);a[k/2]=k%2 ? -1.f : 1.f;return a;}

  void capture(V p,float gap2=.85f) {
    for(auto c:cameras) if(dot(c.p-p,c.p-p)<gap2) return;
    Capture c{p,p,p};
    for(int i=0;i<6;i++) {
      V dir=axis(i);
      float distance=bvh.trace(p,dir,7.f).distance;
      int a=i/2;
      if(i&1) c.lo[a]-=std::max(.42f,distance);
      else c.hi[a]+=std::max(.42f,distance);
    }
    cameras.push_back(c);
  }
  // Lit areas have fixture anchors. Enclosed spaces without a bright lamp
  // need their own capture too, or polished hardware reflects the next room.
  void fillDarkRooms() {
    struct Candidate {V p;float score;};
    std::vector<Candidate> candidates;
    V lo=bvh.extent.lo,hi=bvh.extent.hi;
    for(float z=lo.z+.55f;z<hi.z;z+=.95f)
      for(float x=lo.x+.55f;x<hi.x;x+=.95f)
        for(float y=lo.y+.8f;y<hi.y;y+=.65f) {
          V p={x,y,z};
          Hit up=bvh.trace(p,axis(2),1.82f),down=bvh.trace(p,axis(3),1.82f);
          if(up.id<0 || down.id<0 || up.distance<.6f || down.distance<.65f ||
            up.distance+down.distance<2.1f || up.distance+down.distance>3.45f ||
            scene.tri[up.id].normal.y>-.8f || scene.tri[down.id].normal.y<.8f) continue;
          float clearance=2.f;
          for(int k:{0,1,4,5}) clearance=std::min(clearance,bvh.trace(p,axis(k),2.f).distance);
          if(clearance>.42f)
            candidates.push_back({p,clearance-.6f*std::abs(1.28f-down.distance)});
        }
    std::stable_sort(candidates.begin(),candidates.end(),
      [](const Candidate& a,const Candidate& b){return a.score>b.score;});
    for(const auto& c:candidates) {
      if(cameras.size()>=64) break;
      bool covered=false;
      for(const auto& other:cameras) {
        V d=other.p-c.p;
        float dist=std::sqrt(dot(d,d));
        if(dist<1.f || (dist<4.6f && !bvh.blocked(c.p,d/dist,dist-eps))) {
          covered=true;break;
        }
      }
      if(!covered) capture(c.p);
    }
  }
  int choose(V p) const {
    int id=0; float best=farRay;
    for(int k=0;k<(int)cameras.size();k++) {
      V d=cameras[k].p-p;
      float length=std::sqrt(dot(d,d)), score=length+std::abs(d.y)*.65f;
      if(score>=best) continue;
      if(length>.01f && bvh.blocked(p,d/length,length-eps)) score+=6;
      if(score<best) {best=score;id=k;}
    }
    return id;
  }
  void sample(int cell, const Integrator& transport) {
    int x=cell%nx,y=(cell/nx)%ny,z=cell/(nx*ny);
    V p=origin+V{float(x),float(y),float(z)}*step;
    int back=0;
    for(int i=0;i<6;i++) {
      V dir=axis(i); Hit h=transport.bvh.trace(p,dir);
      // Only interpolate across interior probe positions. Even a point 2 cm
      // below a floor used to light downward-facing hair and footwear with
      // the full outdoor sky. All walkable volumes have a floor and roof.
      if((i==2 || i==3) && h.id<0) {invalid[cell]=1;return;}
      if(h.id>=0 && dot(scene.tri[h.id].normal,dir)>0) back++;
    }
    if(back>=4) {invalid[cell]=1;return;}
    room[cell]={uint8_t(choose(p)),0,0,255};
    Energy results[6];
    float weights[6]={};
    int n=std::clamp(it.cfg.spp*4,96,768);
    RNG random(uint32_t(cell)+0x95113f4u);
    Sequence sequence(random,n);
    for(int i=0;i<n;i++) {
      float h=2*sequence.u(i)-1, r=std::sqrt(std::max(0.f,1-h*h));
      float angle=2*pi*sequence.v(i);
      V d={r*std::cos(angle),h,r*std::sin(angle)};
      RNG pathRandom(uint32_t(cell)*0x3bd5ef5bu+uint32_t(i)*0x9e3779b9u);
      Energy path=transport.path(p,d,pathRandom);
      // Ambient cube projected onto six cosine lobes. All axes share each
      // traced path and the runtime interpolates by squared normal components.
      for(int a=0;a<3;a++) {
        int k=2*a+(d[a]<0);
        float w=std::abs(d[a]);
        weights[k]+=w; results[k]+=path*w;
      }
    }
    Energy around;
    for(int k=0;k<6;k++) {
      Energy e=results[k]*(1.f/weights[k]);
      volume[cell+count*k]=encode(e);
      split[cell+count*k]=CircuitSplit::measure(e);
      around+=e;
    }
    room[cell].g=Energy::share(around.wash,around.bounce);
    room[cell].b=Energy::share(around.desk,around.bounce);
  }
  void fillInvalid() {
    // Copy nearby free-space lighting into solid and exterior voxels. This keeps trilinear
    // interpolation from turning an otherwise lit door black along its jamb.
    for(int pass=0;pass<4;pass++) {
      auto next=invalid;
      for(int i=0;i<count;i++) if(invalid[i]) {
        for(int k=0;k<6;k++) {
          int j=i+(k%2 ? -1:1)*(k<2 ? 1 : k<4 ? nx : nx*ny);
          if(j<0 || j>=count || invalid[j] || (k<2 && j/nx!=i/nx) ||
            (k<4 && j/(nx*ny)!=i/(nx*ny))) continue;
          for(int side=0;side<6;side++){
            volume[i+side*count]=volume[j+side*count];
            split[i+side*count]=split[j+side*count];
          }
          room[i]=room[j];next[i]=0;break;
        }
      }
      invalid.swap(next);
    }
  }
public:
  template<bool all=true>
  V radiance(V p,V d,RNG& random,V* switched) const {
    auto h=bvh.trace(p,d);
    if(h.id<0) return scene.escapes(p,d)?scene.outside(p)*(skyDistribution(d)/pi):V(0.f);
    const auto& t=scene.tri[h.id];
    V n=dot(d,t.normal)<0 ? t.normal : -t.normal;
    V point=p+h.distance*d+n*eps;
    V local[3]{};
    Energy e=atlas.lookup(h);
    V illumination=it.direct<all>(point,n,random,nullptr,local)+e.full(scene.outside(point));
    // Circuit weights belong to the hit, not the object reflecting it.
    // In particular a window remains bright behind an unlit foreground.
    if constexpr(all){
      switched[0]+=t.rho*(local[0]+e.wash)*(1.f/pi);
      switched[1]+=t.rho*(local[1]+e.desk)*(1.f/pi);
      switched[2]+=t.rho*(local[2]+e.bedB)*(1.f/pi);
    }
    // Fixtures are evaluated by the live finite-size GGX light term. The
    // reflection map contains the actual room radiance behind those lights.
    return t.rho*illumination*(1.f/pi);
  }
  Probes(const Integrator& i,const Atlas& a)
    :it(i),scene(i.scene),bvh(i.bvh),atlas(a),step(i.cfg.probeCm*.01f) {
    origin=bvh.extent.lo-V(step*.3f);
    V size=(bvh.extent.hi-origin)/step;
    nx=int(std::ceil(size.x))+1;ny=int(std::ceil(size.y))+1;nz=int(std::ceil(size.z))+1;
    count=nx*ny*nz;
    if(nx>512 || ny>512 || nz>170 || count>2000000)
      throw std::runtime_error("Check extreme scene coordinates or increase --probe-cm");
    for(const auto& s:scene.lights) {
      if(max3(s.power)<.65f) continue;
      V down={0,-1,0};
      float space=bvh.trace(s.p,down,3.f).distance;
      capture(s.p+down*std::min(1.12f,space*.48f));
    }
    for(auto p:scene.reflectionSites) {
      for(int k=0;k<6;k++){
        const auto d=axis(k);
        const auto h=bvh.trace(p,d,.04f);
        if(h.id>=0)throw std::runtime_error("Reflection site is too close to a surface at "+
          std::to_string(p.x)+","+std::to_string(p.y)+","+std::to_string(p.z));
      }
      capture(p,.16f);
    }
    fillDarkRooms();
    if(cameras.empty()) capture((bvh.extent.lo+bvh.extent.hi)*.5f);
    if(cameras.size()>255) throw std::runtime_error("Too many reflection anchors");
  }
  void write(std::ostream& out,std::ostream& json) {
    std::cout<<count<<" volume cells, "<<cameras.size()<<" reflection captures"<<std::endl;
    volume.resize(count*6);split.resize(count*6);room.resize(count);invalid.resize(count);
    parallel(count,it.cfg.threads,[&](int i){sample(i,it);},8);
    fillInvalid();
    out.write(reinterpret_cast<const char*>(volume.data()),volume.size()*4);
    out.write(reinterpret_cast<const char*>(room.data()),room.size()*4);
    out.write(reinterpret_cast<const char*>(split.data()),split.size()*sizeof(CircuitSplit));
    int w=it.cfg.envSize,h=w/2;
    std::vector<Pixel> reflections(w*h*cameras.size());
    std::vector<Pixel> dark[3];
    for(auto &layer:dark) layer.resize(reflections.size());
    parallel(int(reflections.size()),it.cfg.threads,[&](int i) {
      int x=i%w,y=(i/w)%h,cam=i/(w*h);
      RNG random(uint32_t(i)+0x924aa00u);
      V c=V(0.f);
      V switched[3]{};
      for(int s=0;s<4;s++) {
        float u=((x+(s%2)*.5f+.25f)/w-.5f)*2*pi;
        float v=((y+(s/2)*.5f+.25f)/h-.5f)*pi;
        V d={std::cos(u)*std::cos(v),std::sin(v),std::sin(u)*std::cos(v)};
        c+=radiance(cameras[cam].p,d,random,switched);
      }
      reflections[i]=encode(Energy{c*.25f,1,0});
      for(int j=0;j<3;j++) dark[j][i]=encode(Energy{(c-switched[j])*.25f,1,0});
    });
    out.write(reinterpret_cast<const char*>(reflections.data()),reflections.size()*4);
    // Store only changed panoramas. The primary index grid remains intact.
    json<<",\"offCaptures\":[";
    bool first=true;
    for(size_t k=0;k<cameras.size();k++) for(int j=0;j<3;j++) {
      auto* a=reflections.data()+k*w*h;
      auto* b=dark[j].data()+k*w*h;
      // Ignore isolated quantisation changes beyond the closed door.
      int changed=0,largest=0;
      for(int t=0;t<w*h;t++) {
        int shift=std::max({a[t].r-b[t].r,a[t].g-b[t].g,a[t].b-b[t].b});
        if(shift>1) ++changed;
        largest=std::max(largest,shift);
      }
      if(largest<=4 && changed<=w*h/256) continue;
      if(!first) json<<',';
      first=false;
      json<<'['<<k<<','<<j<<']';
      out.write(reinterpret_cast<const char*>(b),w*h*sizeof(Pixel));
    }
    json<<']';
    json<<",\"origin\":["<<origin.x<<','<<origin.y<<','<<origin.z<<"],\"step\":"<<step
        <<",\"dimensions\":["<<nx<<','<<ny<<','<<nz<<"],\"captures\":[";
    for(int k=0;k<int(cameras.size());k++) {
      if(k) json<<',';
      auto& c=cameras[k];json<<'[';
      auto xyz=[&](V a){json<<a.x<<','<<a.y<<','<<a.z<<",0";};
      xyz(c.p);json<<',';xyz(c.lo);json<<',';xyz(c.hi);json<<']';
    }
    json<<']';
  }
};
}

#include "transfer.h"
#include "contacts.h"
#include "gloss.h"

int main(int argc,char** argv) {
  using namespace bake;
  if(argc!=10 && !(argc==11 && std::string(argv[10])=="--measure")) return 1;
  std::string path=std::string(argv[1])+"/";
  Settings cfg{std::stoi(argv[2]),std::stoi(argv[3]),std::stoi(argv[4]),std::stoi(argv[5]),
    std::stoi(argv[6]),std::stoi(argv[7])};
  auto start=Clock::now();
  Scene scene(path+"scene.bin");
  BVH bvh(scene.tri);
  std::cout<<"BVH "<<elapsed(start)<<" s"<<std::endl;
  Integrator it{scene,bvh,cfg};
  Atlas atlas(scene,it);
  if(argc==11) {
    const size_t pixels=size_t(atlas.width)*atlas.height;
    const size_t bytes=pixels*((scene.lights.size()+3)&~size_t(3));
    std::cout<<"Dense shadow working set "<<bytes/1048576.0<<" MiB, "
             <<(bytes<=1024ull*1024*1024 ? "within budget" : "over budget")
             <<". No lighting files changed."<<std::endl;
    return 0;
  }
  double prepare=elapsed(start);
  std::cout<<"Tracing "<<cfg.spp<<" paths/sample at "<<cfg.bounces<<" bounces"<<std::endl;
  atlas.light(std::stoi(argv[9])!=0);
  std::cout<<"Surface tracing and denoising "<<elapsed(start)-prepare<<" s"<<std::endl;
  std::ofstream out(path+"radiance.bin",std::ios::binary);
  std::ofstream json(path+"meta.json");
  out.exceptions(std::ios::failbit|std::ios::badbit);
  json.exceptions(std::ios::failbit|std::ios::badbit);
  json<<"{\"width\":"<<atlas.width<<",\"height\":"<<atlas.height<<",\"texels\":"<<atlas.valid;
  atlas.write(out);
  Probes probes(it,atlas);probes.write(out,json);
  atlas.writeOcclusion(out);
  atlas.writeVisibility(out,json,std::stoi(argv[8])!=0);
  Transfer::write(path,scene,atlas,probes,out,json);
  Transfer::switched(atlas,out,json);
  LeafContacts::write(path,scene,cfg,out);
  Gloss::write(path,probes,cfg,out,json);
  json<<",\"seconds\":"<<elapsed(start)<<"}";
  std::cout<<"Native bake "<<elapsed(start)<<" s"<<std::endl;
}
