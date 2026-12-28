const finds = [
    "빛나는 부표",
    "이끼 방석",
    "약속 연",
    "빗방울 병",
    "낮잠 모래",
    "길의 끝 조각",
  ],
  skies = ["별비", "맑음", "은빛 안개", "꽃바람"],
  notes = [
    "귤 하나 남겨 뒀어.",
    "오늘은 그냥 나란히 걷자.",
    "어제 그 얘기, 아직 기억해.",
    "네가 좋아할 것 같아서 주웠어.",
    "대답은 천천히 해도 돼.",
    "잘 자. 내일은 내가 먼저 갈게.",
  ];
const by = (id) => document.getElementById(id),
  choose = (a, n) =>
    a
      .map(
        (v, i) =>
          '<option value="' +
          i +
          '" ' +
          (n === i ? "selected" : "") +
          ">" +
          v +
          "</option>",
      )
      .join(""),
  stamp = (t) =>
    new Date(t * 1000).toLocaleString("ko-KR", {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      timeZone: "Asia/Seoul",
    });
let demo = false,
  roomEdit,
  archiveRev = 0,
  archived = 0,
  doing = false;
function localWorld() {
  if (demo) return me.world;
  let slot = Math.floor(Date.now() / 3600000),
    p = me,
    w = (p.world ??= {
      life: [p.r, 5, 0],
      inventory: {},
      moments: [],
      discovered: [],
      room: [0, [0, 0, 0]],
      built: [
        [3, "밤길 등불"],
        [12, "비를 피하는 정류장"],
        [30, "편지 나무"],
        [60, "별빛 극장"],
        [120, "마을 천문대"],
      ],
      total: 0,
      visits: {},
      incoming: [],
      outgoing: [],
      mail: [],
    });
  // Keep the first encounter per region even after the rolling diary expires.
  w.shelters ??= {};
  const habitat = [0,3,2,1,4,5][p.s[26] ?? p.r];
  let start = w.moments[0]?.[0] ?? slot - 1;
  for (let t = Math.max(start + 1, slot - 719); t <= slot; t++) {
    let [loc, e, q] = w.life,
      rest = e <= 0 || [2, 3, 4].includes((t + 9) % 24);
    loc = rest ? p.r : q ? q - 1 : (loc + 1 + (p.s[t % 24] % 5)) % 6;
    let sky = (Math.floor(t / 6) + loc * 3) % 4;
    const weatherAt = region => (Math.floor(t / 6) + region * 3) % 4;
    if (!rest && !q && weatherAt(loc) === 0 && !w.shelters[loc]) {
      const known = Object.keys(w.shelters).map(Number).find(i => weatherAt(i) === 0);
      if (known !== undefined) loc = known;
    }
    sky = weatherAt(loc);
    let item = rest ? null : loc;
    let text = rest
      ? "꿈에서 깨어나지 않으려고 이불을 한 번 더 덮었다."
      : [
          "유리병 하나를 채웠다.",
          "그늘에 누워 눈을 감았다.",
          "돌멩이를 세워 집으로 가는 길을 표시했다.",
          "늦게 올 친구를 위해 의자를 놓았다.",
        ][p.s[13] % 4];
    if (!rest && sky === 0) {
      const shelter = w.shelters[loc] ??= {first:t,visits:0};
      text = shelter.visits++ ? "왹구리가 그날 비를 피한 잎을 다시 펼쳐 뒀다. 옆자리도 말라 있었다." :
        "별비가 쏟아졌다. 왹구리와 큰 잎 한 장을 나눠 썼다.";
    }
    w.moments.unshift([t, loc, sky, text, item]);
    if (item !== null) {
      w.inventory[item] = (w.inventory[item] || 0) + 1;
      if (!w.discovered.includes(item)) w.discovered.push(item);
    }
    w.life = [loc, rest ? Math.min(6, e + 3) : e - (loc === habitat && t % 2 === 0 ? 0 : 1), rest ? q : 0];
  }
  w.moments = w.moments.slice(0, 72);
  save();
  return w;
}
function seeDemo() {
  demo = true;
  me = JSON.parse(JSON.stringify(sample6));
  showHome();
}
function closeDemo() {
  demo = false;
  me = null;
  owner5 = null;
  try {
    if (offline) me = JSON.parse(localStorage.star6);
  } catch {}
  startOrHome();
}
async function change(op, d = {}, next = showHome) {
  if (doing) return;
  doing = true;
  try {
    if (offline || demo) {
      let w = me.world;
      if (op === "episode") (w.episode ??= []).push(d.choice);
      if (op === "room") w.room = [d.theme, d.props];
      if (op === "give" && w.inventory[d.item] > 0) {
        w.inventory[d.item]--;
        w.total++;
      }
      if (op === "focus") w.life[2] = d.target;
      if (op === "post" && demo)
        w.mail.unshift([
          me.name,
          me.friends.find((v) => v[1] === d.id)[0],
          d.msg,
          Math.floor(Date.now() / 1000),
        ]);
      if (!demo) save();
    } else {
      await queue;
      me = await api(op, d);
    }
    next();
  } catch (e) {
    alert(e.message);
  } finally {
    doing = false;
  }
}
function paintRoom(c, room, p = me) {
  let g = c.getContext("2d"),
    [theme, props] = room;
  let [wall, ground, wood, light, trim] = [
    ["#373761", "#53547a", "#262742", "#ffddac", "#a8a3d8"],
    ["#295053", "#447562", "#17363f", "#f0e6b0", "#95c299"],
    ["#754559", "#a66461", "#492c46", "#ffe4a9", "#e6ab8e"],
    ["#3a5279", "#567ba0", "#22355d", "#ffddc2", "#a6cde0"],
  ][theme];
  let B = (x, y, w, h, k) => {
      g.fillStyle = k;
      g.fillRect(x, y, w, h);
    },
    O = (x, y, w, h, k) => {
      for (let j = -h + 1; j < h; j++) {
        let a = Math.round(w * Math.sqrt(1 - (j * j) / h / h));
        B(x - a, y + j, a * 2, 1, k);
      }
    };
  B(0, 0, 240, 144, wall);
  for (let x = 0; x < 240; x += 15) {
    B(x, 0, 1, 99, "#11132525");
    B(x + 1, 0, 1, 99, "#ffffff08");
  }
  B(0, 94, 240, 50, wood);
  B(0, 99, 240, 45, ground);
  for (let i = 0; i < 5; i++) {
    B(0, 99 + i * 10, 240, 1, wood + "88");
    for (let j = (i % 2) * 37; j < 240; j += 75)
      B(j, 100 + i * 10, 1, 9, wood + "66");
  }
  B(69, 9, 102, 74, wood);
  B(72, 12, 96, 68, trim);
  B(75, 15, 90, 61, "#151c40");
  for (let i = 0; i < 60; i++)
    B(
      76 + ((i * 31) % 87),
      16 + ((i * i * 3) % 54),
      1,
      1,
      i % 2 ? "#ffd89e" : "#a7afe9",
    );
  O(141, 32, 11, 11, light);
  O(146, 28, 9, 9, "#151c40");
  for (let j = 0; j < 90; j++) {
    let y = 56 + Math.round(6 * Math.sin(j / 9));
    B(j + 75, y, 1, 76 - y, "#535784");
    let a = 66 + Math.round(5 * Math.sin(j / 12));
    B(j + 75, a, 1, 76 - a, "#787bb1");
  }
  B(118, 15, 4, 61, wood);
  B(75, 46, 90, 3, wood);
  B(66, 78, 108, 5, wood);
  B(66, 78, 108, 2, trim);
  for (let i = 0; i < 3; i++) {
    let x = 15 + i * 94,
      y = i === 1 ? 28 : 61;
    if (i === 1) continue;
    B(x - 5, y + 2, 43, 5, wood);
    B(x - 5, y, 43, 2, trim);
    B(x, y + 7, 3, 4, wood);
    B(x + 29, y + 7, 3, 4, wood);
  }
  B(23, 67, 2, 33, wood);
  B(44, 67, 2, 33, wood);
  B(20, 80, 30, 3, wood);
  for (let i = 0; i < 5; i++) {
    B(
      25 + i * 4,
      69 + (i % 3),
      3,
      11 - (i % 3),
      [trim, light, "#bb7f93"][i % 3],
    );
  }
  B(174, 87, 47, 16, wood);
  B(176, 89, 43, 11, ground);
  B(171, 84, 53, 4, trim);
  B(197, 93, 3, 2, light);
  B(31, 0, 1, 17, wood);
  O(31, 23, 12, 8, ground);
  O(31, 26, 7, 4, light);
  O(31, 29, 26, 18, "#ffdb9220");
  O(115, 120, 62, 15, wood);
  O(115, 118, 62, 15, trim);
  O(115, 118, 57, 12, wall);
  O(115, 118, 53, 10, ground);
  for (let i = 0; i < 3; i++) {
    let x = [31, 219, 197][i],
      y = [60, 60, 84][i],
      v = props[i];
    if (v === 0) {
      B(x - 7, y - 2, 14, 2, wood);
      continue;
    }
    if (v === 1) {
      B(x - 1, y - 19, 2, 17, wood);
      O(x, y - 10, 6, 7, light);
      B(x - 6, y - 11, 12, 3, "#d48578");
    }
    if (v === 2) {
      O(x, y - 4, 12, 4, "#8eb777");
      O(x - 4, y - 7, 6, 4, "#c3df92");
    }
    if (v === 3) {
      for (let j = -7; j <= 7; j++)
        B(
          x - 7 + Math.abs(j),
          y - 14 + j,
          15 - 2 * Math.abs(j),
          1,
          j < 0 ? light : "#e78080",
        );
      B(x, y - 7, 1, 7, light);
    }
    if (v === 4) {
      B(x - 6, y - 13, 12, 13, "#96cdd8");
      B(x - 3, y - 17, 6, 6, "#a6e3e4");
      B(x - 4, y - 18, 8, 2, light);
      B(x - 4, y - 11, 2, 7, "white");
    }
    if (v === 5) {
      for (let j = 0; j < 12; j++)
        B(x - Math.abs(j - 6), y - 13 + j, 2 * Math.abs(j - 6) + 1, 1, light);
      B(x - 7, y - 15, 15, 2, wood);
      B(x - 7, y - 2, 15, 2, wood);
    }
    if (v === 6) {
      B(x - 6, y - 16, 11, 16, "#bc9ec6");
      B(x - 2, y - 19, 5, 3, light);
      B(x - 5, y - 12, 3, 3, light);
    }
  }
  O(117, 118, 23, 4, wood + "85");
  let tmp = document.createElement("canvas");
  tmp.width = 180;
  tmp.height = 86;
  sky(p, tmp, true);
  g.imageSmoothingEnabled = false;
  g.drawImage(tmp, 60, 6, 60, 68, 86, 60, 60, 68);
  let badge = p.patterns?.find((x) => x[0] === p.companion?.badge);
  if (badge) PixelStudio.paint(g, badge[1], 178, 25, 2);
}
function phone() {
  A.innerHTML =
    '<h1>내 친구를 폰으로</h1><section><b>프로필 · 1080 × 1080</b><canvas width=1080 height=1080></canvas><button id=facefile>프로필 저장</button></section><section><b>잠금화면 · 1290 × 2796</b><canvas width=1290 height=2796 style="width:62%;margin:auto"></canvas><button id=lockfile>배경화면 저장</button></section>';
  let [a, b] = A.querySelectorAll("canvas"),
    tmp = document.createElement("canvas");
  tmp.width = 180;
  tmp.height = 86;
  sky(me, tmp, true);
  let g = a.getContext("2d");
  g.imageSmoothingEnabled = false;
  g.fillStyle = "#262944";
  g.fillRect(0, 0, 1080, 1080);
  g.fillStyle = R[me.r].color;
  g.fillRect(48, 48, 984, 984);
  g.fillStyle = "#303553";
  g.fillRect(60, 60, 960, 960);
  g.drawImage(tmp, 60, 6, 60, 68, 120, 64, 840, 952);
  g = b.getContext("2d");
  g.imageSmoothingEnabled = false;
  let bg = g.createLinearGradient(0, 0, 0, 2796);
  bg.addColorStop(0, "#12152e");
  bg.addColorStop(1, "#4a466b");
  g.fillStyle = bg;
  g.fillRect(0, 0, 1290, 2796);
  for (let i = 0; i < 175; i++) {
    let x = (i * 133 + me.s[i % 16]) % 1290,
      y = (i * i * 19) % 2300;
    g.fillStyle = i % 4 ? "#ffffff66" : "#ffe3b5";
    g.fillRect(x, y, 8, 8);
    if (i % 13 === 0) {
      g.fillRect(x - 8, y, 24, 8);
      g.fillRect(x, y - 8, 8, 24);
    }
  }
  for (let j = 0; j < 3; j++) {
    g.fillStyle = ["#6c6689", "#595d81", "#373952"][j];
    for (let x = 0; x < 1290; x += 15) {
      let y = 1770 + j * 180 + Math.round(9 * Math.sin(x / 250 + j * 1.8)) * 15;
      g.fillRect(x, y, 15, 2796 - y);
    }
  }
  g.drawImage(tmp, 60, 6, 60, 68, 345, 1220, 600, 680);
  g.fillStyle = "#ffefd8";
  g.font = "bold 43px sans-serif";
  g.textAlign = "center";
  g.fillText(me.name + "   ·   " + R[me.r].name, 645, 2330);
  by("facefile").onclick = () => download(a, "프로필");
  by("lockfile").onclick = () => download(b, "잠금화면");
}

