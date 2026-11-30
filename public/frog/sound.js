// Layered, original Web Audio cues. The first direct gesture unlocks iOS audio.
const cueTimes=Object.create(null);
let soundCount=0,texture=null,bus=null;
try{sound=localStorage.getItem('frog-sound')!=='off'}catch{}
window.unlockFrogAudio=function(){
  if(!sound)return false;
  try{
    const Audio=window.AudioContext||window.webkitAudioContext;
    if(!Audio)return false;
    if(!ac||ac.state==='closed'){
      ac=new Audio();
      bus=ac.createDynamicsCompressor();
      bus.threshold.value=-18;bus.knee.value=18;bus.ratio.value=3;
      bus.connect(ac.destination);texture=null;
    }
    if(ac.state!=='running')ac.resume().catch(()=>{});
    return true;
  }catch{return false}
};
function voice(time,length,start,peak,finish,volume,kind='sine'){
  const o=ac.createOscillator(),g=ac.createGain();
  o.type=kind;o.frequency.setValueAtTime(start,time);
  o.frequency.exponentialRampToValueAtTime(peak,time+length*.26);
  o.frequency.exponentialRampToValueAtTime(finish,time+length);
  g.gain.setValueAtTime(.0001,time);
  g.gain.exponentialRampToValueAtTime(volume,time+Math.min(.020,length*.15));
  g.gain.exponentialRampToValueAtTime(.0001,time+length);
  o.connect(g);g.connect(bus);o.start(time);o.stop(time+length+.01);
}
function squish(time,length,freq,volume){
  if(!texture){
    texture=ac.createBuffer(1,Math.ceil(ac.sampleRate*.28),ac.sampleRate);
    const data=texture.getChannelData(0);let brown=0;
    for(let i=0;i<data.length;i++){brown=(brown+Math.random()*.3-.15)*.83;data[i]=brown*2;}
  }
  const noise=ac.createBufferSource(),f=ac.createBiquadFilter(),g=ac.createGain();
  noise.buffer=texture;f.type='lowpass';f.frequency.setValueAtTime(freq,time);
  f.frequency.exponentialRampToValueAtTime(freq*.46,time+length);
  g.gain.setValueAtTime(.0001,time);g.gain.exponentialRampToValueAtTime(volume,time+.009);
  g.gain.exponentialRampToValueAtTime(.0001,time+length);
  noise.connect(f);f.connect(g);g.connect(bus);noise.start(time);noise.stop(time+length);
}
audio=function(kind='release',strength=1){
  if(!sound)return;
  const now=performance.now(),gap=kind==='rub'?125:kind==='grump'?360:kind==='press'?47:60;
  if(now-(cueTimes[kind]??-1000)<gap||!window.unlockFrogAudio())return;
  try{
    cueTimes[kind]=now;
    const t=ac.currentTime+.008,s=clamp(strength,.23,1);
    if(kind==='press'||kind==='rub'){
      const rub=kind==='rub';
      voice(t,rub?.095:.15,rub?235:155,rub?260:120,82,(rub?.021:.072)*s);
      squish(t,rub?.068:.10,rub?1200:730,(rub?.042:.09)*s);
    }else if(kind==='grump'||kind==='croak'){
      const grumpy=kind==='grump';
      voice(t,.20,grumpy?88:123,grumpy?113:165,65,.069*s,'triangle');
      voice(t+.105,.27,grumpy?79:105,grumpy?96:138,56,.077*s,'triangle');
      squish(t+.11,.105,430,.045*s);
    }else{
      voice(t,.28,105+s*23,260+s*90,87,.085*s);
      voice(t+.023,.15,149,245,117,.028*s,'triangle');
      squish(t,.067,850,.051*s);
    }
    soundCount++;
  }catch{}
};
// Older iOS WebKit may require the end of a real touch for activation.
cv.addEventListener('touchend',()=>{if(ac)window.unlockFrogAudio()},{passive:true});
function showSound(){
  $('#sound').setAttribute('aria-pressed',String(sound));
  $('#sound').textContent=sound?'소리 끄기':'소리 켜기';
}
showSound();
$('#sound').onclick=()=>{
  sound=!sound;showSound();try{localStorage.setItem('frog-sound',sound?'on':'off')}catch{}
  if(sound){window.unlockFrogAudio();audio('press',.75)}
};
window.frogAudioDebug=()=>({enabled:sound,cues:soundCount,state:ac?.state||'idle'});
