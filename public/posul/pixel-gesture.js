// Connected inverse-pixel articulation; no forward splats or separate eye layers.
class PixelGesture {
 constructor(w,h){Object.assign(this,{w,h,pad:20,padX:20,time:0,lift:0,tail:0,tuft:0,nuzzle:0,press:0,pose:'rest',poseAmount:0,poseTime:0,grab:null,drag:[0,0],target:[0,0],velocity:[0,0]});this.canvas=document.createElement('canvas');this.canvas.width=w+40;this.canvas.height=h+40;this.ctx=this.canvas.getContext('2d');this.out=this.ctx.createImageData(w+40,h+40);}
 smooth(a,b,v){v=Math.max(0,Math.min(1,(v-a)/(b-a)));return v*v*(3-2*v);}
 setPose(name){this.pose=name;this.poseTime=0;}
 start(x,y){this.grab={x,y,part:x>98?'tail':y<35&&x<70?'tuft':'body'};this.target=[0,0];}
 move(dx,dy){if(!this.grab)return;let limit=this.grab.part==='body'?5:11,l=Math.hypot(dx,dy),s=l?limit*Math.tanh(l/limit)/l:0;this.target=[dx*s,dy*s];}
 release(){if(this.grab){this.releasedPart=this.grab.part;this.releasedGrab=this.grab;}this.grab=null;this.target=[0,0];}
 tick(dt,p,contact){this.time+=dt;this.poseTime+=dt;if(this.pose==='stretch'&&this.poseTime>3.8)this.pose='rest';let pet=p.mode==='pet',goal=pet?(contact<.59?2.5:1.2):0;this.lift+=(goal-this.lift)*(1-Math.exp(-dt*8));this.press+=((p.pressure||0)-this.press)*(1-Math.exp(-dt*9));this.tail+=((pet?Math.sin(this.time*4)*.20:Math.sin(this.time*.8)*.02)-this.tail)*(1-Math.exp(-dt*7));this.tuft+=((pet?Math.sin(this.time*5)*.12:0)-this.tuft)*(1-Math.exp(-dt*8));this.poseAmount+=((this.pose==='rest'?0:1)-this.poseAmount)*(1-Math.exp(-dt*5));let count=Math.max(1,Math.ceil(dt*120)),d=dt/count;for(let k=0;k<count;k++)for(let j=0;j<2;j++){this.velocity[j]+=((this.target[j]-this.drag[j])*(this.grab?180:100)-this.velocity[j]*(this.grab?24:11))*d;this.drag[j]+=this.velocity[j]*d;}}
 displacement(x,y){const s=(a,b,v)=>this.smooth(a,b,v);let dx=0,dy=-this.lift*(1-s(69,96,x)),part=this.grab?.part||this.releasedPart;
 let tail=s(94,112,x)*(1-s(55,70,y)),angle=this.tail+(part==='tail'?this.drag[0]*.025:0),xx=x-101,yy=y-65;dx+=tail*(xx*(Math.cos(angle)-1)-yy*Math.sin(angle));dy+=tail*(xx*Math.sin(angle)+yy*(Math.cos(angle)-1))+(part==='tail'?tail*this.drag[1]*.4:0);
 let tuft=s(13,25,x)*(1-s(57,70,x))*(1-s(25,42,y)),ta=this.tuft+(part==='tuft'?this.drag[0]*.025:0);xx=x-44;yy=y-39;dx+=tuft*(xx*(Math.cos(ta)-1)-yy*Math.sin(ta));dy+=tuft*(xx*Math.sin(ta)+yy*(Math.cos(ta)-1))+(part==='tuft'?tuft*this.drag[1]*.4:0);
 let crown=1-s(35,49,y);dy+=this.press*crown*.85;dx+=(x-48)*this.press*.012*crown;
 let body=s(64,88,x)*(1-s(98,110,x)),p=this.poseAmount;
 if(this.pose==='loaf'){dx-=body*4*p;dy-=body*s(56,71,y)*4*p;}
 if(this.pose==='stretch'){let f=Math.sin(Math.min(1,this.poseTime/3.8)*Math.PI);dx+=body*7*p*f;dy-=body*(1-s(50,70,y))*6*p*f;dy+=p*f*(1-s(65,80,x))*2;}
 if(this.pose==='side'){dy+=body*4*p;dx+=body*3*p;}
 let anchor=this.grab||this.releasedGrab;if(part==='body'&&anchor){let d=((x-anchor.x)**2+(y-anchor.y)**2)/320,w=Math.exp(-d)*crown;dx+=this.drag[0]*w;dy+=this.drag[1]*w;}
 return [dx,dy];}
 inverse(x,y){let a=x,b=y;for(let i=0;i<6;i++){let d=this.displacement(a,b);a=x-d[0];b=y-d[1];}return{x:Math.floor(a),y:Math.floor(b)};}
 sourcePoint(x,y){return this.inverse(x,y);}
 surface(source){let data=source.getContext('2d').getImageData(0,0,this.w,this.h).data,out=this.out.data,W=this.canvas.width;out.fill(0);for(let y=0;y<this.canvas.height;y++)for(let x=0;x<W;x++){let q=this.inverse(x-this.padX+.5,y-this.pad+.5);if(q.x<0||q.y<0||q.x>=this.w||q.y>=this.h)continue;let a=(q.y*this.w+q.x)*4,b=(y*W+x)*4;if(!data[a+3])continue;out[b]=data[a];out[b+1]=data[a+1];out[b+2]=data[a+2];out[b+3]=data[a+3];}// Preserve each original neighbour edge after quantization, including thin antennae.
 const points=new Int16Array(this.w*this.h*2);for(let y=0;y<this.h;y++)for(let x=0;x<this.w;x++){let d=this.displacement(x+.5,y+.5),n=(y*this.w+x)*2;points[n]=Math.floor(x+.5+d[0])+this.padX;points[n+1]=Math.floor(y+.5+d[1])+this.pad;}
 for(let y=0;y<this.h;y++)for(let x=0;x<this.w;x++){let n=y*this.w+x,k=n*4;if(data[k+3]<=90)continue;for(let [ox,oy]of [[1,0],[0,1],[1,1],[-1,1]]){let xx=x+ox,yy=y+oy;if(xx<0||xx>=this.w||yy>=this.h)continue;let j=yy*this.w+xx;if(data[j*4+3]<=90)continue;let ax=points[n*2],ay=points[n*2+1],bx=points[j*2],by=points[j*2+1],steps=Math.max(Math.abs(bx-ax),Math.abs(by-ay),1);for(let t=0;t<=steps;t++){let px=Math.round(ax+(bx-ax)*t/steps),py=Math.round(ay+(by-ay)*t/steps);if(px<0||py<0||px>=W||py>=this.canvas.height)continue;let z=(py*W+px)*4;if(out[z+3]>90)continue;out[z]=data[k];out[z+1]=data[k+1];out[z+2]=data[k+2];out[z+3]=data[k+3];}}}
 this.ctx.putImageData(this.out,0,0);return this.canvas;}
 state(){return{pose:this.pose,headLift:this.lift,tailAngle:this.tail,forelockAngle:this.tuft,grab:this.grab?.part||null,drag:this.drag.slice(),sampling:'inverse-whole-pixel'};}
}
window.PixelGesture=PixelGesture;
