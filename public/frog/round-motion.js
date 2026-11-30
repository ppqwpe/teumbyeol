// Surface pixels extracted from horizontal sprite slices. All rotations and grabs
// use the same material coordinates; no angle-swapped pictures or screen warp.
const $=s=>document.querySelector(s),cv=$('#world'),ctx=cv.getContext('2d');
const smooth=(a,b,n)=>{let t=clamp((n-a)/(b-a),0,1);return t*t*(3-2*t)};
let press=0,pressV=0,grumpUntil=0,grump=0,gesture='idle';
let puffActive=false,puffSince=0,releaseSince=-9999,animFrame=0; let W,H,cx,cy,scale,yaw=0,pitch=0,zoom=1,mode='touch',puff=0,pv=0,puffed=false,last=0,ready=false,sound=true,ac,lastTap=0;
const hands=new Map(),tails=[],models=[],clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const raster=document.createElement('canvas');raster.width=raster.height=160;const rc=raster.getContext('2d'),im=rc.createImageData(160,160),depth=new Float32Array(25600),pick=new Int32Array(25600);let current=[];
function resize(){const r=cv.getBoundingClientRect();W=Math.round(r.width);H=Math.round(r.height);if(W!==cv.width||H!==cv.height){cv.width=W;cv.height=H}cx=W/2;cy=H*(H<620?.40:.45);scale=Math.min(W*.86,H*.49,350)/80*zoom}addEventListener('resize',resize);resize();
function rot(x,y,z){let c=Math.cos(yaw),s=Math.sin(yaw),X=x*c+z*s,Z=-x*s+z*c,cp=Math.cos(pitch),sp=Math.sin(pitch);return[X,y*cp-Z*sp,y*sp+Z*cp]}
function inv(x,y,z){let cp=Math.cos(pitch),sp=Math.sin(pitch),Y=y*cp+z*sp,Z=-y*sp+z*cp,c=Math.cos(yaw),s=Math.sin(yaw);return[x*c-Z*s,Y,x*s+Z*c]}
// Preserve the original face, olive markings and feet. Repaint only the pale
// body palette with a single continuous shade across front, flank and back.
function sculpt(x,y,z,r,g,b){
  const rear=smooth(3,25,-z),body=smooth(-8,10,y)*(1-smooth(18,23,y));
  const cheeks=Math.exp(-((Math.abs(x)-10.5)**2)/68),crest=Math.exp(-(x*x)/24);
  const push=rear*body*(10.5*cheeks-3.3*crest);
  const gx=Math.abs(x)/31,lit=2.8*Math.tanh(-x/20)-.14*y-2.3*gx*gx;
  const crease=rear*body*(crest*10-cheeks*4.5);
  const roundHem=rear*smooth(3,16,y)*(1-smooth(18,24,y))*(2.3*cheeks-1.55*crest);
  const base=[224+lit-crease,226+lit-crease,199+lit-crease*.86];
  const skin=(1-smooth(14,22,y))*smooth(177,202,r)*(1-smooth(4,14,r-g))*smooth(14,26,g-b);
  // Slight softening at the ends of olive markings, without bleaching the face.
  if(r>115&&r<223&&z<17&&y<18&&g>=r-2&&g-b>20){
    const blend=.13+.12*Math.exp(-(z*z)/165);
    r+=(base[0]-r)*blend;g+=(base[1]-g)*blend;b+=(base[2]-b)*blend;
  }
  return [x,y+roundHem,z-push,r+(base[0]-r)*skin,g+(base[1]-g)*skin,b+(base[2]-b)*skin];
}
async function load(){
  const cache=new Map();
  function decode(src){
    if(!cache.has(src))cache.set(src,(async()=>{const i=new Image();i.src=src;await i.decode();
      const c=document.createElement('canvas');c.width=c.height=80;const g=c.getContext('2d');g.drawImage(i,0,0);
      return g.getImageData(0,0,80,80).data;
    })());
    return cache.get(src);
  }
  for(let k=0;k<6;k++){
    const slices=await Promise.all(STACK_DATA['step'+k].map(decode)),pts=[];
    const solid=(x,y,z)=>x>=0&&x<80&&y>=0&&y<64&&z>=0&&z<80&&slices[y][(z*80+x)*4+3]>128;
    for(let y=0;y<64;y++)for(let z=0;z<80;z++)for(let x=0;x<80;x++){
      if(!solid(x,y,z)||(solid(x+1,y,z)&&solid(x-1,y,z)&&solid(x,y+1,z)&&solid(x,y-1,z)&&solid(x,y,z+1)&&solid(x,y,z-1)))continue;
      const n=(z*80+x)*4,data=slices[y];
      pts.push(sculpt(x-40,23.5-y,z-40,data[n],data[n+1],data[n+2]));
    }
    models.push(pts);
    if(k===0){ready=true;$('#load').remove()}
    await new Promise(resolve=>setTimeout(resolve,0));
  }
}
load().catch(()=>{if(!ready)$('#load').textContent='불러오지 못했어요. 새로고침해 주세요.'});
function audio(kind){if(!sound)return;try{ac??=new(window.AudioContext||window.webkitAudioContext)();ac.resume();let t=ac.currentTime,o=ac.createOscillator(),g=ac.createGain();o.type=kind==='croak'?'triangle':'sine';o.frequency.setValueAtTime(kind==='croak'?120:240,t);o.frequency.exponentialRampToValueAtTime(kind==='croak'?70:90,t+.15);o.frequency.exponentialRampToValueAtTime(145,t+.3);g.gain.setValueAtTime(.001,t);g.gain.linearRampToValueAtTime(.07,t+.02);g.gain.exponentialRampToValueAtTime(.001,t+.34);o.connect(g);g.connect(ac.destination);o.start();o.stop(t+.36)}catch{}}
function toggle(){puffed=!puffed;$('#puff').textContent=puffed?'볼 빵빵 ●':'볼 빵빵';$('#puff').setAttribute('aria-pressed',puffed);audio('croak')}
const idleHint=()=>mode==='touch'?'살짝 톡 · 꾹 누르기 · 두 손으로 조물조물':'밀어서 옆·뒤 보기 · 볼 빵빵도 함께';
function setMode(m){
  for(const id of hands.keys())end({pointerId:id},true);
  mode=m;gesture='idle';
  $('#touch').setAttribute('aria-pressed',m==='touch');$('#rotate').setAttribute('aria-pressed',m==='rotate');
  $('#hint').textContent=idleHint();
}
$('#touch').onclick=()=>setMode('touch');$('#rotate').onclick=()=>setMode('rotate');$('#puff').onclick=toggle;
$('#reset').onclick=()=>{setMode('touch');tails.length=0;yaw=pitch=puff=pv=press=pressV=grump=grumpUntil=0;puffActive=false;animFrame=0;releaseSince=-9999;zoom=1;puffed=false;resize();$('#puff').textContent='볼 빵빵';$('#puff').setAttribute('aria-pressed',false)};
$('#menu').onclick=()=>{$('#extras').hidden=!$('#extras').hidden;$('#menu').setAttribute('aria-expanded',!$('#extras').hidden)};
// A quick tap still activates controls when a mobile browser suppresses its
// follow-up click after a canvas drag. Desktop and keyboard keep native clicks.
for(const button of document.querySelectorAll('header button, footer button, #sound')){
  let tap=null,activated=-Infinity;
  button.addEventListener('pointerdown',e=>{
    if(e.pointerType==='touch')tap={id:e.pointerId,x:e.clientX,y:e.clientY};
  });
  button.addEventListener('pointercancel',()=>{tap=null});
  button.addEventListener('pointerup',e=>{
    if(!tap||tap.id!==e.pointerId)return;
    const dist=Math.hypot(e.clientX-tap.x,e.clientY-tap.y);tap=null;
    if(dist>12||!button.contains(document.elementFromPoint(e.clientX,e.clientY)))return;
    activated=performance.now();button.click();
  });
  button.addEventListener('click',e=>{
    if(e.isTrusted&&e.detail>0&&performance.now()-activated<450){e.preventDefault();e.stopImmediatePropagation()}
  },true);
}
function touchPick(clientX,clientY,margin){
  const r=cv.getBoundingClientRect(),x=Math.round(80+(clientX-r.left-cx)/scale),y=Math.round(80+(clientY-r.top-cy)/scale);
  function at(a,b){return a>=0&&b>=0&&a<160&&b<160?current[pick[b*160+a]]:null}
  let p=at(x,y);
  if(p||!margin)return p;
  const n=Math.ceil(margin/scale);let best=n*n+1;
  for(let dy=-n;dy<=n;dy++)for(let dx=-n;dx<=n;dx++){const ds=dx*dx+dy*dy;if(ds>=best)continue;const candidate=at(x+dx,y+dy);if(candidate){p=candidate;best=ds}}
  return p;
}
function start(e){
  if(!ready||e.button>0||hands.size>=4||hands.has(e.pointerId))return;
  const p=touchPick(e.clientX,e.clientY,e.pointerType==='touch'?16:3),soft=mode==='touch'&&p;
  const h={sx:e.clientX,sy:e.clientY,x:e.clientX,y:e.clientY,at:soft?p.slice(0,3):null,
    delta:[0,0,0],v:[0,0,0],target:[0,0,0],normal:inv(0,0,1),indent:0,t:performance.now(),
    yaw,pitch,travel:0,croaked:false,touch:e.pointerType==='touch',power:0};
  if(!soft&&hands.size)return;
  hands.set(e.pointerId,h);
  e.preventDefault?.();try{cv.setPointerCapture(e.pointerId)}catch{}
  $('#extras').hidden=true;$('#menu').setAttribute('aria-expanded',false);
  if(soft){window.unlockFrogAudio?.();audio('press',.63);gesture='press';$('#hint').textContent='말랑…'}
}
function move(e){
  const h=hands.get(e.pointerId);if(!h)return;
  e.preventDefault?.();
  const step=Math.hypot(e.clientX-h.x,e.clientY-h.y);h.x=e.clientX;h.y=e.clientY;
  const dx=h.x-h.sx,dy=h.y-h.sy;h.travel=Math.max(h.travel,Math.hypot(dx,dy));
  if(h.at){
    const len=Math.hypot(dx,dy)/scale,lim=29*Math.tanh(len/29),f=len?lim/len:0;
    h.target=inv(dx/scale*f,dy/scale*f,0);
    if(step>.65&&h.travel>6)audio('rub',Math.min(1,.35+step/14));
  }else{
    const sensitivity=h.touch?.013:.0105;
    yaw=h.yaw+dx*sensitivity;pitch=clamp(h.pitch+dy*sensitivity,-Math.PI,Math.PI);
  }
}
function end(e,cancel=false){
  const h=hands.get(e.pointerId);if(!h)return;hands.delete(e.pointerId);
  if(!h.at)return;
  const now=performance.now(),strength=clamp(.33+h.indent*.42+h.travel/140,.33,1);
  h.target=[0,0,0];h.released=true;tails.push(h);
  if(!cancel){
    if(h.travel<8&&now-h.t<235){if(now-lastTap<300&&lastTap>0){toggle();lastTap=0}else lastTap=now}
    for(let j=0;j<3;j++)h.v[j]+=h.normal[j]*(9+22*strength);
    pressV-=strength*4;
    audio('release',strength);
    if(h.touch)try{navigator.vibrate?.(h.croaked?18:8)}catch{}
  }
}
for(const type of ['contextmenu','selectstart','dragstart'])cv.addEventListener(type,e=>e.preventDefault());
cv.onpointerdown=start;cv.onpointermove=move;cv.onpointerup=e=>end(e);
cv.onpointercancel=e=>end(e,true);cv.onlostpointercapture=e=>end(e,true);
function cancelHands(){for(const id of hands.keys())end({pointerId:id},true)}
addEventListener('blur',cancelHands);document.addEventListener('visibilitychange',()=>{if(document.hidden)cancelHands()});
cv.addEventListener('wheel',e=>{e.preventDefault();zoom=clamp(zoom*Math.exp(-e.deltaY*.001),.7,1.35);resize()},{passive:false});
function update(dt,now){
  let count=0,sum=0,held=false;
  for(const h of [...hands.values(),...tails]){
    if(!h.at)continue;
    const age=now-h.t,stationary=Math.hypot(h.x-h.sx,h.y-h.sy)<(h.touch?18:11);
    if(!h.released){
      count++;
      h.power=.18+.82*smooth(45,460,age)*(stationary?1:.45);
      sum+=h.power;
      held ||= stationary&&age>330;
      if(stationary&&age>=690&&!h.croaked){
        h.croaked=true;grumpUntil=now+540;audio('grump',.93);
        if(h.touch)try{navigator.vibrate?.(21)}catch{}
      }
      if(h.croaked&&stationary)grumpUntil=now+540;
    }
    h.indent+=((h.released?0:h.power)-h.indent)*(1-Math.exp(-dt*(h.released?11:21)));
    for(let j=0;j<3;j++){
      h.v[j]+=((h.target[j]-h.delta[j])*(h.released?113:560)-h.v[j]*(h.released?10:33))*dt;
      h.delta[j]+=h.v[j]*dt;
    }
  }
  for(let i=tails.length-1;i>=0;i--)if(Math.hypot(...tails[i].delta,...tails[i].v)<.05&&tails[i].indent<.008)tails.splice(i,1);
  const targetPress=clamp((sum*.8+Math.max(0,count-1)*.27),0,1.38);
  pressV+=((targetPress-press)*160-pressV*(count?22:9))*dt;press=clamp(press+pressV*dt,-.33,1.45);
  const grumpy=now<grumpUntil;
  grump+=(Number(grumpy)-grump)*(1-Math.exp(-dt*15));
  const next=mode==='rotate'?'idle':grumpy?'grump':count>1?'squeeze':count?(held?'held':'press'):'idle';
  if(next!==gesture){gesture=next;$('#hint').textContent=({grump:'부우…! 왹구리 삐졌어요',squeeze:'조물조물…',held:'꾸욱…',press:'말랑…'})[next]||idleHint()}
  const target=puffed||now<(window.toyHappyUntil||0)?1:0;
  if(!!target!==puffActive){puffActive=!!target;if(puffActive)puffSince=now;else releaseSince=now}
  const age=now-puffSince,release=now-releaseSince;
  animFrame=puffActive?(age<400?0:age<620?1:age<850?2:3):(release<90?4:release<490?5:0);
  pv+=((target-puff)*70-pv*13)*dt;puff=clamp(puff+pv*dt,0,1);
}
function render(now){let dt=Math.min(.025,(now-last)/1000||.016);last=now;update(dt,now);ctx.fillStyle='#0b1019';ctx.fillRect(0,0,W,H);for(let i=0;i<110;i++){ctx.fillStyle=i%4?'#383845':'#53505d';ctx.fillRect((i*137.51%997)/997*W,(i*73.31%991)/991*H,1,1)}if(ready){current=models[animFrame]||models[0];im.data.fill(0);depth.fill(-Infinity);pick.fill(-1);let fields=[...hands.values(),...tails].filter(h=>h.at);for(let i=0;i<current.length;i++){let p=current[i],x=p[0],y=p[1],z=p[2],dx=0,dy=0,dz=0,total=0;for(let h of fields){let fw=clamp((27-Math.abs(x))/5,0,1)*clamp((y-2)/4,0,1)*clamp((23-y)/4,0,1)*clamp((z-10)/8,0,1),fx=x*(1-fw),fy=y*(1-fw)+13*fw,fz=z*(1-fw)+30*fw;let dist=(fx-h.at[0])**2+(fy-h.at[1])**2+(fz-h.at[2])**2,w=Math.exp(-dist/430);dx+=h.delta[0]*w;dy+=h.delta[1]*w;dz+=h.delta[2]*w;total+=w;let dent=h.indent*10.5*w;dx-=h.normal[0]*dent;dy-=h.normal[1]*dent;dz-=h.normal[2]*dent;let rim=Math.exp(-dist/960)*(1-w);dx+=x/35*h.indent*4*rim;dy+=y/25*h.indent*4*rim;dz+=z/32*h.indent*4*rim}let norm=Math.max(1,total),bodyWeight=clamp((16-y)/10,0,1);bodyWeight=bodyWeight*bodyWeight*(3-2*bodyWeight);const body=.25+.75*bodyWeight;
const wobble=grump*Math.sin(now*.039)*.75;
[x,y,z]=rot(x*(1+.105*press*body)+dx/norm*body+wobble,
  y*(1-.13*press)+dy/norm*body+press*2.6,
  z*(1+.075*press*body)+dz/norm*body);let X=Math.round(80+x),Y=Math.round(80+y);let shade=clamp(.965+z*.00145,.915,1.025);
const ax=Math.abs(p[0]+2.5), brow=grump*smooth(15,21,p[2])*smooth(6,9,ax)*(1-smooth(15,18,ax))*(1-smooth(.55,1.85,Math.abs(p[1]-(7.4+(14-ax)*.35))));
const faceDot=p[3]<85&&p[2]>0, ink=Math.max(0,brow*.84);
for(let yy=Y-(p[3]<85?0:1);yy<=Y+1;yy++)for(let xx=X-(p[3]<85?0:1);xx<=X+1;xx++){if(xx<0||xx>=160||yy<0||yy>=160)continue;let a=yy*160+xx;let priority=z+(faceDot?1.2:0);if(priority<depth[a])continue;depth[a]=priority;pick[a]=i;let k=a*4;im.data[k]=(p[3]*(1-ink)+53*ink)*shade;im.data[k+1]=(p[4]*(1-ink)+37*ink)*shade;im.data[k+2]=(p[5]*(1-ink)+42*ink)*shade;im.data[k+3]=255}}rc.putImageData(im,0,0);ctx.imageSmoothingEnabled=false;ctx.drawImage(raster,cx-80*scale,cy-80*scale,160*scale,160*scale)}window.drawFrogToys?.(now);requestAnimationFrame(render)}requestAnimationFrame(render);
window.roundDebug={state:()=>({ready,yaw,pitch,puff,hands:hands.size,tails:tails.length,points:current.length,press,grump,gesture,bodyHands:[...hands.values()].filter(h=>h.at).length}),start,move,end};






