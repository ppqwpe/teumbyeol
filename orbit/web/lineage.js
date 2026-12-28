function unpack5(code) {
  return Array.from({ length: 8 }, (_, j) => (code >> (2 * j)) & 3);
}
function genome5(s) {
  return unpack5(s[24] % 65536).concat((s[25] + s[4]) % 4, s[10] % 4);
}
function child5(f, a, b, rand, mode) {
  if (a.f !== f || b.f !== f) throw Error("계통 불일치");
  let index = Array.from({ length: 10 }, (_, i) => i);
  for (let i = 9; i; i--) {
    let j = Math.floor(rand() * (i + 1));
    [index[i], index[j]] = [index[j], index[i]];
  }
  let side = index.map((i) => (i < 5 ? 0 : 1)),
    d = side.map((t, i) => (t ? b : a).d[i]),
    m = -1;
  if (mode === 1 || (mode === 0 && rand() < 0.1)) {
    m = Math.floor(rand() * 10);
    let alt = [0, 1, 2, 3].filter((x) => x !== a.d[m] && x !== b.d[m]);
    d[m] = alt[Math.floor(rand() * alt.length)];
  }
  return {
    f,
    d,
    side,
    m,
    gen: 1 + Math.max(a.gen, b.gen),
    parents: [a.id, b.id],
  };
}
let labF = 0,
  parents5 = [],
  baby5,
  mode5 = 0,
  black = false,
  history5 = [],
  serial5 = 0,
  owner5,
  stored5 = true;
const random5 = () =>
  crypto.getRandomValues(new Uint32Array(1))[0] / 4294967296;
