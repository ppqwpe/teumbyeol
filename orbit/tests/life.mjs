import {readFileSync} from "node:fs";
const read = name => readFileSync(new URL("../web/" + name + ".js", import.meta.url), "utf8");
const fixture = (src)=>[src("sample"),src("lineage").split("let labF")[0],"class ResidentCheckpoint "+src("account").split("class ResidentCheckpoint ")[1].split("function checkpointMenu")[0],src("orbit").split("class PixelStudio")[0],"function localWorld()"+src("village").split("function localWorld()")[1].split("function seeDemo")[0]].join("\n").replaceAll("Date.now()", "now");
console.log(new Function(fixture(read) + `
const assert=(v,m)=>{if(!v)throw Error(m)};
let now=Date.UTC(2026,0,1,14,59),demo=false;

const me=JSON.parse(JSON.stringify(sample6));delete me.world;
const store={getItem(k){return this[k]??null},setItem(k,v){this[k]=v}};
const save=()=>store.setItem("star6",JSON.stringify(me));
const R=Array.from({length:6},(_,i)=>({name:String(i)}));
const life=new PocketWorld(me);
const w=localWorld();
life.perform("feed",{food:0});life.perform("feed",{food:0});
assert(me.companion.close===2,"daily snack");
life.perform("work",{job:2});
now+=120000;life.perform("work",{job:2});
assert(me.companion.stars===11,"KST midnight");
now+=86400000;life.perform("work",{job:2});
assert(me.companion.festival==="밤길 행진","festival");
now+=8*86400000;life.refresh();
assert(me.companion.personality==="모험심" && me.companion.festival==="준비 중","memory");
localWorld();
assert(w.moments.length===72 && Object.values(w.shelters).some(x=>x.visits>=2),"return to shelter");
const count=JSON.stringify(w);localWorld();assert(JSON.stringify(w)===count,"double count");
ResidentCheckpoint.capture(me,store);
const saved=JSON.stringify(me);
life.perform("travel",{route:[0,0]});
assert(JSON.stringify(ResidentCheckpoint.restore(me,store))===saved,"checkpoint");
store.setItem(ResidentCheckpoint.key(me.id),"broken");
let rejected=false;
try{ResidentCheckpoint.restore(me,store)}catch{rejected=true}
assert(rejected && store.star6===saved,"bad restore");
const parentA={f:0,d:Array(10).fill(0),gen:0,id:1};
const parentB={f:0,d:Array(10).fill(1),gen:0,id:2};
const kid=child5(0,parentA,parentB,()=>0.25,1);
assert(kid.side.filter(v=>v===1).length===5 && kid.d.filter(v=>v>=2).length===1,"inheritance");
return "PASS: KST, food, 7-day jobs, personality, 72 hours, shelters, recovery, heredity";
`)());
