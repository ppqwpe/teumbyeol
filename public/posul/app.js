(() => {
'use strict';
const canvas=document.querySelector('#scene'),ctx=canvas.getContext('2d'),hint=document.querySelector('#hint'),mood=document.querySelector('#mood');
const W=480,H=320,source=document.createElement('canvas'),sc=source.getContext('2d',{willReadFrequently:true});
let faceBase,eyes=[];let coat,offsets=new Int16Array(128);
let pixels,sw=128,sh=80,cx=112,cy=110,ready=false,last=0,frame=0,energy=0,petting=0,total=0,heartAt=0,head=0,headV=0,press=0,pressV=0,day=false,auto=false,autoPhase=0,soundOn=false,audio,purrGain;
let pointer={x:-100,y:-100,down:false,inside:false,id:null,lastX:0,lastY:0},contactX=.3,hold=0,stars=[],hearts=[],lastMood='';
let seed=197;const rand=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296};for(let i=0;i<48;i++)stars.push({x:rand()*W,y:rand()*H,z:rand(),phase:rand()*6.28});
const img=new Image();img.onload=()=>{const scan=document.createElement('canvas');scan.width=img.width;scan.height=img.height;const c=scan.getContext('2d');c.drawImage(img,0,0);const a=c.getImageData(0,0,img.width,img.height).data;let x0=img.width,y0=img.height,x1=0,y1=0;for(let y=0;y<img.height;y++)for(let x=0;x<img.width;x++)if(a[(y*img.width+x)*4+3]>100){x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y)}sh=Math.round(sw*(y1-y0+1)/(x1-x0+1));source.width=sw;source.height=sh;sc.imageSmoothingEnabled=false;sc.translate(sw,0);sc.scale(-1,1);sc.drawImage(img,x0,y0,x1-x0+1,y1-y0+1,0,0,sw,sh);pixels=sc.getImageData(0,0,sw,sh).data;cy=222-sh*2;coat=new PixelCoat(pixels,sw,sh);faceBase=sc.getImageData(0,0,sw,sh);sc.setTransform(1,0,0,1,0,0);
const seen=new Set();for(let y=0;y<sh;y++)for(let x=0;x<sw*.6;x++){let id=y*sw+x,j=id*4;if(seen.has(id)||pixels[j+3]<128||pixels[j]>85||pixels[j+1]>85||pixels[j+2]>85)continue;let todo=[[x,y]],pts=[];seen.add(id);while(todo.length){let [a,b]=todo.pop();pts.push([a,b]);for(let [u,v]of [[a-1,b],[a+1,b],[a,b-1],[a,b+1]]){let n=v*sw+u,k=n*4;if(u<0||v<0||u>=sw||v>=sh||seen.has(n)||pixels[k+3]<128||pixels[k]>85||pixels[k+1]>85||pixels[k+2]>85)continue;seen.add(n);todo.push([u,v])}}if(pts.length>=5)eyes.push(pts)}eyes.sort((a,b)=>b.length-a.length);eyes=eyes.slice(0,2);ready=true;document.querySelector('#loading').hidden=true;document.querySelector('#loading').style.display='none';};img.onerror=()=>{document.querySelector('#loading').textContent='포슬냥을 불러오지 못했어. 새로고침해 줘.'};img.src='posul.png';
function point(e){const r=canvas.getBoundingClientRect();return{x:(e.clientX-r.left)*W/r.width,y:(e.clientY-r.top)*H/r.height}}
function hit(x,y){if(!ready)return false;const ix=Math.floor((x-cx)/2),iy=Math.floor((y-cy)/2);if(ix<0||ix>=sw||iy<0||iy>=sh)return false;return pixels[(iy*sw+ix)*4+3]>90}
function updatePointer(e){const p=point(e);pointer.x=p.x;pointer.y=p.y;pointer.inside=true;return p}
function stroke(x,y,dist,dx=0,dy=0){if(!hit(x,y))return false;window.petCare?.pet();coat.comb((x-cx)/2,(y-cy)/2,dx/2,dy/2);contactX=Math.max(0,Math.min(1,(x-cx)/(sw*2)));petting=Math.min(1,petting+Math.min(dist,12)*.065);energy=Math.min(1,energy+dist*.0009);total+=dist;hold=0;if(total-heartAt>140){heartAt=total;heart(x,y-12)}return true}
canvas.addEventListener('pointerdown',e=>{if(pointer.id!==null)return;const p=updatePointer(e);if(!hit(p.x,p.y))return;auto=false;canvas.setPointerCapture(e.pointerId);pointer.id=e.pointerId;pointer.down=true;pointer.lastX=p.x;pointer.lastY=p.y;contactX=(p.x-cx)/(sw*2);petting=.5;hold=0;audioStart();e.preventDefault()});
canvas.addEventListener('pointermove',e=>{if(pointer.id!==null&&e.pointerId!==pointer.id)return;const wasInside=pointer.inside,oldX=pointer.x,oldY=pointer.y,p=updatePointer(e);if(pointer.down||(e.pointerType==='mouse'&&wasInside&&hit(oldX,oldY))){const dist=Math.hypot(p.x-oldX,p.y-oldY);if(dist<180)stroke(p.x,p.y,dist,p.x-oldX,p.y-oldY);}pointer.lastX=p.x;pointer.lastY=p.y;});
function release(e){if(e&&pointer.id!==null&&e.pointerId!==pointer.id)return;pointer.down=false;pointer.id=null;hold=0;auto=false;}
canvas.addEventListener('pointerup',release);canvas.addEventListener('pointercancel',release);canvas.addEventListener('lostpointercapture',release);canvas.addEventListener('pointerleave',()=>{if(!pointer.down)pointer.inside=false});window.addEventListener('blur',()=>{release();pointer.inside=false});document.addEventListener('visibilitychange',()=>{if(document.hidden){release();if(purrGain)purrGain.gain.value=0}});
function startAuto(){if(!ready)return;auto=true;autoPhase=0;audioStart();}
document.querySelector('#pet').addEventListener('click',startAuto);document.querySelector('#groom').onclick=startAuto;document.querySelector('#smooth').onclick=()=>coat?.reset();
canvas.addEventListener('keydown',e=>{if(e.code==='Space'){e.preventDefault();if(!e.repeat)startAuto()}});canvas.addEventListener('keyup',e=>{if(e.code==='Space'){e.preventDefault();auto=false;pointer.inside=false}});
document.querySelector('#night').onclick=e=>{day=!day;document.body.classList.toggle('day',day);e.currentTarget.setAttribute('aria-pressed',String(!day));e.currentTarget.setAttribute('aria-label',day?'배경을 어둡게 바꾸기':'배경을 밝게 바꾸기');e.currentTarget.innerHTML=day?'낮빛 <span>☀</span>':'밤빛 <span>☾</span>'};
document.querySelector('#sound').onclick=e=>{soundOn=!soundOn;audioStart();e.currentTarget.setAttribute('aria-pressed',String(soundOn));e.currentTarget.setAttribute('aria-label',soundOn?'골골 소리 끄기':'골골 소리 켜기');e.currentTarget.innerHTML=soundOn?'소리 켬 <span>♫</span>':'소리 끔 <span>♩</span>'};
function audioStart(){if(!soundOn)return;try{if(!audio){audio=new(window.AudioContext||window.webkitAudioContext)();purrGain=audio.createGain();purrGain.gain.value=0;purrGain.connect(audio.destination);const size=audio.sampleRate*2,b=audio.createBuffer(1,size,audio.sampleRate),arr=b.getChannelData(0);let brown=0;for(let i=0;i<size;i++){brown=(brown+(Math.random()*2-1)*.04)/1.02;arr[i]=brown*3}const n=audio.createBufferSource();n.buffer=b;n.loop=true;const filter=audio.createBiquadFilter();filter.type='lowpass';filter.frequency.value=260;n.connect(filter);const pulse=audio.createGain();pulse.gain.value=.45;filter.connect(pulse);pulse.connect(purrGain);const o=audio.createOscillator(),g=audio.createGain();o.frequency.value=25;g.gain.value=.32;o.connect(g);g.connect(pulse.gain);o.start();n.start();}if(audio.state==='suspended')audio.resume().catch(()=>{});}catch{soundOn=false;document.querySelector('#sound').textContent='소리 사용 불가';}}
function heart(x,y){hearts.push({x,y,age:0,dx:(rand()-.5)*12});if(hearts.length>8)hearts.shift()}
function drawHeart(x,y,alpha){ctx.save();ctx.globalAlpha=alpha;ctx.fillStyle=day?'#ad779b':'#c5a2c7';const rows=['0110110','1111111','1111111','0111110','0011100','0001000'];rows.forEach((r,j)=>[...r].forEach((v,i)=>{if(v==='1')ctx.fillRect(Math.round(x)+i,Math.round(y)+j,1,1)}));ctx.restore()}
function hand(x,y,active){ctx.save();ctx.translate(Math.round(x),Math.round(y));ctx.globalAlpha=active?.95:.65;ctx.fillStyle='#746576';ctx.fillRect(-4,-7,8,10);ctx.fillRect(-6,-3,3,6);ctx.fillRect(-3,-9,2,5);ctx.fillRect(0,-10,2,5);ctx.fillRect(3,-8,2,5);ctx.fillRect(-2,3,6,4);ctx.fillStyle='#e0c8c9';ctx.fillRect(-3,-6,6,8);ctx.fillRect(-5,-2,3,4);ctx.fillRect(-2,-8,1,4);ctx.fillRect(1,-9,1,4);ctx.fillRect(3,-7,1,4);ctx.fillRect(-1,2,4,4);ctx.restore()}
function render(time){requestAnimationFrame(render);const dt=Math.min((time-last)/1000||.016,.04);last=time;frame++;const t=time*.001;ctx.clearRect(0,0,W,H);ctx.imageSmoothingEnabled=false;
for(const s of stars){ctx.fillStyle=day?'#a99bac':'#9c86ab';ctx.globalAlpha=(.12+.13*Math.sin(t*.3+s.phase))*(s.z+.3);ctx.fillRect(Math.floor(s.x),Math.floor(s.y),s.z>.9?2:1,1)}ctx.globalAlpha=1;
if(!ready)return;
const care=window.petCare?.state();sc.putImageData(faceBase,0,0);
if(care?.blink){for(const eye of eyes){const xs=eye.map(p=>p[0]),ys=eye.map(p=>p[1]),x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys);for(const [x,y]of eye){const k=(Math.max(0,y0-2)*sw+x)*4;sc.fillStyle=`rgb(${pixels[k]},${pixels[k+1]},${pixels[k+2]})`;sc.fillRect(x,y,1,1)}sc.fillStyle='#393439';sc.fillRect(x0,y1,x1-x0+1,1)}}
if(care?.action==='play'){energy=Math.max(.65,energy);head=Math.max(head,.25);const tx=cx+20+Math.sin(t*2)*32,ty=cy+sh*2+14;ctx.fillStyle='#d4bf8c';ctx.fillRect(Math.round(tx),Math.round(ty),8,4);ctx.fillRect(Math.round(tx)+2,Math.round(ty)-2,4,8)}
if(care?.action==='feed'){ctx.fillStyle='#c8b096';ctx.fillRect(cx+38,cy+sh*2+8,28,5);ctx.fillStyle='#d6c696';for(let k=0;k<3;k++)ctx.fillRect(cx+42+k*7,cy+sh*2+3+(Math.floor(t*4)%2),4,4);head=Math.sin(t*8)*.35+.5}
if(care?.sleeping){energy=Math.max(energy,.4);ctx.fillStyle='#a5a2ba';ctx.fillRect(cx+20,cy-8+Math.round(Math.sin(t)*3),5,2)}
if(auto){autoPhase+=dt;const phase=(autoPhase%1.7)/1.7;const px=cx+sw*2*(.18+phase*.57),py=cy+sh*2*.58;coat.comb((px-cx)/2,(py-cy)/2,dt*32,0);pointer.x=px;pointer.y=py;pointer.inside=true;contactX=.18+phase*.57;petting=1;energy=Math.min(1,energy+dt*.13);total+=dt*70;if(total-heartAt>140){heartAt=total;heart(px,py-20)}if(autoPhase>5.1){auto=false;pointer.inside=false;}}
const touching=pointer.down&&hit(pointer.x,pointer.y);if(touching)hold+=dt;else hold=0;
petting=Math.max(0,petting-dt*1.3);energy=Math.max(0,energy-dt*.012);
if(touching)coat.press((pointer.x-cx)/2,(pointer.y-cy)/2,dt);const groomed=coat.surface(source,dt);
// One unwarped sprite, integer scale; only local pixel-frame stamps change.
ctx.drawImage(groomed,cx,cy,sw*2,sh*2);
// Soft little dust puffs are outside the silhouette, never pasted over the face.
if(energy>.45){ctx.fillStyle=day?'#a58da9':'#9d85aa';ctx.globalAlpha=.25+.15*Math.sin(t*2);ctx.fillRect(cx+sw*2+10,cy+sh*1.2,3,1);ctx.fillRect(cx+sw*2+15,cy+sh*1.2-4,1,2);ctx.globalAlpha=1}
for(let i=hearts.length-1;i>=0;i--){const h=hearts[i];h.age+=dt;if(h.age>1.8){hearts.splice(i,1);continue}drawHeart(h.x+h.dx*h.age,h.y-h.age*18,Math.min(1,(1.8-h.age)*1.5))}
if(pointer.inside)hand(pointer.x,pointer.y,touching||auto);
const state=hold>1?'손에 기대는 중':petting>.3?(contactX<.42?'머리 쓰담, 골골골':'등 쓰담, 포슬포슬'):energy>.6?'완전히 편해졌어':energy>.2?'조금 더 가까워졌어':'느긋한 밤';if(state!==lastMood){mood.textContent=state;lastMood=state;}
hint.textContent=touching&&hold>.4?'손바닥 아래 털이 눌려요. 놓으면 천천히 포슬포슬.':coat.state().active>15?'쓰다듬은 방향으로 털이 누웠어요. 반대로도 쓸어 봐.':'이마와 등을 쓸어 봐. 손길을 따라 털결이 바뀌어요.';
if(purrGain){const volume=soundOn&&!document.hidden?(.012+energy*.08)*(petting>.1||hold>.3?1:.28):0;purrGain.gain.setTargetAtTime(volume,audio.currentTime,.12)}
}
requestAnimationFrame(render);
// Read-only diagnostics for checking touch, release and asset loading.
window.posulStatus=()=>({ready,sw,sh,energy,total,petting,holding:pointer.down,auto,soundOn,audioState:audio?.state||'not-started',hearts:hearts.length,coat:coat?.state()});
})();

