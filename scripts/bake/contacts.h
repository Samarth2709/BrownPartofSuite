#pragma once
#include "integrator.h"

namespace bake {
// A rigid leaf needs much finer contact detail than the room probe spacing.
// One R8 layer holds the ambient visibility of the handle, sign, paper, etc.
// The next holds nine images of the fixed walls and frame in a 3x3 grid.
// The samples are stored in hinge space so opposite swings share the shader.
struct LeafContacts {
  static void write(const std::string& path,const Scene& scene,const Settings& cfg,std::ostream& out) {
    std::ifstream stream(path+"contacts.bin",std::ios::binary);
    stream.exceptions(std::ios::failbit|std::ios::badbit);
    float a[12];
    auto read=[&](int count){stream.read(reinterpret_cast<char*>(a),count*4);};
    read(11);
    int leaves=int(a[0]),width=int(a[1]),height=width*9/4;
    if(!leaves)return;
    if(width<12||width%12)throw std::runtime_error("Invalid door contact resolution");
    float poses[9];
    std::copy(a+2,a+11,poses);
    const int samples=std::clamp(cfg.spp/2,24,128);
    BVH room(scene.tri,scene.statics);
    std::vector<uint8_t> face(2*width*height);
    std::vector<float> coverage(face.size());
    for(int leaf=0;leaf<leaves;leaf++){
      read(12);
      const V pivot=vec(a);
      const float base=a[3],initial=a[4],sweep=a[5],cx=a[6],cz=a[7],w=a[8],h=a[9],half=a[10];
      const int parts=int(a[11]);
      std::vector<Triangle> local;
      for(int i=0;i<parts;i++){
        read(2);
        const int start=int(a[0]),count=int(a[1]);
        if(start<scene.statics||count<=0||start+count>int(scene.tri.size()))throw std::runtime_error("Invalid door contact range");
        local.insert(local.end(),scene.tri.begin()+start,scene.tri.begin()+start+count);
      }
      const BVH fixtures(local);
      for(int side:{-1,1}){
        parallel(2*height,cfg.threads,[&](int row){
          const bool roomPass=row>=height;
          const int sx=roomPass?width/3:width,sy=roomPass?height/3:height;
          const int line=row%height;
          float y=h*(float(line%sy)+.5f)/sy;
          const auto& bvh=roomPass?room:fixtures;
          const float reach=roomPass?.432f:.175f;
          for(int col=0;col<width;col+=sx){
            int tile=col/sx+3*(line/sy);
            float yaw=base+(roomPass?(poses[tile]-initial)*sweep:0.f);
            const V u={std::cos(yaw),0,-std::sin(yaw)},v={-u.z,0,u.x},n=float(side)*v;
            const V origin=pivot+V{0,y,0}+(cz+side*(half+.00013f))*v;
            const Basis basis(n);
            for(int k=0;k<sx;k++){
              const V p=origin+u*(cx+w*((float(k)+.5f)/sx-.5f));
              // Repeat the low-discrepancy pattern across the angle samples
              // to avoid swimming grain on a slowly opening door.
              RNG rng(uint32_t((line%sy)*sx+k+leaf*284221));
              Sequence sequence(rng,samples);
              float sum=0;
              for(int j=0;j<samples;j++){
                V ray=basis.cosine(n,sequence.u(j),sequence.v(j));
                Hit hit=bvh.trace(p,ray,reach);
                // A surface right against the panel masks the entire ray.
                // Fade into the room's directional probe at a distance.
                if(hit.id>=0)sum+=sqr(1-sqr(hit.distance/reach));
              }
              coverage[row*width+col+k]=1-sum/samples;
            }
          }
        },2);
        // Keep the clamp inside each tile. Filtering across poses would
        // imprint one jamb on the opposite edge when the panel opens.
        parallel(2*height,cfg.threads,[&](int row){
          int sx=row>=height?width/3:width,sy=row>=height?height/3:height;
          const int y0=(row/sy)*sy;
          for(int col=0;col<width;col++){
            const int x0=(col/sx)*sx,index=row*width+col;
            const float center=coverage[index];
            float sum=0,total=0;
            for(int y=std::max(y0,row-1);y<=std::min(y0+sy-1,row+1);y++)
              for(int x=std::max(x0,col-1);x<=std::min(x0+sx-1,col+1);x++){
                float a=coverage[y*width+x];
                float weight=((x==col?2:1)*(y==row?2:1))/(1+40*sqr(a-center));
                sum+=a*weight;total+=weight;
              }
            face[index]=uint8_t(sat(sum/total)*255+.5f);
          }
        },4);
        out.write(reinterpret_cast<const char*>(face.data()),face.size());
      }
    }
    std::cout<<leaves<<" pairs of moving contact maps, "<<samples<<" rays/texel"<<std::endl;
  }
};
}
