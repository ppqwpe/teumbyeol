import { readFileSync } from 'node:fs'
const source=name=>readFileSync(new URL(name,import.meta.url),'utf8')
const run=async parts=>new Function('return (async()=>{\n'+parts.join('\n')+'\n})()')()
const game=["walk","account","sample","orbit","bootstrap"].map(name=>source('../web/'+name+'.js'))
console.log(await run([
`const check=(ok,reason)=>{if(!ok)throw Error(reason)}
let tick,observer,view, nodes={}
const host={dataset:{orbitPanel:"village"},dispatchEvent:e=>view=e.detail,walkDays:()=>["2026-01-01"]}
const window={frameElement:host,scrollTo(){}}
const R=Array.from({length:6},(_,i)=>({name:"R"+i,color:"#ceeeff"}))
const D={icons:[],guides:R.map(r=>r.name)}
const ctx={fillRect(){},fillText(){},drawImage(){}}
class Node {
  constructor(){this.children=[];this.style={}}
  getContext(){return ctx}
  append(...els){this.children.push(...els)}
  prepend(el){this.children.unshift(el);nodes[el.id]=el}
  set innerHTML(v){
    if(this===A){nodes={};this.children=[]}
    for(const m of v.matchAll(/\\bid=["']?([\\w-]+)/g))nodes[m[1]]=new Node()
  }
  querySelector(){return null}
  get isConnected(){return true}
  getBoundingClientRect(){return {width:9,height:8,left:0,top:0}}
}
const A=new Node(),menu=new Node(),F=new Node()
const by=id=>nodes[id],document={querySelector:s=>s==="nav"?menu:s==="form"?by("entry"):by(s.slice(1)),createElement:()=>new Node(),addEventListener(){}}
class MutationObserver{constructor(fn){observer=fn}observe(){}}
class CustomEvent{constructor(k,v){this.detail=v.detail}}
class Image{}
const questionnaire=()=>"",sky=()=>{},setInterval=fn=>{tick=fn},alert=err=>{throw Error(err)}
const localStorage={}, location={protocol:"file:"}
let demo=false
function showHome(){A.innerHTML="<div id=orbit></div>";hub.mount()}
function start(){A.innerHTML="<form id=entry></form>"}
function seeDemo(){demo=true;me=JSON.parse(JSON.stringify(sample6));showHome()}
`,...game,`host.openPanel("notes");observer()
check(view==="notes"&&demo&&nodes.entries.children.length===6,"guest notes")
check(!localStorage.star6,"demo wrote personal state")
demo=false;me=JSON.parse(JSON.stringify(sample6));showHome();observer()
check(view==="home","home")
for(let i=0;i<6;i++){
  host.openPanel("letters",i);observer()
  check(view==="letters","letter route")
  const points=[[2,1],[5,3],[3,6]].map(([x,y],j)=>[(i%2?6-x:x)+(j===0?i%3:0),i>=3?7-y:y])
  for(let [x,y] of [...points,[7,1]]){
    nodes.field.onpointerdown({clientX:x+.5,clientY:y+.5})
    for(let n=0;n<16;n++)tick()
  }
  check(me.bag[i].k===4,"letter "+i)
}
check(me.log.length===7,"ending")
host.openPanel("notes");observer()
check(!A.children.length,"premature bonus")
host.openPanel("map");observer()
hub.map.step(0)
host.openPanel("notes");observer()
host.openPanel("map");observer()
check(hub.map.path.length===1,"pending path")
for(const [x,y] of [...landmarks,landmarks[0]]){
  hub.map.canvas.onclick({clientX:(x+.1)*9/52,clientY:(y+.1)*8/36})
  await nodes.confirmWalk.onclick();observer()
}
check(me.companion.stamps.length===6&&me.companion.stars===17,"stamp rewards")
me=JSON.parse(localStorage.star6);showHome()
host.openPanel("notes");observer()
check(A.children[0]?.textContent.includes("일곱 번째"),"missing final story after reload")
check(nodes.progress.textContent.includes("6/6"),"totals")
return nodes.progress.textContent
`]))
const ui=source('../../public/observatory.js')
const panel=ui.slice(ui.indexOf('  const bar=document'),ui.lastIndexOf('})()'))
console.log(await run([
`const check=(ok,s)=>{if(!ok)throw Error(s)}
const localStorage={getItem:k=>localStorage[k],setItem:(k,v)=>localStorage[k]=v}
const created=[]
class Event{constructor(t){this.type=t}}
class Element{
 constructor(tag){this.tag=tag;this.children=[];this.dataset={};this.handlers={};this.classList={toggle(){}};if(tag==="iframe"){this.contentWindow={dispatchEvent(){}};this.contentDocument=new Element("doc");created.push(this)}}
 setAttribute(k,v){this[k]=v}
 append(e){this.children.push(e);if(e.tag==="iframe"){if(e.srcdoc)e.openPanel=m=>e.last=m;e.onload()}}
 after(){}
 focus(){}
 showModal(){this.open=true}
 querySelector(k){return this[k]??=new Element(k)}
 addEventListener(t,f){(this.handlers[t]??=[]).push(f)}
 fire(t,e){for(const f of this.handlers[t]||[])f(e)}
 remove(){this.removed=true}
}
const document={createElement:t=>new Element(t)}
const shell=new Element("shell"),village={},link={},$=()=>link
const fetch=async()=>({ok:true,text:async()=>"panel"})
`,panel,`await visit('play')
check(created.length===1&&play.src==='walk/'&&!play.hidden,'direct entry')
play.contentDocument.fire('keydown',{key:'ArrowDown'})
play.contentDocument.fire('keydown',{key:'ArrowLeft'})
check(walkDays().length===1,'day deduplication')
await visit('letters')
check(home.last==='letters'&&play.hidden&&!home.hidden,'letters')
await visit('notes')
check(created.length===2&&home.last==='notes','reuse')
home.fire('trail-view',{target:home,detail:'play'})
check(home.hidden&&!play.hidden,'home to walk')
await visit('map')
check(home.last==='map'&&bar.children.length===5,'map')
shell.fire('close')
check(created.every(e=>e.removed),'cleanup')
return "5 modes / 2 frames / 1 date"
`]))
