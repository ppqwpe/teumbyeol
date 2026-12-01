// Whole-cell articulated poses. The face occupies one rigid column band.
// No scaling, fractional sampling, detached overlays or moving facial features.
class PixelGesture {
 constructor(w,h,data){this.w=w;this.h=h;this.pad=8;this.canvas=document.createElement('canvas');this.canvas.width=w;this.canvas.height=h+16;this.ctx=this.canvas.getContext('2d');this.shifts=new Int8Array(w);this.lift=0;this.tail=0;this.time=0;this.nuzzle=0;this.side=0;this.main=new Uint8Array(w*h);if(data){let seen=new Uint8Array(w*h),groups=[];for(let n=0;n<w*h;n++){if(seen[n]||data[n*4+3]<=90)continue;let todo=[n],group=[];seen[n]=1;while(todo.length){let n=todo.pop();group.push(n);for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){let x=n%w+dx,y=Math.floor(n/w)+dy,j=y*w+x;if(x<0||y<0||x>=w||y>=h||seen[j]||data[j*4+3]<=90)continue;seen[j]=1;todo.push(j)}}groups.push(group)}groups.sort((a,b)=>b.length-a.length);for(let n of groups[0]||[])this.main[n]=1;}}
 tick(dt,pose,contact){this.time+=dt;const pet=pose.mode==='pet',press=pose.mode==='press';const strength=pose.affection||0;
  const headContact=contact<.59;
  const goal=press?-1.5:pet?(headContact?3.5:1.5)+strength*Math.max(0,Math.sin(this.time*5))*1.5:0;
  this.lift+=(goal-this.lift)*(1-Math.exp(-dt*(pet?12:5)));
  this.tail+=((pet?Math.sin(this.time*4)*3:0)-this.tail)*(1-Math.exp(-dt*9));
  this.side+=((pet?(headContact?-1:1)*strength*2:0)-this.side)*(1-Math.exp(-dt*7));
  this.nuzzle=Math.round(this.side);
  for(let x=0;x<this.w;x++){const headWeight=x<73?1:Math.max(0,1-(x-73)/24);const tailWeight=Math.max(0,(x-105)/22);const arch=pet&&!headContact?Math.sin(Math.max(0,Math.min(1,(x-72)/40))*Math.PI)*2:0;this.shifts[x]=Math.round(-this.lift*headWeight+this.tail*tailWeight-arch);}
 }
 shift(x,y){return this.main[y*this.w+x]?this.shifts[x]:this.shifts[0];}
 surface(source){const input=source.getContext("2d").getImageData(0,0,this.w,this.h).data,out=this.ctx.createImageData(this.w,this.h+16);for(let y=0;y<this.h;y++)for(let x=0;x<this.w;x++){const k=(y*this.w+x)*4;if(!input[k+3])continue;const n=((y+this.pad+this.shift(x,y))*this.w+x)*4;out.data.set(input.subarray(k,k+4),n);}this.ctx.putImageData(out,0,0);return this.canvas;}
 sourcePoint(x,y){const ix=Math.floor(x-this.nuzzle);return{x:ix,y:Math.floor(y-(this.shifts[ix]||0))};}
 state(){return{headLift:this.lift,tail:this.tail,nuzzle:this.nuzzle,shifts:Array.from(this.shifts),faceRigid:this.shifts.slice(0,73).every(n=>n===this.shifts[0])};}
}
window.PixelGesture=PixelGesture;
