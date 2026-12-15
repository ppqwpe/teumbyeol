"""Domain rules for creature care, exploration and the village market."""

import json
import re
from dataclasses import dataclass


@dataclass(frozen=True)
class Species:
    name: str
    habitat: int
    food: str
    active_hour: int


SPECIES = (
    Species("싹귀", 0, "달콩", 21),
    Species("물잠", 3, "물밤", 7),
    Species("너울", 2, "바람새우", 16),
    Species("솜등", 1, "이끼꽃가루", 22),
    Species("이끼발", 4, "모래이슬", 6),
    Species("달우산", 5, "잠빛", 18),
)
JOBS = ("씨앗지기", "기록가", "길잡이", "우편지기")
CULTURE = ("씨앗 교환일", "이야기 낭독회", "밤길 행진", "편지 축제")
REGIONS = ((20, 18), (7, 7), (33, 7), (33, 29), (7, 29), (44, 18))


def require(condition, reason="선택한 값을 확인해 줘."):
    if not condition:
        raise ValueError(reason)


def choice(value, count):
    require(type(value) is int and 0 <= value < count)
    return value


class Expedition:
    @staticmethod
    def region(x, y):
        return min(
            range(6), key=lambda i: (x - REGIONS[i][0]) ** 2 + (y - REGIONS[i][1]) ** 2
        )

    @classmethod
    def travel(cls, p, route):
        require(isinstance(route, list) and 1 <= len(route) <= 64)
        x, y = p["position"]
        for direction in route:
            dx, dy = ((1, 0), (0, 1), (-1, 0), (0, -1))[choice(direction, 4)]
            x += dx
            y += dy
            require(0 <= x < 52 and 0 <= y < 36)
            index = cls.region(x, y)
            if (x, y) == REGIONS[index] and index not in p["stamps"]:
                p["stamps"].append(index)
                p["stars"] += 2
        p["position"] = [x, y]
        return cls.region(x, y)


