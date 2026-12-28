let me,
  token = "",
  queue = Promise.resolve(),
  offline = location.protocol === "file:",
  P = () => me;
const nav = document.querySelector("nav"),
  pick = (p, n, a) => a[p.s[n] % a.length],
  day = () => new Date().toLocaleDateString("ko-KR");
async function api(op, d = {}) {
  let a = await (
    await fetch("/" + op, {
      method: "POST",
      headers: { Authorization: token, "Content-Type": "application/json" },
      body: JSON.stringify(d),
    })
  ).json();
  if (a.login && token) {
    resetSession();
    throw Error("접속 시간이 끝났어. 다시 로그인해 줘.");
  }
  if (a.error || a.login) throw Error(a.error || "다시 로그인해 줘.");
  return a;
}
class ResidentCheckpoint {
  static key(id) { return "teumbyeol.checkpoint.v1." + id; }
  static capture(person, store = localStorage) {
    const record = { version: 1, saved: Date.now(), resident: person };
    store.setItem(this.key(person.id), JSON.stringify(record));
    return record.saved;
  }
  static read(person, store = localStorage) {
    const record = JSON.parse(store.getItem(this.key(person.id)));
    if (!record) return null;
    const p = record.resident;
    if (record.version !== 1 || p?.id !== person.id ||
        JSON.stringify(p.s) !== JSON.stringify(person.s) ||
        p.n !== person.n || p.name !== person.name || !Array.isArray(p.log) ||
        !Array.isArray(p.world?.life) || !Array.isArray(p.world?.moments) ||
        !Array.isArray(p.companion?.stamps) || !p.bag)
      throw Error("이 친구의 보관 기록을 확인할 수 없어.");
    return record;
  }
  static restore(person, store = localStorage) {
    const record = this.read(person, store);
    if (!record) throw Error("먼저 기록을 보관해 줘.");
    const current = store.getItem("star6");
    if (JSON.parse(current)?.id !== person.id) throw Error("다른 친구가 열려 있어.");
    store.setItem("teumbyeol.beforeRestore.v1." + person.id, current);
    store.setItem("star6", JSON.stringify(record.resident));
    return record.resident;
  }
}
function checkpointMenu() {
  if (!offline || demo || !me) return;
  A.innerHTML = '<h1>기억 보관함</h1><p>친구의 모습과 생활, 편지, 도장을 이 브라우저에 한 번 보관해. 다시 보관하면 이전 보관본을 바꿔. 계보 연구실, 찜, 모찌 산책 날짜는 따로 남아. 사이트 데이터를 지우면 보관본도 사라져.</p><p id="when"></p><button id="pin">지금 보관</button><button id="restore">보관본으로 돌아가기</button><button onclick="showHome()">내 별</button><p id="state" role="status"></p>';
  const status = by("state");
  const refresh = () => {
    by("restore").disabled = true;
    try {
      const record = ResidentCheckpoint.read(me);
      by("when").textContent = record ? "마지막 보관 · " + new Date(record.saved).toLocaleString("ko-KR") : "아직 보관한 기억이 없어.";
      by("restore").disabled = !record;
    } catch (err) { status.textContent = err.message; }
  };
  by("pin").onclick = () => {
    try { ResidentCheckpoint.capture(me); refresh(); status.textContent = "보관했어."; }
    catch (err) { status.textContent = err.message; }
  };
  by("restore").onclick = () => {
    if (!by("confirmRestore")) {
      const button = document.createElement("button");
      button.id = "confirmRestore";
      button.textContent = "보관 후 생긴 변화가 사라져도 복원하기";
      button.onclick = () => {
        try { me = ResidentCheckpoint.restore(me); hub.map = null; showHome(); }
        catch (err) { status.textContent = err.message; }
      };
      A.append(button);
    }
  };
  refresh();
}
function save() {
  if (demo) return;
  if (offline) {
    try {
      localStorage.star6 = JSON.stringify(me);
    } catch {
      F.textContent = "임시 체험 중 · 저장 불가";
    }
    return;
  }
  let p = me,
    progress = JSON.parse(
      JSON.stringify({ bag: p.bag, vis: p.vis, log: p.log }),
    );
  queue = queue
    .then(async () => {
      p.rev = (await api("save", { rev: p.rev, progress })).rev;
    })
    .catch((e) => (F.textContent = "저장 실패 · " + e.message));
}
function start() {
  nav.hidden = true;
  nav.style.display = "none";
  A.innerHTML =
    '<section><small>TEUMBYEOL　/　첫 접촉</small><h1>네 쪽에서도 내가 보여?</h1><canvas width=180 height=86></canvas><p>지구에서 네가 눈을 뜬 날, 여기서도 누군가 깨어났어.</p><button onclick="hub.toggleLanguage()">한국어 / English</button><button class=on style="width:100%" onclick="seeDemo()">7일간의 체험 마을 둘러보기　→</button><form id=entry>' +
    questionnaire() +
    '<input placeholder="지구인 별칭" required name=n pattern="[가-힣a-zA-Z0-9_]{1,16}">' +
    (offline
      ? "<button class=on>친구 만나기</button><p>한 기기 체험판 · 전 세계 중복 방지 기능은 없어. 서버판은 같은 데이터베이스 안에서 중복을 막아.</p>"
      : '<input name=p type=password minlength=8 required placeholder="암호 10자 이상"><button class=on value=join>처음 발견</button><button value=login>로그인</button><p>기존 회원은 별칭과 암호만 확인해. 위 답은 첫 발견에만 쓰여.</p>') +
    '</form><button onclick="compare()">원본과 자손 비교</button><button class=on onclick="family()">계보 연구실</button></section>';
  sky(null);
  document.querySelector("form").onsubmit = async (e) => {
    e.preventDefault();
    let f = e.target,
      n = f.elements.n.value,
      answers = [0, 1, 2].map((i) => +f.elements["ans" + i].value);
    try {
      if (offline) {
        let s = await offlineGene(
          n,
          answers,
          Array.from(crypto.getRandomValues(new Uint8Array(16))).join("-"),
        );
        me = {
          n,
          s,
          r: s[0] % 6,
          name:
            "보루모도아누해소비토포"[s[1] % 11] +
            "리솔미롱울루콩몽밤별비"[s[2] % 11],
          id: s
            .slice(0, 8)
            .map((v) => v.toString(16).padStart(2, "0"))
            .join(""),
          friends: [],
          events: [],
          village: 0,
          bag: {},
          vis: [],
          log: [],
        };
        save();
      } else {
        me = await api(e.submitter?.value || "login", {
          alias: n,
          answers,
          password: f.elements.p.value,
        });
        token = me.token;
      }
      showHome();
    } catch (e) {
      alert(e.message);
    }
  };
}
function accountSettings() {
  A.innerHTML = '<h1>암호 바꾸기</h1><form id="credentials"><input name="current" type="password" autocomplete="current-password" placeholder="현재 암호" required maxlength="128"><input name="replacement" type="password" autocomplete="new-password" placeholder="새 암호 10~128자" minlength="10" maxlength="128" required><input name="repeat" type="password" autocomplete="new-password" placeholder="새 암호 확인" required><p>변경하면 모든 기기에서 로그아웃돼.</p><button class="on">암호 변경</button><button type="button" onclick="showHome()">취소</button><p role="status" id="result"></p></form>';
  by("credentials").onsubmit = async e => {
    e.preventDefault();
    const fields = e.target.elements, status = by("result");
    const replacement = fields.replacement.value;
    if (replacement !== fields.repeat.value) {
      status.textContent = "새 암호가 서로 달라.";
      return;
    }
    try {
      await queue;
      await api("rotate", {current: fields.current.value, replacement});
      resetSession();
      F.textContent = "암호를 바꿨어. 새 암호로 로그인해 줘.";
    } catch (err) { status.textContent = err.message; }
  };
}
function resetSession() {
  me = null;
  hub.map = null;
  hub.local = null;
  hub.studio = new PixelStudio(hub);
  F.textContent = "";
  window.webkit?.messageHandlers?.resident?.postMessage("clear");
  owner5 = null;
  token = "";
  start();
}
async function leave() {
  try { await queue; await api("out"); }
  finally { resetSession(); }
}
const weather = (i) =>
  offline && !demo
    ? ["별비", "맑음", "은빛 안개", "꽃바람"][
        (Math.floor(Date.now() / 21600000) + i * 3) % 4
      ]
    : me.weather[i];
