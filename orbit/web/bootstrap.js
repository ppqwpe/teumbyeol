const hub = new OrbitHub();
if (offline) {
  try {
    me = JSON.parse(localStorage.star6);
  } catch {}
}
if (me) showHome();
else start();

// The same resident backs the village and both trails in the Pages shell.
if (offline && window.frameElement?.dataset.orbitPanel === "village") {
  const host = window.frameElement;
  const notify = mode => host.dispatchEvent(new CustomEvent("trail-view",{detail:mode}));
  const savedMaps = new WeakMap();
  const lastRegions = new WeakMap();
  const originalWalk = walk;
  walk = function(i = P()?.r ?? 0) {
    if(me) lastRegions.set(me,i);
    originalWalk(i);
    window.scrollTo(0,0);
  };
  function openPanel(mode, index) {
    if(mode === "home") {
      if(me) showHome(); else start();
    } else {
      if(!me) seeDemo();
      if(mode === "letters") walk(index ?? lastRegions.get(me) ?? me.r);
      if(mode === "map") {
        let map = savedMaps.get(me);
        if(!map || !map.path.length) map = new WorldMap(hub);
        map.open();
      }
      if(mode === "notes") renderNotes();
    }
    window.scrollTo(0,0);
  }
  function renderNotes() {
    const pages = R.map((r,i)=>({
      name:r.name, letter:me.bag?.[i]?.k === 4, stamp:me.companion.stamps.includes(i)
    }));
    const total = key => pages.filter(page=>page[key]).length;
    A.innerHTML = '<h1>산책 수첩</h1><p id="progress"></p><section id="skyDays"></section><div id="entries"></div>';
    by("progress").textContent = me.name+"와 함께　·　편지 "+total("letter")+"/6　도장 "+total("stamp")+"/6";
    const days = host.walkDays?.() || [];
    by("skyDays").textContent = days.length ? "모찌 산책을 조작한 날　"+days.length+"일 · 최근 "+days[0] : "모찌 산책에서 방향키를 누르거나 화면을 끌면 날짜가 남아.";
    const echoes = [
      "모찌가 은종에 솜을 넣었다. 달오리가 잠든 쪽으로 지나가야 한대.",
      "왹구리가 이끼 단추를 내 손바닥에 꾹 눌러 줬다. 비가 올 때만 눌리는 초인종이래.",
      "연실을 놓쳤다. 한참 뒤 구름 한 장이 우리 발목에 묶여 왔다.",
      "달오리가 물방울을 뒤집었다. 안에 갇혔던 작은 달이 하늘로 툭 떨어졌다.",
      "모래시계가 멈췄다. 모찌가 내 옆에서 잠들면 꼭 이렇다.",
      "왹구리가 마침표를 반으로 접었다. 내일 이어 쓰려고."
    ];
    pages.forEach(({name,letter,stamp},i)=>{
      const row = document.createElement("section");
      const title = document.createElement("b");
      title.textContent = name+"　"+(letter?"◆":"◇")+" 편지　"+(stamp?"◆":"◇")+" 도장";
      const line = document.createElement("p");
      line.textContent = letter && stamp ? echoes[i] : letter ? "“"+letters[i]+"”　횡단선에서 도장을 받으면 뒷이야기가 열려." : "별빛 세 개를 모아 편지를 찾아봐.";
      const link = document.createElement("button");
      link.textContent = letter && !stamp ? "횡단선으로" : letter ? "편지 다시 보기" : "여기서 걷기";
      link.onclick = ()=>openPanel(letter && !stamp ? "map" : "letters",i);
      row.append(title,line,link);
      by("entries").append(row);
    });
    if(total("stamp") === 6 && total("letter") === 6) {
      const end = document.createElement("section");
      end.textContent = "일곱 번째 편지　✦　집에 도착하니 우편함에 빈 봉투가 있었다. 뒷면에 세 발자국이 나란히 찍혀 있었다. 그 옆엔 내 발 하나 들어갈 자리가 비어 있었다.";
      A.append(end);
    }
  }
  const syncView = () => {
    const mode = by("field") ? "letters" : by("trail") ? "map" : by("entries") ? "notes" : "home";
    if(mode === "map") {
      savedMaps.set(me,hub.map);
      const cancel = by("confirmWalk").nextElementSibling;
      if(cancel)cancel.onclick = ()=>{savedMaps.delete(me);showHome()};
    }
    if(mode === "home" && by("orbit")) {
      const go = A.querySelector('button[onclick="walk()"]');
      if(go) go.onclick = ()=>notify("play");
      if(by("explore")) by("explore").onclick = ()=>openPanel("map");
      if(demo && !by("personal")){
        const join = document.createElement("button");
        join.id = "personal";
        join.textContent = "체험 마치기";
        join.onclick = closeDemo;
        by("orbit").prepend(join);
      }
    }
    nav.hidden = mode !== "home" || !me;
    nav.style.display = nav.hidden ? "none" : "flex";
    if(mode !== "home" && demo) {
      F.textContent = "체험 중 · 편지와 도장은 나가면 사라져. 내 마을에서 친구를 만나면 이 기기에 저장돼.";
      F.style.position = "static";
      if(!by("trialNote")){
        const tip = document.createElement("small");
        tip.id = "trialNote";
        tip.textContent = "체험 중 · 내 마을에서 친구를 만나면 저장할 수 있어.";
        A.prepend(tip);
      }
    } else by("trialNote")?.remove();
    notify(mode);
  };
  new MutationObserver(syncView).observe(A,{childList:true});
  host.openPanel = openPanel;
  syncView();
}
