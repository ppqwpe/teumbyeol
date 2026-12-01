// Occupancy edits on an integer grid, not image warping or resampling.
// Each pose is a connected silhouette; face, paws and antennae are protected.
class PixelBody {
 constructor(data,w,h){this.w=w;this.h=h;this.base=new Uint8Array(w*h);for(let i=0;i<w*h;i++)this.base[i]=data[i*4+3]>90?1:0;this.colors=data;this.canvas=document.createElement('canvas');this.canvas.width=w;this.canvas.height=h;this.ctx=this.canvas.getContext('2d');this.level=0;this.phase=0;this.anchor=null;this.drag=0;this.target=0;this.clock=0;this.rebound=-1;this.plan={cut:[],add:[]};this.components=this.count(this.base);this.cache=new Map();}
 count(mask){let seen=new Uint8Array(mask.length),count=0;for(let i=0;i<mask.length;i++){if(!mask[i]||seen[i])continue;count++;const q=[i];seen[i]=1;while(q.length){let n=q.pop(),x=n%this.w,y=Math.floor(n/this.w);for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){let xx=x+dx,yy=y+dy,j=yy*this.w+xx;if(xx<0||yy<0||xx>=this.w||yy>=this.h||seen[j]||!mask[j])continue;seen[j]=1;q.push(j)}}}return count;}
 start(x,y){if(x<22||x>110||y>this.h*.88)return;this.originX=Math.max(32,Math.min(this.w-24,Math.round(x/4)*4));this.anchor={x:this.originX,y};this.target=3;this.drag=0;this.rebound=-1;this.clock=0;}
 move(dx,dy){if(!this.anchor||!Number.isFinite(dx)||!Number.isFinite(dy))return;this.anchor.x=Math.max(32,Math.min(this.w-24,this.originX+Math.max(-8,Math.min(8,Math.round(dx/4)*4))));this.drag=Math.max(-3,Math.min(3,Math.round(dy/6)));}
 release(){if(!this.anchor)return;this.target=0;this.rebound=0;this.clock=0;}
 build(){if(!this.level||!this.anchor)return {cut:[],add:[]};const center=this.anchor.x,key=center+':'+this.level+':'+this.drag;if(this.cache.has(key))return this.cache.get(key);
  const mask=this.base.slice(),cut=[],add=[],w=this.w,h=this.h;const top=[];
  // Main fur masses only. Thin antennae and the fixed facial area never enter this band.
  for(let x=22;x<w-15;x++){let lo=x<74?Math.floor(h*.30):Math.floor(h*.52),hi=x<74?Math.floor(h*.57):Math.floor(h*.75);for(let y=lo;y<=hi;y++){let n=y*w+x;if(mask[n]&&!mask[n-w]&&mask[n+w]&&mask[n+w*2]&&mask[n+w*3]){top[x]=y;break}}}
  for(let x=center-16;x<=center+16;x++){if(top[x]===undefined)continue;const d=Math.abs(x-center),n=Math.min(this.level,Math.max(0,Math.round((1-d/10)*this.level)));if(n>0){for(let k=0;k<n;k++){let id=(top[x]+k)*w+x;if(mask[id]){mask[id]=0;cut.push(id)}}}else if(d>=10&&d<=15){const grow=Math.max(1,Math.round(this.level/2));for(let k=1;k<=grow;k++){let id=(top[x]-k)*w+x;if(id>=0&&!mask[id]){mask[id]=1;add.push([id,top[x]*w+x])}}}}
  // Restore the entire pose rather than permit a disconnected limb/tuft.
  const plan=this.count(mask)===this.components?{cut,add}:{cut:[],add:[]};this.cache.set(key,plan);return plan;
 }
 surface(source,dt,pressure){this.clock+=dt;if(pressure!==undefined){this.level=pressure;if(!pressure&&!this.target&&this.clock>.8)this.anchor=null;}else if(this.target){const goal=Math.max(1,Math.min(3,3+this.drag));if(this.clock>.085){this.level=Math.min(goal,this.level+1);this.clock=0}}else if(this.rebound>=0){this.rebound+=dt;this.level=this.rebound<.08?2:this.rebound<.16?1:this.rebound<.24?0:this.rebound<.31?1:0;if(this.rebound>.4){this.anchor=null;this.rebound=-1;}}this.plan=this.build();this.ctx.clearRect(0,0,this.w,this.h);this.ctx.drawImage(source,0,0);for(const n of this.plan.cut)this.ctx.clearRect(n%this.w,Math.floor(n/this.w),1,1);for(const [n,ref]of this.plan.add){let k=ref*4;this.ctx.fillStyle=`rgb(${this.colors[k]},${this.colors[k+1]},${this.colors[k+2]})`;this.ctx.fillRect(n%this.w,Math.floor(n/this.w),1,1)}return this.canvas;}
 state(){return {mode:'connected-cell-poses',level:this.level,held:!!this.target,changedCells:this.plan.cut.length+this.plan.add.length,components:this.components,anchor:this.anchor};}
}
window.PixelBody=PixelBody;
