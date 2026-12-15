const gifts = [
    "은종",
    "이끼 단추",
    "연실",
    "유리 물방울",
    "모래시계",
    "접힌 마침표",
  ],
  letters = [
    "네가 태어난 날,",
    "이쪽에서도 작은 소리가 났어.",
    "그때부터 길을 조금씩 이어 뒀어.",
    "비가 와서 두 번쯤 지워졌지만",
    "오늘 보니까 발자국이 두 줄이야.",
    "이제 돌아갈 땐 같이 걷자.",
  ];
let move = null;
function walk(i = P()?.r ?? 0) {
  let p = P();
  if (!p) {
    showHome();
    document.querySelector("input").focus();
    return;
  }
  let bag = (p.bag ??= {}),
    pos = (bag[i] ??= { x: 1, y: 4, k: 0 }),
    c = R[i].color,
    count = () => Object.values(bag).filter((v) => v.k === 4).length;
  let pts = [
    [2, 1],
    [5, 3],
    [3, 6],
  ].map(([x, y], j) => [
    (i % 2 ? 6 - x : x) + (j === 0 ? i % 3 : 0),
    i >= 3 ? 7 - y : y,
  ]);
  A.innerHTML =
    '<section style="padding:13px"><small>여섯 조각의 편지　·　' +
    (i + 1) +
    ' / 6</small><h2 style="margin:4px 0">' +
    R[i].name +
    " · " +
    weather(i) +
    '</h2><canvas id="field" width="216" height="192" style="touch-action:manipulation;cursor:pointer"></canvas><div id="note" aria-live="polite"></div><p style="font-size:13px;margin:6px 0">가고 싶은 곳을 누르거나 방향키로 걸어 봐.</p><div class=row><button onclick="walk((6+' +
    i +
    '-1)%6)">← 이전</button><button class=on onclick="walk(' +
    ((i + 1) % 6) +
    ')">다음 지역 →</button></div></section><section id="pocket"></section>';
  let f = document.querySelector("#field"),
    g = f.getContext("2d"),
    sprite = document.createElement("canvas");
  sprite.width = 180;
  sprite.height = 86;
  sky(p, sprite, true);
  let im = new Image(),
    tick = 0,
    tx = pos.x,
    ty = pos.y;
  function paint() {
    let box = (x, y, w, h, k) => {
      g.fillStyle = k;
      g.fillRect(x, y, w, h);
    };
    g.imageSmoothingEnabled = false;
    box(0, 0, 216, 192, "#161936");
    for (let j = 0; j < 90; j++)
      box(
        (j * 83) % 216,
        (j * j * 13) % 192,
        1,
        1,
        j % 4 ? "#555f87" : "white",
      );
    for (let y = 0; y < 8; y++)
      for (let x = 0; x < 9; x++) {
        let a = x * 24,
          b = y * 24,
          z = (x * 17 + x * y * 3 + y * 7 + i * 4) % 11;
        box(
          a,
          b,
          24,
          24,
          ["#333352", "#213d40", "#343458", "#21364f", "#503742", "#2b3045"][i],
        );
        box(a, b, 24, 24, c + (z % 3 ? "12" : "1b"));
        if (z < 5) {
          box(a + 4, b + 15, 4, 1, c + "77");
          box(a + 7, b + 13, 2, 1, c + "77");
        }
        if (z === 7 || z === 10) {
          for (let u = 0; u < 4; u++)
            box(
              a + 4 + u * 3,
              b + 8 + Math.round(2 * Math.sin(u + i)),
              3,
              2,
              c + "77",
            );
          box(a + 9, b + 17, 6, 1, c + "55");
        }
        if (z === 6 || z === 9) {
          box(a + 13, b + 10, 2, 6, c);
          box(a + 10, b + 7, 8, 4, c);
          box(a + 12, b + 5, 4, 2, "#fff2cf");
        }
      }
    for (let j = pos.k; j < 3; j++) {
      let [x, y] = pts[j],
        a = 24 * x + 12,
        b = 24 * y + 11 + Math.round(Math.sin(tick / 4 + j) * 2);
      box(a - 8, b - 8, 16, 16, "#ffdf8020");
      box(a - 1, b - 7, 2, 14, "#ffdd83");
      box(a - 6, b - 1, 12, 2, "#ffdd83");
      box(a - 3, b - 3, 6, 6, "#fff8cc");
      if (j !== pos.k) box(a - 9, b - 10, 18, 20, "#383952bf");
    }
    if (im.naturalWidth) {
      let w = 26,
        h = Math.round((w * im.height) / im.width);
      g.drawImage(im, 179, 43 - h, w, h);
    }
    box(188, 7, 6, 6, pos.k === 3 ? "#ffe09a" : c);
    let x = pos.x * 24,
      y = pos.y * 24;
    box(x + 3, y + 21, 18, 3, "#201f36");
    g.drawImage(
      sprite,
      60,
      8,
      60,
      66,
      x - 2,
      y - 6 + (tick % 8 < 4 ? 1 : 0),
      28,
      30,
    );
  }
  function status() {
    document.querySelector("#note").textContent =
      pos.k === 4
        ? "“" + letters[i] + "”"
        : pos.k === 3
          ? "오른쪽 위의 " + D.guides[i] + "에게 가자."
          : "가장 밝은 별빛부터 모아 줘.　" + pos.k + " / 3";
    document.querySelector("#pocket").innerHTML =
      "<b>주머니　" +
      count() +
      " / 6</b><p>" +
      gifts.map((v, j) => (bag[j]?.k === 4 ? v : "◇")).join("　") +
      "</p>" +
      (count() === 6
        ? "<h2>먼저 도착한 편지</h2>" +
          letters.join(" ") +
          "<p>봉투에 찍힌 날짜는 네가 처음 틈을 연 날보다 딱 하루 전이었어.</p>"
        : "") +
      '<button onclick="showHome()">관측일지로 돌아가기</button>';
  }
  function target(x, y) {
    tx = Math.max(0, Math.min(8, x));
    ty = Math.max(0, Math.min(7, y));
  }
  move = (x, y) => target(pos.x + x, pos.y + y);
  f.onpointerdown = (e) => {
    let r = f.getBoundingClientRect();
    target(
      Math.floor(((e.clientX - r.left) * 9) / r.width),
      Math.floor(((e.clientY - r.top) * 8) / r.height),
    );
  };
  status();
  im.src = D.icons[i];
  paint();
  let timer = setInterval(() => {
    if (!f.isConnected) {
      clearInterval(timer);
      return;
    }
    tick++;
    if (pos.x !== tx || pos.y !== ty) {
      if (pos.x !== tx) pos.x += Math.sign(tx - pos.x);
      else pos.y += Math.sign(ty - pos.y);
      let [a, b] = pts[pos.k] || [7, 1];
      if (pos.k < 4 && pos.x === a && pos.y === b) {
        pos.k++;
        tx = a;
        ty = b;
        if (pos.k === 4) {
          p.log.push([
            day(),
            D.guides[i] +
              "에게 받은 " +
              gifts[i] +
              " 안에 쪽지가 있었다. “" +
              letters[i] +
              "”",
          ]);
          if (count() === 6) p.log.push([day(), letters.join(" ")]);
        }
        status();
        save();
      }
    }
    paint();
  }, 95);
}
document.addEventListener("keydown", (e) => {
  let v = {
    ArrowLeft: [-1, 0],
    ArrowRight: [1, 0],
    ArrowUp: [0, -1],
    ArrowDown: [0, 1],
  }[e.key];
  if (v && document.querySelector("#field")) {
    e.preventDefault();
    move(...v);
  }
});
