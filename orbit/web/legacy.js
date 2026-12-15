const groups = [
  "포유류",
  "조류",
  "어류",
  "곤충·육각류",
  "양서·파충류",
  "기타 무척추",
];
const objects = [
  "낡은 목도리",
  "깃털 한 장",
  "물속의 빛",
  "반딧불",
  "비에 젖은 돌",
  "빈 소라껍데기",
];
const times = ["새벽", "아침", "오후", "노을", "한밤"],
  wants = [
    "모으고 싶어",
    "푹 자고 싶어",
    "먼 곳까지 가고 싶어",
    "누군가를 맞이하고 싶어",
  ];
const coats = [
  "#b6b1df",
  "#b0d995",
  "#f2ca81",
  "#f39e86",
  "#8bbcd5",
  "#e1b5d5",
  "#9cddcc",
  "#dfd4a7",
  "#eeadba",
  "#b8bfde",
];
function genes(code) {
  let take = (n) => {
    let v = code % n;
    code = Math.floor(code / n);
    return v;
  };
  return [
    take(6),
    take(2),
    take(4),
    take(4),
    take(6),
    take(6),
    take(5),
    take(4),
    take(3),
  ];
}
function pixels(code, s = [], mood = -1) {
  let [f, b, u, v, h, a, l, q, r] = genes(code),
    w = 12 + u * 2,
    H = 12 + v * 2,
    Y = 34 + (v % 2),
    A = new Uint8Array(60 * 68);
  function box(x, y, w, h, c = 1) {
    x = Math.round(x);
    y = Math.round(y);
    for (let j = y; j < y + h; j++) A.fill(c, j * 60 + x, j * 60 + x + w);
  }
  function oval(x, y, w, h, c = 1) {
    for (let i = -h + 1; i < h; i++) {
      let k = Math.round(w * Math.sqrt(1 - (i / h) ** 2));
      box(x - k, y + i, 2 * k, 1, c);
    }
  }
  let top = Y - H,
    base = Y + H;
  for (let m of [-1, 1]) {
    let X = 30 + m * (6 + r * 2),
      Z = top + 4,
      ear = 5 + h * 2;
    let limb = (x, y, dx, dy, k, c = 2) => {
      for (let j = 0; j <= 12; j++)
        oval(x + (m * dx * j) / 12, y + (dy * j) / 12, k, k, c);
    };
    if (f === 0) {
      if (b) {
        oval(X, Z - ear / 2, 3 + r, Math.floor(ear / 2) + 3, 2);
        oval(X, Z - ear / 2, 2, Math.floor(ear / 2) + 1, 3);
      } else
        for (let j = 0; j <= ear; j++)
          oval(
            X + m * (ear - j) * 0.32,
            Z - ear + j,
            1 + Math.floor((6 * j) / ear),
            2,
            2,
          );
    }
    if (f === 1) {
      limb(30, top + 2, 2 + h, -ear, 2);
      oval(30 + m * (2 + h), top + 2 - ear, 3 + r, 3, 3);
    }
    if (f === 2) {
      for (let j = 0; j <= ear; j++)
        box(30 + m * (2 + j * 0.42) - 2, top + 3 - j, 4 + r, 1, 2);
      oval(X, top, 4, 3, 3);
    }
    if (f === 3) {
      limb(X, Z, 4 + r, -ear, 1);
      oval(X + m * (4 + r), Z - ear, 3, 3, 3);
    }
    if (f === 4) {
      oval(X, Z - ear / 2, 5, Math.floor(ear / 2) + 2, 2);
      oval(X, Z - ear + 2, 3, 3, 4);
      box(X - 1, Z - ear, 2, 3, 5);
    }
    if (f === 5) {
      limb(X, Z, -4, -ear, 2);
      limb(X, Z, 4, -ear + 3, 2);
      oval(X, Z - ear + 1, 2, 3, 3);
    }
    let start = Y - 6 + q * 4,
      out = 30 + m * (w - 4),
      dx = 6 + r * 2,
      dy = (a - 3) * 4;
    limb(out, start, dx, dy, 3);
    let edge = out + m * dx;
    if (f === 1 || f === 3) oval(edge, start + dy, 3, 5, 3);
    if (f === 2 || f === 5) limb(edge, start + dy, -3, 5, 2, 3);
    if (f === 3 || f === 5) limb(out, Y + 4, 8, 7, 2);
    let legX = 30 + m * (4 + q * 2),
      len = 3 + l * 2;
    limb(legX, base - 6, r - 1, len + 5, 3);
    oval(legX + m * (r - 1), base + len - 1, 4, 2, 2);
    if (f === 5) limb(30 + m * 2, base - 4, 0, len + 3, 2);
  }
  for (let y = -H; y <= H; y++) {
    let t = y / H,
      k = Math.max(
        1,
        Math.round(
          w *
            (1 - Math.abs(t) ** (b ? 3 : 2)) ** (b ? 0.34 : 0.5) *
            (1 + (b ? -0.1 : 0.1) * t),
        ),
      );
    box(30 - k, Y + y, k * 2, 1, 1);
  }
  oval(30, Y + H - 6, Math.floor(w * 0.55), 5, 4);
  for (let m of [-1, 1]) {
    let x = 30 + m * (5 + u),
      y = Y - 1;
    box(x - 3, y + 3, 6, 2, 6);
    if (mood === 1 || mood === 5) {
      box(x - 3, y - 2, 2, 3, 6);
      box(x + 1, y - 2, 2, 3, 6);
      box(x - 2, y, 4, 3, 6);
    } else if (mood === 6) {
      box(x - 3, y, 6, 2, 5);
      box(x - 2, y - 1, 4, 1, 5);
    } else {
      box(
        x - 2,
        y - 1,
        5,
        mood === 0 ? 1 : mood === 2 ? 5 : 2 + ((s[7] || 0) % 3),
        5,
      );
      if (mood === 3) box(x, y + 2, 2, 10, 7);
    }
  }
  box(28, Y + 2, 4, mood === 2 ? 5 : 2, 5);
  if (f === 1) {
    box(25, Y + 1, 10, 3, 8);
    box(27, Y + 4, 6, 1, 2);
  }
  for (let j = -1; j <= 1; j++)
    box(29 + 4 * j, Y - 8 - ((s[9 + j] || 0) % 3), 3, 2, 4);
  return A;
}
function paintGene(g, p, mood = -1) {
  if (p.s[28] === 5) {
    g.save();
    g.translate(60, 6);
    showKin(g, p.s[26], genome5(p.s), mood);
    g.restore();
    return;
  }
  let s = p.s,
    a = pixels(s[24], s, mood),
    k = coats[s[25] + 5 * (s[4] % 2)],
    shade =
      "#" +
      k
        .slice(1)
        .match(/../g)
        .map((x) => (parseInt(x, 16) - 35).toString(16))
        .join("");
  let colors = [
    "",
    k,
    shade,
    "#ffd790",
    "#fff0d5",
    "#272641",
    "#ef8793",
    "#83dfff",
    "#ec9957",
  ];
  for (let i = 0; i < a.length; i++)
    if (a[i]) {
      g.fillStyle = colors[a[i]];
      g.fillRect(60 + (i % 60), 6 + Math.floor(i / 60), 1, 1);
    }
}
