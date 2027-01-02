// Orthographic ellipsoid renderer. World axes X right, Y up, Z towards the lens.
#include <algorithm>
#include <cmath>
#include <vector>
using namespace std;
float sat(float a){return max(0.f,min(1.f,a));}
extern "C" void render(int W,int H, int count, const float *spec,unsigned char *im){
 const float S=W/6.f;
 vector<float> depth(W*H,-100.f);
 for(int i=0;i<count;i++){
  const float *p=spec+i*12;float cx=W*.5f+p[0]*S,cy=H*.5f-p[1]*S,cz=p[2]*S;
  float a=p[3]*S,b=p[4]*S,c=p[5]*S,theta=p[6],co=cos(theta),si=sin(theta);
  float bw=hypot(a*co,b*si),bh=hypot(b*co,a*si);
  int left=max(0,int(cx-bw)),right=min(W,int(cx+bw)+1),top=max(0,int(cy-bh)),bottom=min(H,int(cy+bh)+1);
  for(int y=top;y<bottom;y++)for(int x=left;x<right;x++){
   int k=y*W+x;
   float dx=x+.5f-cx,dy=cy-y-.5f;
   float u=(dx*co+dy*si)/a,v=(dy*co-dx*si)/b;
   float w=1-u*u-v*v;if(w<=0)continue;w=sqrt(w);
   float z=cz+c*w;if(z<depth[k])continue;depth[k]=z;
   float nx=co*u/a-si*v/b,ny=si*u/a+co*v/b,nz=w/c;
   float rr=1.f/sqrt(nx*nx+ny*ny+nz*nz);nx*=rr;ny*=rr;nz*=rr;
   float d=nx*(-.47f)+ny*.68f+nz*.56f;
   float h=sat(-.258f*nx+.38f*ny+.888f*nz);
   float edge=(1-nz)*(1-nz),rim=sat(.9f*nx+.46f*ny)*edge;
   float lit=.64f+.4f*sat(d*.8f+.26f)+.055f*ny;
   float gloss=pow(h,p[10]>0?54:18)*(p[10]>0?75:12);
   float grain=(((unsigned(x)*17943u^unsigned(y)*234213u)*23459891u>>24)-127.f)*.015f;
   for(int j=0;j<3;j++){
    float color=p[7+j]*lit+(j==2?37:10)*(1-sat(d))+(j==0?55:82)*rim+gloss+grain;
    im[3*k+j]=clamp(color*(1-p[11])+p[7+j]*p[11],0.f,255.f);
   }
  }
 }
 // Depth-aware contact shadows, sampled on the visible surface.
 const float xx[]={-1,.72,.34,-.8,.1,.99,-.55,.5}, yy[]={0,.694,-.94,.6,1,-.12,-.83,.866};
 for(int y=0;y<H;y++)for(int x=0;x<W;x++){
   int k=y*W+x;float z=depth[k];if(z<-90)continue;
   float oc=0;
   for(int j=0;j<8;j++){
    float r=S*(j%2?.053f:.143f);
    int X=x+int(xx[j]*r),Y=y+int(yy[j]*r);
    if(X<0||X>=W||Y<0||Y>=H)continue;
    float dz=depth[Y*W+X]-z;
    if(dz>r*.35f)oc+=sat((dz/r-.35f)*.8f)*sat(1-dz/(S*1.35f));
   }
   for(int j=0;j<3;j++)im[k*3+j]*=(1-.032f*oc);
 }
}
