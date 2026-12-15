(()=>{
  const $=s=>document.querySelector(s)
  function pixel(rows,size){
    const c=document.createElement('canvas');c.width=c.height=16;c.style.width=size+'px';c.style.height=size+'px'
    c.setAttribute('aria-hidden','true')
    const g=c.getContext('2d'),colors=['','#18182e','#fff0bf','#f1ae79','#c6b0fe','#8871c7','#aff1d2','#5c9f9b','#f796b1','#f6e5ff','#8bcaf2']
    rows.forEach((line,y)=>[...line].forEach((ch,x)=>{if(ch!=='.'){g.fillStyle=colors[parseInt(ch,16)];g.fillRect(x,y+1,1,1)}}))
    return c
  }
  const planet=['.............2','......6666..222','....66667777.2','...669666677','...666667667722','..66667777722.3','..667777222773','..67722227777','..22227777777','22.777777775','3..77777755','.33..55555']
  const drawings={
    drift:planet,
    atlas:['..22222..44444','.23333222455554','.23999324599954','.23999324599954','.23333324555554','.23999324599954','.23333324555554','.23333324555554','.22222244544444','.35555522255555','.......44'],
    village:['.......22','......2332','.....288882','....28888882','...2888888882','..288888888882','.23333333333332','...2222222222','...2772333272','...2662373262','...2222373222','...3333773333','..666666666666'],
    favorites:['...888....888','..89988..88888','.89988888888888','.89888888888888','.88888888888883','..888888888883','...8888888883','....88888883','.....888883','......8883','.......83'],
    collection:['....88....88','...8228..8228','....88888888','.66666888866666','.66666888866666','.77777888877777','..666688886666','..699688886666','..666688886666','..666688886666','..777788887777'],
    walk:['......222','.....26662','....266662','....266662','....26662','....26662','....266662','...22666662','..2666666662','.266666666662','.777777777777']
  }
  $('.brand').prepend(pixel(planet,40))
  for(const id of ['drift','atlas','favorites','collection'])$('#'+id+' svg').replaceWith(pixel(drawings[id],28))
  const village=document.createElement('button');village.id='village';village.innerHTML='<span>내 마을</span>';village.prepend(pixel(drawings.village,28));$('#favorites').before(village)
  $('.walk-link').replaceChildren(pixel(drawings.walk,22),'산책하기')
  const shell=document.createElement('dialog');shell.className='observatory';shell.setAttribute('aria-label','틈별 마을과 산책')
  shell.innerHTML='<header><span></span><button>← 우주로</button></header>'
  document.body.append(shell)
  const routes=shell.cloneNode(true);routes.id='routes';routes.setAttribute('aria-label','항해할 곳');routes.querySelector('span').textContent='어디로 갈까?';routes.insertAdjacentHTML('beforeend','<div id="stops"></div>');document.body.append(routes)
  for(const el of [routes,shell]){
    el.querySelector('button').onclick=()=>el.close()
    el.onclick=e=>{if(e.target===el)el.close()}
    el.addEventListener('close',()=>{el.querySelector('iframe')?.remove();window.dispatchEvent(new Event('resume-sky'))})
  }
  let data
  const place=$('#place');place.title='지역 이동';place.setAttribute('aria-label','항해할 곳 선택')
  place.onclick=async()=>{
    if(!data)data=await fetch('catalog.json').then(r=>r.json())
    $('#stops').replaceChildren()
    for(const [i,r] of data.regions.entries()){
      let b=document.createElement('button'),im=new Image;im.src=data.planets[i].src;im.alt='';b.append(im,r.name)
      b.onclick=()=>{routes.close();window.dispatchEvent(new CustomEvent('orbit-route',{detail:i}))};$('#stops').append(b)
    }
    routes.showModal()
  }
  async function visit(walk){
    const frame=document.createElement('iframe')
    frame.title=walk?'꿈의 궤도 산책':'내 마을'
    shell.classList.toggle('walk',walk);shell.querySelector('span').textContent=frame.title
    shell.append(frame);shell.showModal()
    frame.onload=()=>{
      const doc=frame.contentDocument
      if(!doc)return
      doc.addEventListener('keydown',e=>{if(e.key==='Escape')shell.close()})
      if(!walk && doc.querySelector('#app')){
        const nav=doc.querySelector('nav')
        nav.addEventListener('click',e=>{
          if(!e.target.closest('button'))return
          nav.querySelector('[aria-current]')?.removeAttribute('aria-current')
          e.target.closest('button').setAttribute('aria-current','page')
          frame.contentWindow.scrollTo(0,0)
        })
      }
      if(walk)doc.querySelector('a[href="../"]')?.addEventListener('click',e=>{e.preventDefault();shell.close()})
    }
    if(walk){frame.src='walk/';return}
    try{
      const response=await fetch('habitat.txt?v=15')
      if(!response.ok)throw Error()
      frame.srcdoc=await response.text()
    }catch{shell.querySelector('span').textContent='마을 연결이 잠시 끊겼어. 다시 열어 줘.'}
  }
  village.onclick=()=>visit(false)
  $('.walk-link').onclick=e=>{e.preventDefault();visit(true)}
})()