function founder(f) {
  return {
    f,
    d: Array.from({ length: 10 }, () => Math.floor(4 * random5())),
    id: ++serial5,
    gen: 0,
  };
}
function breed5() {
  baby5 = child5(labF, ...parents5, random5, mode5);
  baby5.id = ++serial5;
  history5.push([...parents5, baby5]);
  render5();
}
function keep5() {
  if (demo) return;
  try {
    localStorage.setItem(
      owner5,
      JSON.stringify({ labF, parents5, baby5, history5, serial5, mode5 }),
    );
  } catch {
    stored5 = false;
  }
}
function init5(f) {
  labF = f;
  parents5 = [founder(f), founder(f)];
  if (me?.s[28] === 5 && me.s[26] === f) {
    parents5[0].d = genome5(me.s);
    parents5[0].self = true;
  }
  breed5();
}
function family() {
  let id = "family5." + (me?.id || "guest");
  if (owner5 === id && baby5) return render5();
  owner5 = id;
  archiveRev = 0;
  history5 = [];
  serial5 = 0;
  mode5 = 0;
  try {
    let x = !demo && JSON.parse(localStorage.getItem(id));
    if (x) {
      ({ labF, parents5, baby5, history5, serial5, mode5 } = x);
      return render5();
    }
  } catch {}
  init5(me?.s[28] === 5 ? me.s[26] : 0);
}
function promote() {
  parents5 = [baby5, founder(labF)];
  breed5();
}
function render5() {
  keep5();
  let f = labF,
    z = baby5,
    m = z.m,
    keys = loci[f].concat("몸 색", "이마 무늬"),
    v = parents5.concat(z);
  A.innerHTML =
    "<small>TEUMBYEOL　/　05　·　계보 연구실</small><h1>누구를 닮았을까?</h1><div>" +
    kin
      .map(
        (name, i) =>
          '<button class="' +
          (i === f ? "on" : "") +
          '" onclick="init5(' +
          i +
          ')">' +
          name +
          "</button>",
      )
      .join("") +
    '</div><section class=family><div class=row><img style="width:62px;height:65px" src="' +
    refs[f] +
    '"><div><small>기존 도감　' +
    anchors[f] +
    "</small><br><b>새 종족　" +
    kin[f] +
    "</b></div></div><p>" +
    plan[f] +
    "</p><div class=trip>" +
    v
      .map(
        (a, i) =>
          "<div><canvas width=60 height=68></canvas><b>" +
          ["부모 A", "부모 B", "자손"][i] +
          "</b><br><small>" +
          (a.self ? "내 친구" : a.gen + "세대 · " + a.id) +
          "</small></div>",
      )
      .join("") +
    "</div><p>" +
    (m < 0
      ? "이번 세대는 두 부모의 형질을 다섯 가지씩 물려받았어."
      : "✦ " + keys[m] + "에 변이가 생겼어. 부모 양쪽에 없던 값이야.") +
    '</p><select aria-label="변이 방식" onchange="mode5=+this.value;breed5()">' +
    ["자연 변이 10%", "변이 하나 관찰", "변이 없음"]
      .map(
        (x, i) =>
          '<option value="' +
          i +
          '" ' +
          (mode5 === i ? "selected" : "") +
          ">" +
          x +
          "</option>",
      )
      .join("") +
    '</select><button onclick="breed5()">형제 보기</button><button class=on onclick="promote()">자손을 다음 부모로 →</button><button onclick="black=!black;render5()">실루엣 전환</button><button onclick="save5()">자손 PNG</button><table><tr><th>유전 형질</th><th>A</th><th>B</th><th>자손</th></tr>' +
    keys
      .map(
        (x, i) =>
          "<tr><td>" +
          x +
          "</td><td>" +
          (v[0].d[i] + 1) +
          "</td><td>" +
          (v[1].d[i] + 1) +
          '</td><td style="color:' +
          (m === i ? "#ffcc90" : "#b7e7cc") +
          '">' +
          (z.d[i] + 1) +
          " · " +
          (m === i ? "변이" : z.side[i] ? "B" : "A") +
          "</td></tr>",
      )
      .join("") +
    "</table><p>부모 A와 같은 형질 "+z.d.filter((v,i)=>v===parents5[0].d[i]).length+"개 · 부모 B와 같은 형질 "+z.d.filter((v,i)=>v===parents5[1].d[i]).length+"개</p><small>두 부모에게 공통인 형질은 양쪽에 포함돼. 연구실 자손은 내 친구를 바꾸지 않아.</small><br><small>숫자는 모양의 종류야. 종족 이름을 누르면 새 가족이 나와.</small></section><details><summary>계보 기록 " +
    history5.length +
    "건 · 다시 보기</summary>" +
    history5
      .map(
        ([a, b, x], i) =>
          '<button onclick="restore5(' +
          i +
          ')">' +
          kin[x.f] +
          "　" +
          a.id +
          " + " +
          b.id +
          " → " +
          x.id +
          "</button>",
      )
      .reverse()
      .join("") +
    "</details><p>연구용 가족은 " +
    (stored5 ? "기본적으로 이 브라우저에 저장돼." : "저장되지 않아.") +
    ' 실제 주민 등록과 별개야.</p><button onclick="startOrHome()">돌아가기</button>';
  if (me && !offline && !demo)
    A.insertAdjacentHTML(
      "beforeend",
      '<section><b>계정에 계보 보관</b><p id=shelfStatus>다른 기기에서 왔다면 저장본을 먼저 불러와 줘.</p><button onclick="shelf(false)">서버에 저장</button><button onclick="shelf(true)">서버에서 불러오기</button></section>',
    );
  A.querySelectorAll("canvas").forEach((c, i) => {
    let g = c.getContext("2d");
    if (black) {
      g.fillStyle = "#f6efdf";
      g.fillRect(0, 0, 60, 68);
    }
    showKin(g, f, v[i].d, -1, black);
  });
}
function restore5(i) {
  let [a, b, x] = history5[i];
  parents5 = [a, b];
  baby5 = x;
  labF = x.f;
  render5();
}
function save5() {
  let c = document.createElement("canvas");
  c.width = 600;
  c.height = 680;
  let g = c.getContext("2d");
  g.scale(10, 10);
  showKin(g, labF, baby5.d);
  let a = document.createElement("a");
  a.download = kin[labF] + "-" + baby5.id + ".png";
  a.href = c.toDataURL();
  a.click();
}
function sheet5() {
  A.innerHTML =
    '<canvas width=1200 height=1580></canvas><button onclick="family()">계보 연구실</button> <button onclick="startOrHome()">돌아가기</button>';
  let c = A.querySelector("canvas"),
    g = c.getContext("2d"),
    seed = 1245,
    rand = () =>
      (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
  g.fillStyle = "#161b32";
  g.fillRect(0, 0, 1200, 1580);
  g.imageSmoothingEnabled = false;
  function txt(t, x, y, n = 25, col = "#f7f2e6") {
    g.fillStyle = col;
    g.font = "bold " + n + "px sans-serif";
    g.fillText(t, x, y);
  }
  txt("틈별    /    여섯 종족의 계보", 46, 73, 46);
  txt("FIELD STUDIES     05", 900, 67, 22, "#a9dacc");
  ["도감 원본", "부모 A", "부모 B", "자손", "변이 자손"].forEach((a, i) =>
    txt(a, 67 + 230 * i, 141),
  );
  for (let f = 0; f < 6; f++) {
    let y = 165 + f * 230,
      a = { id: 1, f, d: [1, 3, 1, 2, 2, 1, 2, 2, 0, 0], gen: 0 },
      b = { id: 2, f, d: [3, 1, 3, 0, 0, 3, 1, 0, 1, 2], gen: 0 },
      z = child5(f, a, b, rand, 2),
      m = { ...z, d: z.d.slice() },
      j = [1, 4, 1, 3, 4, 5][f];
    m.d[j] = [0, 3, 0, 3, 3, 0][f];
    g.fillStyle = "#242b46";
    g.fillRect(30, y, 1140, 218);
    let im = new Image();
    im.onload = () => {
      let s = Math.min(140 / im.width, 132 / im.height);
      g.drawImage(
        im,
        117 - (im.width * s) / 2,
        y + 85 - (im.height * s) / 2,
        im.width * s,
        im.height * s,
      );
    };
    im.src = refs[f];
    txt(anchors[f], 49, y + 194, 21, "#b9c0d9");
    txt(kin[f] + "족", 304, y + 194, 24, "#b8ebd3");
    txt(loci[f][j] + " 변이", 954, y + 194, 22, "#ffd49a");
    [a, b, z, m].forEach((p, i) => {
      g.save();
      g.translate(266 + i * 230, y - 10);
      g.scale(3, 3);
      showKin(g, f, p.d);
      g.restore();
    });
  }
}