function decorate() {
  let w = me.world;
  roomEdit = structuredClone(w.room);
  A.innerHTML =
    "<h1>우리 집</h1><canvas width=240 height=144></canvas><section><label>벽과 바닥 <select id=theme>" +
    choose(["달그늘", "이끼숲", "저녁놀", "새벽 바다"], roomEdit[0]) +
    "</select></label>" +
    [0, 1, 2]
      .map(
        (i) =>
          "<label>" +
          ["왼쪽 선반", "오른쪽 선반", "서랍장"][i] +
          " <select id=prop" +
          i +
          ">" +
          ["비우기", ...finds]
            .map((v, j) =>
              !j || w.discovered.includes(j - 1)
                ? '<option value="' +
                  j +
                  '" ' +
                  (roomEdit[1][i] === j ? "selected" : "") +
                  ">" +
                  v +
                  "</option>"
                : "",
            )
            .join("") +
          "</select></label>",
      )
      .join("") +
    "<p>한 번 발견한 물건은 마을에 기부해도 다시 꾸밀 수 있어.</p><button class=on id=roomSave>꾸미기 저장</button><button id=roomPng>방 사진 저장</button></section>";
  let c = A.querySelector("canvas");
  function preview() {
    roomEdit = [
      +by("theme").value,
      [0, 1, 2].map((i) => +by("prop" + i).value),
    ];
    paintRoom(c, roomEdit);
  }
  A.onchange = () => {
    if (c.isConnected) preview();
  };
  preview();
  by("roomSave").onclick = () =>
    change("room", { theme: roomEdit[0], props: roomEdit[1] });
  by("roomPng").onclick = () => {
    let out = document.createElement("canvas");
    out.width = 1440;
    out.height = 864;
    let g = out.getContext("2d");
    g.imageSmoothingEnabled = false;
    g.drawImage(c, 0, 0, 1440, 864);
    download(out, "우리집");
  };
}
async function fetchDay() {
  let val = by("archiveDate").value;
  if (!val) return;
  try {
    let r = await api("date", { date: val });
    by("archiveData").innerHTML =
      timeline6(24, r.entries) || "이날의 기록은 비어 있어.";
  } catch (e) {
    alert(e.message);
  }
}
function timeline6(n = 72, rows = me.world.moments) {
  return rows
    .slice(0, n)
    .map(
      ([s, r, w, text, item]) =>
        "<article><small>" +
        stamp(s * 3600) +
        "　·　" +
        R[r].short +
        "　" +
        skies[w] +
        "</small><div>" +
        text +
        "</div>" +
        (item === null ? "" : "<b>＋ " + finds[item] + "</b>") +
        "</article>",
    )
    .join("");
}
function journal() {
  A.innerHTML =
    "<small>OBSERVATORY　/　서울 시간</small><h1>" +
    me.name +
    '의 관측일지</h1><button onclick="window.print()">인쇄 · PDF 저장</button>' +
    (offline || demo
      ? ""
      : '<section><b>지난 하루 다시 보기 · 서울 시간</b><p><input id=archiveDate type=date style="width:175px"><button onclick="fetchDay()">조회</button></p><div id=archiveData></div></section>') +
    "<section><b>함께 남긴 기록과 산책</b>" +
    me.events
      .map(([t, s]) => "<article>" + stamp(t) + "　" + s + "</article>")
      .join("") +
    me.log
      .slice()
      .reverse()
      .map(([t, s]) => "<article>" + t + "　" + s + "</article>")
      .join("") +
    "</section><section><b>최근 생활 72시간</b>" +
    timeline6() +
    "</section>";
}
function paintTown(c, w) {
  const g = c.getContext("2d"),
    B = (x, y, a, b, col) => {
      g.fillStyle = col;
      g.fillRect(Math.round(x), Math.round(y), a, b);
    },
    O = (x, y, a, b, col) => {
      for (let i = -b + 1; i < b; i++) {
        let t = Math.floor(a * Math.sqrt(1 - (i / b) ** 2));
        B(x - t, y + i, t * 2, 1, col);
      }
    },
    n = w.total,
    lit = "#ffe6a7",
    ink = "#262644",
    mint = "#98dabb",
    pink = "#eb9a94";
  B(0, 0, 312, 177, "#141939");
  for (let i = 0; i < 65; i++)
    B(
      (37 * i) % 312,
      (i * i * 7 + 11) % 83,
      1,
      1,
      i % 4 ? "#7979a2" : "#ffdea6",
    );
  O(78, 34, 17, 17, "#fedcaa");
  O(85, 30, 15, 15, "#141939");
  for (let i = 0; i < 312; i++) {
    let y = 64 + 15 * Math.sin(i * 0.029) + 10 * Math.sin(i * 0.076);
    B(i, y, 1, 130, "#353763");
    B(i, 81 + 9 * Math.sin(i * 0.063), 1, 110, "#484677");
  }
  O(154, 123, 153, 47, "#282946");
  O(154, 118, 153, 44, "#596399");
  O(154, 117, 150, 41, "#7884a5");
  for (let x = 16; x < 297; x += 2) {
    let y = 120 + 12 * Math.sin(x * 0.047);
    B(x, y, 2, 12, "#bcb1b0");
    if (x % 8 === 0) B(x, y + 4, 3, 1, "#ddd1bb");
  }
  for (let j = 0; j < 38; j++) {
    let x = 40 + ((j * 79) % 225),
      y = 98 + ((17 * j) % 45);
    if (Math.abs(y - 126 - 12 * Math.sin(x * 0.047)) > 10) {
      B(x, y, 2, 4, "#475e67");
      B(x - 1, y, 4, 2, j % 2 ? mint : pink);
    }
  }
  for (let [x, y, h] of [
    [38, 123, 3],
    [92, 101, 12],
    [148, 123, 30],
    [207, 110, 60],
    [260, 118, 120],
  ]) {
    O(x, y, 19, 4, "#555978");
    if (n < h) {
      B(x - 2, y - 12, 3, 12, ink);
      B(x - 7, y - 15, 13, 9, "#c5ae99");
      B(x - 3, y - 11, 5, 1, ink);
      continue;
    }
    if (h === 3) {
      B(x - 2, y - 36, 4, 36, ink);
      B(x - 8, y - 37, 16, 15, ink);
      O(x, y - 29, 6, 6, lit);
      O(x, y - 29, 18, 18, "#ffda8033");
      B(x - 10, y - 38, 20, 3, pink);
    }
    if (h === 12) {
      B(x - 20, y - 31, 40, 30, ink);
      B(x - 17, y - 28, 34, 22, "#a0bbca");
      B(x - 15, y - 26, 30, 13, lit);
      B(x - 1, y - 26, 2, 13, ink);
      for (let j = 0; j < 9; j++)
        B(x - 23 + j, y - 32 - j, 46 - 2 * j, 2, pink);
      B(x - 12, y - 8, 24, 3, ink);
      B(x - 9, y - 6, 3, 6, ink);
      B(x + 6, y - 6, 3, 6, ink);
    }
    if (h === 30) {
      B(x - 3, y - 46, 6, 46, ink);
      for (let j = -1; j <= 1; j++) {
        O(x + j * 14, y - 39 + Math.abs(j) * 10, 15, 16, "#427573");
        O(x + j * 14, y - 43 + Math.abs(j) * 10, 14, 16, mint);
        B(x + j * 13 - 5, y - 38 + j * 5, 10, 7, lit);
        B(x + j * 13 - 2, y - 35 + j * 5, 4, 2, pink);
      }
    }
    if (h === 60) {
      B(x - 22, y - 36, 44, 36, ink);
      B(x - 20, y - 34, 40, 24, "#654168");
      B(x - 15, y - 33, 30, 21, "#efcaa4");
      O(x, y - 23, 6, 6, lit);
      B(x - 22, y - 40, 44, 5, pink);
      for (let j = -2; j <= 2; j++) B(x + 8 * j - 2, y - 39, 3, 3, lit);
    }
    if (h === 120) {
      B(x - 16, y - 46, 32, 45, "#d6b9b1");
      B(x - 5, y - 18, 10, 18, ink);
      O(x, y - 43, 19, 18, "#7997bf");
      B(x - 21, y - 44, 42, 4, ink);
      for (let j = 0; j < 26; j++) B(x + j, y - 55 - j * 0.6, 5, 9, ink);
      B(x + 25, y - 71, 4, 13, lit);
      B(x - 10, y - 36, 20, 6, lit);
    }
  }
  let tmp = document.createElement("canvas");
  tmp.width = 180;
  tmp.height = 86;
  sky(me, tmp, true);
  g.imageSmoothingEnabled = false;
  g.drawImage(tmp, 60, 6, 60, 68, 92, 97, 38, 43);
}
function lost() {
  let bits = me.world.episode || [];
  let prompts = [
    "등불 아래서 그림자가 한 개 더 발견됐어. 몸은 없고 발끝에만 흙이 묻어 있어.",
    "정류장에 빈 버스가 섰어. 기사님은 그림자에게 표를 두 장 내밀었어.",
    "나무에 걸린 편지 봉투에는 주소 대신 그림자 모양의 구멍이 뚫려 있어.",
    "극장 영사기가 켜졌어. 스크린 속 그림자가 너보다 한발 먼저 손을 흔들어.",
    "망원경을 들여다보자 지구의 네 방이 보였어. 책상 밑 작은 그림자가 한 칸 옆으로 비켜 앉았어.",
  ];
  let choices = [
    ["손을 흔든다", "발을 맞춘다"],
    ["한 장을 건넨다", "표를 접어 배를 만든다"],
    ["빛에 비춘다", "주머니에 넣는다"],
    ["같이 춤춘다", "옆자리를 두드린다"],
    ["이름을 부른다", "조용히 옆에 앉는다"],
  ];
  let answers = [
    [
      "손가락이 없는 그림자가 모자 끝을 꼼지락거렸어.",
      "두 발이 겹치자 구두 한 짝이 나타났어.",
    ],
    [
      "표를 받은 그림자가 처음으로 버스 의자에 닿았어.",
      "종이배가 저절로 다음 정거장까지 흘러갔어.",
    ],
    [
      "봉투 안에서 빛으로 쓴 편지가 나왔어. “나 늦을 것 같아.”",
      "주머니에서 작은 초침 소리가 나기 시작했어.",
    ],
    [
      "화면에 둘의 발자국이 세 줄로 찍혔어.",
      "화면 속 그림자가 객석으로 걸어 나왔어.",
    ],
    [
      "대답은 한 박자 늦었어. “응, 나 여기 있어.”",
      "흙 묻은 발끝이 네 발끝에 살짝 닿았어.",
    ],
  ];
  let i = bits.length;
  return (
    "<section><small>마을 이야기　01　/　" +
    i +
    " of 5</small><h2>한 박자 늦은 그림자</h2>" +
    bits
      .map(
        (v, j) =>
          "<details><summary>" +
          me.world.built[j][1] +
          " · " +
          choices[j][v] +
          "</summary>" +
          prompts[j] +
          "<p>" +
          answers[j][v] +
          "</p></details>",
      )
      .join("") +
    (i === 5
      ? "<p>그날부터 그림자는 가끔 한 발 먼저 나가서 네가 올 자리를 맡아 둬.</p>"
      : me.world.total >= me.world.built[i][0]
        ? "<p>" +
          prompts[i] +
          "</p>" +
          choices[i]
            .map(
              (x, j) =>
                "<button onclick=\"change('episode',{step:" +
                i +
                ",choice:" +
                j +
                '},town)">' +
                x +
                "</button>",
            )
            .join("")
        : "<p>" +
          me.world.built[i][1] +
          "에 불이 들어오면 다음 장면이 열려.</p>") +
    "</section>"
  );
}

