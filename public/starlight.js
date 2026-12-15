/* Low resolution, seeded field behind the existing infinite atlas. */
class StarCloud {
  static paint() {
    const c=document.createElement('canvas'),w=c.width=420,h=c.height=320,g=c.getContext('2d')
    let seed=9016
    const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
    const noise=Float32Array.from({length:65536},random)
    const smooth=v=>v*v*(3-2*v)
    function mist(x,y){
      const i=Math.floor(x),j=Math.floor(y),u=smooth(x-i),v=smooth(y-j)
      const row=b=>noise[(i+256*b)&65535]*(1-u)+noise[(i+1+256*b)&65535]*u
      return row(j)*(1-v)+row(j+1)*v
    }
    let im=g.createImageData(w,h)
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){
      const fx=x/w,fy=y/h,t=mist(x/48,y/42)*.45+mist(x/17,y/17)*.28+mist(x/8,y/8)*.17+mist(x/3,y/3)*.1
      const lane=Math.exp(-(((fy+fx*.62-.85+(t-.5)*.6)/.185)**2))
      let a=Math.max(0,Math.floor((t-.18)*lane*15+random()*.7)/10),b=mist(x/90,y/80),blue=(1-fx)*fy
      let i=(y*w+x)*4
      im.data[i]=12+9*b+a*(20+62*fx)
      im.data[i+1]=12+7*b+blue*16+a*(24+27*(1-fx))
      im.data[i+2]=32+18*b+blue*18+a*(84+10*b)
      im.data[i+3]=255
    }
    g.putImageData(im,0,0)
    for(let n=0;n<2300;n++){
      let x=Math.floor(random()*w),y=Math.floor(random()*h)
      g.fillStyle=['#f8e6ff','#b3c6ff','#fbcd93'][n%3];g.globalAlpha=.04+random()*.3;g.fillRect(x,y,1,1)
    }
    return c
  }
  static sparkle(g,x,y,r,color){
    x=Math.round(x);y=Math.round(y)
    g.fillStyle=color;g.fillRect(x-r,y-1,r*2,2);g.fillRect(x-1,y-r-1,2,r*2+2)
    if(r>4){g.fillRect(x-2,y-2,4,4);g.globalAlpha=.13;g.fillRect(x-4,y-4,8,8);g.globalAlpha=1}
  }
  static accents(g,s){
    let w=s.width,h=s.height
    for(let i=1;i<Math.min(70,12+w*h/26000);i++){
      let x=((i*.618034*w-s.x*.12)%(w+30)+w+30)%(w+30)-15,y=((i*i*83.17-s.y*.12)%(h+36)+h+36)%(h+36)-18
      g.globalAlpha=.62+.27*Math.sin(i*3+s.phase)
      this.sparkle(g,x,y,i%4===0?6:3,['#ffe6ac','#9ad6e2','#deb2fd'][i%3]);g.globalAlpha=1
    }
    const cx=w/2-s.x*s.scale,cy=h/2-s.y*s.scale
    if(Math.abs(cx)>w+800||Math.abs(cy)>h+800)return
    g.save();g.translate(cx,cy);g.scale(s.scale,s.scale)
    for(let radius of [290,570]){
      g.strokeStyle='#d3c2ff38';g.lineWidth=1;g.setLineDash([3,8]);g.beginPath();g.arc(0,0,radius,0,Math.PI*2);g.stroke()
      for(let i=0;i<6;i++){let a=(i+.5)*Math.PI/3;this.sparkle(g,radius*Math.cos(a),radius*Math.sin(a),4,'#e7cca0')}
    }
    g.restore()
  }
}
