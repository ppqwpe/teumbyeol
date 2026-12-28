import os
import sys
import time
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
os.environ["TB_DB"] = ":memory:"
import server
from gateway import Gateway
from world import Companion, Expedition


class OrbitTest(unittest.TestCase):
    def setUp(self):
        self.owner = self.join("가")
        self.other = self.join("나")

    def join(self, prefix):
        return server.dispatch(
            "join",
            {
                "alias": prefix + os.urandom(4).hex(),
                "password": os.urandom(9).hex(),
                "answers": [1, 2, 3],
            },
            None,
        )

    def call(self, op, who=None, **data):
        return server.dispatch(op, data, (who or self.owner)["token"])

    def test_rotate(self):
        account = dict(alias="새"+os.urandom(4).hex(), password=os.urandom(9).hex(), answers=[0,0,1])
        first = server.dispatch("join", account, None)
        other_device = server.dispatch("login", account, None)
        new = os.urandom(9).hex()
        with self.assertRaises(ValueError):
            self.call("rotate", first, current="not-my-password", replacement=new)
        self.assertTrue(self.call("rotate", first, current=account["password"], replacement=new)["rotated"])
        for device in (first, other_device):
            self.assertTrue(self.call("read", device)["login"])
        self.assertEqual(self.call("read")["id"], self.owner["id"])
        with self.assertRaises(ValueError):
            server.dispatch("login", account, None)
        account["password"] = new
        self.assertEqual(server.dispatch("login", account, None)["id"], first["id"])

    def test_backup_and_restore(self):
        import sqlite3
        import tempfile
        from backup import copy
        with tempfile.TemporaryDirectory() as directory:
            original = Path(directory) / "sample.sqlite"
            target = Path(directory) / "restored.sqlite"
            with sqlite3.connect(original) as snapshot:
                server.db.backup(snapshot)
            copy(original, target)
            with self.assertRaises(FileExistsError):
                copy(original, target)
            with sqlite3.connect(target) as restored:
                genome = restored.execute("select genome from beings where id=?", (self.owner["id"],)).fetchone()[0]
                self.assertEqual(genome, server.first("select genome from beings where id=?", self.owner["id"])[0])
                self.assertEqual(restored.execute("pragma integrity_check").fetchone()[0], "ok")

    def test_transaction(self):
        item = self.call("publish", pixels="01234567".replace("67", "12") * 8, price=8)[
            "patterns"
        ][0][0]
        with self.assertRaises(ValueError):
            self.call("buy", self.other, id=item)
        self.call("work", self.other, job=1)
        self.assertEqual(self.call("buy", self.other, id=item)["companion"]["stars"], 0)
        with self.assertRaises(ValueError):
            self.call("buy", self.other, id=item)
        self.assertEqual(self.call("read")["companion"]["stars"], 13)

    def test_invalid_shape(self):
        for v in ["<tag>", "1" * 64, "6" * 64]:
            with self.assertRaises(ValueError):
                self.call("publish", pixels=v, price=2)

    def test_day_and_growth(self):
        self.call("work", job=1)
        with self.assertRaises(ValueError):
            self.call("work", job=1)
        for i in [1, 2]:
            p = Companion(server.db, self.owner["id"], int(time.time()) + 86400 * i)
            p.act("work", {"job": 1})
            p.act("feed", {"food": 2})
            p.persist()
        self.assertEqual(p.view()["personality"], "사색적")
        self.assertEqual(p.view()["stage"], "산책꾼")
        self.assertEqual(p.view()["festival"], "이야기 낭독회")

    def test_walk(self):
        p = dict(position=[19, 18], stamps=[], stars=0)
        Expedition.travel(p, [0, 2, 0])
        self.assertEqual(p["stars"], 2)
        with self.assertRaises(ValueError):
            self.call("travel", route=[0] * 55)
        self.assertEqual(
            self.call("read")["companion"]["position"],
            self.owner["companion"]["position"],
        )

    def test_session_logout(self):
        self.call("out")
        self.assertTrue(self.call("read")["login"])

    def test_origin_and_rate(self):
        g = Gateway(server.dispatch, 8731)
        seen = []
        env = dict(
            PATH_INFO="/login",
            REQUEST_METHOD="POST",
            CONTENT_TYPE="application/json",
            HTTP_ORIGIN="https://example.invalid",
        )
        g(env, lambda status, h: seen.append(status))
        self.assertEqual(seen, ["403 Forbidden"])
        for _ in range(10):
            self.assertTrue(g.limiter.allow("nick"))
        self.assertFalse(g.limiter.allow("nick"))

    def test_old_records(self):
        self.assertEqual(len(self.owner["s"]), 29)
        with self.assertRaises(ValueError):
            self.call(
                "save", rev=0, progress={"log": [], "vis": [], "bag": {}, "token": "a"}
            )
