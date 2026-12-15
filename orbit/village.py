"""World clock, settlement, neighbour permissions and family archive."""

import datetime
import hashlib
import json

from world import SPECIES

HOUR = 3600
REGIONS = [
    "달그늘 정박지",
    "이끼등 숲",
    "바람턱과 떠다니는 들",
    "뒤집힌 바다",
    "잠든 모래의 등",
    "고요한 가장자리",
]
WEATHER = ["별비", "맑음", "은빛 안개", "꽃바람"]
THINGS = [
    "빛나는 부표",
    "이끼 방석",
    "약속 연",
    "빗방울 병",
    "낮잠 모래",
    "길의 끝 조각",
]
BUILD = [
    (3, "밤길 등불"),
    (12, "비를 피하는 정류장"),
    (30, "편지 나무"),
    (60, "별빛 극장"),
    (120, "마을 천문대"),
]
NOTES = [
    "귤 하나 남겨 뒀어.",
    "오늘은 그냥 나란히 걷자.",
    "어제 그 얘기, 아직 기억해.",
    "네가 좋아할 것 같아서 주웠어.",
    "잘 자. 내일은 내가 먼저 갈게.",
    "대답은 천천히 해도 돼.",
]
ACTIONS = [
    [
        "구슬만 한 빛을 주웠다. 주머니 안에서 계속 밤이 샌다.",
        "쨍한 햇살을 단추만큼 잘라 뒀다.",
        "병에 안개를 모았다. 뚜껑을 여니 작은 언덕이 보였다.",
        "바람이 놓친 꽃잎을 색깔별로 눌러 뒀다.",
    ],
    [
        "별이 지붕을 두드린 횟수를 세다가 잠들었다.",
        "햇볕에 데운 돌을 베고 낮잠을 잤다.",
        "이불인 줄 알고 안개를 끌어당겼다.",
        "꽃잎 베개를 뒤집었다. 차가운 쪽이 남아 있었다.",
    ],
    [
        "가장 늦게 떨어지는 별에 길을 물었다.",
        "그림자 끝에 돌을 놓았다. 돌아오니 길이 길어져 있었다.",
        "안개 속에서 돌아오는 길에만 보이는 표지를 달았다.",
        "꽃잎이 멈춘 곳에 작은 샛길을 냈다.",
    ],
    [
        "우산 두 개를 현관 밖에 펼쳐 두었다.",
        "먼저 온 햇살에게 창가 자리를 양보했다.",
        "길을 잃은 소리를 위해 문에 종을 달았다.",
        "빈 의자에 꽃잎 한 장이 먼저 앉았다.",
    ],
]
ENCOUNTERS = [
    "같은 돌을 주우려다 앞발이 닿았다.",
    "어제 본 돌을 반씩 나눠 갖기로 했다. 아무리 해도 안 쪼개졌다.",
    "돌은 길 한가운데 두기로 했다. 둘이 만나는 곳이 생겼다.",
    "약속한 돌 위에 귤 두 개가 놓여 있었다.",
]


def install(db):
    db.executescript("""
 CREATE TABLE IF NOT EXISTS life(uid TEXT PRIMARY KEY REFERENCES beings,last INTEGER,place INTEGER,energy INTEGER,focus INTEGER DEFAULT 0);
 CREATE TABLE IF NOT EXISTS moments(uid TEXT REFERENCES beings,slot INTEGER,place INTEGER,weather INTEGER,story TEXT,item INTEGER,PRIMARY KEY(uid,slot));
 CREATE TABLE IF NOT EXISTS inventory(uid TEXT REFERENCES beings,item INTEGER,amount INTEGER,PRIMARY KEY(uid,item));
 CREATE TABLE IF NOT EXISTS ledger(uid TEXT REFERENCES beings,qty INTEGER,stamp INTEGER);
 CREATE TABLE IF NOT EXISTS invitations(sender TEXT REFERENCES beings,recipient TEXT REFERENCES beings,PRIMARY KEY(sender,recipient));
 CREATE TABLE IF NOT EXISTS affection(a TEXT,b TEXT,visits INTEGER,PRIMARY KEY(a,b),FOREIGN KEY(a,b) REFERENCES bonds ON DELETE CASCADE);
 CREATE TABLE IF NOT EXISTS letters(seq INTEGER PRIMARY KEY,sender TEXT REFERENCES beings,recipient TEXT REFERENCES beings,msg INTEGER,stamp INTEGER);
 CREATE TABLE IF NOT EXISTS lineage(uid TEXT PRIMARY KEY REFERENCES beings,rev INTEGER,data TEXT);
 CREATE TABLE IF NOT EXISTS episode(uid TEXT REFERENCES beings,step INT,choice INT,PRIMARY KEY(uid,step));
 CREATE TABLE IF NOT EXISTS rooms(uid TEXT PRIMARY KEY REFERENCES beings,theme INTEGER,props TEXT);
 CREATE INDEX IF NOT EXISTS eventA ON events(a,stamp);
 CREATE INDEX IF NOT EXISTS eventB ON events(b,stamp);
 CREATE INDEX IF NOT EXISTS momentTime ON moments(slot);
 """)


