"""Single-process, transactional Teumbyeol API."""

import hashlib
import hmac
import json
import os
import re
import secrets
import sqlite3
import time
from pathlib import Path
from threading import RLock, Thread

import village
from birth import select_gene
from gateway import Gateway
from world import LivingWorld

os.chdir(Path(__file__).resolve().parent)
port = int(os.getenv("TB_PORT", "8731"))
db = sqlite3.connect(os.getenv("TB_DB", "world.sqlite"), check_same_thread=False)
db.executescript("""
PRAGMA foreign_keys=ON;
CREATE TABLE IF NOT EXISTS reserved(shape INTEGER PRIMARY KEY, id TEXT UNIQUE REFERENCES beings, nonce TEXT);
CREATE TABLE IF NOT EXISTS users(alias TEXT PRIMARY KEY,salt BLOB,pw BLOB);
CREATE TABLE IF NOT EXISTS beings(id TEXT PRIMARY KEY,owner TEXT UNIQUE REFERENCES users,genome TEXT,name TEXT,home INT,progress TEXT,rev INTEGER DEFAULT 0);
CREATE TABLE IF NOT EXISTS bonds(a TEXT REFERENCES beings,b TEXT REFERENCES beings,PRIMARY KEY(a,b));
CREATE TABLE IF NOT EXISTS events(seq INTEGER PRIMARY KEY,stamp INTEGER,a TEXT,b TEXT,story TEXT);
CREATE TABLE IF NOT EXISTS cycle(region INT,slot INT,weather TEXT,PRIMARY KEY(region,slot));
CREATE TABLE IF NOT EXISTS catalog(id TEXT PRIMARY KEY,region TEXT,name TEXT,info TEXT);
CREATE TABLE IF NOT EXISTS exports(id TEXT REFERENCES beings,kind TEXT,stamp INTEGER);
""")
db.commit()
village.install(db)
world = LivingWorld(db)
sessions = {}


def first(sql, *args):
    return db.execute(sql, args).fetchone()


def event(a, b, msg):
    db.execute(
        "insert into events(stamp,a,b,story) values(?,?,?,?)",
        (int(time.time()), a, b, msg),
    )


