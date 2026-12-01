/* Shared, local-only care. Absence never causes illness or loss of friendship. */
(()=>{'use strict';
const frog=!!document.querySelector('#world'),name=frog?'왹구리':'포슬냥',key='teum-care-'+(frog?'frog':'posul');
const clamp=n=>Math.max(0,Math.min(100,n));let saved;try{saved=JSON.parse(localStorage.getItem(key))}catch{}
const defaults={food:72,rest:75,comfort:65,bond:0,born:Date.now(),at:Date.now(),sleeping:false,memories:[],days:[]};
const s={...defaults,...saved};for(const k of ['food','rest','comfort','bond'])if(!Number.isFinite(s[k]))s[k]=defaults[k];
s.at=Number.isFinite(s.at)?s.at:Date.now();s.sleeping=s.sleeping===true;for(const k of ['food','rest','comfort'])s[k]=clamp(s[k]);s.bond=Math.max(0,s.bond);s.memories=Array.isArray(s.memories)?s.memories.filter(m=>m&&typeof m.text==='string'&&Number.isFinite(m.at)):[];s.days=Array.isArray(s.days)?s.days.filter(d=>typeof d==='string'):[];
let action='',until=0,last=Date.now(),lastPet=0,saveAt=0;
const panel=document.createElement('section');panel.id='care';panel.innerHTML=`<div class="care-top"><span id="care-day"></span><button id="care-memory">함께한 순간</button></div><p id="care-message" role="status"></p><div class="care-needs"></div><div class="care-actions"><button data-care="feed">간식 주기</button><button data-care="play">놀아주기</button><button data-care="sleep">재우기</button></div><dialog id="care-album"><h2>우리의 작은 기록</h2><ul></ul><button id="care-close">닫기</button></dialog>`;document.body.append(panel);
function store(){s.at=Date.now();try{localStorage.setItem(key,JSON.stringify(s))}catch{}}
function memory(id,text){if(s.memories.some(m=>m.id===id))return;s.memories.unshift({id,text,at:Date.now()});s.memories=s.memories.slice(0,30)}
function advance(seconds){const hours=Math.min(8,Math.max(0,seconds)/3600);s.food=clamp(Math.max(25,s.food-hours*3));s.rest=clamp(s.rest+hours*(s.sleeping?24:-2));s.comfort=clamp(Math.max(30,s.comfort-hours*1.5));}
advance((Date.now()-s.at)/1000);const today=new Date().toLocaleDateString('en-CA');if(!s.days.includes(today))s.days.push(today);memory('meet',name+(frog?'와':'과')+' 처음 만난 날');
function doAction(a){if(!['feed','play','sleep'].includes(a))return;state();if(['feed','play'].includes(action)&&performance.now()<until)return;if(a!=='sleep')s.sleeping=false;
action=a;until=performance.now()+(a==='feed'?4200:a==='play'?6500:1200);
if(a==='feed'){s.food=clamp(s.food+18);s.bond+=1;memory('feed','처음 간식을 나눠 먹었어');}
if(a==='play'){s.comfort=clamp(s.comfort+15);s.rest=clamp(s.rest-3);s.bond+=2;memory('play',frog?'함께 놀며 볼을 빵빵하게 부풀렸어':'작은 별을 한참 눈으로 쫓았어');}
if(a==='sleep'){s.sleeping=!s.sleeping;action=s.sleeping?'sleep':'wake';memory('sleep','옆에서 안심하고 잠들었어');}
window.dispatchEvent(new CustomEvent('petcareaction',{detail:action}));store();render();}
function pet(){if(Date.now()-lastPet<1600)return;lastPet=Date.now();s.comfort=clamp(s.comfort+1);s.bond+=.15;memory('pet','처음으로 손길에 기대었어');if(!s.sleeping&&!action){action='pet';until=performance.now()+2200;}render();}
function state(){const now=performance.now();if(now>until)action='';return{...s,action,sleeping:s.sleeping,blink:s.sleeping||((now%5700)>5480)||action==='pet',progress:action?Math.max(0,1-(until-now)/(action==='play'?6500:4200)):0,name};}
function render(){const p=state();document.querySelector('#care-day').textContent=`함께한 ${s.days.length}일 · ${s.bond<10?'알아가는 사이':s.bond<35?'익숙한 손길':'마음을 놓는 사이'}`;
const text=s.sleeping?'안심하고 새근새근. 옆에 있어 줘.':action==='feed'?'작게 냠냠… 조금씩 맛보는 중':action==='play'?(frog?'같이 놀아서, 기분 좋은 볼 빵빵':'작은 별을 발견했어. 꼬리가 먼저 반응해'):action==='pet'?'익숙한 손길에 눈이 스르르':action==='wake'?'기지개를 켜고, 네가 왔는지 살펴봐':s.food<45?'간식을 조금 먹고 싶어':s.rest<40?'이제 조용히 쉬고 싶어':s.comfort<45?'오늘은 같이 조금 놀고 싶어':'급할 것 없이, 오늘도 같이 있어.';
document.querySelector('#care-message').textContent=text;
document.querySelector('.care-needs').innerHTML=[['배부름',s.food],['기운',s.rest],['편안함',s.comfort]].map(([label,n])=>`<span>${label}<meter min="0" max="100" value="${n}" aria-label="${label}"></meter></span>`).join('');
panel.querySelector('[data-care="sleep"]').textContent=s.sleeping?'살며시 깨우기':'재우기';for(const b of panel.querySelectorAll('[data-care]'))b.disabled=['feed','play'].includes(action);
document.body.classList.toggle('pet-sleeping',s.sleeping);}
panel.querySelectorAll('[data-care]').forEach(b=>b.onclick=()=>doAction(b.dataset.care));
const dialog=panel.querySelector('dialog');panel.querySelector('#care-memory').onclick=()=>{dialog.querySelector('ul').replaceChildren(...s.memories.map(m=>{const li=document.createElement('li');li.textContent=new Date(m.at).toLocaleDateString('ko-KR')+' · '+m.text;return li}));dialog.showModal()};panel.querySelector('#care-close').onclick=()=>dialog.close();
window.petCare={state,act:doAction,pet};setInterval(()=>{const now=Date.now();const day=new Date(now).toLocaleDateString('en-CA');if(!s.days.includes(day))s.days.push(day);advance((now-last)/1000);last=now;render();if(now-saveAt>5000){store();saveAt=now}},500);addEventListener('pagehide',store);render();store();
})();
