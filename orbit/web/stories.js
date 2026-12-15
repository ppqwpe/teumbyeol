const lore = [
  [
    "떨어진 소리가 배처럼 정박한다.",
    "왹냥 모찌가 똑같은 종 두 개를 오래 들여다본다. 하나에만 안쪽에 작은 발자국이 있다.",
    "종을 울린다",
    "종을 뒤집는다",
    "한 박자 늦게 바다에서 답이 왔다.",
    "안에 잠든 발자국이 기지개를 켰다.",
  ],
  [
    "이끼는 어제 지나간 발의 온도를 기억한다.",
    "도톰팔 고릴라가 양팔로 길을 막았다. 발밑 이끼가 아직 따뜻하다. 누군가 여기서 자고 있다.",
    "옆으로 돌아간다",
    "같이 기다린다",
    "다음 날 길이 발 모양으로 휘었다.",
    "잠에서 깬 이끼가 두 사람 몫의 온기를 돌려줬다.",
  ],
  [
    "가벼운 약속일수록 높이 뜬다.",
    "이끼 용의 날개 끝에 ‘다음에 보자’가 걸려 있다. 너무 높이 떠서 아무도 다음을 정하지 못했다.",
    "날짜를 달아 준다",
    "꼬리를 묶어 둔다",
    "약속이 무거워져 풀밭에 사뿐히 앉았다.",
    "들판 위에 첫 약속 연이 떴다.",
  ],
  [
    "물결이 하늘에 고여 먼 곳의 소리를 옮긴다.",
    "보라 오리너구리가 부리를 벌렸다. 빗소리 사이로 아주 작은 초인종이 들린다.",
    "문을 열어 준다",
    "두 번 두드린다",
    "문밖에서 빗방울 한 알이 신발을 벗었다.",
    "정박지의 종 두 개가 동시에 흔들렸다.",
  ],
  [
    "모래는 잠든 동안 발밑의 길을 접어 둔다.",
    "살구 호랑이가 한쪽 앞발을 들고 꼼짝도 안 한다. 발바닥 아래에서 작은 코 고는 소리가 난다.",
    "베개를 건넨다",
    "그늘을 만든다",
    "호랑이가 먼저 잠들었다. 길이 슬쩍 빠져나왔다.",
    "시원해진 모래가 지름길 하나를 펼쳤다.",
  ],
  [
    "멈춘 길과 길 사이에 아직 지도에 없는 틈이 열린다.",
    "말린 코끼리가 길 끝을 조금 들어 올렸다. 그 아래에 누군가 두고 간 마침표가 있다.",
    "옆으로 옮긴다",
    "두 점을 더 놓는다",
    "길이 딱 한 발 더 길어졌다.",
    "말줄임표 너머에서 누가 조심스럽게 한 발 내디뎠다.",
  ],
];
function sky(p, c = document.querySelector("canvas"), clear = false) {
  let g = c.getContext("2d"),
    box = (x, y, w, h, k) => {
      g.fillStyle = k;
      g.fillRect(x, y, w, h);
    };
  let r = p ? p.r : 0,
    col = R[r].color;
  box(0, 0, 180, 86, "#181c39");
  for (let i = 0; i < 70; i++)
    box((i * 79) % 180, (i * i * 11) % 71, 1, 1, i % 3 ? "#686996" : "#eaeacd");
  for (let y = -12; y <= 12; y++) {
    let w = Math.round(Math.sqrt(144 - y * y));
    box(144 - w, 22 + y, w * 2, 1, col);
  }
  for (let x = 0; x < 180; x++)
    box(x, 68 + Math.round(3 * Math.sin(x / 12)), 1, 24, "#393e62");
  if (!p) {
    D.icons.forEach((v, i) => {
      let im = new Image();
      im.onload = () =>
        g.drawImage(
          im,
          8 + i * 28,
          69 - (22 * im.height) / im.width,
          22,
          Math.round((22 * im.height) / im.width),
        );
      im.src = v;
    });
    return;
  }
  if (clear) g.clearRect(0, 0, 180, 86);
  if (p.s.length > 24) {
    paintGene(g, p);
    return;
  }
  let s = p.s,
    k = pick(p, 3, [
      "#acd894",
      "#f4bf94",
      "#cac0ed",
      "#96d9d3",
      "#e9abc1",
      "#e2dfc4",
      "#a9c4ed",
    ]),
    w = 14 + (s[4] % 8),
    h = 16 + (s[5] % 8),
    t = 68 - h,
    ink = "#272641";
  box(71, 69, 38, 3, "#1a203d");
  for (let m of [-1, 1]) {
    box(86 + m * 9, 66, 9, 5, col);
    for (let i = 0; i < 10; i++)
      box(88 + m * (6 + i * (s[6] % 3)), t - h + 4 - i, 5, 5, k);
    box(86 + m * w, t + 4, 8, 9, k);
  }
  for (let y = -h; y <= h; y++) {
    let a = Math.round(w * Math.pow(1 - Math.pow(Math.abs(y / h), 2.5), 0.4));
    box(90 - a, t + y, 2 * a, 1, k);
  }
  for (let m of [-1, 1]) {
    box(87 + m * 8, t, 6, 2 + (s[7] % 5), ink);
    box(87 + m * 10, t + 7, 5, 2, "#ffffff88");
  }
  box(87, t + 4, 6, 2, "#885f61");
  for (let i = 0; i < 5; i++)
    box(82 + 4 * i, t - 8 - (s[i + 8] % 6), 3, 3, "#ffffff99");
  for (let i = 0; i < 24; i++)
    if (s[i] % 2) box(29 + (i % 6) * 3, 31 + Math.floor(i / 6) * 3, 2, 2, col);
}
function scene(i) {
  let a = lore[i];
  return (
    '<div class=row><img src="' +
    D.icons[i] +
    '"><b>' +
    D.guides[i] +
    "</b></div><p>" +
    a[1] +
    "</p>" +
    (!P()
      ? "별칭으로 친구를 발견하면 함께 걸을 수 있어."
      : P().vis.includes(i)
        ? "✓ " +
          P().log.find((e) => e[1].startsWith("[" + R[i].short + "]"))[1] +
          '<p><button onclick="atlas()">다른 지역으로 →</button></p>'
        : [0, 1]
            .map(
              (j) =>
                '<button onclick="act(' +
                i +
                "," +
                j +
                ')">' +
                a[2 + j] +
                "</button> ",
            )
            .join(""))
  );
}
function act(i, j) {
  let p = P(),
    a = lore[i];
  if (p.vis.includes(i)) return;
  p.vis.push(i);
  p.log.push([day(), "[" + R[i].short + "] " + a[2 + j] + " · " + a[4 + j]]);
  if (p.vis.length === 6)
    p.log.push([
      day(),
      "여섯 길을 포개자 처음 주운 표 뒷면에 글씨가 떠올랐다. “어제는 내가 널 보러 갔었어.”",
    ]);
  save();
  showHome();
  document.querySelectorAll("section")[1].scrollIntoView();
}
function atlas(i = P()?.r ?? 0) {
  let a = I.filter((x) => x.region === R[i].name);
  A.innerHTML =
    "<h1>여섯 곳의 틈</h1><p>원본 도감 313개 항목 · " +
    (P()?.vis.length || 0) +
    "/6 산책</p>" +
    R.map(
      (r, j) =>
        '<button style="margin:3px;color:' +
        r.color +
        '" onclick="atlas(' +
        j +
        ')">' +
        (i === j ? "◆ " : "") +
        r.name +
        "</button>",
    ).join("") +
    "<section><small>새 이야기　/　" +
    R[i].name +
    "</small><h2>" +
    lore[i][0] +
    "</h2>" +
    scene(i) +
    "</section><details open><summary>기존 이웃 · " +
    a.length +
    "</summary>" +
    a
      .map(
        (x) =>
          "<article><b>" +
          x.name +
          "</b><p>" +
          x.description +
          "</p></article>",
      )
      .join("") +
    "</details>";
}
function book() {
  A.innerHTML =
    "<h1>틈별의 첫 번째 밤</h1><section><small>새 설정 초안　·　01</small><h2>먼저 본 쪽은 누구였을까</h2>모찌는 정박지 바닥에 찍힌 두 줄의 발자국을 오래 들여다봤다. 한 줄은 오늘 비에 젖었고, 다른 한 줄은 벌써 말라 있었다.<p>“어제도 여기 왔었구나.”</p>처음 만난 줄 알았던 친구가 고개를 끄덕였다. 지구에서는 이제야 틈이 열린 참이었다.</section><section><b>한 사람과 한 생명</b><p>두 세계에서 동시에 태어나도 서로를 보는 날은 다르다. 지구에서 못다 한 행동 하나가 틈별에서는 작은 습관이 된다. 둘은 각자 선택하고, 서로를 바꿀 수도 있다.</p><b>둘 사이에 생기는 길</b><p>두 생명체가 처음 보폭을 맞추면 발자국이 세 줄 생긴다. 가운데 줄은 둘이 함께 기억하는 길이다. 한쪽에서만 보면 끝이 보이지 않는다.</p><b>관측소의 약속</b><p>도감에 먼저 실린 친구들은 자기 이름과 삶을 유지한다. 새 친구는 별도 번호를 받는다. 개인이 본 사건은 일지에, 둘이 본 사건은 양쪽에 남는다. 여러 곳에서 반복된 현상은 관측소가 대조한 뒤 세계 기록에 올린다.</p></section><h2>여섯 지역의 새 규칙</h2>" +
    R.map(
      (r, i) =>
        "<article><b>" + r.name + "</b><p>" + lore[i][0] + "</p></article>",
    ).join("") +
    '<p>지역 이름과 이웃 소개, 여섯 이웃의 도트는 <a href="https://github.com/ppqwpe/teumbyeol">원본 틈별</a>에서 가져왔어. 나머지 사건과 규칙은 이번에 쓴 초안이야.</p>';
}