def handle(op, d, tok):
    now = int(time.time())
    if op == "out":
        sessions.pop(tok, None)
        return {}
    if op in ("join", "login"):
        n, p = d["alias"], d["password"]
        if not re.fullmatch("[가-힣A-Za-z0-9_]{1,16}", n) or not 8 <= len(p) <= 128:
            raise ValueError("별칭은 한글·영문·숫자·밑줄 1~16자, 암호는 8~128자야.")
        row = first("select salt,pw from users where alias=?", n)
        salt = row[0] if row else secrets.token_bytes(16)
        pw = hashlib.scrypt(p.encode(), salt=salt, n=16384, r=8, p=1)
        if op == "join":
            if len(p) < 10:
                raise ValueError("새 암호는 10자 이상 입력해 줘.")
            if row:
                raise ValueError("이미 쓰는 별칭이야.")
            db.execute("insert into users values(?,?,?)", (n, salt, pw))
            uid = secrets.token_hex(8)
            nonce = secrets.token_hex(16)
            s, _ = select_gene(
                n,
                d["answers"],
                nonce,
                lambda c: first("select 1 from reserved where shape=?", c),
            )
            name = (
                "보루모도아누해소비토포"[s[1] % 11]
                + "리솔미롱울루콩몽밤별비"[s[2] % 11]
            )
            db.execute(
                "insert into beings values(?,?,?,?,?,?,0)",
                (uid, n, json.dumps(s), name, s[0] % 6, '{"bag":{},"log":[],"vis":[]}'),
            )
            db.execute("insert into reserved values(?,?,?)", (s[24], uid, nonce))
            event(uid, None, name + "의 첫 발자국이 찍혔다.")
        elif not row or not hmac.compare_digest(row[1], pw):
            raise ValueError("별칭과 암호를 다시 확인해 줘.")
        tok = secrets.token_urlsafe(32)
        sessions[tok] = (n, now + 86400)
    n, exp = sessions.get(tok, ("", 0))
    if now >= exp:
        return {"login": True}
    if op == "rotate":
        current, new = d["current"], d["replacement"]
        if not isinstance(current, str) or not isinstance(new, str) or not (
            8 <= len(current) <= 128 and 10 <= len(new) <= 128 and current != new
        ):
            raise ValueError("기존 암호와 다른 10~128자 암호를 입력해 줘.")
        salt, stored = first("select salt,pw from users where alias=?", n)
        if not hmac.compare_digest(
            stored, hashlib.scrypt(current.encode(), salt=salt, n=16384, r=8, p=1)
        ):
            raise ValueError("현재 암호를 확인해 줘.")
        salt = secrets.token_bytes(16)
        pw = hashlib.scrypt(new.encode(), salt=salt, n=16384, r=8, p=1)
        db.execute("update users set salt=?,pw=? where alias=?", (salt, pw, n))
        for key, (owner, _) in list(sessions.items()):
            if owner == n:
                sessions.pop(key, None)
        return {"rotated": True}
    uid, s, name, r, progress, rev = first(
        "select * from (select id,genome,name,home,progress,rev from beings where owner=?)",
        n,
    )
    village.advance(db, now)
    result = village.action(db, op, d, uid, now)
    if result is not None:
        return result
    if op == "save":
        if rev != d["rev"]:
            raise ValueError("다른 창에서 기록이 바뀌었어. 새로고침해 줘.")
        g = d["progress"]
        if (
            set(g) != {"bag", "log", "vis"}
            or not all(
                isinstance(eventrow, list)
                and len(eventrow) == 2
                and all(isinstance(v, str) and len(v) < 1000 for v in eventrow)
                for eventrow in g["log"]
            )
            or not all(type(i) is int and 0 <= i < 6 for i in g["vis"])
        ):
            raise ValueError("잘못된 진행 기록")
        if (
            not isinstance(g["bag"], dict)
            or not isinstance(g["log"], list)
            or not isinstance(g["vis"], list)
            or re.search("[<>]", json.dumps(g))
        ):
            raise ValueError("잘못된 기록")
        for i, v in g["bag"].items():
            if i not in list("012345") or not all(
                type(v[k]) is int and 0 <= v[k] <= m for k, m in zip("xyk", (8, 7, 4))
            ):
                raise ValueError("잘못된 위치")
        if sum(v["k"] == 4 for v in g["bag"].values()) == 6 and not first(
            "select 1 from events where a=? and story like ?", uid, "%우체국%"
        ):
            event(uid, None, name + " 덕분에 여섯 길을 잇는 우체국이 열렸다.")
        db.execute(
            "update beings set progress=?,rev=rev+1 where id=?", (json.dumps(g), uid)
        )
        return {"rev": rev + 1}
    if op == "export":
        db.execute("insert into exports values(?,?,?)", (uid, str(d["kind"])[:30], now))
        return {}
    slot = now // 21600
    weather = []
    for i in range(6):
        db.execute(
            "insert or ignore into cycle values(?,?,?)",
            (i, slot, ["별비", "맑음", "은빛 안개", "꽃바람"][(slot + i * 3) % 4]),
        )
        weather.append(
            first("select weather from cycle where region=? and slot=?", i, slot)[0]
        )
    return dict(
        **world.dispatch(uid, now, op, d),
        token=tok,
        n=n,
        id=uid,
        name=name,
        s=json.loads(s),
        r=r,
        rev=rev,
        weather=weather,
        friends=list(
            db.execute(
                "select name,id from beings where id in (select a from bonds where b=? union select b from bonds where a=?)",
                (uid, uid),
            )
        ),
        events=list(
            db.execute(
                "select stamp,story from events where a=? or b=? or a is null order by stamp desc,seq desc limit 120",
                (uid, uid),
            )
        ),
        village=first("select count(*) from bonds")[0],
        **json.loads(progress),
        world=village.state(db, uid),
    )


lock = RLock()


def dispatch(op, data, token):
    with lock, db:
        return handle(op, data, token)


def clock():
    last = -1
    while True:
        now = int(time.time())
        with lock, db:
            if last != now // 3600:
                village.advance(db, now)
                last = now // 3600
            for key in list(sessions):
                if sessions[key][1] < now:
                    sessions.pop(key, None)
        time.sleep(30)


if __name__ == "__main__":
    from waitress import create_server

    app = Gateway(dispatch, port)
    Thread(target=clock, daemon=True).start()
    listener = create_server(
        app,
        host=os.getenv("TB_BIND", "127.0.0.1"),
        port=port,
        max_request_body_size=520000,
        threads=4,
    )
    print(app.origin, flush=True)
    listener.run()
