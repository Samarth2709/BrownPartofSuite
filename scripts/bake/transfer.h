#pragma once
// Signed transfers for the open endpoint of each hinge. Render one point per
// changed lightmap texel into an additive atlas during a swing. This avoids a
// second full-resolution lightmap for each of twelve doors.
namespace bake {
struct Transfer {
  struct Change {
    int16_t x,y;
    int16_t delta[10]; // steady RGB, bath RGB, desk RGB, near visibility
  };
  struct Tint { int16_t x,y,delta[3]; };
  struct VolumeChange {
    uint32_t cell;
    Pixel target[6];
    CircuitSplit split[6];
    uint8_t padding[2]{};
  };
  static_assert(sizeof(Change)==24 && sizeof(Tint)==10 && sizeof(VolumeChange)==84);
  // A dark room may depend on a doorway beyond the ordinary 3.4 m
  // support. Extend the endpoint solve only inside its receiver bounds.
  // A short feather keeps both the probes and the surface samples smooth.
  struct Region {
    V center,lo{},hi{};
    bool extend=false;
    float weight(V p) const {
      V d=p-center;
      float q=sat((11.56f-d.x*d.x-d.z*d.z)/6.66f);
      float h=sat((1.87f-std::abs(d.y))/.47f);
      float radial=q*q*(3-2*q)*h*h*(3-2*h);
      if(!extend || radial>=1.f)return radial;
      float edge=sat(1.f-max3(maxv(lo-p,p-hi))/.11f);
      return std::max(radial,edge*edge*(3-2*edge));
    }
  };
  static int16_t pack(float k,float scale=4.f) {
    return int16_t(std::copysign(32767.f*std::sqrt(sat(std::abs(k)/scale))+.5f,k));
  }
  // At most one clamped B sample per bounce. Both nonnegative endpoints
  // and their signed difference fit the same range, even at high depth.
  static float bedBScale(const Atlas& a) {
    return float(std::bit_ceil(unsigned(Integrator::sampleLimit*a.integrator.cfg.bounces)));
  }
  static Tint tint(int i,int width,V rgb,float scale) {
    if(scale>4.f && max3(__builtin_elementwise_abs(rgb))>scale)
      throw std::runtime_error("Bedroom B transfer exceeds its encoding range");
    Tint t;
    t.x=i%width;t.y=i/width;
    for(int j=0;j<3;j++) t.delta[j]=pack(rgb[j],scale);
    return t;
  }
  // The two bytes in the regular atlas carry the luminance shares. Store an
  // additional signed RGB correction only where the light colours diverge.
  // base*(1-f) + (base*f-S) = base-S for the vanity and D. The last
  // stream adds B directly, avoiding cancellation in the dark bedroom.
  static void switched(const Atlas& atlas,std::ostream& out,std::ostream& json) {
    const float scale=bedBScale(atlas);
    json<<",\"bedBScale\":"<<scale<<",\"tints\":[";
    for(int circuit=0;circuit<3;circuit++) {
      std::vector<Tint> colors;
      for(int i=0;i<int(atlas.image.size());i++){
        const auto& e=atlas.image[i];
        if(circuit==2) {
          if(max3(e.bedB)>0.f)colors.push_back(tint(i,atlas.width,e.bedB,scale));
          continue;
        }
        V source=circuit==0?e.wash:e.desk;
        V base=e.base();
        V diff=base*(Energy::share(source,base)/255.f)-source;
        if(max3(__builtin_elementwise_abs(diff))<.00055f)continue;
        colors.push_back(tint(i,atlas.width,diff,4.f));
      }
      out.write(reinterpret_cast<const char*>(colors.data()),colors.size()*sizeof(Tint));
      if(circuit)json<<',';
      json<<colors.size();
    }
    json<<']';
  }
  static void surfaces(Atlas& a,const Integrator& open,const Region& region,
                       std::vector<Change>& result,std::vector<Tint>& bedroom) {
    int threads=open.cfg.threads;
    auto original=std::move(a.image);
    a.image=a.raw;
    auto gather=[&](int i,V p,V n,V ng){
      float k=region.weight(p);
      if(k<=0) return;
      Energy e=open.gather(p,ng,n,i,open.cfg.spp);
      if(k<1) {e=e*k; e+=a.raw[i]*(1-k);}
      a.image[i]=e;
    };
    parallel(a.smoothBegin,threads,[&](int i){
      const auto& sample=a.samples[i];
      if(sample.id>=0)gather(i,sample.p,sample.n,a.scene.tri[sample.id].normal);
    },32);
    parallel(int(a.smooth.size()),threads,[&](int j){
      const auto& v=a.smooth[j];
      gather(a.smoothBegin+j,v.p,v.n,v.n);
    },32);
    a.denoise();
    parallel(int(a.charts.size()),threads,[&](int i){a.dilate(a.charts[i]);},8);
    const float scale=bedBScale(a);
    for(int i=0;i<int(original.size());i++) {
      const auto& b=original[i];const auto& o=a.image[i];
      V d=o.bounce-b.bounce;
      float occ=o.open-b.open;
      V bath=o.wash-b.wash;
      V desk=o.desk-b.desk;
      V bedB=o.bedB-b.bedB;
      V constant=d-bath-desk-bedB;
      if(max3(__builtin_elementwise_abs(bedB))>=.00065f)
        bedroom.push_back(tint(i,a.width,bedB,scale));
      // A signed square root favors very dark utility rooms. Leaving out
      // sub-threshold records keeps stock rooms and untouched floors free.
      if(max3(__builtin_elementwise_abs(constant))<.00065f &&
         max3(__builtin_elementwise_abs(bath))<.00065f &&
         max3(__builtin_elementwise_abs(desk))<.00065f && std::abs(occ)<.002f) continue;
      Change c;
      c.x=i%a.width;c.y=i/a.width;
      for(int j=0;j<3;j++) {
        c.delta[j]=pack(constant[j]);
        c.delta[3+j]=pack(bath[j]);
        c.delta[6+j]=pack(desk[j]);
      }
      c.delta[9]=pack(occ);
      result.push_back(c);
    }
    a.image=std::move(original);
  }
  static void volume(Probes& p,const Integrator& open,const Region& region,std::vector<VolumeChange>& result) {
    const int n=p.count;
    auto original=p.volume, rooms=p.room;
    auto invalid=p.invalid;
    auto splits=p.split;
    parallel(n,open.cfg.threads,[&](int i){
      V pt=p.origin+V{float(i%p.nx),float(i/p.nx%p.ny),float(i/(p.nx*p.ny))}*p.step;
      float w=region.weight(pt);
      if(w<=0)return;
      p.invalid[i]=0;
      p.sample(i,open);
      if(p.invalid[i])return;
      auto blend=[&](Pixel& a,Pixel b){
        auto ch=[w](float c,float d){return uint8_t(.5f+c*w+d*(1-w));};
        a={ch(a.r,b.r),ch(a.g,b.g),ch(a.b,b.b),ch(a.a,b.a)};
      };
      // Keep capture identities stable across a swing.
      p.room[i].r=rooms[i].r;
      blend(p.room[i],rooms[i]);
      for(int a=0;a<6;a++){
        int k=i+n*a;
        // Match the same taper as the full endpoint on both sides of
        // the switch. Weight both RGB shares by switched energy.
        for(int c=0;c<3;c++){
          auto& dst=p.split[k];
          auto& closed=splits[k];
          auto flux=[](uint8_t full,uint8_t fall){return fall*(2*full-fall);};
          float left=(1-w)*flux(reinterpret_cast<const uint8_t*>(&original[k])[c],closed.fall[c]);
          float right=w*flux(reinterpret_cast<const uint8_t*>(&p.volume[k])[c],dst.fall[c]);
          dst.fall[c]=uint8_t(.5f+w*dst.fall[c]+(1-w)*closed.fall[c]);
          if(dst.fall[c] && left+right>0)
            dst.shares(c,(left*closed.bath[c]+right*dst.bath[c])/(left+right),
                         (left*closed.bedB[c]+right*dst.bedB[c])/(left+right));
          else dst.shares(c,0,0);
        }
        blend(p.volume[k],original[k]);
      }
    },8);
    for(int i=0;i<n;i++) {
      if(p.invalid[i])continue;
      VolumeChange v;
      v.cell=i;
      auto differs=[](Pixel a,Pixel b){return std::bit_cast<uint32_t>(a)!=std::bit_cast<uint32_t>(b);};
      bool used=false;
      for(int k=0;k<6;k++) {
        v.target[k]=p.volume[i+n*k];
        v.split[k]=p.split[i+n*k];
        used|=std::memcmp(&v.split[k],&splits[i+n*k],sizeof(CircuitSplit))!=0;
        used|=differs(v.target[k],original[i+n*k]);
      }
      if(used)result.push_back(v);
    }
    p.volume.swap(original);p.room.swap(rooms);p.invalid.swap(invalid);p.split.swap(splits);
  }
  static void write(const std::string& path,Scene& scene,Atlas& a,Probes& p,
                    std::ostream& out,std::ostream& json) {
    std::ifstream stream(path+"doors.bin",std::ios::binary);
    stream.exceptions(std::ios::failbit|std::ios::badbit);
    auto read=[&](float* data,int n){stream.read(reinterpret_cast<char*>(data),4*n);};
    auto orig=std::vector<Triangle>(scene.tri.begin()+scene.statics,scene.tri.end());
    a.visibility.clear();a.visibility.shrink_to_fit();
    json<<",\"transfer\":[";
    float data[9];
    int swing=0;
    for(;;) {
      read(data,1);
      int parts=int(data[0]);
      if(!parts)break;
      read(data,4);
      Region region{vec(data)};
      if(data[3]!=0.f) {
        read(data,6);
        region.lo=vec(data);
        region.hi=vec(data+3);
        region.extend=true;
      }
      std::copy(orig.begin(),orig.end(),scene.tri.begin()+scene.statics);
      for(int k=0;k<parts;k++) {
        read(data,2);
        int start=int(data[0]),count=int(data[1]);
        if(start<scene.statics || start+count>int(scene.tri.size())) throw std::runtime_error("Invalid swing range");
        for(int i=start;i<start+count;i++) {
          read(data,9);
          auto& t=scene.tri[i];
          for(int j=0;j<3;j++)t.p[j]=vec(data+3*j);
          t.normal=unit(cross(t.p[1]-t.p[0],t.p[2]-t.p[0]));
        }
      }
      BVH open(scene.tri);
      Integrator it{scene,open,a.integrator.cfg};
      std::vector<Change> points;
      std::vector<VolumeChange> cells;
      std::vector<Tint> bedroom;
      surfaces(a,it,region,points,bedroom);
      volume(p,it,region,cells);
      out.write(reinterpret_cast<const char*>(points.data()),points.size()*sizeof(Change));
      out.write(reinterpret_cast<const char*>(cells.data()),cells.size()*sizeof(VolumeChange));
      out.write(reinterpret_cast<const char*>(bedroom.data()),bedroom.size()*sizeof(Tint));
      if(swing++) json<<',';
      json<<'['<<points.size()<<','<<cells.size()<<','<<bedroom.size()<<']';
      std::cout<<"Door "<<swing<<" relights "<<points.size()<<" surface, "<<bedroom.size()
               <<" B and "<<cells.size()<<" volume samples"<<std::endl;
    }
    std::copy(orig.begin(),orig.end(),scene.tri.begin()+scene.statics);
    json<<']';
  }
};
}
