// Connected inverse-pixel articulation; no forward splats or separate eye layers.
class PixelParts {
 constructor(w,h){Object.assign(this,{w,h,pad:20,padX:20,time:0,lift:0,tail:0,tuft:0,nuzzle:0,press:0,pose:'rest',poseAmount:0,poseTime:0,grab:null,drag:[0,0],target:[0,0],velocity:[0,0]});this.canvas=document.createElement('canvas');this.canvas.width=w+40;this.canvas.height=h+40;this.ctx=this.canvas.getContext('2d');this.out=this.ctx.createImageData(w+40,h+40);}
 smooth(a,b,v){v=Math.max(0,Math.min(1,(v-a)/(b-a)));return v*v*(3-2*v);}
 setPose(name){this.pose=name;this.poseTime=0;}
 start(x,y){this.grab={x,y,part:x>98?'tail':y<35&&x<70?'tuft':'body'};this.target=[0,0];}
 move(dx,dy){if(!this.grab)return;let limit=this.grab.part==='body'?5:11,l=Math.hypot(dx,dy),s=l?limit*Math.tanh(l/limit)/l:0;this.target=[dx*s,dy*s];}
 release(){if(this.grab){this.releasedPart=this.grab.part;this.releasedGrab=this.grab;}this.grab=null;this.target=[0,0];}
 stroke(dx,dy,x,y){let part=this.grab?.part||(x>98?'tail':y<38&&x<70?'tuft':'body');this.lastStroke=this.time;this.active=part;if(part==='tail')this.tailGoal=Math.max(-.48,Math.min(.48,(this.tailGoal||0)+dx*.008-dy*.07));if(part==='tuft')this.tuftGoal=Math.max(-.46,Math.min(.46,(this.tuftGoal||0)+dx*.045-dy*.028));}
 tick(dt){this.time+=dt;if(!this.grab&&this.time-(this.lastStroke||0)>1.1){this.tailGoal=(this.tailGoal||0)*Math.exp(-dt*3);this.tuftGoal=(this.tuftGoal||0)*Math.exp(-dt*2.3);}let n=Math.max(1,Math.ceil(dt*120));for(let i=0;i<n;i++){let h=dt/n;this.tailV=(this.tailV||0)+((this.tailGoal||0)-this.tail)*90*h-(this.tailV||0)*12*h;this.tuftV=(this.tuftV||0)+((this.tuftGoal||0)-this.tuft)*120*h-(this.tuftV||0)*15*h;this.tail+=this.tailV*h;this.tuft+=this.tuftV*h;}this.lift=0;this.press=0;this.pose='rest';this.drag=[0,0];}
 // Whole sprite units: integer translation only. No inverse warp or pixel stretching.
 sourcePoint(x,y){return{x:Math.floor(x),y:Math.floor(y)};}
 preview(part,value){this.active=part;this.lastStroke=this.time+1;this[part+'Goal']=value*.48;}
 // Draw each silhouette anew on the native pixel grid. Never resample a deformed image.
 surface(source){
 const g=this.ctx,P=this.pad,W=this.w,H=this.h;g.clearRect(0,0,W+40,H+40);g.imageSmoothingEnabled=false;
 let tail=Math.max(-1,Math.min(1,this.tail/.48)),hair=Math.max(-1,Math.min(1,this.tuft/.46));
 const tailOn=Math.abs(tail)>.035,hairOn=Math.abs(hair)>.035;
 if(!tailOn&&!hairOn){g.drawImage(source,P,P);return this.canvas;}
 const d=source.getContext('2d').getImageData(0,0,W,H),base=g.createImageData(W,H);
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){let k=(y*W+x)*4;
 if(!(tailOn&&x>=101&&y<65)&&!(hairOn&&x>=20&&x<=62&&y<28))base.data.set(d.data.subarray(k,k+4),k);}
 const poly=(pts,color)=>{ // Scanline fill uses square, opaque cells only.
 let min=Math.floor(Math.min(...pts.map(p=>p[1]))),max=Math.ceil(Math.max(...pts.map(p=>p[1])));g.fillStyle=color;
 for(let y=min;y<=max;y++){let cuts=[];for(let i=0,j=pts.length-1;i<pts.length;j=i++){let a=pts[j],b=pts[i];if((a[1]<=y+.5&&b[1]>y+.5)||(b[1]<=y+.5&&a[1]>y+.5))cuts.push(a[0]+(y+.5-a[1])*(b[0]-a[0])/(b[1]-a[1]));}cuts.sort((a,b)=>a-b);for(let i=0;i+1<cuts.length;i+=2)g.fillRect(P+Math.ceil(cuts[i]),P+y,Math.max(0,Math.ceil(cuts[i+1])-Math.ceil(cuts[i])),1);}};
 if(tailOn){let ex=tail>0?113+tail*2:113-tail*19,ey=37-tail*24,controlX=121+Math.max(0,-tail)*9;
 for(let t=0;t<=1;t+=.008){let u=1-t,x=Math.round(u*u*102+2*u*t*controlX+t*t*ex),y=Math.round(u*u*67+2*u*t*(54-tail*12)+t*t*ey);g.fillStyle='#948292';g.fillRect(P+x-2,P+y-2,5,5);g.fillStyle='#c4afc5';g.fillRect(P+x-1,P+y-1,3,3);}
 // The curled end changes posture together with the stalk; complete contour in every frame.
 let hook=[[0,3],[-5,1],[-8,-4],[-8,-9],[-5,-14],[0,-16],[5,-13],[10,-10],[12,-5],[8,-2],[4,-4],[1,-6],[-2,-5],[-2,-1]];
 let pts=hook.map(([x,y])=>[Math.round(ex+x),Math.round(ey+y)]);poly(pts,'#948292');poly(pts.map(([x,y])=>[Math.round(ex+(x-ex)*.78),Math.round(ey-5+(y-ey+5)*.78)]),'#c4afc5');poly([[-5,-8],[-4,-12],[0,-14],[5,-11],[7,-8],[2,-9],[-1,-6]].map(([x,y])=>[ex+x,ey+y]),'#e2d1ce');
 }
 if(hairOn){
 // Same root, three authored contours: laid left, lifted, and combed right.
 const rest=[[26,30],[27,22],[26,15],[27,6],[32,2],[36,3],[34,9],[37,15],[41,18],[47,20],[50,22],[55,21],[53,26],[60,29],[59,35],[38,37]];
 const left=[[26,30],[22,25],[17,20],[16,15],[19,12],[24,13],[23,17],[28,19],[34,20],[40,23],[45,26],[51,25],[53,29],[60,31],[59,35],[38,37]];
 const right=[[26,30],[30,23],[35,18],[40,10],[47,7],[52,8],[48,12],[45,17],[49,18],[55,15],[58,12],[61,15],[59,23],[60,29],[59,35],[38,37]];
 const dest=hair<0?left:right,k=Math.abs(hair),pts=rest.map((p,i)=>p.map((v,j)=>Math.round(v+(dest[i][j]-v)*k)));poly(pts,'#948292');poly(pts.map(([x,y])=>[Math.round(43+(x-43)*.85),Math.round(33+(y-33)*.88)]),'#c4afc5');
 // Broad grain bands follow the comb direction, rather than scattered texture dots.
 let lean=hair*12;poly([[30+lean*.4,26],[32+lean*.5,19],[35+lean*.7,13],[38+lean*.8,12],[36+lean*.6,19],[39+lean*.5,23],[48+lean*.3,27],[49,30],[39,28]],'#e2d1ce');poly([[35,31],[39+lean*.3,27],[47+lean*.5,26],[52+lean*.3,23],[51+lean*.3,28],[45,32]],'#b09aaf');
 }
 const c=document.createElement('canvas');c.width=W;c.height=H;c.getContext('2d').putImageData(base,0,0);g.drawImage(c,P,P);
 this.unitState={hairPose:hair<-.2?'laid-left':hair>.2?'combed-right':'rest',tailPose:tail>.2?'raised':tail<-.2?'lowered':'rest',tailTipY:Math.round(37-tail*24),redrawn:true};return this.canvas;
 }
 state(){return{tail:this.tail,tuft:this.tuft,...this.unitState,sampling:'redrawn-native-pixel-parts'};}
}
window.PixelParts=PixelParts;