function town() {
  let w = me.world,
    next = w.built.find((x) => x[0] > w.total);
  A.innerHTML =
    "<small>COMMONS　/　마을 공동 작업</small><h1>세 번째 발자국 마을</h1><canvas width=312 height=177></canvas>" +
    lost() +
    "<section><b>함께 모은 물건 " +
    w.total +
    "개</b><p>" +
    (next
      ? next[1] + "까지 " + (next[0] - w.total) + "개 남았어."
      : "마을 천문대에서 별이 보여.") +
    '</p><progress max="' +
    (next?.[0] || 120) +
    '" value="' +
    w.total +
    '"></progress>' +
    w.built
      .map(
        ([n, v]) =>
          "<div>" +
          (w.total >= n ? "✦" : "◇") +
          "　" +
          v +
          "　·　" +
          n +
          "개</div>",
      )
      .join("") +
    "</section><section><h2>수집함</h2>" +
    finds
      .map(
        (v, i) =>
          "<article><b>" +
          v +
          "　× " +
          (w.inventory[i] || 0) +
          "</b><br><small>" +
          R[i].name +
          "</small> <button " +
          (w.inventory[i] ? "" : "disabled") +
          " onclick=\"change('give',{item:" +
          i +
          '},town)">하나 기부</button></article>',
      )
      .join("") +
    "</section>";
  paintTown(A.querySelector("canvas"), w);
}
function neighbours() {
  let w = me.world;
  if (offline && !demo) {
    A.innerHTML =
      '<h1>이웃과 우편함</h1><section>서버판에서 다른 계정과 소식을 주고받을 수 있어. 체험 마을에서는 예시 편지를 볼 수 있어.<p><button onclick="seeDemo()">체험 마을 방문</button></p></section>';
    return;
  }
  function btn(op, id, name) {
    return (
      "<button onclick=\"change('" +
      op +
      "',{id:'" +
      id +
      "'},neighbours)\">" +
      name +
      "</button>"
    );
  }
  A.innerHTML =
    "<h1>우주 우체국</h1><section><b>내 개체 번호　" +
    me.id +
    "</b>" +
    (demo
      ? "<p>체험용 편지는 이 화면에서만 보여.</p>"
      : "<p>번호를 받은 친구가 수락하면 서로의 우편함이 열려.</p><input id=code placeholder=\"친구 개체 번호\"><button onclick=\"change('meet',{id:by('code').value.trim()},neighbours)\">신청</button><button onclick=\"change('read',{},neighbours)\">새로고침</button>") +
    w.incoming
      .map(
        ([n, id]) =>
          "<article>" +
          n +
          btn("accept", id, "수락") +
          btn("decline", id, "거절") +
          "</article>",
      )
      .join("") +
    w.outgoing
      .map(
        ([n, id]) =>
          "<article>" +
          n +
          "　대기 중 " +
          btn("cancel", id, "취소") +
          "</article>",
      )
      .join("") +
    "</section>" +
    me.friends
      .map(
        ([n, id]) =>
          "<section><b>" +
          n +
          "　·　" +
          (w.visits[id] || 0) +
          '번의 산책</b><p><select id="note' +
          id +
          '">' +
          choose(notes, 0) +
          "</select><button class=on onclick=\"change('post',{id:'" +
          id +
          "',msg:+by('note" +
          id +
          "').value},neighbours)\">보내기</button></p>" +
          (demo ? "" : btn("remove", id, "연결 끊기")) +
          "</section>",
      )
      .join("") +
    "<section><b>최근 편지</b>" +
    w.mail
      .map(
        ([a, b, i, t]) =>
          "<article><small>" +
          a +
          " → " +
          b +
          "　" +
          stamp(t) +
          "</small><div>" +
          notes[i] +
          "</div></article>",
      )
      .join("") +
    "</section>";
}
function showHome() {
  let p = me,
    w = offline || demo ? localWorld() : p.world,
    [place, energy, focus] = w.life;
  nav.hidden = false;
  nav.style.display = "flex";
  F.textContent = demo
    ? "체험 마을 · 가상 7일의 예시 기록. 나가면 변경이 사라져."
    : offline
      ? "기기판 · 같은 브라우저에서만 저장돼."
      : "개인 서버 · 한 시간마다 주민의 소식이 쌓여.";
  A.innerHTML =
    "<div id=orbit></div><div class=lead><small>" +
    R[place].name +
    "　·　" +
    skies[w.moments[0][2]] +
    "　 /　" +
    pick(p, 13, ["수집가", "잠꾸러기", "길잡이", "마중꾼"]) +
    "</small><h1>" +
    p.n +
    "의 친구, " +
    p.name +
    '</h1></div><canvas width=240 height=144></canvas><div class=row><button class=on onclick="walk()">산책하기 →</button><button onclick="decorate()">방 꾸미기</button><button onclick="phone()">프사·배경</button></div><section><b>방금 도착한 소식</b>' +
    timeline6(1) +
    (w.shelters && Object.keys(w.shelters).length ? '<details><summary>왹구리와 비를 피한 곳</summary>' +
      Object.entries(w.shelters).map(([i,m])=>'<p>'+R[i].name+' · '+m.visits+'번 · 처음 '+stamp(m.first*3600)+'</p>').join("")+'</details>' : "") +
    '<button onclick="journal()">일지 펼치기</button><button onclick="change(\'read\')">새로고침</button></section><section><b>다음 산책지를 알려 줄래?</b><p>남은 기운　' +
    "◆".repeat(energy) +
    "◇".repeat(6 - energy) +
    "<br>잠에서 깨면 네가 고른 곳에 들를 거야.</p><select id=target>" +
    choose(["자유롭게", ...R.map((r) => r.name)], focus) +
    "</select><button onclick=\"change('focus',{target:+by('target').value})\">약속하기</button><p>" +
    (focus ? "다음 행선지 · " + R[focus - 1].name : "자유롭게 산책 중") +
    "</p></section><details><summary>발견 기록　·　" +
    p.id +
    "</summary>" +
    explain(p) +
    '<canvas width=180 height=86></canvas></details><div class=row><button onclick="book()">세계 기록</button><button onclick="compare()">여섯 종족</button>' +
    (demo
      ? '<button onclick="closeDemo()">체험 마치기</button>'
      : offline
        ? '<button onclick="checkpointMenu()">기억 보관함</button><button onclick="seeDemo()">체험 마을</button>'
        : '<button onclick="accountSettings()">암호 변경</button><button onclick="leave()">로그아웃</button>') +
    "</div>";
  paintRoom(A.querySelector("canvas"), w.room);
  sky(me, A.querySelector("details canvas"));
  hub.mount();
}
async function shelf(load) {
  let button = by("shelfStatus");
  try {
    if (load) {
      let data = await api("shelf");
      if (!data.history.length) {
        button.textContent = "아직 저장된 가족이 없어.";
        return;
      }
      if (!confirm("이 브라우저에 있는 연구 기록을 서버 저장본으로 바꿀까?"))
        return;
      archiveRev = data.revision;
      history5 = data.history;
      serial5 = Math.max(...history5.flat().map((x) => x.id));
      restore5(history5.length - 1);
      by("shelfStatus").textContent = "저장본을 불러왔어.";
    } else {
      if (history5.length > 400) throw Error("서버 보관은 400건까지 가능해.");
      let ans = await api("archive", {
        revision: archiveRev,
        history: history5,
      });
      archiveRev = ans.revision;
      button.textContent = "서버에 계보 " + history5.length + "건을 저장했어.";
    }
  } catch (e) {
    button.textContent = e.message;
  }
}
function searchAtlas() {
  let found = I.filter((x) =>
    (x.name + " " + x.description + " " + x.region).includes(
      by("findQuery").value.trim(),
    ),
  );
  by("findResults").innerHTML =
    "<small>" +
    found.length +
    "명의 이웃</small>" +
    found
      .map(
        (x) =>
          "<article><b>" +
          x.name +
          "</b>　<small>" +
          x.region +
          "</small><p>" +
          x.description +
          '</p><button onclick="walk(' +
          R.findIndex((r) => r.name === x.region) +
          ')">이 지역 산책</button></article>',
      )
      .join("");
}
function library6() {
  A.innerHTML =
    '<h1>틈별 도감</h1><div class=row><input style="flex:1" id=findQuery placeholder="이름 · 지역 · 특징" oninput="searchAtlas()"><button onclick="atlas()">지역별 이야기</button></div><section id=findResults></section>';
  searchAtlas();
}
