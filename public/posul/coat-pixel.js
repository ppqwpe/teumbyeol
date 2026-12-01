// Discrete local sprite frames. Never resamples or displaces the source image.
class PixelCoat {
 constructor(data,w,h){
  this.w=w;this.h=h;this.tufts=[];this.safe=new Uint8Array(w*h);
  this.canvas=document.createElement('canvas');this.canvas.width=w;this.canvas.height=h;this.ctx=this.canvas.getContext('2d');
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){const k=(y*w+x)*4;this.safe[y*w+x]=data[k+3]>220&&data[k]>100&&!(x<w*.59&&y>h*.61)&&y<h*.88?1:0;}
  for(let y=5;y<h-5;y+=8)for(let x=5+(Math.floor(y/6)%2)*3;x<w-5;x+=9){if(!this.safe[y*w+x])continue;const k=(y*w+x)*4;this.tufts.push({x,y,age:10,raised:0,comb:0,dir:0,pressed:false,frame:0,r:data[k],g:data[k+1],b:data[k+2]});}
  this.frames={
   1:[[0,0,0],[1,0,0],[2,0,0],[0,-1,1],[1,-1,1]],
   2:[[0,0,0],[1,0,0],[2,0,0],[3,0,0],[2,-1,0],[1,-1,1],[2,-2,1],[3,-2,1]],
   3:[[0,0,0],[1,0,0],[0,-1,1],[0,-2,1],[1,-2,1],[1,-3,1]],
   4:[[-1,0,0],[0,0,0],[1,0,0],[2,0,0],[0,-1,1],[1,-1,1]]};
 }
 comb(x,y,dx,dy){const len=Math.hypot(dx,dy);if(len<.04)return;const dir=(Math.round(Math.atan2(dy,dx)/(Math.PI/4))+8)%8;
  for(const t of this.tufts){const a=Math.max(0,Math.min(1,((t.x-(x-dx))*dx+(t.y-(y-dy))*dy)/(len*len))),px=x-dx+dx*a,py=y-dy+dy*a;if((t.x-px)**2+(t.y-py)**2<144){const weight=Math.exp(-((t.x-px)**2+(t.y-py)**2)/95),grain=dx/len,amount=1-Math.exp(-len*.35*weight);t.raised+=(Math.max(0,-grain)-t.raised)*amount;t.comb=Math.min(1,t.comb+amount);t.dir=dir;t.age=0;t.pressed=false;}}
 }
 press(x,y){for(const t of this.tufts)if((t.x-x)**2+(t.y-y)**2<45){t.age=0;t.pressed=true;}}
 reset(){for(const t of this.tufts){t.age=10;t.raised=0;t.comb=0;t.pressed=false;}}
 surface(source,dt){
  this.ctx.clearRect(0,0,this.w,this.h);this.ctx.drawImage(source,0,0);
  for(const t of this.tufts){t.age+=dt;t.raised*=Math.exp(-dt/1.5);t.comb*=Math.exp(-dt/.85);t.frame=t.age>3?0:t.pressed&&t.age<.12?4:t.raised>.28?3:t.comb>.15?2:t.age<2?1:0;if(!t.frame)continue;
   for(const [a,b,light] of this.frames[t.frame]){let u=a,v=b;const q=Math.floor(t.dir/2);if(t.dir%2){u=a-b;v=a+b;u=Math.round(u*.7);v=Math.round(v*.7);}for(let k=0;k<q;k++){const old=u;u=-v;v=old;}const x=t.x+u,y=t.y+v;if(x<0||y<0||x>=this.w||y>=this.h||!this.safe[y*this.w+x])continue;const shade=light?10:-14;this.ctx.fillStyle=`rgb(${t.r+shade},${t.g+shade},${t.b+shade})`;this.ctx.fillRect(x,y,1,1);}
  }return this.canvas;
 }
 draw(){}
 state(){return {mode:'directional-pixel-coat',raised:this.tufts.filter(t=>t.raised>.28).length,tufts:this.tufts.length,active:this.tufts.filter(t=>t.frame>0).length,frames:[...new Set(this.tufts.map(t=>t.frame))],directions:[...new Set(this.tufts.filter(t=>t.frame).map(t=>t.dir))]};}
}
window.PixelCoat=PixelCoat;
