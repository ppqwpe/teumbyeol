const landmarks = [
  [20, 18],
  [7, 7],
  [33, 7],
  [33, 29],
  [7, 29],
  [44, 18],
];
const trailSteps = [
  [1, 0],
  [0, 1],
  [-1, 0],
  [0, -1],
];
const foods = ["달콩", "물밤", "바람새우", "이끼꽃가루", "모래이슬", "잠빛"];
const trades = ["씨앗지기", "기록가", "길잡이", "우편지기"];
const tones = [
  "#242743",
  "#ffdd87",
  "#e99196",
  "#88cfad",
  "#a39bdf",
  "#fff2d8",
];
const dayNumber = () => Math.floor((Date.now() / 1000 + 32400) / 86400);
class PocketWorld {
  constructor(p) {
    this.p = p;
    const kind = p.s[26] ?? p.r;
    this.state = p.companion ??= {
      position: landmarks[p.r].slice(),
      stamps: [],
      stars: 5,
      today: dayNumber(),
      born: dayNumber(),
      fed: -1,
      worked: -1,
      kind,
      habitat: [0, 3, 2, 1, 4, 5][kind],
      food: foods[kind],
      active: [21, 7, 16, 22, 6, 18][kind],
      stage: "새싹",
      close: 0,
      mood: "호기심",
      personality: "알아가는 중",
      festival: "준비 중",
      practice: [0, 0, 0, 0],
      xp: 0,
      mementos: [],
    };
    this.refresh();
    p.patterns ??= [
      [
        1,
        "0001100000122100012332101234432112344321012332100012210000011000",
        2,
        "이웃",
        false,
      ],
    ];
  }
  refresh() {
    const s = this.state;
    s.today = dayNumber();
    s.shifts = (s.shifts ?? []).filter(([day]) => day >= s.today - 6 && day <= s.today);
    const counts = [0, 0, 0, 0];
    for (const [,job] of s.shifts) counts[job]++;
    s.festival = s.shifts.length < 3 ? "준비 중" :
      ["씨앗 교환일", "이야기 낭독회", "밤길 행진", "편지 축제"][counts.indexOf(Math.max(...counts))];
    const best = Math.max(...s.practice);
    if (best >= 3) s.personality = ["꼼꼼함", "사색적", "모험심", "다정함"][s.practice.indexOf(best)];
    const score = s.xp + s.stamps.length + Math.max(0, Math.min(7, s.today - s.born));
    s.stage = score >= 20 ? "별지기" : score >= 6 ? "산책꾼" : "새싹";
    const hour = (Math.floor(Date.now()/3600000)+9)%24;
    const [place,energy] = this.p.world?.life ?? [this.p.r,5];
    s.mood = energy === 0 ? "졸림" : s.fed === s.today ? "든든함" :
      place === s.habitat || (hour - s.active + 24)%24 < 4 ? "신남" : "호기심";
  }
  perform(op, d) {
    this.refresh();
    const s = this.state,
      p = this.p,
      remember = (text) => s.mementos.unshift([Date.now() / 1000, text]);
    if (op === "feed" && s.fed !== s.today) {
      s.fed = s.today;
      s.xp += s.kind === d.food ? 2 : 1;
      s.close += s.kind === d.food ? 2 : 1;
      if(p.world) p.world.life[1] = Math.min(6,p.world.life[1]+2);
      s.mood = "든든함";
      remember(foods[d.food] + " 간식을 먹었어.");
    }
    if (op === "work" && s.worked !== s.today) {
      s.worked = s.today;
      s.stars += 3;
      s.xp++;
      s.practice[d.job]++;
      remember(trades[d.job] + "의 하루를 마쳤어.");
      s.job = d.job;
      s.shifts.push([s.today,d.job]);
    }
    if (op === "travel") {
      if (!Array.isArray(d.route) || !d.route.length || d.route.length > 64) throw Error("1~64칸을 걸어 줘.");
      let [x,y] = s.position;
      for (const step of d.route) {
        if (!Number.isInteger(step) || !trailSteps[step]) throw Error("방향을 확인해 줘.");
        x += trailSteps[step][0]; y += trailSteps[step][1];
        if (x<0 || x>=52 || y<0 || y>=36) throw Error("지도 밖으로 나갈 수 없어.");
      }
      for (let step of d.route) {
        s.position = s.position.map((v, i) => v + trailSteps[step][i]);
        let n = landmarks.findIndex(
          ([x, y]) => x === s.position[0] && y === s.position[1],
        );
        if (n >= 0 && !s.stamps.includes(n)) {
          s.stamps.push(n);
          s.stars += 2;
          remember(R[n].name + " · 별 조각 +2");
        }
      }
      const distances = landmarks.map(([a,b])=>(a-x)**2+(b-y)**2);
      if(p.world) p.world.life[2] = 1 + distances.indexOf(Math.min(...distances));
    }
    if (op === "publish") {
      if (
        p.patterns.some((x) => x[1] === d.pixels) ||
        new Set(d.pixels).size < 2
      )
        throw Error("두 가지 이상의 색으로 새 도안을 그려 줘.");
      p.patterns.unshift([
        p.patterns.length + 1,
        d.pixels,
        d.price,
        p.name,
        true,
      ]);
    }
    if (op === "buy") {
      let pat = p.patterns.find((a) => a[0] === d.id);
      if (!pat || pat[4] || s.stars < pat[2])
        throw Error("별 조각이나 소장 여부를 확인해 줘.");
      s.stars -= pat[2];
      pat[4] = true;
    }
    if (op === "wear") s.badge = d.id;
    this.refresh();
    s.mementos.length = Math.min(s.mementos.length, 72);
    save();
  }
}
class PixelStudio {
  constructor(app) {
    this.app = app;
    this.cells = Array(64).fill("0");
    this.ink = 1;
  }
  static paint(ctx, cells, x = 0, y = 0, size = 1) {
    for (let j = 0; j < 64; j++) {
      ctx.fillStyle = tones[+cells[j]];
      ctx.fillRect(
        x + (j % 8) * size,
        y + Math.floor(j / 8) * size,
        size,
        size,
      );
    }
  }
  open() {
    let h = this.app;
    A.innerHTML =
      "<h1>" +
      h.l("별조각 공방", "Pattern market") +
      "</h1><p>✦ " +
      me.companion.stars +
      "　" +
      h.l("게임 속 재화만 사용해.", "Play currency only.") +
      '</p><section><canvas width=160 height=160 id=loom style="max-width:270px;touch-action:none;margin:auto"></canvas><div class=row id=swatches></div><p><select id=price aria-label="price">' +
      Array.from(
        { length: 10 },
        (_, i) => '<option value="' + (i + 1) + '">✦ ' + (i + 1) + "</option>",
      ).join("") +
      "</select><button class=on id=listPattern>" +
      h.l("도안 등록", "List pattern") +
      "</button><button id=resetPattern>" +
      h.l("지우기", "Clear") +
      "</button></p><small>" +
      h.l(
        "다른 주민이 사면 판매자에게 별 조각이 전달돼.",
        "On the server, stars go to the creator.",
      ) +
      "</small></section><div class=tiles id=booths></div>";
    let c = by("loom"),
      g = c.getContext("2d");
    const paint = () => {
      PixelStudio.paint(g, this.cells, 0, 0, 20);
      for (let i = 0; i < 8; i++) {
        g.fillStyle = "#ffffff25";
        g.fillRect(i * 20, 0, 1, 160);
        g.fillRect(0, i * 20, 160, 1);
      }
    };
    paint();
    const mark = (e) => {
      let r = c.getBoundingClientRect(),
        x = Math.floor((8 * (e.clientX - r.left)) / r.width),
        y = Math.floor((8 * (e.clientY - r.top)) / r.height);
      if (x >= 0 && x < 8 && y >= 0 && y < 8) {
        this.cells[x + y * 8] = String(this.ink);
        paint();
      }
    };
    c.onpointerdown = (e) => {
      c.setPointerCapture(e.pointerId);
      mark(e);
    };
    c.onpointermove = (e) => {
      if (c.hasPointerCapture(e.pointerId)) mark(e);
    };
    tones.forEach((v, i) => {
      let el = document.createElement("button");
      el.style.cssText =
        "background:" +
        v +
        ";width:34px;height:34px;padding:0;color:" +
        (i ? "#222" : "white");
      el.setAttribute("aria-label", v);
      el.textContent = i === this.ink ? "✓" : "";
      el.onclick = () => {
        this.ink = i;
        for (let b of by("swatches").children) b.textContent = "";
        el.textContent = "✓";
      };
      by("swatches").append(el);
    });
    by("resetPattern").onclick = () => {
      this.cells.fill("0");
      paint();
    };
    by("listPattern").onclick = () =>
      h.run(
        "publish",
        { pixels: this.cells.join(""), price: +by("price").value },
        () => this.open(),
      );
    for (let [id, pattern, price, author, owned] of me.patterns) {
      let box = document.createElement("section");
      box.innerHTML =
        "<canvas width=80 height=80></canvas><div></div><button></button>";
      box.querySelector("div").textContent = author + " · ✦ " + price;
      let cv = box.querySelector("canvas");
      PixelStudio.paint(cv.getContext("2d"), pattern, 0, 0, 10);
      let button = box.querySelector("button");
      button.textContent = owned
        ? h.l("방에 걸기", "Hang in room")
        : h.l("구매", "Buy");
      button.onclick = () =>
        h.run(
          owned ? "wear" : "buy",
          { id },
          owned ? showHome : () => this.open(),
        );
      by("booths").append(box);
    }
  }
}
class WorldMap {
  constructor(app) {
    this.app = app;
    this.pos = [...me.companion.position];
    this.path = [];
  }
  open() {
    let l = this.app.l;
    A.innerHTML =
      "<h1>" +
      l("틈별 횡단선", "Star trails") +
      '</h1><canvas width=416 height=288 id=trail style="touch-action:manipulation"></canvas><p id=where></p><div id=arrows class=row></div><p>' +
      l(
        "원하는 곳을 누르거나 방향키로 걸어 봐. 노란 정거장에 처음 닿으면 별 조각을 두 개 받아.",
        "Tap the map or use arrow keys. Each new yellow stop earns two stars.",
      ) +
      "</p><button id=confirmWalk class=on>" +
      l("걸음 기록하기", "Save walk") +
      '</button> <button onclick="showHome()">' +
      l("취소", "Cancel") +
      "</button>";
    this.app.map = this;
    this.canvas = by("trail");
    this.canvas.onclick = (e) => {
      let r = this.canvas.getBoundingClientRect(),
        x = Math.floor((52 * (e.clientX - r.left)) / r.width),
        y = Math.floor((36 * (e.clientY - r.top)) / r.height);
      let point = landmarks.find(
        ([a, b]) => Math.abs(a - x) + Math.abs(b - y) <= 2,
      );
      if (point) [x, y] = point;
      for (let i = 0; i < 64 && this.path.length < 64; i++) {
        if (this.pos[0] !== x) this.step(this.pos[0] < x ? 0 : 2, false);
        else if (this.pos[1] !== y) this.step(this.pos[1] < y ? 1 : 3, false);
        else break;
      }
      this.paint();
    };
    ["→", "↓", "←", "↑"].forEach((arrow, i) => {
      let b = document.createElement("button");
      b.textContent = arrow;
      b.onclick = () => this.step(i);
      by("arrows").append(b);
    });
    by("confirmWalk").onclick = () =>
      this.app.run("travel", { route: this.path.slice() }, () =>
        new WorldMap(this.app).open(),
      );
    this.paint();
  }
  step(i, redraw = true) {
    let [x, y] = this.pos.map((p, j) => p + trailSteps[i][j]);
    if (x >= 0 && x < 52 && y >= 0 && y < 36 && this.path.length < 64) {
      this.pos = [x, y];
      this.path.push(i);
    }
    if (redraw) this.paint();
  }
  paint() {
    let g = this.canvas.getContext("2d");
    g.imageSmoothingEnabled = false;
    let nearest = (x, y) =>
      landmarks.reduce(
        (a, [u, v], i) =>
          Math.hypot(x - u, y - v) <
          Math.hypot(x - landmarks[a][0], y - landmarks[a][1])
            ? i
            : a,
        0,
      );
    for (let y = 0; y < 36; y++)
      for (let x = 0; x < 52; x++) {
        let i = nearest(x, y);
        g.fillStyle = [
          "#544475",
          "#386456",
          "#515891",
          "#28587c",
          "#886255",
          "#404760",
        ][i];
        g.fillRect(x * 8, y * 8, 8, 8);
        let n = (x * 79 + y * 17 + x * y) % 31;
        g.fillStyle = R[i].color + "85";
        if (n < 3) {
          g.fillRect(x * 8, y * 8, 5, 1);
          g.fillRect(x * 8 + 2, y * 8 - 2, 1, 5);
        }
        if (n === 9) {
          g.fillRect(x * 8, y * 8, 8, 2);
          g.fillRect(x * 8 + 2, y * 8 - 2, 4, 2);
        }
      }
    for (let y = 1; y < 35; y++)
      for (let x = 1; x < 51; x++) {
        const v = (x * 31 + y * 67 + x * y * 9) % 97;
        if (
          v > 6 ||
          landmarks.some(([a, b]) => Math.abs(x - a) < 5 && Math.abs(y - b) < 4)
        )
          continue;
        let i = nearest(x, y),
          u = x * 8,
          j = y * 8;
        const dot = (dx, dy, w, h, k) => {
          g.fillStyle = k;
          g.fillRect(u + dx, j + dy, w, h);
        };
        if (i === 1) {
          dot(3, 2, 2, 6, "#283934");
          dot(-1, -3, 10, 6, "#274d43");
          dot(1, -6, 6, 6, "#99be87");
        } else if (i === 3) {
          dot(-2, 0, 9, 2, "#6faec8");
          dot(2, -2, 4, 2, "#aed9db");
        } else if (i === 4) {
          dot(-1, 0, 11, 3, "#ab815d");
          dot(2, -2, 5, 2, "#edcca0");
        } else if (i === 2) {
          dot(-1, 0, 12, 3, "#8a9bc7");
          dot(2, -2, 5, 3, "#c4c9dc");
        } else {
          dot(0, 0, 6, 2, "#e4d4a3");
          dot(2, -2, 2, 6, "#e4d4a3");
        }
      }
    let cursor = me.companion.position.slice(),
      found = new Set(me.companion.stamps);
    for (let step of this.path) {
      cursor = cursor.map((x, i) => x + trailSteps[step][i]);
      g.fillStyle = "#bddde3";
      g.fillRect(cursor[0] * 8 + 2, cursor[1] * 8 + 2, 4, 4);
      let i = landmarks.findIndex(
        ([a, b]) => a === cursor[0] && b === cursor[1],
      );
      if (i >= 0) found.add(i);
    }
    landmarks.forEach(([x, y], i) => {
      g.fillStyle = "#171b34";
      g.fillRect(x * 8 - 24, y * 8 + 15, 56, 15);
      g.fillStyle = found.has(i) ? "#9ad8bc" : "#ffdc85";
      g.fillRect(x * 8 - 4, y * 8 - 4, 16, 16);
      g.fillStyle = "#fff";
      g.font = "bold 10px sans-serif";
      g.textAlign = "center";
      g.fillText(
        this.app.en
          ? ["Moon", "Moss", "Wind", "Sea", "Dune", "Edge"][i]
          : R[i].short,
        x * 8 + 4,
        y * 8 + 26,
      );
    });
    let c = document.createElement("canvas");
    c.width = 180;
    c.height = 86;
    sky(me, c, true);
    let [x, y] = this.pos;
    g.drawImage(
      c,
      60,
      6,
      60,
      68,
      Math.max(0, Math.min(386, x * 8 - 11)),
      Math.max(0, Math.min(254, y * 8 - 23)),
      30,
      34,
    );
    by("where").textContent =
      (this.app.en
        ? [
            "Moon Dock",
            "Moss Forest",
            "Wind Fields",
            "Sky Sea",
            "Dunes",
            "Quiet Edge",
          ][nearest(x, y)]
        : R[nearest(x, y)].name) +
      "　·　" +
      this.path.length +
      "/64　·　⚑ " +
      found.size +
      "/6　✦ " +
      me.companion.stars;
    by("confirmWalk").disabled = !this.path.length;
  }
}
class OrbitHub {
  constructor() {
    this.en = false;
    this.l = (ko, en) => (this.en ? en : ko);
    this.studio = new PixelStudio(this);
    document.addEventListener("keydown", (e) => {
      let i = ["ArrowRight", "ArrowDown", "ArrowLeft", "ArrowUp"].indexOf(
        e.key,
      );
      if (i >= 0 && by("trail")) {
        e.preventDefault();
        this.map.step(i);
      }
    });
  }
  toggleLanguage() {
    this.en = !this.en;
    document.documentElement.lang = this.en ? "en" : "ko";
    if (me) showHome();
    else {
      start();
      this.translateEntry();
    }
  }
  translateEntry() {
    if (!this.en) return;
    let title = A.querySelector("h1");
    title.textContent = "Can you see me from there?";
    A.querySelector("p").textContent =
      "Someone woke up on Teumbyeol the day you were born.";
    A.querySelector('[onclick="seeDemo()"]').textContent =
      "Visit the demo village";
    let f = by("entry");
    f.n.placeholder = "Alias";
    if (f.elements.p) f.elements.p.placeholder = "Password";
    f.querySelectorAll("button").forEach(
      (b) => (b.textContent = b.value === "login" ? "Sign in" : "Discover"),
    );
    f.querySelectorAll("select").forEach((s, i) => {
      s.parentNode.firstChild.textContent = ["Time", "Keepsake", "Wish"][i];
      Array.from(s.options).forEach(
        (o, j) =>
          (o.textContent = [
            ["Dawn", "Morning", "Afternoon", "Sunset", "Night"],
            ["Scarf", "Feather", "Water", "Firefly", "Stone", "Shell"],
            ["Collect", "Rest", "Explore", "Welcome"],
          ][i][j]),
      );
    });
  }
  mount() {
    let node = by("orbit"),
      l = this.l;
    if (offline || demo) this.local = new PocketWorld(me);
    let s = me.companion;
    node.innerHTML =
      "<div class=row><button class=on id=explore>" +
      l("자유 탐험", "Explore") +
      "</button><button id=care>" +
      l("생활", "Care") +
      "</button><button id=design>" +
      l("공방", "Studio") +
      "</button><button id=language>" +
      l("EN", "한글") +
      "</button></div><small>✦ " +
      s.stars +
      "　·　" +
      (this.en
        ? ["Sprout", "Walker", "Guardian"][
            ["새싹", "산책꾼", "별지기"].indexOf(s.stage)
          ]
        : s.stage) +
      "　·　♡ " +
      s.close +
      "</small>";
    by("language").onclick = () => this.toggleLanguage();
    by("care").onclick = () => this.care();
    by("design").onclick = () => this.studio.open();
    by("explore").onclick = () => {
      this.map = new WorldMap(this);
      this.map.open();
    };
    if (this.en)
      Array.from(nav.children).forEach((b, i) => {
        b.dataset.ko ??= b.textContent;
        b.textContent = [
          "Home",
          "Notes",
          "Mail",
          "Town",
          "Walk",
          "Atlas",
          "Family",
          "Emoji",
          "Card",
          "Film",
        ][i];
      });
    else
      for (let b of nav.children)
        if (b.dataset.ko) b.textContent = b.dataset.ko;
    this.syncWidget();
  }
  syncWidget() {
    const s = me.companion;
    if (!demo)
      window.webkit?.messageHandlers?.resident?.postMessage({
        name: me.name,
        mood: s.mood,
        stars: s.stars,
        stage: s.stage,
      });
  }
  async run(op, d, done) {
    if (this.busy) return;
    this.busy = true;
    try {
      await queue;
      if (offline || demo) this.local.perform(op, d);
      else me = await api(op, d);
      this.syncWidget();
      done();
    } catch (e) {
      alert(e.message);
    } finally {
      this.busy = false;
    }
  }
  term(value) {
    if (!this.en) return value;
    return (
      {
        졸림: "Sleepy",
        신남: "Excited",
        든든함: "Content",
        반가움: "Happy",
        호기심: "Curious",
        "알아가는 중": "Getting to know you",
        "준비 중": "In preparation",
        다정함: "Warm",
        모험심: "Adventurous",
        꼼꼼함: "Attentive",
        사색적: "Thoughtful",
        "씨앗 교환일": "Seed swap",
        "이야기 낭독회": "Story circle",
        "밤길 행진": "Night parade",
        "편지 축제": "Letter festival",
      }[value] ?? value
    );
  }
  care() {
    if(offline || demo) this.local.refresh();
    let l = this.l,
      p = me.companion,
      foodEN = [
        "Moon beans",
        "Water nuts",
        "Sky shrimp",
        "Pollen",
        "Sand dew",
        "Dream light",
      ];
    A.innerHTML =
      "<h1>" +
      me.name +
      "　·　" +
      l("생활 수첩", "Field notes") +
      "</h1><section><b>" +
      l(
        kin[p.kind] + "족",
        ["Sprout", "Duck", "Ray", "Moth", "Frog", "Jelly"][p.kind],
      ) +
      "　·　" +
      this.term(p.mood) +
      "</b><p>" +
      l("서식지", "Habitat") +
      "　" +
      l(
        R[p.habitat].name,
        [
          "Moon Dock",
          "Moss Forest",
          "Wind Fields",
          "Sky Sea",
          "Dunes",
          "Quiet Edge",
        ][p.habitat],
      ) +
      "<br>" +
      l("활동 시작", "Active from") +
      "　" +
      p.active +
      ":00 KST<br>" +
      l("기질", "Personality") +
      "　" +
      this.term(p.personality) +
      "　♡ " +
      p.close +
      "</p><small>" +
      l("좋아하는 간식", "Favorite") +
      "　" +
      l(p.food, foodEN[p.kind]) +
      "</small><br><select id=snack>" +
      choose(l(foods, foodEN), p.kind) +
      "</select><button id=feed " +
      (p.fed === p.today ? "disabled" : "") +
      ">" +
      l("간식 주기", "Feed") +
      "</button></section><section><b>" +
      l("오늘의 일", "Daily job") +
      "　✦ +3</b><p>" +
      l("이번 주 마을 행사", "Village festival") +
      " · " +
      this.term(p.festival) +
      "</p><select id=trade>" +
      choose(
        l(trades, ["Gardener", "Archivist", "Guide", "Courier"]),
        p.job || 0,
      ) +
      "</select><button id=work " +
      (p.worked === p.today ? "disabled" : "") +
      ">" +
      l("일하기", "Work") +
      "</button></section><section>" +
      p.mementos
        .map(([t, x]) => "<article>" + stamp(t) + "　" + x + "</article>")
        .join("") +
      "</section>";
    const nextDay = (dayNumber()+1)*86400000-32400000;
    clearTimeout(this.dayTimer);
    if (offline || demo) this.dayTimer = setTimeout(()=>{
      if (by("feed") && me?.companion === p) this.care();
    }, nextDay - Date.now() + 100);
    by("feed").onclick = () =>
      this.run("feed", { food: +by("snack").value }, () => this.care());
    by("work").onclick = () =>
      this.run("work", { job: +by("trade").value }, () => this.care());
  }
}
