// Connected inverse-pixel articulation; no forward splats or separate eye layers.
class PixelParts {
 constructor(w,h){Object.assign(this,{w,h,pad:20,padX:20,time:0,lift:0,tail:0,tuft:0,nuzzle:0,press:0,pose:'rest',poseAmount:0,poseTime:0,grab:null,drag:[0,0],target:[0,0],velocity:[0,0]});this.canvas=document.createElement('canvas');this.canvas.width=w+40;this.canvas.height=h+40;this.ctx=this.canvas.getContext('2d');this.out=this.ctx.createImageData(w+40,h+40);}
 smooth(a,b,v){v=Math.max(0,Math.min(1,(v-a)/(b-a)));return v*v*(3-2*v);}
 setPose(name){this.pose=name;this.poseTime=0;}
 start(x,y){this.grab={x,y,part:x>98?'tail':y<35&&x<70?'tuft':'body'};this.target=[0,0];}
 move(dx,dy){if(!this.grab)return;let limit=this.grab.part==='body'?5:11,l=Math.hypot(dx,dy),s=l?limit*Math.tanh(l/limit)/l:0;this.target=[dx*s,dy*s];}
 release(){if(this.grab){this.releasedPart=this.grab.part;this.releasedGrab=this.grab;}this.grab=null;this.target=[0,0];}
 stroke(dx,dy,x,y){let part=this.grab?.part||(x>98?'tail':y<38&&x<70?'tuft':'body');this.lastStroke=this.time;this.active=part;if(part==='tail')this.tailGoal=Math.max(-.48,Math.min(.48,(this.tailGoal||0)+dx*.035-dy*.012));if(part==='tuft')this.tuftGoal=Math.max(-.46,Math.min(.46,(this.tuftGoal||0)+dx*.04+dy*.014));}
 tick(dt){this.time+=dt;if(this.time-(this.lastStroke||0)>.18){this.tailGoal=(this.tailGoal||0)*Math.exp(-dt*3);this.tuftGoal=(this.tuftGoal||0)*Math.exp(-dt*2.3);}let n=Math.max(1,Math.ceil(dt*120));for(let i=0;i<n;i++){let h=dt/n;this.tailV=(this.tailV||0)+((this.tailGoal||0)-this.tail)*90*h-(this.tailV||0)*12*h;this.tuftV=(this.tuftV||0)+((this.tuftGoal||0)-this.tuft)*120*h-(this.tuftV||0)*15*h;this.tail+=this.tailV*h;this.tuft+=this.tuftV*h;}this.lift=0;this.press=0;this.pose='rest';this.drag=[0,0];}
 displacement(x,y){const s=(a,b,v)=>this.smooth(a,b,v);let dx=0,dy=-this.lift*(1-s(69,96,x)),part=this.grab?.part||this.releasedPart;
 let tail=s(94,112,x)*(1-s(55,70,y)),angle=this.tail,xx=x-101,yy=y-65;dx+=tail*(xx*(Math.cos(angle)-1)-yy*Math.sin(angle));dy+=tail*(xx*Math.sin(angle)+yy*(Math.cos(angle)-1))+(part==='tail'?tail*this.drag[1]*.4:0);
 let tuft=s(13,25,x)*(1-s(57,70,x))*(1-s(25,42,y)),ta=this.tuft;xx=x-44;yy=y-39;dx+=tuft*(xx*(Math.cos(ta)-1)-yy*Math.sin(ta));dy+=tuft*(xx*Math.sin(ta)+yy*(Math.cos(ta)-1))+(part==='tuft'?tuft*this.drag[1]*.4:0);
 return [dx,dy];}
 inverse(x,y){let a=x,b=y;for(let i=0;i<6;i++){let d=this.displacement(a,b);a=x-d[0];b=y-d[1];}return{x:Math.floor(a),y:Math.floor(b)};}
 sourcePoint(x,y){return this.inverse(x,y);}
 surface(source){let data=source.getContext('2d').getImageData(0,0,this.w,this.h).data,out=this.out.data,W=this.canvas.width;out.fill(0);for(let y=0;y<this.canvas.height;y++)for(let x=0;x<W;x++){let q=this.inverse(x-this.padX+.5,y-this.pad+.5);if(q.x<0||q.y<0||q.x>=this.w||q.y>=this.h)continue;let a=(q.y*this.w+q.x)*4,b=(y*W+x)*4;if(!data[a+3])continue;out[b]=data[a];out[b+1]=data[a+1];out[b+2]=data[a+2];out[b+3]=data[a+3];}// Preserve each original neighbour edge after quantization, including thin antennae.
 const points=new Int16Array(this.w*this.h*2);for(let y=0;y<this.h;y++)for(let x=0;x<this.w;x++){let d=this.displacement(x+.5,y+.5),n=(y*this.w+x)*2;points[n]=Math.floor(x+.5+d[0])+this.padX;points[n+1]=Math.floor(y+.5+d[1])+this.pad;}
 for(let y=0;y<this.h;y++)for(let x=0;x<this.w;x++){let n=y*this.w+x,k=n*4;if(data[k+3]<=90)continue;for(let [ox,oy]of [[1,0],[0,1],[1,1],[-1,1]]){let xx=x+ox,yy=y+oy;if(xx<0||xx>=this.w||yy>=this.h)continue;let j=yy*this.w+xx;if(data[j*4+3]<=90)continue;let ax=points[n*2],ay=points[n*2+1],bx=points[j*2],by=points[j*2+1],steps=Math.max(Math.abs(bx-ax),Math.abs(by-ay),1);for(let t=0;t<=steps;t++){let px=Math.round(ax+(bx-ax)*t/steps),py=Math.round(ay+(by-ay)*t/steps);if(px<0||py<0||px>=W||py>=this.canvas.height)continue;let z=(py*W+px)*4;if(out[z+3]>90)continue;out[z]=data[k];out[z+1]=data[k+1];out[z+2]=data[k+2];out[z+3]=data[k+3];}}}
 this.ctx.putImageData(this.out,0,0);return this.canvas;}
 state(){return{pose:this.pose,headLift:this.lift,tailAngle:this.tail,forelockAngle:this.tuft,grab:this.grab?.part||null,drag:this.drag.slice(),sampling:'inverse-whole-pixel'};}
}
window.PixelParts=PixelParts;
