// A rooted, bounded coat. The character remains the original sprite underneath.
// All marks use the same 2px grid as the sprite and avoid the facial features.
class PixelCoat {
  constructor(data,w,h){
    this.w=w;this.h=h;this.tufts=[];
    const solid=(x,y)=>x>=0&&y>=0&&x<w&&y<h&&data[(y*w+x)*4+3]>220;
    for(let y=4;y<h-4;y+=3)for(let x=4+(Math.floor(y/3)%2);x<w-4;x+=3){
      if(x<w*.57&&y>h*.63)continue;
      if(!solid(x,y)||!solid(x-3,y)||!solid(x+3,y)||!solid(x,y-3)||!solid(x,y+3))continue;
      const i=(y*w+x)*4,r=data[i],g=data[i+1],b=data[i+2];if(Math.min(r,g,b)<115)continue;
      const angle=x<w*.58?-1.9:-.45;
      this.tufts.push({x,y,rx:Math.cos(angle)*2,ry:Math.sin(angle)*2,dx:0,dy:0,vx:0,vy:0,mx:0,my:0,
        light:`rgb(${Math.min(255,r+9)},${Math.min(255,g+9)},${Math.min(255,b+9)})`,
        shade:`rgb(${r-8},${g-8},${b-8})`});
    }
  }
  comb(x,y,dx,dy){
    const length=Math.hypot(dx,dy);if(length<.05)return;
    for(const t of this.tufts){const d2=(x-t.x)**2+(y-t.y)**2;if(d2>190)continue;
      const weight=Math.exp(-d2/75),force=Math.min(1,length/4)*weight;
      t.mx+=(dx/length*4.4-t.mx)*force;t.my+=(dy/length*4.4-t.my)*force;
    }
  }
  draw(ctx,dt,cx,cy,offsets){
    for(const t of this.tufts){
      t.mx*=Math.exp(-dt*1.3);t.my*=Math.exp(-dt*1.3);
      for(let s=0;s<3;s++){const d=dt/3;t.vx+=((t.mx-t.dx)*95-t.vx*16)*d;t.vy+=((t.my-t.dy)*95-t.vy*16)*d;t.dx+=t.vx*d;t.dy+=t.vy*d;}
      const len=Math.hypot(t.dx,t.dy);if(len>4.5){t.dx*=4.5/len;t.dy*=4.5/len;}
      if(len<.16)continue;const bx=cx+t.x*2,by=cy+t.y*2+(offsets[t.x]||0),ex=t.rx+t.dx,ey=t.ry+t.dy;
      // Short overlapping pixel clusters, not thin realistic hairs.
      for(let n=0;n<3;n++){const f=n/3;ctx.fillStyle=n===0?t.shade:t.light;
        ctx.fillRect(bx+Math.round(ex*f)*2,by+Math.round(ey*f)*2,2,2);}
    }
  }
  state(){return {tufts:this.tufts.length,maxBend:Math.max(0,...this.tufts.map(t=>Math.hypot(t.dx,t.dy))),memory:Math.max(0,...this.tufts.map(t=>Math.hypot(t.mx,t.my)))};}
}
window.PixelCoat=PixelCoat;
