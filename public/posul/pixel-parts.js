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
 // Whole sprite units: integer translation only. No inverse warp or pixel stretching.
 sourcePoint(x,y){return{x:Math.floor(x),y:Math.floor(y)};}
 surface(source){
 const g=this.ctx,P=this.pad,W=this.w,H=this.h;g.clearRect(0,0,W+40,H+40);g.imageSmoothingEnabled=false;
 const tailStep=Math.round(this.tail*14),tuftStep=Math.round(this.tuft*9);
 if(!tailStep&&!tuftStep){g.drawImage(source,P,P);return this.canvas;}
 const d=source.getContext('2d').getImageData(0,0,W,H),base=g.createImageData(W,H),tuft=g.createImageData(W,H),tip=g.createImageData(W,H);
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){let k=(y*W+x)*4;
 let isTail=x>=101&&y<65,isTuft=x>=20&&x<=62&&y<33;
 if(!isTail&&!(isTuft&&y<25))base.data.set(d.data.subarray(k,k+4),k);
 if(isTuft)tuft.data.set(d.data.subarray(k,k+4),k);
 if(x>=105&&y<40)tip.data.set(d.data.subarray(k,k+4),k);
 }
 const unit=(data,x,y)=>{const c=document.createElement('canvas');c.width=W;c.height=H;c.getContext('2d').putImageData(data,0,0);g.drawImage(c,P+x,P+y);};
 // Tail stalk is a connected chain of square cells, behind the immutable tip and body.
 const endX=113+tailStep,endY=37-Math.abs(tailStep)*.25;
 for(let t=0;t<=1;t+=.015){let u=1-t,x=u*u*102+2*u*t*(122+tailStep*.5)+t*t*endX,y=u*u*67+2*u*t*54+t*t*endY;x=Math.round(x);y=Math.round(y);g.fillStyle='#948292';g.fillRect(P+x-2,P+y-2,5,5);g.fillStyle='#c4afc5';g.fillRect(P+x-1,P+y-1,3,3);}
 unit(base,0,0);unit(tuft,tuftStep,-Math.round(Math.abs(tuftStep)*.25));unit(tip,tailStep,-Math.round(Math.abs(tailStep)*.25));
 this.unitState={tailStep,tuftStep,wholeUnits:true};return this.canvas;
 }
 state(){return{tail:this.tail,tuft:this.tuft,...this.unitState,sampling:'whole-sprite-units'};}
}
window.PixelParts=PixelParts;
