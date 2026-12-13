#pragma once
// Direct shadows have very different support from the RGB lightmap. A shelf
// knows about its kitchen fixture, but almost none of the other 39 lights.
// Put a directory in the first rows of the shadow texture itself to stay
// within WebGL's sampler budget. Each record addresses one component of a
// 17 x 17 page. A copy of the adjacent sample on the far two sides preserves
// hardware bilinear filtering down to the final fraction of a texel.
namespace bake {
inline void writePages(std::vector<uint8_t>& mask, int width, int height, int lights,
                       std::ostream& out, std::ostream& json) {
  constexpr int side=1024, inner=16, dim=inner+1, columns=side/dim;
  constexpr int capacity=columns*columns, layer=side*side;
  const int nx=(width+inner-1)/inner, ny=(height+inner-1)/inner, stride=width*height;
  const size_t records=size_t(lights)*nx*ny;
  // The directory is a flat array, possibly spanning several layers.
  size_t page=(records/layer)*capacity+((records%layer+side*dim-1)/(side*dim))*columns;
  size_t slot=page*4, used=0;
  std::vector<uint8_t> storage(((records+layer-1)/layer)*layer*4,0);
  const int components=4;
  for(int k=0;k<lights;k++) {
    const uint8_t* source=mask.data()+(k/4)*4*size_t(stride)+(k%4);
    for(int row=0;row<ny;row++) for(int col=0;col<nx;col++) {
      size_t key=((size_t(k)*ny+row)*nx+col)*4;
      int x=col*inner,y=row*inner;
      int dx=std::min(dim,width-x),dy=std::min(dim,height-y);
      uint8_t lo=255,hi=0;
      for(int j=0;j<dy;j++) {
        const auto* p=source+4*((y+j)*width+x);
        for(int i=0;i<dx;i++){
          lo=std::min(lo,p[4*i]);hi=std::max(hi,p[4*i]);
        }
      }
      if(lo==hi && (!lo || hi==255)){
        storage[key+3]=lo;continue;
      }
      size_t index=slot/components;
      int component=slot%components;
      ++slot; ++used;
      size_t z=index/capacity;
      int px=index%columns,py=(index%capacity)/columns;
      if(z>=256)throw std::runtime_error("Shadow texture exceeds 256 layers");
      if(storage.size()<(z+1)*layer*4) storage.resize((z+1)*layer*4,0);
      storage[key]=px;storage[key+1]=py;storage[key+2]=z;storage[key+3]=component+1;
      for(int j=0;j<dim;j++){
        const auto* p=source+4*((y+std::min(j,dy-1))*width+x);
        auto* to=storage.data()+4*(z*layer+(py*dim+j)*side+px*dim)+component;
        for(int i=0;i<dim;i++)to[4*i]=p[4*std::min(i,dx-1)];
      }
    }
  }
  const size_t layers=storage.size()/(layer*4);
  json<<",\"shadowPages\":["<<side<<","<<layers<<","<<nx<<","<<ny<<","<<used<<"]";
  std::cout<<"Shadow pages "<<used<<" / "<<records<<", "<<storage.size()/1048576<<" MiB vs "<<mask.size()/1048576<<" MiB dense"<<std::endl;
  out.write(reinterpret_cast<const char*>(storage.data()),storage.size());
}
}
