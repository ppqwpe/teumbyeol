const labels = ["잘 자", "좋아", "헉", "흑", "뭐야", "뽀뽀", "헤헤", "멍"];
function art(c, j, card = false) {
  let g = c.getContext("2d"),
    p = me,
    k = R[p.r].color;
  g.clearRect(0, 0, c.width, c.height);
  g.imageSmoothingEnabled = false;
  let tmp = document.createElement("canvas");
  tmp.width = 180;
  tmp.height = 86;
  sky(p, tmp, true);
  if (p.s.length > 24) {
    let ctx = tmp.getContext("2d");
    ctx.clearRect(0, 0, 180, 86);
    paintGene(ctx, p, card ? -1 : j);
  } else {
    let h = tmp.getContext("2d"),
      y = 68 - (16 + (p.s[5] % 8));
    h.fillStyle = pick(p, 3, [
      "#acd894",
      "#f4bf94",
      "#cac0ed",
      "#96d9d3",
      "#e9abc1",
      "#e2dfc4",
      "#a9c4ed",
    ]);
    h.fillRect(78, y, 24, 7);
    for (let x of [82, 98]) {
      h.fillStyle = [
        "#292638",
        "#e75271",
        "#282535",
        "#333145",
        "#292638",
        "#aa4163",
        "#292638",
        "#292638",
      ][j];
      if (j === 1 || j === 5) {
        h.fillRect(x - 4, y, 3, 4);
        h.fillRect(x + 1, y, 3, 4);
        h.fillRect(x - 2, y + 2, 5, 4);
        h.fillRect(x, y + 6, 1, 1);
      } else if (j === 6) {
        h.fillRect(x - 3, y, 6, 2);
        h.fillRect(x - 4, y + 2, 2, 2);
        h.fillRect(x + 2, y + 2, 2, 2);
      } else {
        h.fillRect(x - 3, y, 6, [1, 3, 7, 2, 2, 3, 2, 4][j]);
        if (j === 3) {
          h.fillStyle = "#78caff";
          h.fillRect(x - 1, y + 2, 3, 13);
        }
      }
    }
    if (j === 2) {
      h.fillStyle = "#612f48";
      h.fillRect(88, y + 4, 4, 5);
    }
  }
  if (card) {
    g.fillStyle = "#171a33";
    g.fillRect(0, 0, 640, 960);
    g.fillStyle = k;
    g.fillRect(36, 108, 568, 540);
    g.fillStyle = "#fff";
    g.font = "bold 30px sans-serif";
    g.fillText("✦  틈별   /   주민증", 42, 73);
    g.drawImage(tmp, 60, 6, 60, 68, 101, 132, 438, 496);
    g.font = "bold 62px sans-serif";
    g.fillText(p.name, 42, 738);
    g.font = "28px sans-serif";
    g.fillText(R[p.r].name, 44, 814);
    g.fillStyle = k;
    g.fillText("TW   " + p.id, 44, 902);
    return;
  }
  g.drawImage(tmp, 60, 6, 60, 68, 40, 32, 280, 318);
  g.font = "900 40px sans-serif";
  g.textAlign = "center";
  g.lineWidth = 8;
  g.strokeStyle = "#fff";
  g.strokeText(labels[j], 180, 43);
  g.fillStyle = "#22243a";
  g.fillText(labels[j], 180, 43);
}
function download(c, name) {
  let a = document.createElement("a");
  a.download = me.name + "-" + name + ".png";
  a.href = c.toDataURL();
  a.click();
  if (!offline && !demo) api("export", { kind: name });
}
function studio(card = 0) {
  A.innerHTML = card
    ? "<h2>주민증 · 포토카드</h2><canvas width=640 height=960 style=\"max-width:320px;display:block\"></canvas><button onclick=\"download(document.querySelector('canvas'),'주민증')\">인쇄용 PNG 저장</button>"
    : "<h2>내 친구의 하루</h2><p>표정을 누르면 투명 PNG가 저장돼.</p><div class=tiles>" +
      labels.map(() => "<canvas width=360 height=360></canvas>").join("") +
      "</div>";
  document.querySelectorAll("canvas").forEach((c, j) => {
    art(c, card ? 7 : j, card);
    if (!card) c.onclick = () => download(c, labels[j]);
  });
}
function movie() {
  A.innerHTML =
    '<h2>01　·　마중</h2><canvas width=320 height=180></canvas><p id=line></p><button onclick="movie()">다시 보기</button>';
  let c = document.querySelector("canvas"),
    g = c.getContext("2d"),
    tmp = document.createElement("canvas"),
    p = me;
  tmp.width = 180;
  tmp.height = 86;
  sky(p, tmp, true);
  let friend = new Image();
  friend.src = D.icons[p.r];
  function frame(t) {
    let box = (x, y, w, h, k) => {
      g.fillStyle = k;
      g.fillRect(Math.round(x), Math.round(y), w, h);
    };
    g.imageSmoothingEnabled = false;
    box(0, 0, 320, 180, "#121831");
    for (let i = 0; i < 65; i++)
      box(
        (i * 67) % 320,
        (i * i * 3) % 115,
        1 + (i % 7 === 0),
        1,
        i % 2 ? "#8c8eb3" : "white",
      );
    for (let y = -24; y <= 24; y++) {
      let w = Math.round(Math.sqrt(576 - y * y));
      box(235 - w, 48 + y, w * 2, 1, R[p.r].color);
    }
    for (let x = 0; x < 320; x++) {
      let y = 112 + Math.sin(x / 35) * 13;
      box(x, y, 1, 90, "#303959");
      box(x, 136 + Math.sin(x / 30) * 4, 1, 55, "#465071");
    }
    let u = Math.min(1, t / 3),
      v = Math.min(1, Math.max(0, (t - 3) / 3)),
      z = Math.max(0, 1 - Math.pow((t - 6.6) / 0.5, 2)) * 20;
    for (let i = 0; i < 8 * u; i++)
      box(20 + i * 14, 146 + (i % 2) * 4, 6, 3, "#9399ba");
    for (let i = 0; i < 7 * v; i++)
      box(298 - i * 14, 146 + (i % 2) * 4, 6, 3, "#9399ba");
    g.drawImage(
      tmp,
      60,
      6,
      60,
      68,
      Math.round(96 * u),
      Math.round(83 - (u < 1 ? Math.abs(Math.sin(t * 8)) * 6 : z)),
      60,
      68,
    );
    if (friend.naturalWidth) {
      let h = Math.round((55 * friend.height) / friend.width);
      g.drawImage(
        friend,
        Math.round(284 - 110 * v),
        Math.round(
          147 - h - (v > 0 && v < 1 ? Math.abs(Math.sin(t * 8)) * 5 : z),
        ),
        55,
        h,
      );
    }
    if (t > 6) {
      for (let i = 0; i < Math.min(7, (t - 6) * 4); i++)
        box(158 + (i % 2) * 5, 141 + i * 6, 5, 3, "#ffdd94");
    }
    let line =
      t < 3
        ? "한 줄은 내 발자국."
        : t < 6
          ? "또 한 줄은 네 발자국."
          : "가운데 길은 우리 둘만 보여.";
    document.querySelector("#line").textContent = line;
    g.fillStyle = "#fff";
    g.font = "bold 12px sans-serif";
    g.fillText(line, 13, 23);
  }
  let then = performance.now();
  window.drawFrame = frame;
  function loop(now) {
    if (c.isConnected && !window.capture) {
      frame((now - then) / 1000);
      if (now - then < 9000) requestAnimationFrame(loop);
    }
  }
  requestAnimationFrame(loop);
}