def valid(v, n):
    return type(v) is int and 0 <= v < n


def check(v):
    if not v:
        raise ValueError("요청 내용을 다시 확인해 줘.")


def season(slot, r):
    return (slot // 6 + 3 * r) % 4


def seed(s):
    return int.from_bytes(hashlib.sha256(s.encode()).digest()[:4], "big")


def log(db, t, u, v, msg):
    db.execute("insert into events(stamp,a,b,story) values(?,?,?,?)", (t, u, v, msg))


def advance(db, now):
    current = now // HOUR
    db.execute(
        "insert or ignore into life(uid,last,place,energy) select id,?,home,4 from beings",
        (current - 1,),
    )
    rows = db.execute(
        "select uid,last,place,energy,focus,genome,name,home from life join beings on id=uid where last<?",
        (current,),
    ).fetchall()
    if not rows:
        return
    first = min(x[1] for x in rows) + 1
    for uid, last, place, energy, focus, genome, name, home in rows:
        dna = json.loads(genome)
        species = SPECIES[dna[26] if len(dna) > 26 else home]
        trait = dna[13] % 4
        profile = db.execute("select data from profiles where uid=?", (uid,)).fetchone()
        if profile:
            habits = json.loads(profile[0])["practice"]
            if max(habits) >= 3:
                trait = habits.index(max(habits))
        for s in range(last + 1, current + 1):
            roll = seed(uid + ":" + str(s))
            hour = (s + 9) % 24
            if energy <= 0 or hour in [2, 3, 4]:
                place = home
                energy = min(6, energy + 3)
                item = None
                story = (
                    "이불 밖에 발만 내놓고 잠이 들었다."
                    if hour != 4
                    else "잠꼬대로 내일 갈 곳을 말했다. 아무도 못 들었다."
                )
            else:
                if hour == species.active_hour and not focus:
                    place = species.habitat
                elif hour % 3 == 0 or focus:
                    place = focus - 1 if focus else (place + 1 + roll % 5) % 6
                energy -= int(place != species.habitat or hour % 2 == 0)
                item = (
                    place
                    if roll % 3
                    or focus
                    or last == current - 1
                    and not db.execute(
                        "select 1 from moments where uid=? limit 1", (uid,)
                    ).fetchone()
                    else None
                )
                story = ACTIONS[trait][season(s, place)]
                if hour == species.active_hour and place == species.habitat:
                    story = species.food + " 향기를 따라 익숙한 길로 돌아왔다. " + story
                if item is not None:
                    db.execute(
                        "insert into inventory values(?,?,1) on conflict(uid,item) do update set amount=amount+1",
                        (uid, item),
                    )
                focus = 0
            if hour == 18 and item is not None:
                prev = db.execute(
                    "select slot,place from moments where uid=? and slot between ? and ? and item is not null order by slot desc limit 1",
                    (uid, s - 72, s - 20),
                ).fetchone()
                if prev:
                    memory = THINGS[prev[1]]
                    story = [
                        "며칠 전 주운 "
                        + memory
                        + " 옆에 오늘의 보물을 놓았다. 둘의 그림자가 잘 어울린다.",
                        "예전에 가져온 "
                        + memory
                        + " 곁에서 졸았다. 꿈에서도 같은 동네였다.",
                        "지난 산책 때 찾은 "
                        + memory
                        + " 하나로 다시 올 길을 표시했다.",
                        "마중 나갈 때 챙긴 " + memory + " 덕에 기다리는 시간이 짧았다.",
                    ][trait]
            db.execute(
                "insert into moments values(?,?,?,?,?,?)",
                (uid, s, place, season(s, place), story, item),
            )
        db.execute(
            "update life set last=?,place=?,energy=?,focus=? where uid=?",
            (current, place, energy, focus, uid),
        )
    for a, b, n, m in db.execute(
        "select a,b,x.name,y.name from bonds join beings x on x.id=a join beings y on y.id=b"
    ).fetchall():
        db.execute("insert or ignore into affection values(?,?,0)", (a, b))
        for s in range(first, current + 1):
            if (s + 9) % 24 not in (12, 19):
                continue
            if not db.execute(
                "select 1 from moments x join moments y on x.slot=y.slot where x.uid=? and y.uid=? and x.slot=?",
                (a, b, s),
            ).fetchone():
                continue
            visits = db.execute(
                "select visits from affection where a=? and b=?", (a, b)
            ).fetchone()[0]
            story = (
                ENCOUNTERS[visits]
                if visits < 4
                else NOTES[seed(a + b + str(s)) % len(NOTES)]
            )
            log(db, s * HOUR, a, b, n + " · " + m + " / " + story)
            db.execute("update affection set visits=visits+1 where a=? and b=?", (a, b))


def total(db):
    return db.execute("select coalesce(sum(qty),0) from ledger").fetchone()[0]


def family_data(x):
    def specimen(a):
        check(
            valid(a["f"], 6) and valid(a["gen"], 1000000) and valid(a["id"], 10000000)
        )
        check(
            isinstance(a["d"], list)
            and len(a["d"]) == 10
            and all(valid(v, 4) for v in a["d"])
        )
        return {k: a[k] for k in ("f", "gen", "id", "d")} | {
            "self": a.get("self") is True
        }

    check(isinstance(x, list) and 0 < len(x) <= 400)
    out = []
    for entry in x:
        a, b, c = entry
        u, v, w = map(specimen, entry)
        check(u["f"] == v["f"] == w["f"] and w["gen"] == max(u["gen"], v["gen"]) + 1)
        check(c["parents"] == [u["id"], v["id"]] and valid(c["m"] + 1, 11))
        side = c["side"]
        check(len(side) == 10 and all(valid(k, 2) for k in side) and sum(side) == 5)
        for i, z in enumerate(w["d"]):
            check(
                (z not in (u["d"][i], v["d"][i]))
                if i == c["m"]
                else z == (u, v)[side[i]]["d"][i]
            )
        out.append([u, v, w | {k: c[k] for k in ("side", "parents", "m")}])
    return out


def action(db, op, d, u, now):
    def one(sql, *p):
        return db.execute(sql, p).fetchone()

    if op == "date":
        when = datetime.date.fromisoformat(d["date"])
        first = (when - datetime.date(1970, 1, 1)).days * 24 - 9
        return dict(
            entries=list(
                db.execute(
                    "select slot,place,weather,story,item from moments where uid=? and slot>=? and slot<? order by slot desc",
                    (u, first, first + 24),
                )
            )
        )
    if op == "archive":
        old = one("select rev from lineage where uid=?", u)
        rev = old[0] if old else 0
        if d["revision"] != rev:
            raise ValueError("저장본이 바뀌었어. 먼저 서버 기록을 확인해 줘.")
        clean = family_data(d["history"])
        db.execute(
            "insert or replace into lineage values(?,?,?)",
            (u, rev + 1, json.dumps(clean, separators=(",", ":"))),
        )
        return {"revision": rev + 1}
    if op == "shelf":
        row = one("select rev,data from lineage where uid=?", u)
        return (
            {"revision": row[0], "history": json.loads(row[1])}
            if row
            else {"revision": 0, "history": []}
        )
    if op == "episode":
        j = d["step"]
        check(
            valid(j, 5)
            and valid(d["choice"], 2)
            and total(db) >= BUILD[j][0]
            and j == one("select count(*) from episode where uid=?", u)[0]
        )
        db.execute("insert into episode values(?,?,?)", (u, j, d["choice"]))
        log(
            db,
            now,
            u,
            None,
            "한 박자 늦은 그림자 · " + BUILD[j][1] + "에서 한 장면을 기억했다.",
        )
    if op == "room":
        check(
            valid(d["theme"], 4)
            and isinstance(d["props"], list)
            and len(d["props"]) == 3
            and all(valid(x, 7) for x in d["props"])
        )
        for x in d["props"]:
            if x:
                check(one("select 1 from moments where uid=? and item=?", u, x - 1))
        db.execute(
            "insert or replace into rooms values(?,?,?)",
            (u, d["theme"], json.dumps(d["props"])),
        )
    if op == "focus":
        check(valid(d["target"], 7))
        db.execute("update life set focus=? where uid=?", (d["target"], u))
    if op == "give":
        x = d["item"]
        check(valid(x, 6))
        old = total(db)
        check(
            db.execute(
                "update inventory set amount=amount-1 where uid=? and item=? and amount>0",
                (u, x),
            ).rowcount
        )
        db.execute("insert into ledger values(?,1,?)", (u, now))
        for n, title in BUILD:
            if n == old + 1:
                log(db, now, None, None, "마을에 새로 생긴 곳 · " + title)
    if op in ("meet", "accept", "decline", "remove", "post", "cancel"):
        q = d["id"]
        row = one("select name from beings where id=?", q)
        if not row or u == q:
            raise ValueError("다른 주민의 번호를 확인해 줘.")
        a, b = sorted((u, q))
        linked = one("select 1 from bonds where a=? and b=?", a, b)
        if op == "meet":
            if linked or one(
                "select 1 from invitations where sender=? and recipient=?", q, u
            ):
                raise ValueError("이웃 목록과 받은 신청을 확인해 줘.")
            db.execute("insert or ignore into invitations values(?,?)", (u, q))
        if op == "cancel":
            db.execute("delete from invitations where sender=? and recipient=?", (u, q))
        if op in ("accept", "decline"):
            check(
                db.execute(
                    "delete from invitations where sender=? and recipient=?", (q, u)
                ).rowcount
            )
            if op == "accept":
                db.execute("insert into bonds values(?,?)", (a, b))
                db.execute("insert into affection values(?,?,0)", (a, b))
                log(
                    db,
                    now,
                    u,
                    q,
                    one("select name from beings where id=?", u)[0]
                    + " · "
                    + row[0]
                    + " 사이에 세 번째 발자국이 생겼다.",
                )
                if not one(
                    "select 1 from events where a is null and story like '%발자국 다리%'"
                ):
                    log(db, now, None, None, "두 주민이 발자국 다리를 놓았다.")
        if op == "remove":
            db.execute("delete from bonds where a=? and b=?", (a, b))
        if op == "post":
            check(linked and valid(d["msg"], len(NOTES)))
            db.execute(
                "insert into letters(sender,recipient,msg,stamp) values(?,?,?,?)",
                (u, q, d["msg"], now),
            )


def state(db, u):
    def many(sql, *args):
        return db.execute(sql, args).fetchall()

    def one(sql, *args):
        return many(sql, *args)[0]

    room = many("select theme,props from rooms where uid=?", u)
    return dict(
        episode=[
            r[0]
            for r in many("select choice from episode where uid=? order by step", u)
        ],
        life=one("select place,energy,focus from life where uid=?", u),
        moments=many(
            "select slot,place,weather,story,item from moments where uid=? order by slot desc limit 72",
            u,
        ),
        inventory=dict(many("select item,amount from inventory where uid=?", u)),
        total=total(db),
        built=BUILD,
        discovered=[
            x[0]
            for x in many(
                "select distinct item from moments where uid=? and item is not null", u
            )
        ],
        room=[room[0][0], json.loads(room[0][1])] if room else [0, [0, 0, 0]],
        incoming=many(
            "select name,id from invitations join beings on sender=id where recipient=?",
            u,
        ),
        outgoing=many(
            "select name,id from invitations join beings on recipient=id where sender=?",
            u,
        ),
        visits=dict(
            many(
                "select case when a=? then b else a end,visits from affection where a=? or b=?",
                u,
                u,
                u,
            )
        ),
        mail=many(
            "select x.name,y.name,msg,stamp from letters join beings x on x.id=sender join beings y on y.id=recipient where sender=? or recipient=? order by seq desc limit 50",
            u,
            u,
        ),
    )
