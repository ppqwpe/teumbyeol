// Connected pixel skin. Rest-shape recovery and bounded distance constraints inspired
// by Müller et al., Position Based Dynamics (2006); not a full XPBD implementation.
class PixelSoftBody {
 constructor(){this.n=25;this.step=8;this.nodes=[];this.edges=[];this.tris=[];this.hands=new Map();this.out=document.createElement('canvas');this.out.width=this.out.height=192;this.g=this.out.getContext('2d');this.img=this.g.createImageData(192,192);this.lastAlpha=null;this.reset();for(let y=0;y<25;y++)for(let x=0;x<25;x++){let i=y*25+x;if(x<24)this.edges.push([i,i+1,8]);if(y<24)this.edges.push([i,i+25,8]);if(x<24&&y<24){this.edges.push([i,i+26,Math.SQRT2*8],[i+1,i+25,Math.SQRT2*8]);this.tris.push([i,i+1,i+25],[i+1,i+26,i+25])}}}
 reset(){this.hands?.clear();this.nodes=[];for(let y=0;y<25;y++)for(let x=0;x<25;x++)this.nodes.push({rx:x*8,ry:y*8,x:x*8,y:y*8,px:x*8,py:y*8});this.maxDisplacement=0;this.minArea=64;}
 hit(x,y){let X=Math.round(x),Y=Math.round(y);return X>=0&&Y>=0&&X<192&&Y<192&&this.lastAlpha&&this.lastAlpha[(Y*192+X)*4+3]>32}
 begin(id,x,y){let best=this.nodes.reduce((a,p)=>Math.hypot(p.x-x,p.y-y)<Math.hypot(a.x-x,a.y-y)?p:a,this.nodes[0]);this.hands.set(id,{sx:x,sy:y,x,y,ax:best.rx,ay:best.ry});}
 move(id,x,y){let h=this.hands.get(id);if(h){h.x=x;h.y=y}}
 end(id){this.hands.delete(id)}
 poke(x=96,y=96){for(let p of this.nodes){let w=Math.exp(-((p.rx-x)**2+(p.ry-y)**2)/650);p.py-=1.8*w}}
 update(dt,compression=0,face=true){let steps=Math.max(1,Math.ceil(dt/(1/120))),h=dt/steps;for(let sub=0;sub<steps;sub++){
  for(let p of this.nodes){let ox=p.x,oy=p.y,vx=(p.x-p.px)*Math.exp(-8*h),vy=(p.y-p.py)*Math.exp(-8*h);let gx=p.rx,gy=p.ry,sw=0,fx=0,fy=0;
   for(let hand of this.hands.values()){let dx=hand.x-hand.sx,dy=hand.y-hand.sy,len=Math.hypot(dx,dy),f=len?20*Math.tanh(len/20)/len:0;let w=Math.exp(-((p.rx-hand.ax)**2+(p.ry-hand.ay)**2)/700);fx+=dx*f*w;fy+=dy*f*w;sw+=w}let norm=Math.max(1,sw);gx+=fx/norm;gy+=fy/norm;
   let body=Math.exp(-((p.rx-96)**2+(p.ry-96)**2)/2500);gx+=(p.rx-96)*compression*.8*body;gy-=(p.ry-96)*compression*body;
   let k=this.hands.size?170:105;p.x+=vx+(gx-p.x)*k*h*h;p.y+=vy+(gy-p.y)*k*h*h;p.px=ox;p.py=oy;
  }
  // Neighbour constraints keep one continuous skin, including diagonal/shear limits.
  for(let it=0;it<5;it++){for(let [ai,bi,L]of this.edges){let a=this.nodes[ai],b=this.nodes[bi],x=b.x-a.x,y=b.y-a.y,d=Math.hypot(x,y)||.001,target=Math.max(L*.72,Math.min(L*1.32,d)),f=(d-target)/d*.48;a.x+=x*f;a.y+=y*f;b.x-=x*f;b.y-=y*f}
   if(face){let ns=this.nodes.filter(p=>Math.abs(p.rx-96)<25&&p.ry>=92&&p.ry<=116);let mx=ns.reduce((a,p)=>a+p.x-p.rx,0)/ns.length,my=ns.reduce((a,p)=>a+p.y-p.ry,0)/ns.length;for(let p of ns){p.x+=(p.rx+mx-p.x)*.36;p.y+=(p.ry+my-p.y)*.36}}
  }
  this.minArea=64;for(let [a,b,c]of this.tris){let A=this.nodes[a],B=this.nodes[b],C=this.nodes[c],area=(B.x-A.x)*(C.y-A.y)-(B.y-A.y)*(C.x-A.x);this.minArea=Math.min(this.minArea,area)}
  // A global contraction is a last resort against inversion, never a clipped body.
  if(this.minArea<16)for(let p of this.nodes){p.x=p.rx+(p.x-p.rx)*.8;p.y=p.ry+(p.y-p.ry)*.8}
  this.maxDisplacement=0;for(let p of this.nodes){let dx=p.x-p.rx,dy=p.y-p.ry,d=Math.hypot(dx,dy);if(d>23){p.x=p.rx+dx*23/d;p.y=p.ry+dy*23/d}if(p.rx===0||p.ry===0||p.rx===192||p.ry===192)p.x=p.rx,p.y=p.ry;this.maxDisplacement=Math.max(this.maxDisplacement,Math.hypot(p.x-p.rx,p.y-p.ry))}
 }}
 render(source){let src=source.getImageData(0,0,192,192).data,dst=this.img.data;dst.fill(0);for(let [ai,bi,ci]of this.tris){let a=this.nodes[ai],b=this.nodes[bi],c=this.nodes[ci],den=(b.y-c.y)*(a.x-c.x)+(c.x-b.x)*(a.y-c.y);if(den<=.01)continue;let x0=Math.max(0,Math.floor(Math.min(a.x,b.x,c.x))),x1=Math.min(191,Math.ceil(Math.max(a.x,b.x,c.x))),y0=Math.max(0,Math.floor(Math.min(a.y,b.y,c.y))),y1=Math.min(191,Math.ceil(Math.max(a.y,b.y,c.y)));for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){let X=x+.5,Y=y+.5,u=((b.y-c.y)*(X-c.x)+(c.x-b.x)*(Y-c.y))/den,v=((c.y-a.y)*(X-c.x)+(a.x-c.x)*(Y-c.y))/den,w=1-u-v;if(u<-.0001||v<-.0001||w<-.0001)continue;let sx=Math.max(0,Math.min(191,Math.floor(u*a.rx+v*b.rx+w*c.rx))),sy=Math.max(0,Math.min(191,Math.floor(u*a.ry+v*b.ry+w*c.ry))),q=(sy*192+sx)*4,k=(y*192+x)*4;dst[k]=src[q];dst[k+1]=src[q+1];dst[k+2]=src[q+2];dst[k+3]=src[q+3]}}
  this.g.putImageData(this.img,0,0);this.lastAlpha=dst;return this.out;
 }
}

