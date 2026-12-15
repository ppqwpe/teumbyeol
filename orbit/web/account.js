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
  if (a.error || a.login) throw Error(a.error || "다시 로그인해 줘.");
  return a;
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
async function leave() {
  window.webkit?.messageHandlers?.resident?.postMessage("clear");
  await queue;
  owner5 = null;
  await api("out");
  token = "";
  me = null;
  start();
}
const weather = (i) =>
  offline && !demo
    ? ["별비", "맑음", "은빛 안개", "꽃바람"][
        (Math.floor(Date.now() / 21600000) + i * 3) % 4
      ]
    : me.weather[i];
