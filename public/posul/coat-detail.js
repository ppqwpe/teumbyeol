// Stable roots and directional memory in the original sprite's material space.
class PixelCoat {
 constructor(data,w,h){
  this.w=w;this.h=h;this.data=data;this.tufts=[];this.strokeSpeed=0;
  this.canvas=document.createElement('canvas');this.canvas.width=w;this.canvas.height=h;
  this.ctx=this.canvas.getContext('2d',{willReadFrequently:true});this.out=this.ctx.createImageData(w,h);
  this.fx=new Float32Array(w*h);this.fy=new Float32Array(w*h);this.fa=new Float32Array(w*h);this.safe=new Uint8Array(w*h);
  const solid=(x,y)=>x>=0&&y>=0&&x<w&&y<h&&data[(y*w+x)*4+3]>220;
  for(let y=0;y<h;y++)for(let x=0;x<w;x++)this.safe[y*w+x]=!(x<w*.59&&y>h*.61)&&y<h*.88&&solid(x,y)&&data[(y*w+x)*4]>100?1:0;
  for(let y=2;y<h-2;y+=4)for(let x=2+Math.floor(y/4)%2;x<w-2;x+=4){if(!this.safe[y*w+x])continue;const i=(y*w+x)*4;const ry=y+((x*13+y*7)%3)-1;if(!this.safe[ry*w+x])continue;this.tufts.push({x,y:ry,dx:0,dy:0,vx:0,vy:0,mx:0,my:0,a:0,age:99,edge:!solid(x,y-2)&&solid(x,y+2),r:data[i],g:data[i+1],b:data[i+2]});}
 }
 comb(x,y,dx,dy){const length=Math.hypot(dx,dy);if(length<.02)return;this.strokeSpeed=Math.min(1,length/6);const steps=Math.max(1,Math.min(30,Math.ceil(length/2)));
  for(let k=1;k<=steps;k++){const px=x-dx+dx*k/steps,py=y-dy+dy*k/steps;for(const t of this.tufts){const d=(px-t.x)**2+(py-t.y)**2;if(d>130)continue;const f=Math.exp(-d/48)*Math.min(.7,length/steps*.35+.06);t.mx+=(dx/length*4.2-t.mx)*f;t.my+=(dy/length*3.5-t.my)*f;t.a=Math.min(1,t.a+f*.8);t.age=0;}}
 }
 press(x,y,dt){for(const t of this.tufts){const d=(x-t.x)**2+(y-t.y)**2;if(d>160)continue;const f=Math.exp(-d/60)*dt*5;t.mx+=(0-t.mx)*f;t.my+=(2-t.my)*f;t.a=Math.min(1,t.a+f);t.age=0;}}
 reset(){for(const t of this.tufts){t.mx=t.my=0;t.age=99;}}
 surface(source,dt){this.strokeSpeed*=Math.exp(-dt*4);this.fx.fill(0);this.fy.fill(0);this.fa.fill(0);
  for(const t of this.tufts){t.age+=dt;if(t.age>1.6){t.mx*=Math.exp(-dt*.55);t.my*=Math.exp(-dt*.55);t.a*=Math.exp(-dt*.65);}for(let j=0;j<3;j++){const d=dt/3;t.vx+=((t.mx-t.dx)*85-t.vx*14)*d;t.vy+=((t.my-t.dy)*85-t.vy*14)*d;t.dx+=t.vx*d;t.dy+=t.vy*d;}const len=Math.hypot(t.dx,t.dy);if(len>4.5){t.dx*=4.5/len;t.dy*=4.5/len;}if(t.a<.015)continue;
   for(let yy=Math.max(0,t.y-3);yy<=Math.min(this.h-1,t.y+3);yy++)for(let xx=Math.max(0,t.x-3);xx<=Math.min(this.w-1,t.x+3);xx++){const n=yy*this.w+xx;if(!this.safe[n])continue;const f=Math.exp(-((xx-t.x)**2+(yy-t.y)**2)/7)*.42;this.fx[n]+=t.dx*f;this.fy[n]+=t.dy*f;this.fa[n]+=t.a*f;}}
  const input=source.getContext('2d').getImageData(0,0,this.w,this.h).data,out=this.out.data;
  for(let n=0;n<this.w*this.h;n++){const k=n*4,x=n%this.w,y=Math.floor(n/this.w);let sample=n;if(this.safe[n]){const sx=Math.max(0,Math.min(this.w-1,Math.round(x-this.fx[n]*.65))),sy=Math.max(0,Math.min(this.h-1,Math.round(y-this.fy[n]*.65))),sn=sy*this.w+sx;if(this.safe[sn])sample=sn;}const j=sample*4,a=Math.min(1,this.fa[n]),part=(-this.fx[n]*1.4+this.fy[n]*.6)*a;for(let c=0;c<3;c++)out[k+c]=input[j+c]+part;out[k+3]=input[k+3];}
  this.ctx.putImageData(this.out,0,0);
  for(const t of this.tufts){if(t.a<.12)continue;const ex=Math.round(t.dx),ey=Math.round(t.dy),len=Math.max(1,Math.abs(ex),Math.abs(ey));for(let j=0;j<=len;j++){const x=t.x+Math.round(ex*j/len),y=t.y+Math.round(ey*j/len);if(x<0||y<0||x>=this.w||y>=this.h||!this.safe[y*this.w+x])continue;const d=(j===0?-8:18)*t.a;this.ctx.fillStyle=`rgb(${t.r+d},${t.g+d},${t.b+d})`;this.ctx.fillRect(x,y,1,1);}}
  return this.canvas;
 }
 draw(ctx,dt,cx,cy,offsets){for(const t of this.tufts){if(!t.edge||t.a<.15)continue;const x=t.x+Math.round(t.dx*.6),y=t.y+Math.round(Math.min(0,t.dy)*.6);ctx.fillStyle=`rgb(${t.r},${t.g},${t.b})`;ctx.fillRect(cx+x*2,cy+y*2+(offsets[t.x]||0),4,4);}}
 state(){return {tufts:this.tufts.length,active:this.tufts.filter(t=>t.a>.15).length,maxBend:Math.max(0,...this.tufts.map(t=>Math.hypot(t.dx,t.dy))),memory:Math.max(0,...this.tufts.map(t=>Math.hypot(t.mx,t.my))),strokeSpeed:this.strokeSpeed};}
}
window.PixelCoat=PixelCoat;
