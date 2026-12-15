function questionnaire() {
  return (
    '<div style="margin:16px 0">' +
    [times, objects, wants]
      .map(
        (arr, i) =>
          '<label style="margin-top:10px">' +
          ["좋아하는 시간", "주머니에 넣고 싶은 것", "틈별에서 나는…"][i] +
          '　<select name="ans' +
          i +
          '">' +
          arr
            .map((v, j) => '<option value="' + j + '">' + v + "</option>")
            .join("") +
          "</select></label>",
      )
      .join("") +
    "</div>"
  );
}
async function offlineGene(n, answers, nonce) {
  let [t, f, w] = answers,
    raw = ["v5", n.normalize("NFC"), t, f, w, nonce].join("|"),
    buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(raw)),
    s = Array.from(new Uint8Array(buf).slice(0, 24));
  s[0] = (f + 2 * t) % 6;
  s[13] = w;
  return s.concat([
    pool[f][new DataView(buf).getUint32(24) % pool[f].length],
    t,
    f,
    w,
    5,
  ]);
}
function explain(p) {
  if (p.s.length === 24)
    return "<p>03판에서 만난 친구 · 첫 모습을 그대로 간직하고 있어.</p>";
  let [code, t, f, w] = p.s.slice(24);
  return (
    "<article><b>" +
    (p.s[28] === 5 ? kin[f] + "족" : groups[f]) +
    "　·　형태 " +
    code +
    "</b><p>" +
    objects[f] +
    "에 끌려 이 계통을 만났어. " +
    times[t] +
    "을 닮은 색으로 태어났고, 두 선택이 첫 서식지를 정했어.</p><small>“" +
    wants[w] +
    "”</small><p>" +
    [
      "작은 것을 모을 때마다 발견한 자리에 잎 하나를 놓아둬.",
      "베개 밑에 넣어 둔 꿈을 꺼내 낮잠을 이어 자.",
      "갈림길을 만나면 처음 보는 방향에 발자국을 남겨.",
      "마중 나갈 땐 늘 발을 두 켤레나 그려 놔.",
    ][w] +
    "</p></article>"
  );
}
function compare() {
  sheet5();
}
function startOrHome() {
  if (me) showHome();
  else start();
}