class Companion:
    def __init__(self, db, uid, now):
        self.db, self.uid, self.now = db, uid, now
        self.day = (now + 9 * 3600) // 86400
        s, r = db.execute(
            "select genome,home from beings where id=?", (uid,)
        ).fetchone()
        s = json.loads(s)
        self.kind = s[26] if len(s) > 26 else r
        self.species = SPECIES[self.kind]
        row = db.execute("select data from profiles where uid=?", (uid,)).fetchone()
        self.data = (
            json.loads(row[0])
            if row
            else dict(
                born=self.day,
                stars=5,
                job=s[13] % 4,
                worked=-1,
                fed=-1,
                care=0,
                stamps=[],
                position=list(REGIONS[r]),
                mementos=[],
                xp=0,
                practice=[0] * 4,
            )
        )

    def remember(self, text):
        self.data["mementos"].insert(0, [self.now, text])
        self.db.execute(
            "insert into events(stamp,a,story) values(?,?,?)",
            (self.now, self.uid, text),
        )
        del self.data["mementos"][12:]

    def act(self, op, d):
        p = self.data
        if op == "travel":
            before = len(p["stamps"])
            region = Expedition.travel(p, d["route"])
            if len(p["stamps"]) > before:
                self.remember("처음 찾은 정거장마다 별 조각 두 개를 받았다.")
            self.db.execute(
                "update life set focus=? where uid=?", (region + 1, self.uid)
            )
        if op == "feed":
            require(p["fed"] != self.day, "오늘 간식은 이미 먹었어.")
            food = SPECIES[choice(d["food"], 6)].food
            favorite = food == self.species.food
            p["care"] += 2 if favorite else 1
            p["fed"] = self.day
            p["xp"] += 2 if favorite else 1
            self.db.execute(
                "update life set energy=min(6,energy+2) where uid=?", (self.uid,)
            )
            self.remember(
                food
                + (
                    " 한 알을 내일 먹으려고 숨겨 뒀다."
                    if favorite
                    else " 냄새를 맡고 조심스럽게 맛봤다."
                )
            )
        if op == "work":
            require(p["worked"] != self.day, "오늘 일은 끝났어. 내일 다시 만나.")
            j = choice(d["job"], 4)
            p["job"] = j
            p["worked"] = self.day
            p["practice"][j] += 1
            self.db.execute("insert into shifts values(?,?,?)", (self.uid, self.day, j))
            p["stars"] += 3
            p["xp"] += 1
            self.remember(
                JOBS[j]
                + "의 하루 · "
                + (
                    "씨앗을 나눴다.",
                    "마을 이야기를 적었다.",
                    "손수 그린 지도에 샛길을 더했다.",
                    "주소 없는 편지 한 통을 배달했다.",
                )[j]
            )

    def persist(self):
        self.db.execute(
            "insert or replace into profiles values(?,?)",
            (self.uid, json.dumps(self.data)),
        )

    def view(self):
        p = self.data
        loc, energy = self.db.execute(
            "select place,energy from life where uid=?", (self.uid,)
        ).fetchone()
        familiar = loc == self.species.habitat
        visits = self.db.execute(
            "select coalesce(sum(visits),0) from affection where a=? or b=?",
            (self.uid, self.uid),
        ).fetchone()[0]
        hour = (self.now // 3600 + 9) % 24
        awake = (hour - self.species.active_hour) % 24 < 4
        mood = (
            "졸림"
            if energy == 0
            else "신남"
            if familiar or awake
            else "든든함"
            if self.day == p["fed"]
            else "반가움"
            if visits
            else "호기심"
        )
        personality = (
            ("꼼꼼함", "사색적", "모험심", "다정함")[
                p["practice"].index(max(p["practice"]))
            ]
            if max(p["practice"]) >= 3
            else "알아가는 중"
        )
        score = p["xp"] + len(p["stamps"]) + min(7, self.day - p["born"])
        stage = "별지기" if score >= 20 else "산책꾼" if score >= 6 else "새싹"
        counts = [0] * 4
        for j, n in self.db.execute(
            "select job,count(*) from shifts where day between ? and ? group by job",
            (self.day - 6, self.day),
        ):
            counts[j] = n
        festival = CULTURE[counts.index(max(counts))] if sum(counts) >= 3 else "준비 중"
        return dict(
            **p,
            kind=self.kind,
            habitat=self.species.habitat,
            food=self.species.food,
            active=self.species.active_hour,
            stage=stage,
            mood=mood,
            personality=personality,
            close=min(100, visits * 2 + p["care"]),
            today=self.day,
            festival=festival,
        )


class PatternMarket:
    """Original 8x8 patterns. One purchase per buyer. All amounts are play currency."""

    def __init__(self, db):
        self.db = db

    def transact(self, actor, op, d):
        uid = actor.uid
        if op == "publish":
            pixels = d["pixels"]
            require(
                isinstance(pixels, str)
                and re.fullmatch("[0-5]{64}", pixels)
                and len(set(pixels)) > 1
            )
            price = choice(d["price"], 11)
            require(price >= 1)
            require(
                not self.db.execute(
                    "select 1 from patterns where pixels=?", (pixels,)
                ).fetchone(),
                "이미 있는 도안이야.",
            )
            self.db.execute(
                "insert into patterns(owner,pixels,price) values(?,?,?)",
                (uid, pixels, price),
            )
        if op in ("buy", "wear"):
            row = self.db.execute(
                "select owner,price from patterns where id=?", (d["id"],)
            ).fetchone()
            require(row)
            owner, price = row
            bought = self.db.execute(
                "select 1 from purchases where buyer=? and pattern=?", (uid, d["id"])
            ).fetchone()
            if op == "wear":
                require(owner == uid or bought)
                actor.data["badge"] = d["id"]
                return
            require(owner != uid and not bought, "이미 소장 중이야.")
            require(actor.data["stars"] >= price, "별 조각이 부족해.")
            seller = Companion(self.db, owner, actor.now)
            self.db.execute(
                "insert into purchases values(?,?,?,?)",
                (uid, d["id"], price, actor.now),
            )
            actor.data["stars"] -= price
            seller.data["stars"] += price
            seller.remember("도안이 새 주인을 만났다. 별 조각 +" + str(price))
            seller.persist()
            actor.remember("새 도안이 도착했다. 별 조각 −" + str(price))

    def list_for(self, uid):
        return list(
            self.db.execute(
                "select p.id,p.pixels,p.price,b.name,p.owner=? or t.buyer is not null from patterns p join beings b on b.id=p.owner left join purchases t on t.pattern=p.id and t.buyer=? order by p.id desc",
                (uid, uid),
            )
        )


class LivingWorld:
    def __init__(self, db):
        self.db = db
        self.market = PatternMarket(db)
        db.executescript("""
        CREATE TABLE IF NOT EXISTS profiles(uid TEXT PRIMARY KEY REFERENCES beings,data TEXT);
        CREATE TABLE IF NOT EXISTS shifts(uid TEXT REFERENCES beings,day INTEGER,job INTEGER,PRIMARY KEY(uid,day));
        CREATE TABLE IF NOT EXISTS patterns(id INTEGER PRIMARY KEY,owner TEXT REFERENCES beings,pixels TEXT UNIQUE,price INTEGER CHECK(price BETWEEN 1 AND 10));
        CREATE TABLE IF NOT EXISTS purchases(buyer TEXT REFERENCES beings,pattern INTEGER REFERENCES patterns,price INTEGER,stamp INTEGER,PRIMARY KEY(buyer,pattern));
        """)

    def dispatch(self, uid, now, op, data):
        actor = Companion(self.db, uid, now)
        actor.act(op, data)
        self.market.transact(actor, op, data)
        actor.persist()
        return dict(companion=actor.view(), patterns=self.market.list_for(uid))
