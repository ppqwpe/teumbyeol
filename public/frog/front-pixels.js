// The approved pixel drawings define every horizontal layer and its surface colours.
// Rotation, pressing and inflation share this one material grid; no separate front-view model.
class FrogFront {
 constructor(){this.frames=[];this.models=[];this.canvas=document.createElement('canvas');this.canvas.width=192;this.canvas.height=144;this.ctx=this.canvas.getContext('2d');this.out=this.ctx.createImageData(192,144);this.depth=new Float32Array(192*144);this.ready=false;this.reaction={kind:'idle',held:false,travel:0,at:0};this.soft=0;this.softV=0;this.inflation=0;this.lastTime=0;this.load().catch(e=>{this.error=String(e)});}
 async image(name){let im=new Image();im.src=name;await im.decode();let c=document.createElement('canvas');c.width=128;c.height=96;let g=c.getContext('2d');g.imageSmoothingEnabled=false;g.drawImage(im,0,64,256,192,0,0,128,96);return g.getImageData(0,0,128,96).data;}
 bounds(d){let top=96,bottom=0;for(let y=0;y<96;y++)for(let x=0;x<128;x++)if(d[(y*128+x)*4+3]>128){top=Math.min(top,y);bottom=Math.max(bottom,y)}return{top,bottom,height:bottom-top+1};}
 row(d,y){let lo=128,hi=-1;for(let x=0;x<128;x++)if(d[(y*128+x)*4+3]>128){lo=Math.min(lo,x);hi=x}return{lo,hi,c:(lo+hi)/2,r:Math.max(.5,(hi-lo+1)/2)};}
 build(d,side,back){let b=this.bounds(d),sb=this.bounds(side),bb=this.bounds(back),rows=[];for(let j=0;j<96;j++){let u=j/95,y=Math.round(b.top+u*(b.height-1)),sy=Math.round(sb.top+u*(sb.height-1)),by=Math.round(bb.top+u*(bb.height-1)),f=this.row(d,y),s=this.row(side,sy),bk=this.row(back,by);let points=[];
 for(let k=0;k<256;k++){let a=k*Math.PI*2/256,sn=Math.sin(a),cs=Math.cos(a),x=f.c+f.r*cs,z=s.r*sn*.88,ix=Math.max(f.lo,Math.min(f.hi,Math.round(x))),valid=d[(y*128+ix)*4+3]>128;let data=d,tx=ix,ty=y;
 if(sn<0){data=back;tx=Math.round(bk.c+bk.r*cs);ty=by}if(Math.abs(sn)<.55){data=side;tx=Math.round(s.c-s.r*sn);ty=sy;}
 tx=Math.max(0,Math.min(127,tx));let q=(ty*128+tx)*4;let color=data[q+3]>128?[data[q],data[q+1],data[q+2]]:[216,220,190];if(Math.abs(sn)<.55&&(color[0]<145||color[0]-color[1]>12))color=[221,223,195];if(sn<0&&color[0]<110)color=[170,178,142];points.push({x:x-64,y:y-52,z,color,valid});}
 rows.push(points);}return rows;}
 async load(){for(let i=0;i<6;i++)this.frames.push(await this.image('puff'+i+'.png'));const side=await this.image('turn2.png'),back=await this.image('turn4.png');for(let d of this.frames)this.models.push(this.build(d,side,back));this.ready=true;}
 begin(){this.reaction={kind:'touch',held:true,travel:0,at:performance.now()};}rub(dx,dy){this.reaction.travel+=Math.hypot(dx,dy);this.reaction.kind='rub';}end(){this.reaction.held=false;this.reaction.kind='settle';this.reaction.at=performance.now();}
 draw(ctx,cx,cy,scale,frame,fields,angle=0){if(!this.ready)return false;const now=performance.now(),dt=Math.min(.05,(now-this.lastTime)/1000||.016);this.lastTime=now;
 let pressure=Math.max(0,...fields.map(h=>h.indent||0)),rub=fields.some(h=>!h.released&&h.travel>8);let target=Math.min(.85,pressure*.7+(rub?.12:0));this.softV+=((target-this.soft)*150-this.softV*15)*dt;this.soft=Math.max(-.12,Math.min(.9,this.soft+this.softV*dt));let puffTarget=frame>=1&&frame<=3?frame/3:0;this.inflation+=(puffTarget-this.inflation)*(1-Math.exp(-dt*10));
 let a=0,b=4,mix=Math.max(0,this.soft);if(this.inflation>.015){let t=this.inflation*3;a=Math.min(2,Math.floor(t));b=a+1;mix=t-a;}
 const A=this.models[a],B=this.models[b],colorModel=mix<.5?A:B,c=Math.cos(angle),s=Math.sin(angle),out=this.out.data;out.fill(0);this.depth.fill(-Infinity);
 const put=(x,y,z,col)=>{if(x<0||y<0||x>=192||y>=144)return;let n=y*192+x;if(z<this.depth[n])return;this.depth[n]=z;let q=n*4;out[q]=col[0];out[q+1]=col[1];out[q+2]=col[2];out[q+3]=255;};
 for(let j=0;j<96;j++){let previous=null;for(let kk=0;kk<=256;kk++){let k=kk%256,p=A[j][k],q=B[j][k],material=colorModel[j][k];if(!material.valid||Math.sin(k*Math.PI/128)*c-Math.cos(k*Math.PI/128)*s<=0){previous=null;continue;}let x=p.x+(q.x-p.x)*mix,y=p.y+(q.y-p.y)*mix,z=p.z+(q.z-p.z)*mix;
 // Pressure changes the layer contours, never the pixel dimensions.
 let puff=this.inflation;z*=1+puff*.16+Math.max(0,this.soft)*.12;let bounce=this.soft<0?-this.soft:0;y-=bounce*8;let X=Math.round(96+x*c+z*s),Y=Math.round(76+y),Z=-x*s+z*c;put(X,Y,Z,material.color);if(previous){let steps=Math.max(1,Math.abs(X-previous.x),Math.abs(Y-previous.y));for(let n=1;n<steps;n++){let t=n/steps;put(Math.round(previous.x+(X-previous.x)*t),Math.round(previous.y+(Y-previous.y)*t),previous.z+(Z-previous.z)*t,t<.5?previous.color:material.color);}}previous={x:X,y:Y,z:Z,color:material.color};
 }}
 // Close only one-cell raster gaps within an existing horizontal layer.
 for(let y=0;y<144;y++)for(let x=1;x<191;x++){let n=y*192+x;if(!out[n*4+3]&&out[(n-1)*4+3]&&out[(n+1)*4+3])put(x,y,Math.min(this.depth[n-1],this.depth[n+1]),Array.from(out.slice((n-1)*4,(n-1)*4+3)));}
 this.ctx.putImageData(this.out,0,0);this.factor=scale*80/102;this.left=cx-96*this.factor;this.top=cy-76*this.factor;ctx.imageSmoothingEnabled=false;ctx.drawImage(this.canvas,this.left,this.top,192*this.factor,144*this.factor);this.direction=((angle%(Math.PI*2))+Math.PI*2)%(Math.PI*2);this.displayFrame=frame;return true;}
 hit(px,py){if(!this.ready||!this.factor)return null;let x=Math.floor((px-this.left)/this.factor),y=Math.floor((py-this.top)/this.factor);if(x<0||y<0||x>=192||y>=144||this.out.data[(y*192+x)*4+3]<100)return null;return[(x-96)/1.5,(y-76)/1.5,30];}
 state(){return{rotationDegrees:Math.round(this.direction*180/Math.PI),pressure:this.soft,inflation:this.inflation,frame:this.displayFrame,renderer:'shared-pixel-layers',error:this.error||null};}
}
window.FrogFront=FrogFront;

