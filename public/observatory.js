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
  const bar=document.createElement('div')
  bar.className='trails'
  bar.setAttribute('role','group')
  bar.setAttribute('aria-label','산책과 마을')
  shell.querySelector('header').after(bar)
  const title=shell.querySelector('header span')
  const modes={play:'모찌 산책',letters:'별빛 편지',map:'횡단선',notes:'수첩',home:'내 마을'}
  let play,home,active,ready
  const dateKey='teumbyeol.walk.days'
  function walkDays(){
    try{
      const days=JSON.parse(localStorage.getItem(dateKey)||'[]')
      return Array.isArray(days)?days.filter(x=>typeof x==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(x)):[]
    }catch{return []}
  }
  function recordDay(){
    const today=new Date(Date.now()+32400000).toISOString().slice(0,10)
    const dates=walkDays()
    if(!dates.includes(today)){
      try{localStorage.setItem(dateKey,JSON.stringify([today,...dates].slice(0,3660)))}catch{}
    }
  }
  function select(mode){
    active=mode
    for(const b of bar.children)b.setAttribute('aria-pressed',String(b.dataset.mode===mode))
    title.textContent={play:'꿈의 궤도',letters:'여섯 조각의 편지',map:'틈별 횡단선',notes:'산책 수첩',home:'내 마을'}[mode]
    shell.classList.toggle('walk',mode==='play')
    if(play)play.hidden=mode!=='play'
    if(home)home.hidden=mode==='play'
  }
  function makeFrame(label){
    const frame=document.createElement('iframe')
    frame.title=label
    frame.addEventListener('load',()=>{
      const doc=frame.contentDocument
      doc?.addEventListener('keydown',e=>{if(e.key==='Escape')shell.close()})
    })
    return frame
  }
  function enterWalk(){
    if(!play){
      const frame=play=makeFrame('모찌와 산책하기')
      frame.onload=()=>{
        const doc=frame.contentDocument
        if(!doc||frame!==play)return
        doc.querySelector('a[href="../"]')?.addEventListener('click',e=>{e.preventDefault();shell.close()})
        let origin
        doc.addEventListener('pointerdown',e=>{
          if(active==='play'&&!e.target.closest('button,a,input,select'))origin=[e.clientX,e.clientY]
        },true)
        doc.addEventListener('pointermove',e=>{
          if(origin&&active==='play'&&Math.hypot(e.clientX-origin[0],e.clientY-origin[1])>8){
            origin=null
            recordDay()
          }
        },true)
        for(const type of ['pointercancel','pointerup'])doc.addEventListener(type,()=>{origin=null},true)
        doc.addEventListener('keydown',e=>{
          if(/^(Arrow(Left|Right|Down|Up)|[wasd])$/i.test(e.key)&&active==='play')recordDay()
        })
        if(active==='play')frame.focus()
      }
      frame.src='walk/'
      shell.append(frame)
    }
    select('play')
    play.focus()
    play.contentWindow?.dispatchEvent(new Event('resize'))
  }
  async function mount(frame){
    const response=await fetch('habitat.txt?v=17')
    if(!response.ok)throw Error()
    const html=await response.text()
    if(frame!==home)return
    await new Promise((resolve,reject)=>{
      frame.onload=()=>frame.openPanel?resolve():reject(Error('panel'))
      frame.srcdoc=html
      shell.append(frame)
    })
  }
  async function visit(mode){
    if(!shell.open)shell.showModal()
    if(mode==='play'){enterWalk();return}
    select(mode)
    if(!home){
      home=makeFrame('마을과 산책 수첩')
      home.dataset.orbitPanel='village'
      home.walkDays=walkDays
      home.addEventListener('trail-view',e=>{
        if(e.target!==home||active==='play'||!home.dataset.started)return
        if(e.detail==='play')enterWalk()
        else if(Object.hasOwn(modes,e.detail))select(e.detail)
      })
      ready=mount(home)
    }
    const frame=home
    if(!frame.openPanel)title.textContent='별길을 여는 중…'
    try{
      await ready
      if(frame!==home||active!==mode||!shell.open)return
      frame.dataset.started='yes'
      select(mode)
      frame.openPanel(mode)
      frame.focus()
    }catch{
      if(frame!==home)return
      frame.remove();home=null
      if(active!=='play')title.textContent='메뉴를 다시 눌러 줘'
    }
  }
  for(const [mode,label] of Object.entries(modes)){
    const b=document.createElement('button')
    b.textContent=label
    b.dataset.mode=mode
    b.onclick=()=>visit(mode)
    bar.append(b)
  }
  shell.addEventListener('close',()=>{
    play?.remove();home?.remove()
    ready=home=play=active=null
  })
  village.onclick=()=>visit('home')
  $('.walk-link').onclick=e=>{e.preventDefault();visit('play')}
})()
